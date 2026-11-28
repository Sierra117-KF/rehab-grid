/**
 * カードの描画に使う色の決定
 *
 * PDF（card.ts）と PowerPoint（lib/pptx/card.ts）で同じ色づかいにするため、
 * `@react-pdf/renderer` に依存しない形で切り出している
 */

import {
  DOSAGE_DIVIDER_OPACITY,
  MONOCHROME_COLORS,
  PDF_COLORS,
  PDF_DOSAGE_COLORS,
} from "@rehab-grid/core/lib/constants";
import { type PrintColorMode } from "@rehab-grid/core/types";
import { mixWithWhite } from "@rehab-grid/core/utils/color";

/**
 * カードの描画に使う色
 */
export type PdfCardColors = {
  /** カードの枠線 */
  border: string;
  /** 用量の数値とラベルの間の区切り線 */
  dosageDivider: string;
  /** 用量のラベル */
  dosageLabel: string;
  /** カード番号バッジの背景 */
  cardNumberBackground: string;
  /** 注意点の背景 */
  precautionBackground: string;
  /** 注意点の枠線（カラーでは枠線を付けない） */
  precautionBorder: string | undefined;
  /** 注意点の見出し */
  precautionTitle: string;
  /** 注意点の本文 */
  precautionText: string;
};

/**
 * テーマカラーと印刷の色づかいから、カードの描画に使う色を求める
 *
 * @param themeColor - テーマカラー（#RRGGBB）
 * @param printColorMode - 印刷の色づかい
 * @returns カードの描画に使う色
 */
export function getPdfCardColors(
  themeColor: string,
  printColorMode: PrintColorMode
): PdfCardColors {
  if (printColorMode === "monochrome") {
    return {
      border: MONOCHROME_COLORS.cardBorder,
      dosageDivider: MONOCHROME_COLORS.dosageDivider,
      dosageLabel: MONOCHROME_COLORS.dosageLabel,
      cardNumberBackground: MONOCHROME_COLORS.cardNumberBackground,
      precautionBackground: MONOCHROME_COLORS.precautionBackground,
      precautionBorder: MONOCHROME_COLORS.precautionBorder,
      precautionTitle: MONOCHROME_COLORS.precautionTitle,
      precautionText: MONOCHROME_COLORS.precautionText,
    };
  }
  return {
    border: themeColor,
    // react-pdf では半透明の線の色味が変わることがあるため、白地と合成した不透明色で描く
    dosageDivider: mixWithWhite(themeColor, DOSAGE_DIVIDER_OPACITY),
    dosageLabel: PDF_DOSAGE_COLORS.label,
    cardNumberBackground: themeColor,
    precautionBackground: PDF_COLORS.precautionBackground,
    precautionBorder: undefined,
    precautionTitle: PDF_COLORS.precautionTitle,
    precautionText: PDF_COLORS.precautionText,
  };
}
