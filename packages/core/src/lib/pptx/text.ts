/**
 * PowerPoint のテキストに共通で付けるオプション
 */

import {
  PPTX_FONT_FAMILY,
  PPTX_LANG,
} from "@rehab-grid/core/lib/constants";
import type PptxGenJS from "pptxgenjs";

/**
 * すべてのテキストボックス・表のセルに付けるオプション
 *
 * - 游ゴシックと ja-JP を指定し、日本語の禁則処理を効かせる
 * - PowerPoint 既定の内側余白（左右 0.1" / 上下 0.05"）によるずれを防ぐため余白を 0 にする
 *   （PptxGenJS はテキストの margin 配列を L/R/B/T の順で読むため、常に単一の数値で渡す）
 */
export const PPTX_BASE_TEXT_OPTIONS = {
  fontFace: PPTX_FONT_FAMILY,
  lang: PPTX_LANG,
  margin: 0,
} as const satisfies PptxGenJS.TextPropsOptions;
