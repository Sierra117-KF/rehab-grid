/**
 * 2分割画像合成ユーティリティ
 *
 * 取り込み画像 2 枚を左右 2 コマに並べた 1 枚の 5:3 画像（1200×720）に合成し、
 * 新しい画像として IndexedDB に保存する。元の画像は変更しない（非破壊）。
 *
 * @remarks
 * - プレビューと保存結果の見た目を一致させるため、1200×720 の論理座標で描画し、
 *   プレビュー時は `ctx.setTransform` で縮小する
 * - 座標計算・スロット生成・保存名生成は純粋関数に分け、Node でテストできるようにしている
 */

import {
  PDF_IMAGE_ASPECT_RATIO,
  TWO_PANEL_EMPTY_SLOT_HINT,
  TWO_PANEL_IMAGE_FALLBACK_NAME,
  TWO_PANEL_IMAGE_NAME_SUFFIX,
} from "@rehab-grid/core/lib/constants";
import { saveImage } from "@rehab-grid/core/lib/db";
import { MAX_WIDTH_OR_HEIGHT } from "@rehab-grid/core/utils/image";
import {
  clampCrop,
  type CropState,
  type EditableImage,
  encodeEditedCanvas,
  getCropRect,
  type ImageEditSource,
  type PixelRect,
} from "@rehab-grid/core/utils/imageEdit";
import { nanoid } from "nanoid";

// ============================================================================
// 型
// ============================================================================

/** 左右のコマ */
export type TwoPanelSide = "left" | "right";

/** 1コマ分の内容 */
export type TwoPanelSlot = {
  /** 画像 */
  image: EditableImage;
  /** コマに対するトリミング（縦横比は TWO_PANEL_ASPECT_RATIO） */
  crop: CropState;
  /** 元画像の表示名（保存名に使う） */
  displayName: string;
};

/** 左右のコマ（プレビューでは未選択の null を許す） */
export type TwoPanelSlots = Record<TwoPanelSide, TwoPanelSlot | null>;

// ============================================================================
// 定数
// ============================================================================

/** 2分割合成の論理キャンバスサイズ（保存出力サイズと同一の 1200×720） */
export const TWO_PANEL_CANVAS_SIZE = {
  width: MAX_WIDTH_OR_HEIGHT,
  height: Math.round(MAX_WIDTH_OR_HEIGHT / PDF_IMAGE_ASPECT_RATIO),
} as const;

/** 左右それぞれのコマの配置（1200×720 の論理座標。外側余白 12、中央の隙間 24） */
export const TWO_PANEL_LAYOUT: Record<TwoPanelSide, PixelRect> = {
  left: { x: 12, y: 12, width: 576, height: 696 },
  right: { x: 612, y: 12, width: 576, height: 696 },
};

/** 1コマあたりの縦横比（576 / 696 ≒ 0.83） */
export const TWO_PANEL_ASPECT_RATIO =
  TWO_PANEL_LAYOUT.left.width / TWO_PANEL_LAYOUT.left.height;

/** コマの外枠の太さ（論理座標） */
const SLOT_BORDER_WIDTH = 4;

/** コマの外枠の色 */
const SLOT_BORDER_COLOR = "#cbd5e1";

/** 空コマの塗りつぶし色（プレビュー専用） */
const EMPTY_SLOT_FILL_COLOR = "#f1f5f9";

/** 空コマの案内文の文字色（プレビュー専用） */
const EMPTY_SLOT_TEXT_COLOR = "#64748b";

/** 空コマの案内文のフォントサイズ（論理座標） */
const EMPTY_SLOT_FONT_SIZE = 32;

// ============================================================================
// 純粋関数
// ============================================================================

/**
 * 論理座標の点が矩形内にあるかどうか
 */
function isPointInRect(x: number, y: number, rect: PixelRect): boolean {
  return (
    x >= rect.x &&
    x <= rect.x + rect.width &&
    y >= rect.y &&
    y <= rect.y + rect.height
  );
}

/**
 * プレビュー上の正規化位置（0〜1）から、該当するコマを判定する
 *
 * @param viewX - プレビューの横方向の位置（左端 0、右端 1）
 * @param viewY - プレビューの縦方向の位置（上端 0、下端 1）
 * @returns 左コマ内なら "left"、右コマ内なら "right"、余白・隙間なら null
 */
export function hitTestTwoPanel(
  viewX: number,
  viewY: number
): TwoPanelSide | null {
  const x = viewX * TWO_PANEL_CANVAS_SIZE.width;
  const y = viewY * TWO_PANEL_CANVAS_SIZE.height;

  if (isPointInRect(x, y, TWO_PANEL_LAYOUT.left)) {
    return "left";
  }
  if (isPointInRect(x, y, TWO_PANEL_LAYOUT.right)) {
    return "right";
  }
  return null;
}

/**
 * 読み込んだ画像から、中央配置・拡大 1 倍のコマ内容を生成する
 *
 * @param source - 元画像と表示名
 * @returns コマの初期状態
 */
