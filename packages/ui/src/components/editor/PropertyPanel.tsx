"use client";

import {
  APPLY_PRECAUTIONS_TO_ALL_TOOLTIP,
  APPLY_TO_ALL_LABEL,
  createApplyDosagesToAllTooltip,
  DELETE_CARD_BUTTON_LABEL,
  DELETE_CARD_BUTTON_SHORT_LABEL,
  DELETE_CONFIRM_DESCRIPTION,
  DELETE_CONFIRM_TITLE,
  DESCRIPTION_SELECTION_BOLD_ARIA_LABEL,
  DOSAGE_SECTION_LABEL,
  DUPLICATE_BUTTON_LABEL,
  DUPLICATE_BUTTON_SHORT_LABEL,
  EXERCISE_CARD_SAVE_LABEL,
  EXERCISE_CARD_SAVE_TOOLTIP,
  getSampleExercisePreset,
  IMAGE_EDIT_LABEL,
  isSampleImage,
  LABELS,
  MAX_PRECAUTIONS_COUNT,
  PRECAUTION_SELECTION_BOLD_ARIA_LABEL,
  PROPERTY_PANEL_WARNING,
  SAMPLE_PRESET_APPLY_BUTTON_LABEL,
  SAMPLE_PRESET_APPLY_TOOLTIP,
  SELECTION_BOLD_TOOLTIP,
  SNIPPET_BUTTON_LABEL,
  TEXT_LIMITS,
  TWO_PANEL_LABEL,
  TWO_PANEL_TOOLTIP,
} from "@rehab-grid/core/lib/constants";
import { cn } from "@rehab-grid/core/lib/utils";
import {
  type BadgeType,
  type DosageLabels,
  type Dosages,
  type EditorItem,
  type Precaution,
} from "@rehab-grid/core/types";
import { toggleBoldMarkup } from "@rehab-grid/core/utils/boldMarkup";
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
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

/** 用量の欄（表示順） */
const DOSAGE_FIELDS: readonly BadgeType[] = ["reps", "sets", "frequency"];

/** 残りがこの文字数以下になったら、入力していないときも残り文字数を出す */
const REMAINING_COUNT_THRESHOLD = 3;

/** 画像の横に縦に並べる操作ボタンのクラス */
const IMAGE_ACTION_CLASS_NAME =
  "h-auto min-h-7 max-w-full justify-start gap-1.5 whitespace-normal px-2 py-1 text-left text-xs";

/** 各項目の見出しのクラス（入力欄の名前として目に入りやすくする） */
const FIELD_LABEL_CLASS_NAME = "text-[13px] font-semibold text-foreground";

/**
 * 残り文字数（入力中か、残りが少ないときだけ見せる）
 *
 * @remarks
 * 入力欄の上の見出しの行に置く。下に置くと、フォーカスが外れて消えた瞬間に後ろのボタンの位置が
 * ずれ、押したはずのクリックが外れてしまう。親の要素に `group/field` を付けて使う
 */
function RemainingCount({
  length,
  maxLength,
}: {
  length: number;
  maxLength: number;
}) {
  const remaining = maxLength - length;
  return (
    <p
      className={cn(
        "whitespace-nowrap text-[10px] text-muted-foreground",
        remaining > REMAINING_COUNT_THRESHOLD &&
          "hidden group-focus-within/field:block"
      )}
    >
      残り {remaining} 文字
    </p>
  );
}

/**
 * 残りが少ないときだけ、欄の下に出す残り文字数（見出しの行に置く幅がない注意点・用量用）
 *
 * @remarks
 * フォーカスの有無では切り替えない（消えたときに下のボタンの位置がずれるため）
 */
function NearLimitCount({
  length,
  maxLength,
}: {
  length: number;
  maxLength: number;
}) {
  const remaining = maxLength - length;
  if (remaining > REMAINING_COUNT_THRESHOLD) return null;
  return (
    <p className="text-[10px] text-muted-foreground">残り {remaining} 文字</p>
  );
}

/**
 * パネルの下端に固定するカード操作のボタン（アイコンの下に短いラベル）
 */
