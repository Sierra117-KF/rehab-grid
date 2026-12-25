// @vitest-environment node
/**
 * utils/boldMarkup.ts のユニットテスト
 */

import { describe, expect, it } from "vitest";

import {
  parseBoldMarkup,
  toBoldSegments,
  toggleBoldMarkup,
} from "@/utils/boldMarkup";

/** 太字の範囲を、該当する文字列にして取り出す */
function getBoldTexts(source: string): string[] {
  const { text, boldRanges } = parseBoldMarkup(source);
  return boldRanges.map(({ start, end }) => text.slice(start, end));
}

describe("parseBoldMarkup", () => {
  it("複数の太字の記号を外し、外した後の位置で範囲を返す", () => {
    expect(parseBoldMarkup("膝を**ゆっくり**伸ばして**5秒**止める")).toEqual({
      text: "膝をゆっくり伸ばして5秒止める",
      boldRanges: [
        { start: 2, end: 6 },
        { start: 10, end: 12 },
      ],
    });
  });

  it("記号がなければ、そのまま返す", () => {
    expect(parseBoldMarkup("膝を伸ばす")).toEqual({
      text: "膝を伸ばす",
      boldRanges: [],
    });
  });

  it.each([
    ["閉じていない", "**膝を伸ばす"],
    ["中身が空", "膝を****伸ばす"],
    ["改行（LF）をまたぐ", "**膝を\n伸ばす**"],
    ["改行（CRLF）をまたぐ", "**膝を\r\n伸ばす**"],
    ["記号が 1 つずつ", "*膝*を伸ばす"],
  ])("%s ものは、記号を文字として残す", (_name, source) => {
    expect(parseBoldMarkup(source)).toEqual({ text: source, boldRanges: [] });
  });

  it("記号が 3 つ続くときは、余った 1 つを文字として残す", () => {
    expect(parseBoldMarkup("***膝***")).toEqual({
      text: "*膝*",
      boldRanges: [{ start: 1, end: 2 }],
    });
  });

  it.each([
    ["半角かっこ", "膝を**(テスト)**伸ばす", "(テスト)"],
    ["全角かっこ", "膝を**（テスト）**伸ばす", "（テスト）"],
    ["かぎかっこ", "膝を**「テスト」**伸ばす", "「テスト」"],
    ["句点", "膝を**伸ばす。**次に曲げる", "伸ばす。"],
    ["空白", "膝を** 伸ばす **曲げる", " 伸ばす "],
  ])(
    "一般的な Markdown と違い、囲んだ端が%sでも太字にする",
    (_name, source, expected) => {
      expect(getBoldTexts(source)).toEqual([expected]);
      expect(parseBoldMarkup(source).text).not.toContain("*");
    }
  );

  it("閉じ忘れの前にある太字は有効にする", () => {
    expect(getBoldTexts("**膝**を**伸ばす")).toEqual(["膝"]);
  });
});

