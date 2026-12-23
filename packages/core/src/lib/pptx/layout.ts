/**
 * PowerPoint（.pptx）スライドの座標計算（PptxGenJS に依存しない純粋関数）
 *
 * 座標はすべてポイント単位で求め、PptxGenJS に渡す直前にインチへ変換する（ptToInches）。
 * カードの寸法はスライド形式の PDF と同じ計算（lib/pdf/metrics.ts）を使う。
 */

import {
  CARD_TEXT_SCALES,
  FONT_SIZES_SLIDE,
  PDF_DEFAULT_LINE_HEIGHT,
  PDF_HEADER_HEIGHT,
  PDF_MARGINS,
  PDF_SLIDE,
  PDF_SPACING,
  PDF_TEXT_STYLE,
  PPTX_POINTS_PER_INCH,
  PPTX_RIGHT_COLUMN_SCALES,
  PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO,
} from "@rehab-grid/core/lib/constants";
import {
  type EditorItem,
  type PptxRect,
  type PptxSlideSizeSpec,
  type PrintColorMode,
} from "@rehab-grid/core/types";
import { resolveCardTextStyle } from "@rehab-grid/core/utils/editor";

import {
  countPdfTextLines,
  getPdfPrecautionTextWidth,
  getPdfSlideCardSize,
  getPdfSlideColumns,
  parsePdfDescription,
  parsePdfPrecaution,
  PDF_SLIDE_CARD_INSET,
  PDF_SLIDE_TITLE_ROW_HEIGHT,
  type PdfMarkupText,
} from "../pdf/metrics";

/**
 * ポイントをインチに変換する
 *
 * @param pt - ポイント
 * @returns インチ
 */
export function ptToInches(pt: number): number {
  return pt / PPTX_POINTS_PER_INCH;
}

/**
 * `#RRGGBB` 形式の色を PptxGenJS の形式（`RRGGBB`・大文字）にする
 *
 * @param hex - `#RRGGBB` 形式の色
 * @returns `RRGGBB` 形式の色
 */
