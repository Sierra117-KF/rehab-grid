"use client";

/**
 * 受け付けていない場所へのファイルのドロップで、ページが置き換わるのを防ぐフック
 *
 * @remarks
 * ブラウザーは、ドロップ先が受け付けていない場所に画像ファイルを落とすと、その画像を開いて
 * エディタから離れてしまう（オートセーブ待ちの直前の編集を失うおそれがある）。
 * window のリスナー登録はシステムの制御が理由のため、AGENTS.md の例外としてここに useEffect を隠す
 */

import { useEffect } from "react";

/** OS（エクスプローラーなど）からファイルをドラッグしているときの dataTransfer.types の値 */
const FILES_DRAG_TYPE = "Files";

/**
 * 未処理のファイルのドラッグ・ドロップだけを止める
 *
 * @remarks
 * React の合成イベントはルートコンテナで処理されるため、キャンバスや画像ライブラリの
 * ドロップゾーンが受け付けたイベントも、その後に window へバブリングしてくる。
 * それらは defaultPrevented が立っているので先に抜け、dropEffect を上書きしない
 * （上書きするとドロップ先でも禁止カーソルになり、drop が発火しなくなる）
 *
 * @param e - window に届いた dragover / drop イベント
 */
function preventUnhandledFileDrop(e: DragEvent) {
  if (e.defaultPrevented) return;
  if (e.dataTransfer?.types.includes(FILES_DRAG_TYPE) !== true) return;

  e.preventDefault();
  e.dataTransfer.dropEffect = "none";
}

/**
 * 受け付けていない場所へファイルを落としたとき、ブラウザーがそのファイルを開くのを防ぐ
 *
 * @remarks
 * ファイル以外のドラッグ（テキストの選択や画像ライブラリの画像）には触れない
 *
 * @example
 * ```tsx
 * export function TrainingPage() {
 *   usePreventFileDropNavigation();
 *   // ...
 * }
 * ```
 */
export function usePreventFileDropNavigation(): void {
  useEffect(() => {
    window.addEventListener("dragover", preventUnhandledFileDrop);
    window.addEventListener("drop", preventUnhandledFileDrop);

    return () => {
      window.removeEventListener("dragover", preventUnhandledFileDrop);
      window.removeEventListener("drop", preventUnhandledFileDrop);
    };
  }, []);
}
