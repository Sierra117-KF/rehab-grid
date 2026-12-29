"use client";

/**
 * デザイン設定の本文コンポーネント
 *
 * 指導箋全体の見た目と印刷に関する設定をまとめたもの。置く場所を選ばないよう、
 * 外側の余白とスクロールは置く側で付ける。
 * よく使う設定（レイアウト・文字の大きさ・テーマカラー・カード番号・印刷と出力）を先に並べ、
 * 使う頻度の低い設定（用紙の向き・用量のラベル・カラーコード）は「詳細設定」に折りたたむ。
 * 設定は選んだ時点で反映する。
 */

import {
  CARD_NUMBER_TOGGLE_LABEL,
  DESIGN_SETTINGS_ADVANCED_LABEL,
  DESIGN_SETTINGS_ADVANCED_SUMMARY,
  DESIGN_SETTINGS_DOSAGE_LABEL_HEADING,
  DESIGN_SETTINGS_LAYOUT_HEADING,
  DESIGN_SETTINGS_ORIENTATION_HEADING,
  DESIGN_SETTINGS_OUTPUT_DESCRIPTION,
  DESIGN_SETTINGS_OUTPUT_HEADING,
  DESIGN_SETTINGS_TEXT_SCALE_HEADING,
  DESIGN_SETTINGS_THEME_COLOR_HEADING,
  DOSAGE_LABEL_DESCRIPTION,
  MONOCHROME_TOGGLE_DESCRIPTION,
  MONOCHROME_TOGGLE_LABEL,
  PAGE_ORIENTATION_AUTO_HINT,
  PAGE_ORIENTATION_NARROW_NOTE,
  PAGE_ORIENTATION_OPTIONS,
  PAGE_ORIENTATION_SINGLE_COLUMN_NOTE,
  PAGE_ORIENTATION_SLIDE_NOTE,
  SHEET_HEADER_SLIDE_NOTE,
  TEXT_SCALE_HINT,
  TEXT_SCALE_OPTIONS,
  TEXT_SCALE_PPTX_NOTE,
  TEXT_SCALE_SMALL_HINT,
  THEME_COLOR_MONOCHROME_NOTE,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import {
  type ResolvedProjectSettings,
  type TextScale,
} from "@rehab-grid/core/types";
import { ChevronDown } from "lucide-react";
import { useId } from "react";

import { DosageLabelSettings } from "./DosageLabelSettings";
import { GridLayoutSelector } from "./GridLayoutSelector";
import { OptionButtonGroup } from "./OptionButtonGroup";
import { SettingsSwitch } from "./SettingsSwitch";
import { SheetSettings } from "./SheetSettings";
import { ThemeColorHexInput } from "./ThemeColorHexInput";
import { ThemeColorSelector } from "./ThemeColorSelector";

/**
 * テーマカラー変更の履歴をまとめるキー
 *
 * カラーピッカーのドラッグ中は値が連続して変わるため、1 件の履歴にまとめる
 */
const THEME_COLOR_MERGE_KEY = "settings:themeColor";

/** 文字の大きさの選択肢に付ける見本「あ」の大きさ */
const TEXT_SCALE_SAMPLE_CLASS_NAMES: Record<TextScale, string> = {
  standard: "text-xs",
  large: "text-base",
  xlarge: "text-xl",
};

/** 文字の大きさの選択肢（見本付き） */
const TEXT_SCALE_SAMPLE_OPTIONS = TEXT_SCALE_OPTIONS.map((option) => ({
  ...option,
  sample: (
    <span
      className={cn("font-bold", TEXT_SCALE_SAMPLE_CLASS_NAMES[option.value])}
    >
      あ
    </span>
  ),
}));

/**
 * 設定変更のオプション
 */
type SettingsChangeOptions = {
  /** 連続入力を 1 件の履歴にまとめるためのキー */
  mergeKey?: string;
};

/**
 * DesignSettingsForm コンポーネントの Props
 */
export type DesignSettingsFormProps = {
  /** 現在のプロジェクト設定 */
  settings: ResolvedProjectSettings;
  /** 設定の変更ハンドラ */
  onSettingsChange: (
    updates: Partial<ResolvedProjectSettings>,
    options?: SettingsChangeOptions
  ) => void;
  /** 氏名欄のスイッチの ref（ヘッダー・チェック表の設定を直接開くときにフォーカスする） */
  sheetFirstControlRef?: React.Ref<HTMLButtonElement>;
};

/**
 * 設定の 1 セクション（見出し＋中身）
 */
function SettingsSection({
  headingId,
  heading,
  className,
  children,
}: {
  headingId: string;
  heading: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={headingId}
      className={cn("flex flex-col gap-2", className)}
    >
      <h3 id={headingId} className="text-sm font-semibold">
        {heading}
      </h3>
      {children}
    </section>
  );
}

/**
 * 設定の補足（選び方の目安など）
 */
function SettingsHint({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

/**
 * 設定の注意（選んだ組み合わせに応じて出すもの）
 */
function SettingsNote({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-amber-800">{children}</p>;
}

/**
 * 折りたたみを開いたとき、中身が見える位置までスクロールする
 *
 * @remarks
 * 画面の下端にあると、開いても中身が見えず、開いたことに気づけないため。
 * 全体が収まるなら必要な分だけ動かし、収まらないなら見出しを上端に揃える（block: "nearest"）
 */
function handleAdvancedToggle(event: React.ToggleEvent<HTMLDetailsElement>) {
  if (!event.currentTarget.open) return;
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  event.currentTarget.scrollIntoView({
    behavior: prefersReducedMotion ? "auto" : "smooth",
    block: "nearest",
  });
}

/**
 * デザイン設定の本文コンポーネント
 */
export function DesignSettingsForm({
  settings,
  onSettingsChange,
  sheetFirstControlRef,
}: DesignSettingsFormProps) {
  const layoutHeadingId = useId();
  const textScaleHeadingId = useId();
  const themeColorHeadingId = useId();
  const outputHeadingId = useId();
  const orientationHeadingId = useId();
  const dosageLabelHeadingId = useId();

  const handleThemeColorChange = (themeColor: string) =>
    onSettingsChange({ themeColor }, { mergeKey: THEME_COLOR_MERGE_KEY });

  const isSingleColumn = settings.layoutType === "grid1";
  const isSlide = settings.layoutType === "slide";
  // 1列は横向きにするとカードが 1 ページに収まらないため、横向きを選べなくする。
  // スライドは常に横向きのため、「自動」「縦」を選べなくする
  const orientationOptions = PAGE_ORIENTATION_OPTIONS.map((option) => ({
    ...option,
    disabled: isSlide
      ? option.value !== "landscape"
      : isSingleColumn && option.value === "landscape",
  }));

  return (
    <div className="flex flex-col gap-4">
      <SettingsSection
        headingId={layoutHeadingId}
        heading={DESIGN_SETTINGS_LAYOUT_HEADING}
      >
        <GridLayoutSelector
          layoutType={settings.layoutType}
          onLayoutChange={(layoutType) => onSettingsChange({ layoutType })}
        />
      </SettingsSection>

      <SettingsSection
        headingId={textScaleHeadingId}
        heading={DESIGN_SETTINGS_TEXT_SCALE_HEADING}
      >
        <OptionButtonGroup
          options={TEXT_SCALE_SAMPLE_OPTIONS}
          value={settings.textScale}
          onChange={(textScale) => onSettingsChange({ textScale })}
          labelledBy={textScaleHeadingId}
        />
        {settings.textScale === "standard" ? (
          <SettingsHint>{TEXT_SCALE_HINT}</SettingsHint>
        ) : (
          <>
            <SettingsHint>{TEXT_SCALE_SMALL_HINT}</SettingsHint>
            <SettingsHint>{TEXT_SCALE_PPTX_NOTE}</SettingsHint>
          </>
        )}
      </SettingsSection>

      <SettingsSection
        headingId={themeColorHeadingId}
        heading={DESIGN_SETTINGS_THEME_COLOR_HEADING}
      >
        <ThemeColorSelector
          value={settings.themeColor}
          onChange={handleThemeColorChange}
        />
        {settings.printColorMode === "monochrome" ? (
          <SettingsNote>{THEME_COLOR_MONOCHROME_NOTE}</SettingsNote>
        ) : null}
        <SettingsSwitch
          label={CARD_NUMBER_TOGGLE_LABEL}
          checked={settings.showCardNumbers}
          onCheckedChange={(showCardNumbers) =>
            onSettingsChange({ showCardNumbers })
          }
        />
      </SettingsSection>

      <SettingsSection
        headingId={outputHeadingId}
        heading={DESIGN_SETTINGS_OUTPUT_HEADING}
        className="border-t border-border/40 pt-3"
      >
        <SettingsSwitch
          label={MONOCHROME_TOGGLE_LABEL}
          description={MONOCHROME_TOGGLE_DESCRIPTION}
          checked={settings.printColorMode === "monochrome"}
          onCheckedChange={(isMonochrome) =>
            onSettingsChange({
              printColorMode: isMonochrome ? "monochrome" : "color",
            })
          }
        />
        <SheetSettings
          header={settings.header}
          checkTable={settings.checkTable}
          onHeaderChange={(header) => onSettingsChange({ header })}
          onCheckTableChange={(checkTable) => onSettingsChange({ checkTable })}
          firstControlRef={sheetFirstControlRef}
        />
        <SettingsHint>{DESIGN_SETTINGS_OUTPUT_DESCRIPTION}</SettingsHint>
        {isSlide ? <SettingsNote>{SHEET_HEADER_SLIDE_NOTE}</SettingsNote> : null}
      </SettingsSection>

      {/* 使う頻度の低い設定（折りたたみ） */}
      <details
        className="group scroll-mb-4 border-t border-border/40 pt-1"
        onToggle={handleAdvancedToggle}
      >
        <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-md text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 [&::-webkit-details-marker]:hidden">
          <span className="mr-auto">
            <span className="block font-semibold">
              {DESIGN_SETTINGS_ADVANCED_LABEL}
            </span>
            <span className="block text-xs text-muted-foreground">
              {DESIGN_SETTINGS_ADVANCED_SUMMARY}
            </span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="flex flex-col gap-5 pt-3">
          <SettingsSection
            headingId={orientationHeadingId}
            heading={DESIGN_SETTINGS_ORIENTATION_HEADING}
          >
            <OptionButtonGroup
              options={orientationOptions}
              // スライドは常に横で表示する。保存値は書き換えない（ほかのレイアウトに戻したとき元の向きに戻す）
              value={isSlide ? "landscape" : settings.pageOrientation}
              onChange={(pageOrientation) => {
                if (isSlide) return;
                onSettingsChange({ pageOrientation });
              }}
              labelledBy={orientationHeadingId}
            />
            {isSingleColumn ? (
              <SettingsNote>{PAGE_ORIENTATION_SINGLE_COLUMN_NOTE}</SettingsNote>
            ) : null}
            {isSlide ? (
              <SettingsNote>{PAGE_ORIENTATION_SLIDE_NOTE}</SettingsNote>
            ) : null}
            {!isSingleColumn && !isSlide ? (
              <SettingsHint>{PAGE_ORIENTATION_AUTO_HINT}</SettingsHint>
            ) : null}
            {settings.layoutType === "grid4" &&
            settings.pageOrientation === "portrait" ? (
              <SettingsNote>{PAGE_ORIENTATION_NARROW_NOTE}</SettingsNote>
            ) : null}
          </SettingsSection>

          <SettingsSection
            headingId={dosageLabelHeadingId}
            heading={DESIGN_SETTINGS_DOSAGE_LABEL_HEADING}
          >
            <SettingsHint>{DOSAGE_LABEL_DESCRIPTION}</SettingsHint>
            <DosageLabelSettings
              labels={settings.dosageLabels}
              onChange={(dosageLabels, options) =>
                onSettingsChange({ dosageLabels }, options)
              }
            />
          </SettingsSection>

          <ThemeColorHexInput
            value={settings.themeColor}
            onChange={handleThemeColorChange}
          />
        </div>
      </details>
    </div>
  );
}
