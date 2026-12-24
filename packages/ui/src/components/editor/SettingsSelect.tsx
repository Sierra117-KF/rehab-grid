"use client";

/**
 * 選択肢から 1 つを選ぶ設定 1 行（左に名前、右にドロップダウン）
 *
 * デザイン設定ダイアログで使う。選んだ時点で反映する。
 */

import { useId } from "react";

/**
 * SettingsSelect コンポーネントの Props
 */
type SettingsSelectProps<T extends string> = {
  /** 設定の名前 */
  label: string;
  /** 選択肢 */
  options: readonly { value: T; label: string }[];
  /** 選択中の値 */
  value: T;
  /** 値が選ばれたときのハンドラ */
  onChange: (value: T) => void;
};

/**
 * 選択肢から 1 つを選ぶ設定 1 行
 */
export function SettingsSelect<T extends string>({
  label,
  options,
  value,
  onChange,
}: SettingsSelectProps<T>) {
  const selectId = useId();

  /**
   * 選ばれた値を選択肢の中から探して渡す（select の値は string のため）
   */
  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = options.find(
      (option) => option.value === event.target.value
    );
    if (selected) onChange(selected.value);
  };

  return (
    <div className="flex min-h-8 items-center justify-between gap-3">
      <label htmlFor={selectId} className="text-sm">
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={handleChange}
        className="h-8 w-36 cursor-pointer rounded-lg border border-input bg-white px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
