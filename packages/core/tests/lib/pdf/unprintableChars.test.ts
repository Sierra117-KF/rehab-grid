// @vitest-environment node
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import { type EditorItem } from "@rehab-grid/core/types";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { buildPdfDocument } from "@/lib/pdf/document";
import { collectUnprintableChars } from "@/lib/pdf/unprintableChars";

import { createTestItem, createTestMeta } from "./pdfTestUtils";

/** ☑・𠮷・😊 だけ字形がないフォント */
const hasGlyph = (codePoint: number) =>
  !["☑", "𠮷", "😊"].includes(String.fromCodePoint(codePoint));

/** 指導箋の PDF を組み立てて、印刷できない文字を集める */
function collectFromProject(title: string, items: EditorItem[]): string[] {
  return collectUnprintableChars(
    buildPdfDocument({
      meta: createTestMeta({ title }),
      settings: resolveProjectSettings({}),
      items,
      images: {},
    }),
    hasGlyph
  );
}

describe("collectUnprintableChars", () => {
  it("タイトルとカードから、字形のない文字を重複なしで集める（サロゲートペアも 1 文字）", () => {
    const items = [
      createTestItem({ title: "☑ 膝を伸ばす", description: "𠮷田様 😊 ☑" }),
    ];

    expect(collectFromProject("𠮷田様の運動", items)).toEqual([
      "𠮷",
      "☑",
      "😊",
    ]);
  });

  it("すべて印刷できるときは空配列を返す", () => {
    expect(collectFromProject("膝の運動", [createTestItem()])).toEqual([]);
  });

  it("改行と異体字セレクタは、字形がなくても化けないので集めない", () => {
    const text = createElement("TEXT", null, "a\n\uFE0F\u{E0100}");

    expect(collectUnprintableChars(text, (cp) => cp === 0x61)).toEqual([]);
  });

  it("複数のコードポイントでできた絵文字は、見た目の 1 文字にまとめる", () => {
    const text = createElement("TEXT", null, "🇯🇵👍🏻1️⃣👨\u200D👩\u200D👧1");

    expect(collectUnprintableChars(text, (cp) => cp === 0x31)).toEqual([
      "🇯🇵",
      "👍🏻",
      "1️⃣",
      "👨\u200D👩\u200D👧",
    ]);
  });
});
