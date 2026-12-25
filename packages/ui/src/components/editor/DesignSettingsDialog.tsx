"use client";

/**
 * デザイン設定ダイアログコンポーネント
 *
 * デザイン設定の本文（DesignSettingsForm）をダイアログで開く。常に見える右パネルがないモバイルで使う。
 * 設定は選んだ時点で反映し、ダイアログは「閉じる」で閉じる。
 */

import {
  BUTTON_CLOSE,
  DESIGN_SETTINGS_DESCRIPTION,
  DESIGN_SETTINGS_LABEL,
} from "@rehab-grid/core/lib/constants";
import { type DesignSettingsSection } from "@rehab-grid/core/types";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@rehab-grid/ui/components/wrapped/Dialog";
import { useRef } from "react";

import {
  DesignSettingsForm,
  type DesignSettingsFormProps,
} from "./DesignSettingsForm";

/**
 * DesignSettingsDialog コンポーネントの Props
 */
type DesignSettingsDialogProps = Pick<
  DesignSettingsFormProps,
  "settings" | "onSettingsChange"
> & {
  /** ダイアログの開閉状態 */
  open: boolean;
  /** 開閉状態変更ハンドラ */
  onOpenChange: (open: boolean) => void;
  /** 開いたときに表示するセクション（省略時・null は先頭） */
  initialSection?: DesignSettingsSection | null;
};

/**
 * デザイン設定ダイアログコンポーネント
 */
export function DesignSettingsDialog({
  open,
  onOpenChange,
  settings,
  onSettingsChange,
  initialSection = null,
}: DesignSettingsDialogProps) {
  const sheetFirstControlRef = useRef<HTMLButtonElement>(null);

  /**
   * ダイアログを開いたときのフォーカス先
   *
   * @remarks
   * セクション指定で開いたときは、そのセクションの最初の入力にフォーカスする
   * （フォーカスに合わせてブラウザがスクロールするため、セクションが見える位置まで移動する）
   */
  const handleOpenAutoFocus = (event: Event) => {
    if (initialSection !== "sheet") return;
    event.preventDefault();
    // タップで開いたときも、どこに移ったか分かるように枠を出す
    sheetFirstControlRef.current?.focus({ focusVisible: true });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/*
        画面が低いときは、本文だけを縦スクロールにする（見出しと「閉じる」は常に見える）。
        grid だと max-height だけでは 1fr の行が縮まないため、flex の縦並びにする
      */}
      <DialogContent
        className="flex max-h-[90dvh] flex-col sm:max-w-md"
        onOpenAutoFocus={handleOpenAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>{DESIGN_SETTINGS_LABEL}</DialogTitle>
          <DialogDescription>{DESIGN_SETTINGS_DESCRIPTION}</DialogDescription>
        </DialogHeader>

        <div className="-mx-6 min-h-0 flex-1 overflow-y-auto px-6 pb-1">
          <DesignSettingsForm
            settings={settings}
            onSettingsChange={onSettingsChange}
            sheetFirstControlRef={sheetFirstControlRef}
          />
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{BUTTON_CLOSE}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
