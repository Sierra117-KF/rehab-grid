/**
 * 出力（PDF・PowerPoint）に使う画像の収集
 *
 * utils/pdf・utils/pptx の両方から使うため独立したモジュールにしている
 * （どちらかをテストでモックしても、もう一方の画像収集が巻き添えで置き換わらないようにする）
 */

import { db } from "@rehab-grid/core/lib/db";
import { type EditorItem } from "@rehab-grid/core/types";

import { fetchSampleImageBlobs, partitionImageIds } from "./image";

/**
 * カードで使っている画像の Blob を集める
 *
 * @remarks
 * - 取り込み画像は IndexedDB から、サンプル画像は静的ファイルから取得する
 * - 取得できなかった画像は含めない（例外は投げない）
 * - 取り込み画像 → サンプル画像の順に並ぶ
 *
 * @param items - エディタアイテムの配列
 * @returns 画像ID → Blob のマップ
 */
export async function collectExportImageBlobs(
  items: EditorItem[]
): Promise<Map<string, Blob>> {
  const imageIds = items
    .map((item) => item.imageSource)
    .filter((id) => id !== "");
  const { sampleIds, dbImageIds } = partitionImageIds(imageIds);

  const blobs = new Map<string, Blob>();
  if (dbImageIds.length > 0) {
    const records = await db.images.where("id").anyOf(dbImageIds).toArray();
    for (const record of records) {
      blobs.set(record.id, record.blob);
    }
  }
  for (const [id, blob] of await fetchSampleImageBlobs(sampleIds)) {
    blobs.set(id, blob);
  }
  return blobs;
}
