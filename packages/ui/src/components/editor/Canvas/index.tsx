"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import {
  ANIMATION_STAGGER_DELAY,
  BUTTON_ADD_CARD,
  CANVAS_DROP_FILES_TO_ADD_CARDS,
  CANVAS_DROP_FILES_TO_LIBRARY,
  CARD_KEYBOARD_INSTRUCTIONS,
  createPageBreakLabel,
  DOSAGE_DIVIDER_OPACITY,
  DRAG_HANDLE_KEYBOARD_INSTRUCTIONS,
  IMAGE_DRAG_TYPE,
  LABELS,
  LAYOUT_COLUMNS,
  MONOCHROME_COLORS,
} from "@rehab-grid/core/lib/constants";
import { type PdfLayoutEstimate } from "@rehab-grid/core/lib/pdf/layout";
import { getPdfSlideCardSize } from "@rehab-grid/core/lib/pdf/metrics";
import { cn } from "@rehab-grid/core/lib/utils";
import type {
  CheckTableType,
  DosageLabels,
  EditorItem,
  LayoutType,
  PageOrientation,
  PrintColorMode,
  SheetHeaderSettings,
  TextScale,
} from "@rehab-grid/core/types";
import { mixWithWhite } from "@rehab-grid/core/utils/color";
import { defaultIfEmpty } from "@rehab-grid/core/utils/defaultIfEmpty";
import { reorderEditorItems } from "@rehab-grid/core/utils/editor";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { ImagePlus } from "lucide-react";
import { Fragment, useCallback, useMemo, useState } from "react";

import { type InlineEditUpdates } from "./cardTypes";
import { PageEstimateBadge } from "./PageEstimateBadge";
import { SheetSummary } from "./SheetSummary";
import { SortableCard } from "./SortableCard";

/**
 * CSS 変数（--xxx）を含められる style の型
 */
type CssVariableStyle = React.CSSProperties & Record<`--${string}`, string>;

/**
 * カードの間に出す改ページの目安（グリッドの行の切れ目に、横幅いっぱいで置く）
 *
 * @remarks
 * 一覧（role="list"）の子は listitem だけにするため、支援技術からは隠す
 * （ページ数と改ページの位置はキャンバス上部の目安で伝わる）
 */
function PageBreakDivider({ page }: { page: number }) {
  return (
    <div
      aria-hidden="true"
      data-testid="page-break"
      className="col-span-full flex items-center gap-2 text-xs font-medium text-amber-800"
    >
      <span className="h-px flex-1 bg-amber-400" />
      {createPageBreakLabel(page)}
      <span className="h-px flex-1 bg-amber-400" />
    </div>
  );
}

/** OS（エクスプローラーなど）からファイルをドラッグしているときの dataTransfer.types の値 */
const FILES_DRAG_TYPE = "Files";

/** ポインタードラッグ開始のしきい値（8px 移動でクリックと区別） */
const POINTER_SENSOR_OPTIONS = {
  activationConstraint: {
    distance: 8,
  },
};

/** モバイルのタッチドラッグ開始のしきい値（200ms 長押しで開始） */
const TOUCH_SENSOR_OPTIONS = {
  activationConstraint: {
    delay: 200,
    tolerance: 5,
  },
};

/** キーボードでの並び替え時の座標計算設定 */
const KEYBOARD_SENSOR_OPTIONS = {
  coordinateGetter: sortableKeyboardCoordinates,
};

/** デスクトップのカードに付けるスクリーンリーダー向けの操作説明（dnd-kit の既定は英語） */
const DESKTOP_DND_ACCESSIBILITY = {
  screenReaderInstructions: {
    draggable: CARD_KEYBOARD_INSTRUCTIONS,
  },
};

/** モバイルの並べ替えハンドルに付けるスクリーンリーダー向けの操作説明 */
const MOBILE_DND_ACCESSIBILITY = {
  screenReaderInstructions: {
    draggable: DRAG_HANDLE_KEYBOARD_INSTRUCTIONS,
  },
};

/**
 * キャンバスへドラッグしているものの種類
 *
 * - image: 画像ライブラリの画像
 * - files: OS からの写真のファイル
 */
