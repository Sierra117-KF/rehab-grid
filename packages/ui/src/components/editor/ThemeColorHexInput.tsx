"use client";

/**
 * テーマカラーのカラーコード（#RRGGBB）入力欄
 *
 * 施設の指定色などを正確に入れるための欄。デザイン設定ダイアログの「くわしい設定」で使う。
 */

import {
  THEME_COLOR_HEX_INVALID_MESSAGE,
  THEME_COLOR_HEX_LABEL,
  THEME_COLOR_PATTERN,
} from "@rehab-grid/core/lib/constants";
import { Input } from "@rehab-grid/ui/components/wrapped/Input";
import { useId, useState } from "react";

/**
 * ThemeColorHexInput コンポーネントの Props
 */
type ThemeColorHexInputProps = {
  /** 現在のテーマカラー（#RRGGBB） */
  value: string;
  /** テーマカラー変更ハンドラ（常に小文字の #rrggbb で呼ばれる） */
  onChange: (color: string) => void;
};

/**
 * テーマカラーのカラーコード入力欄
 *
 * @remarks
 * 入力途中の不正な値は反映せず、フォーカスが外れたら現在の色に戻す。
 */
export function ThemeColorHexInput({
  value,
  onChange,
}: ThemeColorHexInputProps) {
  const inputId = useId();
  const errorId = useId();
  const normalizedValue = value.toLowerCase();

  // 入力途中の値（不正な値も保持する）
  const [draft, setDraft] = useState(normalizedValue);
  // 外部（色見本・ピッカー・Undo）で色が変わったら入力欄も追従させる。
  // useEffect ではなく、レンダー中に前回の値と比べて更新する
  const [prevValue, setPrevValue] = useState(normalizedValue);
  if (normalizedValue !== prevValue) {
    setPrevValue(normalizedValue);
    setDraft(normalizedValue);
  }

  const isDraftValid = THEME_COLOR_PATTERN.test(draft);

  /**
   * 入力欄の変更（正しい形式になった時点で反映する）
   */
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value.trim();
    setDraft(next);
    if (THEME_COLOR_PATTERN.test(next)) {
      onChange(next.toLowerCase());
    }
  };

  /**
   * フォーカスが外れたとき、不正な値なら現在の色に戻す
   */
  const handleBlur = () => {
    if (!isDraftValid) setDraft(normalizedValue);
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <label htmlFor={inputId} className="text-sm font-semibold">
          {THEME_COLOR_HEX_LABEL}
        </label>
        <Input
          id={inputId}
          value={draft}
          onChange={handleChange}
          onBlur={handleBlur}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          placeholder="#3b82f6"
          aria-invalid={!isDraftValid}
          aria-describedby={isDraftValid ? undefined : errorId}
          className="h-9 w-36 font-mono"
        />
      </div>
      {isDraftValid ? null : (
        <p id={errorId} className="text-xs text-destructive">
          {THEME_COLOR_HEX_INVALID_MESSAGE}
        </p>
      )}
    </div>
  );
}
