import { cn } from "@rehab-grid/core/lib/utils";
import Image from "next/image";

/**
 * PoseTile コンポーネントの Props
 */
type PoseTileProps = {
  /** 運動の ID（画像のファイル名に使う） */
  exerciseId: string;
  /** 運動名 */
  title: string;
  /** 選択中か */
  isSelected: boolean;
  /** 動きを止めているか */
  isPaused: boolean;
  /** アニメーションの開始位置（秒。負の値で途中から始める） */
  delaySeconds: number;
  /** 押したときの処理 */
  onSelect: () => void;
};

/**
 * 開始姿勢と終了姿勢を交互に見せる、運動の選択ボタン
 *
 * @remarks
 * 2 つの姿勢を横に並べた 1 枚の画像を半分だけ見せ、見せる側を CSS アニメーション（globals.css の pose-flip）で切り替える。
 * 背景画像にすると画面外でも読み込まれるため、遅延読み込みできる img を使う。
 * 端数の丸めで隣の姿勢の端が写り込むため、左右を 1px 切る。
 * ホバー中は終了姿勢を見せ、「視差効果を減らす」の設定では動かさない
 */
export function PoseTile({
  exerciseId,
  title,
  isSelected,
  isPaused,
  delaySeconds,
  onSelect,
}: PoseTileProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      className={cn(
        "group flex cursor-pointer flex-col items-center rounded-xl bg-white px-0.5 pb-2.5 text-center text-[11.5px] leading-[1.4] font-bold lg:px-1.5 lg:text-sm",
        "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground",
        isSelected
          ? "inset-ring-2 inset-ring-primary"
          : "inset-ring inset-ring-zinc-300 hover:inset-ring-2 hover:inset-ring-orange-300"
      )}
    >
      <Image
        src={`/images/top-page/pose-${exerciseId}.webp`}
        alt=""
        width={720}
        height={360}
        className="mt-[4%] mb-2 aspect-square h-auto w-[86%] animate-[pose-flip_6.24s_step-end_infinite] object-cover object-left [clip-path:inset(0_1px)] group-hover:animate-none group-hover:object-right motion-reduce:animate-none"
        style={{
          animationDelay: `${delaySeconds}s`,
          animationPlayState: isPaused ? "paused" : "running",
        }}
      />
      {title}
    </button>
  );
}
