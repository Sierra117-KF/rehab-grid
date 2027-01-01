/**
 * PowerPoint スライドのヘッダー（タイトル・日付欄・氏名欄・下線）の追加
 */

import {
  PDF_COLORS,
  PDF_HALF_WIDTH_CHAR_RATIO,
  PDF_LABELS,
  PDF_SPACING,
  PDF_TEXT_STYLE,
  PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO,
} from "@rehab-grid/core/lib/constants";
import { type SheetHeaderSettings } from "@rehab-grid/core/types";
import { formatJapaneseDate } from "@rehab-grid/core/utils/date";
import type PptxGenJS from "pptxgenjs";

import { measurePdfTextWidth } from "../pdf/metrics";
import {
  type PptxSlideGeometry,
  ptToInches,
  toInchRect,
  toPptxHex,
} from "./layout";
import { PPTX_BASE_TEXT_OPTIONS } from "./text";

/** タイトルと記入欄、記入欄どうしの間隔（ポイント単位） */
const HEADER_FIELD_GAP = 12;

/**
 * ヘッダー右側に並べる欄（ラベル＋空枠 または 印字した日付）
 */
type HeaderField = {
  /** ラベル（「日付:」「氏名:」） */
  label: string;
  /** 空枠の幅（印字の場合は null） */
  boxWidth: number | null;
  /** 印字する文字列（空枠の場合は null） */
  printedText: string | null;
};

/**
 * 文字列の幅を游ゴシック向けに広めに見積もる
 *
 * @param text - 文字列
 * @param fontSize - フォントサイズ（ポイント）
 * @returns 幅（ポイント）
 */
function estimateTextWidth(text: string, fontSize: number): number {
  return (
    measurePdfTextWidth(text, fontSize, PDF_HALF_WIDTH_CHAR_RATIO.regular) /
    PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO
  );
}

/**
 * 欄 1 つ分の幅を求める
 *
 * @param field - 欄
 * @returns 幅（ポイント）
 */
function getFieldWidth(field: HeaderField): number {
  const labelWidth = estimateTextWidth(
    field.label,
    PDF_SPACING.patientLabelFontSize
  );
  const valueWidth =
    field.boxWidth ??
    estimateTextWidth(field.printedText ?? "", PDF_SPACING.dateFontSize);
  return labelWidth + PDF_SPACING.patientLabelMarginRight + valueWidth;
}

/**
 * ヘッダーを追加する
 *
 * タイトルは左寄せ、日付欄・氏名欄は右寄せにする（PowerPoint でタイトルを書き換えても重ならないようにする）。
 * スライドマスターには入れず通常のオブジェクトとして置き、PowerPoint 上で選択・削除できるようにする。
 *
 * @param slide - スライド
 * @param geometry - スライドの座標
 * @param title - プロジェクト名（前後の空白は除去して表示）
 * @param header - ヘッダーの項目（氏名欄・日付欄）
 * @param outputDate - 出力日（日付欄を「出力日を印字」にしたときに使う）
 */
export function addPptxHeader(
  slide: PptxGenJS.Slide,
  geometry: PptxSlideGeometry,
  title: string,
  header: SheetHeaderSettings,
  outputDate: Date
): void {
  const row = geometry.headerRow;
  const fields: HeaderField[] = [];
  if (header.dateMode !== "none") {
    fields.push({
      label: PDF_LABELS.dateLabel,
      boxWidth: header.dateMode === "blank" ? PDF_SPACING.dateBoxWidth : null,
      printedText:
        header.dateMode === "printed" ? formatJapaneseDate(outputDate) : null,
    });
  }
  if (header.showPatientNameBox) {
    fields.push({
      label: PDF_LABELS.patientLabel,
      boxWidth: PDF_SPACING.patientNameBoxWidth,
      printedText: null,
    });
  }

  const fieldsWidth =
    fields.reduce((sum, field) => sum + getFieldWidth(field), 0) +
    Math.max(0, fields.length - 1) * HEADER_FIELD_GAP;
  const fieldsLeft = row.x + row.w - fieldsWidth;

  const displayTitle = title.trim();
  if (displayTitle !== "") {
    const titleRight =
      fields.length > 0 ? fieldsLeft - HEADER_FIELD_GAP : row.x + row.w;
    slide.addText(displayTitle, {
      ...PPTX_BASE_TEXT_OPTIONS,
      ...toInchRect({ ...row, w: Math.max(0, titleRight - row.x) }),
      fontSize: PDF_TEXT_STYLE.headerSize,
      bold: true,
      color: toPptxHex(PDF_COLORS.textPrimary),
      valign: "middle",
    });
  }

  let x = fieldsLeft;
  for (const field of fields) {
    const labelWidth = estimateTextWidth(
      field.label,
      PDF_SPACING.patientLabelFontSize
    );
    slide.addText(field.label, {
      ...PPTX_BASE_TEXT_OPTIONS,
      ...toInchRect({ x, y: row.y, w: labelWidth, h: row.h }),
      fontSize: PDF_SPACING.patientLabelFontSize,
      color: toPptxHex(PDF_COLORS.textSecondary),
      valign: "middle",
      wrap: false,
    });
    x += labelWidth + PDF_SPACING.patientLabelMarginRight;

    if (field.boxWidth !== null) {
      // 手書きの記入欄（空枠）
      slide.addShape("roundRect", {
        ...toInchRect({
          x,
          y: row.y + (row.h - PDF_SPACING.patientNameBoxHeight) / 2,
          w: field.boxWidth,
          h: PDF_SPACING.patientNameBoxHeight,
        }),
        rectRadius: ptToInches(PDF_SPACING.patientNameBoxBorderRadius),
        fill: { color: toPptxHex(PDF_COLORS.cardBackground) },
        line: { color: toPptxHex(PDF_COLORS.patientNameBoxBorder), width: 1 },
      });
      x += field.boxWidth;
    } else {
      const text = field.printedText ?? "";
      const textWidth = estimateTextWidth(text, PDF_SPACING.dateFontSize);
      slide.addText(text, {
        ...PPTX_BASE_TEXT_OPTIONS,
        ...toInchRect({ x, y: row.y, w: textWidth, h: row.h }),
        fontSize: PDF_SPACING.dateFontSize,
        color: toPptxHex(PDF_COLORS.textPrimary),
        valign: "middle",
        wrap: false,
      });
      x += textWidth;
    }
    x += HEADER_FIELD_GAP;
  }

  // ヘッダーの下線
  slide.addShape("line", {
    ...toInchRect({
      x: geometry.content.x,
      y: geometry.headerLineY,
      w: geometry.content.w,
      h: 0,
    }),
    line: { color: toPptxHex(PDF_COLORS.border), width: 1 },
  });
}
