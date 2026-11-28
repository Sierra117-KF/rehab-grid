/**
 * PowerPoint（.pptx）出力関連の型定義
 */

import { type EditorItem } from "./editor";
import { type ProjectMeta, type ResolvedProjectSettings } from "./project";

/**
 * PPTX スライドのサイズ仕様（ポイント単位）
 */
export type PptxSlideSizeSpec = {
  /** PptxGenJS の defineLayout に渡す識別名 */
  name: string;
  /** スライド幅（ポイント単位。1 inch = 72 pt） */
  widthPt: number;
  /** スライド高さ（ポイント単位。1 inch = 72 pt） */
  heightPt: number;
};

/**
 * スライド上の矩形（ポイント単位）
 */
export type PptxRect = {
  /** 左端 */
  x: number;
  /** 上端 */
  y: number;
  /** 幅 */
  w: number;
  /** 高さ */
  h: number;
};

/**
 * PPTX に埋め込む画像
 *
 * PptxGenJS は元画像の寸法を測らないため、縦横比を保って配置できるよう寸法も持つ
 */
export type PptxImageAsset = {
  /** JPEG / PNG の Base64 data URL */
  dataUrl: string;
  /** 元画像の幅（ピクセル） */
  width: number;
  /** 元画像の高さ（ピクセル） */
  height: number;
};

/**
 * PPTX 生成に必要なデータ
 */
export type PptxGenerationData = {
  /** プロジェクトのメタ情報 */
  meta: ProjectMeta;
  /** プロジェクト設定（レイアウトタイプは無視して常にスライド形式で出力する） */
  settings: ResolvedProjectSettings;
  /** アイテム一覧 */
  items: EditorItem[];
  /** 画像データ（ID -> 画像のマップ） */
  images: Record<string, PptxImageAsset>;
};

/**
 * PPTX 生成のオプション
 */
export type PptxGenerationOptions = {
  /** スライドサイズ（省略時は A4 横） */
  slideSize?: PptxSlideSizeSpec;
  /** 出力日（ヘッダーの日付欄を「出力日を印字」にしたときに使う。省略時は現在） */
  outputDate?: Date;
};
