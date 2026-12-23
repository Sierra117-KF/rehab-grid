/**
 * PDFカードの寸法・フォントサイズ計算
 *
 * 文字サイズ変更や A4 収容見積もりなど、描画以外の箇所からも同じ計算を使えるよう
 * カード生成処理から切り出している
 */

import {
  CARD_NUMBER_BADGE_RATIO,
  CARD_TEXT_SCALES,
  CJK_PATTERN,
  FONT_SIZES_LARGE,
  FONT_SIZES_SINGLE_COLUMN,
  FONT_SIZES_SLIDE,
  getPdfContentSize,
  LABELS,
  LINE_CLAMP,
  PDF_CARD_STYLE,
  PDF_CHAR_WIDTH_RATIO,
  PDF_DEFAULT_LINE_HEIGHT,
  PDF_HALF_WIDTH_CHAR_RATIO,
  PDF_HEADER_HEIGHT,
  PDF_IMAGE_ASPECT_RATIO,
  PDF_SLIDE,
  PDF_SPACING,
  PDF_TEXT_STYLE,
  TEXT_LIMITS,
} from "@rehab-grid/core/lib/constants";
import {
  type CardTextStyle,
  type EditorItem,
  type LayoutType,
  type PrintColorMode,
  type ResolvedProjectSettings,
  type TextScale,
} from "@rehab-grid/core/types";
import {
  type BoldRange,
  parseBoldMarkup,
} from "@rehab-grid/core/utils/boldMarkup";
import { resolveCardTextStyle } from "@rehab-grid/core/utils/editor";
import { truncateToLines } from "@rehab-grid/core/utils/pdf";

/**
 * PDFカード内の各テキストのフォントサイズ（ポイント単位）
 */
export type PdfCardFontSizes = {
  /** タイトル */
  title: number;
  /** 説明文 */
  description: number;
  /** 用量の数値 */
  dosageValue: number;
  /** 用量のラベル */
  dosageLabel: number;
  /** 注意点の見出し */
  precautionTitle: number;
  /** 注意点の本文 */
  precautionText: number;
};

/**
 * カード幅から、カード内コンテンツ（画像・テキスト）の幅と画像の高さを求める
 *
 * @param cardWidth - カードの幅（ポイント単位）
 * @returns コンテンツ幅と画像高さ（ポイント単位）
 */
export function getPdfCardImageSize(cardWidth: number): {
  width: number;
  height: number;
} {
  return {
    width: cardWidth - PDF_CARD_STYLE.padding * 2,
    height: (cardWidth - PDF_CARD_STYLE.padding * 2) / PDF_IMAGE_ASPECT_RATIO,
  };
}

/**
 * レイアウトと文字サイズの設定から、カードごとの倍率を掛ける前の基準サイズを求める
 *
 * @param layoutType - レイアウトタイプ（未指定は通常サイズ）
 * @param textScale - 文字サイズの設定
 * @returns カード内の各テキストの基準のフォントサイズ
 */
function getPdfCardBaseFontSizes(
  layoutType: LayoutType | undefined,
  textScale: TextScale
): PdfCardFontSizes {
  if (layoutType === "grid1") {
    return { ...FONT_SIZES_SINGLE_COLUMN };
  }
  if (layoutType === "slide") {
    return { ...FONT_SIZES_SLIDE };
  }
  if (textScale === "large") {
    return { ...FONT_SIZES_LARGE };
  }
  return {
    title: PDF_TEXT_STYLE.titleSize,
    description: PDF_TEXT_STYLE.descriptionSize,
    dosageValue: PDF_TEXT_STYLE.dosageValueSize,
    dosageLabel: PDF_TEXT_STYLE.dosageLabelSize,
    precautionTitle: PDF_TEXT_STYLE.precautionTitleSize,
    precautionText: PDF_TEXT_STYLE.precautionTextSize,
  };
}

/**
 * レイアウトと文字サイズの設定に応じたカード内のフォントサイズを取得する
 *
 * 1列レイアウトは高齢者向けの拡大表示サイズを使う（文字サイズの設定に関わらず）。
 * スライドはスライド専用のサイズを使う（文字サイズの設定に関わらず）。
 * 2〜4列で「大きめ」を選んだ場合は約1.25倍のサイズを使う。
 * 説明・注意点には、さらにカードごとの文字サイズの倍率を掛ける。
 *
 * @param layoutType - レイアウトタイプ（省略時は通常サイズ）
 * @param textScale - 文字サイズの設定（省略時は "standard"）
 * @param textStyle - カードごとの説明・注意点の文字の見た目（省略時は標準サイズ）
 * @returns カード内の各テキストのフォントサイズ
 */
