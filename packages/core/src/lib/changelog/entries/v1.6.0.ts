import type { ChangelogEntry } from "@rehab-grid/core/types";

/**
 * v1.6.0 PowerPoint（.pptx）スライド出力機能の追加
 */
export const entryV160: ChangelogEntry = {
  version: "v1.6.0",
  date: "2026-11-29",
  title: "PowerPoint（.pptx）スライド出力機能の追加",
  categories: {
    features: [
      "編集できる PowerPoint（.pptx）ファイルのダウンロード機能を追加しました。列数の設定に関わらず、A4 横の 1 スライドに運動を 1 つずつ載せた形式で出力でき、PowerPoint 上で文字や画像を直接編集したり、院内ロゴ・矢印の追記や割り付け印刷などの仕上げを行えます（完全ローカル生成・外部送信なし、フォントは游ゴシックを指定）",
    ],
    improvements: [
      "編集画面右上の「PDF」ボタンを「ダウンロード」に変更し、「PDFプレビュー」「PDFダウンロード」「PowerPointダウンロード」を 1 つのメニューにまとめました。あわせて、デザイン設定とキャンバス上部のヘッダー・チェック表の表記を PDF・PowerPoint 両対応の内容に更新しました",
      "Web 版のオフライン対応（Service Worker）を強化し、デプロイ直後のオフライン環境でも PowerPoint 出力や ZIP 書き出しをそのまま利用できるようにしました",
    ],
    fixes: [
      "PDF・PowerPoint の出力処理で、画像データの準備中も含めてボタンを無効化し、二重実行や出力処理の競合が起きないようにしました",
    ],
  },
};
