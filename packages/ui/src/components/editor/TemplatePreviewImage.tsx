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
  /** 外枠に足すクラス（大きさ・角丸など） */
  className?: string;
};

/**
 * 公式テンプレートの仕上がりサムネイル（4:3）
 *
 * @remarks
 * 画像は `scripts/generate-template-previews.mjs` で事前に作った `preview.webp`。
 * 読み込めないとき（オフラインでまだキャッシュに無いときなど）はテンプレートのアイコンを出す
 */
export function TemplatePreviewImage({
  template,
  sizes,
  className,
}: TemplatePreviewImageProps) {
  const src = getTemplatePreviewPath(template);
  // 読み込みに失敗した src（src が変われば自然に再挑戦する）
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div
      className={cn(
        "relative aspect-4/3 shrink-0 overflow-hidden bg-muted/40",
        className,
      )}
    >
      {failedSrc === src ? (
        <div
          className={cn(
            "flex size-full items-center justify-center",
            "bg-linear-to-br from-orange-100 to-amber-100",
            "dark:from-orange-900/40 dark:to-amber-900/40",
          )}
        >
          <LayoutTemplate className="size-6 text-orange-600 dark:text-orange-400" />
        </div>
      ) : (
        <Image
          src={src}
          alt={createTemplatePreviewAlt(template.name)}
          fill
          sizes={sizes}
          className="object-cover object-top"
          unoptimized
          draggable={false}
          loading="lazy"
          onError={() => {
            setFailedSrc(src);
          }}
        />
      )}
    </div>
  );
}