export function getPdfCardFontSizes(
  layoutType?: LayoutType,
  textScale: TextScale = "standard",
  textStyle?: CardTextStyle
): PdfCardFontSizes {
  const base = getPdfCardBaseFontSizes(layoutType, textScale);
  const { descriptionSize, precautionSize } = resolveCardTextStyle(textStyle);
  const precautionScale = CARD_TEXT_SCALES[precautionSize];
  return {
    ...base,
    description: base.description * CARD_TEXT_SCALES[descriptionSize],
    precautionTitle: base.precautionTitle * precautionScale,
    precautionText: base.precautionText * precautionScale,
  };
}

/**
 * 太字かどうかに応じた、半角 1 文字の幅の比率を返す
 *
 * @param isBold - 太字か
 * @returns フォントサイズに対する幅の比率（`PDF_HALF_WIDTH_CHAR_RATIO`）
 */
export function getPdfHalfWidthRatio(isBold: boolean): number {
  return isBold
    ? PDF_HALF_WIDTH_CHAR_RATIO.bold
    : PDF_HALF_WIDTH_CHAR_RATIO.regular;
}

/**
 * 文中の `**太字**` の記号を外した説明・注意点（1 件分）
 */
export type PdfMarkupText = {
  /** 記号を外した文章（最大文字数で切ったもの。注意点は行頭の「•」付き） */
  text: string;
  /** text の中の太字の範囲（カード全体が太字のときは、分けて描く必要がないため空） */
  boldRanges: BoldRange[];
  /** 行数の見積もりに使う半角 1 文字の幅（一部でも太字なら、はみ出さないよう全体を太字の幅にする） */
  halfWidthRatio: number;
};

/**
 * 最大文字数で切った文章から `**太字**` の記号を外し、太字の範囲と見積もりに使う幅を求める
 *
 * @param source - 記号付きの文章
 * @param maxLength - 最大文字数（記号も数える）
 * @param isBold - カード全体が太字か
 * @returns 記号を外した文章
 */
function parsePdfMarkupText(
  source: string,
  maxLength: number,
  isBold: boolean
): PdfMarkupText {
  const { text, boldRanges } = parseBoldMarkup(source.slice(0, maxLength));
  return {
    text,
    boldRanges: isBold ? [] : boldRanges,
    halfWidthRatio: getPdfHalfWidthRatio(isBold || boldRanges.length > 0),
  };
}

/**
 * 説明から文中の `**太字**` の記号を外す（PowerPoint 出力でも使う）
 *
 * @param description - 説明（記号付き）
 * @param isBold - カードの説明全体が太字か
 * @returns 記号を外した説明
 */
export function parsePdfDescription(
  description: string,
  isBold = false
): PdfMarkupText {
  return parsePdfMarkupText(description, TEXT_LIMITS.description, isBold);
}

/** 注意点の行頭に付ける記号 */
const PRECAUTION_BULLET = "• ";

/**
 * 注意点 1 件から文中の `**太字**` の記号を外し、行頭の「•」を付ける（PowerPoint 出力でも同じ表記を使う）
 *
 * @param value - 注意点（記号付き）
 * @param isBold - カードの注意点全体が太字か
 * @returns 「• 注意点」形式の文章
 */
export function parsePdfPrecaution(
  value: string,
  isBold = false
): PdfMarkupText {
  const { text, boldRanges, halfWidthRatio } = parsePdfMarkupText(
    value,
    TEXT_LIMITS.precaution,
    isBold
  );
  return {
    text: `${PRECAUTION_BULLET}${text}`,
    boldRanges: boldRanges.map(({ start, end }) => ({
      start: start + PRECAUTION_BULLET.length,
      end: end + PRECAUTION_BULLET.length,
    })),
    halfWidthRatio,
  };
}

/**
 * タイトルのフォントサイズからカード番号バッジの直径を求める
 *
 * @param titleFontSize - タイトルのフォントサイズ（ポイント単位）
 * @returns バッジの直径（ポイント単位）
 */
export function getPdfCardNumberBadgeSize(titleFontSize: number): number {
  return titleFontSize * CARD_NUMBER_BADGE_RATIO.size;
}

/**
 * タイトルを置ける幅を求める（カード番号バッジがあればその分を引く）
 *
 * @param contentWidth - カード内コンテンツの幅（ポイント単位）
 * @param titleFontSize - タイトルのフォントサイズ（ポイント単位）
 * @param hasCardNumber - カード番号バッジを表示するか
 * @returns タイトルの幅（ポイント単位）
 */
export function getPdfTitleWidth(
  contentWidth: number,
  titleFontSize: number,
  hasCardNumber: boolean
): number {
  if (!hasCardNumber) return contentWidth;
  return (
    contentWidth -
    getPdfCardNumberBadgeSize(titleFontSize) -
    PDF_SPACING.cardNumberGap
  );
}

/**
 * 幅とフォントサイズから1行あたりの概算文字数を求める
 *
 * @param width - テキスト領域の幅（ポイント単位）
 * @param fontSize - フォントサイズ（ポイント単位）
 * @param charWidthRatio - フォントサイズに対する1文字幅の係数（`PDF_CHAR_WIDTH_RATIO`）
 * @returns 1行あたりの概算文字数（切り捨て。狭すぎる場合も最低 1 文字）
 */
