/**
 * PowerPoint（.pptx）生成関連のユーティリティ関数
 */

import {
  type EditorItem,
  type PptxGenerationData,
  type PptxImageAsset,
  type ProjectMeta,
  type ResolvedProjectSettings,
} from "@rehab-grid/core/types";
import { defaultIfEmpty } from "@rehab-grid/core/utils/defaultIfEmpty";

import { getDateString } from "./date";
import { collectExportImageBlobs } from "./exportImages";
import { convertBlobToImageAsset } from "./image";

/**
 * PPTX 生成用のデータを準備
 *
 * @remarks
 * - 取り込み画像は IndexedDB から、サンプル画像は静的ファイルから取得する
 * - 画像は JPEG/PNG の data URL に変換し、縦横比を保って配置するための寸法も添える
 * - 変換に失敗した画像はスキップする（そのカードは画像なしの枠になる）
 *
 * @param items - エディタアイテムの配列
 * @param meta - プロジェクトのメタ情報
 * @param settings - プロジェクト設定
 * @returns PPTX 生成データ。items が空の場合は null
 */
export async function preparePptxGenerationData(
  items: EditorItem[],
  meta: ProjectMeta,
  settings: ResolvedProjectSettings
): Promise<PptxGenerationData | null> {
  if (items.length === 0) {
    return null;
  }

  const images: Record<string, PptxImageAsset> = {};
  for (const [id, blob] of await collectExportImageBlobs(items)) {
    const asset = await convertBlobToImageAsset(blob);
    if (asset !== null) {
      images[id] = asset;
    }
  }

  return { meta, settings, items, images };
}

/**
 * PPTX ファイル名を生成
 *
 * @param title - プロジェクトタイトル
 * @returns "タイトル_YYYY-MM-DD.pptx" 形式のファイル名（日付はローカル時刻）
 */
export function generatePptxFilename(title: string): string {
  const sanitizedTitle = defaultIfEmpty(title.trim(), "training-sheet");
  return `${sanitizedTitle}_${getDateString()}.pptx`;
}
