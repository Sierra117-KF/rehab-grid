"use client";

import { useCanvasImages } from "@rehab-grid/core/hooks/useCanvasImages";
import { cn } from "@rehab-grid/core/lib/utils";
import { type EditorItem } from "@rehab-grid/core/types";
import Image from "next/image";
import { useMemo } from "react";

/** サムネイルに並べるカードの枚数（2×2） */
const THUMBNAIL_CELL_COUNT = 4;

/**
 * UserTemplateThumbnail の Props
 */
type UserTemplateThumbnailProps = {
  /** マイテンプレートのカード */
  items: EditorItem[];
  /** 外枠に足すクラス（大きさなど） */
  className?: string;
};

/**
 * マイテンプレートのサムネイル（最初の 4 枚のカード画像を 2×2 で並べる）
 *
 * @remarks
 * マイテンプレートは事前に仕上がりの画像を作れないため、カードの画像で中身を伝える。
 * サンプル画像は一覧用の軽量サムネイルを使う。画像の無いカードは薄い灰色の枠にする
 */
export function UserTemplateThumbnail({
  items,
  className,
}: UserTemplateThumbnailProps) {
  // 毎レンダー新しい配列を渡すと useLiveQuery の再クエリと Object URL の作り直しが続くため、メモ化する
  const previewItems = useMemo(
    () => items.slice(0, THUMBNAIL_CELL_COUNT),
    [items],
  );
  const imageUrls = useCanvasImages(previewItems, { sampleThumbnails: true });

  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid size-12 shrink-0 grid-cols-2 gap-0.5 overflow-hidden rounded-lg border border-border/60 bg-white p-0.5",
        className,
      )}
    >
      {Array.from({ length: THUMBNAIL_CELL_COUNT }, (_, index) => {
        const item = previewItems[index];
        const url =
          item === undefined ? undefined : imageUrls.get(item.imageSource);
        return (
          <span
            key={item?.id ?? `empty-${String(index)}`}
            className="relative overflow-hidden rounded-xs bg-muted/60"
          >
            {url !== undefined ? (
              <Image
                src={url}
                alt=""
                fill
                sizes="32px"
                className="object-cover"
                unoptimized
                draggable={false}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
