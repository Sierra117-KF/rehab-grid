"use client";

/**
 * 写真からカードを作るフック
 *
 * キャンバスへのドロップ・ファイル選択・カメラ・貼り付けの 4 つの入口で共通の
 * 「取り込み → 1 枚につき 1 枚のカードを作る」処理を提供する
 */

import { useImageUpload } from "@rehab-grid/core/hooks/useImageUpload";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { filterImageFiles } from "@rehab-grid/core/utils/image";
import { useCallback, useRef } from "react";

/**
 * 写真からカードを作った結果
 */
export type CreateCardsResult = {
  /** 作ったカードの枚数 */
  addedCount: number;
  /** 上限のため、画像ライブラリにだけ追加した枚数 */
  skippedCount: number;
  /** 取り込めなかった画像の枚数（圧縮・保存の失敗） */
  failedCount: number;
  /** 画像ではないため無視したファイルの枚数 */
  ignoredCount: number;
  /** 取り込み処理中に別の指導箋へ切り替わったためカード追加を見送ったか（画像はライブラリに保存済み） */
  stale: boolean;
};

/** 何もしなかったときの結果 */
const EMPTY_RESULT: CreateCardsResult = {
  addedCount: 0,
  skippedCount: 0,
  failedCount: 0,
  ignoredCount: 0,
  stale: false,
};

/**
 * useCreateCardsFromFiles の戻り値
 */
type UseCreateCardsFromFilesReturn = {
  /**
   * 写真を画像ライブラリに取り込み、1 枚につき 1 枚のカードを末尾に作る
   *
   * @remarks
   * 上限（MAX_ITEM_COUNT）を超えた分もライブラリには取り込む。
   * 処理中に呼ばれた場合は何もせず、全件 0 の結果を返す
   */
  createCardsFromFiles: (files: FileList | File[]) => Promise<CreateCardsResult>;
  /** 取り込み中か */
  isUploading: boolean;
};

/**
 * 写真からカードを作るフック
 *
 * @remarks
 * トーストは呼び出し側で出す（core は sonner に依存しないため、結果の件数を返す）
 *
 * @returns カードを作る関数と取り込み中の状態
 */
export function useCreateCardsFromFiles(): UseCreateCardsFromFilesReturn {
  const { uploadImages, isUploading } = useImageUpload();
  // state の isUploading は再描画まで反映されないため、同じフレーム内の連打・連続ドロップは ref で防ぐ
  const isProcessingRef = useRef(false);

  const createCardsFromFiles = useCallback(
    async (files: FileList | File[]): Promise<CreateCardsResult> => {
      const fileArray = Array.from(files);
      if (fileArray.length === 0 || isProcessingRef.current) {
        return { ...EMPTY_RESULT };
      }

      isProcessingRef.current = true;
      try {
        const imageFiles = filterImageFiles(fileArray);
        const ignoredCount = fileArray.length - imageFiles.length;
        if (imageFiles.length === 0) {
          return { ...EMPTY_RESULT, ignoredCount };
        }

        // 取り込みは数秒かかるため、その間に指導箋が切り替わっていないか確かめる
        const projectIdAtStart = useEditorStore.getState().projectId;
        const imageIds = await uploadImages(imageFiles);
        const failedCount = imageFiles.length - imageIds.length;
        // 1 枚も保存できなかったときは、ライブラリにも入っていないため stale 扱いにもせず終了する
        if (imageIds.length === 0) {
          return { ...EMPTY_RESULT, failedCount, ignoredCount };
        }

        const { projectId, addNewItemsWithImages } = useEditorStore.getState();
        if (projectId !== projectIdAtStart) {
          return { ...EMPTY_RESULT, failedCount, ignoredCount, stale: true };
        }

        const { addedCount, skippedCount } = addNewItemsWithImages(imageIds);
        return {
          addedCount,
          skippedCount,
          failedCount,
          ignoredCount,
          stale: false,
        };
      } finally {
        isProcessingRef.current = false;
      }
    },
    [uploadImages]
  );

  return { createCardsFromFiles, isUploading };
}
