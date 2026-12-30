/**
 * 画像ライブラリ 結合テスト（ブラウザモード）
 *
 * 実際の ImageLibraryPanel をエディタページに組み込んだ状態で、
 * 並び順・キーワード検索・デスクトップでのサムネイルのクリックを実ブラウザ環境で検証する
 *
 * @remarks
 * training-page.browser.test.tsx は ImageLibraryPanel をスタブにモックしているため、
 * パネルとページの連携はこのファイルで扱う。
 */
import type { SampleImage } from "@rehab-grid/core/lib/constants";
import {
  IMAGE_LIBRARY_SEARCH_LABEL,
  IMAGE_LIBRARY_VIEW_LIST,
  IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY,
  SAMPLE_IMAGES,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { getDisplayFileName } from "@rehab-grid/core/utils/image";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import TrainingEditorPage from "@/app/(editor)/training/page";
import {
  createTestItem,
  getInitialEditorState,
  waitForNoStateChange,
} from "@/tests/mocks/browser-common";

// ========== モック設定 ==========

// 注意: vi.hoisted 内では外部モジュールからインポートした関数を使用できない
const { mockUseLiveQuery } = vi.hoisted(() => ({
  mockUseLiveQuery: vi.fn((): unknown[] => []),
}));

// Dexie のモック（取り込み画像の一覧もここから返す）
vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: mockUseLiveQuery,
}));

// IndexedDB (Dexie) のモック
// 注意: vi.mock ファクトリは巻き上げられるため、外部関数を呼び出せない
vi.mock("@/lib/db", () => ({
  db: {
    images: {
      orderBy: vi.fn(() => ({
        reverse: vi.fn(() => ({
          toArray: vi.fn(async () => Promise.resolve([])),
        })),
      })),
      put: vi.fn().mockResolvedValue(undefined),
      get: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      bulkGet: vi.fn().mockResolvedValue([]),
    },
    projects: {
      put: vi.fn().mockResolvedValue(undefined),
      get: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    },
  },
  loadProject: vi.fn().mockResolvedValue(undefined),
  saveProject: vi.fn().mockResolvedValue(undefined),
  createNewProject: () => ({
    meta: {
      version: "1.0.0",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-01-01T00:00:00.000Z",
      title: "無題の指導箋",
      projectType: "training",
    },
    settings: {
      layoutType: "grid2",
      themeColor: "#3b82f6",
      textScale: "large",
    },
    items: [],
  }),
  deleteProject: vi.fn().mockResolvedValue(undefined),
  deleteImage: vi.fn().mockResolvedValue(undefined),
  saveImage: vi.fn().mockResolvedValue(undefined),
  getImage: vi.fn().mockResolvedValue(undefined),
  getImages: vi.fn().mockResolvedValue(new Map()),
  getImageRecord: vi.fn().mockResolvedValue(undefined),
  listProjects: vi.fn().mockResolvedValue([]),
  duplicateProject: vi.fn().mockResolvedValue(undefined),
  collectReferencedImageIds: vi.fn().mockResolvedValue(new Set()),
  saveUserTemplate: vi.fn().mockResolvedValue("user-template-id"),
  listUserTemplates: vi.fn().mockResolvedValue([]),
  getUserTemplate: vi.fn().mockResolvedValue(undefined),
  deleteUserTemplate: vi.fn().mockResolvedValue(undefined),
  saveExerciseCard: vi.fn().mockResolvedValue("exercise-card-id"),
  listExerciseCards: vi.fn().mockResolvedValue([]),
  deleteExerciseCard: vi.fn().mockResolvedValue(undefined),
  addCustomSnippet: vi.fn().mockResolvedValue(undefined),
  listCustomSnippets: vi.fn().mockResolvedValue([]),
  deleteCustomSnippet: vi.fn().mockResolvedValue(undefined),
  createProjectRecord: vi.fn((id: string, data: unknown) => ({ id, data })),
}));

// デスクトップUIに固定（デスクトップではサムネイルのクリックで何もしないことを確認する）
vi.mock("@/hooks/useMediaQuery", () => ({
  useMediaQuery: () => false,
  useIsMobile: () => false,
}));

// next/image のモック（ブラウザモード用）
// next/image は CJS のため、ファクトリーの戻り値がそのまま module.exports になり、
// default import はその全体を受け取る（Vite 8 の CJS interop）。よってコンポーネント関数を直接返す
vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return (props: Record<string, unknown>) => {
    const { src, alt, className, draggable } = props;
    return createElement("img", {
      src: src as string,
      alt: alt as string,
      className: className as string,
      draggable: draggable as boolean,
    });
  };
});

// ========== ヘルパー ==========

/** エディタページを描画する */
async function renderPage() {
  await render(<TrainingEditorPage />);
}

/** ファイル名からサンプル画像を取得する */
function getSampleImage(fileName: string): SampleImage {
  const sample = SAMPLE_IMAGES.find((img) => img.fileName === fileName);
  if (sample === undefined) {
    throw new Error(`サンプル画像が見つかりません: ${fileName}`);
  }
  return sample;
}

/**
 * サムネイルをクリックする
 *
 * @remarks
 * サムネイルの img は pointer-events: none のため、クリックを受け取るカード要素（親）を押す
 */
