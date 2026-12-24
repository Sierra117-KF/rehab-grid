"use client";

/**
 * エディタのキーボードショートカットフック
 *
 * グローバル keydown イベントを監視し、Undo / Redo を実行する
 *
 * @remarks
 * useEffect の例外的使用（グローバルキー入力の購読というシステム制御）
 * CLAUDE.md の規約に従い、カスタムフックに隠蔽
 */

import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { useEffect } from "react";

/**
 * ブラウザ標準のキー操作に任せる入力要素のセレクタ
 *
 * @remarks
 * 入力欄の中の Ctrl+Z はブラウザ標準の文字単位の取り消しにする。
 * ドロップダウンとカラーピッカーには標準の取り消しがないため、含めない
 * （右パネルのデザイン設定を変えた直後の Ctrl+Z で元に戻せるようにする）。
 */
const NATIVE_KEY_HANDLING_SELECTOR = [
  'input:not([type="color"])',
  "textarea",
  '[contenteditable]:not([contenteditable="false"])',
].join(",");

/**
 * 開いているダイアログを検出するセレクタ
 *
 * @remarks
 * ダイアログのオーバーレイをクリックした場合や、ダイアログ内のボタンが押下直後に
 * disabled になってフォーカスが document.body へ落ちた場合でも、背後のエディタが
 * Undo / Redo されないよう DOM 上の存在で判定する。
 */
const DIALOG_SELECTOR = '[role="dialog"], [role="alertdialog"]';

/**
 * キー入力からショートカットの種類を判定する
 *
 * @param event - キーボードイベント
 * @returns 実行する操作。ショートカットでなければ null
 */
function getShortcutAction(event: KeyboardEvent): "undo" | "redo" | null {
  if (event.altKey || !(event.ctrlKey || event.metaKey)) return null;

  // Shift 押下時は "Z" になるため小文字化する（event.code だと AZERTY 配列などでずれる）
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  // Ctrl+Y は Windows の慣例（Mac の Cmd+Y は割り当てない）
  if (key === "y" && event.ctrlKey && !event.metaKey && !event.shiftKey) {
    return "redo";
  }
  return null;
}

/**
 * エディタのキーボードショートカットフック
 *
 * - `Ctrl/Cmd + Z`：元に戻す
 * - `Ctrl/Cmd + Shift + Z`、`Ctrl + Y`：やり直す
 *
 * IME 変換中、ダイアログ表示中、文字の入力欄にフォーカスがあるときは何もしない。
 * 実行できる履歴があるときだけ `preventDefault()` する。
 *
 * @example
 * ```tsx
 * export function TrainingPage() {
 *   useEditorShortcuts();
 *   // ...
 * }
 * ```
 */
export function useEditorShortcuts(): void {
  /**
   * グローバル keydown イベントリスナーの登録
   *
   * @remarks
   * useEffect の例外使用理由:
   * - window へのイベントリスナーの登録/解除はライフサイクル管理が必要なシステム制御
   * - ストアの状態は発火時に getState() で読むため、依存配列は空でよい
   */
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;

      const action = getShortcutAction(event);
      if (action === null) return;

      // ダイアログ（モーダル・モバイルサイドバー等）が開いている間は、
      // フォーカス位置に関わらず背後のエディタの状態を変えない
      if (document.querySelector(DIALOG_SELECTOR) !== null) return;

      if (
        event.target instanceof Element &&
        event.target.closest(NATIVE_KEY_HANDLING_SELECTOR) !== null
      ) {
        return;
      }

      const state = useEditorStore.getState();
      const history = action === "undo" ? state.past : state.future;
      if (history.length === 0) return;

      event.preventDefault();
      state[action]();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
