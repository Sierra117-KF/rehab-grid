"use client";

import { getSampleExercisePreset } from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import { Camera, type LucideIcon, Presentation } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useState } from "react";

import { PoseTile } from "./PoseTile";

/** 「選ぶ」に並べる運動の ID（サンプル画像の ID から sample_ を除いたもの） */
const EXERCISE_IDS = [
  "lying_02",
  "lying_01",
  "standing_13",
  "sitting_13",
  "standing_05",
  "lying_28",
] as const;

/** 「選ぶ」に並べる運動の ID の型 */
type ExerciseId = (typeof EXERCISE_IDS)[number];

/** 画像を 1 枚ずつ切り替える間隔（秒）。1 周（この 12 倍）は PoseTile の 6.24 秒と揃える */
const FLIP_INTERVAL_SECONDS = 0.52;

/** 切り替わる順番（隣どうしが続けて動かないように散らす） */
const FLIP_ORDER = [0, 4, 2, 3, 1, 5];

/**
 * 運動ごとのアニメーションの開始位置（秒）
 *
 * @remarks
 * 前半が開始姿勢、後半が終了姿勢。奇数番目は終了姿勢から始め、姿勢が一斉に揃わないようにする
 */
const FLIP_DELAYS = EXERCISE_IDS.map(
  (_, index) =>
    (FLIP_ORDER.indexOf(index) - (index % 2 === 0 ? 6 : 12)) *
    FLIP_INTERVAL_SECONDS
);

/** 運動の標準テキストから運動名を取り出す */
function getExerciseTitle(id: ExerciseId): string {
  return getSampleExercisePreset(`sample_${id}`)?.title ?? "";
}

/**
 * Step コンポーネントの Props
 */
type StepProps = {
  /** 手順の番号 */
  number: number;
  /** 手順の名前 */
  title: string;
  /** 説明 */
  description: ReactNode;
  /** 見本 */
  children: ReactNode;
};

/**
 * 手順 1 つ分（PC では左に説明、右に見本）
 */
function Step({ number, title, description, children }: StepProps) {
  return (
    <li className="grid grid-cols-1 items-center gap-5.5 border-t border-border py-[clamp(36px,4.4vw,64px)] first:border-t-0 first:pt-[clamp(20px,2.5vw,36px)] last:pb-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-12">
      <div>
        <h3 className="mb-3 flex items-baseline gap-3.5 text-[clamp(30px,3vw,44px)] leading-[1.3] font-bold">
          <span className="text-orange-700">{number}</span>
          {title}
        </h3>
        {description}
      </div>
      {children}
    </li>
  );
}

/**
 * SellingPoint コンポーネントの Props
 */
type SellingPointProps = {
  /** アイコンのコンポーネント */
  icon: LucideIcon;
  /** 強調する文 */
  title: ReactNode;
  /** 補足 */
  children?: ReactNode;
};

/**
 * 手順の中で特に強調する機能
 */
function SellingPoint({ icon, title, children }: SellingPointProps) {
  const Icon = icon;

  return (
    <div className="mt-6 grid grid-cols-[48px_minmax(0,1fr)] items-center gap-x-4">
      <span className="grid size-12 place-items-center rounded-xl bg-primary text-white">
        <Icon className="size-6.5" aria-hidden="true" />
      </span>
      <div>
        <p className="text-[clamp(18px,5.4vw,20px)] leading-[1.4] font-bold tracking-[-0.01em] lg:text-[clamp(20px,1.75vw,23px)]">
          {title}
        </p>
        {children !== undefined && (
          <div className="mt-1 leading-[1.7]">{children}</div>
        )}
      </div>
    </div>
  );
}

const LEAD_CLASS = "text-[clamp(17px,1.35vw,19px)] leading-[1.8] font-bold";
const NOTE_CLASS = "mt-2 leading-[1.8]";
const NO_BREAK_CLASS = "inline-block whitespace-nowrap";

/**
 * 指導箋ができるまでの 3 つの手順（選ぶ → 書き込む → 印刷する）
 *
 * @remarks
 * 「選ぶ」で押した運動のカードを、「書き込む」に見せる
 */
