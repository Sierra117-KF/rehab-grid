"use client";

/**
 * 2分割で並べるモーダル
 *
 * 取り込み画像 2 枚を左右に並べた 1 枚の 5:3 画像（1200×720）を作成する。
 * 各コマで取り込み画像の選択・ドラッグでの位置調整・拡大、および左右の入替ができる。
 */

import {
  BUTTON_CANCEL,
  IMAGE_EDIT_LOAD_FAILED_MESSAGE,
  IMAGE_EDIT_MAX_ZOOM,
  IMAGE_EDIT_PREVIEW_MAX_SIZE,
  IMAGE_EDIT_SAVE_LABEL,
  IMAGE_EDIT_SAVING_LABEL,
  IMAGE_EDIT_ZOOM_LABEL,
  IMAGE_EDIT_ZOOM_STEP,
  TWO_PANEL_CHANGE_IMAGE_LABEL,
  TWO_PANEL_DESCRIPTION,
  TWO_PANEL_DRAG_HINT,
  TWO_PANEL_LABEL,
  TWO_PANEL_LEFT_LABEL,
  TWO_PANEL_RIGHT_LABEL,
  TWO_PANEL_SAVE_REQUIRED_HINT,
  TWO_PANEL_SELECT_IMAGE_LABEL,
  TWO_PANEL_SWAP_LABEL,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import {
  clampCrop,
  getCropRect,
  type ImageEditSource,
  loadImageEditSource,
  panCrop,
} from "@rehab-grid/core/utils/imageEdit";
import {
  createTwoPanelSlot,
  drawTwoPanelImage,
  hitTestTwoPanel,
  TWO_PANEL_ASPECT_RATIO,
  TWO_PANEL_CANVAS_SIZE,
  TWO_PANEL_LAYOUT,
  type TwoPanelSide,
  type TwoPanelSlot,
  type TwoPanelSlots,
} from "@rehab-grid/core/utils/twoPanelImage";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@rehab-grid/ui/components/wrapped/Dialog";
import { Label } from "@rehab-grid/ui/components/wrapped/Label";
import { ArrowLeftRight, ImagePlus } from "lucide-react";
import { useCallback, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { getViewPosition } from "../getViewPosition";
import { TwoPanelImagePicker } from "./TwoPanelImagePicker";

/**
 * 2分割の保存内容
 */
export type TwoPanelEditResult = Record<TwoPanelSide, TwoPanelSlot>;

/**
 * TwoPanelModal コンポーネントの Props
 */
export type TwoPanelModalProps = {
  /** 最初に左コマへ入れる画像（画像なしカードから開いたときは null） */
  initialLeft: ImageEditSource | null;
  /** モーダルを閉じる */
  onClose: () => void;
  /**
   * 保存ボタンが押されたときのコールバック
   *
   * @remarks
   * エンコード・保存・カードへの反映・エラー表示は呼び出し側で行う。
   * 完了するまで保存ボタンを押せなくする
   */
  onSave: (result: TwoPanelEditResult) => Promise<void>;
};

/**
 * 左右それぞれのコマ操作セクション
 */
type SlotControlProps = {
  /** コマの表示ラベル（"左" / "右"） */
  label: string;
  /** コマの内容（未選択なら null） */
  slot: TwoPanelSlot | null;
  /** 操作不可にするか（読み込み中・保存中） */
  disabled: boolean;
  /** 画像ピッカーを開く */
  onOpenPicker: () => void;
  /** 拡大率を変える */
  onZoomChange: (zoom: number) => void;
};

/**
 * 1コマ分の操作セクション（画像選択ボタンと拡大スライダー）
 */
function SlotControlSection({
  label,
  slot,
  disabled,
  onOpenPicker,
  onZoomChange,
}: SlotControlProps) {
  const headingId = useId();
  const zoomId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="text-sm font-semibold">
        {label}
      </h3>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-start gap-2"
        disabled={disabled}
        onClick={onOpenPicker}
      >
        <ImagePlus className="size-4" />
        {slot === null
          ? TWO_PANEL_SELECT_IMAGE_LABEL
          : TWO_PANEL_CHANGE_IMAGE_LABEL}
      </Button>
      {slot !== null ? (
        <div className="flex items-center gap-2">
          <Label htmlFor={zoomId} className="shrink-0 text-xs">
            {`${label}の${IMAGE_EDIT_ZOOM_LABEL}`}
          </Label>
          <input
            id={zoomId}
            type="range"
            min={1}
            max={IMAGE_EDIT_MAX_ZOOM}
            step={IMAGE_EDIT_ZOOM_STEP}
            value={slot.crop.zoom}
            disabled={disabled}
            onChange={(e) => onZoomChange(Number(e.target.value))}
            className="w-full accent-primary"
          />
        </div>
      ) : null}
    </section>
  );
}

/**
 * 2分割で並べるモーダル
 *
 * @remarks
 * 開いている間だけ描画する（閉じるときはアンマウントし、編集状態を破棄する）
 */
export function TwoPanelModal({
  initialLeft,
  onClose,
  onSave,
}: TwoPanelModalProps) {
  const [slots, setSlots] = useState<TwoPanelSlots>(() => ({
    left: initialLeft === null ? null : createTwoPanelSlot(initialLeft),
    right: null,
  }));
  const [pickerSide, setPickerSide] = useState<TwoPanelSide | null>(null);
  const [loadingSide, setLoadingSide] = useState<TwoPanelSide | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  // ポインターが乗っているコマ（カーソルの形を、空コマ・画像のあるコマ・余白で変えるため）
  const [hoverSide, setHoverSide] = useState<TwoPanelSide | null>(null);

  // ドラッグ中に動かしているコマと直前のポインター位置（描画に関係しないので ref で持つ）
  const panOriginRef = useRef<{
    side: TwoPanelSide;
    x: number;
    y: number;
  } | null>(null);

  const isBusy = loadingSide !== null || isSaving;
  const hasBothSlots = slots.left !== null && slots.right !== null;
  const hasAnySlot = slots.left !== null || slots.right !== null;

  // プレビューの Canvas はコマの状態が変わるたびに描き直す必要がある。
  // React 19 の ref コールバックを使い、useEffect を使わずに保存時と同じ描画関数で描く
  const previewRef = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (canvas === null) return;
      drawTwoPanelImage(canvas, slots, IMAGE_EDIT_PREVIEW_MAX_SIZE);
    },
    [slots]
  );

  /**
   * ピッカーで選んだ画像を読み込み、対象のコマに入れる
   */
  const handleSelectImage = async (side: TwoPanelSide, imageId: string) => {
    setPickerSide(null);
    setLoadingSide(side);
    try {
      const source = await loadImageEditSource(imageId);
      setSlots((prev) => ({
        ...prev,
        [side]: createTwoPanelSlot(source),
      }));
    } catch {
      toast.error(IMAGE_EDIT_LOAD_FAILED_MESSAGE);
    } finally {
      setLoadingSide(null);
    }
  };

  /**
   * 指定したコマの拡大率を変える
   */
  const handleZoomChange = (side: TwoPanelSide, zoom: number) => {
    setSlots((prev) => {
      const slot = prev[side];
      if (slot === null) return prev;
      return {
        ...prev,
        [side]: {
          ...slot,
          crop: clampCrop(
            { ...slot.crop, zoom },
            slot.image.width,
            slot.image.height,
            TWO_PANEL_ASPECT_RATIO
          ),
        },
      };
    });
  };

  /**
   * 左右のコマを入れ替える
   */
  const handleSwap = () => {
    setSlots((prev) => ({
      left: prev.right,
      right: prev.left,
    }));
  };

  /**
   * プレビュー上でポインターを押したとき：
   * 空コマならピッカーを開き、画像があるコマならドラッグによる位置調整を始める
   */
  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (isBusy) return;

    const view = getViewPosition(event);
    const side = hitTestTwoPanel(view.x, view.y);
    if (side === null) return;

    if (slots[side] === null) {
      setPickerSide(side);
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    panOriginRef.current = { side, x: event.clientX, y: event.clientY };
  };

  /**
   * プレビュー上でポインターを動かしたとき：
   * ドラッグ中なら該当コマの画像位置を動かし、そうでなければポインターが乗っているコマを記録する
   */
  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const origin = panOriginRef.current;
    if (origin === null) {
      const view = getViewPosition(event);
      setHoverSide(hitTestTwoPanel(view.x, view.y));
      return;
    }

    const canvasRect = event.currentTarget.getBoundingClientRect();
    if (canvasRect.width === 0) return;

    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    panOriginRef.current = {
      side: origin.side,
      x: event.clientX,
      y: event.clientY,
    };

    const slotDisplayWidth =
      (canvasRect.width * TWO_PANEL_LAYOUT[origin.side].width) /
      TWO_PANEL_CANVAS_SIZE.width;

    setSlots((prev) => {
      const current = prev[origin.side];
      if (current === null) return prev;
      const cropRect = getCropRect(
        current.image.width,
        current.image.height,
        current.crop,
        TWO_PANEL_ASPECT_RATIO
      );
      const scale = cropRect.width / slotDisplayWidth;
      const nextCrop = panCrop(
        current.crop,
        dx * scale,
        dy * scale,
        current.image.width,
        current.image.height,
        TWO_PANEL_ASPECT_RATIO
      );
      return {
        ...prev,
        [origin.side]: { ...current, crop: nextCrop },
      };
    });
  };

  /**
   * ドラッグ終了・中断時に原点をリセットする
   */
  const handlePointerEnd = () => {
    panOriginRef.current = null;
  };

  /**
   * 保存する
   */
  const handleSave = async () => {
    if (slots.left === null || slots.right === null) return;
    setIsSaving(true);
    try {
      await onSave({ left: slots.left, right: slots.right });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        // 外側クリックや Escape で編集内容を失わないようにする（閉じるのは × かキャンセル）
        preventDismiss
        // 列を minmax(0,1fr) にして、プレビュー Canvas の実寸（最大 800px）でモーダルが画面からはみ出さないようにする
        className="max-h-[95dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto sm:max-w-4xl"
      >
        <DialogHeader>
          <DialogTitle>{TWO_PANEL_LABEL}</DialogTitle>
          <DialogDescription>{TWO_PANEL_DESCRIPTION}</DialogDescription>
        </DialogHeader>

        {pickerSide !== null ? (
          <TwoPanelImagePicker
            side={pickerSide}
            onSelect={(imageId) => void handleSelectImage(pickerSide, imageId)}
            onBack={() => setPickerSide(null)}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
              {/* プレビュー（保存結果と同じ描画） */}
              <div className="flex min-h-48 items-center justify-center rounded-lg bg-muted/40 p-2">
                <canvas
                  ref={previewRef}
                  role="img"
                  aria-label="2分割のプレビュー"
                  className={cn(
                    "max-h-[55dvh] max-w-full touch-none select-none shadow-sm",
                    hoverSide === null
                      ? "cursor-default"
                      : slots[hoverSide] === null
                        ? "cursor-pointer"
                        : "cursor-grab active:cursor-grabbing"
                  )}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  onPointerLeave={() => setHoverSide(null)}
                />
              </div>

              {/* 操作パネル */}
              <div className="flex flex-col gap-5">
                <SlotControlSection
                  label={TWO_PANEL_LEFT_LABEL}
                  slot={slots.left}
                  disabled={isBusy}
                  onOpenPicker={() => setPickerSide("left")}
                  onZoomChange={(zoom) => handleZoomChange("left", zoom)}
                />

                <SlotControlSection
                  label={TWO_PANEL_RIGHT_LABEL}
                  slot={slots.right}
                  disabled={isBusy}
                  onOpenPicker={() => setPickerSide("right")}
                  onZoomChange={(zoom) => handleZoomChange("right", zoom)}
                />

                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="justify-start gap-2"
                    disabled={isBusy || !hasAnySlot}
                    onClick={handleSwap}
                  >
                    <ArrowLeftRight className="size-4" />
                    {TWO_PANEL_SWAP_LABEL}
                  </Button>
                  <p className="text-[11px] text-muted-foreground">
                    {TWO_PANEL_DRAG_HINT}
                  </p>
                </div>
              </div>
            </div>

            <DialogFooter className="flex-wrap items-center">
              {!hasBothSlots ? (
                <p className="mr-auto text-xs text-muted-foreground">
                  {TWO_PANEL_SAVE_REQUIRED_HINT}
                </p>
              ) : null}
              <DialogClose asChild>
                <Button variant="outline" disabled={isSaving}>
                  {BUTTON_CANCEL}
                </Button>
              </DialogClose>
              <Button
                disabled={!hasBothSlots || isBusy}
                onClick={() => void handleSave()}
              >
                {isSaving ? IMAGE_EDIT_SAVING_LABEL : IMAGE_EDIT_SAVE_LABEL}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