export function toPptxHex(hex: string): string {
  return hex.replace(/^#/, "").toUpperCase();
}

/**
 * ポイント単位の矩形を PptxGenJS に渡すインチ単位の位置・大きさにする
 *
 * @param rect - 矩形（ポイント単位）
 * @returns 位置と大きさ（インチ単位）
 */
export function toInchRect(rect: PptxRect): PptxRect {
  return {
    x: ptToInches(rect.x),
    y: ptToInches(rect.y),
    w: ptToInches(rect.w),
    h: ptToInches(rect.h),
  };
}

/**
 * 画像の枠の中に、元画像の縦横比を保ったまま最大の大きさで中央に置く矩形を求める
 *
 * @remarks
 * PptxGenJS は元画像の寸法を測らないため、`sizing: contain` に頼らず位置と大きさを自前で計算する
 *
 * @param box - 画像の枠（ポイント単位）
 * @param naturalWidth - 元画像の幅（ピクセル）
 * @param naturalHeight - 元画像の高さ（ピクセル）
 * @returns 画像を置く矩形（ポイント単位。寸法が不正なら枠そのもの）
 */
export function fitImageRect(
  box: PptxRect,
  naturalWidth: number,
  naturalHeight: number
): PptxRect {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return box;
  }
  const scale = Math.min(box.w / naturalWidth, box.h / naturalHeight);
  const w = naturalWidth * scale;
  const h = naturalHeight * scale;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/**
 * スライド上の各領域の座標（ポイント単位）
 */
export type PptxSlideGeometry = {
  /** スライドの幅 */
  slideWidth: number;
  /** スライドの高さ */
  slideHeight: number;
  /** 余白を除いたコンテンツ領域 */
  content: PptxRect;
  /** ヘッダーの行（タイトル・日付欄・氏名欄を並べる。下線より上） */
  headerRow: PptxRect;
  /** ヘッダーの下線の y 座標 */
  headerLineY: number;
  /** ヘッダーの下に置く要素（カード・1週間のチェック表）の上端 */
  bodyTop: number;
  /** カードの外枠 */
  card: PptxRect;
  /** カード内のタイトル行（下の余白を除く） */
  titleRow: PptxRect;
  /** 左の列（画像・用量） */
  leftColumn: PptxRect;
  /** 右の列（説明・注意点） */
  rightColumn: PptxRect;
  /** 画像の枠の高さ（幅は左の列と同じ。5:3） */
  imageHeight: number;
  /** ページ番号 */
  footer: PptxRect;
};

/**
 * スライドサイズから、ヘッダー・カード・左右の列・ページ番号の座標を求める
 *
 * @param slideSize - スライドサイズ
 * @returns 各領域の座標（ポイント単位）
 */
export function computePptxSlideGeometry(
  slideSize: PptxSlideSizeSpec
): PptxSlideGeometry {
  const content: PptxRect = {
    x: PDF_MARGINS.left,
    y: PDF_MARGINS.top,
    w: slideSize.widthPt - PDF_MARGINS.left - PDF_MARGINS.right,
    h: slideSize.heightPt - PDF_MARGINS.top - PDF_MARGINS.bottom,
  };
  const cardSize = getPdfSlideCardSize({ width: content.w, height: content.h });
  const columns = getPdfSlideColumns(cardSize);

  const headerLineY = content.y + PDF_HEADER_HEIGHT;
  const bodyTop = headerLineY + PDF_SLIDE.headerGap;
  const innerX = content.x + PDF_SLIDE_CARD_INSET;
  const innerY = bodyTop + PDF_SLIDE_CARD_INSET;
  const columnTop = innerY + PDF_SLIDE_TITLE_ROW_HEIGHT;
  const footerHeight = PDF_TEXT_STYLE.footerSize * PDF_DEFAULT_LINE_HEIGHT;

  return {
    slideWidth: slideSize.widthPt,
    slideHeight: slideSize.heightPt,
    content,
    headerRow: {
      x: content.x,
      y: content.y,
      w: content.w,
      h: PDF_HEADER_HEIGHT - PDF_SPACING.headerPaddingBottom,
    },
    headerLineY,
    bodyTop,
    card: { x: content.x, y: bodyTop, w: cardSize.width, h: cardSize.height },
    titleRow: {
      x: innerX,
      y: innerY,
      w: columns.innerWidth,
      h: PDF_SLIDE_TITLE_ROW_HEIGHT - PDF_SLIDE.titleMarginBottom,
    },
    leftColumn: {
      x: innerX,
      y: columnTop,
      w: columns.leftColumnWidth,
      h: columns.bodyHeight,
    },
    rightColumn: {
      x: innerX + columns.leftColumnWidth + PDF_SLIDE.columnGap,
      y: columnTop,
      w: columns.rightColumnWidth,
      h: columns.bodyHeight,
    },
    imageHeight: columns.imageHeight,
    footer: {
      x: 0,
      y: slideSize.heightPt - PDF_SPACING.footerBottom - footerHeight,
      w: slideSize.widthPt,
      h: footerHeight,
    },
  };
}

/**
 * 右の列の説明の配置
 */
export type PptxDescriptionLayout = {
  /** テキストボックスの矩形（ポイント単位） */
  rect: PptxRect;
  /** 出力する説明文（改行コード正規化・最大文字数制限済みで、`**太字**` の記号を外したもの） */
  text: string;
  /** text の中の太字の範囲（文中に太字がない・カード全体が太字のときは空） */
  boldRanges: PdfMarkupText["boldRanges"];
  /** フォントサイズ（ポイント） */
  fontSize: number;
  /** 行間（ポイント固定指定） */
  lineSpacing: number;
};

/**
 * 右の列の注意点の枠の配置
 */
export type PptxPrecautionLayout = {
  /** 枠（角丸の図形内テキスト）の矩形（ポイント単位） */
  rect: PptxRect;
  /** 枠の内側の余白（ポイント。白黒では枠線の太さを含む） */
  padding: number;
  /** 見出しのフォントサイズ（ポイント） */
  titleFontSize: number;
  /** 見出しの行間（ポイント固定指定） */
  titleLineSpacing: number;
  /** 見出しの下の余白（ポイント） */
  titleGap: number;
  /** 注意点のフォントサイズ（ポイント） */
  textFontSize: number;
  /** 注意点の行間（ポイント固定指定） */
  lineSpacing: number;
  /** 注意点どうしの間隔（ポイント） */
  itemGap: number;
  /** 行頭の「•」付きの注意点（切り詰めない。`**太字**` の記号は外し、範囲を持つ） */
  lines: PdfMarkupText[];
};

/**
 * 右の列（説明・注意点）の配置
 */
export type PptxRightColumnLayout = {
  /**
   * 採用した文字サイズの倍率の上限
   *
   * @remarks
   * PPTX_RIGHT_COLUMN_SCALES のいずれか。拡大したカードでは 1.25 / 1.5 になることもある。
   * 説明・注意点の実際の倍率は、それぞれに選んだ倍率とこの値の小さいほう
   */
  scale: number;
  /** 下限の倍率でも右の列に収まらない場合は false（上端から順に置く） */
  fits: boolean;
  /** 説明（空なら null） */
  description: PptxDescriptionLayout | null;
  /** 注意点の枠（注意点がなければ null） */
  precautions: PptxPrecautionLayout | null;
};

/**
 * 1 つの倍率で見積もった右の列の高さ
 */
type RightColumnEstimate = {
  /** 説明の高さ */
  descriptionHeight: number;
  /** 説明と注意点の枠の間隔 */
  gap: number;
  /** 注意点の枠の高さ */
  precautionHeight: number;
  /** 合計の高さ */
  totalHeight: number;
};

/**
 * 右の列（説明・注意点）の文字サイズと配置を決める
 *
 * @remarks
 * PDF のように文章を切り詰めず、文字サイズの倍率の上限を大きい順に試し、右の列の高さに収まる最初の段階を使う。
 * 上限はカードで選んだ倍率から始め、標準より小さい段階は PPTX_RIGHT_COLUMN_SCALES を使う。
 * 下限は選んだサイズによらず基準サイズの 0.72 倍なので、標準で収まる文章は拡大を選んでも収まる。
 * 片方だけ拡大したカードでは、拡大した側から先に縮む。
 * 折り返しは游ゴシックとの字幅差を見込んで狭めの幅（PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO）で見積もる。
 * 収まる場合は説明と注意点をまとめて縦中央に置き、下限の倍率でも収まらない場合は上端から順に置く（重ならない）。
 *
 * @param item - エディタアイテム（説明・注意点・文字の見た目）
 * @param rightColumn - 右の列の矩形（ポイント単位）
 * @param printColorMode - 印刷の色づかい（白黒は注意点に枠線を引く）
 * @returns 右の列の配置
 */
export function computePptxRightColumnLayout(
  item: Pick<EditorItem, "description" | "precautions" | "textStyle">,
  rightColumn: PptxRect,
  printColorMode: PrintColorMode
): PptxRightColumnLayout {
  const { descriptionSize, descriptionBold, precautionSize, precautionBold } =
    resolveCardTextStyle(item.textStyle);
  const description = parsePdfDescription(
    item.description.replace(/\r\n?/g, "\n"),
    descriptionBold
  );
  const lines = (item.precautions ?? []).map((p) =>
    parsePdfPrecaution(p.value.replace(/\r\n?/g, "\n"), precautionBold)
  );
  const hasDescription = description.text !== "";
  const hasPrecautions = lines.length > 0;

  const descriptionWidth = rightColumn.w * PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO;
  const precautionTextWidth = getPdfPrecautionTextWidth(
    rightColumn.w,
    printColorMode,
    PDF_SLIDE.precautionPadding
  );
  // 枠の内側の余白と枠線（白黒のみ）の和（片側）
  const precautionInset = (rightColumn.w - precautionTextWidth) / 2;

  const descriptionScale = CARD_TEXT_SCALES[descriptionSize];
  const precautionScale = CARD_TEXT_SCALES[precautionSize];
  const largestScale = Math.max(descriptionScale, precautionScale);

  const fontSizesAt = (cap: number) => {
    const precautionCap = Math.min(precautionScale, cap);
    const descriptionFontSize =
      FONT_SIZES_SLIDE.description * Math.min(descriptionScale, cap);
    const titleFontSize = FONT_SIZES_SLIDE.precautionTitle * precautionCap;
    const textFontSize = FONT_SIZES_SLIDE.precautionText * precautionCap;
    return {
      descriptionFontSize,
      descriptionLineSpacing:
        descriptionFontSize * PDF_SPACING.descriptionLineHeight,
      titleFontSize,
      titleLineSpacing: titleFontSize * PDF_SPACING.precautionLineHeight,
      textFontSize,
      lineSpacing: textFontSize * PDF_SPACING.precautionLineHeight,
    };
  };

  const estimate = (cap: number): RightColumnEstimate => {
    const sizes = fontSizesAt(cap);
    const descriptionHeight = hasDescription
      ? countPdfTextLines(
          description.text,
          descriptionWidth,
          sizes.descriptionFontSize,
          description.halfWidthRatio
        ) * sizes.descriptionLineSpacing
      : 0;
    const precautionLineCount = lines.reduce(
      (sum, line) =>
        sum +
        countPdfTextLines(
          line.text,
          precautionTextWidth * PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO,
          sizes.textFontSize,
          line.halfWidthRatio
        ),
      0
    );
    const precautionHeight = hasPrecautions
      ? precautionInset * 2 +
        sizes.titleLineSpacing +
        PDF_SLIDE.precautionTitleMarginBottom +
        precautionLineCount * sizes.lineSpacing +
        (lines.length - 1) * PDF_SLIDE.precautionItemGap
      : 0;
    const gap =
      hasDescription && hasPrecautions ? PDF_SLIDE.precautionMarginTop : 0;
    return {
      descriptionHeight,
      gap,
      precautionHeight,
      totalHeight: descriptionHeight + gap + precautionHeight,
    };
  };

  // 選んだ倍率から大きい順に試し、収まらなければ下限の倍率のまま使う
  const smallerCaps = [
    CARD_TEXT_SCALES.large,
    ...PPTX_RIGHT_COLUMN_SCALES,
  ].filter((cap) => cap < largestScale);
  let scale: number = largestScale;
  let result = estimate(scale);
  for (const cap of smallerCaps) {
    if (result.totalHeight <= rightColumn.h) break;
    scale = cap;
    result = estimate(cap);
  }
  const fits = result.totalHeight <= rightColumn.h;
  const sizes = fontSizesAt(scale);
  const top = fits
    ? rightColumn.y + (rightColumn.h - result.totalHeight) / 2
    : rightColumn.y;

  return {
    scale,
    fits,
    description: hasDescription
      ? {
          rect: {
            x: rightColumn.x,
            y: top,
            w: rightColumn.w,
            h: result.descriptionHeight,
          },
          text: description.text,
          boldRanges: description.boldRanges,
          fontSize: sizes.descriptionFontSize,
          lineSpacing: sizes.descriptionLineSpacing,
        }
      : null,
    precautions: hasPrecautions
      ? {
          rect: {
            x: rightColumn.x,
            y: top + result.descriptionHeight + result.gap,
            w: rightColumn.w,
            h: result.precautionHeight,
          },
          padding: precautionInset,
          titleFontSize: sizes.titleFontSize,
          titleLineSpacing: sizes.titleLineSpacing,
          titleGap: PDF_SLIDE.precautionTitleMarginBottom,
          textFontSize: sizes.textFontSize,
          lineSpacing: sizes.lineSpacing,
          itemGap: PDF_SLIDE.precautionItemGap,
          lines,
        }
      : null,
  };
}
