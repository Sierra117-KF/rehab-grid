"use client";

/**
 * クリップボード画像貼り付けフック
 *
 * グローバル paste イベントを監視し、取り込む画像ファイルを選んで
 * コールバックに渡す（圧縮・保存は呼び出し側で行う）
 *
 * @remarks
 * useEffect の例外的使用（グローバルイベントリスナー登録）
 * CLAUDE.md の規約に従い、カスタムフックに隠蔽
 */

import { ALLOWED_IMAGE_TYPES } from "@rehab-grid/core/lib/constants";
import {
  isDialogOpen,
  isNativeInputTarget,
} from "@rehab-grid/core/utils/editorTarget";
import { useCallback, useEffect } from "react";

/**
 * usePasteImage フックのオプション
 */
type UsePasteImageOptions = {
  /** 画像が貼り付けられたときのコールバック（取り込む画像ファイルを受け取る） */
  onPaste: (file: File) => void;
  /** フックの有効/無効（デフォルト: true） */
  enabled?: boolean;
};

/**
 * クリップボードから、対応している形式の最初の画像を取り出す
 *
 * @remarks
 * 1 回のコピーに複数の形式（SVG と PNG など）が入っていることがあるため、
 * 対応していない形式や取り出せない項目は飛ばして次を見る
 *
 * @param items - DataTransferItemList
 * @returns 画像ファイル、または null
 */
function extractImageFromClipboard(items: DataTransferItemList): File | null {
  for (const item of items) {
    if (!ALLOWED_IMAGE_TYPES.some((type) => type === item.type)) continue;

    const file = item.getAsFile();
    if (file) return file;
  }
  return null;
}

/**
 * クリップボード画像貼り付けフック
 *
 * 次のときは画像があっても何もしない。
 * - 入力欄に、文字と画像の両方を貼り付けたとき（Excel のセルなど。文字だけが入る）
 * - ダイアログやモバイルのサイドパネルを開いているとき
 *
 * @param options - フックオプション
 *
 * @example
 * ```tsx
 * usePasteImage({
 *   onPaste: (file) => {
 *     void createCardsFromFiles([file]);
 *   },
 * });
 * ```
 */
export function usePasteImage({
  onPaste,
  enabled = true,
}: UsePasteImageOptions): void {
  /**
   * paste イベントハンドラ
   */
  const handlePaste = useCallback(
    (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items || isDialogOpen()) return;

      // 入力欄に文字を貼り付ける操作では、一緒に入っている画像を取り込まない
      // （.txt ファイルのコピーは文字の貼り付けではないため、kind で除く）
      const hasText = Array.from(items).some(
        (item) => item.kind === "string" && item.type === "text/plain"
      );
      if (hasText && isNativeInputTarget(event.target)) return;

      const file = extractImageFromClipboard(items);
      if (file) onPaste(file);
    },
    [onPaste]
  );

  /**
   * グローバル paste イベントリスナーの登録
   *
   * @remarks
   * useEffect の例外使用理由:
   * - グローバルイベントリスナーの登録/解除はライフサイクル管理が必要
   * - CLAUDE.md で許可された「サードパーティライブラリとの統合ブリッジ」に準ずる
   */
  useEffect(() => {
    if (!enabled) return;

    document.addEventListener("paste", handlePaste);

    return () => {
      document.removeEventListener("paste", handlePaste);
    };
  }, [enabled, handlePaste]);
}