type CanvasDragKind = "image" | "files";

/**
 * カードの色を持つ CSS 変数の名前（既定値は globals.css。SortableCard がユーティリティやインライン style で参照する）
 */
const CARD_CSS_VARIABLES = {
  /** 運動カードの枠線 */
  cardBorder: "--card-border-color",
  /** 用量の区切り線 */
  dosageDivider: "--dosage-accent-light",
  /** 用量のラベル */
  dosageLabel: "--dosage-label",
  /** カード番号バッジの背景 */
  cardNumberBackground: "--card-number-bg",
  /** 注意点の背景 */
  precautionBackground: "--precaution-bg",
  /** 注意点の枠線 */
  precautionBorder: "--precaution-border",
  /** 注意点の見出し */
  precautionTitle: "--precaution-title",
  /** 注意点の本文 */
  precautionText: "--precaution-text",
} as const;

/**
 * テーマカラーと印刷の色づかいから、カードの色を持つ CSS 変数を求める
 *
 * @remarks
 * 変数はスクロールコンテナに設定し、子孫のカードに効かせる。
 * 白黒モードは PDF と同じ MONOCHROME_COLORS を使う。
 *
 * @param themeColor - テーマカラー（省略時は globals.css の既定色のまま）
 * @param printColorMode - 印刷の色づかい
 * @returns style に渡す CSS 変数（上書きしない場合は undefined）
 */
function getCardColorVariables(
  themeColor: string | undefined,
  printColorMode: PrintColorMode
): CssVariableStyle | undefined {
  if (printColorMode === "monochrome") {
    return {
      [CARD_CSS_VARIABLES.cardBorder]: MONOCHROME_COLORS.cardBorder,
      [CARD_CSS_VARIABLES.dosageDivider]: MONOCHROME_COLORS.dosageDivider,
      [CARD_CSS_VARIABLES.dosageLabel]: MONOCHROME_COLORS.dosageLabel,
      [CARD_CSS_VARIABLES.cardNumberBackground]:
        MONOCHROME_COLORS.cardNumberBackground,
      [CARD_CSS_VARIABLES.precautionBackground]:
        MONOCHROME_COLORS.precautionBackground,
      [CARD_CSS_VARIABLES.precautionBorder]: MONOCHROME_COLORS.precautionBorder,
      [CARD_CSS_VARIABLES.precautionTitle]: MONOCHROME_COLORS.precautionTitle,
      [CARD_CSS_VARIABLES.precautionText]: MONOCHROME_COLORS.precautionText,
    };
  }
  if (themeColor === undefined) return undefined;
  return {
    [CARD_CSS_VARIABLES.cardBorder]: themeColor,
    // 用量の区切り線は PDF と同じく白地と合成した不透明色
    [CARD_CSS_VARIABLES.dosageDivider]: mixWithWhite(
      themeColor,
      DOSAGE_DIVIDER_OPACITY
    ),
    [CARD_CSS_VARIABLES.cardNumberBackground]: themeColor,
  };
}

/**
 * Canvas コンポーネントの Props
 */
