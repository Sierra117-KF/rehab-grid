import { describe, expect, it } from "vitest";

import { normalizePdfText } from "@/lib/pdf/normalizeText";

describe("normalizePdfText", () => {
  it.each([
    ["BOM", "\uFEFF"],
    ["双方向制御文字", "\u202A\u202C\u202E\u2066\u2069\u200E"],
    ["ゼロ幅スペース・ZWNJ・Word Joiner", "\u200B\u200C\u2060"],
    ["絵文字をつながない ZWJ", "\u200D"],
    ["ソフトハイフン", "\u00AD"],
    ["制御文字", "\u0000\u0007\u007F\u0080\u0085"],
  ])("%s を取り除く", (_, chars) => {
    expect(normalizePdfText(`膝を${chars}伸ばす`)).toBe("膝を伸ばす");
  });

  it.each([
    ["タブ", "\t"],
    ["NBSP", "\u00A0"],
    ["各種の幅の空白", "\u2003"],
    ["数式用の空白", "\u205F"],
    ["行区切り", "\u2028"],
  ])("%s を半角の空白に置き換える", (_, char) => {
    expect(normalizePdfText(`10回${char}3セット`)).toBe("10回 3セット");
  });

  it("改行は LF にそろえ、全角の空白・異体字セレクタ・絵文字をつなぐ ZWJ は残す", () => {
    expect(normalizePdfText("a\r\nb\rc\n　葛\u{E0100}")).toBe(
      "a\nb\nc\n　葛\u{E0100}"
    );
    expect(normalizePdfText("👨\u200D👩\u200D👧")).toBe("👨\u200D👩\u200D👧");
  });
});
