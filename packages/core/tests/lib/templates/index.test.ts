import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  getSampleImagePath,
  isSampleImage,
  LABELS,
  MAX_ITEM_COUNT,
  MAX_PRECAUTIONS_COUNT,
  TEXT_LIMITS,
} from "@rehab-grid/core/lib/constants";
import { projectFileSchema } from "@rehab-grid/core/lib/schemas";
import { resolveDosageLabels } from "@rehab-grid/core/lib/settings";
import {
  FEATURED_TEMPLATE_IDS,
  getTemplateById,
  getTemplatePreviewPath,
  TEMPLATES,
} from "@rehab-grid/core/lib/templates";
import { describe, expect, it } from "vitest";

/** packages/assets のルート */
const ASSETS_DIR = resolve(import.meta.dirname, "../../../../assets");

/** テンプレートの相対パスを packages/assets 内の project.json パスに変換する */
const toTemplateJsonPath = (templatePath: string) =>
  resolve(ASSETS_DIR, "templates", templatePath, "project.json");

/**
 * 既定ラベル「回数」の欄で読んでも意味が通る値か
 *
 * 「回数：30秒」とならないよう、秒数は「1回30秒」の形で書く
 */
const isReadableAsCount = (reps: string) =>
  !reps.includes("秒") || /^\d+回\d+秒$/.test(reps);

