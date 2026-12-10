"use client";

import {
  BUTTON_ADD_CARD,
  EMPTY_STATE_BLANK_LABEL,
  EMPTY_STATE_DESCRIPTION,
  EMPTY_STATE_OR_LABEL,
  EMPTY_STATE_TITLE,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { Plus } from "lucide-react";

import { PhotoStartSection } from "./PhotoStartSection";
import { TemplateStartSection } from "./TemplateStartSection";

/**
 * EditorEmptyState の Props
 */
export type EditorEmptyStateProps = {
  /** 写真が選ばれたとき（ファイル選択・カメラ） */
  onFilesSelected: (files: File[]) => void;
  /** 写真の取り込み中か */
  isUploading: boolean;
  /** おすすめのテンプレートが選ばれたとき */
  onTemplateSelect: (templateId: string) => void;
  /** 「すべて見る」が押されたとき */
  onOpenAllTemplates: () => void;
  /** 「カードを追加」（白紙から始める）が押されたとき */
  onAddBlankCard: () => void;
  /** 適用中のテンプレート ID（適用中でなければ null。全ボタン無効化＋該当ボタンにスピナーを出す） */
  applyingTemplateId: string | null;
  /** モバイル表示か（省略時は false） */
  isMobile?: boolean;
};

/**
 * 空のキャンバスに出す、最初の 1 枚までの入口
 *
 * @remarks
 * 「写真から始める」「テンプレートから始める」「白紙から始める」の 3 つを並べる。
 * 写真の取り込み中・テンプレートの適用中は、競合しないようすべての操作を無効にする。
 * キャンバスはストアを読まないため、`TrainingPage` で組み立てて Canvas の `emptyState` に渡す
 */
export function EditorEmptyState({
  onFilesSelected,
  isUploading,
  onTemplateSelect,
  onOpenAllTemplates,
  onAddBlankCard,
  applyingTemplateId,
  isMobile = false,
}: EditorEmptyStateProps) {
  const isBusy = isUploading || applyingTemplateId !== null;

  return (
    <div
      data-testid="editor-empty-state"
      className={cn(
        "@container mx-auto flex w-full max-w-3xl flex-col",
        isMobile ? "gap-6 pb-4" : "gap-7 py-4"
      )}
    >
      <header className="animate-fade-up text-center">
        <h2
          className={cn(
            "text-balance font-black tracking-tight text-foreground",
            isMobile ? "text-xl" : "text-2xl @xl:text-3xl"
          )}
        >
          {EMPTY_STATE_TITLE}
        </h2>
        <p className="mt-2 text-balance text-sm text-muted-foreground">
          {EMPTY_STATE_DESCRIPTION}
        </p>
      </header>

      <div className="animate-fade-up animate-fade-up-delay-1">
        <PhotoStartSection
          onFilesSelected={onFilesSelected}
          isUploading={isUploading}
          disabled={isBusy}
          isMobile={isMobile}
        />
      </div>

      {/* 区切り */}
      <div
        aria-hidden="true"
        className="animate-fade-up animate-fade-up-delay-2 flex items-center gap-3 text-xs font-medium text-muted-foreground/70"
      >
        <span className="h-px flex-1 bg-border" />
        {EMPTY_STATE_OR_LABEL}
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="animate-fade-up animate-fade-up-delay-2">
        <TemplateStartSection
          onTemplateSelect={onTemplateSelect}
          onOpenAllTemplates={onOpenAllTemplates}
          applyingTemplateId={applyingTemplateId}
          disabled={isBusy}
          isMobile={isMobile}
        />
      </div>

      <div className="animate-fade-up animate-fade-up-delay-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-t border-dashed border-border pt-5">
        <span className="text-sm text-muted-foreground">
          {EMPTY_STATE_BLANK_LABEL}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 bg-card"
          onClick={onAddBlankCard}
          disabled={isBusy}
        >
          <Plus className="size-4" />
          {BUTTON_ADD_CARD}
        </Button>
      </div>
    </div>
  );
}
