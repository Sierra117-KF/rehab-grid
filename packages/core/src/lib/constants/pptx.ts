/**
 * PowerPoint（.pptx）出力関連の定数
 *
 * 寸法はスライド形式の PDF（lib/pdf/metrics.ts）と共有し、ここには PPTX 固有の値だけを置く
 */

import { type PptxSlideSizeSpec } from "@rehab-grid/core/types/pptx";

import { PDF_PAGE_SIZE_LANDSCAPE } from "./pdf";

/**
 * PPTX に使うフォント（游ゴシック）
 *
 * 病院の Windows PC で標準利用でき、PowerPoint 上の追記もこのフォントに揃えやすい
 */
export const PPTX_FONT_FAMILY = "Yu Gothic";

/**
 * PPTX のテキストに付ける言語
 *
 * 未指定だと en-US になり、日本語の禁則処理（句読点の行頭禁止など）が効かない
 */
export const PPTX_LANG = "ja-JP";

/** 1 インチあたりのポイント数（PptxGenJS の座標はインチで渡す） */
export const PPTX_POINTS_PER_INCH = 72;

/**
 * 既定のスライドサイズ：A4 横（297mm × 210mm）
 *
 * PowerPoint の「A4」プリセット（27.5 × 19.05cm）ではなく、PDF と同じ実寸にする
 */
export const PPTX_SLIDE_SIZE_A4_LANDSCAPE = {
  name: "A4_LANDSCAPE",
  widthPt: PDF_PAGE_SIZE_LANDSCAPE.width,
  heightPt: PDF_PAGE_SIZE_LANDSCAPE.height,
} as const satisfies PptxSlideSizeSpec;

/**
 * 右の列（説明・注意点）を収めるときに試す文字サイズの倍率（大きい順）
 *
 * PDF と違い文章は切り詰めず、収まる最初の倍率を使う。下限の 0.72 は高齢の患者さん向けの可読性を保つ値
 */
export const PPTX_RIGHT_COLUMN_SCALES = [1, 0.9, 0.8, 0.72] as const;

/**
 * 折り返しを見積もるときに使う幅の割合
 *
 * 文字幅の見積もりは NotoSansJP の実測値のため、游ゴシックとの字幅・折り返し位置の差を吸収する余裕
 */
export const PPTX_YU_GOTHIC_WIDTH_SAFETY_RATIO = 0.92;

/** PPTX ファイルの MIME タイプ */
export const PPTX_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.presentationml.presentation";

/**
 * PPTX のスライド背景色
 *
 * 画面に映して使うこともあるため、背景を塗らない PDF とは分けて保持する
 */
export const PPTX_SLIDE_BACKGROUND_COLORS = {
  /** カラーモードのスライド背景色 */
  color: "#f8fafc",
  /** 白黒・インク節約モードのスライド背景色 */
  monochrome: "#ffffff",
} as const;