export function estimateCharsPerLine(
  width: number,
  fontSize: number,
  charWidthRatio: number
): number {
  // 0 以下だと truncateToLines が切り詰めをスキップしてしまうため、下限を 1 にする
  return Math.max(1, Math.floor(width / (fontSize * charWidthRatio)));
}

/** 行に収めるために空白を詰められる割合（@react-pdf/textkit の改行処理と同じ 3/9） */
const PDF_SPACE_SHRINK_RATIO = 3 / 9;

/** 半角の空白の幅（フォントサイズに対する比率。NotoSansJP の実測 0.224〜0.227） */
const PDF_SPACE_WIDTH_RATIO = 0.23;

/** 半角として幅を見積もる文字（ASCII の印字可能文字）。それ以外は全角（1em）とみなす */
const HALF_WIDTH_CHAR_PATTERN = /^[ -~]$/;

/** 用量テキストを 1 行に収めるために縮小するときの最小フォントサイズ（ポイント単位） */
const PDF_DOSAGE_MIN_FONT_SIZE = 4;

/**
 * 1 行フィット計算の安全係数
 *
 * @remarks
 * NotoSansJP のグリフ幅と近似値の微差やサブピクセル丸めで、
 * 境界ギリギリで 2 行に折り返すのを防ぐための余裕
 */
const PDF_SINGLE_LINE_FIT_SAFETY_RATIO = 0.96;

/** 近似値より幅が広い半角文字（1em 相当として見積もる） */
const VERY_WIDE_HALF_WIDTH_CHAR_PATTERN = /^[MWmw@%&]$/;

/** 近似値よりやや幅が広い半角英大文字（0.78em 相当として見積もる） */
const UPPERCASE_HALF_WIDTH_CHAR_PATTERN = /^[A-Z]$/;

/** 半角英大文字の幅比率 */
const PDF_UPPERCASE_CHAR_RATIO = 0.78;

