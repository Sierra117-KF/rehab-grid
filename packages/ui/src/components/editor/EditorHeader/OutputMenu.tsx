"use client";

import {
  OUTPUT_MENU_LABEL,
  OUTPUT_MENU_TOOLTIP,
  OUTPUT_PDF_DOWNLOAD_LABEL,
  OUTPUT_PDF_PREVIEW_LABEL,
  OUTPUT_PPTX_DOWNLOAD_DESCRIPTION,
  OUTPUT_PPTX_DOWNLOAD_LABEL,
  PDF_GENERATING_SHORT,
} from "@rehab-grid/core/lib/constants";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@rehab-grid/ui/components/wrapped/DropdownMenu";
import {
  ChevronDown,
  Download,
  Eye,
  FileDown,
  Loader2,
  Presentation,
} from "lucide-react";
import { useId } from "react";

/**
 * OutputMenuコンポーネントのProps
 */
export type OutputMenuProps = {
  /** PDF をプレビューする */
  onPreview: () => void;
  /** PDF をダウンロードする */
  onDownload: () => void;
  /** PowerPoint（.pptx）をダウンロードする */
  onDownloadPptx: () => void;
  /** PDF・PowerPoint のいずれかを生成中かどうか（生成中は二重実行を防ぐため無効化する） */
  isGenerating: boolean;
  disabled: boolean;
  /** モバイル・タブレット環境かどうか（trueの場合プレビューを非表示） */
  isMobile?: boolean;
};

/**
 * 出力メニューコンポーネント
 *
 * 完成した指導箋を PDF（プレビュー・ダウンロード）と PowerPoint（.pptx）で
 * 手元に保存するためのドロップダウンメニューを提供する。
 * アプリ用データの保存（JSON / ZIP / バックアップ）は「書き出し」メニューが担う。
 */
export function OutputMenu({
  onPreview: handlePreview,
  onDownload: handleDownload,
  onDownloadPptx: handleDownloadPptx,
  isGenerating,
  disabled,
  isMobile = false,
}: OutputMenuProps) {
  // 補足テキストをアクセシブルネームに連結させず、説明として読み上げさせるための ID
  const pptxDescriptionId = useId();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="default"
          size="sm"
          className="group gap-1.5"
          disabled={disabled || isGenerating}
          // 表示中のラベル（ダウンロード）を先頭に含める（WCAG 2.5.3 Label in Name）
          title={isGenerating ? PDF_GENERATING_SHORT : OUTPUT_MENU_TOOLTIP}
          aria-label={isGenerating ? PDF_GENERATING_SHORT : OUTPUT_MENU_TOOLTIP}
        >
          {isGenerating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FileDown className="size-4" />
          )}
          <span className="hidden desktop:inline">
            {isGenerating ? PDF_GENERATING_SHORT : OUTPUT_MENU_LABEL}
          </span>
          <ChevronDown
            className="size-3.5 opacity-80 transition-transform duration-200 group-data-[state=open]:rotate-180"
            aria-hidden="true"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[70] w-64">
        {/* モバイル・タブレットではプレビュー非対応（iframeでPDF表示不可のため） */}
        {!isMobile && (
          <DropdownMenuItem onClick={handlePreview} disabled={isGenerating}>
            <Eye className="mr-2 size-4 text-sky-500" />
            <span>{OUTPUT_PDF_PREVIEW_LABEL}</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={handleDownload} disabled={isGenerating}>
          <Download className="mr-2 size-4 text-amber-500" />
          <span>{OUTPUT_PDF_DOWNLOAD_LABEL}</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleDownloadPptx}
          disabled={isGenerating}
          className="items-start"
          aria-label={OUTPUT_PPTX_DOWNLOAD_LABEL}
          aria-describedby={pptxDescriptionId}
        >
          <Presentation className="mr-2 mt-0.5 size-4 text-orange-500" />
          <span className="flex flex-col">
            <span>{OUTPUT_PPTX_DOWNLOAD_LABEL}</span>
            <span
              id={pptxDescriptionId}
              className="text-xs text-muted-foreground"
            >
              {OUTPUT_PPTX_DOWNLOAD_DESCRIPTION}
            </span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
