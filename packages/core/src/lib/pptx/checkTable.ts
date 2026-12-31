/**
 * PowerPoint の自主トレ実施チェック表スライドの中身の追加
 *
 * PowerPoint の表機能で行・列の追加や文言変更ができるよう、ネイティブの表（addTable）で作る
 */

import {
  CHECK_TABLE_MONTH_DAYS,
  CHECK_TABLE_WEEKDAYS,
  LABELS,
  PDF_CHECK_TABLE,
  PDF_COLORS,
  PDF_DEFAULT_LINE_HEIGHT,
  PDF_LABELS,
  TEXT_LIMITS,
} from "@rehab-grid/core/lib/constants";
import {
  type CheckTableType,
  type EditorItem,
  type PrintColorMode,
} from "@rehab-grid/core/types";
import { defaultIfEmpty } from "@rehab-grid/core/utils/defaultIfEmpty";
import type PptxGenJS from "pptxgenjs";

import { type PptxSlideGeometry, ptToInches, toInchRect, toPptxHex } from "./layout";
import { PPTX_BASE_TEXT_OPTIONS } from "./text";

/**
 * チェック欄のセルの左右の余白（ポイント単位）
 *
 * 1か月の表は 1 列が約 20pt しかないため、「31」が 2 行に折り返さないよう最小限にする
 */
const CHECK_CELL_PADDING_HORIZONTAL = 1;

/** 1か月の表の列の見出し（1〜31） */
const MONTH_DAY_LABELS: readonly string[] = Array.from(
  { length: CHECK_TABLE_MONTH_DAYS },
  (_, index) => String(index + 1)
);

/**
 * 表のセルの余白（インチ単位。上・右・下・左）
 *
 * @remarks
 * PptxGenJS は先頭（上）の値が 1 以上のときポイント、1 未満のときインチとして読むため、
 * 上下を 0 にしてインチで渡す
 *
 * @param horizontalPt - 左右の余白（ポイント）
 * @returns セルの余白
 */
function cellMargin(horizontalPt: number): [number, number, number, number] {
  const horizontal = ptToInches(horizontalPt);
  return [0, horizontal, 0, horizontal];
}

/**
 * 表のセルを作る
 *
 * 表全体のオプションのうち言語は各セルへ引き継がれないため、セルごとに游ゴシックと ja-JP を付ける
 *
 * @param text - セルの文字列
 * @param options - セルのオプション
 * @returns セル
 */
function createCell(
  text: string,
  options: PptxGenJS.TableCellProps = {}
): PptxGenJS.TableCell {
  return {
    text,
    options: {
      fontFace: PPTX_BASE_TEXT_OPTIONS.fontFace,
      lang: PPTX_BASE_TEXT_OPTIONS.lang,
      ...options,
    },
  };
}

/**
 * 実施チェック表（見出し・案内文＋運動名 × 曜日／日付の表）を追加する
 *
 * 1週間の表はヘッダーの下に、1か月の表は PDF と同じくヘッダーなしでコンテンツ領域の上端から置く。
 *
 * @param slide - スライド
 * @param geometry - スライドの座標
 * @param items - 運動カード（並び順にソート済み）
 * @param type - チェック表の種類
 * @param printColorMode - 印刷の色づかい（白黒では見出し行を塗りつぶさない）
 */
