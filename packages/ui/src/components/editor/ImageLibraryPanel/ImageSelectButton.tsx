/**
 * 画像選択ボタンコンポーネント
 *
 * 画像のカード・行の中身を包み、クリック・タップ・Enter・Space で選べるようにする。
 * サムネイル表示・一覧表示の両方で使う
 */

import { cn } from "@rehab-grid/core/lib/utils";

/**
 * 画像選択ボタンの Props
 */
type ImageSelectButtonProps = {
  /** スクリーンリーダー向けの名前（省略時は中身の文字） */
  label?: string;
  /** 選択状態（まとめて削除モードだけで渡す。押すたびに切り替わるボタンとして伝わる） */
  isSelected?: boolean;
  /** 押されたときのコールバック */
  onClick: () => void;
  /** ボタンの配置などを調整するクラス */
  className?: string;
  /** カード・行の中身 */
  children: React.ReactNode;
};

/**
 * 画像選択ボタンコンポーネント
 *
 * @remarks
 * 押せる範囲とフォーカスの枠は、`relative` を付けた親（カード・行）の全面に広がる（`after:inset-0`）。
 * 削除ボタンは入れ子にせず隣に置き、z-index でこの範囲より手前に出す。
 * 隣に置くことで、確認ダイアログの操作がポータル越しに伝わって選択が変わることもない
 */
export function ImageSelectButton({
  label,
  isSelected,
  onClick,
  className,
  children,
}: ImageSelectButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isSelected}
      onClick={onClick}
      className={cn(
        "cursor-pointer outline-none",
        "after:absolute after:inset-0 after:rounded-md",
        "focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring",
        className
      )}
    >
      {children}
    </button>
  );
}
