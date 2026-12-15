"use client";

import { createTemplatePreviewAlt } from "@rehab-grid/core/lib/constants";
import { getTemplatePreviewPath } from "@rehab-grid/core/lib/templates";
import { cn } from "@rehab-grid/core/lib/utils";
import { type TemplateMetadata } from "@rehab-grid/core/types";
import { LayoutTemplate } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

/**
 * TemplatePreviewImage の Props
 */
type TemplatePreviewImageProps = {
  /** 公式テンプレートのメタデータ */
  template: TemplateMetadata;
  /** 表示の大きさ（`next/image` の sizes） */
  sizes: string;
  /** 台紙を付けず画像だけを出すか（確認画面などの小さな表示用。台紙の余白で中身が小さくなりすぎるため） */
  plain?: boolean;
  /** 外枠に足すクラス（大きさ・角丸など） */
  className?: string;
};

/**
 * 公式テンプレートの仕上がりサムネイル（4:3）
 *
 * @remarks
 * 画像は `scripts/generate-template-previews.mjs` で事前に作った `preview.webp`（4:3）。
 * 一覧ではグレーの台紙に用紙を載せた見た目にして、カード側の文字（テンプレート名など）と画像の中身を見分けやすくする。
 * 用紙は台紙の下端からはみ出させるため画像より縦長になる。画像は幅に合わせて上詰めで収め（左右を切らない）、
 * 用紙の下に残る余白と途中で切れる 2 段目のカードは、台紙の色へ溶かして目立たせない。
 * 読み込めないとき（オフラインでまだキャッシュに無いときなど）はテンプレートのアイコンを出す
 */
export function TemplatePreviewImage({
  template,
  sizes,
  plain = false,
  className,
}: TemplatePreviewImageProps) {
  const src = getTemplatePreviewPath(template);
  // 読み込みに失敗した src（src が変われば自然に再挑戦する）
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const image = (
    <Image
      src={src}
      alt={createTemplatePreviewAlt(template.name)}
      fill
      sizes={sizes}
      className="object-contain object-top"
      unoptimized
      draggable={false}
      loading="lazy"
      onError={() => {
        setFailedSrc(src);
      }}
    />
  );

  return (
    <div
      className={cn(
        "relative aspect-4/3 shrink-0 overflow-hidden",
        plain ? "bg-muted/40" : "bg-zinc-200",
        className,
      )}
    >
      {failedSrc === src ? (
        <div className="flex size-full items-center justify-center bg-linear-to-br from-orange-100 to-amber-100">
          <LayoutTemplate className="size-6 text-orange-600" />
        </div>
      ) : plain ? (
        image
      ) : (
        <>
          {/* 台紙に載せた用紙（下端は台紙の外へはみ出す） */}
          <div className="absolute inset-x-[9%] top-[8%] -bottom-px overflow-hidden rounded-t-[3px] bg-white shadow-[0_1px_3px_rgb(0_0_0/0.12),0_4px_12px_rgb(0_0_0/0.08)]">
            {image}
          </div>
          {/* 用紙の下側を台紙の色へ溶かす */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-zinc-200 to-transparent" />
        </>
      )}
    </div>
  );
}
