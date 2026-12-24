"use client";

/**
 * 選択肢ボタングループコンポーネント
 *
 * 用紙の向き・文字の大きさなど、少数の選択肢から 1 つを選ぶ設定に使う（デザイン設定ダイアログ用）。
 * 1 つの帯の中に選択肢を等幅で並べ、選んだ値は即座に反映する。
 */

import { cn } from "@rehab-grid/core/lib/utils";

/**
 * 選択肢 1 件
 */
type Option<T extends string> = {
  /** 値 */
  value: T;
  /** 表示ラベル */
  label: string;
  /** ラベルの前に出す見本（支援技術には読ませない） */
  sample?: React.ReactNode;
  /** 選べないかどうか */
  disabled?: boolean;
};

/**
 * OptionButtonGroup コンポーネントの Props
 */
type OptionButtonGroupProps<T extends string> = {
  /** 選択肢 */
  options: readonly Option<T>[];
  /** 選択中の値 */
  value: T;
  /** 値が選ばれたときのハンドラ */
  onChange: (value: T) => void;
  /** グループの見出し要素の ID（aria-labelledby） */
  labelledBy: string;
};

/**
 * 選択肢ボタングループコンポーネント
 *
 * @remarks
 * 選択状態は aria-pressed で示す（グリッド列数・テーマカラーのボタンと同じ方式）
 */
export function OptionButtonGroup<T extends string>({
  options,
  value,
  onChange,
  labelledBy,
}: OptionButtonGroupProps<T>) {
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className="flex gap-0.5 rounded-lg bg-zinc-300 p-1"
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={isSelected}
            disabled={option.disabled}
            className={cn(
              "flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-sm transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500",
              "disabled:cursor-not-allowed disabled:opacity-40",
              isSelected
                ? "bg-white font-semibold text-orange-700 shadow-sm"
                : "text-foreground hover:enabled:bg-white/50"
            )}
          >
            {option.sample !== undefined ? (
              <span aria-hidden="true">{option.sample}</span>
            ) : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