export function StepsSection() {
  const [selectedId, setSelectedId] = useState<ExerciseId>(EXERCISE_IDS[0]);
  const [isPaused, setIsPaused] = useState(false);

  return (
    <section className="bg-background px-page py-[clamp(64px,7.5vw,108px)]">
      <h2 className="text-center text-[clamp(30px,3.7vw,54px)] leading-[1.3] font-bold tracking-[-0.02em] lg:text-left">
        指導箋ができるまで
      </h2>
      <ol>
        <Step
          number={1}
          title="選ぶ"
          description={
            <>
              <SellingPoint
                icon={Camera}
                title={
                  <>
                    自分で撮った写真で
                    <span className={NO_BREAK_CLASS}>作れます。</span>
                  </>
                }
              >
                <p>
                  <span className="block">
                    PCならドラッグ＆ドロップで追加。
                  </span>
                  <span className="block">スマホならその場で撮影。</span>
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  <span className={NO_BREAK_CLASS}>
                    ※患者さんが写った画像の
                  </span>
                  <span className={NO_BREAK_CLASS}>使用は禁止しています。</span>
                </p>
              </SellingPoint>
              <p className="mt-5 leading-[1.8]">
                写真がなくても
                <span className={NO_BREAK_CLASS}>
                  サンプル画像から選べます。
                </span>
              </p>
            </>
          }
        >
          <div>
            <div className="grid grid-cols-3 gap-2 lg:gap-[clamp(8px,1vw,14px)]">
              {EXERCISE_IDS.map((id, index) => (
                <PoseTile
                  key={id}
                  exerciseId={id}
                  title={getExerciseTitle(id)}
                  isSelected={id === selectedId}
                  isPaused={isPaused}
                  delaySeconds={FLIP_DELAYS[index] ?? 0}
                  onSelect={() => setSelectedId(id)}
                />
              ))}
            </div>
            <div className="mt-1.5 flex min-h-11 flex-wrap items-center justify-between gap-x-5 text-sm text-muted-foreground">
              <span>押すと、下のカードが変わります</span>
              <button
                type="button"
                onClick={() => setIsPaused((paused) => !paused)}
                className="min-h-11 cursor-pointer underline decoration-border underline-offset-6 hover:decoration-current focus-visible:outline-3 focus-visible:outline-foreground motion-reduce:hidden"
              >
                {isPaused ? "動かす" : "動きを止める"}
              </button>
            </div>
          </div>
        </Step>

        <Step
          number={2}
          title="書き込む"
          description={
            <>
              <p className={LEAD_CLASS}>
                <span className="block">
                  サンプル画像なら、
                  <span className={NO_BREAK_CLASS}>説明も回数も入力済み。</span>
                </span>
                <span className="block">患者さんに合わせて直すだけ。</span>
              </p>
              <p className={NOTE_CLASS}>大事なところは太字にできます。</p>
            </>
          }
        >
          {/* 2 枚の高さが揃うよう、画像の縦横比に合わせて列の幅を分ける */}
          <div className="mx-auto grid w-full max-w-107.5 items-start gap-5 md:max-w-162.5 md:grid-cols-[1.172fr_1fr]">
            <SelectedExerciseImage
              kind="card"
              selectedId={selectedId}
              altSuffix="のカード。説明、回数、注意点が入っている"
              width={846}
              height={1133}
            />
            {/* スマートフォンでは文字が読めない大きさになるため、カードだけを見せる */}
            <SelectedExerciseImage
              kind="panel"
              selectedId={selectedId}
              altSuffix="の編集画面。運動名、説明、用量、注意点を書き換えられる"
              width={636}
              height={998}
              className="hidden ring-1 ring-zinc-300 md:grid"
            />
          </div>
        </Step>

        <Step
          number={3}
          title="印刷する"
          description={
            <>
              <p className={LEAD_CLASS}>PDFにして、そのままA4で印刷。</p>
              <p className={NOTE_CLASS}>
                氏名欄や実施チェック表も付けられます。
              </p>
              <SellingPoint
                icon={Presentation}
                title={
                  <>
                    <span className={NO_BREAK_CLASS}>
                      PowerPointファイルにして
                    </span>
                    <span className={NO_BREAK_CLASS}>
                      ダウンロードできます。
                    </span>
                  </>
                }
              />
            </>
          }
        >
          <div className="grid grid-cols-1 gap-[clamp(12px,1.6vw,22px)] lg:grid-cols-2">
            <PrintSample
              src="/images/top-page/print-color.webp"
              alt="3列のカードと1週間の実施チェック表を載せたA4横の指導箋"
              caption="カラー、チェック表つき"
            />
            <PrintSample
              src="/images/top-page/print-monochrome.webp"
              alt="同じ指導箋を白黒印刷用の配色にしたもの"
              caption="白黒印刷用"
            />
          </div>
        </Step>
      </ol>
    </section>
  );
}

/**
 * SelectedExerciseImage コンポーネントの Props
 */
type SelectedExerciseImageProps = {
  /** 画像の種類（ファイル名の先頭） */
  kind: "card" | "panel";
  /** 見せる運動の ID */
  selectedId: ExerciseId;
  /** 代替テキストのうち、運動名に続く部分 */
  altSuffix: string;
  /** 画像の幅 */
  width: number;
  /** 画像の高さ */
  height: number;
  /** 枠に足すクラス */
  className?: string;
};

/**
 * 選んだ運動の画像
 *
 * @remarks
 * 押した瞬間に変わるよう、全部の運動の画像を同じ場所に重ねて読み込んでおく
 */
function SelectedExerciseImage({
  kind,
  selectedId,
  altSuffix,
  width,
  height,
  className,
}: SelectedExerciseImageProps) {
  return (
    <div
      className={cn(
        "grid overflow-hidden rounded-[14px] shadow-[0_14px_30px_-20px_#0007]",
        className
      )}
    >
      {EXERCISE_IDS.map((id) => (
        <Image
          key={id}
          src={`/images/top-page/${kind}-${id}.webp`}
          alt={`${getExerciseTitle(id)}${altSuffix}`}
          width={width}
          height={height}
          className={cn(
            "col-start-1 row-start-1 h-auto w-full",
            id !== selectedId && "invisible"
          )}
        />
      ))}
    </div>
  );
}

/**
 * 印刷の見本 1 枚
 */
function PrintSample({
  src,
  alt,
  caption,
}: {
  src: string;
  alt: string;
  caption: string;
}) {
  return (
    <figure>
      <Image
        src={src}
        alt={alt}
        width={1200}
        height={848}
        className="h-auto w-full shadow-[0_0_0_1px_var(--color-zinc-300),0_14px_30px_-22px_#0008]"
      />
      <figcaption className="mt-2 text-right text-sm text-muted-foreground">
        {caption}
      </figcaption>
    </figure>
  );
}
