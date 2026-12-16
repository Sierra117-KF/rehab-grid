"use client";

import {
  EDIT_LOCK_HELD_ELSEWHERE_DESCRIPTION,
  EDIT_LOCK_HELD_ELSEWHERE_TITLE,
  EDIT_LOCK_OPEN_OTHER_LABEL,
  EDIT_LOCK_RETRY_LABEL,
  EDIT_LOCK_STILL_HELD_MESSAGE,
  PROJECT_LIST_NEW_LABEL,
  UNKNOWN_ERROR_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { ProjectListModal } from "@rehab-grid/ui/components/editor/ProjectListModal";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@rehab-grid/ui/components/wrapped/Dialog";
import { FolderOpen, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/**
 * 例外からトーストに出すメッセージを取り出す
 */
function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE;
}

/**
 * 同じ指導箋を別のタブが編集中のときに、画面全体を覆って編集を止めるオーバーレイ
 *
 * @remarks
 * モーダルのダイアログとして出すため、ヘッダーを含む背後の操作とフォーカスの移動を止められる。
 * 閉じるボタン・Escape・外側のクリックでは閉じず、再確認で編集できるようになるか、
 * 別の指導箋へ移ったときにだけ消える。
 */
export function EditLockOverlay() {
  const isHeldElsewhere = useEditorStore(
    (state) => state.editLock === "held-elsewhere"
  );
  const isSwitchingProject = useEditorStore(
    (state) => state.isSwitchingProject
  );
  const projectId = useEditorStore((state) => state.projectId);
  const retryEditLock = useEditorStore((state) => state.retryEditLock);
  const createProject = useEditorStore((state) => state.createProject);

  // 一覧を開いたときの指導箋 ID（別の指導箋へ移ったら一覧も閉じた扱いにする）
  const [projectListOpenedFor, setProjectListOpenedFor] = useState<
    string | null
  >(null);
  const isProjectListOpen =
    isHeldElsewhere && projectListOpenedFor === projectId;

  /** 編集できるかを確かめ直す（取れたら DB の最新内容で開き直される） */
  const handleRetry = async () => {
    try {
      const acquired = await retryEditLock();
      if (!acquired) toast.info(EDIT_LOCK_STILL_HELD_MESSAGE);
    } catch (error) {
      toast.error(toErrorMessage(error));
    }
  };

  /** 新しい指導箋を作って開く */
  const handleCreate = async () => {
    try {
      await createProject();
    } catch (error) {
      toast.error(toErrorMessage(error));
    }
  };

  return (
    <>
      <Dialog open={isHeldElsewhere}>
        <DialogContent showCloseButton={false} preventDismiss>
          <DialogHeader>
            <DialogTitle>{EDIT_LOCK_HELD_ELSEWHERE_TITLE}</DialogTitle>
            <DialogDescription>
              {EDIT_LOCK_HELD_ELSEWHERE_DESCRIPTION}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-wrap">
            <Button
              variant="outline"
              onClick={() => {
                setProjectListOpenedFor(projectId);
              }}
              disabled={isSwitchingProject}
              className="gap-2"
            >
              <FolderOpen className="size-4" />
              {EDIT_LOCK_OPEN_OTHER_LABEL}
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleCreate()}
              disabled={isSwitchingProject}
              className="gap-2"
            >
              <Plus className="size-4" />
              {PROJECT_LIST_NEW_LABEL}
            </Button>
            <Button
              onClick={() => void handleRetry()}
              disabled={isSwitchingProject}
              className="gap-2"
            >
              <RefreshCw className="size-4" />
              {EDIT_LOCK_RETRY_LABEL}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 別のタブが編集中のときだけ置く（ヘッダーの一覧と二重に DB を監視しない） */}
      {isHeldElsewhere ? (
        <ProjectListModal
          open={isProjectListOpen}
          onOpenChange={(open) => {
            setProjectListOpenedFor(open ? projectId : null);
          }}
        />
      ) : null}
    </>
  );
}
