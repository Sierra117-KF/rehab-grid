import { describe, expect, it } from "vitest";

import { splitPdfWord } from "@/lib/pdf/hyphenation";

describe("splitPdfWord", () => {
  it.each([
    ["日本語", ["日", "本", "語"]],
    ["ｒｑ", ["ｒ", "ｑ"]],
    ["﨑﨑", ["﨑", "﨑"]],
    ["10回", ["1", "0", "回"]],
    ["Hello", ["Hello"]],
  ])("%s を折り返せる単位に分け、行末にハイフンを付けない", (word, parts) => {
    expect(splitPdfWord(word)).toEqual(
      parts.map((string) => ({ string, hyphen: null }))
    );
  });
});
