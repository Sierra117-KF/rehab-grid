/**
 * PowerPoint の運動カードスライドの中身の追加
 *
 * 外枠の図形を最背面に置き、その上にタイトル・画像・用量・説明・注意点を独立したオブジェクトとして並べる
 * （過度にグループ化せず、PowerPoint 上でそれぞれをクリック一発で移動・リサイズできるようにする）。
 */

import {
  CARD_NUMBER_BADGE_RATIO,
  FONT_SIZES_SLIDE,
  LABELS,
  PDF_CARD_STYLE,
  PDF_COLORS,
  PDF_DEFAULT_LINE_HEIGHT,
  PDF_DOSAGE_COLORS,
  PDF_HALF_WIDTH_CHAR_RATIO,
  PDF_SPACING,
  PDF_SUPPORTED_IMAGE_PREFIXES,
  PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO,
  TEXT_LIMITS,
} from "@rehab-grid/core/lib/constants";
import {
  type BadgeRow,
  type DosageLabels,
  type EditorItem,
  type PptxImageAsset,
  type PptxRect,
  type ResolvedProjectSettings,
} from "@rehab-grid/core/types";
import {
  type TextSegment,
  toBoldSegments,
} from "@rehab-grid/core/utils/boldMarkup";
import {
  getDosageBadgeLayout,
  resolveCardTextStyle,
} from "@rehab-grid/core/utils/editor";
import type PptxGenJS from "pptxgenjs";

import { getPdfCardColors, type PdfCardColors } from "../pdf/colors";
import {
  fitPdfFontSizeToSingleLine,
  getPdfCardNumberBadgeSize,
  getPdfDosageItemWidth,
  measurePdfTextWidth,
  type PdfMarkupText,
} from "../pdf/metrics";
import {
  computePptxRightColumnLayout,
  fitImageRect,
  type PptxPrecautionLayout,
  type PptxSlideGeometry,
  ptToInches,
  toInchRect,
  toPptxHex,
} from "./layout";
import { PPTX_BASE_TEXT_OPTIONS } from "./text";

/** 用量の数値の 1 行の高さ（基準サイズ。縮小しても行の位置は揃える） */
const DOSAGE_VALUE_LINE_HEIGHT =
  FONT_SIZES_SLIDE.dosageValue * PDF_DEFAULT_LINE_HEIGHT;

/** 用量のラベルの 1 行の高さ（基準サイズ） */
const DOSAGE_LABEL_LINE_HEIGHT =
  FONT_SIZES_SLIDE.dosageLabel * PDF_DEFAULT_LINE_HEIGHT;

/** 用量の数値の上端から区切り線までの距離 */
const DOSAGE_DIVIDER_OFFSET =
  PDF_SPACING.dosagePaddingVertical +
  DOSAGE_VALUE_LINE_HEIGHT +
  PDF_SPACING.dosageLabelMarginTop;

/** 用量 1 行分の高さ（PDF の用量アイテムと同じ積み上げ） */
const DOSAGE_ROW_HEIGHT =
  DOSAGE_DIVIDER_OFFSET +
  PDF_SPACING.dosageBorderWidth +
  PDF_SPACING.dosageLabelPaddingTop +
  DOSAGE_LABEL_LINE_HEIGHT +
  PDF_SPACING.dosagePaddingVertical;

/**
 * 1 行に収めるフォントサイズを、游ゴシック向けに狭めの幅で求める
 *
 * @param text - テキスト
 * @param width - 置ける幅（ポイント）
 * @param baseFontSize - 基準のフォントサイズ（ポイント）
 * @param halfWidthRatio - 半角 1 文字の幅
 * @returns フォントサイズ（ポイント）
 */
function fitSingleLine(
  text: string,
  width: number,
  baseFontSize: number,
  halfWidthRatio: number
): number {
  return fitPdfFontSizeToSingleLine(
    text,
    width * PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO,
    baseFontSize,
    halfWidthRatio
  );
}

/**
 * タイトル行（カード番号バッジ・運動名）を追加する
 *
 * @param slide - スライド
 * @param titleRow - タイトル行の矩形（ポイント単位）
 * @param title - 運動名
 * @param cardNumber - カード番号（バッジを出さないときは null）
 * @param badgeColor - バッジの背景色
 */
