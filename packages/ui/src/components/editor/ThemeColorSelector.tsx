"use client";

/**
 * テーマカラー選択コンポーネント
 *
 * プリセットの色見本と、ほかの色を選ぶカラーピッカー（「＋」）を 1 行に並べる。
 * デザイン設定の「テーマカラー」セクションとして使う。
 */

import {
  THEME_COLOR_PICKER_LABEL,
  THEME_COLOR_PRESETS,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import { Check, Plus } from "lucide-react";

/**
 * ThemeColorSelector コンポーネントの Props
 */
type ThemeColorSelectorProps = {
  /** 現在のテーマカラー（#RRGGBB） */
  value: string;
  /** テーマカラー変更ハンドラ（常に小文字の #rrggbb で呼ばれる） */
  onChange: (color: string) => void;
};

/**
 * テーマカラー選択コンポーネント
 */
export function ThemeColorSelector({ value, onChange }: ThemeColorSelectorProps) {
  const normalizedValue = value.toLowerCase();
  const isCustomColor = THEME_COLOR_PRESETS.every(
    (preset) => preset.value !== normalizedValue
  );

  return (
    // 右パネルの幅でも 1 行に収まるよう、丸は枠の幅に合わせて縮める
    <div className="flex gap-1.5">
      {THEME_COLOR_PRESETS.map((preset) => {
        const isSelected = preset.value === normalizedValue;
        return (
          <button
            key={preset.value}
            type="button"
            onClick={() => onChange(preset.value)}
            aria-pressed={isSelected}
            aria-label={preset.label}
            title={preset.label}
            className={cn(
              "flex aspect-square max-w-9 flex-1 items-center justify-center rounded-full border-2 transition-transform",
              "hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2",
              isSelected ? "border-foreground" : "border-transparent"
            )}
            style={{ backgroundColor: preset.value }}
          >
            {isSelected ? <Check className="size-4 text-white" /> : null}
          </button>
        );
      })}

      {/* ほかの色（透明にしたカラーピッカーを「＋」の丸に重ねる） */}
      <span
        className={cn(
          "relative flex aspect-square max-w-9 flex-1 items-center justify-center rounded-full border-2 transition-transform hover:scale-110",
          "has-focus-visible:ring-2 has-focus-visible:ring-orange-500 has-focus-visible:ring-offset-2",
          isCustomColor
            ? "border-foreground text-white"
            : "border-dashed border-border bg-white text-muted-foreground"
        )}
        style={isCustomColor ? { backgroundColor: normalizedValue } : undefined}
      >
        {isCustomColor ? (
          // 明るい色でも見えるよう、白い印に濃い影を付ける
          <Check className="size-4 [filter:drop-shadow(0_0_1px_black)_drop-shadow(0_0_1px_black)]" />
        ) : (
          <Plus className="size-4" />
        )}
        <input
          type="color"
          value={normalizedValue}
          onChange={(event) => onChange(event.target.value)}
          aria-label={THEME_COLOR_PICKER_LABEL}
          title={THEME_COLOR_PICKER_LABEL}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </span>
    </div>
  );
}
