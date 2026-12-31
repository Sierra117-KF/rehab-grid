// @vitest-environment node
import { defaultIfEmpty } from "@rehab-grid/core/utils/defaultIfEmpty";
import { describe, expect, it } from "vitest";

describe("defaultIfEmpty", () => {
  it("空文字なら既定値を返す", () => {
    expect(defaultIfEmpty("", "無題")).toBe("無題");
  });

  it("空文字でなければ、空白だけでも元の文字列を返す", () => {
    expect(defaultIfEmpty("スクワット", "無題")).toBe("スクワット");
    expect(defaultIfEmpty(" ", "無題")).toBe(" ");
  });
});