function addTitleRow(
  slide: PptxGenJS.Slide,
  titleRow: PptxRect,
  title: string,
  cardNumber: number | null,
  badgeColor: string
): void {
  const titleFontSize = FONT_SIZES_SLIDE.title;
  let titleX = titleRow.x;

  if (cardNumber !== null) {
    const badgeSize = getPdfCardNumberBadgeSize(titleFontSize);
    // 図形内テキストにして、移動しても円と番号がずれないようにする
    slide.addText(String(cardNumber), {
      ...PPTX_BASE_TEXT_OPTIONS,
      ...toInchRect({
        x: titleRow.x,
        y: titleRow.y + (titleRow.h - badgeSize) / 2,
        w: badgeSize,
        h: badgeSize,
      }),
      shape: "ellipse",
      fill: { color: toPptxHex(badgeColor) },
      color: toPptxHex(PDF_COLORS.cardNumberText),
      fontSize: titleFontSize * CARD_NUMBER_BADGE_RATIO.fontSize,
      bold: true,
      align: "center",
      valign: "middle",
      wrap: false,
    });
    titleX += badgeSize + PDF_SPACING.cardNumberGap;
  }

  slide.addText(title, {
    ...PPTX_BASE_TEXT_OPTIONS,
    ...toInchRect({
      ...titleRow,
      x: titleX,
      w: Math.max(0, titleRow.x + titleRow.w - titleX),
    }),
    fontSize: titleFontSize,
    bold: true,
    color: toPptxHex(PDF_COLORS.textPrimary),
    valign: "middle",
  });
}

/**
 * 画像の枠と画像を追加する
 *
 * 画像がない・非対応形式のときは、印刷後に手書きできるようグレーの枠だけを置く
 *
 * @param slide - スライド
 * @param box - 画像の枠（ポイント単位）
 * @param image - 画像（省略可）
 * @param altText - 代替テキスト
 */
function addImage(
  slide: PptxGenJS.Slide,
  box: PptxRect,
  image: PptxImageAsset | undefined,
  altText: string
): void {
  slide.addShape("roundRect", {
    ...toInchRect(box),
    rectRadius: ptToInches(PDF_SPACING.imageRadius),
    fill: { color: toPptxHex(PDF_COLORS.imagePlaceholder) },
  });

  const isSupportedFormat =
    image !== undefined &&
    PDF_SUPPORTED_IMAGE_PREFIXES.some((prefix) =>
      image.dataUrl.startsWith(prefix)
    );
  if (!isSupportedFormat) return;

  // 外部通信を起こさないよう、必ず data URL（data）で渡す（path は使わない）
  slide.addImage({
    data: image.dataUrl,
    ...toInchRect(fitImageRect(box, image.width, image.height)),
    altText,
  });
}

/**
 * 用量（数値・区切り線・ラベル）を追加する
 *
 * @param slide - スライド
 * @param rows - 用量の行（getDosageBadgeLayout）
 * @param area - 用量を置く領域（画像の下の残り。この中で縦中央に置く）
 * @param labels - 用量のラベル
 * @param colors - カードの描画に使う色
 */
function addDosages(
  slide: PptxGenJS.Slide,
  rows: BadgeRow[],
  area: PptxRect,
  labels: DosageLabels,
  colors: PdfCardColors
): void {
  const top = area.y + (area.h - DOSAGE_ROW_HEIGHT * rows.length) / 2;

  rows.forEach((row, rowIndex) => {
    const rowY = top + DOSAGE_ROW_HEIGHT * rowIndex;
    const itemWidth = getPdfDosageItemWidth(area.w, row.badges.length);
    const dividerY = rowY + DOSAGE_DIVIDER_OFFSET;

    row.badges.forEach((badge, index) => {
      // 値が未設定の項目は、列の位置を揃えるため空けておく
      if (!badge.hasValue) return;
      const itemX = area.x + (itemWidth + PDF_SPACING.dosageGap) * index;
      const value = badge.value.slice(0, TEXT_LIMITS[badge.type]);
      const label = labels[badge.type];
      const labelFontSize = fitSingleLine(
        label,
        itemWidth,
        FONT_SIZES_SLIDE.dosageLabel,
        PDF_HALF_WIDTH_CHAR_RATIO.regular
      );

      slide.addText(value, {
        ...PPTX_BASE_TEXT_OPTIONS,
        ...toInchRect({
          x: itemX,
          y: rowY + PDF_SPACING.dosagePaddingVertical,
          w: itemWidth,
          h: DOSAGE_VALUE_LINE_HEIGHT,
        }),
        fontSize: fitSingleLine(
          value,
          itemWidth,
          FONT_SIZES_SLIDE.dosageValue,
          PDF_HALF_WIDTH_CHAR_RATIO.bold
        ),
        bold: true,
        color: toPptxHex(PDF_DOSAGE_COLORS.value),
        align: "center",
        valign: "bottom",
        wrap: false,
      });

      // 区切り線（PDF と同じくラベルの幅だけ引く）
      const dividerWidth = Math.min(
        itemWidth,
        measurePdfTextWidth(
          label,
          labelFontSize,
          PDF_HALF_WIDTH_CHAR_RATIO.regular
        ) / PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO
      );
      slide.addShape("line", {
        ...toInchRect({
          x: itemX + (itemWidth - dividerWidth) / 2,
          y: dividerY,
          w: dividerWidth,
          h: 0,
        }),
        line: {
          color: toPptxHex(colors.dosageDivider),
          width: PDF_SPACING.dosageBorderWidth,
        },
      });

      slide.addText(label, {
        ...PPTX_BASE_TEXT_OPTIONS,
        ...toInchRect({
          x: itemX,
          y:
            dividerY +
            PDF_SPACING.dosageBorderWidth +
            PDF_SPACING.dosageLabelPaddingTop,
          w: itemWidth,
          h: DOSAGE_LABEL_LINE_HEIGHT,
        }),
        fontSize: labelFontSize,
        color: toPptxHex(colors.dosageLabel),
        align: "center",
        valign: "top",
        wrap: false,
      });
    });
  });
}

