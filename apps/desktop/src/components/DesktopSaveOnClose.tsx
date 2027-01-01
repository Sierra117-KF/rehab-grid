"use client";

import { Platform } from "@rehab-grid/core/lib/platform";
import {
  flushRegisteredAutosave,
  isRegisteredSaveFailed,
} from "@rehab-grid/core/lib/store/autosaveFlusher";
import {
  type CloseRequestedEvent,
  getCurrentWindow,
} from "@tauri-apps/api/window";
import { useEffect } from "react";

/**
 * 保留中の保存を済ませてから、ウィンドウを閉じる
 *
 * @remarks
 * 初めて保存に失敗したときは閉じるのをやめ、失敗の帯（`StorageFailureBanner`）で
 * やり直しや書き出しを選べるようにする。帯がすでに出ていれば、閉じられなくならないようそのまま閉じる
 */
async function saveBeforeClose(event: CloseRequestedEvent): Promise<void> {
  const wasSaveFailed = isRegisteredSaveFailed();
  try {
    await flushRegisteredAutosave();
  } catch {
    if (!wasSaveFailed) event.preventDefault();
  }
}

/**
 * ウィンドウを閉じる前に、編集中の内容を保存するコンポーネント（Desktop 版専用。画面には何も出さない）
 *
 * @remarks
 * WebView は `beforeunload` の確認を出さず、保存も待たずに閉じるため、Tauri の側で待つ。
 *
 * エディタだけでなく全ページで動くよう、ルートレイアウトに置く。
 * - 編集の直後にほかのページへ移ってから閉じても、保存を待つ
 * - Tauri はページを読み込み直しても前の登録を残し、登録がある間は閉じる操作を JS に任せるため、
 *   応答するページがないとウィンドウを閉じられなくなる
 */
export function DesktopSaveOnClose() {
  useSaveOnClose();
  return null;
}

/** ウィンドウを閉じる操作を購読するフック（購読と解除はシステム制御のため useEffect を使う） */
function useSaveOnClose() {
  useEffect(() => {
    // ブラウザで開発サーバーを開いたときは、Tauri の API がない
    if (!Platform.isTauri) return undefined;

    const listening = getCurrentWindow().onCloseRequested(saveBeforeClose);
    return () => {
      void listening.then((unlisten) => {
        unlisten();
      });
    };
  }, []);
}
