// @vitest-environment node
import { getCropRect } from "@rehab-grid/core/utils/imageEdit";
import {
  createTwoPanelSlot,
  getTwoPanelImageName,
  hitTestTwoPanel,
  saveTwoPanelImage,
  TWO_PANEL_ASPECT_RATIO,
  TWO_PANEL_CANVAS_SIZE,
  TWO_PANEL_LAYOUT,
} from "@rehab-grid/core/utils/twoPanelImage";
import { afterEach, describe, expect, it, vi } from "vitest";

const { mockSaveImage } = vi.hoisted(() => ({
  mockSaveImage:
    vi.fn<(id: string, blob: Blob, fileName?: string) => Promise<void>>(),
}));

vi.mock("@rehab-grid/core/lib/db", () => ({
  saveImage: mockSaveImage,
}));

vi.mock("nanoid", () => ({ nanoid: () => "two-panel-id" }));

describe("2分割レイアウト定数", () => {
  it("全体サイズが 1200×720（高さがちょうど 720）である", () => {
    expect(TWO_PANEL_CANVAS_SIZE).toEqual({ width: 1200, height: 720 });
  });

  it("左右のコマが中央（x=600）を挟んで鏡像の位置にあり、全体に収まる", () => {
    const { left, right } = TWO_PANEL_LAYOUT;
    const centerX = TWO_PANEL_CANVAS_SIZE.width / 2;

    expect(left.width).toBe(right.width);
    expect(left.height).toBe(right.height);
    expect(left.y).toBe(right.y);
    // 左コマの右端と右コマの左端が、中央 x=600 から等距離
    expect(centerX - (left.x + left.width)).toBe(right.x - centerX);
    // 左余白と右余白が等しい
    expect(left.x).toBe(TWO_PANEL_CANVAS_SIZE.width - (right.x + right.width));
    // 上下も全体に収まり、上下余白が等しい
    expect(left.y).toBe(TWO_PANEL_CANVAS_SIZE.height - (left.y + left.height));
  });
});

describe("hitTestTwoPanel", () => {
  it.each([
    ["左コマ中央", 0.25, 0.5, "left"],
    ["右コマ中央", 0.75, 0.5, "right"],
    ["中央の隙間", 0.5, 0.5, null],
    ["左の外側余白", 0.005, 0.5, null],
    ["右の外側余白", 0.995, 0.5, null],
    ["上の外側余白", 0.25, 0.005, null],
    ["下の外側余白", 0.75, 0.995, null],
  ] as const)("%s (%s, %s) → %s", (_label, viewX, viewY, expected) => {
    expect(hitTestTwoPanel(viewX, viewY)).toBe(expected);
  });
});

describe("createTwoPanelSlot", () => {
  it.each([
    ["横長画像", 1600, 900],
    ["縦長画像", 600, 1200],
  ])("%s でトリミング枠がコマの縦横比になり、中央に来る", (_label, width, height) => {
    const dummySource: ImageBitmap = {
      width,
      height,
      close: () => undefined,
    };
    const slot = createTwoPanelSlot({
      image: { source: dummySource, width, height },
      displayName: "開始",
    });

    expect(slot.displayName).toBe("開始");
    expect(slot.crop).toEqual({ zoom: 1, centerX: 0.5, centerY: 0.5 });

    const rect = getCropRect(width, height, slot.crop, TWO_PANEL_ASPECT_RATIO);
    expect(rect.width / rect.height).toBeCloseTo(TWO_PANEL_ASPECT_RATIO, 5);
    expect(rect.x + rect.width / 2).toBeCloseTo(width / 2, 5);
    expect(rect.y + rect.height / 2).toBeCloseTo(height / 2, 5);
  });
});

describe("getTwoPanelImageName", () => {
  it.each([
    ["開始", "終了", "開始_終了_2分割"],
    ["  開始  ", " 終了 ", "開始_終了_2分割"],
    ["スクワット", "スクワット", "スクワット_2分割"],
    ["開始", "", "開始_2分割"],
    ["", "終了", "終了_2分割"],
    ["", "", "2分割画像"],
    ["   ", "  ", "2分割画像"],
    // すでに _2分割 が付いている画像を並べても接尾辞を重ねない
    ["開始_2分割", "終了_2分割", "開始_終了_2分割"],
    ["開始_2分割", "開始", "開始_2分割"],
    ["_2分割", "", "2分割画像"],
  ])("%s + %s → %s", (leftName, rightName, expected) => {
    expect(getTwoPanelImageName(leftName, rightName)).toBe(expected);
  });
});

describe("saveTwoPanelImage", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("新しいIDと合成用の名前で保存し、そのIDを返す", async () => {
    const blob = new Blob(["x"], { type: "image/webp" });

    const imageId = await saveTwoPanelImage(blob, "開始", "終了");

    expect(imageId).toBe("two-panel-id");
    expect(mockSaveImage).toHaveBeenCalledWith(
      "two-panel-id",
      blob,
      "開始_終了_2分割"
    );
  });
});
