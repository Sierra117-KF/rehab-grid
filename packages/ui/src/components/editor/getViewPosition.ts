/**
 * プレビュー Canvas 上の座標変換ユーティリティ
 */

import type { PointerEvent } from "react";

/**
 * プレビュー上のポインター位置を 0〜1 の割合で求める
 *
 * @param event - Canvas 上のポインターイベント
 * @returns 左上を (0, 0)、右下を (1, 1) とした割合
 */
export function getViewPosition(event: PointerEvent<HTMLCanvasElement>): {
  x: number;
  y: number;
} {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width,
    y: (event.clientY - rect.top) / rect.height,
  };
}