function CardActionButton({
  icon,
  label,
  shortLabel = label,
  title,
  className,
  onClick,
}: {
  icon: React.ReactNode;
  /** ボタンの名前（支援技術向け） */
  label: string;
  /** 表示するラベル（省略時は label） */
  shortLabel?: string;
  title?: string;
  className?: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      className={cn(
        "h-auto flex-1 flex-col gap-1 px-1 py-2 text-[11px] font-medium",
        className
      )}
      title={title}
      aria-label={label}
      onClick={onClick}
    >
      {icon}
      {shortLabel}
    </Button>
  );
}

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
      // 用量と注意点のボタンを支援技術で区別できるよう、ツールチップと同じ名前にする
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
 * 入力欄の選択範囲を `**` で囲んで太字にするボタン（太字の部分を選んでいれば外す）
 */
function SelectionBoldButton({
  ariaLabel,
  inputRef,
  maxLength,
  disabled,
  className,
  onChange,
}: {
  /** ボタンの名前（どの入力欄のものかを支援技術で区別できるようにする） */
  ariaLabel: string;
  /** 対象の入力欄 */
  inputRef: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  /** 入力欄の最大文字数 */
  maxLength: number;
  disabled: boolean;
  className?: string;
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
      className={cn("size-7 shrink-0 text-muted-foreground", className)}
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
 * 注意点 1 件の入力欄（削除ボタン付き。太字ボタンは入力中だけ、残り文字数は残りが少ないときだけ出す）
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
    <div className="group/precaution space-y-0.5">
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
          // 出し入れで入力欄の幅が変わると、押した位置とカーソルがずれるため、場所は空けておく
          className="invisible group-focus-within/precaution:visible"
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
      <NearLimitCount
        length={value.length}
        maxLength={TEXT_LIMITS.precaution}
      />
    </div>
  );
}

/**
 * プロパティパネルの Props
 */