export type CanvasProps = {
  /** 表示するアイテムのリスト */
  items: EditorItem[];
  /** アイテムの順序が変更されたときのコールバック */
  onItemsChange: (items: EditorItem[]) => void;
  /** 現在のレイアウトタイプ */
  layoutType: LayoutType;
  /** テーマカラー（#RRGGBB。カードの枠線・用量の区切り線・カード番号の色に使う。省略時は globals.css の既定色） */
  themeColor?: string;
  /** 印刷の色づかい（白黒ではテーマカラーの代わりに slate 系の色を使い、注意点の塗りつぶしをなくす。省略時はカラー） */
  printColorMode?: PrintColorMode;
  /** カード内の文字サイズ（省略時は「小」） */
  textScale?: TextScale;
  /** 用紙の向きの設定（PDF の説明・注意点省略位置の計算に使う。省略時は自動） */
  pageOrientation?: PageOrientation;
  /** カード番号を表示するか（省略時は表示しない） */
  showCardNumbers?: boolean;
  /** 用量のラベル（省略時は LABELS の回数・セット・頻度） */
  dosageLabels?: DosageLabels;
  /** PDF ヘッダーの項目（キャンバス上部の要約表示に使う） */
  sheetHeader?: SheetHeaderSettings;
  /** 実施チェック表（キャンバス上部の要約表示に使う） */
  checkTable?: CheckTableType;
  /**
   * キャンバス上部の要約が押されたときのコールバック（ヘッダー・チェック表の設定を開く）
   *
   * @remarks
   * sheetHeader・checkTable と一緒に渡したときだけ、カードがあれば要約を表示する
   */
  onSheetSettingsClick?: () => void;
  /**
   * PDF のページ収容の見積もり（キャンバス上部の A4 ページ数の目安と、カードの間の改ページの目安に使う）
   *
   * @remarks
   * items と同じ並び順で見積もったもの。省略時は目安を出さない
   */
  pageEstimate?: PdfLayoutEstimate;
  /**
   * カード上でタイトル・用量を編集して確定したときのコールバック（デスクトップのみ）
   *
   * @remarks
   * 省略時はカード上で編集できない
   */
  onItemInlineEdit?: (itemId: string, updates: InlineEditUpdates) => void;
  /** 選択中のアイテムID */
  selectedItemId?: string | null;
  /** アイテムが選択されたときのコールバック */
  onItemSelect?: (itemId: string | null) => void;
  /** カード追加ボタンが押されたときのコールバック（モバイルのグリッド末尾のボタン） */
  onAddCard?: () => void;
  /**
   * カードが 1 枚も無いときに描く内容
   *
   * @remarks
   * Canvas はストアを読まないため、写真・テンプレートの入口は呼び出し側で組み立てて渡す。
   * 省略時は何も描かない（DB の初期読み込み中のちらつきを防ぐため、呼び出し側があえて省くこともある）
   */
  emptyState?: React.ReactNode;
  /** 画像がカードにドロップされたときのコールバック */
  onImageDrop?: (itemId: string, imageId: string) => void;
  /** 画像IDからサムネイルURLへのマッピング */
  imageUrls?: Map<string, string>;
  /** 画像付きで新規カードを追加するコールバック（キャンバス空きエリアへのドロップ用） */
  onAddCardWithImage?: (imageId: string) => void;
  /**
   * OS からファイルがドロップされたときのコールバック（写真を取り込み、1 枚につき 1 枚のカードを作る）
   *
   * @remarks
   * カードの上に落としたときも、キャンバスに落としたのと同じく呼ぶ。
   * 上限に達していても呼ぶ（画像ライブラリへの取り込みと上限の案内は呼び出し側で行う）。
   * 省略時はファイルのドロップを受け付けない
   */
  onFilesDrop?: (files: File[]) => void;
  /** カード追加が可能かどうか（最大数チェック用） */
  canAddCard?: boolean;
  /** カードの複製ボタン（デスクトップのホバーアクション）が押されたときのコールバック */
  onItemDuplicate?: (itemId: string) => void;

  // モバイル用プロパティ
  /** 画像領域がタップされたときのコールバック（モバイル用） */
  onImageAreaClick?: (itemId: string) => void;
  /** 設定アイコンがタップされたときのコールバック（モバイル用） */
  onSettingsClick?: (itemId: string) => void;
  /** モバイルモードかどうか */
  isMobile?: boolean;
};

/**
 * グリッドキャンバスコンポーネント
 *
 * 自主トレーニング指導箋のカードをグリッド表示し、
 * ドラッグ＆ドロップで順序を入れ替えられる編集領域
 *
 * @example
 * ```tsx
 * <Canvas
 *   items={items}
 *   onItemsChange={setItems}
 *   layoutType="grid2"
 *   selectedItemId={selectedId}
 *   onItemSelect={setSelectedId}
 * />
 * ```
 */