/**
 * 文章を改行で行に分け、各行を太さごとに分ける
 *
 * @param markup - 記号を外した文章と太字の範囲
 * @returns 行ごとの、太さごとに分けた文章（空行にも空文字を 1 つ入れる）
 */
function splitIntoSegmentLines({
  text,
  boldRanges,
}: Pick<PdfMarkupText, "text" | "boldRanges">): TextSegment[][] {
  let lineStart = 0;
  return text.split("\n").map((line) => {
    const offset = lineStart;
    lineStart += line.length + 1;
    const segments = toBoldSegments(
      line,
      line,
      boldRanges.map(({ start, end }) => ({
        start: start - offset,
        end: end - offset,
      }))
    );
    return segments.length > 0 ? segments : [{ text: "", bold: false }];
  });
}

/**
 * 太さごとに分けた 1 行を、1 つの段落になる run の並びにする
 *
 * @remarks
 * PptxGenJS は段落の設定（paraSpaceBefore など）を run ごとに出力するため、行のすべての run に同じ値を付ける
 *
 * @param segments - 太さごとに分けた 1 行
 * @param options - 行のすべての run に付けるオプション
 * @param breakLine - 行末で段落を区切るか（最後の行だけ false）
 * @returns run の並び
 */
function createLineRuns(
  segments: TextSegment[],
  options: PptxGenJS.TextPropsOptions,
  breakLine: boolean
): PptxGenJS.TextProps[] {
  return segments.map(({ text, bold }, index) => ({
    text,
    options: {
      ...options,
      ...(bold ? { bold: true } : {}),
      breakLine: breakLine && index === segments.length - 1,
    },
  }));
}

/**
 * 注意点の枠（角丸の図形内テキスト）を追加する
 *
 * 枠と文字を 1 つのオブジェクトにして、移動・リサイズしても分離しないようにする
 *
 * @param slide - スライド
 * @param layout - 注意点の枠の配置
 * @param colors - カードの描画に使う色
 * @param isBold - 本文を太字にするか（見出しは常に太字）
 */
function addPrecautionBox(
  slide: PptxGenJS.Slide,
  layout: PptxPrecautionLayout,
  colors: PdfCardColors,
  isBold: boolean
): void {
  const lastIndex = layout.lines.length - 1;
  // 注意点は 1 件ずつ別の段落にする（1 件の中に改行がある場合は、先頭行だけに項目間の余白を付ける）
  const precautionRuns: PptxGenJS.TextProps[] = layout.lines.flatMap(
    (line, index) => {
      const subLines = splitIntoSegmentLines(line);
      const lastSubIndex = subLines.length - 1;
      return subLines.flatMap((segments, subIndex) =>
        createLineRuns(
          segments,
          {
            ...(isBold ? { bold: true } : {}),
            fontSize: layout.textFontSize,
            color: toPptxHex(colors.precautionText),
            ...(index > 0 && subIndex === 0
              ? { paraSpaceBefore: layout.itemGap }
              : {}),
          },
          index < lastIndex || subIndex < lastSubIndex
        )
      );
    }
  );
  const runs: PptxGenJS.TextProps[] = [
    {
      text: LABELS.precautionTitle,
      options: {
        bold: true,
        fontSize: layout.titleFontSize,
        color: toPptxHex(colors.precautionTitle),
        lineSpacing: layout.titleLineSpacing,
        paraSpaceAfter: layout.titleGap,
        breakLine: true,
      },
    },
    ...precautionRuns,
  ];

  slide.addText(runs, {
    ...PPTX_BASE_TEXT_OPTIONS,
    ...toInchRect(layout.rect),
    shape: "roundRect",
    rectRadius: ptToInches(PDF_SPACING.precautionBorderRadius),
    fill: { color: toPptxHex(colors.precautionBackground) },
    // 白黒モードは塗りつぶしの代わりに濃い枠線で囲む
    ...(colors.precautionBorder === undefined
      ? {}
      : {
          line: {
            color: toPptxHex(colors.precautionBorder),
            width: PDF_SPACING.precautionBorderWidth,
          },
        }),
    margin: layout.padding,
    lineSpacing: layout.lineSpacing,
    valign: "top",
  });
}