describe("lib/templates", () => {
  describe("TEMPLATES", () => {
    it("テンプレート配列が空でないこと", () => {
      expect(TEMPLATES.length).toBeGreaterThan(0);
    });

    it("各テンプレートが必須プロパティを持つこと", () => {
      TEMPLATES.forEach((template) => {
        expect(template).toHaveProperty("id");
        expect(template).toHaveProperty("name");
        expect(template).toHaveProperty("description");
        expect(template).toHaveProperty("cardCount");
        expect(template).toHaveProperty("path");
      });
    });

    it("各テンプレートの id が空でない文字列であること", () => {
      TEMPLATES.forEach((template) => {
        expect(typeof template.id).toBe("string");
        expect(template.id.length).toBeGreaterThan(0);
      });
    });

    it("各テンプレートの name が空でない文字列であること", () => {
      TEMPLATES.forEach((template) => {
        expect(typeof template.name).toBe("string");
        expect(template.name.length).toBeGreaterThan(0);
      });
    });

    it("各テンプレートの cardCount が正の整数であること", () => {
      TEMPLATES.forEach((template) => {
        expect(Number.isInteger(template.cardCount)).toBeTruthy();
        expect(template.cardCount).toBeGreaterThan(0);
      });
    });

    it("各テンプレートの path が空でない文字列であること", () => {
      TEMPLATES.forEach((template) => {
        expect(typeof template.path).toBe("string");
        expect(template.path.length).toBeGreaterThan(0);
      });
    });

    it("テンプレート ID が一意であること", () => {
      const ids = TEMPLATES.map((t) => t.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe("getTemplateById", () => {
    it("存在する ID で該当テンプレートを返す", () => {
      // TEMPLATES の最初の要素で検証（空配列は別テストで検証済み）
      const firstTemplate = TEMPLATES[0];
      if (firstTemplate === undefined) {
        throw new Error("TEMPLATES is empty");
      }

      const result = getTemplateById(firstTemplate.id);

      expect(result).toBeDefined();
      expect(result?.id).toBe(firstTemplate.id);
      expect(result?.name).toBe(firstTemplate.name);
    });

    it("存在しない ID で undefined を返す", () => {
      const result = getTemplateById("non-existent-id");

      expect(result).toBeUndefined();
    });

    it("空文字列で undefined を返す", () => {
      const result = getTemplateById("");

      expect(result).toBeUndefined();
    });

    it.each(TEMPLATES)(
      "テンプレート '$name' を ID '$id' で取得できる",
      (template) => {
        const result = getTemplateById(template.id);

        expect(result).toEqual(template);
      }
    );
  });

  describe("FEATURED_TEMPLATE_IDS", () => {
    it("6 件で重複がない", () => {
      expect(FEATURED_TEMPLATE_IDS).toHaveLength(6);
      expect(new Set(FEATURED_TEMPLATE_IDS).size).toBe(
        FEATURED_TEMPLATE_IDS.length
      );
    });

    it.each(FEATURED_TEMPLATE_IDS)(
      "おすすめのテンプレート '%s' が TEMPLATES に存在する",
      (id) => {
        expect(getTemplateById(id)).toBeDefined();
      }
    );
  });

  describe("getTemplatePreviewPath", () => {
    it("テンプレートのフォルダー直下の preview.webp を指す", () => {
      expect(
        getTemplatePreviewPath({
          id: "low-back-pain",
          name: "腰痛体操",
          description: "",
          cardCount: 6,
          path: "low-back-pain",
        })
      ).toBe("/templates/low-back-pain/preview.webp");
    });

    // テンプレートを追加して scripts/generate-template-previews.mjs の実行を忘れると落ちる
    it.each(TEMPLATES)(
      "テンプレート '$id' の仕上がりサムネイルが存在する",
      (template) => {
        const filePath = resolve(
          ASSETS_DIR,
          `.${getTemplatePreviewPath(template)}`
        );
        expect(existsSync(filePath), `missing: ${filePath}`).toBeTruthy();
      }
    );
  });

  describe("TEMPLATES と project.json 実ファイルの整合性", () => {
    it.each(TEMPLATES)(
      "テンプレート '$id' の project.json が存在しスキーマとメタデータに一致する",
      (template) => {
        const jsonPath = toTemplateJsonPath(template.path);
        expect(existsSync(jsonPath), `missing: ${jsonPath}`).toBeTruthy();

        const raw: unknown = JSON.parse(readFileSync(jsonPath, "utf8"));
        const project = projectFileSchema.parse(raw);
        expect(project.meta.title).toBe(template.name);
        expect(project.meta.title.length).toBeLessThanOrEqual(
          TEXT_LIMITS.projectTitle
        );
        expect(project.items).toHaveLength(template.cardCount);
        expect(project.items.length).toBeLessThanOrEqual(MAX_ITEM_COUNT);

        // 主力レイアウト（grid1 / grid2 / slide）のみで構成されていること
        expect(["grid1", "grid2", "slide"]).toContain(
          project.settings.layoutType
        );

        project.items.forEach((item, index) => {
          expect(item.order).toBe(index);
          expect(isSampleImage(item.imageSource)).toBeTruthy();
          expect(getSampleImagePath(item.imageSource)).toBeDefined();
          expect(item.title.length).toBeGreaterThan(0);
          expect(item.title.length).toBeLessThanOrEqual(TEXT_LIMITS.title);
          expect(item.description.length).toBeLessThanOrEqual(
            TEXT_LIMITS.description
          );

          expect((item.precautions ?? []).length).toBeLessThanOrEqual(
            MAX_PRECAUTIONS_COUNT
          );

          // 用量は下ラベル（「回数」「セット」「頻度」）と単位が重複しない非空文字列であること
          expect(item.dosages?.reps.length).toBeGreaterThan(0);
          expect(item.dosages?.sets.length).toBeGreaterThan(0);
          expect(item.dosages?.frequency.length).toBeGreaterThan(0);
          expect(item.dosages?.reps).not.toMatch(/回$/);
          expect(item.dosages?.sets).not.toMatch(/セット$/);
        });

        // ラベルが既定の「回数」のままなら、秒数は「1回30秒」の形で書かれていること
        // （「秒数」などにラベルを変えたテンプレートは対象外）
        const repsLabel = resolveDosageLabels(project.settings.dosageLabels).reps;
        const unreadableReps = project.items
          .map((item) => item.dosages?.reps ?? "")
          .filter((reps) => repsLabel === LABELS.reps && !isReadableAsCount(reps));
        expect(unreadableReps).toEqual([]);

        // 切り詰め（スキーマの slice）が起きていないことを raw JSON と比較して検証
        expect(project).toEqual(raw);
      }
    );
  });
});
