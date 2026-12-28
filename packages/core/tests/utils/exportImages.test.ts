// @vitest-environment node
import { countCardsWithMissingImage } from "@rehab-grid/core/utils/exportImages";
import { describe, expect, it, vi } from "vitest";

import { createTestItem } from "../lib/pdf/pdfTestUtils";

vi.mock("@/lib/db", () => ({ db: {} }));

describe("countCardsWithMissingImage", () => {
  it("画像を設定しているのに、出力データに画像がないカードを数える", () => {
    const items = [
      createTestItem({ id: "item-1", imageSource: "imgOk" }),
      createTestItem({ id: "item-2", imageSource: "img-missing" }),
    ];

    expect(
      countCardsWithMissingImage({ items, images: { imgOk: "data:" } })
    ).toBe(1);
  });

  it("画像を設定していないカードは数えない", () => {
    const items = [createTestItem({ imageSource: "" })];

    expect(countCardsWithMissingImage({ items, images: {} })).toBe(0);
  });

  it("欠けた画像を2枚のカードで使っていれば、2と数える", () => {
    const items = [
      createTestItem({ id: "item-1", imageSource: "img-missing" }),
      createTestItem({ id: "item-2", imageSource: "img-missing" }),
    ];

    expect(countCardsWithMissingImage({ items, images: {} })).toBe(2);
  });

  it("画像IDが Object の組み込みの名前と同じでも、欠けていれば数える", () => {
    const items = [createTestItem({ imageSource: "toString" })];

    expect(countCardsWithMissingImage({ items, images: {} })).toBe(1);
  });
});
