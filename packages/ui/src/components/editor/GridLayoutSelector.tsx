"use client";

/**
 * グリッドレイアウト選択コンポーネント
 *
 * カードのレイアウト（1列/2列/3列/4列/スライド）をカード形式のボタンで選ぶ。
 * デザイン設定ダイアログの「レイアウト」セクションとして使う。
 */

import { LAYOUT_OPTIONS } from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import { type LayoutType } from "@rehab-grid/core/types";

/**
 * GridLayoutSelector コンポーネントの Props
 */
type GridLayoutSelectorProps = {
  /** 現在のレイアウトタイプ */
  layoutType: LayoutType;
  /** レイアウト変更ハンドラ */
  onLayoutChange: (layout: LayoutType) => void;
};

/**
 * GridLayoutCard コンポーネントの Props
 */
type GridLayoutCardProps = {
  /** レイアウトオプション */
  option: (typeof LAYOUT_OPTIONS)[number];
  /** 選択状態 */
  isSelected: boolean;
  /** クリックハンドラ */
  onClick: () => void;
};

/**
 * グリッドレイアウトカードコンポーネント
 *
 * 各レイアウトオプションを視覚的に表示するカード
 */
function GridLayoutCard({
  option,
  isSelected,
  onClick: handleClick,
}: GridLayoutCardProps) {
  const Icon = option.icon;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isSelected}
      className={cn(
        "group flex flex-col items-center gap-1 rounded-xl border-2 px-0.5 py-1.5 transition-all",
        "hover:border-orange-400/50 hover:bg-orange-50/50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2",
        isSelected
          ? "border-orange-500 bg-orange-50"
          : "border-border bg-card"
      )}
    >
      {/* アイコン */}
      <div
        className={cn(
          "flex size-9 items-center justify-center rounded-xl transition-colors",
          isSelected
            ? "bg-linear-to-br from-orange-100 to-amber-100"
            : "bg-muted group-hover:bg-orange-100/50"
        )}
      >
        <Icon
          className={cn(
            "size-5 transition-colors",
            isSelected
              ? "text-orange-600"
              : "text-muted-foreground group-hover:text-orange-500"
          )}
        />
      </div>

      {/* ラベル */}
      <span
        className={cn(
          "whitespace-nowrap text-xs font-semibold transition-colors",
          isSelected
            ? "text-orange-700"
            : "text-foreground"
        )}
      >
        {option.label}
      </span>
    </button>
  );
}

/**
 * グリッドレイアウト選択コンポーネント
 *
 * 選んだレイアウトは即座に反映する（閉じる操作は呼び出し側のダイアログが持つ）
 */
export function GridLayoutSelector({
  layoutType,
  onLayoutChange,
}: GridLayoutSelectorProps) {
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {LAYOUT_OPTIONS.map((option) => (
        <GridLayoutCard
          key={option.id}
          option={option}
          isSelected={layoutType === option.id}
          onClick={() => onLayoutChange(option.id)}
        />
      ))}
    </div>
  );
}
