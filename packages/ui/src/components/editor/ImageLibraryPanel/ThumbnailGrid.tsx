/**
 * サムネイルグリッドコンポーネント
 *
 * 画像ライブラリをサムネイルのグリッド、または運動名の一覧で表示
 * HoverCard（デスクトップ。一覧表示でもホバーで画像を確認できる）とプレースホルダーを含む
 */

import {
  ANIMATION_STAGGER_DELAY,
  IMAGE_LIBRARY_NO_MATCHES,
  MAX_ANIMATION_STAGGER_INDEX,
  PLACEHOLDER_IMAGE_COUNT,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import type { UnifiedImageRecord } from "@rehab-grid/core/types";
import { getDisplayFileName } from "@rehab-grid/core/utils/image";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@rehab-grid/ui/components/ui/hover-card";
import { ImagePlus } from "lucide-react";
import Image from "next/image";
import { memo, useCallback } from "react";

import { ImageListRow } from "./ImageListRow";
import type { ImageLibraryViewMode } from "./ImageViewModeToggle";
import { ThumbnailCard } from "./ThumbnailCard";

/**
 * ホバー拡大の開閉の待ち時間（ミリ秒）
 *
 * 開く・閉じるを同じ長さにし、隣の項目へ移ったときに 2 枚重ならず、途切れずに入れ替わるようにする
 */
const HOVER_PREVIEW_DELAY_MS = 200;

/**
 * サムネイルグリッドの Props
 */
type ThumbnailGridProps = {
  /** 画像リスト */
  images: UnifiedImageRecord[] | undefined;
  /** 表示方法（サムネイル / 運動名の一覧） */
  viewMode: ImageLibraryViewMode;
  /** サムネイルURLマップ */
  thumbnailUrls: Map<string, string>;
  /** まとめて削除モードかどうか */
  isBulkDeleteMode: boolean;
  /** 選択された画像IDのセット */
  selectedImageIds: Set<string>;
  /** 他の指導箋で使われている画像IDのセット（削除確認で警告を出す） */
  otherProjectImageIds: Set<string>;
  /** モバイルモードかどうか */
  isMobile: boolean;
  /** ドラッグ中の画像ID */
  draggingImageId: string | null;
  /** フィルター適用中かどうか */
  isFiltered: boolean;
  /** ドラッグ開始時のコールバック */
  onDragStart: (e: React.DragEvent<HTMLDivElement>, imageId: string) => void;
  /** ドラッグ終了時のコールバック */
  onDragEnd: () => void;
  /** 画像選択/解除時のコールバック */
  onToggleSelection: (imageId: string) => void;
  /** モバイルで画像が選択されたときのコールバック */
  onImageSelect?: (imageId: string) => void;
  /** 画像削除時のコールバック */
  onDelete: (imageId: string) => void;
};

/**
 * 画像 1 件分の Props
 *
 * @remarks
 * memo を効かせるため Set や Map は渡さず、その項目の値だけを渡す
 */
type ThumbnailItemProps = {
  /** 画像データ */
  image: UnifiedImageRecord;
  /** 運動名の一覧で表示するかどうか */
  isListView: boolean;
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
  /** アニメーションインデックス（サムネイル表示でのみ使う） */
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
 * 画像 1 件分（一覧の行 / サムネイルカード + デスクトップのホバー拡大）
 *
 * 検索・ドラッグ・選択のときに、変化のない項目の再描画を省く
 */
const ThumbnailItem = memo(function ThumbnailItemImpl({
  image,
  isListView,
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
}: ThumbnailItemProps) {
  // ホバー拡大はセルより大きく表示するため、サンプル画像は軽量サムネイルではなく元画像を使う
  const previewUrl =
    image.isSample && image.path !== undefined ? image.path : thumbnailUrl;
  const displayName = getDisplayFileName(image.fileName);

  // 一覧表示の行 / サムネイルカード
  const itemElement = isListView ? (
    <ImageListRow
      image={image}
      displayName={displayName}
      isBulkDeleteMode={isBulkDeleteMode}
      isSelected={isSelected}
      isUsedInOtherProjects={isUsedInOtherProjects}
      isMobile={isMobile}
      isDragging={isDragging}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      onDelete={onDelete}
    />
  ) : (
    <ThumbnailCard
      image={image}
      displayName={displayName}
      thumbnailUrl={thumbnailUrl}
      isBulkDeleteMode={isBulkDeleteMode}
      isSelected={isSelected}
      isUsedInOtherProjects={isUsedInOtherProjects}
      isMobile={isMobile}
      isDragging={isDragging}
      animationIndex={animationIndex}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      onDelete={onDelete}
    />
  );

  // モバイル: HoverCardを使用しない（passive event listenerエラー回避）
  if (isMobile) {
    return <div>{itemElement}</div>;
  }

  // デスクトップ: HoverCardでラップ
  return (
    <HoverCard
      openDelay={HOVER_PREVIEW_DELAY_MS}
      closeDelay={HOVER_PREVIEW_DELAY_MS}
    >
      <HoverCardTrigger asChild>
        <div>{itemElement}</div>
      </HoverCardTrigger>
      {/* 拡大画像は隣の項目に重なるため、ポインタを素通しにして隣のホバーを妨げない（外側の要素は globals.css） */}
      <HoverCardContent
        side="right"
        align="center"
        className="pointer-events-none w-44 p-2"
      >
        <div className="space-y-2">
          {previewUrl !== undefined ? (
            <div className="relative size-40">
              <Image
                src={previewUrl}
                alt={displayName}
                fill
                sizes="160px"
                className="pointer-events-none object-contain"
                unoptimized
                draggable={false}
              />
            </div>
          ) : (
            <div className="flex size-40 items-center justify-center bg-muted/30">
              <ImagePlus className="size-8 text-muted-foreground/30" />
            </div>
          )}
          <p className="break-words text-center text-sm leading-snug text-muted-foreground">
            {displayName}
          </p>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
});
ThumbnailItem.displayName = "ThumbnailItem";

/**
 * サムネイルグリッドコンポーネント
 */
export const ThumbnailGrid = memo(function ThumbnailGridImpl({
  images,
  viewMode,
  thumbnailUrls,
  isBulkDeleteMode,
  selectedImageIds,
  otherProjectImageIds,
  isMobile,
  draggingImageId,
  isFiltered,
  onDragStart,
  onDragEnd,
  onToggleSelection,
  onImageSelect,
  onDelete,
}: ThumbnailGridProps) {
  const imageCount = images?.length ?? 0;
  const isListView = viewMode === "list";

  /**
   * サムネイルカードのクリックハンドラ
   *
   * モードに応じて適切なコールバックを呼び出す。
   * デスクトップの通常モードでは誤操作を避けるためクリックでは何もしない（配置は D&D で行う）
   */
  const handleCardClick = useCallback(
    (imageId: string) => {
      if (isBulkDeleteMode) {
        onToggleSelection(imageId);
      } else if (isMobile) {
        onImageSelect?.(imageId);
      }
    },
    [isBulkDeleteMode, isMobile, onToggleSelection, onImageSelect]
  );

  /**
   * サムネイルグリッドのコンテンツをレンダリング
   *
   * 画像の有無とフィルター状態に応じて適切なUIを返す
   */
  const renderThumbnails = () => {
    // 画像がある場合: サムネイルカードをレンダリング
    if (images && images.length > 0) {
      return images.map((image, i) => (
        <ThumbnailItem
          key={image.id}
          image={image}
          isListView={isListView}
          thumbnailUrl={thumbnailUrls.get(image.id)}
          isBulkDeleteMode={isBulkDeleteMode}
          isSelected={selectedImageIds.has(image.id)}
          isUsedInOtherProjects={otherProjectImageIds.has(image.id)}
          isMobile={isMobile}
          isDragging={draggingImageId === image.id}
          // 位置が変わっても見た目が同じ項目は再描画させない
          // （一覧表示では使わず、サムネイル表示でも遅延は途中で頭打ちになる）
          animationIndex={
            isListView ? 0 : Math.min(i, MAX_ANIMATION_STAGGER_INDEX)
          }
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onClick={handleCardClick}
          onDelete={onDelete}
        />
      ));
    }

    // フィルター適用時で該当画像がない場合: 何も表示しない（メッセージは別途表示）
    // 一覧表示ではプレースホルダー（正方形の枠）を出さない
    if (isFiltered || isListView) {
      return null;
    }

    // 画像がない場合: プレースホルダーを表示
    return Array.from({ length: PLACEHOLDER_IMAGE_COUNT }).map((_, i) => (
      <div
        key={`placeholder-${String(i)}`}
        role="presentation"
        className={cn(
          "aspect-square rounded-md border border-border/40 bg-muted/30",
          "flex items-center justify-center",
          "transition-all hover:border-primary/40 hover:bg-muted/50",
          "animate-fade-in"
        )}
        style={{
          animationDelay: `${String(i * ANIMATION_STAGGER_DELAY)}s`,
        }}
      >
        <ImagePlus className="size-4 text-muted-foreground/30" />
      </div>
    ));
  };

  return (
    <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
      {/* 一覧表示: 1列 / サムネイル表示: モバイル 2列、デスクトップ 3列 */}
      <div
        role={isListView ? "list" : undefined}
        className={cn(
          isListView
            ? cn("flex flex-col", isMobile ? "gap-0.5" : "gap-px")
            : cn("grid gap-2", isMobile ? "grid-cols-2" : "grid-cols-3")
        )}
      >
        {renderThumbnails()}
      </div>

      {/* フィルター適用時に該当画像がない場合のメッセージ */}
      {isFiltered && imageCount === 0 ? (
        <p className="text-center text-xs text-muted-foreground">
          {IMAGE_LIBRARY_NO_MATCHES}
        </p>
      ) : null}
    </div>
  );
});
ThumbnailGrid.displayName = "ThumbnailGrid";
