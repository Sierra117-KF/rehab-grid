/**
 * lib/constants/samplePresets.ts のテスト
 *
 * 全82枚のサンプル画像に対する標準運動プリセットの完全1対1対応、
 * アプリ上限・執筆基準・Zodスキーマ非変質・ルックアップ関数を検証する。
 *
 * @remarks
 * `editorItemSchema` 内の `sanitizeText` が DOMPurify（DOM必須）を使用するため、
 * core の既定の jsdom 環境で実行する（node 環境指定は付けない）。
 */

import {
  getSampleExercisePreset,
  MAX_PRECAUTIONS_COUNT,
  SAMPLE_EXERCISE_PRESETS,
  SAMPLE_IMAGES,
  TEXT_LIMITS,
} from "@rehab-grid/core/lib/constants";
import { editorItemSchema } from "@rehab-grid/core/lib/schemas";
import { buildItemUpdatesFromPreset } from "@rehab-grid/core/utils/samplePreset";
import { describe, expect, it } from "vitest";

/**
 * 執筆基準（A4 印刷時のレイアウト収容を維持するための目安値）
 *
 * アプリ上限（TEXT_LIMITS）とは別に、公式テンプレートの実測実績に合わせて検証する
 */
const PRESET_WRITING_GUIDELINES = {
  maxTitleLength: 14,
  minDescriptionLength: 25,
  maxDescriptionLength: 50,
  minPrecautionsCount: 2,
  maxPrecautionsCount: 3,
  minPrecautionLength: 6,
  maxPrecautionLength: 22,
} as const;

/**
 * 既定ラベル「回数」の欄で読んでも意味が通る値か
 *
 * 「回数：30秒」とならないよう、秒数は「1回30秒」の形で書く
 */
const isReadableAsCount = (reps: string) =>
  !reps.includes("秒") || /^\d+回\d+秒$/.test(reps);

describe("SAMPLE_EXERCISE_PRESETS の網羅性と整合性", () => {
  it("SAMPLE_IMAGES の全IDと並び順込みで完全1対1対応している", () => {
    expect(SAMPLE_EXERCISE_PRESETS.map((preset) => preset.imageId)).toEqual(
      SAMPLE_IMAGES.map((img) => img.id),
    );
  });

  describe("全プリセットのアプリ上限・執筆基準・スキーマ適合チェック", () => {
    it.each(SAMPLE_EXERCISE_PRESETS.map((preset) => [preset.imageId, preset]))(
      "%s がアプリ上限・執筆基準・Zodスキーマを満たしている",
      (_imageId, preset) => {
        // アプリ上限チェック（タイトル・説明）
        expect(preset.title.trim().length).toBeGreaterThan(0);
        expect(preset.title.length).toBeLessThanOrEqual(TEXT_LIMITS.title);
        expect(preset.description.trim().length).toBeGreaterThan(0);
        expect(preset.description.length).toBeLessThanOrEqual(
          TEXT_LIMITS.description,
        );

        // アプリ上限チェック（用量3項目すべて非空・上限以下）
        expect(preset.dosages.reps.trim().length).toBeGreaterThan(0);
        expect(preset.dosages.reps.length).toBeLessThanOrEqual(
          TEXT_LIMITS.reps,
        );
        expect(preset.dosages.reps).toSatisfy(isReadableAsCount);
        expect(preset.dosages.sets.trim().length).toBeGreaterThan(0);
        expect(preset.dosages.sets.length).toBeLessThanOrEqual(
          TEXT_LIMITS.sets,
        );
        expect(preset.dosages.frequency.trim().length).toBeGreaterThan(0);
        expect(preset.dosages.frequency.length).toBeLessThanOrEqual(
          TEXT_LIMITS.frequency,
        );

        // アプリ上限チェック（注意点件数・非空・上限以下・重複なし）
        expect(preset.precautions.length).toBeLessThanOrEqual(
          MAX_PRECAUTIONS_COUNT,
        );
        for (const precaution of preset.precautions) {
          expect(precaution.trim().length).toBeGreaterThan(0);
          expect(precaution.length).toBeLessThanOrEqual(TEXT_LIMITS.precaution);
        }
        expect(new Set(preset.precautions).size).toBe(
          preset.precautions.length,
        );

        // 執筆基準チェック（2-1）
        expect(preset.title.length).toBeLessThanOrEqual(
          PRESET_WRITING_GUIDELINES.maxTitleLength,
        );
        expect(preset.description.length).toBeGreaterThanOrEqual(
          PRESET_WRITING_GUIDELINES.minDescriptionLength,
        );
        expect(preset.description.length).toBeLessThanOrEqual(
          PRESET_WRITING_GUIDELINES.maxDescriptionLength,
        );
        expect(preset.precautions.length).toBeGreaterThanOrEqual(
          PRESET_WRITING_GUIDELINES.minPrecautionsCount,
        );
        expect(preset.precautions.length).toBeLessThanOrEqual(
          PRESET_WRITING_GUIDELINES.maxPrecautionsCount,
        );
        for (const precaution of preset.precautions) {
          expect(precaution.length).toBeGreaterThanOrEqual(
            PRESET_WRITING_GUIDELINES.minPrecautionLength,
          );
          expect(precaution.length).toBeLessThanOrEqual(
            PRESET_WRITING_GUIDELINES.maxPrecautionLength,
          );
        }

        // Zod スキーマ適合性（切り詰め・サニタイズによる非変質保証）
        const item = {
          id: "test",
          order: 0,
          imageSource: preset.imageId,
          ...buildItemUpdatesFromPreset(preset),
        };
        const parsed = editorItemSchema.safeParse(item);
        expect(parsed).toEqual({ success: true, data: item });
      },
    );
  });
});

describe("getSampleExercisePreset", () => {
  it("存在するサンプル画像IDで該当するプリセットを返す", () => {
    expect(getSampleExercisePreset("sample_lying_01")).toEqual(
      SAMPLE_EXERCISE_PRESETS[0],
    );
    expect(getSampleExercisePreset("sample_standing_22")).toEqual(
      SAMPLE_EXERCISE_PRESETS.at(-1),
    );
  });

  it("取り込み画像ID・未登録ID・空文字では undefined を返す", () => {
    expect(getSampleExercisePreset("imported_image_123")).toBeUndefined();
    expect(getSampleExercisePreset("sample_nonexistent_99")).toBeUndefined();
    expect(getSampleExercisePreset("")).toBeUndefined();
  });
});
