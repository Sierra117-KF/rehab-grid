"use client";

/**
 * 2分割モーダル用の取り込み画像ピッカー
 *
 * IndexedDB に保存されている取り込み画像を新しい順で一覧表示し、
 * 指定したコマ（左または右）に入れる画像を選ぶ。
 */

import { useObjectUrls } from "@rehab-grid/core/hooks/useObjectUrls";
import {
  EDITED_IMAGE_FALLBACK_NAME,
  TWO_PANEL_PICKER_BACK_LABEL,
  TWO_PANEL_PICKER_EMPTY_MESSAGE,
  TWO_PANEL_PICKER_TITLE_LEFT,
  TWO_PANEL_PICKER_TITLE_RIGHT,
} from "@rehab-grid/core/lib/constants";
import { db } from "@rehab-grid/core/lib/db";
import { getDisplayFileName } from "@rehab-grid/core/utils/image";
import type { TwoPanelSide } from "@rehab-grid/core/utils/twoPanelImage";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, ImagePlus } from "lucide-react";
import Image from "next/image";

/**
 * TwoPanelImagePicker の Props
 */
type TwoPanelImagePickerProps = {
  /** どちらのコマの画像を選んでいるか（見出しに使う） */
  side: TwoPanelSide;
  /** 画像を選んだとき（画像ID） */
  onSelect: (imageId: string) => void;
  /** 編集画面へ戻る */
  onBack: () => void;
};

/**
 * 2分割モーダル内で取り込み画像を選ぶピッカー
 */
export function TwoPanelImagePicker({
  side,
  onSelect,
  onBack,
}: TwoPanelImagePickerProps) {
  const images = useLiveQuery(
    async () => db.images.orderBy("createdAt").reverse().toArray(),
    []
  );
  const thumbnailUrls = useObjectUrls(images);

  const heading =
    side === "left"
      ? TWO_PANEL_PICKER_TITLE_LEFT
      : TWO_PANEL_PICKER_TITLE_RIGHT;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={onBack}
        >
          <ArrowLeft className="size-4" />
          {TWO_PANEL_PICKER_BACK_LABEL}
        </Button>
        <h3 className="text-sm font-semibold">{heading}</h3>
      </div>

      {images === undefined ? null : images.length === 0 ? (
        <div className="flex min-h-40 items-center justify-center rounded-lg border border-dashed bg-muted/30 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            {TWO_PANEL_PICKER_EMPTY_MESSAGE}
          </p>
        </div>
      ) : (
        <div className="grid max-h-[50dvh] grid-cols-3 gap-2 overflow-y-auto p-0.5 sm:grid-cols-4">
          {images.map((image) => {
            const rawName = getDisplayFileName(image.fileName ?? "").trim();
            const displayName =
              rawName !== "" ? rawName : EDITED_IMAGE_FALLBACK_NAME;
            const url = thumbnailUrls.get(image.id);

            return (
              <button
                key={image.id}
                type="button"
                aria-label={displayName}
                onClick={() => onSelect(image.id)}
                className="flex flex-col items-center gap-1 rounded-md border border-border/60 bg-white p-1.5 text-left transition-colors hover:border-primary/60 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded bg-muted/30">
                  {url !== undefined ? (
                    <Image
                      src={url}
                      alt={displayName}
                      fill
                      sizes="(max-width: 640px) 30vw, 180px"
                      className="pointer-events-none object-contain"
                      unoptimized
                      draggable={false}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <ImagePlus className="size-4 text-muted-foreground/30" />
                    </div>
                  )}
                </div>
                <span className="w-full truncate text-center text-xs text-muted-foreground">
                  {displayName}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
