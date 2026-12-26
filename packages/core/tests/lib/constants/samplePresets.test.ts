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

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  getSampleExercisePreset,
  getTemplateExerciseVariants,
  MAX_PRECAUTIONS_COUNT,
  PAST_TEMPLATE_EXERCISE_VARIANTS,
  SAMPLE_EXERCISE_PRESETS,
  SAMPLE_IMAGES,
  TEMPLATE_EXERCISE_VARIANTS,
  TEXT_LIMITS,
} from "@rehab-grid/core/lib/constants";
import {
  editorItemSchema,
  projectFileSchema,
} from "@rehab-grid/core/lib/schemas";
import { TEMPLATES } from "@rehab-grid/core/lib/templates";
import { parseBoldMarkup } from "@rehab-grid/core/utils/boldMarkup";
import {
  buildItemUpdatesFromPreset,
  isItemUnchangedFromPreset,
} from "@rehab-grid/core/utils/samplePreset";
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

        // 要点の太字チェック（説明・注意点のどれにも太字があり、閉じていない記号が残らない）
        const descriptionMarkup = parseBoldMarkup(preset.description);
        const precautionMarkups = preset.precautions.map(parseBoldMarkup);
        for (const { text, boldRanges } of [
          descriptionMarkup,
          ...precautionMarkups,
        ]) {
          expect(boldRanges.length).toBeGreaterThan(0);
          expect(text).not.toContain("*");
        }

        // 執筆基準チェック（2-1。太字の記号は印刷されないため数えない）
        expect(preset.title.length).toBeLessThanOrEqual(
          PRESET_WRITING_GUIDELINES.maxTitleLength,
        );
        expect(descriptionMarkup.text.length).toBeGreaterThanOrEqual(
          PRESET_WRITING_GUIDELINES.minDescriptionLength,
        );
        expect(descriptionMarkup.text.length).toBeLessThanOrEqual(
          PRESET_WRITING_GUIDELINES.maxDescriptionLength,
        );
        expect(preset.precautions.length).toBeGreaterThanOrEqual(
          PRESET_WRITING_GUIDELINES.minPrecautionsCount,
        );
        expect(preset.precautions.length).toBeLessThanOrEqual(
          PRESET_WRITING_GUIDELINES.maxPrecautionsCount,
        );
        for (const { text } of precautionMarkups) {
          expect(text.length).toBeGreaterThanOrEqual(
            PRESET_WRITING_GUIDELINES.minPrecautionLength,
          );
          expect(text.length).toBeLessThanOrEqual(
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

/** 公式テンプレートのカードをすべて読み込む（TEMPLATES の並び順） */
function loadAllTemplateItems() {
  return TEMPLATES.flatMap((template) => {
    const path = resolve(
      import.meta.dirname,
      "../../../../assets/templates",
      template.path,
      "project.json",
    );
    return projectFileSchema.parse(JSON.parse(readFileSync(path, "utf8")))
      .items;
  });
}

describe("公式テンプレートとの整合性", () => {
  it("標準テキストと違うカードの文章が、TEMPLATE_EXERCISE_VARIANTS と過不足なく一致する", () => {
    // 漏れると、触っていないテンプレートのカードが「編集済み」と判定され、画像を差し替えても文章が入れ替わらない
    const variants = loadAllTemplateItems()
      .filter((item) => {
        const preset = getSampleExercisePreset(item.imageSource);
        return preset === undefined || !isItemUnchangedFromPreset(item, preset);
      })
      .map((item) => ({
        imageId: item.imageSource,
        title: item.title,
        description: item.description,
        dosages: item.dosages,
        precautions: (item.precautions ?? []).map(({ value }) => value),
      }));
    const uniqueVariants = [
      ...new Map(
        variants.map((variant) => [JSON.stringify(variant), variant]),
      ).values(),
    ];

    expect(TEMPLATE_EXERCISE_VARIANTS).toEqual(uniqueVariants);
  });

  describe("PAST_TEMPLATE_EXERCISE_VARIANTS（以前の文章）", () => {
    // 比べる相手のテンプレートはもう残っていないため、書き写しの誤りのうち機械的に分かるものを検出する
    const variants = PAST_TEMPLATE_EXERCISE_VARIANTS.map(
      (variant) => [variant.title, variant.imageId, variant] as const
    );

    it.each(variants)("%s（%s）の画像 ID が実在する", (_title, imageId) => {
      expect(SAMPLE_IMAGES.map((image) => image.id)).toContain(imageId);
    });

    it.each(variants)(
      "%s（%s）が、今の標準テキスト・今のテンプレートの文章・ほかの以前の文章と重複しない",
      (_title, imageId, variant) => {
        const matches = [
          getSampleExercisePreset(imageId),
          ...getTemplateExerciseVariants(imageId),
        ].filter(
          (text) =>
            text !== undefined &&
            isItemUnchangedFromPreset(buildItemUpdatesFromPreset(variant), text)
        );

        expect(matches).toEqual([variant]);
      }
    );

    it.each(variants)(
      "%s（%s）が、保存・読み込みで変わらない（文字数の上限などを満たす）",
      (_title, imageId, variant) => {
        const item = {
          id: "test",
          order: 0,
          imageSource: imageId,
          ...buildItemUpdatesFromPreset(variant),
        };

        expect(editorItemSchema.safeParse(item)).toEqual({
          success: true,
          data: item,
        });
      }
    );
  });

  it("記号を除いて同じ文章なら、太字の位置も同じ", () => {
    // テンプレートのカードで「標準の運動名・説明を読み込む」を押したときに、太字が消えたり変わったりしないようにする
    const mismatches = loadAllTemplateItems().flatMap((item) => {
      const preset = getSampleExercisePreset(item.imageSource);
      const presetTexts = [
        preset?.description ?? "",
        ...(preset?.precautions ?? []),
      ];
      return [
        item.description,
        ...(item.precautions ?? []).map(({ value }) => value),
      ].filter((text) =>
        presetTexts.some(
          (presetText) =>
            presetText !== text &&
            parseBoldMarkup(presetText).text === parseBoldMarkup(text).text,
        ),
      );
    });

    expect(mismatches).toEqual([]);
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