export function Canvas({
  items,
  onItemsChange,
  layoutType,
  themeColor,
  printColorMode = "color",
  textScale = "standard",
  pageOrientation = "auto",
  showCardNumbers = false,
  dosageLabels,
  sheetHeader,
  checkTable,
  onSheetSettingsClick,
  pageEstimate,
  onItemInlineEdit,
  selectedItemId,
  onItemSelect,
  onAddCard,
  emptyState,
  onImageDrop,
  imageUrls,
  onAddCardWithImage,
  onFilesDrop,
  canAddCard = true,
  onItemDuplicate,
  onImageAreaClick,
  onSettingsClick,
  isMobile = false,
}: CanvasProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [canvasDragKind, setCanvasDragKind] = useState<CanvasDragKind | null>(
    null
  );

  // ドラッグセンサーの設定（オプション参照を固定し、dnd-kit InternalContext の毎レンダー再生成を防ぐ）
  const sensors = useSensors(
    useSensor(PointerSensor, POINTER_SENSOR_OPTIONS),
    useSensor(TouchSensor, TOUCH_SENSOR_OPTIONS),
    useSensor(KeyboardSensor, KEYBOARD_SENSOR_OPTIONS)
  );

  // カードの並び順が変わらない限り SortableContext.items の参照を固定し、非編集カードの再描画を防ぐ
  const itemIdsKey = items.map((item) => item.id).join("\n");
  const itemIds = useMemo(
    () => (itemIdsKey === "" ? [] : itemIdsKey.split("\n")),
    [itemIdsKey]
  );

  // グリッドの列数を取得（モバイルでは常に1列表示）
  // 注意: layoutType はストアに保持され、PDF出力時には設定値が使用される
  const columns = isMobile ? 1 : LAYOUT_COLUMNS[layoutType];

  /**
   * ドラッグ開始時の処理
   */
  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  }, []);

  /**
   * ドラッグ終了時の処理
   */
  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      const newItems = reorderEditorItems(
        items,
        String(active.id),
        over ? String(over.id) : null
      );

      if (newItems !== null) {
        onItemsChange(newItems);
      }

      setActiveId(null);
    },
    [items, onItemsChange]
  );

  /**
   * ドラッグが取り消されたとき（Esc など）の処理（並び順は変えない）
   */
  const handleDragCancel = useCallback(() => {
    setActiveId(null);
  }, []);

  /**
   * キャンバス背景クリックで選択解除
   *
   * @remarks
   * カードが無いとき（空の状態の「カードを追加」など）は選択解除を走らせない。
   * 追加直後のクリックがバブリングして新規カードの自動選択を外してしまうのを防ぐ
   */
  const handleCanvasClick = useCallback(() => {
    if (items.length === 0) return;
    onItemSelect?.(null);
  }, [items.length, onItemSelect]);

  /**
   * キャンバス内にフォーカスがあるときの Esc で選択解除（フォーカスは動かさない）
   *
   * @remarks
   * カードをつかんでいる間の Esc は並べ替えの取り消しだけに使う。
   * カード上の入力欄の Esc（編集の取り消し）は、入力欄が伝播を止めるためここには届かない
   */
  const handleCanvasKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key !== "Escape" || activeId !== null) return;
      onItemSelect?.(null);
    },
    [activeId, onItemSelect]
  );

  /**
   * カード追加クリック時の処理
   */
  const handleAddCardClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onAddCard?.();
    },
    [onAddCard]
  );

  // テーマカラー・白黒モードをカードの色（CSS 変数）に反映する
  const themeStyle = getCardColorVariables(themeColor, printColorMode);

  const sheetSummary =
    sheetHeader !== undefined &&
    checkTable !== undefined &&
    onSheetSettingsClick !== undefined ? (
      <SheetSummary
        header={sheetHeader}
        checkTable={checkTable}
        onClick={onSheetSettingsClick}
      />
    ) : null;

  const isSlide = layoutType === "slide";
  const slideCardSize = isSlide ? getPdfSlideCardSize() : null;

  // 改ページの目安（各ページの先頭のカードの位置 → ページ番号）。モバイルは常に 1 列表示で
  // グリッドの行の切れ目と PDF の改ページが一致しないため、区切り線を出さない
  // （スライドは PDF も 1 ページ 1 枚で一致するため出す）
  const pageStartByIndex = new Map(
    (isMobile && !isSlide) || pageEstimate === undefined
      ? []
      : pageEstimate.firstCardIndexByPage
          .map((index, page) => [index, page + 1] as const)
          .filter(([index]) => index > 0)
  );

  // アクティブなアイテム（ドラッグ中のオーバーレイ用）
  const activeItem =
    activeId !== null ? items.find((item) => item.id === activeId) : null;
  const activeItemTitle = defaultIfEmpty(
    activeItem?.title ?? "",
    LABELS.untitledExercise
  );

  /**
   * キャンバスへのドラッグオーバー時の処理
   */
  const handleCanvasDragOver = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      const { types } = e.dataTransfer;
      let kind: CanvasDragKind | null = null;
      if (
        canAddCard &&
        onAddCardWithImage !== undefined &&
        types.includes(IMAGE_DRAG_TYPE)
      ) {
        kind = "image";
      } else if (onFilesDrop !== undefined && types.includes(FILES_DRAG_TYPE)) {
        kind = "files";
      }
      if (kind === null) return;

      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      setCanvasDragKind(kind);
    },
    [canAddCard, onAddCardWithImage, onFilesDrop]
  );

  /**
   * キャンバスからのドラッグリーブ時の処理
   */
  const handleCanvasDragLeave = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      // キャンバス内の子要素間を移動しただけの場合は何もしない
      if (
        e.relatedTarget instanceof Node &&
        e.currentTarget.contains(e.relatedTarget)
      ) {
        return;
      }
      setCanvasDragKind(null);
    },
    []
  );

  /**
   * キャンバスへのドロップ時の処理（新規カード作成）
   *
   * @remarks
   * 受け付ける対象（OS ファイルまたは画像ライブラリの画像）のときだけ preventDefault する。
   * 無条件で止めると、カード上のインライン編集 input へのテキストドロップまで妨げてしまうため
   */
  const handleCanvasDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      setCanvasDragKind(null);

      // OS からのファイルは、上限に達していても渡す（画像ライブラリには取り込み、上限を案内するため）
      const { files } = e.dataTransfer;
      if (onFilesDrop !== undefined && files.length > 0) {
        e.preventDefault();
        onFilesDrop(Array.from(files));
        return;
      }

      const imageId = e.dataTransfer.getData(IMAGE_DRAG_TYPE);
      if (imageId !== "") {
        e.preventDefault();
        // 最大数に達している場合はカード追加をスキップ
        if (canAddCard && onAddCardWithImage) {
          onAddCardWithImage(imageId);
        }
      }
    },
    [onAddCardWithImage, onFilesDrop, canAddCard]
  );

  /**
   * キャンバスのドラッグオーバー状態をリセット（カード内ドロップ時用）
   */
  const handleCanvasDragEnd = useCallback(() => {
    setCanvasDragKind(null);
  }, []);

  return (
    // region は操作部品ではないため、中から伝わるイベントは外側のこの要素で受ける
    <div
      role="presentation"
      className="h-full"
      onClick={handleCanvasClick}
      onKeyDown={handleCanvasKeyDown}
      onDragOver={handleCanvasDragOver}
      onDragLeave={handleCanvasDragLeave}
      onDrop={handleCanvasDrop}
    >
      <div
        data-testid="canvas"
        role="region"
        aria-label="キャンバス"
        className="relative flex h-full flex-col"
      >
        {/* 背景装飾 */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-20 -top-20 size-80 rounded-full bg-primary/5 blur-[100px]" />
          <div className="absolute -bottom-20 -left-20 size-60 rounded-full bg-accent-secondary/5 blur-[80px]" />
        </div>

        {/* ドラッグオーバー時の視覚効果（子要素への出入りで dragleave がちらつかないよう、文字ごとポインターを通す） */}
        {canvasDragKind !== null ? (
          <div
            data-testid="canvas-drag-overlay"
            className="pointer-events-none absolute inset-2 z-50 flex items-center justify-center rounded-xl border-2 border-dashed border-primary-active bg-primary-active/20 transition-all"
          >
            {canvasDragKind === "files" ? (
              <span className="rounded-full bg-white/95 px-5 py-2 text-sm font-semibold text-primary shadow-md">
                {canAddCard
                  ? CANVAS_DROP_FILES_TO_ADD_CARDS
                  : CANVAS_DROP_FILES_TO_LIBRARY}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* グリッドコンテナ（テーマカラーは CSS 変数の上書きで子孫のカードに効かせる） */}
        <div
          data-testid="canvas-scroll"
          className={cn(
            "relative flex-1 overflow-auto pb-20",
            isMobile ? "px-6 pt-20" : "p-6"
          )}
          style={themeStyle}
        >
          {/* ヘッダー・チェック表はキャンバスに描かないため、PDF に出る内容の要約と A4 ページ数の目安を出す */}
          {items.length > 0 && (sheetSummary !== null || pageEstimate !== undefined) ? (
            <div className="mb-4 flex flex-wrap gap-2">
              {sheetSummary}
              {pageEstimate !== undefined ? (
                <PageEstimateBadge estimate={pageEstimate} />
              ) : null}
            </div>
          ) : null}

          {items.length === 0 ? (
            emptyState
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
              accessibility={
                isMobile ? MOBILE_DND_ACCESSIBILITY : DESKTOP_DND_ACCESSIBILITY
              }
            >
              <SortableContext
                items={itemIds}
                strategy={rectSortingStrategy}
              >
                <div
                  data-testid="canvas-grid"
                  role="list"
                  className="grid gap-4"
                  style={{
                    gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))`,
                  }}
                >
                  {items.map((item, index) => (
                    <Fragment key={item.id}>
                      {pageStartByIndex.has(index) ? (
                        <PageBreakDivider page={pageStartByIndex.get(index) ?? 0} />
                      ) : null}
                    <div
                      role="listitem"
                      style={{
                        animationDelay: `${String(index * ANIMATION_STAGGER_DELAY)}s`,
                      }}
                    >
                      <SortableCard
                        item={item}
                        isSelected={selectedItemId === item.id}
                        onClick={onItemSelect}
                        isDragging={activeId === item.id}
                        onImageDrop={onImageDrop}
                        imageUrl={
                          item.imageSource === ""
                            ? undefined
                            : imageUrls?.get(item.imageSource)
                        }
                        onCanvasDragEnd={handleCanvasDragEnd}
                        onDuplicate={onItemDuplicate}
                        onImageAreaClick={onImageAreaClick}
                        onSettingsClick={onSettingsClick}
                        isMobile={isMobile}
                        layoutType={layoutType}
                        textScale={textScale}
                        pageOrientation={pageOrientation}
                        cardNumber={showCardNumbers ? index + 1 : undefined}
                        dosageLabels={dosageLabels}
                        printColorMode={printColorMode}
                        onInlineEdit={isMobile ? undefined : onItemInlineEdit}
                      />
                    </div>
                    </Fragment>
                  ))}
                </div>
              </SortableContext>

              {/* ドラッグオーバーレイ */}
              <DragOverlay>
                {activeItem ? (
                  <div className="rounded-xl border border-primary bg-card shadow-2xl opacity-95">
                    {slideCardSize !== null ? (
                      // スライドは横長のカードと同じ比率の箱にする
                      <div
                        className="flex flex-col gap-3 p-4"
                        style={{
                          aspectRatio: slideCardSize.width / slideCardSize.height,
                        }}
                      >
                        <h3 className="font-semibold text-sm">
                          {activeItemTitle}
                        </h3>
                        <div className="w-1/2 flex-1 rounded-lg bg-muted/30" />
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 p-4">
                        <div className="aspect-4/3 rounded-lg bg-muted/30" />
                        <h3 className="font-semibold text-sm">
                          {activeItemTitle}
                        </h3>
                      </div>
                    )}
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )}

          {/* デスクトップ用: キャンバス下部の余白（D&Dで新規カード追加しやすくする） */}
          {!isMobile && items.length > 0 ? (
            <div className="min-h-25" aria-hidden="true" />
          ) : null}

          {/* モバイル用: グリッド下部のカード追加ボタン（スクロール末尾に表示） */}
          {isMobile && items.length > 0 ? (
            <div className="mt-4 px-4 pb-4">
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2 bg-white"
                onClick={handleAddCardClick}
                disabled={!canAddCard}
              >
                <ImagePlus className="size-4" />
                {BUTTON_ADD_CARD}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
