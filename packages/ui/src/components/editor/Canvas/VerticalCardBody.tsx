"use client";

import {
  EDITOR_TEXT_STYLE,
  EDITOR_TEXT_STYLE_LARGE,
  EDITOR_TEXT_STYLE_SINGLE_COLUMN,
  EDITOR_TEXT_STYLE_XLARGE,
  TEXT_SCALE_RATIOS,
} from "@rehab-grid/core/lib/constants";
import { getPdfCardTextLimits } from "@rehab-grid/core/lib/pdf/layout";
import {
  getPdfCardFontSizes,
  getPdfCardImageSize,
  getPdfCardLimitedDescriptionText,
  getPdfCardPrecautionText,
  getPdfPrecautionTextWidth,
  parsePdfDescription,
  parsePdfPrecaution,
} from "@rehab-grid/core/lib/pdf/metrics";
import type {
  PageOrientation,
  PrintColorMode,
  TextScale,
} from "@rehab-grid/core/types";
import { calculatePdfCardWidth } from "@rehab-grid/core/utils/pdf";

import { BoldMarkupText } from "./BoldMarkupText";
import { CardDosages } from "./CardDosages";
import { CardImage } from "./CardImage";
import { CardPrecautions } from "./CardPrecautions";
import { getTextScaleStyle } from "./cardTextScale";
import { CardTitle } from "./CardTitle";
import { type CardBodyProps } from "./cardTypes";

/** 2〜4 列（およびモバイル表示）の、文字サイズの設定ごとのスタイル */
const MULTI_COLUMN_TEXT_STYLES = {
  standard: EDITOR_TEXT_STYLE,
  large: EDITOR_TEXT_STYLE_LARGE,
  xlarge: EDITOR_TEXT_STYLE_XLARGE,
} as const satisfies Record<TextScale, unknown>;

/**
 * VerticalCardBody コンポーネントの Props
 */
type VerticalCardBodyProps = CardBodyProps & {
  /** 文字サイズの設定 */
  textScale: TextScale;
  /** 用紙の向きの設定（PDF の説明・注意点省略位置の計算に使う） */
  pageOrientation: PageOrientation;
  /** 印刷の色づかい（白黒モードの注意点枠線幅を含めた省略位置の計算に使う） */
  printColorMode: PrintColorMode;
};

/**
 * 縦型の運動カードの中身（画像 → タイトル → 説明 → 用量 → 注意点）
 */
export function VerticalCardBody({
  item,
  imageUrl,
  isImageDragOver,
  isMobile,
  onImageAreaClick,
  layoutType,
  textScale,
  pageOrientation,
  printColorMode,
  cardNumber,
  dosageLabels,
  inlineEdit,
  touchHandlers,
}: VerticalCardBodyProps) {
  // デスクトップの 1 列は専用の大きなスタイルを基準にし、説明と注意点だけを倍率で拡大する。
  // モバイルは 1 列表示でも大きなスタイルを使わないため、2〜4 列と同じスタイルにする
  const isSingleColumn = layoutType === "grid1" && !isMobile;
  const textStyle = isSingleColumn
    ? EDITOR_TEXT_STYLE_SINGLE_COLUMN
    : MULTI_COLUMN_TEXT_STYLES[textScale];
  const bodyScale = isSingleColumn ? TEXT_SCALE_RATIOS[textScale] : 1;
  // 説明と注意点は PDF と同じ設定・位置で切り詰めた文字列を出し、キャンバス上で「…」による省略を目視確認できるようにする
  const pdfLayoutType = layoutType ?? "grid2";
  const pdfCardWidth = calculatePdfCardWidth(pdfLayoutType, pageOrientation);
  const { width: pdfContentWidth } = getPdfCardImageSize(pdfCardWidth);
  const pdfPrecautionTextWidth = getPdfPrecautionTextWidth(
    pdfContentWidth,
    printColorMode
  );
  const pdfFontSizes = getPdfCardFontSizes(pdfLayoutType, textScale);
  const pdfTextLimits = getPdfCardTextLimits(item, pdfCardWidth, {
    layoutType: pdfLayoutType,
    textScale,
    pageOrientation,
    printColorMode,
    showCardNumbers: cardNumber !== undefined,
    dosageLabels,
  });
  const description = parsePdfDescription(item.description);
  const formatPrecaution = (value: string) => {
    const precaution = parsePdfPrecaution(value);
    return (
      <BoldMarkupText
        markup={precaution}
        displayedText={getPdfCardPrecautionText(
          value,
          pdfPrecautionTextWidth,
          pdfFontSizes.precautionText,
          precaution.halfWidthRatio,
          pdfTextLimits.precautionLines
        )}
      />
    );
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <CardImage
        itemId={item.id}
        title={item.title}
        imageUrl={imageUrl}
        isDragOver={isImageDragOver}
        isMobile={isMobile}
        onImageAreaClick={onImageAreaClick}
      />

      {/* タイトルと説明 */}
      <div className="space-y-2" {...touchHandlers}>
        <CardTitle
          title={item.title}
          cardNumber={cardNumber}
          inlineEdit={inlineEdit}
          className={textStyle.titleSize}
        />

        {/* 説明（あれば） */}
        {item.description !== "" ? (
          <div className={textStyle.descriptionSize}>
            <p
              className="text-muted-foreground whitespace-pre-line wrap-break-word"
              style={getTextScaleStyle(bodyScale)}
            >
              <BoldMarkupText
                markup={description}
                displayedText={getPdfCardLimitedDescriptionText(
                  item.description,
                  pdfContentWidth,
                  pdfFontSizes.description,
                  description.halfWidthRatio,
                  pdfTextLimits.descriptionLines
                )}
              />
            </p>
          </div>
        ) : null}
      </div>

      <CardDosages
        dosages={item.dosages}
        layoutType={layoutType}
        dosageLabels={dosageLabels}
        inlineEdit={inlineEdit}
        touchHandlers={touchHandlers}
        valueClassName={textStyle.dosageValueSize}
        labelClassName={textStyle.dosageLabelSize}
      />

      {item.precautions && item.precautions.length > 0 ? (
        <CardPrecautions
          precautions={item.precautions}
          touchHandlers={touchHandlers}
          titleClassName={textStyle.precautionTitleSize}
          textClassName={textStyle.precautionTextSize}
          scale={bodyScale}
          formatText={formatPrecaution}
        />
      ) : null}
    </div>
  );
}