export function addPptxCheckTable(
  slide: PptxGenJS.Slide,
  geometry: PptxSlideGeometry,
  items: EditorItem[],
  type: Exclude<CheckTableType, "none">,
  printColorMode: PrintColorMode
): void {
  const { content } = geometry;
  const isWeekly = type === "weekly";
  const top = isWeekly ? geometry.bodyTop : content.y;
  const titleHeight = PDF_CHECK_TABLE.titleFontSize * PDF_DEFAULT_LINE_HEIGHT;

  // 見出しと案内文（表の直上）
  slide.addText(
    [
      {
        text: isWeekly
          ? PDF_LABELS.weeklyCheckTableTitle
          : PDF_LABELS.monthlyCheckTableTitle,
        options: { bold: true, fontSize: PDF_CHECK_TABLE.titleFontSize },
      },
      {
        text: `  ${PDF_LABELS.checkTableHint}`,
        options: {
          fontSize: PDF_CHECK_TABLE.hintFontSize,
          color: toPptxHex(PDF_COLORS.textSecondary),
        },
      },
    ],
    {
      ...PPTX_BASE_TEXT_OPTIONS,
      ...toInchRect({ x: content.x, y: top, w: content.w, h: titleHeight }),
      color: toPptxHex(PDF_COLORS.textPrimary),
      valign: "bottom",
      wrap: false,
    }
  );

  const columnLabels = isWeekly ? CHECK_TABLE_WEEKDAYS : MONTH_DAY_LABELS;
  const nameColumnWidth = isWeekly
    ? content.w * PDF_CHECK_TABLE.weeklyNameColumnRatio
    : PDF_CHECK_TABLE.monthlyNameColumnWidth;
  const cellWidth = (content.w - nameColumnWidth) / columnLabels.length;
  const columnLabelFontSize = isWeekly
    ? PDF_CHECK_TABLE.columnLabelFontSize
    : PDF_CHECK_TABLE.monthlyColumnLabelFontSize;
  const headerFill =
    printColorMode === "monochrome"
      ? {}
      : { fill: { color: toPptxHex(PDF_COLORS.checkTableHeaderBackground) } };
  const headerCellOptions: PptxGenJS.TableCellProps = {
    ...headerFill,
    fontSize: columnLabelFontSize,
    align: "center",
  };
  // 運動名は切り詰めない（上限文字数なら 2 行になっても行の高さに収まる）
  const nameCellOptions: PptxGenJS.TableCellProps = {
    fontSize: PDF_CHECK_TABLE.nameFontSize,
    align: "left",
    margin: cellMargin(PDF_CHECK_TABLE.cellPaddingHorizontal),
  };
  // PowerPoint 上でチェック欄に「○」を入力したときも綺麗に収まるよう中央揃え・9pt を指定する
  const checkCellOptions: PptxGenJS.TableCellProps = {
    fontSize: PDF_CHECK_TABLE.nameFontSize,
    align: "center",
  };

  const rows: PptxGenJS.TableRow[] = [
    [
      createCell(PDF_LABELS.checkTableExerciseHeader, {
        ...headerCellOptions,
        margin: cellMargin(PDF_CHECK_TABLE.cellPaddingHorizontal),
      }),
      ...columnLabels.map((label) => createCell(label, headerCellOptions)),
    ],
    ...items.map((item) => [
      createCell(
        defaultIfEmpty(
          item.title.trim().slice(0, TEXT_LIMITS.title),
          LABELS.untitledExercise
        ),
        nameCellOptions
      ),
      ...columnLabels.map(() => createCell("", checkCellOptions)),
    ]),
  ];

  slide.addTable(rows, {
    ...toInchRect({
      x: content.x,
      y: top + titleHeight + PDF_CHECK_TABLE.titleMarginBottom,
      w: content.w,
      h:
        PDF_CHECK_TABLE.headerRowHeight +
        PDF_CHECK_TABLE.rowHeight * items.length,
    }),
    colW: [
      ptToInches(nameColumnWidth),
      ...columnLabels.map(() => ptToInches(cellWidth)),
    ],
    rowH: [
      ptToInches(PDF_CHECK_TABLE.headerRowHeight),
      ...items.map(() => ptToInches(PDF_CHECK_TABLE.rowHeight)),
    ],
    border: {
      type: "solid",
      pt: PDF_CHECK_TABLE.borderWidth,
      color: toPptxHex(PDF_COLORS.checkTableBorder),
    },
    fill: { color: toPptxHex(PDF_COLORS.cardBackground) },
    color: toPptxHex(PDF_COLORS.textPrimary),
    fontFace: PPTX_BASE_TEXT_OPTIONS.fontFace,
    valign: "middle",
    margin: cellMargin(CHECK_CELL_PADDING_HORIZONTAL),
  });
}
