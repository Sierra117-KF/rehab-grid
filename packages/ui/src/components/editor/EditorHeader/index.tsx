"use client";

import { useIsUnmountedRef } from "@rehab-grid/core/hooks/useIsUnmountedRef";
import { useIsMobile } from "@rehab-grid/core/hooks/useMediaQuery";
import { usePdfWorker } from "@rehab-grid/core/hooks/usePdfWorker";
import {
  collectCurrentBackupCounts,
  exportBackupAsZIP,
  inspectImportFile,
} from "@rehab-grid/core/lib/backup";
import {
  APP_NAME,
  BACKUP_EXPORT_FAILED_MESSAGE,
  BACKUP_EXPORT_SUCCESS_MESSAGE,
  BACKUP_RESTORE_FAILED_MESSAGE,
  BUTTON_CANCEL,
  BUTTON_DELETE,
  createBackupRestoreSuccessMessage,
  createMissingImagesWarning,
  createUnprintableCharsWarning,
  EXPORT_FAILED_MESSAGE,
  HOME_LINK_TOOLTIP,
  IMPORT_FAILED_MESSAGE,
  IMPORT_LOADING_LABEL,
  IMPORT_OPEN_LABEL,
  IMPORT_OPEN_TOOLTIP,
  IMPORT_SUCCESS_MESSAGE,
  LIBRARY_SAVE_FAILED_MESSAGE,
  PDF_DOWNLOAD_SUCCESS,
  PDF_GENERATE_FAILED,
  PDF_GENERATING_MESSAGE,
  PDF_NO_CARDS_ERROR,
  PDF_PREVIEW_GENERATING,
  PPTX_DOWNLOAD_SUCCESS,
  PPTX_GENERATE_FAILED,
  PPTX_GENERATING_MESSAGE,
  PROJECT_DELETE_CONFIRM_DESCRIPTION,
  PROJECT_DELETE_CONFIRM_TITLE,
  PROJECT_DELETE_SUCCESS_MESSAGE,
  PROJECT_DELETE_TOOLTIP,
  PROJECT_LIST_LABEL,
  PROJECT_LIST_TOOLTIP,
  PROJECT_TRANSITION_BUSY_MESSAGE,
  REDO_TOOLTIP,
  TEMPLATE_BUTTON_LABEL,
  UNDO_TOOLTIP,
  UNKNOWN_ERROR_MESSAGE,
  USER_TEMPLATE_SAVE_SUCCESS_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import { saveUserTemplate } from "@rehab-grid/core/lib/db";
import { generatePptx } from "@rehab-grid/core/lib/pptx";
import {
  stateToProjectFile,
  useEditorStore,
} from "@rehab-grid/core/lib/store/useEditorStore";
import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import {
  type BackupCategorySelection,
  type BackupRestoreMode,
  type BackupSummaryCounts,
  type ImportOpenMode,
  type ImportResult,
  type ParsedBackup,
} from "@rehab-grid/core/types";
import { downloadBlob } from "@rehab-grid/core/utils/download";
import {
  downloadProjectAsJSON,
  downloadProjectAsZIP,
} from "@rehab-grid/core/utils/export";
import { countCardsWithMissingImage } from "@rehab-grid/core/utils/exportImages";
import {
  generatePdfFilename,
  preparePdfGenerationData,
} from "@rehab-grid/core/utils/pdf";
import {
  generatePptxFilename,
  preparePptxGenerationData,
} from "@rehab-grid/core/utils/pptx";
import { applyTemplate } from "@rehab-grid/ui/components/editor/applyTemplate";
import { BackupExportDialog } from "@rehab-grid/ui/components/editor/BackupExportDialog";
import { BackupRestoreDialog } from "@rehab-grid/ui/components/editor/BackupRestoreDialog";
import { DesignSettingsDialog } from "@rehab-grid/ui/components/editor/DesignSettingsDialog";
import { PdfPreviewModal } from "@rehab-grid/ui/components/editor/PdfPreviewModal";
import { ProjectListModal } from "@rehab-grid/ui/components/editor/ProjectListModal";
import { TemplateSelectModal } from "@rehab-grid/ui/components/editor/TemplateSelectModal";
import { MobileDropdownMenu } from "@rehab-grid/ui/components/layout/MobileDropdownMenu";
import { MobileFloatingHeader } from "@rehab-grid/ui/components/layout/MobileFloatingHeader";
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
import {
  Files,
  FolderOpen,
  LayoutTemplate,
  Loader2,
  Menu,
  Redo2,
  Trash2,
  Undo2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { ExportMenu } from "./ExportMenu";
import { ImportConfirmDialog } from "./ImportConfirmDialog";
import { MobileEditorMenu } from "./MobileEditorMenu";
import { OutputMenu } from "./OutputMenu";
import { ProjectInfo } from "./ProjectInfo";

/**
 * EditorHeaderコンポーネントのプロパティ
 */
type EditorHeaderProps = {
  /**
   * アプリ名を非表示にするかどうか
   *
   * @remarks
   * Desktop版ではアイコンのみ表示するため、trueを設定する
   * @default false
   */
  hideAppName?: boolean;
};

/**
 * 出力した内容についての警告（画像の欠け・印刷できない文字）を集める
 *
 * @param data - 出力に使ったデータ
 * @param unprintableChars - 印刷できない文字（PDF のみ。PowerPoint は開いた PC のフォントで表示される）
 */
function collectOutputWarnings(
  data: Parameters<typeof countCardsWithMissingImage>[0],
  unprintableChars: string[] = []
): string[] {
  const missingImageCount = countCardsWithMissingImage(data);
  return [
    ...(missingImageCount > 0
      ? [createMissingImagesWarning(missingImageCount)]
      : []),
    ...(unprintableChars.length > 0
      ? [createUnprintableCharsWarning(unprintableChars)]
      : []),
  ];
}

/**
 * ダウンロードの完了を知らせる（警告があれば、代わりに閉じるまで残る警告を出す）
 */
function notifyDownloadDone(successMessage: string, warnings: string[]) {
  if (warnings.length === 0) {
    toast.success(successMessage);
    return;
  }
  // 通知を分けると重なって後ろの警告が読めないため、1 件にまとめて改行で並べる
  toast.warning(warnings.join("\n"), {
    className: "whitespace-pre-line",
    duration: Infinity,
    closeButton: true,
  });
}

/**
 * エディタ専用ヘッダーコンポーネント
 *
 * コンパクトな設計で作業領域を最大化。
 * インポート/エクスポート機能とPDF・PowerPoint出力機能を提供します。
 *
 * @param props - コンポーネントのプロパティ
 */
export function EditorHeader({ hideAppName = false }: EditorHeaderProps) {
  // モバイル判定
  const isMobile = useIsMobile();

  // Zustand ストアから描画に必要な最小値のみ購読する（カード編集中の再描画を防ぐ）
  const hasItems = useEditorStore((state) => state.items.length > 0);
  const title = useEditorStore((state) => state.meta.title);
  const settings = useEditorStore((state) => state.settings);
  const openImportResult = useEditorStore((state) => state.openImportResult);
  const restoreBackup = useEditorStore((state) => state.restoreBackup);
  const deleteProject = useEditorStore((state) => state.deleteProject);
  const updateSettings = useEditorStore((state) => state.updateSettings);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  // 関数アクションではなくセレクタで購読し、履歴の増減でボタンを再描画する
  const canUndo = useEditorStore((state) => state.past.length > 0);
  const canRedo = useEditorStore((state) => state.future.length > 0);

  // インポート関連の状態
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingImportResult, setPendingImportResult] =
    useState<ImportResult | null>(null);

  // 一括バックアップ・復元関連の状態
  const isPreparingBackupRef = useRef(false);
  const [showBackupExportDialog, setShowBackupExportDialog] = useState(false);
  const [showBackupRestoreDialog, setShowBackupRestoreDialog] = useState(false);
  const [backupCounts, setBackupCounts] = useState<BackupSummaryCounts | null>(
    null
  );
  const [pendingBackup, setPendingBackup] = useState<ParsedBackup | null>(null);

  // PDFプレビュー（null 以外のときモーダルを開く。url は閉じるときに解放する）
  const [previewPdf, setPreviewPdf] = useState<{
    blob: Blob;
    url: string;
    warnings: string[];
  } | null>(null);

  // 指導箋一覧（マイ指導箋）の開閉
  const [showProjectList, setShowProjectList] = useState(false);

  // プロジェクト削除関連の状態
  const [showDeleteProjectDialog, setShowDeleteProjectDialog] = useState(false);

  // デザイン設定ダイアログ（モバイルのみ）の開閉（Canvas 等からも開けるようストアで管理）
  const isDesignSettingsOpen = useModalStore(
    (state) => state.isDesignSettingsOpen
  );
  const setDesignSettingsOpen = useModalStore(
    (state) => state.setDesignSettingsOpen
  );
  const designSettingsSection = useModalStore(
    (state) => state.designSettingsSection
  );
  const setExerciseCardLibraryOpen = useModalStore(
    (state) => state.setExerciseCardLibraryOpen
  );
  // テンプレート選択モーダルの開閉（空のキャンバスからも開けるようストアで管理）
  const isTemplateSelectOpen = useModalStore(
    (state) => state.isTemplateSelectOpen
  );
  const setTemplateSelectOpen = useModalStore(
    (state) => state.setTemplateSelectOpen
  );

  // モバイルメニュー関連の状態
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // PDF生成フック
  const { state: pdfState, generatePdf } = usePdfWorker();
  // PDF の準備中に画面を離れたら、移動先の画面に通知を出さずに中断する
  const isUnmountedRef = useIsUnmountedRef();

  // PDF・PowerPoint の出力処理中かどうか（画像の準備中も含めて出力メニューを無効化し、二重実行・相互競合を防ぐ）
  const isRunningOutputRef = useRef(false);
  const [isRunningOutput, setIsRunningOutput] = useState(false);
  const isGeneratingOutput = pdfState.isGenerating || isRunningOutput;

  /**
   * 軽量JSONとしてエクスポート
   */
  const handleExportJSON = useCallback(() => {
    const { meta, settings: currentSettings, items } = useEditorStore.getState();
    downloadProjectAsJSON(
      stateToProjectFile({ meta, settings: currentSettings, items })
    );
  }, []);

  /**
   * 完全バックアップ（ZIP）としてエクスポート
   */
  const handleExportZIP = useCallback(async () => {
    try {
      const {
        meta,
        settings: currentSettings,
        items,
      } = useEditorStore.getState();
      await downloadProjectAsZIP(
        stateToProjectFile({ meta, settings: currentSettings, items })
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : EXPORT_FAILED_MESSAGE;
      toast.error(message);
    }
  }, []);

  /**
   * PDFプレビュー
   */
  const handlePreviewPDF = useCallback(async () => {
    if (isRunningOutputRef.current || pdfState.isGenerating) return;
    const { meta, settings: currentSettings, items } = useEditorStore.getState();
    if (items.length === 0) {
      toast.error(PDF_NO_CARDS_ERROR);
      return;
    }

    isRunningOutputRef.current = true;
    setIsRunningOutput(true);
    try {
      const pdfData = await preparePdfGenerationData(
        items,
        meta,
        currentSettings
      );
      if (!pdfData || isUnmountedRef.current) return;

      toast.info(PDF_PREVIEW_GENERATING);

      const result = await generatePdf(pdfData);

      if (result) {
        setPreviewPdf({
          blob: result.blob,
          url: URL.createObjectURL(result.blob),
          warnings: collectOutputWarnings(pdfData, result.unprintableChars),
        });
      } else {
        toast.error(PDF_GENERATE_FAILED);
      }
    } catch (error) {
      if (isUnmountedRef.current) return;
      const message =
        error instanceof Error ? error.message : PDF_GENERATE_FAILED;
      toast.error(message);
    } finally {
      isRunningOutputRef.current = false;
      setIsRunningOutput(false);
    }
  }, [generatePdf, isUnmountedRef, pdfState.isGenerating]);

  /**
   * PDFダウンロード
   */
  const handleDownloadPDF = useCallback(async () => {
    if (isRunningOutputRef.current || pdfState.isGenerating) return;
    const { meta, settings: currentSettings, items } = useEditorStore.getState();
    if (items.length === 0) {
      toast.error(PDF_NO_CARDS_ERROR);
      return;
    }

    isRunningOutputRef.current = true;
    setIsRunningOutput(true);
    try {
      const pdfData = await preparePdfGenerationData(
        items,
        meta,
        currentSettings
      );
      if (!pdfData || isUnmountedRef.current) return;

      toast.info(PDF_GENERATING_MESSAGE);

      const result = await generatePdf(pdfData);

      if (result) {
        downloadBlob(result.blob, generatePdfFilename(meta.title));
        notifyDownloadDone(
          PDF_DOWNLOAD_SUCCESS,
          collectOutputWarnings(pdfData, result.unprintableChars)
        );
      } else {
        toast.error(PDF_GENERATE_FAILED);
      }
    } catch (error) {
      if (isUnmountedRef.current) return;
      const message =
        error instanceof Error ? error.message : PDF_GENERATE_FAILED;
      toast.error(message);
    } finally {
      isRunningOutputRef.current = false;
      setIsRunningOutput(false);
    }
  }, [generatePdf, isUnmountedRef, pdfState.isGenerating]);

  /**
   * PowerPoint（.pptx）ダウンロード
   *
   * @remarks
   * レイアウト設定に関わらず、スライド形式（1 スライド 1 運動）で出力する
   */
  const handleDownloadPptx = useCallback(async () => {
    if (isRunningOutputRef.current || pdfState.isGenerating) return;
    const { meta, settings: currentSettings, items } = useEditorStore.getState();
    if (items.length === 0) {
      toast.error(PDF_NO_CARDS_ERROR);
      return;
    }

    isRunningOutputRef.current = true;
    setIsRunningOutput(true);
    try {
      const pptxData = await preparePptxGenerationData(
        items,
        meta,
        currentSettings
      );
      if (!pptxData) return;

      toast.info(PPTX_GENERATING_MESSAGE);

      const blob = await generatePptx(pptxData);
      downloadBlob(blob, generatePptxFilename(meta.title));
      notifyDownloadDone(
        PPTX_DOWNLOAD_SUCCESS,
        collectOutputWarnings(pptxData)
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : PPTX_GENERATE_FAILED;
      toast.error(message);
    } finally {
      isRunningOutputRef.current = false;
      setIsRunningOutput(false);
    }
  }, [pdfState.isGenerating]);

  /**
   * プレビューモーダルからのダウンロード
   */
  const handleDownloadFromPreview = useCallback(() => {
    if (previewPdf) {
      downloadBlob(previewPdf.blob, generatePdfFilename(title));
      toast.success(PDF_DOWNLOAD_SUCCESS);
    }
  }, [previewPdf, title]);

  /**
   * プレビューモーダルを閉じる（Object URL を解放して Blob を破棄する）
   */
  const handleClosePreview = useCallback(
    (open: boolean) => {
      if (open || !previewPdf) return;
      URL.revokeObjectURL(previewPdf.url);
      setPreviewPdf(null);
    },
    [previewPdf]
  );

  /**
   * まとめてバックアップダイアログを開く
   */
  const handleOpenBackupExport = useCallback(async () => {
    if (isPreparingBackupRef.current) return;
    isPreparingBackupRef.current = true;
    try {
      const counts = await collectCurrentBackupCounts();
      setBackupCounts(counts);
      setShowBackupExportDialog(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : BACKUP_EXPORT_FAILED_MESSAGE;
      toast.error(message);
    } finally {
      isPreparingBackupRef.current = false;
    }
  }, []);

  /**
   * まとめてバックアップを実行してダウンロード
   */
  const handleExecuteBackupExport = useCallback(
    async (selection: BackupCategorySelection) => {
      try {
        await exportBackupAsZIP(selection);
        setShowBackupExportDialog(false);
        toast.success(BACKUP_EXPORT_SUCCESS_MESSAGE);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : BACKUP_EXPORT_FAILED_MESSAGE;
        toast.error(message);
      }
    },
    []
  );

  /**
   * バックアップ復元を実行
   */
  const handleExecuteBackupRestore = useCallback(
    async (
      backup: ParsedBackup,
      selection: BackupCategorySelection,
      mode: BackupRestoreMode
    ) => {
      try {
        const summary = await restoreBackup(backup, selection, mode);
        if (summary !== undefined) {
          setShowBackupRestoreDialog(false);
          setPendingBackup(null);
          toast.success(createBackupRestoreSuccessMessage(summary, mode));
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : BACKUP_RESTORE_FAILED_MESSAGE;
        toast.error(message);
      }
    },
    [restoreBackup]
  );

  /**
   * バックアップ復元ダイアログの開閉状態変更
   */
  const handleBackupRestoreDialogOpenChange = useCallback((open: boolean) => {
    setShowBackupRestoreDialog(open);
    if (!open) {
      setPendingBackup(null);
    }
  }, []);

  /**
   * ファイル選択ダイアログを開く
   */
  const handleOpenClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  /**
   * 単一指導箋のインポート結果をストアへ反映する
   *
   * @param mode - new: 新しい指導箋として開く / overwrite: 現在の指導箋に上書き
   */
  const applySingleImportResult = useCallback(
    async (result: ImportResult, mode: ImportOpenMode) => {
      setIsImporting(true);
      const loadingToastId = toast.loading(IMPORT_LOADING_LABEL);
      try {
        const opened = await openImportResult(result, mode);
        if (!opened) {
          toast.info(PROJECT_TRANSITION_BUSY_MESSAGE);
          return;
        }
        toast.success(IMPORT_SUCCESS_MESSAGE);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : IMPORT_FAILED_MESSAGE;
        toast.error(message);
      } finally {
        toast.dismiss(loadingToastId);
        setIsImporting(false);
        setPendingImportResult(null);
      }
    },
    [openImportResult]
  );

  /**
   * ファイル選択時の処理（単一指導箋と一括バックアップを中身で自動判別する）
   */
  const handleFileSelect = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      // input をリセット（同じファイルを再選択できるように）
      event.target.value = "";

      setIsImporting(true);
      // モバイルではメニュー閉鎖後に処理が走るため、トーストでも読み込み中を通知する
      const loadingToastId = toast.loading(IMPORT_LOADING_LABEL);
      try {
        const inspected = await inspectImportFile(file);

        if (inspected.kind === "backup") {
          const counts = await collectCurrentBackupCounts();
          setPendingBackup(inspected.backup);
          setBackupCounts(counts);
          setShowBackupRestoreDialog(true);
          return;
        }

        // 単一指導箋：編集中のカードがあれば開き方を選ばせる
        // （空の指導箋はそのまま上書きする。空の指導箋を一覧に残さないため）
        if (useEditorStore.getState().items.length > 0) {
          setPendingImportResult(inspected.result);
          setShowConfirmDialog(true);
        } else {
          const opened = await openImportResult(inspected.result, "overwrite");
          if (!opened) {
            toast.info(PROJECT_TRANSITION_BUSY_MESSAGE);
            return;
          }
          toast.success(IMPORT_SUCCESS_MESSAGE);
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : IMPORT_FAILED_MESSAGE;
        toast.error(message);
      } finally {
        toast.dismiss(loadingToastId);
        setIsImporting(false);
      }
    },
    [openImportResult]
  );

  /**
   * 確認ダイアログで開き方を選んだとき
   */
  const handleConfirmImport = useCallback(
    (mode: ImportOpenMode) => {
      setShowConfirmDialog(false);
      if (pendingImportResult) {
        void applySingleImportResult(pendingImportResult, mode);
      }
    },
    [pendingImportResult, applySingleImportResult]
  );

  /**
   * 確認ダイアログでのキャンセル
   */
  const handleCancelImport = useCallback(() => {
    setShowConfirmDialog(false);
    setPendingImportResult(null);
  }, []);

  /**
   * 確認ダイアログの開閉状態変更
   */
  const handleDialogOpenChange = useCallback((open: boolean) => {
    setShowConfirmDialog(open);
    if (!open) {
      setPendingImportResult(null);
    }
  }, []);

  /**
   * テンプレートボタンクリック
   */
  const handleTemplateButtonClick = useCallback(() => {
    setTemplateSelectOpen(true);
  }, [setTemplateSelectOpen]);

  /**
   * 編集中の指導箋をマイテンプレートとして保存する
   */
  const handleSaveAsUserTemplate = useCallback(async (name: string) => {
    try {
      const {
        meta,
        settings: currentSettings,
        items,
      } = useEditorStore.getState();
      await saveUserTemplate(
        name,
        stateToProjectFile({ meta, settings: currentSettings, items })
      );
      toast.success(USER_TEMPLATE_SAVE_SUCCESS_MESSAGE);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : LIBRARY_SAVE_FAILED_MESSAGE;
      toast.error(message);
    }
  }, []);

  /**
   * マイ運動モーダルを開く（モバイルのメニューから）
   */
  const handleOpenExerciseCards = useCallback(() => {
    setExerciseCardLibraryOpen(true);
  }, [setExerciseCardLibraryOpen]);

  /**
   * 指導箋一覧を開く
   */
  const handleOpenProjectList = useCallback(() => {
    setShowProjectList(true);
  }, []);

  /**
   * プロジェクト削除ダイアログを開く
   */
  const handleOpenDeleteProjectDialog = useCallback(() => {
    setShowDeleteProjectDialog(true);
  }, []);

  /**
   * プロジェクト削除確認時の処理
   *
   * @remarks
   * ストアの deleteProject アクションで編集中のプロジェクトを IndexedDB から削除し、
   * 残りのうち最新の指導箋（なければ新しい空の指導箋）を開く。
   */
  const handleConfirmDeleteProject = useCallback(async () => {
    try {
      const deleted = await deleteProject();
      setShowDeleteProjectDialog(false);
      if (!deleted) {
        toast.info(PROJECT_TRANSITION_BUSY_MESSAGE);
        return;
      }
      toast.success(PROJECT_DELETE_SUCCESS_MESSAGE);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE;
      toast.error(message);
    }
  }, [deleteProject]);

  /**
   * プロジェクト削除キャンセル時の処理
   */
  const handleCancelDeleteProject = useCallback(() => {
    setShowDeleteProjectDialog(false);
  }, []);

  /**
   * プロジェクト削除ダイアログの開閉状態変更
   */
  const handleDeleteProjectDialogOpenChange = useCallback((open: boolean) => {
    setShowDeleteProjectDialog(open);
  }, []);

  /**
   * デザイン設定のダイアログを開く（モバイルのメニューから。デスクトップは右パネルのタブで開く）
   */
  const handleOpenDesignSettings = useCallback(() => {
    setDesignSettingsOpen(true);
  }, [setDesignSettingsOpen]);

  /**
   * モバイルメニューを開く
   */
  const handleOpenMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(true);
  }, []);

  /**
   * モバイルメニューを閉じる
   */
  const handleCloseMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  // SSR/ハイドレーション中はスケルトンを表示
  // isMobileが確定するまでコンポーネントツリーを固定し、ハイドレーションエラーを防止
  if (isMobile === undefined) {
    return (
      <header className="h-14 border-b border-border/40 bg-white">
        <div className="flex h-full items-center justify-between px-8">
          {/* 左側: ロゴプレースホルダー */}
          <div className="flex items-center gap-2">
            <div className="size-8 animate-pulse rounded-md bg-muted" />
            <div className="h-5 w-20 animate-pulse rounded bg-muted" />
          </div>
          {/* 右側: ボタンプレースホルダー */}
          <div className="flex items-center gap-2">
            <div className="h-8 w-24 animate-pulse rounded bg-muted" />
            <div className="h-8 w-24 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </header>
    );
  }

  return (
    <>
      {/* 隠しファイル入力（指導箋ファイル・一括バックアップ ZIP 共通。中身で自動判別する） */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.zip"
        onChange={(event) => void handleFileSelect(event)}
        className="hidden"
        aria-label="読み込むファイルを選択"
      />

      {/* モバイル/デスクトップ版ヘッダーの条件分岐 */}
      {isMobile ? (
        <>
          {/* モバイル版ヘッダー */}
          <MobileFloatingHeader
            leftSlot={
              <Button
                variant="ghost"
                size="icon"
                className="size-10 text-muted-foreground hover:text-foreground"
                onClick={handleOpenMobileMenu}
                aria-label="メニューを開く"
              >
                <Menu className="size-5" />
              </Button>
            }
            centerSlot={<ProjectInfo variant="mobile" />}
            rightSlot={
              <OutputMenu
                onPreview={() => void handlePreviewPDF()}
                onDownload={() => void handleDownloadPDF()}
                onDownloadPptx={() => void handleDownloadPptx()}
                isGenerating={isGeneratingOutput}
                disabled={!hasItems}
                isMobile
              />
            }
          />

          <MobileDropdownMenu
            open={isMobileMenuOpen}
            onClose={handleCloseMobileMenu}
            title="メニュー"
          >
            <MobileEditorMenu
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={undo}
              onRedo={redo}
              onProjectListClick={handleOpenProjectList}
              layoutType={settings.layoutType}
              onDesignSettingsClick={handleOpenDesignSettings}
              onTemplateClick={handleTemplateButtonClick}
              onExerciseCardsClick={handleOpenExerciseCards}
              onOpenClick={handleOpenClick}
              isImporting={isImporting}
              onExportJSON={handleExportJSON}
              onExportZIP={() => void handleExportZIP()}
              onExportBackup={() => void handleOpenBackupExport()}
              onDeleteProject={handleOpenDeleteProjectDialog}
              onClose={handleCloseMobileMenu}
            />
          </MobileDropdownMenu>
        </>
      ) : (
        /* デスクトップ版ヘッダー */
        <header className="h-14 border-b border-border/40 bg-white">
          <div className="relative flex h-full items-center gap-4 px-4 xl:px-8">
            {/* 左側: ロゴ + アプリ名（右側のボタンに押されて縦に折り返さないよう縮めない） */}
            <div className="relative z-10 flex shrink-0 items-center">
              <Link
                href="/"
                className="flex items-center gap-2 whitespace-nowrap text-lg font-bold tracking-tight transition-colors hover:text-primary"
                title={HOME_LINK_TOOLTIP}
              >
                <Image
                  src="/icons/logo.png"
                  alt=""
                  width={32}
                  height={32}
                  className="rounded-md"
                />
                {!hideAppName && <span>{APP_NAME}</span>}
              </Link>
            </div>

            {/* 右側: プロジェクト情報 + アクションボタン */}
            <div className="ml-auto flex items-center gap-2">
              {/* 元に戻す / やり直す */}
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-foreground"
                onClick={undo}
                disabled={!canUndo}
                title={UNDO_TOOLTIP}
                aria-label={UNDO_TOOLTIP}
              >
                <Undo2 className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-foreground"
                onClick={redo}
                disabled={!canRedo}
                title={REDO_TOOLTIP}
                aria-label={REDO_TOOLTIP}
              >
                <Redo2 className="size-4" />
              </Button>

              {/* 指導箋一覧 + プロジェクト名 + 削除ボタン */}
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-muted-foreground hover:text-foreground"
                onClick={handleOpenProjectList}
                title={PROJECT_LIST_TOOLTIP}
                aria-label={PROJECT_LIST_LABEL}
              >
                <Files className="size-4 text-orange-600" />
                {/* ヘッダーに余裕のない幅（2xl 未満）ではアイコンのみ（ツールチップで補う）。
                    xl で出すと、長いタイトルのときに 1280px 前後で収まらない */}
                <span className="hidden 2xl:inline">
                  {PROJECT_LIST_LABEL}
                </span>
              </Button>
              <ProjectInfo />
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-destructive"
                onClick={handleOpenDeleteProjectDialog}
                title={PROJECT_DELETE_TOOLTIP}
                aria-label={PROJECT_DELETE_TOOLTIP}
              >
                <Trash2 className="size-4 text-rose-500" />
              </Button>

              {/* セパレーター */}
              <div className="mx-1 h-6 w-px bg-border" />
              {/* ヘッダーに余裕のない幅（xl 未満）ではアイコンのみ（ツールチップで補う） */}
              {/* テンプレートボタン */}
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-muted-foreground hover:text-foreground"
                onClick={handleTemplateButtonClick}
                title={TEMPLATE_BUTTON_LABEL}
                aria-label={TEMPLATE_BUTTON_LABEL}
              >
                <LayoutTemplate className="size-4 text-violet-500" />
                <span className="hidden xl:inline">{TEMPLATE_BUTTON_LABEL}</span>
              </Button>

              {/* 読み込みボタン（指導箋ファイル・バックアップ ZIP を中身で自動判別） */}
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-muted-foreground hover:text-foreground"
                onClick={handleOpenClick}
                disabled={isImporting}
                title={isImporting ? IMPORT_LOADING_LABEL : IMPORT_OPEN_TOOLTIP}
                aria-label={
                  isImporting ? IMPORT_LOADING_LABEL : IMPORT_OPEN_LABEL
                }
              >
                {isImporting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FolderOpen className="size-4 text-emerald-500" />
                )}
                <span className="hidden xl:inline">
                  {isImporting ? IMPORT_LOADING_LABEL : IMPORT_OPEN_LABEL}
                </span>
              </Button>

              {/* 書き出しドロップダウンメニュー */}
              <ExportMenu
                onExportJSON={handleExportJSON}
                onExportZIP={() => void handleExportZIP()}
                onExportBackup={() => void handleOpenBackupExport()}
              />

              {/* 出力（PDF・PowerPoint）ドロップダウンメニュー */}
              <div className="ml-4">
                <OutputMenu
                  onPreview={() => void handlePreviewPDF()}
                  onDownload={() => void handleDownloadPDF()}
                  onDownloadPptx={() => void handleDownloadPptx()}
                  isGenerating={isGeneratingOutput}
                  disabled={!hasItems}
                  isMobile={isMobile}
                />
              </div>
            </div>
          </div>
        </header>
      )}

      {/* インポートの開き方（新規 / 上書き）の確認ダイアログ */}
      <ImportConfirmDialog
        open={showConfirmDialog}
        onOpenChange={handleDialogOpenChange}
        onConfirm={handleConfirmImport}
        onCancel={handleCancelImport}
      />

      {/* まとめてバックアップダイアログ */}
      <BackupExportDialog
        open={showBackupExportDialog}
        onOpenChange={setShowBackupExportDialog}
        counts={backupCounts}
        onExport={handleExecuteBackupExport}
      />

      {/* バックアップから復元ダイアログ */}
      <BackupRestoreDialog
        open={showBackupRestoreDialog}
        onOpenChange={handleBackupRestoreDialogOpenChange}
        backup={pendingBackup}
        currentCounts={backupCounts}
        onRestore={handleExecuteBackupRestore}
      />

      {/* 指導箋一覧（マイ指導箋） */}
      <ProjectListModal
        open={showProjectList}
        onOpenChange={setShowProjectList}
      />

      {/* PDFプレビューモーダル */}
      <PdfPreviewModal
        open={previewPdf !== null}
        onOpenChange={handleClosePreview}
        pdfUrl={previewPdf?.url ?? null}
        warnings={previewPdf?.warnings ?? []}
        onDownload={handleDownloadFromPreview}
      />

      {/* テンプレート選択モーダル */}
      <TemplateSelectModal
        open={isTemplateSelectOpen}
        onOpenChange={setTemplateSelectOpen}
        onSelect={applyTemplate}
        requireConfirmation={hasItems}
        currentTitle={title}
        canSaveCurrent={hasItems}
        onSaveCurrent={handleSaveAsUserTemplate}
      />

      {/* デザイン設定ダイアログ（モバイルのみ。開いたまま画面幅が変わっても、右パネルと重ねて出さない） */}
      <DesignSettingsDialog
        open={isMobile ? isDesignSettingsOpen : false}
        onOpenChange={setDesignSettingsOpen}
        settings={settings}
        onSettingsChange={updateSettings}
        initialSection={designSettingsSection}
      />

      {/* プロジェクト削除確認ダイアログ */}
      <AlertDialog
        open={showDeleteProjectDialog}
        onOpenChange={handleDeleteProjectDialogOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{PROJECT_DELETE_CONFIRM_TITLE}</AlertDialogTitle>
            <AlertDialogDescription>
              {PROJECT_DELETE_CONFIRM_DESCRIPTION}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelDeleteProject}>
              {BUTTON_CANCEL}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteProject}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {BUTTON_DELETE}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
