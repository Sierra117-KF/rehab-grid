"use client";

import { useHasEditorHistory } from "@rehab-grid/core/hooks/useHasEditorHistory";
import {
  CTA_BUTTON_LABEL_CREATE,
  CTA_BUTTON_LABEL_RESUME,
} from "@rehab-grid/core/lib/constants";
import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { useRouter } from "next/navigation";

/**
 * 指導箋の作成ボタン（免責事項モーダルを経て編集画面へ移る）
 */
export function CreateSheetButton() {
  const router = useRouter();
  const tryNavigateToEditor = useModalStore(
    (state) => state.tryNavigateToEditor
  );
  const hasHistory = useHasEditorHistory();

  return (
    <Button
      size="lg"
      className="h-13 w-full px-7 text-[17px] font-bold lg:w-auto"
      onClick={() => tryNavigateToEditor(router)}
    >
      {hasHistory ? CTA_BUTTON_LABEL_RESUME : CTA_BUTTON_LABEL_CREATE}
    </Button>
  );
}
