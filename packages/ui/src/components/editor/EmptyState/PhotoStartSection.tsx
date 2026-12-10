"use client";

import {
  EMPTY_STATE_PASTE_HINT,
  EMPTY_STATE_PHOTO_CAMERA_LABEL,
  EMPTY_STATE_PHOTO_DESCRIPTION,
  EMPTY_STATE_PHOTO_DROP_HINT,
  EMPTY_STATE_PHOTO_HEADING,
  EMPTY_STATE_PHOTO_SELECT_LABEL,
  IMAGE_ACCEPT_TYPES,
  IMAGE_LIBRARY_UPLOADING,
  IMAGE_LIBRARY_VIDEO_NOT_SUPPORTED,
  IMAGE_UPLOAD_WARNING,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { AlertTriangle, Camera, ImagePlus, Images, Loader2 } from "lucide-react";
import { useId, useRef } from "react";
import { toast } from "sonner";

/**
 * PhotoStartSection の Props
 */
type PhotoStartSectionProps = {
  /** 写真が選ばれたとき（ファイル選択・カメラ） */
  onFilesSelected: (files: File[]) => void;
  /** 写真の取り込み中か */
  isUploading: boolean;
  /** 操作を受け付けないか（取り込み中・テンプレート適用中） */
  disabled: boolean;
  /** モバイル表示か */
  isMobile: boolean;
};

/**
 * 選んだファイルを取り出し、同じファイルをもう一度選べるよう input を空に戻す
 */
function takeFiles(e: React.ChangeEvent<HTMLInputElement>): File[] {
  // value を空にすると files も空になるため、先に配列へ写しておく
  const files = Array.from(e.target.files ?? []);
  e.target.value = "";
  return files;
}

/**
 * 空のキャンバスの「写真から始める」
 *
 * @remarks
 * デスクトップは点線の枠（写真のドロップ先であることを伝える見た目。ドロップ自体は
 * キャンバス全体で受け付ける）と「写真を選ぶ」。モバイルは「カメラで撮影」「写真を選ぶ」の 2 ボタン
 */
export function PhotoStartSection({
  onFilesSelected,
  isUploading,
  disabled,
  isMobile,
}: PhotoStartSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const headingId = useId();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = takeFiles(e);
    if (files.length > 0) onFilesSelected(files);
  };

  const handleCameraChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = takeFiles(e);
    if (files.length === 0) return;
    // 端末によってはカメラで動画も撮れるため、画像ライブラリと同じく弾く
    if (files.some((file) => file.type.startsWith("video/"))) {
      toast.error(IMAGE_LIBRARY_VIDEO_NOT_SUPPORTED);
      return;
    }
    onFilesSelected(files);
  };

  const selectButton = (
    <Button
      variant="default"
      size={isMobile ? "default" : "lg"}
      className={cn(
        "gap-2 shadow-md shadow-primary/20",
        isMobile ? "flex-1" : "px-6"
      )}
      onClick={() => fileInputRef.current?.click()}
      disabled={disabled}
    >
      <ImagePlus className="size-4" />
      {EMPTY_STATE_PHOTO_SELECT_LABEL}
    </Button>
  );

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "relative overflow-hidden rounded-2xl border-2 border-dashed border-primary/35",
        "bg-linear-to-b from-orange-50 via-card to-card",
        isMobile ? "px-5 py-6" : "px-8 py-9"
      )}
    >
      {/* 方眼紙のような点のパターン（指導箋の下書き用紙を思わせる） */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,var(--color-primary)_1px,transparent_1.5px)] bg-size-[18px_18px] opacity-[0.07]"
      />

      <div className="relative flex flex-col items-center text-center">
        <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 -rotate-3">
          <Images className="size-7" />
        </div>

        <h3
          id={headingId}
          className="text-lg font-bold tracking-tight text-foreground"
        >
          {EMPTY_STATE_PHOTO_HEADING}
        </h3>

        {!isMobile ? (
          <p className="mt-1 text-sm font-medium text-muted-foreground">
            {EMPTY_STATE_PHOTO_DROP_HINT}
          </p>
        ) : null}

        <div
          className={cn(
            "mt-4 flex gap-2",
            isMobile ? "w-full" : "justify-center"
          )}
        >
          {isMobile ? (
            <Button
              variant="outline"
              className="flex-1 gap-2 bg-card"
              onClick={() => cameraInputRef.current?.click()}
              disabled={disabled}
            >
              <Camera className="size-4" />
              {EMPTY_STATE_PHOTO_CAMERA_LABEL}
            </Button>
          ) : null}
          {selectButton}
        </div>

        {isUploading ? (
          <p
            role="status"
            className="mt-3 flex items-center gap-1.5 text-xs font-medium text-primary"
          >
            <Loader2 className="size-3.5 animate-spin" />
            {IMAGE_LIBRARY_UPLOADING}
          </p>
        ) : null}

        <div className="mt-4 space-y-1 text-xs text-muted-foreground">
          <p className="text-balance">{EMPTY_STATE_PHOTO_DESCRIPTION}</p>
          {!isMobile ? <p>{EMPTY_STATE_PASTE_HINT}</p> : null}
        </div>

        {/* 写真を取り込む操作のすぐそばに、患者様の写真は使えないことを出す */}
        <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
          <AlertTriangle className="size-3.5 shrink-0" />
          {IMAGE_UPLOAD_WARNING}
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={IMAGE_ACCEPT_TYPES}
        disabled={disabled}
        className="hidden"
        // ボタンから開くための隠し入力なので、Tab の移動先にしない
        tabIndex={-1}
        data-testid="empty-state-file-input"
        onChange={handleFileChange}
      />
      {isMobile ? (
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          disabled={disabled}
          className="hidden"
          tabIndex={-1}
          data-testid="empty-state-camera-input"
          onChange={handleCameraChange}
        />
      ) : null}
    </section>
  );
}