/**
 * 運動カードスライド 1 枚分の中身（外枠・タイトル・画像・用量・説明・注意点）を追加する
 *
 * PDF のスライド形式と同じ配置にするが、説明・注意点は切り詰めず、
 * 収まらない場合だけ文字サイズを段階的に小さくする（computePptxRightColumnLayout）。
 *
 * @param slide - スライド
 * @param geometry - スライドの座標
 * @param item - エディタアイテム
 * @param image - 画像（省略可）
 * @param settings - プロジェクト設定（色・カード番号・用量ラベル）
 * @param cardNumber - カード番号バッジに表示する番号
 */
export function addPptxCard(
  slide: PptxGenJS.Slide,
  geometry: PptxSlideGeometry,
  item: EditorItem,
  image: PptxImageAsset | undefined,
  settings: ResolvedProjectSettings,
  cardNumber: number
): void {
  const { themeColor, printColorMode, showCardNumbers, dosageLabels } =
    settings;
  const colors = getPdfCardColors(themeColor, printColorMode);
  const { card, leftColumn, rightColumn, imageHeight } = geometry;

  // 外枠（最初に追加して最背面に置く）
  slide.addShape("roundRect", {
    ...toInchRect(card),
    rectRadius: ptToInches(PDF_CARD_STYLE.borderRadius),
    fill: { color: toPptxHex(PDF_CARD_STYLE.backgroundColor) },
    line: {
      color: toPptxHex(colors.border),
      width: PDF_CARD_STYLE.borderWidth,
    },
  });

  const displayTitle =
    item.title.trim().slice(0, TEXT_LIMITS.title) || LABELS.untitledExercise;

  addTitleRow(
    slide,
    geometry.titleRow,
    displayTitle,
    showCardNumbers ? cardNumber : null,
    colors.cardNumberBackground
  );

  // 左の列：画像と用量（用量は画像の下の残り領域で縦中央。用量がなければ画像を縦中央に置く）
  const dosageRows = getDosageBadgeLayout(item.dosages, "slide");
  const imageBox: PptxRect = {
    x: leftColumn.x,
    y:
      dosageRows.length > 0
        ? leftColumn.y
        : leftColumn.y + (leftColumn.h - imageHeight) / 2,
    w: leftColumn.w,
    h: imageHeight,
  };
  addImage(slide, imageBox, image, displayTitle);
  if (dosageRows.length > 0) {
    addDosages(
      slide,
      dosageRows,
      {
        x: leftColumn.x,
        y: imageBox.y + imageBox.h,
        w: leftColumn.w,
        h: leftColumn.y + leftColumn.h - (imageBox.y + imageBox.h),
      },
      dosageLabels,
      colors
    );
  }

  // 右の列：説明と注意点（切り詰めず全文を出す）
  const rightLayout = computePptxRightColumnLayout(
    item,
    rightColumn,
    printColorMode
  );
  const { descriptionBold, precautionBold } = resolveCardTextStyle(
    item.textStyle
  );
  if (rightLayout.description) {
    const { text, boldRanges } = rightLayout.description;
    const descriptionLines = splitIntoSegmentLines({ text, boldRanges });
    // 文中に太字がなければ、文字列のまま渡す（改行での段落分けは PptxGenJS に任せる）
    const descriptionText =
      boldRanges.length === 0
        ? text
        : descriptionLines.flatMap((segments, index) =>
            createLineRuns(segments, {}, index < descriptionLines.length - 1)
          );
    slide.addText(descriptionText, {
      ...PPTX_BASE_TEXT_OPTIONS,
      ...toInchRect(rightLayout.description.rect),
      ...(descriptionBold ? { bold: true } : {}),
      fontSize: rightLayout.description.fontSize,
      lineSpacing: rightLayout.description.lineSpacing,
      color: toPptxHex(PDF_COLORS.textTertiary),
      valign: "top",
    });
  }
  if (rightLayout.precautions) {
    addPrecautionBox(slide, rightLayout.precautions, colors, precautionBold);
  }
}
