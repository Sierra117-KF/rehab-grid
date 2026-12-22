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
import { useEffect, useMemo, useRef, useState } from "react";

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
  // 画面に反映済みの URL。次の計算で同じ ID の URL を使い回す
  const committedUrlsRef = useRef<Map<string, string>>(new Map());
  // StrictMode の仮想アンマウントで解放済みの Map（再マウント時に再生成するため保持）
  const releasedMapRef = useRef<Map<string, string> | null>(null);
  const [revokedMap, setRevokedMap] = useState<Map<string, string> | null>(
    null
  );

  const urlMap = useMemo(() => {
    const prev =
      committedUrlsRef.current === revokedMap
        ? new Map<string, string>()
        : committedUrlsRef.current;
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
  }, [records, revokedMap]);

  // useEffect例外: リソース解放（使われなくなった URL だけを解放する）
  useEffect(() => {
    // StrictMode の仮想アンマウントで既に解放された Map が再マウントされた場合は作り直す
    if (releasedMapRef.current === urlMap) {
      setRevokedMap(urlMap);
      return;
    }
    for (const [id, url] of committedUrlsRef.current) {
      if (urlMap.get(id) !== url) {
        URL.revokeObjectURL(url);
      }
    }
    committedUrlsRef.current = urlMap;
  }, [urlMap]);

  // useEffect例外: リソース解放（アンマウント時に残りをすべて解放する）
  useEffect(() => {
    return () => {
      const { current } = committedUrlsRef;
      if (current.size > 0) {
        for (const url of current.values()) {
          URL.revokeObjectURL(url);
        }
        releasedMapRef.current = current;
      }
      committedUrlsRef.current = new Map();
    };
  }, []);

  return urlMap;
}
