/**
 * PDF出力関連の型定義
 */

import { type EditorItem } from "./editor";
import { type ProjectMeta, type ResolvedProjectSettings } from "./project";

/**
 * PDF生成に必要なデータ
 */
export type PdfGenerationData = {
  /** プロジェクトのメタ情報 */
  meta: ProjectMeta;
  /** プロジェクト設定（レイアウトタイプ・テーマカラー等） */
  settings: ResolvedProjectSettings;
  /** アイテム一覧 */
  items: EditorItem[];
  /** 画像データ（ID -> Base64 data URL のマップ） */
  images: Record<string, string>;
};

/**
 * Web Worker へのメッセージ
 */
export type PdfWorkerRequest = {
  type: "generate";
  data: PdfGenerationData;
};

/**
 * PDF生成の結果
 */
export type PdfGenerationResult = {
  /** 生成した PDF */
  blob: Blob;
  /** フォントに字形がなく、正しく印刷できない文字（重複なし） */
  unprintableChars: string[];
};

/**
 * Web Worker からの応答
 */
export type PdfWorkerResponse =
  | ({ type: "success" } & PdfGenerationResult)
  | {
      type: "error";
      message: string;
    }
  | {
      type: "progress";
      progress: number;
    };

/**
 * PDF生成の状態
 */
export type PdfGenerationState = {
  /** 生成中かどうか */
  isGenerating: boolean;
  /** 進捗（0-100） */
  progress: number;
  /** エラーメッセージ */
  error: string | null;
};
