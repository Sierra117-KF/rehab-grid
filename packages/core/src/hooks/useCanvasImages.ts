"use client";

/**
 * キャンバス表示用の画像URLを生成するフック
 *
 * IndexedDBから使用中の画像を取得し、サンプル画像と統合して
 * キャンバス表示用のURL Mapを生成する
 */

import {
  getSampleImagePath,
  getSampleThumbnailPath,
  isSampleImage,
} from "@rehab-grid/core/lib/constants";
import { db } from "@rehab-grid/core/lib/db";
import { type EditorItem } from "@rehab-grid/core/types";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";

import { useObjectUrls } from "./useObjectUrls";

/**
 * useCanvasImages のオプション
 */
export type UseCanvasImagesOptions = {
  /** サンプル画像に一覧用の軽量サムネイルを使うか（小さく並べる表示向け。省略時は元画像） */
  sampleThumbnails?: boolean;
};

/**
 * キャンバス表示用の画像URLを生成するフック
 *
 * @param items - エディタアイテムの配列
 * @param options - オプション（サンプル画像のサムネイル利用など）
 * @returns 画像IDからURLへのMapオブジェクト（IndexedDB画像 + サンプル画像）
 *
 * @remarks
 * このフックは以下の処理を行います：
 * 1. アイテムから使用中の画像IDを抽出（サンプル画像は除外）
 * 2. IndexedDBからBlobとして画像を取得（useLiveQueryでリアクティブに）
 * 3. BlobをObject URLに変換（useObjectUrlsでメモリリーク防止）
 * 4. サンプル画像のパスを追加してマージ
 *
 * @example
 * ```tsx
 * function Canvas() {
 *   const items = useEditorStore((state) => state.items);
 *   const cardImageUrls = useCanvasImages(items);
 *
 *   return (
 *     <div>
 *       {items.map((item) => (
 *         <img key={item.id} src={cardImageUrls.get(item.imageSource)} alt="" />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useCanvasImages(
  items: EditorItem[],
  { sampleThumbnails = false }: UseCanvasImagesOptions = {}
): Map<string, string> {
  // カードで使用されているDB画像IDをプリミティブキー化（サンプル画像・空文字を除外し、重複排除・ソート）
  // テキスト入力等で items 配列参照が変わっても、使用中DB画像IDの集合が不変なら useLiveQuery を再実行しない
  const dbIdsKey = [
    ...new Set(
      items
        .map((item) => item.imageSource)
        .filter((id) => id !== "" && !isSampleImage(id))
    ),
  ]
    .sort()
    .join("\n");

  // カードで使用されている画像を取得（IndexedDBから、リアクティブ）
  const usedImages = useLiveQuery(async () => {
    if (dbIdsKey === "") {
      return [];
    }
    const ids = dbIdsKey.split("\n");
    return db.images.where("id").anyOf(ids).toArray();
  }, [dbIdsKey]);

  // 画像IDからURLへのマッピングを生成（メモリリーク防止フック使用）
  const dbImageUrls = useObjectUrls(usedImages);

  // キャンバス表示用の画像URL（サンプル画像対応）
  const cardImageUrls = useMemo(() => {
    const combined = new Map(dbImageUrls);

    // 使用中のサンプル画像のURLを追加
    for (const item of items) {
      if (isSampleImage(item.imageSource)) {
        const path = getSampleImagePath(item.imageSource);
        if (path !== undefined) {
          combined.set(
            item.imageSource,
            sampleThumbnails ? getSampleThumbnailPath(path) : path
          );
        }
      }
    }

    return combined;
  }, [dbImageUrls, items, sampleThumbnails]);

  return cardImageUrls;
}
