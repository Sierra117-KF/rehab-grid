// @vitest-environment node
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import { type PptxImageAsset } from "@rehab-grid/core/types";
import {
  generatePptxFilename,
  preparePptxGenerationData,
} from "@rehab-grid/core/utils/pptx";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestItem, createTestMeta } from "../lib/pdf/pdfTestUtils";

// ============================================================================
// モック設定
// ============================================================================

const { mockConvertBlobToImageAsset, mockFetchSample, mockToArray } =
  vi.hoisted(() => ({
    mockConvertBlobToImageAsset:
      vi.fn<(blob: Blob) => Promise<PptxImageAsset | null>>(),
    mockFetchSample:
      vi.fn<(ids: readonly string[]) => Promise<Map<string, Blob>>>(),
    mockToArray: vi.fn<() => Promise<{ id: string; blob: Blob }[]>>(),
  }));

vi.mock(import("@rehab-grid/core/utils/image"), async (importOriginal) => ({
  // 画像IDの振り分け（partitionImageIds）は実装をそのまま使う
  ...(await importOriginal()),
  convertBlobToImageAsset: mockConvertBlobToImageAsset,
  fetchSampleImageBlobs: mockFetchSample,
}));

vi.mock("@/lib/db", () => ({
  db: {
    images: {
      where: vi.fn(() => ({ anyOf: vi.fn(() => ({ toArray: mockToArray })) })),
    },
  },
}));

// ============================================================================
// テスト用定数
// ============================================================================

/** サンプル画像のID（sample_ で始まる ID はサンプル画像として扱われる） */
const SAMPLE_IMAGE_ID = "sample_standing_01";

/** 取り込み画像のID */
const DB_IMAGE_ID = "db-image-1";

/** テスト用のプロジェクト設定 */
const SETTINGS = resolveProjectSettings({ layoutType: "grid2" });

/**
 * テスト用の画像を作る
 */
function createAsset(name: string): PptxImageAsset {
  return { dataUrl: `data:image/jpeg;base64,${name}`, width: 800, height: 600 };
}

// ============================================================================
// テスト
// ============================================================================

describe("pptx.ts", () => {
  describe("generatePptxFilename", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      // ローカル時刻の早朝（日本時間では UTC の前日にあたる時間帯）
      vi.setSystemTime(new Date(2026, 10, 28, 1, 30));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("タイトルと出力日から .pptx のファイル名を作る", () => {
      expect(generatePptxFilename("  腰痛体操  ")).toBe(
        "腰痛体操_2026-11-28.pptx"
      );
    });

    it("タイトルが空欄ならデフォルト名を使う", () => {
      expect(generatePptxFilename("   ")).toBe("training-sheet_2026-11-28.pptx");
    });
  });

  describe("preparePptxGenerationData", () => {
    beforeEach(() => {
      vi.clearAllMocks();
      mockToArray.mockResolvedValue([]);
      mockFetchSample.mockResolvedValue(new Map());
    });

    it("items が空の場合は null を返す", async () => {
      await expect(
        preparePptxGenerationData([], createTestMeta(), SETTINGS)
      ).resolves.toBeNull();
    });

    it("取り込み画像とサンプル画像を取得し、寸法付きの画像に変換する", async () => {
      const dbBlob = new Blob(["db"], { type: "image/webp" });
      const sampleBlob = new Blob(["sample"], { type: "image/webp" });
      mockToArray.mockResolvedValue([{ id: DB_IMAGE_ID, blob: dbBlob }]);
      mockFetchSample.mockResolvedValue(new Map([[SAMPLE_IMAGE_ID, sampleBlob]]));
      mockConvertBlobToImageAsset.mockImplementation(async (blob) =>
        Promise.resolve(createAsset(blob === dbBlob ? "db" : "sample"))
      );
      const items = [
        createTestItem({ id: "a", imageSource: DB_IMAGE_ID }),
        createTestItem({ id: "b", order: 1, imageSource: SAMPLE_IMAGE_ID }),
        createTestItem({ id: "c", order: 2, imageSource: "" }),
      ];
      const meta = createTestMeta();

      const result = await preparePptxGenerationData(items, meta, SETTINGS);

      expect(result?.images).toEqual({
        [DB_IMAGE_ID]: createAsset("db"),
        [SAMPLE_IMAGE_ID]: createAsset("sample"),
      });
      expect(mockFetchSample).toHaveBeenCalledWith([SAMPLE_IMAGE_ID]);
      expect(result?.items).toBe(items);
      expect(result?.meta).toBe(meta);
      expect(result?.settings).toBe(SETTINGS);
    });

    it("一部の画像の変換に失敗しても、残りの画像で続ける", async () => {
      const okBlob = new Blob(["ok"], { type: "image/png" });
      const brokenBlob = new Blob(["broken"], { type: "image/png" });
      mockToArray.mockResolvedValue([
        { id: "ok", blob: okBlob },
        { id: "broken", blob: brokenBlob },
      ]);
      mockConvertBlobToImageAsset.mockImplementation(async (blob) =>
        Promise.resolve(blob === okBlob ? createAsset("ok") : null)
      );

      const result = await preparePptxGenerationData(
        [
          createTestItem({ id: "a", imageSource: "ok" }),
          createTestItem({ id: "b", order: 1, imageSource: "broken" }),
        ],
        createTestMeta(),
        SETTINGS
      );

      expect(result?.images).toEqual({ ok: createAsset("ok") });
    });
  });
});
