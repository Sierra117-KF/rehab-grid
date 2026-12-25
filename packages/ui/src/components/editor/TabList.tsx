"use client";

/**
 * タブの切り替えボタンを並べるコンポーネント
 *
 * テンプレート選択（公式 / マイテンプレート）と右パネル（カードの編集 / デザイン設定）で使う。
 * 中身の表示は呼び出し側が `role="tabpanel"` の要素で行う。
 */

import { cn } from "@rehab-grid/core/lib/utils";

/**
 * TabList コンポーネントの Props
 */
type TabListProps<T extends string> = {
  /** タブ全体の名前（支援技術向け） */
  label: string;
  /** タブの一覧（表示順） */
  tabs: readonly { value: T; label: string }[];
  /** 開いているタブ */
  value: T;
  /** タブが押されたときのハンドラ */
  onChange: (value: T) => void;
};

/**
 * タブの切り替えボタンを並べるコンポーネント
 */
export function TabList<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: TabListProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-muted p-1"
    >
      {tabs.map((tab) => {
        const isSelected = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(tab.value)}
            className={cn(
              "rounded-md border px-3 py-1.5 text-sm transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500",
              isSelected
                ? "border-orange-500 bg-orange-50 font-semibold text-orange-700"
                : "border-transparent font-medium text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
