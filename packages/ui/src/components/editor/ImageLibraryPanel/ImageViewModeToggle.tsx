/**
 * 画像ライブラリの表示切り替えコンポーネント
 *
 * サムネイル表示と運動名の一覧表示を切り替える 2 つのアイコンボタン
 */

import {
  IMAGE_LIBRARY_VIEW_GRID,
  IMAGE_LIBRARY_VIEW_LIST,
  IMAGE_LIBRARY_VIEW_MODE_LABEL,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import { LayoutGrid, List } from "lucide-react";

/**
 * 画像ライブラリの表示方法（grid: サムネイル / list: 運動名の一覧）
 */
export type ImageLibraryViewMode = "grid" | "list";

/** 切り替えボタンの定義 */
const VIEW_MODE_OPTIONS = [
  {
    value: "grid",
    label: IMAGE_LIBRARY_VIEW_GRID,
    icon: <LayoutGrid className="size-3.5" />,
  },
  {
    value: "list",
    label: IMAGE_LIBRARY_VIEW_LIST,
    icon: <List className="size-3.5" />,
  },
] as const;

/**
 * 表示切り替えの Props
 */
type ImageViewModeToggleProps = {
  /** 現在の表示方法 */
  value: ImageLibraryViewMode;
  /** 表示方法の変更時のコールバック */
  onValueChange: (value: ImageLibraryViewMode) => void;
};

/**
 * 画像ライブラリの表示切り替えコンポーネント
 */
export function ImageViewModeToggle({
  value,
  onValueChange,
}: ImageViewModeToggleProps) {
  return (
    <div
      role="group"
      aria-label={IMAGE_LIBRARY_VIEW_MODE_LABEL}
      className="flex h-8 shrink-0 items-center rounded-md border border-input bg-white p-0.5 shadow-xs"
    >
      {VIEW_MODE_OPTIONS.map(({ value: optionValue, label, icon }) => {
        const isActive = value === optionValue;
        return (
          <button
            key={optionValue}
            type="button"
            aria-label={label}
            aria-pressed={isActive}
            title={label}
            onClick={() => {
              onValueChange(optionValue);
            }}
            className={cn(
              "flex size-6 cursor-pointer items-center justify-center rounded-sm transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {icon}
          </button>
        );
      })}
    </div>
  );
}