/** 近似値よりやや幅が広い半角小文字・記号（NotoSansJP 実測 Regular 0.606〜0.620 / Bold 0.626〜0.644） */
const WIDE_LOWERCASE_HALF_WIDTH_CHAR_PATTERN = /^[bdhnopqu`]$/;

/** 幅広の半角小文字・記号の幅比率 */
const PDF_WIDE_LOWERCASE_CHAR_RATIO = 0.65;

/**
 * 用量の 1 項目分の幅を求める
 *
 * @param contentWidth - カード内コンテンツの幅（ポイント単位）
 * @param columnCount - その行に並べる用量項目の数（1〜3）
 * @returns 1 項目分の幅（ポイント単位）
 */
export function getPdfDosageItemWidth(
  contentWidth: number,
  columnCount: number
): number {
  const count = Math.max(1, columnCount);
  return (contentWidth - PDF_SPACING.dosageGap * (count - 1)) / count;
}

/**
 * テキストが指定幅の 1 行に収まるフォントサイズを求める
 *
 * @remarks
 * 基準サイズで収まる場合はそのまま返す。収まらない場合は 1 行に収まるサイズまで縮小する。
 * 描画（card.ts）と A4 収容見積もり（layout.ts）の両方で同じ計算を使う。
 *
 * @param text - テキスト
 * @param maxWidth - 1 行の最大幅（ポイント単位）
 * @param baseFontSize - 基準のフォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（`PDF_HALF_WIDTH_CHAR_RATIO`）
 * @param minFontSize - 縮小時の下限フォントサイズ（省略時は 4pt）
 * @returns 1 行に収まるフォントサイズ（ポイント単位）
 */
export function fitPdfFontSizeToSingleLine(
  text: string,
  maxWidth: number,
  baseFontSize: number,
  halfWidthRatio: number,
  minFontSize: number = PDF_DOSAGE_MIN_FONT_SIZE
): number {
  if (text === "" || maxWidth <= 0) return baseFontSize;

  const unitWidth = measurePdfTextWidth(text, 1, halfWidthRatio);
  if (unitWidth <= 0) return baseFontSize;

  const safeWidth = maxWidth * PDF_SINGLE_LINE_FIT_SAFETY_RATIO;
  if (unitWidth * baseFontSize <= safeWidth) return baseFontSize;

  const fitted = Math.floor((safeWidth / unitWidth) * 10) / 10;
  return Math.min(baseFontSize, Math.max(minFontSize, fitted));
}

/**
 * テキストの描画幅を見積もる
 *
 * @remarks
 * 全角文字は 1em、半角の空白は約 0.23em、幅の広い半角文字（M/W/m/w/@/%/&）は 1em、
 * その他の半角英大文字は 0.78em、残りの半角文字は halfWidthRatio として安全側に見積もる。
 *
 * @param text - テキスト
 * @param fontSize - フォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の基本幅（`PDF_HALF_WIDTH_CHAR_RATIO`）
 * @returns 幅（ポイント単位）
 */
export function measurePdfTextWidth(
  text: string,
  fontSize: number,
  halfWidthRatio: number
): number {
  return Array.from(text).reduce((sum, char) => {
    if (char === " ") return sum + fontSize * PDF_SPACE_WIDTH_RATIO;
    if (VERY_WIDE_HALF_WIDTH_CHAR_PATTERN.test(char)) return sum + fontSize;
    if (UPPERCASE_HALF_WIDTH_CHAR_PATTERN.test(char)) {
      return (
        sum + fontSize * Math.max(halfWidthRatio, PDF_UPPERCASE_CHAR_RATIO)
      );
    }
    if (WIDE_LOWERCASE_HALF_WIDTH_CHAR_PATTERN.test(char)) {
      return (
        sum +
        fontSize * Math.max(halfWidthRatio, PDF_WIDE_LOWERCASE_CHAR_RATIO)
      );
    }
    return (
      sum + fontSize * (HALF_WIDTH_CHAR_PATTERN.test(char) ? halfWidthRatio : 1)
    );
  }, 0);
}

/**
 * 折り返した 1 行の、元のテキスト上の範囲
 */
type PdfTextLine = {
  /** 行頭の位置 */
  start: number;
  /** 行末の位置（行の最後の文字の次） */
  end: number;
  /** 行の幅（ポイント単位） */
  width: number;
};

/**
 * 1 段落を折り返しの単位に分ける正規表現
 *
 * CJK・全角文字は 1 文字ずつ、空白のまとまりと非 CJK の半角語はそれぞれのまとまりとして切り出す。
 * 実際の PDF 生成（Worker のハイフネーション設定）では CJK を含む語全体を文字単位で分割するため、
 * 半角文字と CJK が空白なしで隣接する箇所では見積もりが安全側（多め）に倒れる。
 */
const BREAK_UNIT_PATTERN =
  /[\u3000-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]| +|[^\u3000-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF ]+/g;

/**
 * 1 段落を折り返しの単位に分ける
 *
 * 日本語・全角文字は 1 文字ずつ、半角語と空白はそれぞれのまとまりで区切る。
 *
 * @param paragraph - 改行を含まないテキスト
 * @returns 折り返しの単位（空白も 1 単位として残す）
 */
function splitIntoBreakUnits(paragraph: string): string[] {
  return paragraph.match(BREAK_UNIT_PATTERN) ?? [];
}

/**
 * テキストを PDF の折り返しに近い規則で行に分ける
 *
 * @remarks
 * react-pdf の改行（入りきらなくなる直前の区切りで改行する。日本語は 1 文字ごとに区切れる）を
 * 文字の種類ごとの幅で近似する。改行文字では必ず改行する。
 *
 * @param text - テキスト
 * @param width - テキスト領域の幅（ポイント単位）
 * @param fontSize - フォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（`PDF_HALF_WIDTH_CHAR_RATIO`）
 * @returns 行ごとの範囲
 */
function wrapPdfText(
  text: string,
  width: number,
  fontSize: number,
  halfWidthRatio: number
): PdfTextLine[] {
  const lines: PdfTextLine[] = [];
  let offset = 0;

  for (const paragraph of text.split("\n")) {
    let line: PdfTextLine = { start: offset, end: offset, width: 0 };
    // 行内の空白が縮められる幅（react-pdf は空白を幅の 1/3 まで詰めて 1 行に収める）
    let shrink = 0;
    for (const unit of splitIntoBreakUnits(paragraph)) {
      const unitWidth = measurePdfTextWidth(unit, fontSize, halfWidthRatio);
      const isSpace = unit.trim() === "";
      const start = offset;
      offset += unit.length;
      if (line.end > line.start && line.width + unitWidth - shrink > width) {
        lines.push(line);
        // 行頭に来る空白は描かれない
        line = isSpace
          ? { start: offset, end: offset, width: 0 }
          : { start, end: offset, width: unitWidth };
        shrink = 0;
      } else {
        line = { ...line, end: offset, width: line.width + unitWidth };
        if (isSpace) shrink += unitWidth * PDF_SPACE_SHRINK_RATIO;
      }
      // 1 語だけで行幅を超える長い半角文字列（URL 等）は、描画前に breakPdfOverflowWords で分割する前提に合わせて文字単位で折り返す
      if (!isSpace && unitWidth > width) {
        let charOffset = line.start;
        line = { start: charOffset, end: charOffset, width: 0 };
        for (const char of Array.from(unit)) {
          const charWidth = measurePdfTextWidth(char, fontSize, halfWidthRatio);
          const charStart = charOffset;
          charOffset += char.length;
          if (line.end > line.start && line.width + charWidth > width) {
            lines.push(line);
            line = { start: charStart, end: charOffset, width: charWidth };
          } else {
            line = { ...line, end: charOffset, width: line.width + charWidth };
          }
        }
        shrink = 0;
      }
    }
    lines.push(line);
    // 改行文字の分
    offset += 1;
  }

  return lines;
}

/**
 * テキストを PDF で折り返したときの行数を見積もる
 *
 * @param text - テキスト
 * @param width - テキスト領域の幅（ポイント単位）
 * @param fontSize - フォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（`PDF_HALF_WIDTH_CHAR_RATIO`）
 * @returns 行数（空文字は 1 行）
 */
export function countPdfTextLines(
  text: string,
  width: number,
  fontSize: number,
  halfWidthRatio: number
): number {
  return wrapPdfText(text, width, fontSize, halfWidthRatio).length;
}

/**
 * テキストを PDF で折り返したときに指定の行数に収まるよう切り詰める
 *
 * @remarks
 * 文字の種類ごとの幅で折り返しを見積もり、収まらなければ最後の行の末尾を「…」にする。
 * 1 文字あたりの平均幅で切り詰める truncateToLines と違い、日本語（1em 幅）が多くても行数を超えない。
 *
 * @param text - テキスト
 * @param maxLines - 最大行数
 * @param width - テキスト領域の幅（ポイント単位）
 * @param fontSize - フォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（`PDF_HALF_WIDTH_CHAR_RATIO`）
 * @returns 切り詰めたテキスト（収まる場合はそのまま）
 */
export function fitPdfTextToLines(
  text: string,
  maxLines: number,
  width: number,
  fontSize: number,
  halfWidthRatio: number
): string {
  const lines = wrapPdfText(text, width, fontSize, halfWidthRatio);
  const lastLine = lines[maxLines - 1];
  if (lines.length <= maxLines || lastLine === undefined) return text;

  // 最後の行の末尾を、「…」が入るまで削る（狭すぎる場合も 1 文字は残す）
  const ellipsisWidth = measurePdfTextWidth("…", fontSize, halfWidthRatio);
  let chars = Array.from(text.slice(lastLine.start, lastLine.end).trimEnd());
  while (
    chars.length > 1 &&
    measurePdfTextWidth(chars.join(""), fontSize, halfWidthRatio) +
      ellipsisWidth >
      width
  ) {
    chars = Array.from(chars.slice(0, -1).join("").trimEnd());
  }
  return `${text.slice(0, lastLine.start)}${chars.join("")}…`;
}

/**
 * カードのタイトルに出す文字列を作る（1 行に収まるよう切り詰める）
 *
 * @param title - 運動名（空欄なら「無題の運動」）
 * @param titleWidth - タイトルを置ける幅（ポイント単位。getPdfTitleWidth）
 * @param fontSize - タイトルのフォントサイズ（ポイント単位）
 * @returns 表示する文字列
 */
export function getPdfCardTitleText(
  title: string,
  titleWidth: number,
  fontSize: number
): string {
  if (!title) return LABELS.untitledExercise;
  return fitPdfTextToLines(
    title.slice(0, TEXT_LIMITS.title),
    LINE_CLAMP.title,
    titleWidth,
    fontSize,
    PDF_HALF_WIDTH_CHAR_RATIO.bold
  );
}

/**
 * カードの説明に出す文字列を作る（`**太字**` の記号を外し、行数の上限で切り詰める）
 *
 * @param description - 説明（記号付き）
 * @param contentWidth - カード内コンテンツの幅（ポイント単位）
 * @param fontSize - 説明のフォントサイズ（ポイント単位）
 * @returns 表示する文字列
 */
export function getPdfCardDescriptionText(
  description: string,
  contentWidth: number,
  fontSize: number
): string {
  return truncateToLines(
    parsePdfDescription(description).text,
    LINE_CLAMP.description,
    estimateCharsPerLine(contentWidth, fontSize, PDF_CHAR_WIDTH_RATIO.body)
  );
}

/**
 * 拡大したカードの説明に出す文字列を作る（ページに収まる行数でさらに切り詰める）
 *
 * @param description - 説明（記号付き）
 * @param contentWidth - カード内コンテンツの幅（ポイント単位）
 * @param fontSize - 説明のフォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（parsePdfDescription）
 * @param maxLines - 行数の上限（getPdfCardTextLimits。null は追加の制限なし）
 * @returns 表示する文字列
 */
export function getPdfCardLimitedDescriptionText(
  description: string,
  contentWidth: number,
  fontSize: number,
  halfWidthRatio: number,
  maxLines: number | null
): string {
  const text = getPdfCardDescriptionText(description, contentWidth, fontSize);
  return maxLines === null
    ? text
    : fitPdfTextToLines(text, maxLines, contentWidth, fontSize, halfWidthRatio);
}

/**
 * 1 語だけで行幅を超える半角連続文字列に改行を入れ、PDF で横にはみ出さないようにする
 *
 * @remarks
 * Worker のハイフネーション設定は通常の英単語を途中で切らないよう半角のみの語を `[word]` で返すため、
 * 1 語だけで行幅を超える長い半角文字列はそのまま渡すと枠の右端をはみ出す。
 * PDF の Text 要素に渡す直前にこの関数を通すことで、通常の英単語のワードラップを維持しつつ
 * 行幅を超える語だけを文字単位で折り返せるようにする（キャンバス表示には使わない）。
 *
 * @param text - テキスト
 * @param width - テキスト領域の幅（ポイント単位）
 * @param fontSize - フォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（`PDF_HALF_WIDTH_CHAR_RATIO`）
 * @returns 行幅を超える半角語を改行で分割したテキスト
 */
export function breakPdfOverflowWords(
  text: string,
  width: number,
  fontSize: number,
  halfWidthRatio: number
): string {
  if (!text || width <= 0) return text;

  return text
    .split("\n")
    .map((paragraph) =>
      splitIntoBreakUnits(paragraph)
        .map((part) => {
          if (part.trim() === "" || CJK_PATTERN.test(part)) {
            return part;
          }
          if (measurePdfTextWidth(part, fontSize, halfWidthRatio) <= width) {
            return part;
          }
          // 1 語だけで行幅を超える半角文字列を、行幅に収まるチャンクごとに改行で区切る
          const chunks: string[] = [];
          let current = "";
          let currentWidth = 0;
          for (const char of Array.from(part)) {
            const charWidth = measurePdfTextWidth(
              char,
              fontSize,
              halfWidthRatio
            );
            if (current !== "" && currentWidth + charWidth > width) {
              chunks.push(current);
              current = char;
              currentWidth = charWidth;
            } else {
              current += char;
              currentWidth += charWidth;
            }
          }
          if (current !== "") {
            chunks.push(current);
          }
          return chunks.join("\n");
        })
        .join("")
    )
    .join("\n");
}

/**
 * カードの注意点 1 件に出す文字列を作る（`**太字**` の記号を外して行頭に「•」を付け、行数の上限で切り詰める）
 *
 * @param value - 注意点（記号付き）
 * @param textWidth - 注意点の枠の中の幅（ポイント単位。getPdfPrecautionTextWidth）
 * @param fontSize - 注意点のフォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（parsePdfPrecaution）
 * @param maxLines - 行数の上限（getPdfCardTextLimits）
 * @returns 表示する文字列
 */
export function getPdfCardPrecautionText(
  value: string,
  textWidth: number,
  fontSize: number,
  halfWidthRatio: number,
  maxLines: number
): string {
  return fitPdfTextToLines(
    parsePdfPrecaution(value).text,
    maxLines,
    textWidth,
    fontSize,
    halfWidthRatio
  );
}

/**
 * スライドのカードの大きさ（ポイント単位）
 */
export type PdfSlideCardSize = {
  /** 幅 */
  width: number;
  /** 高さ */
  height: number;
};

/**
 * スライドのカード内の寸法（ポイント単位）
 */
export type PdfSlideColumns = {
  /** カード内側の幅（枠線と余白を除く） */
  innerWidth: number;
  /** タイトル行の下の本体（左右の列）の高さ */
  bodyHeight: number;
  /** 左の列の幅（＝画像の幅） */
  leftColumnWidth: number;
  /** 画像の高さ */
  imageHeight: number;
  /** 右の列の幅 */
  rightColumnWidth: number;
};

/**
 * 説明・注意点に出す行数の上限
 */
export type PdfCardTextLines = {
  /** 説明の行数（説明が空なら 0） */
  descriptionLines: number;
  /** 注意点 1 件あたりの行数 */
  precautionLines: number;
};

/** スライドのカードの枠線と内側の余白（片側。PowerPoint 出力でも同じ値を使う） */
export const PDF_SLIDE_CARD_INSET =
  PDF_CARD_STYLE.borderWidth + PDF_SLIDE.cardPadding;

/** スライドのタイトル行の高さ（下の余白を含む。番号バッジの有無に関わらず同じ高さを確保する。PowerPoint 出力でも同じ値を使う） */
export const PDF_SLIDE_TITLE_ROW_HEIGHT =
  Math.max(
    FONT_SIZES_SLIDE.title * PDF_DEFAULT_LINE_HEIGHT,
    FONT_SIZES_SLIDE.title * CARD_NUMBER_BADGE_RATIO.size
  ) + PDF_SLIDE.titleMarginBottom;

/** 注意点 1 件あたりの行数を減らすときの順 */
const PDF_PRECAUTION_LINE_STEPS = [LINE_CLAMP.precaution, 2, 1] as const;

/** 注意点の行数を減らしてでも確保したい説明の行数 */
const PDF_DESCRIPTION_MIN_LINES = 3;

/**
 * 決まった高さに収まるよう、説明と注意点に行数を配分する
 *
 * @remarks
 * 次の順で行数を決める。スライドと、文字を拡大した縦型カードの両方で使う。
 * 1. 注意点 1 件あたり 3 行で、残りの高さに入るだけ説明を出す
 * 2. 説明が 3 行（説明がそれより短ければその行数）に届かなければ、注意点を 2 行、1 行と減らす
 *    （説明が空でも、注意点だけで高さを超えるなら減らす）
 * 3. それでも届かなければ、説明を 1 行まで減らす
 *
 * @param availableHeight - 説明と注意点を置ける高さ（ポイント単位）
 * @param descriptionLines - 説明をすべて出したときの行数（説明が空なら 0）
 * @param descriptionLineHeight - 説明 1 行の高さ（ポイント単位）
 * @param getPrecautionHeight - 注意点 1 件あたりの行数の上限から、注意点の枠の高さ（上の余白を含む）を求める関数
 * @returns 説明と注意点 1 件あたりの行数
 */
export function allocatePdfCardTextLines(
  availableHeight: number,
  descriptionLines: number,
  descriptionLineHeight: number,
  getPrecautionHeight: (maxLines: number) => number
): PdfCardTextLines {
  // 残りの高さが負なら負の行数になり、説明が空でも「収まらない」と判定できる
  const getFittingLines = (maxLines: number): number =>
    Math.min(
      descriptionLines,
      Math.floor(
        (availableHeight - getPrecautionHeight(maxLines)) /
          descriptionLineHeight
      )
    );

  const wantedLines = Math.min(descriptionLines, PDF_DESCRIPTION_MIN_LINES);
  for (const precautionLines of PDF_PRECAUTION_LINE_STEPS) {
    const fittingLines = getFittingLines(precautionLines);
    if (fittingLines >= wantedLines) {
      return { descriptionLines: fittingLines, precautionLines };
    }
  }
  return {
    descriptionLines:
      descriptionLines > 0 ? Math.max(1, getFittingLines(1)) : 0,
    precautionLines: 1,
  };
}

/**
 * スライドのカードの大きさを求める
 *
 * @remarks
 * A4 横のコンテンツ領域から、ヘッダー・ヘッダーとの間隔・ページ下端の余裕を引いた固定の大きさ。
 * ヘッダーは全ページに出すため、全ページで同じ大きさになる。キャンバスは縦横比にこの値を使う。
 * PowerPoint 出力ではスライドサイズから求めたコンテンツ領域を渡して同じ計算を使う。
 *
 * @param contentSize - ページのコンテンツ領域（余白を除いた大きさ。省略時は A4 横）
 * @returns カードの大きさ（ポイント単位）
 */
export function getPdfSlideCardSize(
  contentSize: { width: number; height: number } = getPdfContentSize("slide")
): PdfSlideCardSize {
  return {
    width: contentSize.width,
    height:
      contentSize.height -
      PDF_HEADER_HEIGHT -
      PDF_SLIDE.headerGap -
      PDF_SLIDE.pageBottomMargin,
  };
}

/**
 * スライドのカード内の左右の列の幅と画像の大きさを求める
 *
 * @remarks
 * 左の列（画像＋用量）は基本の比率の幅で 5:3 の画像を置く。
 *
 * @param cardSize - カードの大きさ（省略時は A4 横のスライドのカード）
 * @returns カード内の寸法（ポイント単位）
 */
export function getPdfSlideColumns(
  cardSize: PdfSlideCardSize = getPdfSlideCardSize()
): PdfSlideColumns {
  const innerWidth = cardSize.width - PDF_SLIDE_CARD_INSET * 2;
  const bodyHeight =
    cardSize.height - PDF_SLIDE_CARD_INSET * 2 - PDF_SLIDE_TITLE_ROW_HEIGHT;
  const leftColumnWidth =
    (innerWidth - PDF_SLIDE.columnGap) * PDF_SLIDE.imageColumnRatio;
  const imageHeight = leftColumnWidth / PDF_IMAGE_ASPECT_RATIO;
  return {
    innerWidth,
    bodyHeight,
    leftColumnWidth,
    imageHeight,
    rightColumnWidth: innerWidth - PDF_SLIDE.columnGap - leftColumnWidth,
  };
}

/**
 * 注意点の枠の幅から、枠の中の文字を置ける幅を求める
 *
 * @param boxWidth - 注意点の枠の幅（ポイント単位）
 * @param printColorMode - 印刷の色づかい（白黒は枠線を引く）
 * @param padding - 枠の内側の余白（省略時は縦型カードの既定値）
 * @returns 文字を置ける幅（ポイント単位）
 */
export function getPdfPrecautionTextWidth(
  boxWidth: number,
  printColorMode: PrintColorMode,
  padding: number = PDF_SPACING.precautionPadding
): number {
  const borderWidth =
    printColorMode === "monochrome" ? PDF_SPACING.precautionBorderWidth : 0;
  return boxWidth - (padding + borderWidth) * 2;
}

/**
 * スライドの説明・注意点に出す行数の上限を求める
 *
 * @remarks
 * 右の列（本体の高さ）に必ず収まるよう、説明（最大 10 行）と注意点に行数を配分する
 * （配分の順は allocatePdfCardTextLines）。
 * PDF とキャンバスの両方で同じ結果を使う。
 *
 * @param item - エディタアイテム（説明・注意点・文字の見た目）
 * @param settings - プロジェクト設定（印刷の色づかい）
 * @returns 説明と注意点 1 件あたりの行数
 */
export function getSlideTextLines(
  item: Pick<EditorItem, "description" | "precautions" | "textStyle">,
  settings: Pick<ResolvedProjectSettings, "printColorMode">
): PdfCardTextLines {
  const { bodyHeight, rightColumnWidth } = getPdfSlideColumns();
  const fontSizes = getPdfCardFontSizes("slide", "standard", item.textStyle);
  const { descriptionBold, precautionBold } = resolveCardTextStyle(
    item.textStyle
  );
  const descriptionLineHeight =
    fontSizes.description * PDF_SPACING.descriptionLineHeight;
  const hasDescription = item.description !== "";
  const description = parsePdfDescription(item.description, descriptionBold);
  const actualDescriptionLines = hasDescription
    ? countPdfTextLines(
        description.text,
        rightColumnWidth,
        fontSizes.description,
        description.halfWidthRatio
      )
    : 0;

  const precautions = item.precautions ?? [];
  const precautionTextWidth = getPdfPrecautionTextWidth(
    rightColumnWidth,
    settings.printColorMode,
    PDF_SLIDE.precautionPadding
  );
  const precautionLineCounts = precautions.map((p) => {
    const { text, halfWidthRatio } = parsePdfPrecaution(p.value, precautionBold);
    return countPdfTextLines(
      text,
      precautionTextWidth,
      fontSizes.precautionText,
      halfWidthRatio
    );
  });
  // 枠の内側の余白と枠線（白黒のみ）の和（片側）
  const precautionBoxInset = (rightColumnWidth - precautionTextWidth) / 2;

  /**
   * 注意点 1 件あたりの行数を maxLines にしたときの、注意点の枠の高さ（上の余白を含む）
   *
   * @param maxLines - 注意点 1 件あたりの行数
   * @returns 高さ（ポイント単位。注意点がなければ 0）
   */
  const getPrecautionHeight = (maxLines: number): number => {
    if (precautions.length === 0) return 0;
    const textLines = precautionLineCounts.reduce(
      (sum, lines) => sum + Math.min(lines, maxLines),
      0
    );
    const itemGaps = Math.max(0, precautions.length - 1) * PDF_SLIDE.precautionItemGap;
    return (
      (hasDescription ? PDF_SLIDE.precautionMarginTop : 0) +
      precautionBoxInset * 2 +
      fontSizes.precautionTitle * PDF_DEFAULT_LINE_HEIGHT +
      PDF_SLIDE.precautionTitleMarginBottom +
      textLines * fontSizes.precautionText * PDF_SPACING.precautionLineHeight +
      itemGaps
    );
  };

  return allocatePdfCardTextLines(
    bodyHeight,
    Math.min(actualDescriptionLines, PDF_SLIDE.descriptionMaxLines),
    descriptionLineHeight,
    getPrecautionHeight
  );
}

/**
 * スライドの説明に出す文字列を作る（`**太字**` の記号を外し、行数の上限で切り詰める）
 *
 * @param description - 説明（記号付き）
 * @param maxLines - 行数の上限（getSlideTextLines）
 * @param width - 右の列の幅（ポイント単位）
 * @param fontSize - 説明のフォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（parsePdfDescription）
 * @returns 表示する文字列
 */
export function getPdfSlideDescriptionText(
  description: string,
  maxLines: number,
  width: number,
  fontSize: number,
  halfWidthRatio: number
): string {
  return fitPdfTextToLines(
    parsePdfDescription(description).text,
    maxLines,
    width,
    fontSize,
    halfWidthRatio
  );
}

/**
 * スライドの注意点 1 件に出す文字列を作る（`**太字**` の記号を外して行頭に「•」を付け、行数の上限で切り詰める）
 *
 * @param value - 注意点（記号付き）
 * @param maxLines - 行数の上限（getSlideTextLines）
 * @param textWidth - 注意点の枠の中の幅（ポイント単位。getPdfPrecautionTextWidth）
 * @param fontSize - 注意点のフォントサイズ（ポイント単位）
 * @param halfWidthRatio - 半角 1 文字の幅（parsePdfPrecaution）
 * @returns 表示する文字列
 */
export function getPdfSlidePrecautionText(
  value: string,
  maxLines: number,
  textWidth: number,
  fontSize: number,
  halfWidthRatio: number
): string {
  return fitPdfTextToLines(
    parsePdfPrecaution(value).text,
    maxLines,
    textWidth,
    fontSize,
    halfWidthRatio
  );
}
