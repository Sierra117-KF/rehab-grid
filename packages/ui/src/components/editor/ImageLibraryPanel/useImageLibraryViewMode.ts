"use client";

/**
 * 画像ライブラリの表示方法（サムネイル / 運動名の一覧）を localStorage で永続化するフック
 *
 * `useSyncExternalStore` を使うことで、SSR 時のハイドレーション不整合や
 * `useEffect` を避けつつ、同一タブ内（デスクトップ／モバイルドロワー）や
 * 他タブ間の表示方法も同期する
 */

import { IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY } from "@rehab-grid/core/lib/constants";
import {
  readLocalStorage,
  writeLocalStorage,
} from "@rehab-grid/core/utils/storage";
import { useCallback, useState, useSyncExternalStore } from "react";

import type { ImageLibraryViewMode } from "./ImageViewModeToggle";

/** 既定の表示方法 */
const DEFAULT_VIEW_MODE: ImageLibraryViewMode = "grid";

/** 同一タブ内の購読者一覧 */
const listeners = new Set<() => void>();

/**
 * 値が有効な表示方法かどうかを判定する
 */
function isImageLibraryViewMode(
  value: string | undefined
): value is ImageLibraryViewMode {
  return value === "grid" || value === "list";
}

/**
 * すべての購読者に変更を通知する
 */
function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * 変更の購読を登録する（同一タブ内の変更 + 他タブの storage イベント）
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY
    ) {
      listener();
    }
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/**
 * クライアント側で localStorage に保存された表示方法を取得する
 */
function getSnapshot(): ImageLibraryViewMode | null {
  const stored = readLocalStorage(IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY);
  return isImageLibraryViewMode(stored) ? stored : null;
}

/**
 * サーバー側でのスナップショット（SSR 時はストレージ未参照）
 */
function getServerSnapshot(): ImageLibraryViewMode | null {
  return null;
}

/**
 * 画像ライブラリの表示方法を取得・更新するフック
 *
 * @returns `[viewMode, setViewMode]` のタプル
 */
export function useImageLibraryViewMode(): readonly [
  ImageLibraryViewMode,
  (nextMode: ImageLibraryViewMode) => void,
] {
  const storedMode = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  // localStorage に書き込めない環境（プライベートモード等）用のローカル保持値
  const [fallbackMode, setFallbackMode] =
    useState<ImageLibraryViewMode | null>(null);

  const setViewMode = useCallback((nextMode: ImageLibraryViewMode) => {
    writeLocalStorage(IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY, nextMode);
    if (readLocalStorage(IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY) === nextMode) {
      setFallbackMode(null);
      emitChange();
    } else {
      setFallbackMode(nextMode);
    }
  }, []);

  return [storedMode ?? fallbackMode ?? DEFAULT_VIEW_MODE, setViewMode];
}
