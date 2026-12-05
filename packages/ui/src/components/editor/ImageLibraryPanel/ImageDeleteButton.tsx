/**
 * 画像削除ボタンコンポーネント
 *
 * ホバー時に現れる削除ボタンと、その確認ダイアログ。
 * サムネイル表示・一覧表示の両方で使う
 */

import {
  BUTTON_CANCEL,
  BUTTON_DELETE,
  IMAGE_DELETE_DESCRIPTION,
  IMAGE_DELETE_TITLE,
  IMAGE_USED_IN_OTHER_PROJECTS_WARNING,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@rehab-grid/ui/components/wrapped/AlertDialog";
import { Trash2 } from "lucide-react";

import { UsedInOtherProjectsWarning } from "./UsedInOtherProjectsWarning";

/**
 * 画像削除ボタンの Props
 */
type ImageDeleteButtonProps = {
  /** 他の指導箋でも使われているか（削除確認で警告を出す） */
  isUsedInOtherProjects: boolean;
  /** 削除確定時のコールバック */
  onConfirm: () => void;
  /** ボタンの配置などを調整するクラス */
  className?: string;
};

/**
 * 画像削除ボタンコンポーネント
 *
 * @remarks
 * 親要素に `group` クラスを付けると、親のホバー時にボタンが表示される
 */
export function ImageDeleteButton({
  isUsedInOtherProjects,
  onConfirm,
  className,
}: ImageDeleteButtonProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          aria-label={IMAGE_DELETE_TITLE}
          className={cn(
            "z-10 flex items-center justify-center rounded-full",
            "bg-black/60 text-white opacity-0 transition-opacity",
            "hover:bg-destructive group-hover:opacity-100",
            "focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-destructive",
            className
          )}
          // 親（カード・行）のクリック処理を発火させない
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <Trash2 className="size-3.5" />
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{IMAGE_DELETE_TITLE}</AlertDialogTitle>
          <AlertDialogDescription>{IMAGE_DELETE_DESCRIPTION}</AlertDialogDescription>
          {isUsedInOtherProjects ? (
            <UsedInOtherProjectsWarning>
              {IMAGE_USED_IN_OTHER_PROJECTS_WARNING}
            </UsedInOtherProjectsWarning>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{BUTTON_CANCEL}</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {BUTTON_DELETE}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
