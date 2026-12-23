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
import { useEffect, useMemo, useState } from "react";

/** 生成済み Object URL のキャッシュ（effect 内でだけ書き換える） */
type UrlCache = {
  /** 画面に反映済みの URL。次の計算で同じ ID の URL を使い回す */
  committedUrls: Map<string, string>;
  /** アンマウント時に解放した URL。再マウントされたときの検出に使う */
  releasedUrls: Map<string, string> | null;
};

/** 空のキャッシュを作る */
function createUrlCache(): UrlCache {
  return { committedUrls: new Map(), releasedUrls: null };
}

/**
 * BlobレコードからObject URLのマップを生成・管理するフック
 *
 * @param records - idとblobを持つレコードの配列（undefinedも許容）
 * @returns 画像IDからObject URLへのMapオブジェクト
 *
 * @remarks
 * 同じIDのBlobは変わらない前提で、recordsの参照が変わってもURLを使い回す
 * （Dexieは読むたびに新しいBlobを返すため、Blobの参照では比較できない）。
 * IDの集合が変わらなければ、返すMapの参照も変わらない。
 *
 * URLはレンダー中に生成するため、破棄されたレンダー（開発時のStrictModeの二重
 * レンダーなど）で作られたURLは解放されず、ページを閉じるまで残る。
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
  // 差し替えると urlMap が空のキャッシュから計算し直される
  const [cache, setCache] = useState(createUrlCache);

  const urlMap = useMemo(() => {
    const prev = cache.committedUrls;
    const newMap = new Map<string, string>();
    let hasNewUrl = false;

    for (const record of records ?? []) {
      const existing = newMap.get(record.id) ?? prev.get(record.id);
      if (existing !== undefined) {
        newMap.set(record.id, existing);
      } else {
        newMap.set(record.id, URL.createObjectURL(record.blob));
        hasNewUrl = true;
      }
    }

    // ID 集合が変わっていなければ前の Map 参照を使い回し、下流の useMemo 再計算も防ぐ
    if (!hasNewUrl && newMap.size === prev.size) {
      return prev;
    }
    return newMap;
  }, [records, cache]);

  // useEffect例外: リソース解放（使われなくなった URL だけを解放する）
  useEffect(() => {
    // StrictMode の仮想アンマウントで解放済みの URL を表示している場合は、すべて作り直す
    if (cache.releasedUrls === urlMap) {
      setCache(createUrlCache());
      return;
    }
    for (const [id, url] of cache.committedUrls) {
      if (urlMap.get(id) !== url) {
        URL.revokeObjectURL(url);
      }
    }
    cache.committedUrls = urlMap;
  }, [cache, urlMap]);

  // useEffect例外: リソース解放（アンマウント時に残りをすべて解放する）
  useEffect(() => {
    return () => {
      for (const url of cache.committedUrls.values()) {
        URL.revokeObjectURL(url);
      }
      cache.releasedUrls = cache.committedUrls;
      cache.committedUrls = new Map();
    };
  }, [cache]);

  return urlMap;
}
