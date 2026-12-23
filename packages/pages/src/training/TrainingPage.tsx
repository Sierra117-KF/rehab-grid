"use client";

import {
  APPLY_PRECAUTIONS_ALL_AT_LIMIT_MESSAGE,
  APPLY_TO_ALL_NO_TARGET_MESSAGE,
  buildItemUpdatesFromPreset,
  CREATE_CARDS_STALE_MESSAGE,
  createApplyToAllSuccessMessage,
  createCardsFromImagesMessage,
  createCardsSkippedAtLimitMessage,
  createImagesFailedMessage,
  createMaxItemCountReachedMessage,
  createNonImageFilesIgnoredMessage,
  DELETE_SUCCESS_MESSAGE,
  type Dosages,
  getSampleExercisePreset,
  isItemMatchingPreset,
  isItemUnedited,
  MAX_ITEM_COUNT,
  UNDO_LABEL,
  UNDO_STALE_MESSAGE,
  useEditorStore,
  useModalStore,
} from "@rehab-grid/core";
import { useCanvasImages } from "@rehab-grid/core/hooks/useCanvasImages";
import {
  type CreateCardsResult,
  useCreateCardsFromFiles,
} from "@rehab-grid/core/hooks/useCreateCardsFromFiles";
import { useEditorShortcuts } from "@rehab-grid/core/hooks/useEditorShortcuts";
import { useIsMobile } from "@rehab-grid/core/hooks/useMediaQuery";
import { usePasteImage } from "@rehab-grid/core/hooks/usePasteImage";
import { usePreventFileDropNavigation } from "@rehab-grid/core/hooks/usePreventFileDropNavigation";
import {
  EXERCISE_CARD_SAVE_SUCCESS_MESSAGE,
  IMAGE_EDIT_FAILED_MESSAGE,
  IMAGE_EDIT_LOAD_FAILED_MESSAGE,
  IMAGE_EDIT_STALE_MESSAGE,
  isSampleImage,
  LIBRARY_SAVE_FAILED_MESSAGE,
  SAMPLE_PRESET_ALREADY_APPLIED_MESSAGE,
  SAMPLE_PRESET_APPLIED_MESSAGE,
  SAMPLE_PRESET_APPLY_ACTION_LABEL,
  SAMPLE_PRESET_APPLY_STALE_MESSAGE,
  SAMPLE_PRESET_IMAGE_REPLACED_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import { saveExerciseCard } from "@rehab-grid/core/lib/db";
import { estimatePdfLayout } from "@rehab-grid/core/lib/pdf/layout";
import { type CardTextStyle, type EditorItem } from "@rehab-grid/core/types";
import {
  createEditedImageBlob,
  type ImageEditSource,
  loadImageEditSource,
  saveEditedImage,
} from "@rehab-grid/core/utils/imageEdit";
import {
  createTwoPanelImageBlob,
  saveTwoPanelImage,
} from "@rehab-grid/core/utils/twoPanelImage";
import {
  applyTemplate,
  Canvas,
  EditLockOverlay,
  EditorEmptyState,
  ExerciseCardLibraryModal,
  ImageEditModal,
  type ImageEditResult,
  ImageLibraryPanel,
  MobileSidebar,
  PropertyPanel,
  type TwoPanelEditResult,
  TwoPanelModal,
} from "@rehab-grid/ui";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

/**
 * 画像編集モーダルで編集中の対象
 */
type ImageEditTarget = {
  /** 編集するカードのID */
  itemId: string;
  /** 編集を始めたときのカードの画像ID（保存時に差し替わっていないか確認する） */
  imageId: string;
  /** 読み込んだ元画像 */
  source: ImageEditSource;
};

/**
 * 2分割モーダルで編集中の対象
 */
type TwoPanelTarget = {
  /** 編集するカードのID */
  itemId: string;
  /** 開いたときのカードの画像ID（画像なしなら ""。保存時に差し替わっていないか確認する） */
  imageId: string;
  /** 左コマに最初から入れる画像（画像なしカードなら null） */
  initialLeft: ImageEditSource | null;
};

/**
 * 編集した画像をカードに反映する
 *
 * @remarks
 * 画像の処理は非同期のため、その間にカードの画像が差し替えられていたら反映しない
 * （編集した画像はライブラリに残る）。反映は 1 件の履歴になり、元に戻せる
 *
 * @param itemId - カードのID
 * @param originalImageId - 編集を始めたときの画像ID
 * @param editedImageId - 編集した画像のID
 */
function applyEditedImage(
  itemId: string,
  originalImageId: string,
  editedImageId: string
) {
  const { items, updateItem } = useEditorStore.getState();
  const item = items.find((i) => i.id === itemId);
  if (item?.imageSource !== originalImageId) {
    toast.info(IMAGE_EDIT_STALE_MESSAGE);
    return;
  }
  updateItem(itemId, { imageSource: editedImageId });
}

/**
 * 「元に戻す」付きの完了トーストを表示する
 *
 * @remarks
 * 直前の操作を履歴に記録した直後に呼ぶ。
 * トーストは数秒残るため、その間に別の操作をすると「元に戻す」が別の操作を取り消してしまう。
 * 表示時点の past 末尾（スナップショットの参照）を控えておき、
 * クリック時に末尾が同じときだけ undo する。
 *
 * @param message - トーストに表示するメッセージ
 */
function showUndoableToast(message: string) {
  const recordedSnapshot = useEditorStore.getState().past.at(-1);

  toast.success(message, {
    action: {
      label: UNDO_LABEL,
      onClick: () => {
        const { past, undo } = useEditorStore.getState();
        if (recordedSnapshot !== undefined && past.at(-1) === recordedSnapshot) {
          undo();
        } else {
          toast.info(UNDO_STALE_MESSAGE);
        }
      },
    },
  });
}

/**
 * 写真からカードを作った結果をトーストで知らせる
 *
 * @remarks
 * カードを作ったときだけ履歴が積まれるため、「元に戻す」付きにするのはそのときだけ。
 * 取り込めなかった画像・画像以外のファイルは、別のトーストで知らせる
 *
 * @param result - useCreateCardsFromFiles の結果
 */
function notifyCreateCardsResult(result: CreateCardsResult) {
  const { addedCount, skippedCount, failedCount, ignoredCount, stale } = result;

  if (stale) {
    toast.info(CREATE_CARDS_STALE_MESSAGE);
  } else if (addedCount > 0) {
    showUndoableToast(createCardsFromImagesMessage(addedCount, skippedCount));
  } else if (skippedCount > 0) {
    toast.info(createCardsSkippedAtLimitMessage(skippedCount));
  }

  if (failedCount > 0) {
    toast.error(createImagesFailedMessage(failedCount));
  }
  if (ignoredCount > 0) {
    toast.info(createNonImageFilesIgnoredMessage(ignoredCount));
  }
}

/**
 * 指定カードに、設定中のサンプル画像の標準運動名・説明・用量・注意点を反映する
 *
 * @remarks
 * トーストのアクションボタンから数秒後に呼ばれることもあるため、
 * `useEditorStore.getState()` から最新の状態を読み、カードが削除・別画像へ
 * 変更されていないかを確認してから適用する。
 * すでに標準内容と完全一致している場合は空振り履歴を積まずに案内のみ表示する。
 *
 * @param itemId - 反映先カードのID
 * @param expectedImageId - 期待するサンプル画像ID（指定時は一致しない場合に適用を中止する）
 */
function applySamplePresetToItem(itemId: string, expectedImageId?: string) {
  const { items, updateItem } = useEditorStore.getState();
  const item = items.find((i) => i.id === itemId);
  if (
    item === undefined ||
    (expectedImageId !== undefined && item.imageSource !== expectedImageId)
  ) {
    toast.info(SAMPLE_PRESET_APPLY_STALE_MESSAGE);
    return;
  }

  const preset = getSampleExercisePreset(item.imageSource);
  if (preset === undefined) return;

  if (isItemMatchingPreset(item, preset)) {
    toast.info(SAMPLE_PRESET_ALREADY_APPLIED_MESSAGE);
    return;
  }

  updateItem(itemId, buildItemUpdatesFromPreset(preset));
  showUndoableToast(SAMPLE_PRESET_APPLIED_MESSAGE);
}

/**
 * 既存カードに画像を設定する（デスクトップのドロップ・モバイルの画像選択で共通）
 *
 * @remarks
 * サンプル画像かつカードが未編集（または前のサンプル画像の標準テキストのまま）のときは、
 * 画像と標準の運動名・説明・用量・注意点を 1 件の履歴でまとめて反映する。
 * ユーザーが編集したカードでは既存テキストを上書きせず
 * 画像だけ差し替え、任意で標準テキストを適用できるトーストを表示する。
 *
 * @param itemId - 対象カードのID
 * @param imageId - 設定する画像のID
 */
function applyImageToItem(itemId: string, imageId: string) {
  const { items, projectId, updateItem } = useEditorStore.getState();
  const target = items.find((i) => i.id === itemId);
  if (target === undefined) return;

  const preset = getSampleExercisePreset(imageId);
  if (preset === undefined) {
    updateItem(itemId, { imageSource: imageId });
    return;
  }

  const isUnedited = isItemUnedited(target);

  // 未編集カード以外への同じサンプル画像の再適用では履歴もトーストも出さない
  if (!isUnedited && target.imageSource === imageId) return;

  // 前のサンプル画像の標準テキストのままのカードも、守るべき入力がないため
  // 未編集と同じく新しい標準テキストへ差し替える（画像と文面の食い違いを防ぐ）
  const currentPreset = getSampleExercisePreset(target.imageSource);
  if (
    isUnedited ||
    (currentPreset !== undefined && isItemMatchingPreset(target, currentPreset))
  ) {
    updateItem(itemId, {
      imageSource: imageId,
      ...buildItemUpdatesFromPreset(preset),
    });
    return;
  }

  updateItem(itemId, { imageSource: imageId });

  if (!isItemMatchingPreset(target, preset)) {
    const capturedProjectId = projectId;
    toast.success(SAMPLE_PRESET_IMAGE_REPLACED_MESSAGE, {
      action: {
        label: SAMPLE_PRESET_APPLY_ACTION_LABEL,
        onClick: () => {
          if (useEditorStore.getState().projectId !== capturedProjectId) {
            toast.info(SAMPLE_PRESET_APPLY_STALE_MESSAGE);
            return;
          }
          applySamplePresetToItem(itemId, imageId);
        },
      },
    });
  }
}

/**
 * 自主トレーニング指導箋エディタページ
 *
 * 3カラム構成のエディタUI:
 * - 左: 画像ライブラリ + ツールパネル
 * - 中央: キャンバス（グリッド表示）
 * - 右: プロパティパネル（選択カードの編集）
 */
export function TrainingPage() {
  // モバイル判定
  const isMobile = useIsMobile();

  // Zustand ストアから状態とアクションを取得
  const isLoaded = useEditorStore((state) => state.isLoaded);
  const isHeldElsewhere = useEditorStore(
    (state) => state.editLock === "held-elsewhere"
  );
  const items = useEditorStore((state) => state.items);
  const settings = useEditorStore((state) => state.settings);
  const selectedItemId = useEditorStore((state) => state.selectedItemId);
  const addNewItem = useEditorStore((state) => state.addNewItem);
  const addItem = useEditorStore((state) => state.addItem);
  const updateItem = useEditorStore((state) => state.updateItem);
  const deleteItem = useEditorStore((state) => state.deleteItem);
  const duplicateItem = useEditorStore((state) => state.duplicateItem);
  const applyDosagesToAll = useEditorStore((state) => state.applyDosagesToAll);
  const appendPrecautionsToAll = useEditorStore(
    (state) => state.appendPrecautionsToAll
  );
  const applyTextStyleToAll = useEditorStore(
    (state) => state.applyTextStyleToAll
  );
  const reorderItems = useEditorStore((state) => state.reorderItems);
  const setSelectedItemId = useEditorStore((state) => state.setSelectedItemId);
  const setDesignSettingsOpen = useModalStore(
    (state) => state.setDesignSettingsOpen
  );
  const isExerciseCardLibraryOpen = useModalStore(
    (state) => state.isExerciseCardLibraryOpen
  );
  const setExerciseCardLibraryOpen = useModalStore(
    (state) => state.setExerciseCardLibraryOpen
  );
  const setTemplateSelectOpen = useModalStore(
    (state) => state.setTemplateSelectOpen
  );

  // モバイルUI用ステート
  const mobileImageLibraryOpen = useEditorStore(
    (state) => state.mobileImageLibraryOpen
  );
  const mobilePropertyPanelOpen = useEditorStore(
    (state) => state.mobilePropertyPanelOpen
  );
  const mobileImageLibraryTargetItemId = useEditorStore(
    (state) => state.mobileImageLibraryTargetItemId
  );
  const setMobileImageLibraryOpen = useEditorStore(
    (state) => state.setMobileImageLibraryOpen
  );
  const setMobilePropertyPanelOpen = useEditorStore(
    (state) => state.setMobilePropertyPanelOpen
  );

  // 画像編集用ステート
  const [isImageProcessing, setIsImageProcessing] = useState(false);
  const [imageEditTarget, setImageEditTarget] =
    useState<ImageEditTarget | null>(null);
  const [twoPanelTarget, setTwoPanelTarget] = useState<TwoPanelTarget | null>(
    null
  );

  // 空のキャンバスの入口（写真・テンプレート）用ステート
  const { createCardsFromFiles, isUploading } = useCreateCardsFromFiles();
  const [applyingTemplateId, setApplyingTemplateId] = useState<string | null>(
    null
  );
  // state は再描画まで反映されないため、同じフレーム内の二重押しは ref で防ぐ
  const isApplyingTemplateRef = useRef(false);

  // キャンバス表示用の画像URLを生成（IndexedDB + サンプル画像）
  const cardImageUrls = useCanvasImages(items);

  // 選択中のアイテムを取得
  const selectedItem =
    selectedItemId !== null
      ? (items.find((item) => item.id === selectedItemId) ?? null)
      : null;

  /**
   * 新しいカードを追加
   */
  const tryAddCard = useCallback(
    (imageId?: string) => {
      // 画像付きの追加も 1 件の履歴になるよう、画像ID・標準テキストごと 1 回で追加する
      const preset =
        imageId !== undefined ? getSampleExercisePreset(imageId) : undefined;
      const presetFields =
        preset !== undefined ? buildItemUpdatesFromPreset(preset) : undefined;
      const newItemId = addNewItem({
        imageSource: imageId,
        ...presetFields,
      });
      if (newItemId === null) {
        toast.info(createMaxItemCountReachedMessage(MAX_ITEM_COUNT));
      }
    },
    [addNewItem]
  );

  /**
   * 新しいカードを追加（画像なし）
   */
  const handleAddCard = useCallback(() => {
    tryAddCard();
  }, [tryAddCard]);

  /**
   * クリップボードから画像を貼り付けたときの処理
   */
  const handlePasteImage = useCallback(
    (imageId: string) => {
      tryAddCard(imageId);
    },
    [tryAddCard]
  );

  // クリップボード画像貼り付けフック
  // （貼り付けはカード追加より先に画像を DB に保存するため、別のタブが編集中なら受け付けない）
  usePasteImage({ onPaste: handlePasteImage, enabled: !isHeldElsewhere });

  // Undo / Redo のキーボードショートカット
  useEditorShortcuts();

  // キャンバス・ドロップゾーン以外に写真を落としたとき、ページが画像に置き換わらないようにする
  usePreventFileDropNavigation();

  /**
   * 画像がカードにドロップされたときの処理
   */
  const handleImageDrop = useCallback((itemId: string, imageId: string) => {
    applyImageToItem(itemId, imageId);
  }, []);

  /**
   * 画像付きで新規カードを追加（キャンバス空きエリアへのドロップ用）
   */
  const handleAddCardWithImage = useCallback(
    (imageId: string) => {
      tryAddCard(imageId);
    },
    [tryAddCard]
  );

  /**
   * 写真を取り込み、1 枚につき 1 枚のカードを作る（キャンバスへのドロップ・空のキャンバスのファイル選択・カメラ）
   */
  const handleFilesToCards = useCallback(
    async (files: File[]) => {
      // テンプレート適用と競合しないよう、適用中のドロップは無視する
      if (isApplyingTemplateRef.current) return;
      notifyCreateCardsResult(await createCardsFromFiles(files));
    },
    [createCardsFromFiles]
  );

  /**
   * 空のキャンバスのおすすめテンプレートを適用する
   *
   * @remarks
   * 空のときだけ出る入口なので、確認なしで今の指導箋に上書きする
   * （テンプレート選択モーダルも、空のときは確認なしで上書きしている）
   */
  const handleEmptyStateTemplateSelect = useCallback(
    async (templateId: string) => {
      if (isApplyingTemplateRef.current) return;
      isApplyingTemplateRef.current = true;
      setApplyingTemplateId(templateId);
      try {
        await applyTemplate(templateId, "overwrite", "official");
      } finally {
        isApplyingTemplateRef.current = false;
        setApplyingTemplateId(null);
      }
    },
    []
  );

  /**
   * 空のキャンバスの「すべて見る」でテンプレート選択モーダルを開く
   */
  const handleOpenAllTemplates = useCallback(() => {
    setTemplateSelectOpen(true);
  }, [setTemplateSelectOpen]);

  /**
   * キャンバス上部の要約から、デザイン設定ダイアログをヘッダー・チェック表のセクションで開く
   */
  const handleSheetSettingsClick = useCallback(() => {
    setDesignSettingsOpen(true, "sheet");
  }, [setDesignSettingsOpen]);

  /**
   * カードをマイ運動に保存
   */
  const handleSaveAsExerciseCard = useCallback(async (item: EditorItem) => {
    try {
      await saveExerciseCard(item);
      toast.success(EXERCISE_CARD_SAVE_SUCCESS_MESSAGE);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : LIBRARY_SAVE_FAILED_MESSAGE
      );
    }
  }, []);

  /**
   * マイ運動モーダルを開く（左サイドバーのボタン）
   */
  const handleOpenExerciseCards = useCallback(() => {
    setExerciseCardLibraryOpen(true);
  }, [setExerciseCardLibraryOpen]);

  /**
   * マイ運動のカードを末尾に追加（1 件の履歴になる）
   */
  const handleAddExerciseCard = useCallback(
    (item: EditorItem) => {
      if (addItem(item) === null) {
        toast.info(createMaxItemCountReachedMessage(MAX_ITEM_COUNT));
      }
    },
    [addItem]
  );

  const handleItemsChange = reorderItems;
  const handleItemSelect = setSelectedItemId;
  const handleItemChange = updateItem;
  // カード上のインライン編集は確定時に 1 回だけ呼ばれるため、そのまま 1 件の履歴になる
  const handleItemInlineEdit = updateItem;

  // A4 ページ収容の見積もり（カードと設定から同期的に求まるため、描画のたびに使い回す）
  const pageEstimate = useMemo(
    () => estimatePdfLayout(items, settings),
    [items, settings]
  );

  /**
   * カードを削除し、「元に戻す」付きのトーストを表示
   */
  const handleItemDelete = useCallback(
    (id: string) => {
      deleteItem(id);
      showUndoableToast(DELETE_SUCCESS_MESSAGE);
    },
    [deleteItem]
  );

  /**
   * カードを複製（上限に達していれば案内を表示）
   */
  const handleItemDuplicate = useCallback(
    (id: string) => {
      if (duplicateItem(id) === null) {
        toast.info(createMaxItemCountReachedMessage(MAX_ITEM_COUNT));
      }
    },
    [duplicateItem]
  );

  /**
   * 選択中カードの用量を全カードに反映し、「元に戻す」付きのトーストを表示
   */
  const handleApplyDosagesToAll = useCallback(
    (dosages: Dosages) => {
      const updatedCount = applyDosagesToAll(dosages);
      if (updatedCount === 0) {
        toast.info(APPLY_TO_ALL_NO_TARGET_MESSAGE);
        return;
      }
      showUndoableToast(createApplyToAllSuccessMessage(updatedCount));
    },
    [applyDosagesToAll]
  );

  /**
   * 選択中カードの注意点を全カードに追加し、「元に戻す」付きのトーストを表示
   */
  const handleApplyPrecautionsToAll = useCallback(
    (values: string[]) => {
      const { updatedCount, skippedCount } = appendPrecautionsToAll(values);
      if (updatedCount === 0) {
        toast.info(
          skippedCount > 0
            ? APPLY_PRECAUTIONS_ALL_AT_LIMIT_MESSAGE
            : APPLY_TO_ALL_NO_TARGET_MESSAGE
        );
        return;
      }
      showUndoableToast(
        createApplyToAllSuccessMessage(updatedCount, skippedCount)
      );
    },
    [appendPrecautionsToAll]
  );

  /**
   * 選択中カードの文字の見た目を全カードに反映し、「元に戻す」付きのトーストを表示
   */
  const handleApplyTextStyleToAll = useCallback(
    (textStyle: CardTextStyle) => {
      const updatedCount = applyTextStyleToAll(textStyle);
      if (updatedCount === 0) {
        toast.info(APPLY_TO_ALL_NO_TARGET_MESSAGE);
        return;
      }
      showUndoableToast(createApplyToAllSuccessMessage(updatedCount));
    },
    [applyTextStyleToAll]
  );

  /**
   * カードの画像を読み込んで画像編集モーダルを開く
   */
  const handleImageEditOpen = useCallback(
    async (itemId: string) => {
      const imageId = items.find((item) => item.id === itemId)?.imageSource;
      if (imageId === undefined || imageId === "") return;

      setIsImageProcessing(true);
      try {
        const source = await loadImageEditSource(imageId);
        setImageEditTarget({ itemId, imageId, source });
      } catch {
        toast.error(IMAGE_EDIT_LOAD_FAILED_MESSAGE);
      } finally {
        setIsImageProcessing(false);
      }
    },
    [items]
  );

  /**
   * 画像編集モーダルの編集結果を新しい画像として保存し、カードに反映する
   */
  const handleImageEditSave = useCallback(
    async ({ image, crop, annotations }: ImageEditResult) => {
      if (imageEditTarget === null) return;

      try {
        const blob = await createEditedImageBlob(image, crop, annotations);
        const editedImageId = await saveEditedImage(
          blob,
          imageEditTarget.source.displayName
        );
        applyEditedImage(
          imageEditTarget.itemId,
          imageEditTarget.imageId,
          editedImageId
        );
        setImageEditTarget(null);
      } catch {
        // モーダルは開いたままにして、もう一度保存できるようにする
        toast.error(IMAGE_EDIT_FAILED_MESSAGE);
      }
    },
    [imageEditTarget]
  );

  /**
   * 画像編集モーダルを閉じる（編集内容は破棄）
   */
  const handleImageEditClose = useCallback(() => {
    setImageEditTarget(null);
  }, []);

  /**
   * 2分割モーダルを開く（取り込み画像カードなら現在の画像を左コマへ読み込む）
   */
  const handleTwoPanelOpen = useCallback(
    async (itemId: string) => {
      const imageId = items.find((item) => item.id === itemId)?.imageSource;
      if (imageId === undefined || isSampleImage(imageId)) return;

      if (imageId === "") {
        setTwoPanelTarget({ itemId, imageId: "", initialLeft: null });
        return;
      }

      setIsImageProcessing(true);
      try {
        const initialLeft = await loadImageEditSource(imageId);
        setTwoPanelTarget({ itemId, imageId, initialLeft });
      } catch {
        toast.error(IMAGE_EDIT_LOAD_FAILED_MESSAGE);
      } finally {
        setIsImageProcessing(false);
      }
    },
    [items]
  );

  /**
   * 2分割モーダルの合成結果を新しい画像として保存し、カードに反映する
   */
  const handleTwoPanelSave = useCallback(
    async ({ left, right }: TwoPanelEditResult) => {
      if (twoPanelTarget === null) return;

      try {
        const blob = await createTwoPanelImageBlob(left, right);
        const newImageId = await saveTwoPanelImage(
          blob,
          left.displayName,
          right.displayName
        );
        applyEditedImage(
          twoPanelTarget.itemId,
          twoPanelTarget.imageId,
          newImageId
        );
        setTwoPanelTarget(null);
      } catch {
        // モーダルは開いたままにして、もう一度保存できるようにする
        toast.error(IMAGE_EDIT_FAILED_MESSAGE);
      }
    },
    [twoPanelTarget]
  );

  /**
   * 2分割モーダルを閉じる（編集内容は破棄）
   */
  const handleTwoPanelClose = useCallback(() => {
    setTwoPanelTarget(null);
  }, []);

  // イベントハンドラとして渡すため、Promise を返さない関数にする
  const handleImageEditClick = (itemId: string) => {
    void handleImageEditOpen(itemId);
  };
  const handleTwoPanelClick = (itemId: string) => {
    void handleTwoPanelOpen(itemId);
  };
  const handleSaveAsExerciseCardClick = (item: EditorItem) => {
    void handleSaveAsExerciseCard(item);
  };
  const handleFilesSelected = useCallback(
    (files: File[]) => {
      void handleFilesToCards(files);
    },
    [handleFilesToCards]
  );
  const handleEmptyStateTemplateClick = (templateId: string) => {
    void handleEmptyStateTemplateSelect(templateId);
  };

  // 反映先となる他のカードがあるときだけ「全カードに反映」を出す
  const canApplyToAll = items.length > 1;

  // 最大数チェック（MAX_ITEM_COUNT に達したらカード追加を無効化）
  const canAddCard = items.length < MAX_ITEM_COUNT;

  /**
   * モバイル: 画像領域タップ時に画像ライブラリを開く
   */
  const handleMobileImageAreaClick = useCallback(
    (itemId: string) => {
      setMobileImageLibraryOpen(true, itemId);
    },
    [setMobileImageLibraryOpen]
  );

  /**
   * モバイル: 設定アイコンタップ時にプロパティパネルを開く
   */
  const handleMobileSettingsClick = useCallback(
    (itemId: string) => {
      setSelectedItemId(itemId);
      setMobilePropertyPanelOpen(true);
    },
    [setSelectedItemId, setMobilePropertyPanelOpen]
  );

  /**
   * モバイル: 画像ライブラリを閉じる
   */
  const handleCloseMobileImageLibrary = useCallback(() => {
    setMobileImageLibraryOpen(false);
  }, [setMobileImageLibraryOpen]);

  /**
   * モバイル: プロパティパネルを閉じる
   */
  const handleCloseMobilePropertyPanel = useCallback(() => {
    setMobilePropertyPanelOpen(false);
  }, [setMobilePropertyPanelOpen]);

  /**
   * モバイル: 画像選択時の処理（対象カードに画像を設定してサイドバーを閉じる）
   */
  const handleMobileImageSelect = useCallback(
    (imageId: string) => {
      if (mobileImageLibraryTargetItemId !== null) {
        applyImageToItem(mobileImageLibraryTargetItemId, imageId);
      }
      setMobileImageLibraryOpen(false);
    },
    [mobileImageLibraryTargetItemId, setMobileImageLibraryOpen]
  );

  /**
   * 選択中カードにサンプル画像の標準テキスト・用量・注意点を読み込む
   */
  const handleApplySamplePreset = useCallback((itemId: string) => {
    applySamplePresetToItem(itemId);
  }, []);

  // DB の初期読み込みが終わるまでは描かない（既存の指導箋があるユーザーに、
  // 一瞬だけ入口とテンプレートの画像の読み込みがちらつくのを防ぐ）
  const emptyState = isLoaded ? (
    <EditorEmptyState
      onFilesSelected={handleFilesSelected}
      isUploading={isUploading}
      onTemplateSelect={handleEmptyStateTemplateClick}
      onOpenAllTemplates={handleOpenAllTemplates}
      onAddBlankCard={handleAddCard}
      applyingTemplateId={applyingTemplateId}
      // useIsMobile はハイドレーション中に undefined を返す
      isMobile={isMobile ?? false}
    />
  ) : undefined;

  return (
    <div className="flex h-full">
      {/* 左サイドバー（デスクトップのみ） */}
      <aside className="hidden desktop:flex w-60 flex-col border-r border-border/40 bg-background">
        {/* 画像ライブラリ */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <ImageLibraryPanel
            onAddCard={handleAddCard}
            canAddCard={canAddCard}
            onOpenExerciseCards={handleOpenExerciseCards}
          />
        </div>
      </aside>

      {/* 中央キャンバス（min-w-0：要約の 1 行表示などの長い内容に合わせて画面の外へ広がらないようにする） */}
      <main className="min-w-0 flex-1 bg-background">
        <Canvas
          items={items}
          onItemsChange={handleItemsChange}
          layoutType={settings.layoutType}
          themeColor={settings.themeColor}
          printColorMode={settings.printColorMode}
          textScale={settings.textScale}
          pageOrientation={settings.pageOrientation}
          showCardNumbers={settings.showCardNumbers}
          dosageLabels={settings.dosageLabels}
          sheetHeader={settings.header}
          checkTable={settings.checkTable}
          onSheetSettingsClick={handleSheetSettingsClick}
          pageEstimate={pageEstimate}
          onItemInlineEdit={handleItemInlineEdit}
          selectedItemId={selectedItemId}
          onItemSelect={handleItemSelect}
          onAddCard={handleAddCard}
          emptyState={emptyState}
          onImageDrop={handleImageDrop}
          imageUrls={cardImageUrls}
          onAddCardWithImage={handleAddCardWithImage}
          onFilesDrop={
            applyingTemplateId === null ? handleFilesSelected : undefined
          }
          canAddCard={canAddCard}
          onItemDuplicate={handleItemDuplicate}
          onImageAreaClick={handleMobileImageAreaClick}
          onSettingsClick={handleMobileSettingsClick}
          isMobile={isMobile}
        />
      </main>

      {/* 右プロパティパネル（デスクトップのみ） */}
      <aside className="hidden desktop:block w-72 border-l border-border/40 bg-background">
        <PropertyPanel
          selectedItem={selectedItem}
          onItemChange={handleItemChange}
          onItemDelete={handleItemDelete}
          onItemDuplicate={handleItemDuplicate}
          onSaveAsExerciseCard={handleSaveAsExerciseCardClick}
          onApplyDosagesToAll={
            canApplyToAll ? handleApplyDosagesToAll : undefined
          }
          onApplyPrecautionsToAll={
            canApplyToAll ? handleApplyPrecautionsToAll : undefined
          }
          onApplyTextStyleToAll={
            canApplyToAll ? handleApplyTextStyleToAll : undefined
          }
          onImageEdit={handleImageEditClick}
          onTwoPanelEdit={handleTwoPanelClick}
          onApplySamplePreset={handleApplySamplePreset}
          isImageProcessing={isImageProcessing}
          dosageLabels={settings.dosageLabels}
        />
      </aside>

      {/* モバイル用: 画像ライブラリサイドバー */}
      <MobileSidebar
        open={mobileImageLibraryOpen}
        onClose={handleCloseMobileImageLibrary}
        side="left"
        title="画像ライブラリ"
      >
        <div className="flex-1 overflow-y-auto p-4">
          <ImageLibraryPanel
            onAddCard={handleAddCard}
            canAddCard={canAddCard}
            onImageSelect={handleMobileImageSelect}
            isMobile
          />
        </div>
      </MobileSidebar>

      {/* モバイル用: プロパティパネルサイドバー */}
      <MobileSidebar
        open={mobilePropertyPanelOpen}
        onClose={handleCloseMobilePropertyPanel}
        side="right"
        title="カード編集"
      >
        <PropertyPanel
          selectedItem={selectedItem}
          onItemChange={handleItemChange}
          onItemDelete={handleItemDelete}
          onItemDuplicate={handleItemDuplicate}
          onSaveAsExerciseCard={handleSaveAsExerciseCardClick}
          onApplyDosagesToAll={
            canApplyToAll ? handleApplyDosagesToAll : undefined
          }
          onApplyPrecautionsToAll={
            canApplyToAll ? handleApplyPrecautionsToAll : undefined
          }
          onApplyTextStyleToAll={
            canApplyToAll ? handleApplyTextStyleToAll : undefined
          }
          onImageEdit={handleImageEditClick}
          onTwoPanelEdit={handleTwoPanelClick}
          onApplySamplePreset={handleApplySamplePreset}
          isImageProcessing={isImageProcessing}
          dosageLabels={settings.dosageLabels}
        />
      </MobileSidebar>

      {/* マイ運動モーダル（左サイドバー・モバイルのメニューから開く） */}
      <ExerciseCardLibraryModal
        open={isExerciseCardLibraryOpen}
        onOpenChange={setExerciseCardLibraryOpen}
        canAdd={canAddCard}
        onAdd={handleAddExerciseCard}
      />

      {/* 画像編集モーダル（開いている間だけ描画し、閉じると編集状態を破棄する） */}
      {imageEditTarget !== null ? (
        <ImageEditModal
          key={imageEditTarget.itemId}
          image={imageEditTarget.source.image}
          onClose={handleImageEditClose}
          onSave={handleImageEditSave}
        />
      ) : null}

      {/* 2分割モーダル（開いている間だけ描画し、閉じると編集状態を破棄する） */}
      {twoPanelTarget !== null ? (
        <TwoPanelModal
          key={twoPanelTarget.itemId}
          initialLeft={twoPanelTarget.initialLeft}
          onClose={handleTwoPanelClose}
          onSave={handleTwoPanelSave}
        />
      ) : null}

      {/* 同じ指導箋を別のタブが編集中のとき、ヘッダーを含む画面全体の操作を止める */}
      <EditLockOverlay />
    </div>
  );
}
