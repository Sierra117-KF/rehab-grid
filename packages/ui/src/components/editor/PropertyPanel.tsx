"use client";

import {
  APPLY_PRECAUTIONS_TO_ALL_TOOLTIP,
  APPLY_TEXT_STYLE_TO_ALL_TOOLTIP,
  APPLY_TO_ALL_LABEL,
  BOLD_BUTTON_LABEL,
  CARD_TEXT_SIZE_OPTIONS,
  CARD_TEXT_STYLE_LABEL,
  CARD_TEXT_STYLE_NOTE,
  createApplyDosagesToAllTooltip,
  DELETE_CONFIRM_DESCRIPTION,
  DELETE_CONFIRM_TITLE,
  DESCRIPTION_BOLD_BUTTON_ARIA_LABEL,
  DESCRIPTION_SELECTION_BOLD_ARIA_LABEL,
  DESCRIPTION_TEXT_STYLE_LABEL,
  DUPLICATE_BUTTON_LABEL,
  EXERCISE_CARD_SAVE_LABEL,
  EXERCISE_CARD_SAVE_TOOLTIP,
  getSampleExercisePreset,
  IMAGE_EDIT_LABEL,
  isSampleImage,
  LABELS,
  MAX_PRECAUTIONS_COUNT,
  PRECAUTION_BOLD_BUTTON_ARIA_LABEL,
  PRECAUTION_SELECTION_BOLD_ARIA_LABEL,
  PRECAUTION_TEXT_STYLE_LABEL,
  PROPERTY_PANEL_WARNING,
  SAMPLE_PRESET_APPLY_BUTTON_LABEL,
  SAMPLE_PRESET_APPLY_TOOLTIP,
  SELECTION_BOLD_TOOLTIP,
  SNIPPET_BUTTON_LABEL,
  TEXT_LIMITS,
  TWO_PANEL_LABEL,
  TWO_PANEL_TOOLTIP,
} from "@rehab-grid/core/lib/constants";
import {
  type CardTextSize,
  type CardTextStyle,
  type DosageLabels,
  type Dosages,
  type EditorItem,
  type Precaution,
} from "@rehab-grid/core/types";
import { toggleBoldMarkup } from "@rehab-grid/core/utils/boldMarkup";
import { resolveCardTextStyle } from "@rehab-grid/core/utils/editor";
import { OptionButtonGroup } from "@rehab-grid/ui/components/editor/OptionButtonGroup";
import { PrecautionSnippetDialog } from "@rehab-grid/ui/components/editor/PrecautionSnippetDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@rehab-grid/ui/components/wrapped/AlertDialog";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { Input } from "@rehab-grid/ui/components/wrapped/Input";
import { Label } from "@rehab-grid/ui/components/wrapped/Label";
import { Textarea } from "@rehab-grid/ui/components/wrapped/Textarea";
import {
  AlertTriangle,
  Bold,
  BookmarkPlus,
  BookOpen,
  Columns2,
  Copy,
  CopyCheck,
  FileText,
  MousePointerClick,
  Plus,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import { nanoid } from "nanoid";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

/**
 * 「全カードに反映」ボタン（見出しの横に置く小さなボタン）
 */
function ApplyToAllButton({
  title,
  disabled,
  onClick,
}: {
  title: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-6 gap-1 px-2 text-[11px] text-muted-foreground"
      title={title}
      // 用量・注意点・文字の見た目の 3 つのボタンを支援技術で区別できるよう、ツールチップと同じ名前にする
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
    >
      <CopyCheck className="size-3" />
      {APPLY_TO_ALL_LABEL}
    </Button>
  );
}

/**
 * 文字サイズ（標準 / 大 / 特大）と太字を選ぶ 1 行（説明用と注意点用で共通）
 */
function TextStyleControl({
  label,
  boldAriaLabel,
  size,
  isBold,
  onSizeChange,
  onBoldChange,
}: {
  /** 小見出し */
  label: string;
  /** 太字ボタンの名前（説明用と注意点用を支援技術で区別できるようにする） */
  boldAriaLabel: string;
  size: CardTextSize;
  isBold: boolean;
  onSizeChange: (size: CardTextSize) => void;
  onBoldChange: (isBold: boolean) => void;
}) {
  const labelId = useId();
  return (
    <div className="space-y-1">
      <p id={labelId} className="text-xs font-medium">
        {label}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <OptionButtonGroup
          options={CARD_TEXT_SIZE_OPTIONS}
          value={size}
          onChange={onSizeChange}
          labelledBy={labelId}
        />
        <Button
          variant="outline"
          size="sm"
          // 隣のサイズボタン（OptionButtonGroup）と高さ・枠線の太さをそろえる
          className="h-9 gap-1.5 border-2 bg-white aria-pressed:border-orange-500 aria-pressed:bg-orange-50 aria-pressed:text-orange-700"
          aria-label={boldAriaLabel}
          aria-pressed={isBold}
          onClick={() => onBoldChange(!isBold)}
        >
          <Bold className="size-3.5" />
          {BOLD_BUTTON_LABEL}
        </Button>
      </div>
    </div>
  );
}

/**
 * 入力欄の選択範囲を `**` で囲んで太字にするボタン（太字の部分を選んでいれば外す）
 */
function SelectionBoldButton({
  ariaLabel,
  inputRef,
  maxLength,
  disabled,
  onChange,
}: {
  /** ボタンの名前（どの入力欄のものかを支援技術で区別できるようにする） */
  ariaLabel: string;
  /** 対象の入力欄 */
  inputRef: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  /** 入力欄の最大文字数 */
  maxLength: number;
  disabled: boolean;
  /** 太字を切り替えた文章を受け取る（選択がない・囲めないときは呼ばれない） */
  onChange: (value: string) => void;
}) {
  const handleClick = () => {
    const input = inputRef.current;
    if (!input) return;
    const result = toggleBoldMarkup(
      input.value,
      input.selectionStart ?? 0,
      input.selectionEnd ?? 0,
      maxLength
    );
    if (!result) return;
    // 値が変わると選択が外れるため、画面に反映してから同じ文字を選び直す（続けて押すと元に戻せる）
    flushSync(() => onChange(result.value));
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-7 shrink-0 text-muted-foreground"
      title={SELECTION_BOLD_TOOLTIP}
      aria-label={ariaLabel}
      disabled={disabled}
      // 押したときに入力欄からフォーカスが移り、選択が見えなくなるのを防ぐ
      onMouseDown={(e) => e.preventDefault()}
      onClick={handleClick}
    >
      <Bold className="size-3.5" />
    </Button>
  );
}

/**
 * 注意点 1 件の入力欄（選択範囲の太字ボタン・削除ボタン・残り文字数付き）
 */
function PrecautionField({
  value,
  onInput,
  onBoldToggle,
  onRemove,
}: {
  value: string;
  /** 文字を入力したとき */
  onInput: (value: string) => void;
  /** 選択範囲の太字を切り替えたとき */
  onBoldToggle: (value: string) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-0.5">
      <div className="flex items-center gap-1">
        <Input
          ref={inputRef}
          value={value}
          onChange={(e) => onInput(e.target.value)}
          placeholder="注意点を入力"
          className="h-8 flex-1 text-xs"
          maxLength={TEXT_LIMITS.precaution}
        />
        <SelectionBoldButton
          ariaLabel={PRECAUTION_SELECTION_BOLD_ARIA_LABEL}
          inputRef={inputRef}
          maxLength={TEXT_LIMITS.precaution}
          disabled={value === ""}
          onChange={onBoldToggle}
        />
        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
          onClick={onRemove}
          aria-label="注意点を削除"
        >
          <X className="size-4" />
        </Button>
      </div>
      <p className="text-[10px] text-muted-foreground/60 text-right pr-17">
        残り {TEXT_LIMITS.precaution - value.length} 文字
      </p>
    </div>
  );
}

/**
 * プロパティパネルの Props
 */
export type PropertyPanelProps = {
  /** 選択中のアイテム */
  selectedItem: EditorItem | null;
  /**
   * アイテム変更時のコールバック
   *
   * @remarks
   * 入力欄の変更では options.mergeKey を渡す。同じキーの連続入力は 1 件の履歴にまとまる。
   */
  onItemChange: (
    id: string,
    updates: Partial<EditorItem>,
    options?: { mergeKey?: string }
  ) => void;
  /** アイテム削除時のコールバック（完了トーストは呼び出し側で表示する） */
  onItemDelete?: (id: string) => void;
  /** アイテム複製時のコールバック（未指定なら複製ボタンを表示しない） */
  onItemDuplicate?: (id: string) => void;
  /** カードをマイ運動に保存するコールバック（未指定なら保存ボタンを表示しない） */
  onSaveAsExerciseCard?: (item: EditorItem) => void;
  /**
   * 用量を全カードに反映するコールバック
   *
   * @remarks
   * 未指定なら反映ボタンを表示しない（カードが 1 枚のときは渡さない）
   */
  onApplyDosagesToAll?: (dosages: Dosages) => void;
  /**
   * 注意点を全カードに追加するコールバック
   *
   * @remarks
   * 未指定なら反映ボタンを表示しない（カードが 1 枚のときは渡さない）
   */
  onApplyPrecautionsToAll?: (values: string[]) => void;
  /**
   * 説明・注意点の文字の見た目を全カードに反映するコールバック
   *
   * @remarks
   * 未指定なら反映ボタンを表示しない（カードが 1 枚のときは渡さない）。
   * 標準のカードからは空のオブジェクトを渡し、ほかのカードを標準に戻せるようにする
   */
  onApplyTextStyleToAll?: (textStyle: CardTextStyle) => void;
  /**
   * 画像の編集ボタンが押されたときのコールバック
   *
   * @remarks
   * 未指定、またはカードに画像がないときはボタンを表示しない
   */
  onImageEdit?: (id: string) => void;
  /**
   * 「2分割で並べる」ボタンが押されたときのコールバック
   *
   * @remarks
   * 未指定、または選択中カードの画像がサンプル画像のときはボタンを表示しない
   * （取り込み画像カード・画像なしカードで表示する）
   */
  onTwoPanelEdit?: (id: string) => void;
  /**
   * サンプル画像の標準テキスト・用量を読み込むボタンが押されたときのコールバック
   *
   * @remarks
   * 未指定、または選択中カードの画像がプリセット付きサンプル画像でないときはボタンを表示しない
   */
  onApplySamplePreset?: (id: string) => void;
  /** 画像の処理中かどうか（処理中は画像編集・2分割ボタンを押せない） */
  isImageProcessing?: boolean;
  /** 用量の入力欄のラベル（デザイン設定の用量ラベル。省略時は LABELS の回数・セット・頻度） */
  dosageLabels?: DosageLabels;
};

/**
 * プロパティパネル（右サイドバー）
 *
 * 選択したカードの編集フォームを提供。
 * タイトル・説明・回数/セット/頻度・注意点・文字の見た目の編集が可能
 *
 * @param props - プロパティパネルの props
 */
export function PropertyPanel({
  selectedItem,
  onItemChange,
  onItemDelete,
  onItemDuplicate,
  onSaveAsExerciseCard,
  onApplyDosagesToAll,
  onApplyPrecautionsToAll,
  onApplyTextStyleToAll,
  onImageEdit,
  onTwoPanelEdit,
  onApplySamplePreset,
  isImageProcessing = false,
  dosageLabels = LABELS,
}: PropertyPanelProps) {
  // 削除確認ダイアログの状態
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  // 定型文選択ダイアログの状態
  const [showSnippetDialog, setShowSnippetDialog] = useState(false);
  // 説明の入力欄（選択範囲を太字にするときに読む）
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  /**
   * 削除ボタンクリック時にダイアログを表示
   */
  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  /**
   * 削除を確定
   */
  const handleConfirmDelete = () => {
    if (selectedItem && onItemDelete) {
      onItemDelete(selectedItem.id);
    }
    setShowDeleteDialog(false);
  };

  /**
   * 削除をキャンセル
   */
  const handleCancelDelete = () => {
    setShowDeleteDialog(false);
  };

  /**
   * ダイアログの開閉状態変更ハンドラー
   */
  const handleDialogOpenChange = (open: boolean) => {
    setShowDeleteDialog(open);
  };
  /**
   * dosagesフィールドの更新ヘルパー
   */
  const handleDosageChange = (
    field: "reps" | "sets" | "frequency",
    value: string
  ) => {
    if (!selectedItem) return;
    onItemChange(
      selectedItem.id,
      {
        dosages: {
          reps: selectedItem.dosages?.reps ?? "",
          sets: selectedItem.dosages?.sets ?? "",
          frequency: selectedItem.dosages?.frequency ?? "",
          [field]: value,
        },
      },
      { mergeKey: `${selectedItem.id}:dosages` }
    );
  };

  /**
   * 説明・注意点の文字の見た目を変更（1 クリックを 1 件の履歴にするため mergeKey は付けない）
   */
  const handleTextStyleChange = (updates: CardTextStyle) => {
    if (!selectedItem) return;
    onItemChange(selectedItem.id, {
      textStyle: { ...selectedItem.textStyle, ...updates },
    });
  };

  /**
   * 注意点を追加
   */
  const handleAddPrecaution = () => {
    if (!selectedItem) return;
    const currentPrecautions = selectedItem.precautions ?? [];
    const newPrecaution: Precaution = { id: nanoid(), value: "" };
    onItemChange(selectedItem.id, {
      precautions: [...currentPrecautions, newPrecaution],
    });
  };

  /**
   * 注意点を削除（IDで特定）
   */
  const handleRemovePrecaution = (precautionId: string) => {
    if (!selectedItem) return;
    const currentPrecautions = selectedItem.precautions ?? [];
    onItemChange(selectedItem.id, {
      precautions: currentPrecautions.filter((p) => p.id !== precautionId),
    });
  };

  /**
   * 注意点 1 件（IDで特定）の内容を変える更新を作る
   */
  const createPrecautionUpdates = (
    precautionId: string,
    value: string
  ): Partial<EditorItem> => ({
    precautions: (selectedItem?.precautions ?? []).map((p) =>
      p.id === precautionId ? { ...p, value } : p
    ),
  });

  /**
   * 定型文選択時のハンドラ
   * 選択された定型文を注意点として一括追加
   */
  const handleSnippetSelect = (values: string[]) => {
    if (!selectedItem) return;
    const currentPrecautions = selectedItem.precautions ?? [];

    // 新しい注意点を作成（最大数を超えないように）
    const remainingSlots = MAX_PRECAUTIONS_COUNT - currentPrecautions.length;
    const newPrecautions: Precaution[] = values
      .slice(0, remainingSlots)
      .map((value) => ({
        id: nanoid(),
        value,
      }));

    onItemChange(selectedItem.id, {
      precautions: [...currentPrecautions, ...newPrecautions],
    });
  };

  // 一度入力して消すと空文字の dosages が残るため、値の有無はトリム後の中身で判定する
  const hasDosages =
    selectedItem?.dosages !== undefined &&
    Object.values(selectedItem.dosages).some((value) => value.trim() !== "");
  const precautionValues = (selectedItem?.precautions ?? [])
    .map((precaution) => precaution.value)
    .filter((value) => value.trim() !== "");
  const textStyle = resolveCardTextStyle(selectedItem?.textStyle);
  const canTwoPanelEdit =
    selectedItem !== null &&
    onTwoPanelEdit !== undefined &&
    !isSampleImage(selectedItem.imageSource);
  const canApplySamplePreset =
    selectedItem !== null &&
    onApplySamplePreset !== undefined &&
    getSampleExercisePreset(selectedItem.imageSource) !== undefined;

  return (
    <div className="flex h-full flex-col">
      {/* 警告ラベル */}
      <p className="text-xs text-amber-600 font-medium shrink-0 pt-4 flex items-center justify-center gap-1">
        <AlertTriangle className="size-3.5" />
        {PROPERTY_PANEL_WARNING}
      </p>

      {selectedItem ? (
        /* 編集フォーム */
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-3">
            {/* 画像の編集・2分割で並べる・サンプル画像の標準テキスト読み込み */}
            {(selectedItem.imageSource !== "" &&
              (onImageEdit !== undefined || canApplySamplePreset)) ||
            canTwoPanelEdit ? (
              <div className="space-y-1">
                <Label>画像</Label>
                {selectedItem.imageSource !== "" &&
                onImageEdit !== undefined ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 bg-white"
                    disabled={isImageProcessing}
                    onClick={() => onImageEdit(selectedItem.id)}
                  >
                    <SquarePen className="size-3.5" />
                    {IMAGE_EDIT_LABEL}
                  </Button>
                ) : null}
                {canTwoPanelEdit ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 bg-white"
                    disabled={isImageProcessing}
                    title={TWO_PANEL_TOOLTIP}
                    onClick={() => onTwoPanelEdit(selectedItem.id)}
                  >
                    <Columns2 className="size-3.5" />
                    {TWO_PANEL_LABEL}
                  </Button>
                ) : null}
                {canApplySamplePreset ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 bg-white"
                    title={SAMPLE_PRESET_APPLY_TOOLTIP}
                    onClick={() => onApplySamplePreset(selectedItem.id)}
                  >
                    <BookOpen className="size-3.5" />
                    {SAMPLE_PRESET_APPLY_BUTTON_LABEL}
                  </Button>
                ) : null}
              </div>
            ) : null}

            {/* タイトル */}
            <div className="space-y-1">
              <Label htmlFor="item-title">運動名</Label>
              <Input
                id="item-title"
                value={selectedItem.title}
                onChange={(e) =>
                  onItemChange(
                    selectedItem.id,
                    { title: e.target.value },
                    { mergeKey: `${selectedItem.id}:title` }
                  )
                }
                placeholder="運動名を入力"
                maxLength={TEXT_LIMITS.title}
              />
              <p className="text-[10px] text-muted-foreground/60 text-right">
                残り {TEXT_LIMITS.title - selectedItem.title.length} 文字
              </p>
            </div>

            {/* 説明 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="item-description">説明</Label>
                <SelectionBoldButton
                  ariaLabel={DESCRIPTION_SELECTION_BOLD_ARIA_LABEL}
                  inputRef={descriptionRef}
                  maxLength={TEXT_LIMITS.description}
                  disabled={selectedItem.description === ""}
                  // 1 クリックを 1 件の履歴にするため mergeKey は付けない
                  onChange={(description) =>
                    onItemChange(selectedItem.id, { description })
                  }
                />
              </div>
              <Textarea
                ref={descriptionRef}
                id="item-description"
                value={selectedItem.description}
                onChange={(e) =>
                  onItemChange(
                    selectedItem.id,
                    { description: e.target.value },
                    { mergeKey: `${selectedItem.id}:description` }
                  )
                }
                placeholder="手順や方法を入力"
                rows={3}
                maxLength={TEXT_LIMITS.description}
              />
              <p className="text-[10px] text-muted-foreground/60 text-right">
                残り {TEXT_LIMITS.description - selectedItem.description.length}{" "}
                文字
              </p>
            </div>

            {/* 回数・セット・頻度（ラベルはデザイン設定の用量ラベルに合わせる） */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Label>
                  {dosageLabels.reps}・{dosageLabels.sets}・
                  {dosageLabels.frequency}
                </Label>
                {onApplyDosagesToAll ? (
                  <ApplyToAllButton
                    title={createApplyDosagesToAllTooltip(dosageLabels)}
                    disabled={!hasDosages}
                    onClick={() => {
                      if (selectedItem.dosages) {
                        onApplyDosagesToAll(selectedItem.dosages);
                      }
                    }}
                  />
                ) : null}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="dosage-reps" className="text-xs">
                    {dosageLabels.reps}
                  </Label>
                  <Input
                    id="dosage-reps"
                    value={selectedItem.dosages?.reps ?? ""}
                    onChange={(e) => handleDosageChange("reps", e.target.value)}
                    className="h-8 text-xs"
                    maxLength={TEXT_LIMITS.reps}
                  />
                  <p className="text-[10px] text-muted-foreground/60 text-right">
                    残り{" "}
                    {TEXT_LIMITS.reps -
                      (selectedItem.dosages?.reps ?? "").length}{" "}
                    文字
                  </p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="dosage-sets" className="text-xs">
                    {dosageLabels.sets}
                  </Label>
                  <Input
                    id="dosage-sets"
                    value={selectedItem.dosages?.sets ?? ""}
                    onChange={(e) => handleDosageChange("sets", e.target.value)}
                    className="h-8 text-xs"
                    maxLength={TEXT_LIMITS.sets}
                  />
                  <p className="text-[10px] text-muted-foreground/60 text-right">
                    残り{" "}
                    {TEXT_LIMITS.sets -
                      (selectedItem.dosages?.sets ?? "").length}{" "}
                    文字
                  </p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="dosage-frequency" className="text-xs">
                    {dosageLabels.frequency}
                  </Label>
                  <Input
                    id="dosage-frequency"
                    value={selectedItem.dosages?.frequency ?? ""}
                    onChange={(e) =>
                      handleDosageChange("frequency", e.target.value)
                    }
                    className="h-8 text-xs"
                    maxLength={TEXT_LIMITS.frequency}
                  />
                  <p className="text-[10px] text-muted-foreground/60 text-right">
                    残り{" "}
                    {TEXT_LIMITS.frequency -
                      (selectedItem.dosages?.frequency ?? "").length}{" "}
                    文字
                  </p>
                </div>
              </div>
            </div>

            {/* 注意点 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Label>注意点</Label>
                {onApplyPrecautionsToAll ? (
                  <ApplyToAllButton
                    title={APPLY_PRECAUTIONS_TO_ALL_TOOLTIP}
                    disabled={precautionValues.length === 0}
                    onClick={() => onApplyPrecautionsToAll(precautionValues)}
                  />
                ) : null}
              </div>
              <div className="space-y-1.5">
                {(selectedItem.precautions ?? []).map((precaution) => (
                  <PrecautionField
                    key={precaution.id}
                    value={precaution.value}
                    onInput={(value) =>
                      onItemChange(
                        selectedItem.id,
                        createPrecautionUpdates(precaution.id, value),
                        {
                          mergeKey: `${selectedItem.id}:precaution:${precaution.id}`,
                        }
                      )
                    }
                    // 1 クリックを 1 件の履歴にするため mergeKey は付けない
                    onBoldToggle={(value) =>
                      onItemChange(
                        selectedItem.id,
                        createPrecautionUpdates(precaution.id, value)
                      )
                    }
                    onRemove={() => handleRemovePrecaution(precaution.id)}
                  />
                ))}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5 bg-white"
                    onClick={handleAddPrecaution}
                    disabled={
                      (selectedItem.precautions?.length ?? 0) >=
                      MAX_PRECAUTIONS_COUNT
                    }
                  >
                    <Plus className="size-3.5" />
                    追加
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5 bg-white"
                    onClick={() => setShowSnippetDialog(true)}
                    disabled={
                      (selectedItem.precautions?.length ?? 0) >=
                      MAX_PRECAUTIONS_COUNT
                    }
                  >
                    <FileText className="size-3.5" />
                    {SNIPPET_BUTTON_LABEL}
                  </Button>
                </div>
              </div>
            </div>

            {/* 文字の見た目（説明・注意点の文字サイズと太字） */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>{CARD_TEXT_STYLE_LABEL}</Label>
                {onApplyTextStyleToAll ? (
                  <ApplyToAllButton
                    title={APPLY_TEXT_STYLE_TO_ALL_TOOLTIP}
                    // 標準のカードからも、ほかのカードを標準に戻せるようにする
                    disabled={false}
                    onClick={() =>
                      onApplyTextStyleToAll(selectedItem.textStyle ?? {})
                    }
                  />
                ) : null}
              </div>
              <TextStyleControl
                label={DESCRIPTION_TEXT_STYLE_LABEL}
                boldAriaLabel={DESCRIPTION_BOLD_BUTTON_ARIA_LABEL}
                size={textStyle.descriptionSize}
                isBold={textStyle.descriptionBold}
                onSizeChange={(descriptionSize) =>
                  handleTextStyleChange({ descriptionSize })
                }
                onBoldChange={(descriptionBold) =>
                  handleTextStyleChange({ descriptionBold })
                }
              />
              <TextStyleControl
                label={PRECAUTION_TEXT_STYLE_LABEL}
                boldAriaLabel={PRECAUTION_BOLD_BUTTON_ARIA_LABEL}
                size={textStyle.precautionSize}
                isBold={textStyle.precautionBold}
                onSizeChange={(precautionSize) =>
                  handleTextStyleChange({ precautionSize })
                }
                onBoldChange={(precautionBold) =>
                  handleTextStyleChange({ precautionBold })
                }
              />
              <p className="text-[10px] text-muted-foreground">
                {CARD_TEXT_STYLE_NOTE}
              </p>
            </div>

            {/* マイ運動に保存・複製・削除ボタン */}
            {onSaveAsExerciseCard || onItemDuplicate || onItemDelete ? (
              <div className="mt-4 space-y-2 border-t border-border/40 pt-3">
                {onSaveAsExerciseCard ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-2 bg-white"
                    title={EXERCISE_CARD_SAVE_TOOLTIP}
                    onClick={() => onSaveAsExerciseCard(selectedItem)}
                  >
                    <BookmarkPlus className="size-4 text-teal-600" />
                    {EXERCISE_CARD_SAVE_LABEL}
                  </Button>
                ) : null}
                {onItemDuplicate ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-2 bg-white"
                    onClick={() => onItemDuplicate(selectedItem.id)}
                  >
                    <Copy className="size-4" />
                    {DUPLICATE_BUTTON_LABEL}
                  </Button>
                ) : null}
                {onItemDelete ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-2 bg-white border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={handleDeleteClick}
                  >
                    <Trash2 className="size-4" />
                    このカードを削除
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        /* 空状態 */
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
          <div className="rounded-full bg-muted/30 p-3">
            <MousePointerClick className="size-5 text-muted-foreground/40" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              カードを選択
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground/60">
              編集するカードをクリックしてください
            </p>
          </div>
        </div>
      )}

      {/* 削除確認ダイアログ */}
      <AlertDialog
        open={showDeleteDialog}
        onOpenChange={handleDialogOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{DELETE_CONFIRM_TITLE}</AlertDialogTitle>
            <AlertDialogDescription>
              {DELETE_CONFIRM_DESCRIPTION}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelDelete}>
              キャンセル
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              削除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 定型文選択ダイアログ */}
      <PrecautionSnippetDialog
        open={showSnippetDialog}
        onOpenChange={setShowSnippetDialog}
        onSelect={handleSnippetSelect}
        currentCount={selectedItem?.precautions?.length ?? 0}
      />
    </div>
  );
}
