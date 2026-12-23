"use client";

import { LABELS } from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import type { Precaution } from "@rehab-grid/core/types";

import { getTextScaleStyle } from "./cardTextScale";
import { type ContentTouchHandlers } from "./cardTypes";

/**
 * 注意点ボックスの枠線の色（白黒モードのみ Canvas が濃い色に上書きする。既定は透明）
 */
const PRECAUTION_BORDER_STYLE: React.CSSProperties = {
  borderColor: "var(--precaution-border)",
};

/**
 * CardPrecautions コンポーネントの Props
 */
type CardPrecautionsProps = {
  /** 注意点（1 件以上） */
  precautions: Precaution[];
  /** モバイルのロングプレスを検知するタッチハンドラ */
  touchHandlers: ContentTouchHandlers;
  /** 枠のクラス（スライドで項目の間隔をなくすなど） */
  className?: string;
  /** 枠のインラインスタイル（スライドの余白など） */
  style?: React.CSSProperties;
  /** 見出しの文字サイズのクラス */
  titleClassName?: string;
  /** 見出しの文字サイズのインラインスタイル */
  titleStyle?: React.CSSProperties;
  /** 本文の文字サイズのクラス */
  textClassName?: string;
  /** 本文の文字サイズのインラインスタイル */
  textStyle?: React.CSSProperties;
  /** 見出しと本文の文字サイズの倍率（クラスで決まる基準サイズに掛ける。省略時は 1） */
  scale?: number;
  /** 本文を太字にするか（見出しは常に太字） */
  isBold?: boolean;
  /** 2 件目以降の項目の上の間隔（スライドで PDF の間隔に合わせる） */
  itemGap?: string;
  /** 注意点 1 件の表示を作る（PDF と同じ位置で切り詰め、文中の太字を反映する） */
  formatText: (value: string) => React.ReactNode;
};

/**
 * 運動カードの注意点の枠（枠線は白黒モードでだけ見える。Canvas が上書きする CSS 変数を参照する）
 */
export function CardPrecautions({
  precautions,
  touchHandlers,
  className,
  style,
  titleClassName,
  titleStyle,
  textClassName,
  textStyle,
  scale = 1,
  isBold = false,
  itemGap,
  formatText,
}: CardPrecautionsProps) {
  const scaleStyle = getTextScaleStyle(scale);

  return (
    <div
      className={cn(
        "rounded-lg border bg-precaution-bg p-2.5 space-y-1",
        className
      )}
      style={{ ...PRECAUTION_BORDER_STYLE, ...style }}
      {...touchHandlers}
    >
      {/* 行の高さと下の余白を保つため、基準サイズを付ける外側も行内要素にする */}
      <span className={titleClassName} style={titleStyle}>
        <span
          className="font-semibold text-precaution-title"
          style={scaleStyle}
        >
          {LABELS.precautionTitle}
        </span>
      </span>
      <div className={cn(textClassName, itemGap === undefined && "space-y-1")}>
        {precautions.map((precaution, index) => (
          <p
            key={precaution.id}
            className={cn(
              "text-precaution-text whitespace-pre-line wrap-break-word",
              isBold && "font-bold"
            )}
            style={{
              ...textStyle,
              ...scaleStyle,
              ...(index > 0 && itemGap !== undefined
                ? { marginTop: itemGap }
                : {}),
            }}
          >
            {formatText(precaution.value)}
          </p>
        ))}
      </div>
    </div>
  );
}
