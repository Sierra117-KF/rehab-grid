"use client";

/**
 * Object URL管理フック
 *
 * Blobから生成したObject URLのライフサイクルを管理し、
 * メモリリークを防止するカスタムフック
 *
 * @remarks
 * このフックはuseEffectを使用していますが、正当な例外ケースに該当します（システム制御：リソースの解放）
 * URL.createObjectURLで生成したURLは明示的にrevokeObjectURLで
 * 解放しないとメモリリークを引き起こすため、useEffectによる
 * クリーンアップが必要です。
 */

import { type BlobRecord } from "@rehab-grid/core/types";
import { useEffect, useMemo } from "react";

/**
 * BlobレコードからObject URLのマップを生成・管理するフック
 *
 * @param records - idとblobを持つレコードの配列（undefinedも許容）
 * @returns 画像IDからObject URLへのMapオブジェクト
 *
 * @example
 * ```tsx
 * function ImageGallery() {
 *   const images = useLiveQuery(() => db.images.toArray());
 *   const imageUrls = useObjectUrls(images);
 *
 *   return (
 *     <div>
 *       {images?.map((img) => (
 *         <img key={img.id} src={imageUrls.get(img.id)} alt="" />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useObjectUrls(
  records: BlobRecord[] | undefined
): Map<string, string> {
  // レコードからURLマップを生成（毎回新しいURLを作成）
  const urlMap = useMemo(() => {
    const newMap = new Map<string, string>();

    if (!records) {
      return newMap;
    }

    for (const record of records) {
      newMap.set(record.id, URL.createObjectURL(record.blob));
    }

    return newMap;
  }, [records]);

  // URLの解放のみを行う（生成ではなくクリーンアップのみ）
  // useEffect例外: リソース解放はシステム制御として許可されている
  useEffect(() => {
    // クリーンアップ: urlMap の差し替え時およびアンマウント時に全URLを解放
    return () => {
      for (const url of urlMap.values()) {
        URL.revokeObjectURL(url);
      }
    };
  }, [urlMap]);

  return urlMap;
}
