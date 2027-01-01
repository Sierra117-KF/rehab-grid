/**
 * PDF生成関連のユーティリティ関数
 */

import {
  getPdfContentSize,
  LAYOUT_COLUMNS,
  PDF_GRID_GAP,
} from "@rehab-grid/core/lib/constants";
import {
  type EditorItem,
  type LayoutType,
  type PageOrientation,
  type PdfGenerationData,
  type ProjectMeta,
  type ResolvedProjectSettings,
} from "@rehab-grid/core/types";
import { defaultIfEmpty } from "@rehab-grid/core/utils/defaultIfEmpty";

import { getDateString } from "./date";
import { collectExportImageBlobs } from "./exportImages";
import { convertBlobToPdfSupportedDataUrl } from "./image";

/**
 * レイアウトタイプと用紙の向きの設定に応じたPDFカード幅を計算
 *
 * @remarks
 * 横向きページではコンテンツ幅が広くなりカード幅も大きくなる
 *
 * @param layoutType - グリッドレイアウトタイプ
 * @param orientation - 用紙の向きの設定（省略時は "auto"：3列以上なら横向き）
 * @returns カード幅（ポイント単位）
 */
export function calculatePdfCardWidth(
  layoutType: LayoutType,
  orientation: PageOrientation = "auto"
): number {
  const columns = LAYOUT_COLUMNS[layoutType];
  const totalGapWidth = PDF_GRID_GAP * (columns - 1);
  const contentSize = getPdfContentSize(layoutType, orientation);
  return (contentSize.width - totalGapWidth) / columns;
}

/**
 * テキストを指定行数に制限する（PDF用line-clamp相当）
 *
 * @remarks
 * - 改行を考慮しつつ、概算文字数で行数を制限
 * - 制限を超える場合は末尾に「…」を追加
 *
 * @param text - 元テキスト
 * @param maxLines - 最大行数
 * @param charsPerLine - 1行あたりの概算文字数
 * @returns 制限後のテキスト（省略時は末尾に「…」）
 */
export function truncateToLines(
  text: string,
  maxLines: number,
  charsPerLine: number
): string {
  if (text === "" || maxLines <= 0 || charsPerLine <= 0) {
    return text;
  }

  // 改行を考慮しつつ、概算文字数で行数制限
  const lines = text.split("\n");
  let currentLine = 0;
  let result = "";

  for (const line of lines) {
    // 空行は1行としてカウント
    const lineCount = Math.max(1, Math.ceil(line.length / charsPerLine));

    if (currentLine + lineCount > maxLines) {
      // 残りの行数分の文字数を計算
      const remainingLines = maxLines - currentLine;
      const remainingChars = remainingLines * charsPerLine;
      result += line.slice(0, remainingChars);
      return result.trimEnd() + "…";
    }

    result += line + "\n";
    currentLine += lineCount;
  }

  return result.trimEnd();
}

/**
 * PDF生成用のデータを準備
 *
 * @remarks
 * - IndexedDBから取り込み画像を取得
 * - サンプル画像は静的ファイルからfetchで取得
 * - BlobをBase64 data URLに変換（PDF互換形式）
 * - WebP/GIF等はJPEGに再エンコード
 *
 * @param items - エディタアイテムの配列
 * @param meta - プロジェクトのメタ情報
 * @param settings - プロジェクト設定（レイアウトタイプ・テーマカラー等）
 * @returns PDF生成データ。itemsが空の場合はnull
 *
 * @example
 * ```typescript
 * const pdfData = await preparePdfGenerationData(items, meta, settings);
 * if (pdfData) {
 *   const blob = await generatePdf(pdfData);
 * }
 * ```
 */
export async function preparePdfGenerationData(
  items: EditorItem[],
  meta: ProjectMeta,
  settings: ResolvedProjectSettings
): Promise<PdfGenerationData | null> {
  if (items.length === 0) {
    return null;
  }

  const imagesMap: Record<string, string> = {};
  for (const [id, blob] of await collectExportImageBlobs(items)) {
    // BlobをPDF対応形式のdata URLに変換（WebP/GIF等はJPEGに再エンコード）
    const dataUrl = await convertBlobToPdfSupportedDataUrl(blob);
    if (dataUrl !== null && dataUrl !== "") {
      imagesMap[id] = dataUrl;
    }
  }

  return {
    meta,
    settings,
    items,
    images: imagesMap,
  };
}

/**
 * ページ番号の文字列を作る（PDF・PowerPoint 共通）
 *
 * @param pageNumber - 現在のページ番号（1 始まり）
 * @param totalPages - 総ページ数
 * @returns 「1 / 2」形式の文字列（1 ページだけのときは空文字）
 */
export function formatPageNumber(
  pageNumber: number,
  totalPages: number
): string {
  if (totalPages <= 1) return "";
  return `${String(pageNumber)} / ${String(totalPages)}`;
}

/**
 * PDFファイル名を生成
 *
 * @param title - プロジェクトタイトル
 * @returns "タイトル_YYYY-MM-DD.pdf" 形式のファイル名（日付はローカル時刻）
 */
export function generatePdfFilename(title: string): string {
  const sanitizedTitle = defaultIfEmpty(title.trim(), "training-sheet");
  return `${sanitizedTitle}_${getDateString()}.pdf`;
}
