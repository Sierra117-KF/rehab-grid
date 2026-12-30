"use client";

import { LAYOUT_OPTIONS } from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import type { LayoutType } from "@rehab-grid/core/types";
import Image from "next/image";
import { useState } from "react";

/** 見本に載っている運動の数 */
const SAMPLE_EXERCISE_COUNT = 6;

/**
 * レイアウトごとの見本（PDF の 1 ページ目の画像）の向きとページ数
 *
 * @remarks
 * 画像と一緒に決まる値。PDF のレイアウトを変えて画像を作り直したら、ここも見直す
 */
const SAMPLE_SHEETS: Record<
  LayoutType,
  { isLandscape: boolean; pageCount: number }
> = {
  grid1: { isLandscape: false, pageCount: 6 },
  grid2: { isLandscape: false, pageCount: 2 },
  grid3: { isLandscape: true, pageCount: 2 },
  grid4: { isLandscape: true, pageCount: 2 },
  slide: { isLandscape: true, pageCount: 6 },
};

/** 最初に見せるレイアウト（この画像だけ先に読み込む） */
const INITIAL_LAYOUT: LayoutType = "grid2";

/**
 * 出来上がりの見本（1〜4 列・スライドを切り替えられる）
 */
export function LayoutPreview() {
  const [layout, setLayout] = useState<LayoutType>(INITIAL_LAYOUT);
  const { isLandscape, pageCount } = SAMPLE_SHEETS[layout];

  return (
    <div className="flex flex-col items-center gap-4 bg-primary-vivid px-5 pt-6 pb-6 lg:gap-8 lg:pt-21 lg:pr-[max(20px,calc((100vw-1104px)/4))] lg:pb-7 lg:pl-[clamp(20px,3vw,40px)]">
      {/* 紙の全体が収まるよう、この枠の幅と高さ（cqw・cqh）の小さいほうに合わせる */}
      <div className="grid h-[calc((100vw-40px)*1.18)] max-h-160 w-full place-items-center [container-type:size] lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1">
        <div
          className={cn(
            "relative transition-[height,aspect-ratio] duration-400 ease-out motion-reduce:transition-none",
            "before:absolute before:inset-0 before:translate-x-[9px] before:translate-y-[9px] before:bg-white before:shadow-[0_1px_3px_#0003,0_18px_36px_-18px_#5a1c0099]",
            isLandscape
              ? "aspect-[297/210] h-[min(100cqh,calc(100cqw*210/297))]"
              : "aspect-[210/297] h-[min(100cqh,calc(100cqw*297/210))]"
          )}
        >
          {LAYOUT_OPTIONS.map(({ id, label }) => {
            const sheet = SAMPLE_SHEETS[id];
            return (
              <Image
                key={id}
                src={`/images/top-page/layout-${id}.webp`}
                alt={`変形性膝関節症の自主トレを${label}で出力した1ページ目`}
                width={sheet.isLandscape ? 1754 : 1240}
                height={sheet.isLandscape ? 1240 : 1754}
                {...(id === INITIAL_LAYOUT
                  ? { loading: "eager", fetchPriority: "high" }
                  : { loading: "lazy", fetchPriority: "low" })}
                className={cn(
                  "absolute inset-0 size-full bg-white shadow-[0_0_0_1px_#0000000f,0_2px_6px_#0000002b]",
                  "transition-[opacity,visibility] duration-250 motion-reduce:transition-none",
                  id !== layout && "invisible opacity-0"
                )}
              />
            );
          })}
        </div>
      </div>

      <div className="flex w-full flex-col-reverse items-center justify-center gap-x-4 gap-y-2 lg:flex-row lg:flex-wrap">
        <div
          role="group"
          aria-label="レイアウト"
          className="flex w-full max-w-105 gap-1 rounded-xl bg-white p-1 lg:w-auto lg:max-w-none"
        >
          {LAYOUT_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === layout}
              onClick={() => setLayout(option.id)}
              className={cn(
                "flex min-h-13.5 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-bold whitespace-nowrap",
                "lg:min-h-11 lg:flex-row lg:gap-1.5 lg:px-3 lg:text-sm",
                "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                option.id === layout
                  ? "bg-orange-100 text-orange-800"
                  : "hover:bg-muted"
              )}
            >
              <option.icon className="size-4.5" aria-hidden="true" />
              {option.label}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="text-sm font-bold whitespace-nowrap">
          {`運動${SAMPLE_EXERCISE_COUNT}つの見本：A4${isLandscape ? "横" : "縦"}${pageCount}ページ`}
        </p>
      </div>
    </div>
  );
}