export function createTwoPanelSlot(source: ImageEditSource): TwoPanelSlot {
  return {
    image: source.image,
    crop: clampCrop(
      { zoom: 1, centerX: 0.5, centerY: 0.5 },
      source.image.width,
      source.image.height,
      TWO_PANEL_ASPECT_RATIO
    ),
    displayName: source.displayName,
  };
}

/**
 * 保存名用に、前後の空白と末尾の「_2分割」を取り除く
 */
function normalizePanelName(name: string): string {
  const trimmed = name.trim();
  return trimmed.endsWith(TWO_PANEL_IMAGE_NAME_SUFFIX)
    ? trimmed.slice(0, -TWO_PANEL_IMAGE_NAME_SUFFIX.length).trim()
    : trimmed;
}

/**
 * 2分割で合成した画像の保存名を作る
 *
 * @remarks
 * 2分割画像をもう一度並べても「_2分割_2分割」と重ならないようにする
 *
 * @param leftName - 左コマの元画像の表示名
 * @param rightName - 右コマの元画像の表示名
 * @returns 保存名（例: "開始_終了_2分割"）
 */
export function getTwoPanelImageName(
  leftName: string,
  rightName: string
): string {
  const left = normalizePanelName(leftName);
  const right = normalizePanelName(rightName);

  if (left === "" && right === "") {
    return TWO_PANEL_IMAGE_FALLBACK_NAME;
  }
  if (left === "" || right === "" || left === right) {
    const singleName = left !== "" ? left : right;
    return `${singleName}${TWO_PANEL_IMAGE_NAME_SUFFIX}`;
  }
  return `${left}_${right}${TWO_PANEL_IMAGE_NAME_SUFFIX}`;
}

// ============================================================================
// Canvas による描画と保存（ブラウザ専用）
// ============================================================================

/**
 * 左右 2 コマの合成画像を Canvas に描画する
 *
 * @remarks
 * プレビューと保存の両方で使う（1200×720 の論理座標を outputWidth に合わせて拡大縮小する）。
 * 空コマ（null）のときはプレビュー用のガイドを描画する
 *
 * @param canvas - 描画先の Canvas
 * @param slots - 左右のコマの内容
 * @param outputWidth - 出力する Canvas の幅（px）
 * @throws 2D コンテキストの取得に失敗した場合
 */
export function drawTwoPanelImage(
  canvas: HTMLCanvasElement,
  slots: TwoPanelSlots,
  outputWidth: number
): void {
  const outputHeight = Math.round(outputWidth / PDF_IMAGE_ASPECT_RATIO);
  canvas.width = outputWidth;
  canvas.height = outputHeight;

  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    throw new Error("Canvas 2D contextの取得に失敗しました");
  }

  const scale = outputWidth / TWO_PANEL_CANVAS_SIZE.width;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, TWO_PANEL_CANVAS_SIZE.width, TWO_PANEL_CANVAS_SIZE.height);

  for (const side of ["left", "right"] as const) {
    const rect = TWO_PANEL_LAYOUT[side];
    const slot = slots[side];

    if (slot !== null) {
      const cropRect = getCropRect(
        slot.image.width,
        slot.image.height,
        slot.crop,
        TWO_PANEL_ASPECT_RATIO
      );
      ctx.drawImage(
        slot.image.source,
        cropRect.x,
        cropRect.y,
        cropRect.width,
        cropRect.height,
        rect.x,
        rect.y,
        rect.width,
        rect.height
      );
      ctx.strokeStyle = SLOT_BORDER_COLOR;
      ctx.lineWidth = SLOT_BORDER_WIDTH;
      ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
    } else {
      ctx.fillStyle = EMPTY_SLOT_FILL_COLOR;
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      ctx.fillStyle = EMPTY_SLOT_TEXT_COLOR;
      ctx.font = `500 ${String(EMPTY_SLOT_FONT_SIZE)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        TWO_PANEL_EMPTY_SLOT_HINT,
        rect.x + rect.width / 2,
        rect.y + rect.height / 2
      );
    }
  }
}

/**
 * 2分割の合成結果を画像ファイル（WebP、非対応環境では JPEG）の Blob にする
 *
 * @param left - 左コマの内容
 * @param right - 右コマの内容
 * @returns 1200×720 の画像 Blob
 * @throws エンコードに失敗した場合
 */
export async function createTwoPanelImageBlob(
  left: TwoPanelSlot,
  right: TwoPanelSlot
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  drawTwoPanelImage(canvas, { left, right }, MAX_WIDTH_OR_HEIGHT);
  return encodeEditedCanvas(canvas);
}

/**
 * 2分割の合成画像を新しい画像として IndexedDB に保存する
 *
 * @param blob - 合成した画像
 * @param leftName - 左コマの元画像の表示名
 * @param rightName - 右コマの元画像の表示名
 * @returns 新しい画像ID
 */
export async function saveTwoPanelImage(
  blob: Blob,
  leftName: string,
  rightName: string
): Promise<string> {
  const imageId = nanoid();
  await saveImage(imageId, blob, getTwoPanelImageName(leftName, rightName));
  return imageId;
}
