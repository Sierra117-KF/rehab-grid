// @vitest-environment node
import {
  createCardsFromImagesMessage,
  createCardsSkippedAtLimitMessage,
  createEmptyStateShowAllTemplatesLabel,
  createImagesFailedMessage,
  createNonImageFilesIgnoredMessage,
  createUnprintableCharsWarning,
  MAX_ITEM_COUNT,
} from "@rehab-grid/core/lib/constants";
import { describe, expect, it } from "vitest";

describe("写真からカードを作るときのメッセージ", () => {
  it("作った枚数を伝える", () => {
    expect(createCardsFromImagesMessage(3)).toBe(
      "写真から3枚のカードを作りました"
    );
  });

  it("上限で止まったときは、ライブラリにだけ追加した枚数を添える", () => {
    expect(createCardsFromImagesMessage(1, 2)).toBe(
      `写真から1枚のカードを作りました（上限${String(MAX_ITEM_COUNT)}枚のため、2枚は画像ライブラリにだけ追加しました）`
    );
  });

  it("すでに上限のときは、ライブラリにだけ追加したことを伝える", () => {
    expect(createCardsSkippedAtLimitMessage(2)).toBe(
      `カードは上限（${String(MAX_ITEM_COUNT)}枚）のため、2枚は画像ライブラリにだけ追加しました`
    );
  });

  it("取り込めなかった枚数と、無視したファイルの件数を伝える", () => {
    expect(createImagesFailedMessage(1)).toBe("1枚の画像を取り込めませんでした");
    expect(createNonImageFilesIgnoredMessage(2)).toBe(
      "画像ではない2件のファイルは取り込みませんでした"
    );
  });
});

describe("createEmptyStateShowAllTemplatesLabel", () => {
  it("テンプレートの件数を括弧で添える", () => {
    expect(createEmptyStateShowAllTemplatesLabel(14)).toBe("すべて見る（14）");
  });
});

describe("createUnprintableCharsWarning", () => {
  it("印刷できない文字を並べて伝える", () => {
    expect(createUnprintableCharsWarning(["☑", "😊"])).toBe(
      "「☑」「😊」は PDF に正しく印刷できません。別の文字に置き換えて、もう一度出力してください"
    );
  });

  it("10 文字を超えた分は、文字数だけを伝える", () => {
    const message = createUnprintableCharsWarning(Array.from("abcdefghijkl"));

    expect(message).toContain("「j」ほか2文字は");
    expect(message).not.toContain("「k」");
  });
});