describe("toBoldSegments", () => {
  it("太字の範囲がなければ、表示する文章のまま 1 つで返す", () => {
    expect(toBoldSegments("膝を伸ばす", "膝を…", [])).toEqual([
      { text: "膝を…", bold: false },
    ]);
  });

  it("太字の範囲に沿って分ける", () => {
    expect(
      toBoldSegments("膝をゆっくり伸ばす", "膝をゆっくり伸ばす", [
        { start: 2, end: 6 },
      ])
    ).toEqual([
      { text: "膝を", bold: false },
      { text: "ゆっくり", bold: true },
      { text: "伸ばす", bold: false },
    ]);
  });

  it("太字の途中で切り詰めた「…」は太字にする", () => {
    expect(
      toBoldSegments("膝をゆっくり伸ばす", "膝をゆっ…", [{ start: 2, end: 6 }])
    ).toEqual([
      { text: "膝を", bold: false },
      { text: "ゆっ…", bold: true },
    ]);
  });

  it("太字の後ろで切り詰めた「…」は太字にしない", () => {
    expect(
      toBoldSegments("膝をゆっくり伸ばす", "膝をゆっくり伸…", [
        { start: 2, end: 6 },
      ]).at(-1)
    ).toEqual({ text: "伸…", bold: false });
  });

  it.each([
    [
      "太字でない",
      "あいう**…**えお",
      [{ text: "あいう…", bold: false }],
    ],
    ["太字の", "**あいう**…えお", [{ text: "あいう…", bold: true }]],
  ])(
    "切り詰めた位置に元からの「…」があっても、%s直前の文字に太さを合わせる",
    (_name, source, expected) => {
      const { text, boldRanges } = parseBoldMarkup(source);
      expect(toBoldSegments(text, "あいう…", boldRanges)).toEqual(expected);
    }
  );

  it("切り詰めていなければ、文末の「…」は元の太さのままにする（末尾の空白だけ落ちた場合も）", () => {
    const { text, boldRanges } = parseBoldMarkup("あいう**…** \n");
    expect(toBoldSegments(text, "あいう…", boldRanges)).toEqual([
      { text: "あいう", bold: false },
      { text: "…", bold: true },
    ]);
  });

  it("「…」だけになったときは太字にしない", () => {
    expect(toBoldSegments("膝", "…", [{ start: 0, end: 1 }])).toEqual([
      { text: "…", bold: false },
    ]);
  });

  it("長い英数字に挿入した改行があっても、太字の範囲がずれない", () => {
    expect(
      toBoldSegments("abcdefgh", "abc\ndef\ngh", [{ start: 2, end: 5 }])
    ).toEqual([
      { text: "ab", bold: false },
      { text: "c\nde", bold: true },
      { text: "f\ngh", bold: false },
    ]);
  });

  it("元からある改行は、挿入した改行と区別して位置を進める", () => {
    expect(
      toBoldSegments("ab\ncd", "ab\ncd", [{ start: 3, end: 4 }])
    ).toEqual([
      { text: "ab\n", bold: false },
      { text: "c", bold: true },
      { text: "d", bold: false },
    ]);
  });
});

describe("toggleBoldMarkup", () => {
  const MAX_LENGTH = 50;

  it("選択範囲を囲み、同じ文字を選んだ状態の位置を返す", () => {
    expect(toggleBoldMarkup("膝を伸ばす", 2, 5, MAX_LENGTH)).toEqual({
      value: "膝を**伸ばす**",
      selectionStart: 4,
      selectionEnd: 7,
    });
  });

  it.each([
    ["記号ごと", 2, 9],
    ["記号の内側", 4, 7],
    ["太字の一部", 5, 6],
  ])("%s 選んでいれば、太字を外す", (_name, start, end) => {
    expect(toggleBoldMarkup("膝を**伸ばす**", start, end, MAX_LENGTH)).toEqual({
      value: "膝を伸ばす",
      selectionStart: 2,
      selectionEnd: 5,
    });
  });

  it("2 つの太字に挟まれた文字は、太字とみなさずに囲む", () => {
    expect(toggleBoldMarkup("**a**b**c**", 5, 6, MAX_LENGTH)?.value).toBe(
      "**a****b****c**"
    );
    expect(getBoldTexts("**a****b****c**")).toEqual(["a", "b", "c"]);
  });

  it.each([
    ["選択がない", "膝を伸ばす", 2, 2],
    ["改行をまたぐ", "膝を\n伸ばす", 1, 4],
    ["太字の境目をまたぐ", "膝を**伸ばす**", 0, 5],
    ["閉じていない記号の後ろで、囲んでも太字にならない", "**膝を伸ばす", 4, 6],
  ])("%s ときは何もしない", (_name, source, start, end) => {
    expect(toggleBoldMarkup(source, start, end, MAX_LENGTH)).toBeNull();
  });

  it("残り 4 文字なら囲め、3 文字なら囲まない", () => {
    expect(toggleBoldMarkup("あ".repeat(46), 0, 2, MAX_LENGTH)).not.toBeNull();
    expect(toggleBoldMarkup("あ".repeat(47), 0, 2, MAX_LENGTH)).toBeNull();
  });

  it("文字数が上限いっぱいでも、太字を外せる", () => {
    const source = `**膝**${"あ".repeat(45)}`;
    expect(source).toHaveLength(MAX_LENGTH);
    expect(toggleBoldMarkup(source, 2, 3, MAX_LENGTH)?.value).toBe(
      `膝${"あ".repeat(45)}`
    );
  });
});
