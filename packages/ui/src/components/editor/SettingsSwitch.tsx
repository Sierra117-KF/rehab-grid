"use client";

/**
 * ON/OFF を切り替える設定 1 行（左に名前、右にスイッチ）
 *
 * デザイン設定ダイアログで使う。切り替えた時点で反映する。
 */

import { cn } from "@rehab-grid/core/lib/utils";
import { useId } from "react";

/**
 * SettingsSwitch コンポーネントの Props
 */
type SettingsSwitchProps = {
  /** 設定の名前 */
  label: string;
  /** 名前の下に出す補足 */
  description?: string;
  /** ON かどうか */
  checked: boolean;
  /** 切り替えたときのハンドラ */
  onCheckedChange: (checked: boolean) => void;
  /** スイッチの ref（ダイアログを開いたときにフォーカスするために使う） */
  ref?: React.Ref<HTMLButtonElement>;
};

/**
 * ON/OFF を切り替える設定 1 行
 */
export function SettingsSwitch({
  label,
  description,
  checked,
  onCheckedChange,
  ref,
}: SettingsSwitchProps) {
  const switchId = useId();
  const descriptionId = useId();

  return (
    <div className="flex min-h-9 items-center justify-between gap-3">
      <div>
        <label htmlFor={switchId} className="cursor-pointer text-sm">
          {label}
        </label>
        {description !== undefined ? (
          <p id={descriptionId} className="text-xs text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <button
        ref={ref}
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description === undefined ? undefined : descriptionId}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2",
          checked ? "bg-primary" : "bg-zinc-500"
        )}
      >
        <span
          className={cn(
            "size-5 rounded-full bg-white shadow-sm transition-transform",
            checked && "translate-x-5"
          )}
        />
      </button>
    </div>
  );
}
