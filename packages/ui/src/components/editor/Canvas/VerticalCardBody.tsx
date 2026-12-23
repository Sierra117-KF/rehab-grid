"use client";

import {
  CARD_TEXT_SCALES,
  EDITOR_TEXT_STYLE,
  EDITOR_TEXT_STYLE_LARGE,
  EDITOR_TEXT_STYLE_SINGLE_COLUMN,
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
import { cn } from "@rehab-grid/core/lib/utils";
import type {
  LayoutType,
  PageOrientation,
  PrintColorMode,
  TextScale,
} from "@rehab-grid/core/types";
import { resolveCardTextStyle } from "@rehab-grid/core/utils/editor";
import { calculatePdfCardWidth } from "@rehab-grid/core/utils/pdf";

import { BoldMarkupText } from "./BoldMarkupText";
import { CardDosages } from "./CardDosages";
import { CardImage } from "./CardImage";
import { CardPrecautions } from "./CardPrecautions";
import { getTextScaleStyle } from "./cardTextScale";
import { CardTitle } from "./CardTitle";
import { type CardBodyProps } from "./cardTypes";

/**
 * カード内の文字サイズを選ぶ
 *
 * @remarks
 * デスクトップの 1 列は常に拡大スタイル（文字サイズの設定に関わらず）。
 * モバイルは 1 列表示でも拡大スタイルを使わないため、「大きめ」なら 2〜4 列向けの大きめスタイルにする。
 *
 * @param layoutType - レイアウトタイプ
 * @param textScale - 文字サイズの設定
 * @param isMobile - モバイル表示かどうか
 * @returns Tailwind のクラス名の組
 */
function getCardTextStyle(
  layoutType: LayoutType | undefined,
  textScale: TextScale,
  isMobile: boolean
):
  | typeof EDITOR_TEXT_STYLE
  | typeof EDITOR_TEXT_STYLE_LARGE
  | typeof EDITOR_TEXT_STYLE_SINGLE_COLUMN {
  if (layoutType === "grid1" && !isMobile) {
    return EDITOR_TEXT_STYLE_SINGLE_COLUMN;
  }
  return textScale === "large" ? EDITOR_TEXT_STYLE_LARGE : EDITOR_TEXT_STYLE;
}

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
  const textStyle = getCardTextStyle(layoutType, textScale, isMobile);
  const { descriptionSize, descriptionBold, precautionSize, precautionBold } =
    resolveCardTextStyle(item.textStyle);
  // 説明と注意点は PDF と同じ設定・位置で切り詰めた文字列を出し、キャンバス上で「…」による省略を目視確認できるようにする
  const pdfLayoutType = layoutType ?? "grid2";
  const pdfCardWidth = calculatePdfCardWidth(pdfLayoutType, pageOrientation);
  const { width: pdfContentWidth } = getPdfCardImageSize(pdfCardWidth);
  const pdfPrecautionTextWidth = getPdfPrecautionTextWidth(
    pdfContentWidth,
    printColorMode
  );
  const pdfFontSizes = getPdfCardFontSizes(
    pdfLayoutType,
    textScale,
    item.textStyle
  );
  const pdfTextLimits = getPdfCardTextLimits(item, pdfCardWidth, {
    layoutType: pdfLayoutType,
    textScale,
    pageOrientation,
    printColorMode,
    showCardNumbers: cardNumber !== undefined,
    dosageLabels,
  });
  const description = parsePdfDescription(item.description, descriptionBold);
  const formatPrecaution = (value: string) => {
    const precaution = parsePdfPrecaution(value, precautionBold);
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
        {item.description ? (
          <div className={textStyle.descriptionSize}>
            <p
              className={cn(
                "text-muted-foreground whitespace-pre-line wrap-break-word",
                descriptionBold && "font-bold"
              )}
              style={getTextScaleStyle(CARD_TEXT_SCALES[descriptionSize])}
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
          scale={CARD_TEXT_SCALES[precautionSize]}
          isBold={precautionBold}
          formatText={formatPrecaution}
        />
      ) : null}
    </div>
  );
}
