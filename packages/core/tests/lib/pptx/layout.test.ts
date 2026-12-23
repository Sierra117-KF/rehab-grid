// @vitest-environment node
/**
 * lib/pptx/layout.ts のユニットテスト
 */

import {
  PPTX_RIGHT_COLUMN_SCALES,
  PPTX_SLIDE_SIZE_A4_LANDSCAPE,
} from "@rehab-grid/core/lib/constants";
import { type PptxRect } from "@rehab-grid/core/types";
import { describe, expect, it } from "vitest";

import {
  computePptxRightColumnLayout,
  computePptxSlideGeometry,
  fitImageRect,
  ptToInches,
  toInchRect,
  toPptxHex,
} from "@/lib/pptx/layout";

/** 矩形の下端 */
function bottom(rect: PptxRect): number {
  return rect.y + rect.h;
}

/** 矩形 inner が outer の中に収まっているか（浮動小数点の誤差は許容する） */
function expectInside(inner: PptxRect, outer: PptxRect): void {
  const epsilon = 1e-6;
  expect(inner.x).toBeGreaterThanOrEqual(outer.x - epsilon);
  expect(inner.y).toBeGreaterThanOrEqual(outer.y - epsilon);
  expect(inner.x + inner.w).toBeLessThanOrEqual(outer.x + outer.w + epsilon);
  expect(bottom(inner)).toBeLessThanOrEqual(bottom(outer) + epsilon);
}

/** 注意点を作る */
function precautions(values: string[]) {
  return values.map((value, index) => ({ id: `p-${String(index)}`, value }));
}

describe("ptToInches / toInchRect", () => {
  it("72pt を 1 インチとして変換する", () => {
    expect(ptToInches(72)).toBe(1);
    expect(ptToInches(36)).toBe(0.5);
    expect(toInchRect({ x: 72, y: 144, w: 36, h: 18 })).toEqual({
      x: 1,
      y: 2,
      w: 0.5,
      h: 0.25,
    });
  });
});

describe("toPptxHex", () => {
  it("先頭の # を外して大文字にする", () => {
    expect(toPptxHex("#3b82f6")).toBe("3B82F6");
    expect(toPptxHex("#FFFFFF")).toBe("FFFFFF");
  });
});

describe("fitImageRect", () => {
  /** 5:3 の画像の枠 */
  const box: PptxRect = { x: 10, y: 20, w: 500, h: 300 };

  it.each([
    // [名前, 幅, 高さ, 期待する矩形]
    ["16:9", 1920, 1080, { x: 10, y: 29.375, w: 500, h: 281.25 }],
    ["1:1", 800, 800, { x: 110, y: 20, w: 300, h: 300 }],
    ["3:4", 600, 800, { x: 147.5, y: 20, w: 225, h: 300 }],
    ["5:3", 1000, 600, { x: 10, y: 20, w: 500, h: 300 }],
  ] as const)(
    "%s の画像は縦横比を保ったまま枠に収め、中央に置く",
    (_name, width, height, expected) => {
      const rect = fitImageRect(box, width, height);

      expect(rect.x).toBeCloseTo(expected.x, 6);
      expect(rect.y).toBeCloseTo(expected.y, 6);
      expect(rect.w).toBeCloseTo(expected.w, 6);
      expect(rect.h).toBeCloseTo(expected.h, 6);
      expect(rect.w / rect.h).toBeCloseTo(width / height, 6);
      expectInside(rect, box);
    }
  );

  it("寸法が 0 や非有限の画像は枠をそのまま返す", () => {
    expect(fitImageRect(box, 0, 100)).toEqual(box);
    expect(fitImageRect(box, -10, 100)).toEqual(box);
    expect(fitImageRect(box, Number.NaN, 100)).toEqual(box);
    expect(fitImageRect(box, Number.POSITIVE_INFINITY, 100)).toEqual(box);
  });
});

