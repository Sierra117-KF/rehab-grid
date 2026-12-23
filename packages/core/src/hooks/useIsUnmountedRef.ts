"use client";

import { type RefObject, useEffect, useRef } from "react";

/**
 * アンマウント済みかどうかを保持する ref を返すフック
 *
 * @remarks
 * 非同期処理の途中で画面を離れたとき、その後の処理（トースト・Worker の作成など）を止めるために使う
 *
 * @returns アンマウント後に `current` が true になる ref
 */
export function useIsUnmountedRef(): RefObject<boolean> {
  const isUnmountedRef = useRef(false);

  // useEffect例外: アンマウントの検知（クリーンアップでしか検知できない）
  useEffect(() => {
    // StrictMode の再マウントでも ref は保持されるため、マウントのたびに戻す
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  return isUnmountedRef;
}
