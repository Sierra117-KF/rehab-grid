/**
 * 画像一覧の行コンポーネント
 *
 * 画像ライブラリを「運動名の一覧」で表示するときの 1 行。
 * 姿勢ラベル + 運動名を表示し、サムネイルと同じくドラッグ・選択・削除に対応する
 */

import {
  IMAGE_LIBRARY_IMPORTED_LABEL,
  type ImagePostureCategoryValue,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import type { UnifiedImageRecord } from "@rehab-grid/core/types";
import { findImagePostureCategory } from "@rehab-grid/core/utils/image";
import { CheckCircle } from "lucide-react";

import { ImageDeleteButton } from "./ImageDeleteButton";

/** 姿勢ラベルの配色（すべて表示のときに姿勢を色でも見分けられるようにする） */
const POSTURE_LABEL_CLASSES: Record<ImagePostureCategoryValue, string> = {
  standing: "bg-sky-100 text-sky-700",
  sitting: "bg-amber-100 text-amber-700",
  lying: "bg-violet-100 text-violet-700",
};

/** 姿勢が判別できない画像（取り込み画像など）のラベル配色 */
const OTHER_LABEL_CLASS = "bg-muted text-muted-foreground";

/**
 * 画像一覧の行の Props
 */
type ImageListRowProps = {
  /** 画像データ */
  image: UnifiedImageRecord;
  /** 接頭辞・番号・拡張子を除いた表示名 */
  displayName: string;
  /** まとめて削除モードかどうか */
  isBulkDeleteMode: boolean;
  /** 選択状態かどうか */
  isSelected: boolean;
  /** 他の指導箋でも使われているか（削除確認で警告を出す） */
  isUsedInOtherProjects: boolean;
  /** モバイルモードかどうか */
  isMobile: boolean;
  /** ドラッグ中の画像ID */
  draggingImageId: string | null;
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
 * 画像一覧の行コンポーネント
 */
export function ImageListRow({
  image,
  displayName,
  isBulkDeleteMode,
  isSelected,
  isUsedInOtherProjects,
  isMobile,
  draggingImageId,
  onDragStart,
  onDragEnd,
  onClick,
  onDelete,
}: ImageListRowProps) {
  const posture = findImagePostureCategory(image.fileName);
  const isDraggable = !isBulkDeleteMode && !isMobile;

  /**
   * 行のクリックハンドラ
   *
   * @remarks
   * 削除確認ダイアログはポータルに描画されるが、React の合成イベントはポータル越しにも
   * この行へ伝播する。ダイアログ内のクリックで選択の切り替えなどが起きないよう、
   * DOM 上で行内にある要素のクリックだけを扱う（ThumbnailCard と同じ理由）。
   */
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) {
      return;
    }
    onClick(image.id);
  };

  /**
   * ドラッグ開始ハンドラ
   */
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    if (isDraggable) {
      onDragStart(e, image.id);
    }
  };

  return (
    <div
      role="listitem"
      draggable={isDraggable}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      onClick={handleClick}
      className={cn(
        "group flex items-center gap-2 rounded-md border border-transparent transition-colors",
        // モバイルでは指でタップしやすい行高と文字サイズを確保する
        isMobile ? "px-2 py-2 text-sm" : "px-1.5 py-0.5 text-xs",
        isDraggable
          ? "cursor-grab hover:border-primary/40 hover:bg-primary/5 active:cursor-grabbing"
          : "cursor-pointer hover:bg-muted/60",
        draggingImageId === image.id && "opacity-50",
        isSelected && "border-primary bg-primary/10"
      )}
    >
      <span
        className={cn(
          "shrink-0 rounded px-1 text-center font-medium leading-4",
          isMobile ? "w-9 py-0.5 text-[11px]" : "w-8 py-px text-[10px]",
          posture ? POSTURE_LABEL_CLASSES[posture.value] : OTHER_LABEL_CLASS
        )}
      >
        {posture?.label ?? IMAGE_LIBRARY_IMPORTED_LABEL}
      </span>
      <span className="min-w-0 flex-1 truncate leading-5">{displayName}</span>

      {/* 選択マーク（削除モード時） */}
      {isBulkDeleteMode && isSelected ? (
        <CheckCircle className="size-4 shrink-0 text-primary" />
      ) : null}

      {/* 削除ボタン（通常モード時、サンプル画像以外のみ） */}
      {!isBulkDeleteMode && !image.isSample && (
        <ImageDeleteButton
          isUsedInOtherProjects={isUsedInOtherProjects}
          onConfirm={() => {
            onDelete(image.id);
          }}
          className="size-5 shrink-0"
        />
      )}
    </div>
  );
}
