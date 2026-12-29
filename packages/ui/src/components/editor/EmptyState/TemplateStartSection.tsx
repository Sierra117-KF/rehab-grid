"use client";

import {
  createEmptyStateShowAllTemplatesLabel,
  EMPTY_STATE_TEMPLATE_HEADING,
} from "@rehab-grid/core/lib/constants";
import {
  FEATURED_TEMPLATE_IDS,
  getTemplateById,
  TEMPLATES,
} from "@rehab-grid/core/lib/templates";
import { cn } from "@rehab-grid/core/lib/utils";
import { type TemplateMetadata } from "@rehab-grid/core/types";
import { TemplatePreviewImage } from "@rehab-grid/ui/components/editor/TemplatePreviewImage";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { ArrowRight, LayoutTemplate, Loader2 } from "lucide-react";
import { useId } from "react";

/** おすすめのテンプレート（ID の並び順のまま。存在しない ID はテストで検出する） */
const FEATURED_TEMPLATES: TemplateMetadata[] = FEATURED_TEMPLATE_IDS.flatMap(
  (id) => {
    const template = getTemplateById(id);
    return template !== undefined ? [template] : [];
  }
);

/**
 * TemplateStartSection の Props
 */
type TemplateStartSectionProps = {
  /** おすすめのテンプレートが選ばれたとき */
  onTemplateSelect: (templateId: string) => void;
  /** 「すべて見る」が押されたとき */
  onOpenAllTemplates: () => void;
  /** 適用中のテンプレート ID（適用中でなければ null） */
  applyingTemplateId: string | null;
  /** 操作を受け付けないか（取り込み中・テンプレート適用中） */
  disabled: boolean;
  /** モバイル表示か */
  isMobile: boolean;
};

/**
 * 空のキャンバスの「テンプレートから始める」
 *
 * @remarks
 * おすすめのテンプレートを仕上がりのサムネイル付きで並べる（デスクトップは 3 列のグリッド、
 * モバイルは続きがあるとわかるよう 1 枚半ほど見せる横スクロール）
 */
export function TemplateStartSection({
  onTemplateSelect,
  onOpenAllTemplates,
  applyingTemplateId,
  disabled,
  isMobile,
}: TemplateStartSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <h3
        id={headingId}
        className="mb-3 flex items-center gap-2 text-base font-bold tracking-tight text-foreground"
      >
        <LayoutTemplate className="size-4.5 text-primary" />
        {EMPTY_STATE_TEMPLATE_HEADING}
      </h3>

      <ul
        className={cn(
          isMobile
            ? // 画面の端まで広げて横にスクロールさせ、スナップ位置は左右の余白（px-6）に揃える。
              // 上端にフォーカスリング（ring-offset-2 + ring-2）と hover 浮き上がり分の余白を確保し、
              // 見出しとの間隔が変わらないよう同量だけ負の上マージンで相殺する
              "-mx-6 -mt-1.5 flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto px-6 pt-1.5 pb-2"
            : "grid grid-cols-2 gap-3 @[420px]:grid-cols-3"
        )}
      >
        {FEATURED_TEMPLATES.map((template) => {
          const isApplying = template.id === applyingTemplateId;
          return (
            <li
              key={template.id}
              className={cn("flex", isMobile && "w-[62%] shrink-0 snap-start")}
            >
              <button
                type="button"
                onClick={() => onTemplateSelect(template.id)}
                disabled={disabled}
                aria-busy={isApplying}
                className={cn(
                  "group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card text-left shadow-xs",
                  "transition-[translate,box-shadow,border-color] duration-200",
                  "hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                  "disabled:pointer-events-none",
                  !isApplying && "disabled:opacity-50"
                )}
              >
                <TemplatePreviewImage
                  template={template}
                  sizes={isMobile ? "60vw" : "240px"}
                  className="w-full border-b border-border/60"
                />
                <span className="flex min-h-11 flex-1 items-center px-3 py-2 text-sm font-bold leading-snug text-foreground group-hover:text-primary">
                  {template.name}
                </span>

                {isApplying ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
                    <Loader2
                      className="size-6 animate-spin text-primary"
                      data-testid="empty-state-template-spinner"
                    />
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-2 flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1 text-primary-strong hover:text-primary-strong"
          onClick={onOpenAllTemplates}
          disabled={disabled}
        >
          {createEmptyStateShowAllTemplatesLabel(TEMPLATES.length)}
          <ArrowRight className="size-3.5" />
        </Button>
      </div>
    </section>
  );
}
