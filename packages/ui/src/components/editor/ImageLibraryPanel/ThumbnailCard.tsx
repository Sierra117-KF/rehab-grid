/**
 * サムネイルカードコンポーネント
 *
 * 画像ライブラリ内の個別サムネイルを表示するカード
 * 取り込み画像のラベル、削除ボタン、選択マーク、ドラッグ機能を提供
 */

import {
  getAnimationStaggerDelay,
  IMAGE_LIBRARY_IMPORTED_LABEL,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import type { UnifiedImageRecord } from "@rehab-grid/core/types";
import { CheckCircle, ImagePlus } from "lucide-react";
import Image from "next/image";

import { ImageDeleteButton } from "./ImageDeleteButton";
import { ImageSelectButton } from "./ImageSelectButton";

/**
 * サムネイルカードの Props
 */
type ThumbnailCardProps = {
  /** 画像データ */
  image: UnifiedImageRecord;
  /** 接頭辞・番号・拡張子を除いた表示名 */
  displayName: string;
  /** サムネイルURL */
  thumbnailUrl: string | undefined;
  /** まとめて削除モードかどうか */
  isBulkDeleteMode: boolean;
  /** 選択状態かどうか */
  isSelected: boolean;
  /** 他の指導箋でも使われているか（削除確認で警告を出す） */
  isUsedInOtherProjects: boolean;
  /** モバイルモードかどうか */
  isMobile: boolean;
  /** この画像をドラッグ中かどうか */
  isDragging: boolean;
  /** アニメーションインデックス */
  animationIndex: number;
  /** ドラッグ開始時のコールバック */
  onDragStart: (e: React.DragEvent<HTMLDivElement>, imageId: string) => void;
  /** ドラッグ終了時のコールバック */
  onDragEnd: () => void;
  /** クリック時のコールバック（選択/解除 または モバイル画像選択） */
  onClick: (imageId: string) => void;
  /** 削除時のコールバック */
  onDelete: (imageId: string) => void;
};

/**
 * サムネイルカードコンポーネント
 */
export function ThumbnailCard({
  image,
  displayName,
  thumbnailUrl,
  isBulkDeleteMode,
  isSelected,
  isUsedInOtherProjects,
  isMobile,
  isDragging,
  animationIndex,
  onDragStart,
  onDragEnd,
  onClick,
  onDelete,
}: ThumbnailCardProps) {
  // クリックで選択できるのはドラッグできないときだけ（デスクトップの通常モードでは D&D で配置する）
  const isDraggable = !isBulkDeleteMode && !isMobile;

  /**
   * ドラッグ開始ハンドラ
   */
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    if (isDraggable) {
      onDragStart(e, image.id);
    }
  };

  const content = (
    <>
      {thumbnailUrl !== undefined ? (
        <Image
          src={thumbnailUrl}
          alt={image.fileName}
          fill
          sizes="(max-width: 768px) 33vw, 80px"
          className="pointer-events-none object-contain"
          unoptimized
          draggable={false}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center bg-muted/30">
          <ImagePlus className="size-4 text-muted-foreground/30" />
        </span>
      )}

      {/* 取り込み画像のラベル（編集したサンプル画像など、見た目の似た画像をサンプル画像と見分ける） */}
      {!image.isSample && (
        <span
          className={cn(
            "pointer-events-none absolute bottom-0.5 left-0.5 rounded bg-black/60 px-1 font-medium text-white",
            isMobile ? "py-0.5 text-[11px] leading-4" : "text-[10px] leading-4"
          )}
        >
          {IMAGE_LIBRARY_IMPORTED_LABEL}
        </span>
      )}

      {/* 選択マーク（削除モード時） */}
      {isBulkDeleteMode && isSelected ? (
        <span className="absolute right-1 top-1 z-10 flex size-5 items-center justify-center rounded-full bg-white">
          <CheckCircle className="size-5 text-primary" />
        </span>
      ) : null}
    </>
  );

  return (
    <div
      draggable={isDraggable}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        "group relative aspect-square overflow-hidden rounded-md border border-border/40",
        "transition-all",
        isBulkDeleteMode
          ? "hover:border-primary/60"
          : "hover:border-primary/40 hover:shadow-md",
        isDraggable && "cursor-grab active:cursor-grabbing",
        "animate-fade-in",
        isDragging && "opacity-50",
        isSelected && "ring-2 ring-primary"
      )}
      style={{
        animationDelay: `${String(getAnimationStaggerDelay(animationIndex))}s`,
      }}
    >
      {isDraggable ? (
        content
      ) : (
        <ImageSelectButton
          // 画像の alt はファイル名なので、読み上げには表示名を使う
          label={
            image.isSample
              ? displayName
              : `${IMAGE_LIBRARY_IMPORTED_LABEL} ${displayName}`
          }
          isSelected={isBulkDeleteMode ? isSelected : undefined}
          onClick={() => onClick(image.id)}
          className="absolute inset-0"
        >
          {content}
        </ImageSelectButton>
      )}

      {/* 削除ボタン（通常モード時、サンプル画像以外のみ） */}
      {!isBulkDeleteMode && !image.isSample && (
        <ImageDeleteButton
          isUsedInOtherProjects={isUsedInOtherProjects}
          onConfirm={() => {
            onDelete(image.id);
          }}
          className="absolute right-1 top-1 size-6"
        />
      )}
    </div>
  );
}