describe("computePptxSlideGeometry", () => {
  describe("A4 横", () => {
    const geometry = computePptxSlideGeometry(PPTX_SLIDE_SIZE_A4_LANDSCAPE);

    it("PDF のスライド形式と同じ位置・大きさになる", () => {
      expect(geometry.content).toEqual({ x: 40, y: 40, w: 761.89, h: 515.28 });
      // ヘッダー 35pt（下の余白 4pt を除いた行）の下に線、12pt 空けてカード
      expect(geometry.headerRow.h).toBe(31);
      expect(geometry.headerLineY).toBe(75);
      expect(geometry.card.y).toBe(87);
      expect(geometry.card.w).toBeCloseTo(761.89, 6);
      expect(geometry.card.h).toBeCloseTo(460.28, 6);
      // カードの内側（枠線 1 + 余白 16）
      expect(geometry.titleRow.x).toBe(57);
      expect(geometry.titleRow.y).toBe(104);
      expect(geometry.leftColumn.y).toBeCloseTo(150.752, 6);
      expect(geometry.leftColumn.w).toBeCloseTo(424.734, 6);
      expect(geometry.leftColumn.h).toBeCloseTo(379.528, 6);
      expect(geometry.rightColumn.x).toBeCloseTo(501.734, 6);
      expect(geometry.rightColumn.w).toBeCloseTo(283.156, 6);
      expect(geometry.imageHeight).toBeCloseTo(254.8404, 6);
    });

    it("全要素がスライド内に収まり、互いに重ならない", () => {
      const slide: PptxRect = { x: 0, y: 0, w: 841.89, h: 595.28 };
      const { card, titleRow, leftColumn, rightColumn, footer } = geometry;

      expectInside(card, slide);
      expectInside(footer, slide);
      expectInside(titleRow, card);
      expectInside(leftColumn, card);
      expectInside(rightColumn, card);
      expect(bottom(geometry.headerRow)).toBeLessThanOrEqual(
        geometry.headerLineY
      );
      expect(geometry.headerLineY).toBeLessThan(card.y);
      expect(bottom(titleRow)).toBeLessThanOrEqual(leftColumn.y);
      expect(leftColumn.x + leftColumn.w).toBeLessThan(rightColumn.x);
      expect(bottom(card)).toBeLessThan(footer.y);
    });
  });

  it("別のスライドサイズでは寸法がその大きさに合わせて変わる", () => {
    // 16:9（13.333" × 7.5"）
    const geometry = computePptxSlideGeometry({
      name: "WIDE",
      widthPt: 960,
      heightPt: 540,
    });

    expect(geometry.content.w).toBe(880);
    expect(geometry.card.w).toBe(880);
    // 460 − ヘッダー 35 − 間隔 12 − 下端の余裕 8
    expect(geometry.card.h).toBeCloseTo(405, 6);
    // (880 − 34 − 20) × 0.6
    expect(geometry.leftColumn.w).toBeCloseTo(495.6, 6);
    expect(geometry.footer.y + geometry.footer.h).toBeCloseTo(520, 6);
  });
});