async function clickThumbnail(altText: string) {
  const card = page.getByAltText(altText).element().parentElement;
  if (card === null) throw new Error(`サムネイルが見つかりません: ${altText}`);
  await userEvent.click(card);
}

/** 要素の並び（DOM 順）で a が b より前にあるか */
function isBefore(a: Element, b: Element): boolean {
  return (
    (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
  );
}

/**
 * 画像ライブラリの取り込み画像の一覧クエリにだけ、指定した画像を返す
 *
 * @remarks
 * ページ内のほかの useLiveQuery（テンプレート一覧など）には空配列を返す。
 * 取り込み画像の一覧は `db.images.orderBy("createdAt")` を使うクエリで見分ける
 */
function mockImportedImages(images: { id: string; fileName: string }[]) {
  const records = images.map((img, index) => ({
    ...img,
    blob: new Blob(["test"], { type: "image/png" }),
    createdAt: new Date(2026, 0, images.length - index),
  }));
  mockUseLiveQuery.mockImplementation(((query: unknown) =>
    String(query).includes("orderBy") ? records : []) as () => unknown[]);
}

const squat = getSampleImage("standing_05_スクワット");
const calfStretch = getSampleImage("standing_07_カーフストレッチ");
const hamStretch = getSampleImage("sitting_02_ハムストレッチ");

describe("画像ライブラリ（エディタページ結合）", () => {
  beforeEach(() => {
    useEditorStore.setState(getInitialEditorState());
    mockUseLiveQuery.mockReturnValue([]);
    // 表示方法（サムネイル / 一覧）は localStorage に残るため、テストごとに既定へ戻す
    window.localStorage.removeItem(IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY);
  });

  afterEach(() => {
    vi.clearAllMocks();
    // テスト終了時に他テストファイルへ表示方法が残らないよう後始末する
    window.localStorage.removeItem(IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY);
  });

  describe("並び順", () => {
    // useLiveQuery は createdAt の降順（新しい順）で返すため、その順で渡す
    const importedImages = [
      { id: "img-new", fileName: "newer_photo" },
      { id: "img-old", fileName: "older_photo" },
    ];
    const firstSample = getSampleImage("lying_01_ヒップアップ");

    it("サムネイル表示では取り込み画像（新しい順）がサンプル画像より先に並ぶ", async () => {
      mockImportedImages(importedImages);
      await renderPage();

      const newer = page.getByAltText("newer_photo");
      await expect.element(newer).toBeInTheDocument();
      const older = page.getByAltText("older_photo").element();
      const sample = page.getByAltText(firstSample.fileName).element();

      expect(isBefore(newer.element(), older)).toBeTruthy();
      expect(isBefore(older, sample)).toBeTruthy();
    });

    it("運動名の一覧表示でも取り込み画像（新しい順）がサンプル画像より先に並ぶ", async () => {
      mockImportedImages(importedImages);
      await renderPage();

      await userEvent.click(
        page.getByRole("button", { name: IMAGE_LIBRARY_VIEW_LIST })
      );

      const newer = page.getByText("newer_photo", { exact: true });
      await expect.element(newer).toBeInTheDocument();
      const older = page.getByText("older_photo", { exact: true }).element();
      const sample = page
        .getByText(getDisplayFileName(firstSample.fileName), { exact: true })
        .element();

      expect(isBefore(newer.element(), older)).toBeTruthy();
      expect(isBefore(older, sample)).toBeTruthy();
    });
  });

  describe("キーワード検索", () => {
    it("姿勢カテゴリとキーワードの両方に当てはまる画像だけを表示する", async () => {
      await renderPage();

      // 「ストレッチ」は立位（カーフ）と座位（ハム）の両方にある
      await userEvent.fill(
        page.getByRole("textbox", { name: IMAGE_LIBRARY_SEARCH_LABEL }),
        "すとれっち"
      );
      await expect
        .element(page.getByAltText(calfStretch.fileName))
        .toBeInTheDocument();
      await expect
        .element(page.getByAltText(hamStretch.fileName))
        .toBeInTheDocument();

      // 姿勢を「立位」に絞る
      await userEvent.click(page.getByRole("combobox"));
      await userEvent.click(page.getByRole("option", { name: "立位" }));

      await expect
        .element(page.getByAltText(calfStretch.fileName))
        .toBeInTheDocument();
      await expect
        .element(page.getByAltText(hamStretch.fileName))
        .not.toBeInTheDocument();
    });
  });

  describe("サムネイルのクリック（デスクトップ）", () => {
    it.each([
      { label: "カード未選択", selectedItemId: null },
      { label: "カード選択中", selectedItemId: "item-1" },
    ])(
      "$label でサムネイルを押しても、カードの追加や画像の変更は起きない（配置は D&D で行う）",
      async ({ selectedItemId }) => {
        useEditorStore.setState({
          ...getInitialEditorState(),
          items: [createTestItem({ id: "item-1", imageSource: squat.id })],
          selectedItemId,
        });
        await renderPage();

        await clickThumbnail(calfStretch.fileName);
        await waitForNoStateChange();

        const { items, past } = useEditorStore.getState();
        expect(items).toHaveLength(1);
        expect(items[0]?.imageSource).toBe(squat.id);
        expect(past).toHaveLength(0);
      }
    );
  });
});
