"use client";

import {
  LOAD_FAILED_NOTICE,
  LOAD_FAILED_RELOAD_LABEL,
  SAVE_FAILED_NOTICE,
  SAVE_FAILED_RETRY_LABEL,
  SAVE_RETRY_FAILED_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/**
 * 自動保存・起動時の読み込みに失敗している間、画面の端に出し続ける帯
 *
 * @remarks
 * 保存に成功するか、別の指導箋を開くと自動で消える。
 * 両方失敗しているときは、今の編集を失うほうが急ぐため、保存の失敗だけを出す。
 * モバイルでは上端が浮いているヘッダーに隠れるため、画面の下に出す（親が flex-col の前提）。
 */
export function StorageFailureBanner() {
  const isSaveFailed = useEditorStore((state) => state.isSaveFailed);
  const isLoadFailed = useEditorStore((state) => state.isLoadFailed);
  const flushAutosave = useEditorStore((state) => state.flushAutosave);
  const [isRetrying, setIsRetrying] = useState(false);

  /** 保存できていない変更をもう一度保存する（成功すればこの帯が消えるので通知しない） */
  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      await flushAutosave();
    } catch {
      toast.error(SAVE_RETRY_FAILED_MESSAGE);
    } finally {
      setIsRetrying(false);
    }
  };

  if (!isSaveFailed && !isLoadFailed) return null;

  return (
    <div
      role="alert"
      className="order-last flex shrink-0 flex-col gap-2 border-t border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive desktop:order-first desktop:flex-row desktop:items-center desktop:gap-4 desktop:border-t-0 desktop:border-b"
    >
      <p className="flex flex-1 items-start gap-2">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        <span>{isSaveFailed ? SAVE_FAILED_NOTICE : LOAD_FAILED_NOTICE}</span>
      </p>
      {isSaveFailed ? (
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleRetry()}
          disabled={isRetrying}
          className="shrink-0 self-end text-foreground desktop:self-auto"
        >
          {SAVE_FAILED_RETRY_LABEL}
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            window.location.reload();
          }}
          className="shrink-0 self-end text-foreground desktop:self-auto"
        >
          {LOAD_FAILED_RELOAD_LABEL}
        </Button>
      )}
    </div>
  );
}
