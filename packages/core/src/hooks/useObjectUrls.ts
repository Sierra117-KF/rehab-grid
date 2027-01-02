"use client";

/**
 * Object URL管理フック
 *
 * Blobから生成したObject URLのライフサイクルを管理し、
 * メモリリークを防止するカスタムフック
 *
 * @remarks
 * useLayoutEffect の例外的使用（システム制御：リソースの確保と解放）。
 * URL.createObjectURLで作ったURLはrevokeObjectURLで解放するまでメモリに残るため、
 * 作成も解放もeffectの中で行い、アンマウント時に必ず解放する
 */

import { type BlobRecord } from "@rehab-grid/core/types";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";

/** Object URL の作成と解放を受け持つストア */
type ObjectUrlStore = {
  /** records に合わせて、足りない URL を作り、使われなくなった URL を解放する */
  sync: (records: BlobRecord[]) => void;
  /** 変更の購読（useSyncExternalStore 用） */
  subscribe: (listener: () => void) => () => void;
  /** 画像IDからObject URLへの現在のMap（useSyncExternalStore 用） */
  getSnapshot: () => Map<string, string>;
};

/** Object URL のストアを作る */
function createObjectUrlStore(): ObjectUrlStore {
  let urls = new Map<string, string>();
  const listeners = new Set<() => void>();

  return {
    sync: (records) => {
      const nextUrls = new Map<string, string>();
      let hasNewUrl = false;

      for (const { id, blob } of records) {
        const existing = nextUrls.get(id) ?? urls.get(id);
        if (existing !== undefined) {
          nextUrls.set(id, existing);
        } else {
          nextUrls.set(id, URL.createObjectURL(blob));
          hasNewUrl = true;
        }
      }

      // ID 集合が変わっていなければ前の Map 参照を使い回し、下流の useMemo 再計算も防ぐ
      if (!hasNewUrl && nextUrls.size === urls.size) return;

      for (const [id, url] of urls) {
        if (!nextUrls.has(id)) URL.revokeObjectURL(url);
      }
      urls = nextUrls;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => urls,
  };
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
 * URLはrecordsを反映したあとに作るため、増えたIDのURLは直後の再レンダーで加わる。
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
  const [store] = useState(createObjectUrlStore);

  // useLayoutEffect例外: リソースの確保と解放（画像のない状態が一瞬描かれないよう、描画の前に URL を作る）
  useLayoutEffect(() => {
    store.sync(records ?? []);
  }, [store, records]);

  // useLayoutEffect例外: リソース解放（アンマウント時に残りをすべて解放する）。
  // StrictMode の仮想アンマウントのあとは、上の effect が再び動いて URL を作り直す
  useLayoutEffect(() => {
    return () => {
      store.sync([]);
    };
  }, [store]);

  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  );
}
