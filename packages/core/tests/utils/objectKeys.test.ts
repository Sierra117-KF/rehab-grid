// @vitest-environment node
import { objectKeys } from "@rehab-grid/core/utils/objectKeys";
import { describe, expect, it } from "vitest";

describe("objectKeys", () => {
  it("値が undefined のキーも含めて、定義順に返す", () => {
    expect(objectKeys({ title: "スクワット", order: undefined })).toEqual([
      "title",
      "order",
    ]);
  });

  it("空のオブジェクトなら空の配列を返す", () => {
    expect(objectKeys({})).toEqual([]);
  });
});