export type PropertyPanelProps = {
  /** 選択中のアイテム */
  selectedItem: EditorItem | null;
  /** 選択中のアイテムの画像の URL（読み込み前・画像なしは undefined） */
  imageUrl?: string;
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
 * プロパティパネル（右パネルの「カードの編集」・モバイルの「カード編集」）
 *
 * 選択したカードの編集フォームを提供。
 * タイトル・説明・回数/セット/頻度・注意点の編集が可能。
 * 文字サイズなど指導箋全体の見た目は、デザイン設定（DesignSettingsForm）で変える
 *
 * @param props - プロパティパネルの props
 */
export function PropertyPanel({
  selectedItem,
  imageUrl,
  onItemChange,
  onItemDelete,
  onItemDuplicate,
  onSaveAsExerciseCard,
  onApplyDosagesToAll,
  onApplyPrecautionsToAll,
  onImageEdit,
  onTwoPanelEdit,
  onApplySamplePreset,
  isImageProcessing = false,
  dosageLabels = LABELS,
}: PropertyPanelProps) {
  // モバイルでは、隠れた右パネルとサイドバーの両方に描画されるため、入力欄の id を重複させない
  const fieldIdPrefix = useId();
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
  const handleDosageChange = (field: BadgeType, value: string) => {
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
          <div className="space-y-4">
            {/* 画像の編集・2分割で並べる・サンプル画像の標準テキスト読み込み */}
            {(selectedItem.imageSource !== "" &&
              (onImageEdit !== undefined || canApplySamplePreset)) ||
            canTwoPanelEdit ? (
              <div className="flex items-center gap-2">
                {imageUrl !== undefined ? (
                  <Image
                    src={imageUrl}
                    alt=""
                    width={80}
                    height={56}
                    className="h-14 w-20 shrink-0 rounded-md border border-border/40 bg-white object-contain"
                    unoptimized
                    draggable={false}
                  />
                ) : null}
                <div className="flex min-w-0 flex-col items-start">
                  {selectedItem.imageSource !== "" &&
                  onImageEdit !== undefined ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className={IMAGE_ACTION_CLASS_NAME}
                      disabled={isImageProcessing}
                      onClick={() => onImageEdit(selectedItem.id)}
                    >
                      <SquarePen className="size-3.5" />
                      {IMAGE_EDIT_LABEL}
                    </Button>
                  ) : null}
                  {canTwoPanelEdit ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className={IMAGE_ACTION_CLASS_NAME}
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
                      variant="ghost"
                      size="sm"
                      className={IMAGE_ACTION_CLASS_NAME}
                      title={SAMPLE_PRESET_APPLY_TOOLTIP}
                      onClick={() => onApplySamplePreset(selectedItem.id)}
                    >
                      <BookOpen className="size-3.5 shrink-0" />
                      {SAMPLE_PRESET_APPLY_BUTTON_LABEL}
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* タイトル */}
            <div className="group/field space-y-1">
              <div className="flex min-h-5 items-center justify-between gap-2">
                <Label
                  htmlFor={`${fieldIdPrefix}-title`}
                  className={FIELD_LABEL_CLASS_NAME}
                >
                  運動名
                </Label>
                <RemainingCount
                  length={selectedItem.title.length}
                  maxLength={TEXT_LIMITS.title}
                />
              </div>
              <Input
                id={`${fieldIdPrefix}-title`}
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
            </div>

            {/* 説明 */}
            <div className="group/field space-y-1">
              <div className="flex items-center gap-2">
                <Label
                  htmlFor={`${fieldIdPrefix}-description`}
                  className={cn(FIELD_LABEL_CLASS_NAME, "mr-auto")}
                >
                  説明
                </Label>
                <RemainingCount
                  length={selectedItem.description.length}
                  maxLength={TEXT_LIMITS.description}
                />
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
                id={`${fieldIdPrefix}-description`}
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
            </div>

            {/* 用量（各欄のラベルはデザイン設定の用量ラベルに合わせる） */}
            <div className="space-y-1">
              <div className="flex min-h-6 items-center justify-between gap-2">
                <p className={FIELD_LABEL_CLASS_NAME}>{DOSAGE_SECTION_LABEL}</p>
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
                {DOSAGE_FIELDS.map((field) => {
                  const value = selectedItem.dosages?.[field] ?? "";
                  return (
                    <div key={field} className="space-y-1">
                      <Label htmlFor={`${fieldIdPrefix}-${field}`}>
                        {dosageLabels[field]}
                      </Label>
                      <Input
                        id={`${fieldIdPrefix}-${field}`}
                        value={value}
                        onChange={(e) =>
                          handleDosageChange(field, e.target.value)
                        }
                        className="h-8 text-xs"
                        maxLength={TEXT_LIMITS[field]}
                      />
                      <NearLimitCount
                        length={value.length}
                        maxLength={TEXT_LIMITS[field]}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 注意点 */}
            <div className="space-y-1">
              <div className="flex min-h-6 items-center justify-between gap-2">
                <p className={FIELD_LABEL_CLASS_NAME}>注意点</p>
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

      {/* マイ運動に保存・複製・削除（スクロールしても見えるよう下端に固定する） */}
      {selectedItem &&
      (onSaveAsExerciseCard ?? onItemDuplicate ?? onItemDelete) ? (
        <div className="flex shrink-0 gap-1 border-t border-border/40 px-2 py-1">
          {onSaveAsExerciseCard ? (
            <CardActionButton
              icon={<BookmarkPlus className="size-4 text-teal-600" />}
              label={EXERCISE_CARD_SAVE_LABEL}
              title={EXERCISE_CARD_SAVE_TOOLTIP}
              onClick={() => onSaveAsExerciseCard(selectedItem)}
            />
          ) : null}
          {onItemDuplicate ? (
            <CardActionButton
              icon={<Copy className="size-4" />}
              label={DUPLICATE_BUTTON_LABEL}
              shortLabel={DUPLICATE_BUTTON_SHORT_LABEL}
              onClick={() => onItemDuplicate(selectedItem.id)}
            />
          ) : null}
          {onItemDelete ? (
            <CardActionButton
              icon={<Trash2 className="size-4" />}
              label={DELETE_CARD_BUTTON_LABEL}
              shortLabel={DELETE_CARD_BUTTON_SHORT_LABEL}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={handleDeleteClick}
            />
          ) : null}
        </div>
      ) : null}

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