describe("computePptxRightColumnLayout", () => {
  const { rightColumn } = computePptxSlideGeometry(PPTX_SLIDE_SIZE_A4_LANDSCAPE);
  /** 下限の倍率 */
  const minScale = 0.72;

  it("通常の入力は縮小せず、説明と注意点を重ならないよう縦中央に置く", () => {
    const layout = computePptxRightColumnLayout(
      {
        description:
          "椅子に浅く座り、背筋を伸ばします。片方の膝をゆっくり伸ばして5秒止め、ゆっくり下ろします。左右交互に行いましょう。反対側も同様に行います。",
        precautions: precautions([
          "痛みが出たら中止してください",
          "呼吸を止めずに行いましょう",
          "反動をつけないでください",
        ]),
      },
      rightColumn,
      "color"
    );

    expect(layout.scale).toBe(1);
    expect(layout.fits).toBeTruthy();
    expect(layout.description?.fontSize).toBe(14);
    // 行間は pt 固定（14pt × 1.4）
    expect(layout.description?.lineSpacing).toBeCloseTo(19.6, 6);
    expect(layout.precautions?.textFontSize).toBe(13);
    expect(layout.precautions?.lineSpacing).toBeCloseTo(16.9, 6);

    const description = layout.description?.rect;
    const box = layout.precautions?.rect;
    expect(description).toBeDefined();
    expect(box).toBeDefined();
    if (!description || !box) return;
    expectInside(description, rightColumn);
    expectInside(box, rightColumn);
    expect(bottom(description)).toBeLessThanOrEqual(box.y);
    // 上下の余白が等しい（縦中央）
    expect(description.y - rightColumn.y).toBeCloseTo(
      bottom(rightColumn) - bottom(box),
      6
    );
  });

  it.each(["color", "monochrome"] as const)(
    "最悪の入力（説明 200 文字＋注意点 5 件×50 文字）でも、下限 0.72 までの縮小で切り詰めずに収める（%s）",
    (printColorMode) => {
      const description = "ゆっくり膝を伸ばして5秒止めます。".repeat(12).slice(0, 200);
      const longPrecaution = "痛みやしびれが出たときはすぐに中止し、無理をせず担当のセラピストに相談しましょう。".slice(0, 50);
      const layout = computePptxRightColumnLayout(
        {
          description,
          precautions: precautions(Array.from({ length: 5 }, () => longPrecaution)),
        },
        rightColumn,
        printColorMode
      );

      expect(layout.scale).toBeLessThan(1);
      expect(layout.scale).toBeGreaterThanOrEqual(minScale);
      expect(PPTX_RIGHT_COLUMN_SCALES).toContain(layout.scale);
      expect(layout.fits).toBeTruthy();
      // 注意点は切り詰めずに全文を持つ
      expect(layout.precautions?.lines.map((line) => line.text)).toEqual(
        Array.from({ length: 5 }, () => `• ${longPrecaution}`)
      );

      const descriptionRect = layout.description?.rect;
      const box = layout.precautions?.rect;
      if (!descriptionRect || !box) throw new Error("配置がありません");
      expectInside(descriptionRect, rightColumn);
      expectInside(box, rightColumn);
      expect(bottom(descriptionRect)).toBeLessThanOrEqual(box.y);
    }
  );

  describe("カードごとの文字サイズ", () => {
    const SHORT_ITEM = {
      description: "背筋を伸ばして座ります。",
      precautions: precautions(["無理をしない"]),
    };
    const XLARGE_BOLD = {
      descriptionSize: "xlarge",
      descriptionBold: true,
      precautionSize: "xlarge",
      precautionBold: true,
    } as const;
    /** 右の列に収めるために縮小が必要な長文 */
    const LONG_ITEM = {
      description: "ゆっくり膝を伸ばして5秒止めます。".repeat(12).slice(0, 200),
      precautions: precautions(
        Array.from({ length: 5 }, () =>
          "痛みやしびれが出たときはすぐに中止し、無理をせず担当のセラピストに相談しましょう。".slice(0, 50)
        )
      ),
    };

    it("短い文章は選んだサイズのまま置き、注意点の見出しも同じ倍率にする", () => {
      const layout = computePptxRightColumnLayout(
        {
          ...SHORT_ITEM,
          textStyle: { descriptionSize: "large", precautionSize: "xlarge" },
        },
        rightColumn,
        "color"
      );

      expect(layout.scale).toBe(1.5);
      expect(layout.fits).toBeTruthy();
      expect(layout.description?.fontSize).toBe(17.5);
      expect(layout.precautions?.titleFontSize).toBe(19.5);
      expect(layout.precautions?.textFontSize).toBe(19.5);
    });

    it("説明だけ特大なら、注意点は見出しも本文も標準サイズのままにする", () => {
      const layout = computePptxRightColumnLayout(
        { ...SHORT_ITEM, textStyle: { descriptionSize: "xlarge" } },
        rightColumn,
        "color"
      );

      expect(layout.description?.fontSize).toBe(21);
      expect(layout.precautions?.titleFontSize).toBe(13);
      expect(layout.precautions?.textFontSize).toBe(13);
    });

    it("標準を明示しても、未設定と同じ配置になる", () => {
      expect(
        computePptxRightColumnLayout(
          {
            ...LONG_ITEM,
            textStyle: { descriptionSize: "standard", precautionBold: false },
          },
          rightColumn,
          "color"
        )
      ).toEqual(computePptxRightColumnLayout(LONG_ITEM, rightColumn, "color"));
    });

    it.each(["color", "monochrome"] as const)(
      "最大入力の特大・太字でも、下限 0.72 までの縮小で切り詰めずに収める（%s）",
      (printColorMode) => {
        const layout = computePptxRightColumnLayout(
          { ...LONG_ITEM, textStyle: XLARGE_BOLD },
          rightColumn,
          printColorMode
        );

        expect(layout.fits).toBeTruthy();
        expect(layout.scale).toBeGreaterThanOrEqual(minScale);
        expect(layout.description?.text).toBe(LONG_ITEM.description);
      }
    );
  });

  it("下限の倍率でも収まらない極端な入力は、上端から重ならないよう順に置く", () => {
    const layout = computePptxRightColumnLayout(
      {
        description: "あ\n".repeat(100).slice(0, 200),
        precautions: precautions(["痛みが出たら中止してください"]),
      },
      rightColumn,
      "color"
    );

    expect(layout.scale).toBe(minScale);
    expect(layout.fits).toBeFalsy();
    const descriptionRect = layout.description?.rect;
    const box = layout.precautions?.rect;
    if (!descriptionRect || !box) throw new Error("配置がありません");
    expect(descriptionRect.y).toBe(rightColumn.y);
    expect(bottom(descriptionRect)).toBeLessThanOrEqual(box.y);
  });

  it("説明だけのときは説明を縦中央に置き、注意点の枠は作らない", () => {
    const layout = computePptxRightColumnLayout(
      { description: "背筋を伸ばして座ります。" },
      rightColumn,
      "color"
    );

    expect(layout.precautions).toBeNull();
    const rect = layout.description?.rect;
    if (!rect) throw new Error("配置がありません");
    expect(rect.y + rect.h / 2).toBeCloseTo(rightColumn.y + rightColumn.h / 2, 6);
  });

  it("注意点だけのときは枠を縦中央に置き、説明は作らない", () => {
    const layout = computePptxRightColumnLayout(
      { description: "", precautions: precautions(["無理をしない"]) },
      rightColumn,
      "monochrome"
    );

    expect(layout.description).toBeNull();
    // 白黒は枠線の太さも内側の余白に含める（10 + 1）
    expect(layout.precautions?.padding).toBe(11);
    const rect = layout.precautions?.rect;
    if (!rect) throw new Error("配置がありません");
    expect(rect.y + rect.h / 2).toBeCloseTo(rightColumn.y + rightColumn.h / 2, 6);
  });

  it("説明も注意点もなければ何も置かない", () => {
    const layout = computePptxRightColumnLayout(
      { description: "" },
      rightColumn,
      "color"
    );

    expect(layout.description).toBeNull();
    expect(layout.precautions).toBeNull();
  });

  it("CRLF（\\r\\n）を LF に正規化して説明と注意点の高さを見積もる", () => {
    const lfLayout = computePptxRightColumnLayout(
      {
        description: "1行目\n2行目",
        precautions: precautions(["注意1\n続き"]),
      },
      rightColumn,
      "color"
    );
    const crlfLayout = computePptxRightColumnLayout(
      {
        description: "1行目\r\n2行目",
        precautions: precautions(["注意1\r\n続き"]),
      },
      rightColumn,
      "color"
    );

    expect(crlfLayout.description?.text).toBe("1行目\n2行目");
    expect(crlfLayout.description?.rect.h).toBeCloseTo(
      lfLayout.description?.rect.h ?? 0,
      6
    );
    expect(crlfLayout.precautions?.lines.map((line) => line.text)).toEqual([
      "• 注意1\n続き",
    ]);
    expect(crlfLayout.precautions?.rect.h).toBeCloseTo(
      lfLayout.precautions?.rect.h ?? 0,
      6
    );
  });
});
