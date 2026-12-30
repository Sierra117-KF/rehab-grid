import {
  BACKUP_EXPORT_ALL_LABEL,
  BACKUP_EXPORT_SUCCESS_MESSAGE,
  BUTTON_CANCEL,
  BUTTON_DELETE,
  createMissingImagesWarning,
  createUnprintableCharsWarning,
  DEFAULT_PROJECT_TITLE,
  DESIGN_SETTINGS_LABEL,
  EXPORT_JSON_LABEL,
  EXPORT_MENU_LABEL,
  EXPORT_MENU_TOOLTIP,
  EXPORT_ZIP_LABEL,
  HOME_LINK_TOOLTIP,
  IMPORT_CONFIRM_DESCRIPTION,
  IMPORT_CONFIRM_TITLE,
  IMPORT_LOADING_LABEL,
  IMPORT_OPEN_LABEL,
  IMPORT_SUCCESS_MESSAGE,
  OPEN_AS_NEW_PROJECT_LABEL,
  OUTPUT_MENU_LABEL,
  OUTPUT_MENU_TOOLTIP,
  OUTPUT_PDF_DOWNLOAD_LABEL,
  OUTPUT_PDF_PREVIEW_LABEL,
  OUTPUT_PPTX_DOWNLOAD_DESCRIPTION,
  OUTPUT_PPTX_DOWNLOAD_LABEL,
  OVERWRITE_CURRENT_PROJECT_LABEL,
  PDF_DOWNLOAD_SUCCESS,
  PDF_GENERATING_SHORT,
  PDF_NO_CARDS_ERROR,
  PPTX_DOWNLOAD_SUCCESS,
  PPTX_GENERATING_MESSAGE,
  PROJECT_DELETE_CONFIRM_DESCRIPTION,
  PROJECT_DELETE_CONFIRM_TITLE,
  PROJECT_DELETE_SUCCESS_MESSAGE,
  PROJECT_DELETE_TOOLTIP,
  PROJECT_LIST_LABEL,
  PROJECT_TRANSITION_BUSY_MESSAGE,
  REDO_TOOLTIP,
  TEMPLATE_BUTTON_LABEL,
  UNDO_TOOLTIP,
  USER_TEMPLATE_SAVE_SUCCESS_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import type { EditorItem, LayoutType, ProjectMeta } from "@rehab-grid/core/types";
import { EditorHeader } from "@rehab-grid/ui/components/editor/EditorHeader";
import {
  ExportMenu,
  type ExportMenuProps,
} from "@rehab-grid/ui/components/editor/EditorHeader/ExportMenu";
import {
  ImportConfirmDialog,
  type ImportConfirmDialogProps,
} from "@rehab-grid/ui/components/editor/EditorHeader/ImportConfirmDialog";
import {
  OutputMenu,
  type OutputMenuProps,
} from "@rehab-grid/ui/components/editor/EditorHeader/OutputMenu";
import { ProjectInfo } from "@rehab-grid/ui/components/editor/EditorHeader/ProjectInfo";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * モック関数の定義（vi.hoisted で先に定義）
 */
const {
  mockToastSuccess,
  mockToastError,
  mockToastWarning,
  mockToastInfo,
  mockToastLoading,
  mockToastDismiss,
  mockOpenImportResult,
  mockRestoreBackup,
  mockDeleteProject,
  mockUpdateSettings,
  mockUseIsMobile,
  mockSetProjectTitle,
  mockUndo,
  mockRedo,
  mockGeneratePdf,
  mockPreparePdfGenerationData,
  mockGeneratePptx,
  mockPreparePptxGenerationData,
  mockDownloadBlob,
  mockDownloadProjectAsJSON,
  mockDownloadProjectAsZIP,
  mockCollectCurrentBackupCounts,
  mockExportBackupAsZIP,
  mockInspectImportFile,
  mockLoadTemplate,
  mockLoadUserTemplate,
  mockSaveUserTemplate,
} = vi.hoisted(() => ({
  mockLoadUserTemplate: vi
    .fn()
    .mockResolvedValue({ meta: {}, items: [], settings: {} }),
  mockSaveUserTemplate: vi.fn().mockResolvedValue("user-template-1"),
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
  mockToastWarning: vi.fn(),
  mockToastInfo: vi.fn(),
  mockToastLoading: vi.fn().mockReturnValue("loading-toast-id"),
  mockToastDismiss: vi.fn(),
  mockOpenImportResult: vi.fn().mockResolvedValue(true),
  mockRestoreBackup: vi.fn().mockResolvedValue({
    projects: 1,
    userTemplates: 0,
    exerciseCards: 0,
    customSnippets: 0,
    skippedSnippets: 0,
    images: 0,
  }),
  mockDeleteProject: vi.fn().mockResolvedValue(true),
  mockUpdateSettings: vi.fn(),
  mockUseIsMobile: vi.fn(() => false),
  mockSetProjectTitle: vi.fn(),
  mockUndo: vi.fn(),
  mockRedo: vi.fn(),
  mockGeneratePdf: vi.fn().mockResolvedValue({
    blob: new Blob(["pdf"], { type: "application/pdf" }),
    unprintableChars: [],
  }),
  mockPreparePdfGenerationData: vi
    .fn()
    .mockResolvedValue({ items: [], images: {} }),
  mockGeneratePptx: vi.fn().mockResolvedValue(new Blob(["pptx"])),
  mockPreparePptxGenerationData: vi.fn(),
  mockDownloadBlob: vi.fn(),
  mockDownloadProjectAsJSON: vi.fn(),
  mockDownloadProjectAsZIP: vi.fn().mockResolvedValue(undefined),
  mockCollectCurrentBackupCounts: vi.fn().mockResolvedValue({
    projects: 2,
    userTemplates: 1,
    exerciseCards: 3,
    customSnippets: 1,
    unusedImages: 1,
    totalImages: 2,
  }),
  mockExportBackupAsZIP: vi.fn().mockResolvedValue(undefined),
  mockInspectImportFile: vi.fn().mockResolvedValue({
    kind: "project",
    result: { meta: {}, items: [], settings: {} },
  }),
  mockLoadTemplate: vi
    .fn()
    .mockResolvedValue({ meta: {}, items: [], settings: {} }),
}));

/**
 * モック用のストア状態
 */
let mockStoreState: {
  meta: ProjectMeta;
  items: EditorItem[];
  settings: { layoutType: LayoutType; themeColor: string };
  past: unknown[];
  future: unknown[];
};

/**
 * next/image のモック
 */
vi.mock("next/image", async () => {
  const { mockNextImage } = await import("@/tests/mocks/next-image");
  return mockNextImage;
});

/**
 * next/link のモック
 */
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
    className?: string;
    title?: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

/**
 * sonner のモック
 */
vi.mock("sonner", () => ({
  toast: {
    success: mockToastSuccess,
    error: mockToastError,
    warning: mockToastWarning,
    info: mockToastInfo,
    loading: mockToastLoading,
    dismiss: mockToastDismiss,
  },
}));

/**
 * Zustand ストアのモック
 */
vi.mock("@/lib/store/useEditorStore", () => {
  const getFullState = () => ({
    ...mockStoreState,
    openImportResult: mockOpenImportResult,
    restoreBackup: mockRestoreBackup,
    deleteProject: mockDeleteProject,
    updateSettings: mockUpdateSettings,
    setProjectTitle: mockSetProjectTitle,
    undo: mockUndo,
    redo: mockRedo,
  });
  // applyTemplate はコンポーネントの外から useEditorStore.getState() で読むため、getState も用意する
  const useEditorStore = Object.assign(
    (selector: (state: ReturnType<typeof getFullState>) => unknown) =>
      selector(getFullState()),
    { getState: getFullState }
  );
  return {
    useEditorStore,
    stateToProjectFile: (state: typeof mockStoreState) => ({
      meta: state.meta,
      settings: state.settings,
      items: state.items,
    }),
  };
});

/**
 * usePdfWorker フックのモック
 */
vi.mock("@/hooks/usePdfWorker", () => ({
  usePdfWorker: () => ({
    state: { isGenerating: false },
    generatePdf: mockGeneratePdf,
  }),
}));

/**
 * エクスポート関連ユーティリティのモック
 */
vi.mock("@/utils/export", () => ({
  downloadProjectAsJSON: mockDownloadProjectAsJSON,
  downloadProjectAsZIP: mockDownloadProjectAsZIP,
}));

/**
 * 一括バックアップ関連ユーティリティのモック
 */
vi.mock("@/lib/backup", () => ({
  collectCurrentBackupCounts: mockCollectCurrentBackupCounts,
  exportBackupAsZIP: mockExportBackupAsZIP,
  inspectImportFile: mockInspectImportFile,
}));

/**
 * テンプレート関連ユーティリティのモック
 */
vi.mock("@/utils/template", () => ({
  loadTemplate: mockLoadTemplate,
  loadUserTemplate: mockLoadUserTemplate,
}));

/**
 * useIsMobile フックのモック（既定はデスクトップ。モバイルのテストでは mockUseIsMobile を差し替える）
 */
vi.mock("@/hooks/useMediaQuery", () => ({
  useIsMobile: mockUseIsMobile,
  useMediaQuery: () => false,
}));

/**
 * PDF関連ユーティリティのモック
 */
vi.mock("@/utils/pdf", () => ({
  generatePdfFilename: vi.fn(() => "test.pdf"),
  preparePdfGenerationData: mockPreparePdfGenerationData,
}));

/**
 * ダウンロードユーティリティのモック
 */
vi.mock("@/utils/download", () => ({
  downloadBlob: mockDownloadBlob,
}));

/**
 * PowerPoint 生成のモック（実ファイルの構造は core の document.test.ts で確認する）
 */
vi.mock("@/lib/pptx", () => ({
  generatePptx: mockGeneratePptx,
}));

vi.mock("@/utils/pptx", () => ({
  generatePptxFilename: vi.fn(() => "test.pptx"),
  preparePptxGenerationData: mockPreparePptxGenerationData,
}));

/**
 * DesignSettingsDialog のモック
 */
vi.mock("@/components/editor/DesignSettingsDialog", () => ({
  DesignSettingsDialog: ({
    open,
    onSettingsChange,
  }: {
    open: boolean;
    onSettingsChange: (
      updates: Partial<{ layoutType: LayoutType; themeColor: string }>,
      options?: { mergeKey?: string }
    ) => void;
  }) =>
    open ? (
      <div data-testid="design-settings-dialog">
        <button
          type="button"
          onClick={() => onSettingsChange({ layoutType: "grid3" })}
        >
          grid3を選択
        </button>
        <button
          type="button"
          onClick={() =>
            onSettingsChange(
              { themeColor: "#059669" },
              { mergeKey: "settings:themeColor" }
            )
          }
        >
          エメラルドを選択
        </button>
      </div>
    ) : null,
}));

/**
 * PdfPreviewModal のモック
 */
vi.mock("@/components/editor/PdfPreviewModal", () => ({
  PdfPreviewModal: ({
    open,
    onOpenChange,
    pdfUrl,
    warnings,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    pdfUrl: string | null;
    warnings: string[];
  }) =>
    open ? (
      <div
        data-testid="pdf-preview-modal"
        data-pdf-url={pdfUrl ?? ""}
      >
        {warnings.map((warning) => (
          <p key={warning}>{warning}</p>
        ))}
        <button type="button" onClick={() => onOpenChange(false)}>
          プレビューを閉じる
        </button>
      </div>
    ) : null,
}));

/**
 * TemplateSelectModal のモック
 */
vi.mock("@/components/editor/TemplateSelectModal", () => ({
  TemplateSelectModal: ({
    open,
    onSelect,
    onSaveCurrent,
  }: {
    open: boolean;
    onSelect: (
      id: string,
      mode: "new" | "overwrite",
      source: "official" | "user"
    ) => void;
    onSaveCurrent: (name: string) => void;
  }) =>
    open ? (
      <div data-testid="template-select-modal">
        <button
          type="button"
          onClick={() => onSelect("template-1", "new", "official")}
        >
          テンプレート選択
        </button>
        <button
          type="button"
          onClick={() => onSelect("user-template-1", "overwrite", "user")}
        >
          マイテンプレート選択
        </button>
        <button type="button" onClick={() => onSaveCurrent("膝の自主トレ")}>
          マイテンプレートとして保存
        </button>
      </div>
    ) : null,
}));

/**
 * マイテンプレートの保存（IndexedDB）のモック
 */
vi.mock("@/lib/db", () => ({
  saveUserTemplate: mockSaveUserTemplate,
}));

/**
 * ProjectListModal のモック（一覧の中身は ProjectListModal.test.tsx で確認する）
 */
vi.mock("@/components/editor/ProjectListModal", () => ({
  ProjectListModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="project-list-modal">マイ指導箋一覧</div> : null,
}));

/**
 * BackupExportDialog / BackupRestoreDialog のモック
 */
vi.mock("@/components/editor/BackupExportDialog", () => ({
  BackupExportDialog: ({
    open,
    onExport,
  }: {
    open: boolean;
    onExport: (selection: Record<string, boolean>) => Promise<void>;
  }) =>
    open ? (
      <div data-testid="backup-export-dialog">
        <button
          type="button"
          onClick={() =>
            void onExport({
              projects: true,
              userTemplates: true,
              exerciseCards: true,
              customSnippets: true,
              unusedImages: true,
            })
          }
        >
          一括バックアップ実行
        </button>
      </div>
    ) : null,
}));

vi.mock("@/components/editor/BackupRestoreDialog", () => ({
  BackupRestoreDialog: ({
    open,
    backup,
    onRestore,
  }: {
    open: boolean;
    backup: unknown;
    onRestore: (
      backup: unknown,
      selection: Record<string, boolean>,
      mode: "merge" | "replace"
    ) => Promise<void>;
  }) =>
    open ? (
      <div data-testid="backup-restore-dialog">
        <button
          type="button"
          onClick={() =>
            void onRestore(
              backup,
              {
                projects: true,
                userTemplates: false,
                exerciseCards: false,
                customSnippets: false,
                unusedImages: false,
              },
              "merge"
            )
          }
        >
          一括復元実行
        </button>
      </div>
    ) : null,
}));

/**
 * デフォルトのモックストア状態を生成
 */
function createDefaultMockStoreState(): typeof mockStoreState {
  return {
    meta: {
      version: "1.0.0",
      title: "テストプロジェクト",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      projectType: "training",
    },
    items: [],
    settings: { layoutType: "grid2", themeColor: "#3B82F6" },
    past: [],
    future: [],
  };
}

/**
 * テストアイテムを生成
 */
function createTestItem(overrides: Partial<EditorItem> = {}): EditorItem {
  return {
    id: "test-item-1",
    order: 0,
    title: "テスト運動",
    imageSource: "",
    description: "",
    ...overrides,
  };
}

beforeEach(() => {
  // ストア状態をリセット（ダイアログの開閉は実ストアで持つため、こちらも閉じておく）
  mockStoreState = createDefaultMockStoreState();
  mockUseIsMobile.mockReturnValue(false);
  useModalStore.setState({
    isDesignSettingsOpen: false,
    isTemplateSelectOpen: false,
  });
  // 全モック関数をクリア
  vi.clearAllMocks();
});

// ============================================================
// ExportMenu のテスト
// ============================================================

describe("ExportMenu", () => {
  /**
   * デフォルトのpropsを生成
   */
  function createDefaultExportMenuProps(): ExportMenuProps {
    return {
      onExportJSON: vi.fn(),
      onExportZIP: vi.fn(),
      onExportBackup: vi.fn(),
    };
  }

  /**
   * ExportMenu のセットアップヘルパー
   */
  function setupExportMenu(
    overrides: Partial<ExportMenuProps> = {}
  ): ExportMenuProps {
    const props = { ...createDefaultExportMenuProps(), ...overrides };
    render(<ExportMenu {...props} />);
    return props;
  }

  it("書き出しボタンが表示され、一括バックアップを含むツールチップを持つ", () => {
    setupExportMenu();

    const button = screen.getByRole("button", {
      name: new RegExp(EXPORT_MENU_LABEL),
    });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute("title", EXPORT_MENU_TOOLTIP);
  });

  it("書き出しボタンをクリックするとドロップダウンが表示される", async () => {
    const user = userEvent.setup();
    setupExportMenu();

    const button = screen.getByRole("button", {
      name: new RegExp(EXPORT_MENU_LABEL),
    });
    await user.click(button);

    expect(screen.getByText(EXPORT_JSON_LABEL)).toBeInTheDocument();
    expect(screen.getByText(EXPORT_ZIP_LABEL)).toBeInTheDocument();
  });

  it("「テキストのみ（JSON）」クリックで onExportJSON が呼ばれる", async () => {
    const user = userEvent.setup();
    const props = setupExportMenu();

    const button = screen.getByRole("button", {
      name: new RegExp(EXPORT_MENU_LABEL),
    });
    await user.click(button);
    await user.click(screen.getByText(EXPORT_JSON_LABEL));

    expect(props.onExportJSON).toHaveBeenCalledTimes(1);
  });

  it("「画像付き（ZIP）」クリックで onExportZIP が呼ばれる", async () => {
    const user = userEvent.setup();
    const props = setupExportMenu();

    const button = screen.getByRole("button", {
      name: new RegExp(EXPORT_MENU_LABEL),
    });
    await user.click(button);
    await user.click(screen.getByText(EXPORT_ZIP_LABEL));

    expect(props.onExportZIP).toHaveBeenCalledTimes(1);
  });

  it("「まとめてバックアップ（ZIP）」クリックで onExportBackup が呼ばれる", async () => {
    const user = userEvent.setup();
    const props = setupExportMenu();

    await user.click(
      screen.getByRole("button", { name: new RegExp(EXPORT_MENU_LABEL) })
    );
    await user.click(screen.getByText(BACKUP_EXPORT_ALL_LABEL));

    expect(props.onExportBackup).toHaveBeenCalledTimes(1);
  });

  it("書き出しメニューには復元（読み込み）の項目を置かない", async () => {
    const user = userEvent.setup();
    setupExportMenu();

    await user.click(
      screen.getByRole("button", { name: new RegExp(EXPORT_MENU_LABEL) })
    );

    expect(screen.queryByText(/復元/)).not.toBeInTheDocument();
  });
});

// ============================================================
// OutputMenu のテスト
// ============================================================

describe("OutputMenu", () => {
  /**
   * デフォルトのpropsを生成
   */
  function createDefaultOutputMenuProps(): OutputMenuProps {
    return {
      onPreview: vi.fn(),
      onDownload: vi.fn(),
      onDownloadPptx: vi.fn(),
      isGenerating: false,
      disabled: false,
    };
  }

  /**
   * OutputMenu のセットアップヘルパー
   */
  function setupOutputMenu(
    overrides: Partial<OutputMenuProps> = {}
  ): OutputMenuProps {
    const props = { ...createDefaultOutputMenuProps(), ...overrides };
    render(<OutputMenu {...props} />);
    return props;
  }

  /** トリガーボタンを開く */
  async function openMenu(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP }));
  }

  it("ダウンロードボタンが表示され、アクセシブルネームとツールチップは表示ラベルで始まる", () => {
    setupOutputMenu();

    const button = screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP });
    expect(button).toHaveAttribute("title", OUTPUT_MENU_TOOLTIP);
    expect(button).toHaveTextContent(OUTPUT_MENU_LABEL);
    expect(OUTPUT_MENU_TOOLTIP).toMatch(new RegExp(`^${OUTPUT_MENU_LABEL}`));
  });

  it("開くと PDFプレビュー・PDFダウンロード・PowerPointダウンロードが表示される", async () => {
    const user = userEvent.setup();
    setupOutputMenu();

    await openMenu(user);

    expect(
      screen.getByRole("menuitem", { name: OUTPUT_PDF_PREVIEW_LABEL })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: OUTPUT_PDF_DOWNLOAD_LABEL })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: OUTPUT_PPTX_DOWNLOAD_LABEL })
    ).toBeInTheDocument();
  });

  it("PowerPoint 項目の補足テキストは名前に連結せず、説明として結びつける", async () => {
    const user = userEvent.setup();
    setupOutputMenu();

    await openMenu(user);

    const pptxItem = screen.getByRole("menuitem", {
      name: OUTPUT_PPTX_DOWNLOAD_LABEL,
    });
    expect(pptxItem).toHaveAccessibleDescription(
      OUTPUT_PPTX_DOWNLOAD_DESCRIPTION
    );
  });

  it("モバイルでは PDFプレビューだけを出さず、PowerPointダウンロードは表示する", async () => {
    const user = userEvent.setup();
    setupOutputMenu({ isMobile: true });

    await openMenu(user);

    expect(
      screen.queryByRole("menuitem", { name: OUTPUT_PDF_PREVIEW_LABEL })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: OUTPUT_PDF_DOWNLOAD_LABEL })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: OUTPUT_PPTX_DOWNLOAD_LABEL })
    ).toBeInTheDocument();
  });

  it.each([
    { label: OUTPUT_PDF_PREVIEW_LABEL, handler: "onPreview" },
    { label: OUTPUT_PDF_DOWNLOAD_LABEL, handler: "onDownload" },
    { label: OUTPUT_PPTX_DOWNLOAD_LABEL, handler: "onDownloadPptx" },
  ] as const)("「$label」クリックで $handler が呼ばれる", async ({
    label,
    handler,
  }) => {
    const user = userEvent.setup();
    const props = setupOutputMenu();

    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: label }));

    expect(props[handler]).toHaveBeenCalledTimes(1);
  });

  it("disabled=true のときダウンロードボタンが無効になる", () => {
    setupOutputMenu({ disabled: true });

    expect(
      screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
    ).toBeDisabled();
  });

  it("isGenerating=true のときボタンが無効になり、生成中テキストが表示される", () => {
    setupOutputMenu({ isGenerating: true });

    const button = screen.getByRole("button", { name: PDF_GENERATING_SHORT });
    expect(button).toBeDisabled();
  });
});

// ============================================================
// ImportConfirmDialog のテスト
// ============================================================

describe("ImportConfirmDialog", () => {
  /**
   * デフォルトのpropsを生成
   */
  function createDefaultImportConfirmDialogProps(): ImportConfirmDialogProps {
    return {
      open: false,
      onOpenChange: vi.fn(),
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
    };
  }

  /**
   * ImportConfirmDialog のセットアップヘルパー
   */
  function setupImportConfirmDialog(
    overrides: Partial<ImportConfirmDialogProps> = {}
  ): ImportConfirmDialogProps {
    const props = { ...createDefaultImportConfirmDialogProps(), ...overrides };
    render(<ImportConfirmDialog {...props} />);
    return props;
  }

  it("open=false のときダイアログが表示されない", () => {
    setupImportConfirmDialog({ open: false });

    expect(screen.queryByText(IMPORT_CONFIRM_TITLE)).not.toBeInTheDocument();
  });

  it("open=true のときダイアログが表示される", () => {
    setupImportConfirmDialog({ open: true });

    expect(screen.getByText(IMPORT_CONFIRM_TITLE)).toBeInTheDocument();
    expect(screen.getByText(IMPORT_CONFIRM_DESCRIPTION)).toBeInTheDocument();
  });

  it("「新しい指導箋で開く」クリックで onConfirm が new で呼ばれる", async () => {
    const user = userEvent.setup();
    const props = setupImportConfirmDialog({ open: true });

    await user.click(
      screen.getByRole("button", { name: OPEN_AS_NEW_PROJECT_LABEL })
    );

    expect(props.onConfirm).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).toHaveBeenCalledWith("new");
  });

  it("「現在の指導箋に上書き」クリックで onConfirm が overwrite で呼ばれる", async () => {
    const user = userEvent.setup();
    const props = setupImportConfirmDialog({ open: true });

    await user.click(
      screen.getByRole("button", { name: OVERWRITE_CURRENT_PROJECT_LABEL })
    );

    expect(props.onConfirm).toHaveBeenCalledWith("overwrite");
  });

  it("「キャンセル」クリックで onCancel が呼ばれる", async () => {
    const user = userEvent.setup();
    const props = setupImportConfirmDialog({ open: true });

    await user.click(screen.getByRole("button", { name: BUTTON_CANCEL }));

    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });
});

// ============================================================
// ProjectInfo のテスト
// ============================================================

describe("ProjectInfo", () => {
  describe("デスクトップ版（デフォルト）", () => {
    it("プロジェクト名ボタンが表示される", () => {
      render(<ProjectInfo />);

      expect(
        screen.getByRole("button", { name: "テストプロジェクト" })
      ).toBeInTheDocument();
    });

    it("タイトルが空の場合デフォルトタイトルが表示される", () => {
      mockStoreState.meta.title = "";
      render(<ProjectInfo />);

      expect(
        screen.getByRole("button", { name: DEFAULT_PROJECT_TITLE })
      ).toBeInTheDocument();
    });

    it("クリックで編集モードに切り替わる", async () => {
      const user = userEvent.setup();
      render(<ProjectInfo />);

      await user.click(
        screen.getByRole("button", { name: "テストプロジェクト" })
      );

      expect(screen.getByRole("textbox")).toBeInTheDocument();
      expect(screen.getByRole("textbox")).toHaveValue("テストプロジェクト");
    });

    it("入力後 Enter で確定される", async () => {
      const user = userEvent.setup();
      render(<ProjectInfo />);

      await user.click(
        screen.getByRole("button", { name: "テストプロジェクト" })
      );
      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.type(input, "新しいタイトル{Enter}");

      expect(mockSetProjectTitle).toHaveBeenCalledWith("新しいタイトル");
    });

    it("Escape で編集がキャンセルされる", async () => {
      const user = userEvent.setup();
      render(<ProjectInfo />);

      await user.click(
        screen.getByRole("button", { name: "テストプロジェクト" })
      );
      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.type(input, "変更中のタイトル{Escape}");

      // 編集モードが終了し、ボタンに戻る
      expect(
        screen.getByRole("button", { name: "テストプロジェクト" })
      ).toBeInTheDocument();
      // setProjectTitle は呼ばれない
      expect(mockSetProjectTitle).not.toHaveBeenCalled();
    });

    it.each(["Enter", "Escape"])(
      "漢字変換中の %s では編集を終えない",
      async (key) => {
        const user = userEvent.setup();
        render(<ProjectInfo />);

        await user.click(
          screen.getByRole("button", { name: "テストプロジェクト" })
        );
        const input = screen.getByRole("textbox");
        await user.clear(input);
        await user.type(input, "変換中");
        fireEvent.keyDown(input, { key, isComposing: true });

        expect(screen.getByRole("textbox")).toHaveValue("変換中");
        expect(mockSetProjectTitle).not.toHaveBeenCalled();
      }
    );

    it("blur で確定される", async () => {
      const user = userEvent.setup();
      render(<ProjectInfo />);

      await user.click(
        screen.getByRole("button", { name: "テストプロジェクト" })
      );
      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.type(input, "blurで確定");
      await user.tab(); // フォーカスを外す

      expect(mockSetProjectTitle).toHaveBeenCalledWith("blurで確定");
    });
  });

  describe('モバイル版（variant="mobile"）', () => {
    it("プロジェクト名ボタンが表示される", () => {
      render(<ProjectInfo variant="mobile" />);

      expect(
        screen.getByRole("button", { name: "テストプロジェクト" })
      ).toBeInTheDocument();
    });

    it("タイトルが空の場合デフォルトタイトルが表示される", () => {
      mockStoreState.meta.title = "";
      render(<ProjectInfo variant="mobile" />);

      expect(
        screen.getByRole("button", { name: DEFAULT_PROJECT_TITLE })
      ).toBeInTheDocument();
    });

    it("タップで編集モードに切り替わる", async () => {
      const user = userEvent.setup();
      render(<ProjectInfo variant="mobile" />);

      await user.click(
        screen.getByRole("button", { name: "テストプロジェクト" })
      );

      expect(screen.getByRole("textbox")).toBeInTheDocument();
      expect(screen.getByRole("textbox")).toHaveValue("テストプロジェクト");
    });

    it("入力後 Enter で確定される", async () => {
      const user = userEvent.setup();
      render(<ProjectInfo variant="mobile" />);

      await user.click(
        screen.getByRole("button", { name: "テストプロジェクト" })
      );
      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.type(input, "モバイルで変更{Enter}");

      expect(mockSetProjectTitle).toHaveBeenCalledWith("モバイルで変更");
    });

    it("Escape で編集がキャンセルされる", async () => {
      const user = userEvent.setup();
      render(<ProjectInfo variant="mobile" />);

      await user.click(
        screen.getByRole("button", { name: "テストプロジェクト" })
      );
      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.type(input, "キャンセルテスト{Escape}");

      expect(
        screen.getByRole("button", { name: "テストプロジェクト" })
      ).toBeInTheDocument();
      expect(mockSetProjectTitle).not.toHaveBeenCalled();
    });

    it("blur で確定される", async () => {
      const user = userEvent.setup();
      render(<ProjectInfo variant="mobile" />);

      await user.click(
        screen.getByRole("button", { name: "テストプロジェクト" })
      );
      const input = screen.getByRole("textbox");
      await user.clear(input);
      await user.type(input, "モバイルblur確定");
      await user.tab();

      expect(mockSetProjectTitle).toHaveBeenCalledWith("モバイルblur確定");
    });
  });
});

// ============================================================
// EditorHeader 統合テスト
// ============================================================

describe("EditorHeader", () => {
  describe("基本レンダリング", () => {
    it("ホームリンクが表示される", () => {
      render(<EditorHeader />);

      const homeLink = screen.getByRole("link", { name: "リハぐり" });
      expect(homeLink).toBeInTheDocument();
      expect(homeLink).toHaveAttribute("href", "/");
      expect(homeLink).toHaveAttribute("title", HOME_LINK_TOOLTIP);
    });

    it("プロジェクト名が表示される", () => {
      render(<EditorHeader />);

      expect(
        screen.getByRole("button", { name: "テストプロジェクト" })
      ).toBeInTheDocument();
    });

    it("テンプレートボタンが表示される", () => {
      render(<EditorHeader />);

      expect(
        screen.getByRole("button", { name: new RegExp(TEMPLATE_BUTTON_LABEL) })
      ).toBeInTheDocument();
    });

    it("読み込みボタンが表示される", () => {
      render(<EditorHeader />);

      expect(
        screen.getByRole("button", { name: new RegExp(IMPORT_OPEN_LABEL) })
      ).toBeInTheDocument();
    });

    it("書き出しボタンが表示される", () => {
      render(<EditorHeader />);

      expect(
        screen.getByRole("button", { name: new RegExp(EXPORT_MENU_LABEL) })
      ).toBeInTheDocument();
    });

    it("ダウンロード（PDF・PowerPoint）ボタンが表示される", () => {
      render(<EditorHeader />);

      expect(
        screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
      ).toBeInTheDocument();
    });

    it("削除ボタンが表示される", () => {
      render(<EditorHeader />);

      expect(
        screen.getByRole("button", { name: PROJECT_DELETE_TOOLTIP })
      ).toBeInTheDocument();
    });
  });

  describe("元に戻す / やり直す", () => {
    it("履歴がないときはどちらのボタンも無効になる", () => {
      render(<EditorHeader />);

      expect(screen.getByRole("button", { name: UNDO_TOOLTIP })).toBeDisabled();
      expect(screen.getByRole("button", { name: REDO_TOOLTIP })).toBeDisabled();
    });

    it("履歴があるときはボタンが有効になり、クリックで undo / redo が呼ばれる", async () => {
      mockStoreState.past = [{}];
      mockStoreState.future = [{}];
      const user = userEvent.setup();
      render(<EditorHeader />);

      const undoButton = screen.getByRole("button", { name: UNDO_TOOLTIP });
      const redoButton = screen.getByRole("button", { name: REDO_TOOLTIP });
      expect(undoButton).toHaveAttribute("title", UNDO_TOOLTIP);
      await user.click(undoButton);
      await user.click(redoButton);

      expect(mockUndo).toHaveBeenCalledTimes(1);
      expect(mockRedo).toHaveBeenCalledTimes(1);
    });
  });

  describe("デザイン設定", () => {
    it("デスクトップでは、右パネルのタブと重なるためヘッダーにボタンを出さない", () => {
      render(<EditorHeader />);

      expect(
        screen.queryByRole("button", {
          name: new RegExp(DESIGN_SETTINGS_LABEL),
        })
      ).not.toBeInTheDocument();
    });

    it("モバイルでは、メニューの「デザイン設定」からダイアログを開く", async () => {
      mockUseIsMobile.mockReturnValue(true);
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: "メニューを開く" })
      );
      await user.click(
        screen.getByRole("button", {
          name: new RegExp(DESIGN_SETTINGS_LABEL),
        })
      );

      expect(screen.getByTestId("design-settings-dialog")).toBeInTheDocument();
    });

    it("ダイアログを開いたままデスクトップの幅になったら、ダイアログを出さない", () => {
      useModalStore.setState({ isDesignSettingsOpen: true });

      render(<EditorHeader />);

      expect(
        screen.queryByTestId("design-settings-dialog")
      ).not.toBeInTheDocument();
    });

    it("モバイルのダイアログで列数・テーマカラーを選ぶと updateSettings が呼ばれる", async () => {
      mockUseIsMobile.mockReturnValue(true);
      useModalStore.setState({ isDesignSettingsOpen: true });
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(screen.getByRole("button", { name: "grid3を選択" }));

      await user.click(screen.getByRole("button", { name: "エメラルドを選択" }));

      expect(mockUpdateSettings).toHaveBeenCalledWith({ layoutType: "grid3" });
      expect(mockUpdateSettings).toHaveBeenCalledWith(
        { themeColor: "#059669" },
        { mergeKey: "settings:themeColor" }
      );
    });
  });

  describe("テンプレート選択", () => {
    it("テンプレートボタンをクリックするとモーダルが表示される", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: new RegExp(TEMPLATE_BUTTON_LABEL) })
      );

      expect(screen.getByTestId("template-select-modal")).toBeInTheDocument();
      expect(useModalStore.getState().isTemplateSelectOpen).toBeTruthy();
    });

    it("ヘッダーの外からストア経由でモーダルを開ける", () => {
      render(<EditorHeader />);
      expect(
        screen.queryByTestId("template-select-modal")
      ).not.toBeInTheDocument();

      act(() => {
        useModalStore.getState().setTemplateSelectOpen(true);
      });

      expect(screen.getByTestId("template-select-modal")).toBeInTheDocument();
    });

    it("選んだ開き方でテンプレートを開く", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: new RegExp(TEMPLATE_BUTTON_LABEL) })
      );
      await user.click(screen.getByRole("button", { name: "テンプレート選択" }));

      await waitFor(() => {
        expect(mockOpenImportResult).toHaveBeenCalledWith(
          { meta: {}, items: [], settings: {} },
          "new"
        );
      });
      expect(mockLoadTemplate).toHaveBeenCalledWith("template-1");
    });

    it("マイテンプレートは IndexedDB から読み込んで開く", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: new RegExp(TEMPLATE_BUTTON_LABEL) })
      );
      await user.click(
        screen.getByRole("button", { name: "マイテンプレート選択" })
      );

      await waitFor(() => {
        expect(mockOpenImportResult).toHaveBeenCalledWith(
          { meta: {}, items: [], settings: {} },
          "overwrite"
        );
      });
      expect(mockLoadUserTemplate).toHaveBeenCalledWith("user-template-1");
      expect(mockLoadTemplate).not.toHaveBeenCalled();
    });

    it("編集中の指導箋をマイテンプレートとして保存し、完了を通知する", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: new RegExp(TEMPLATE_BUTTON_LABEL) })
      );
      await user.click(
        screen.getByRole("button", { name: "マイテンプレートとして保存" })
      );

      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith(
          USER_TEMPLATE_SAVE_SUCCESS_MESSAGE
        );
      });
      expect(mockSaveUserTemplate).toHaveBeenCalledWith("膝の自主トレ", {
        meta: mockStoreState.meta,
        settings: mockStoreState.settings,
        items: mockStoreState.items,
      });
    });

    it("マイテンプレートの保存に失敗したらエラーを通知する", async () => {
      const user = userEvent.setup();
      mockSaveUserTemplate.mockRejectedValueOnce(new Error("保存エラー"));
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: new RegExp(TEMPLATE_BUTTON_LABEL) })
      );
      await user.click(
        screen.getByRole("button", { name: "マイテンプレートとして保存" })
      );

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith("保存エラー");
      });
    });
  });

  describe("インポート（読み込み）", () => {
    /** 隠しファイル入力にファイルを選ばせる */
    const selectFile = async (user: ReturnType<typeof userEvent.setup>) => {
      const file = new File(["{}"], "project.json", {
        type: "application/json",
      });
      await user.upload(
        screen.getByLabelText("読み込むファイルを選択"),
        file
      );
      return file;
    };

    it("カードがなければ確認せずに現在の指導箋へ上書きで開く", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      const file = await selectFile(user);

      await waitFor(() => {
        expect(mockOpenImportResult).toHaveBeenCalledWith(
          { meta: {}, items: [], settings: {} },
          "overwrite"
        );
      });
      expect(mockInspectImportFile).toHaveBeenCalledWith(file);
      expect(mockToastLoading).toHaveBeenCalledWith(IMPORT_LOADING_LABEL);
      expect(mockToastDismiss).toHaveBeenCalledWith("loading-toast-id");
      expect(screen.queryByText(IMPORT_CONFIRM_TITLE)).not.toBeInTheDocument();
    });

    it("カードがあれば開き方を選ばせ、選んだ開き方で開く", async () => {
      mockStoreState.items = [createTestItem()];
      const user = userEvent.setup();
      render(<EditorHeader />);

      await selectFile(user);
      await waitFor(() => {
        expect(screen.getByText(IMPORT_CONFIRM_TITLE)).toBeInTheDocument();
      });
      expect(mockOpenImportResult).not.toHaveBeenCalled();

      await user.click(
        screen.getByRole("button", { name: OPEN_AS_NEW_PROJECT_LABEL })
      );

      await waitFor(() => {
        expect(mockOpenImportResult).toHaveBeenCalledWith(
          { meta: {}, items: [], settings: {} },
          "new"
        );
      });
    });

    it("カードがなく、ほかの処理の実行中で開けなかったら、成功とせずに案内する", async () => {
      mockOpenImportResult.mockResolvedValueOnce(false);
      const user = userEvent.setup();
      render(<EditorHeader />);

      await selectFile(user);

      await waitFor(() => {
        expect(mockToastInfo).toHaveBeenCalledWith(
          PROJECT_TRANSITION_BUSY_MESSAGE
        );
      });
      expect(mockToastSuccess).not.toHaveBeenCalledWith(IMPORT_SUCCESS_MESSAGE);
      expect(mockToastDismiss).toHaveBeenCalledWith("loading-toast-id");
    });

    it("開き方を選んだあと、ほかの処理の実行中で開けなかったら、成功とせずに案内する", async () => {
      mockOpenImportResult.mockResolvedValueOnce(false);
      mockStoreState.items = [createTestItem()];
      const user = userEvent.setup();
      render(<EditorHeader />);

      await selectFile(user);
      await user.click(
        await screen.findByRole("button", {
          name: OVERWRITE_CURRENT_PROJECT_LABEL,
        })
      );

      await waitFor(() => {
        expect(mockToastInfo).toHaveBeenCalledWith(
          PROJECT_TRANSITION_BUSY_MESSAGE
        );
      });
      expect(mockToastSuccess).not.toHaveBeenCalledWith(IMPORT_SUCCESS_MESSAGE);
      expect(mockToastDismiss).toHaveBeenCalledWith("loading-toast-id");
    });

    it("一括バックアップZIPを開いたときは自動的に復元ダイアログへ誘導する", async () => {
      const dummyBackup = { manifest: {}, images: new Map(), counts: {} };
      mockInspectImportFile.mockResolvedValueOnce({
        kind: "backup",
        backup: dummyBackup,
      });
      const user = userEvent.setup();
      render(<EditorHeader />);

      await selectFile(user);

      await waitFor(() => {
        expect(screen.getByTestId("backup-restore-dialog")).toBeInTheDocument();
      });
      await user.click(screen.getByRole("button", { name: "一括復元実行" }));

      await waitFor(() => {
        expect(mockRestoreBackup).toHaveBeenCalledWith(
          dummyBackup,
          expect.any(Object),
          "merge"
        );
      });
    });
  });

  describe("まとめてバックアップ", () => {
    it("メニューからダイアログを開き、実行すると exportBackupAsZIP が呼ばれる", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: new RegExp(EXPORT_MENU_LABEL) })
      );
      await user.click(screen.getByText(BACKUP_EXPORT_ALL_LABEL));

      await waitFor(() => {
        expect(screen.getByTestId("backup-export-dialog")).toBeInTheDocument();
      });
      await user.click(
        screen.getByRole("button", { name: "一括バックアップ実行" })
      );

      await waitFor(() => {
        expect(mockExportBackupAsZIP).toHaveBeenCalledTimes(1);
      });
      expect(mockToastSuccess).toHaveBeenCalledWith(
        BACKUP_EXPORT_SUCCESS_MESSAGE
      );
    });

    it("画像付きZIPの書き出しに失敗したらエラーを通知する", async () => {
      mockDownloadProjectAsZIP.mockRejectedValueOnce(
        new Error("ZIP生成エラー")
      );
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: new RegExp(EXPORT_MENU_LABEL) })
      );
      await user.click(screen.getByText(EXPORT_ZIP_LABEL));

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith("ZIP生成エラー");
      });
    });
  });

  describe("マイ指導箋", () => {
    it("マイ指導箋ボタンをクリックすると指導箋一覧が表示される", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: PROJECT_LIST_LABEL })
      );

      expect(screen.getByTestId("project-list-modal")).toBeInTheDocument();
    });
  });

  describe("プロジェクト削除", () => {
    it("削除ボタンをクリックすると確認ダイアログが表示される", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: PROJECT_DELETE_TOOLTIP })
      );

      expect(
        screen.getByText(PROJECT_DELETE_CONFIRM_TITLE)
      ).toBeInTheDocument();
      expect(
        screen.getByText(PROJECT_DELETE_CONFIRM_DESCRIPTION)
      ).toBeInTheDocument();
    });

    it("確認ダイアログで「削除」をクリックすると deleteProject が呼ばれる", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: PROJECT_DELETE_TOOLTIP })
      );
      await user.click(screen.getByRole("button", { name: BUTTON_DELETE }));

      await waitFor(() => {
        expect(mockDeleteProject).toHaveBeenCalledTimes(1);
      });
      expect(mockToastSuccess).toHaveBeenCalledWith(
        PROJECT_DELETE_SUCCESS_MESSAGE
      );
    });

    it("ほかの処理の実行中で削除できなかったら、成功とせずに案内する", async () => {
      mockDeleteProject.mockResolvedValueOnce(false);
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: PROJECT_DELETE_TOOLTIP })
      );
      await user.click(screen.getByRole("button", { name: BUTTON_DELETE }));

      await waitFor(() => {
        expect(mockToastInfo).toHaveBeenCalledWith(
          PROJECT_TRANSITION_BUSY_MESSAGE
        );
      });
      expect(mockToastSuccess).not.toHaveBeenCalledWith(
        PROJECT_DELETE_SUCCESS_MESSAGE
      );
    });

    it("確認ダイアログで「キャンセル」をクリックするとダイアログが閉じる", async () => {
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: PROJECT_DELETE_TOOLTIP })
      );
      await user.click(screen.getByRole("button", { name: BUTTON_CANCEL }));

      await waitFor(() => {
        expect(
          screen.queryByText(PROJECT_DELETE_CONFIRM_TITLE)
        ).not.toBeInTheDocument();
      });
      expect(mockDeleteProject).not.toHaveBeenCalled();
    });
  });

  describe("アイテムの有無とダウンロードボタンの状態", () => {
    it("アイテムがない場合ダウンロードボタンが無効になる", () => {
      mockStoreState.items = [];
      render(<EditorHeader />);

      expect(
        screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
      ).toBeDisabled();
    });

    it("アイテムがある場合ダウンロードボタンが有効になる", () => {
      mockStoreState.items = [createTestItem()];
      render(<EditorHeader />);

      expect(
        screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
      ).not.toBeDisabled();
    });
  });

  describe("PowerPointダウンロード", () => {
    /** メニューを開いて PowerPoint ダウンロードを選ぶ */
    async function clickPptxDownload(user: ReturnType<typeof userEvent.setup>) {
      await user.click(
        screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
      );
      await user.click(
        screen.getByRole("menuitem", { name: OUTPUT_PPTX_DOWNLOAD_LABEL })
      );
    }

    it("グリッド設定のままでも生成データを準備し、生成した .pptx をダウンロードして通知する", async () => {
      const item = createTestItem();
      mockStoreState.items = [item];
      const pptxData = { meta: mockStoreState.meta, items: [item], images: {} };
      const blob = new Blob(["pptx"]);
      mockPreparePptxGenerationData.mockResolvedValueOnce(pptxData);
      mockGeneratePptx.mockResolvedValueOnce(blob);
      const user = userEvent.setup();
      render(<EditorHeader />);

      await clickPptxDownload(user);

      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith(PPTX_DOWNLOAD_SUCCESS);
      });
      expect(mockPreparePptxGenerationData).toHaveBeenCalledWith(
        [item],
        mockStoreState.meta,
        mockStoreState.settings
      );
      expect(mockToastInfo).toHaveBeenCalledWith(PPTX_GENERATING_MESSAGE);
      expect(mockGeneratePptx).toHaveBeenCalledWith(pptxData);
      expect(mockDownloadBlob).toHaveBeenCalledWith(blob, "test.pptx");
      expect(mockGeneratePdf).not.toHaveBeenCalled();
    });

    it("生成中はボタンが無効になり二重実行できず、完了すると元に戻る", async () => {
      mockStoreState.items = [createTestItem()];
      mockPreparePptxGenerationData.mockResolvedValueOnce({
        items: [],
        images: {},
      });
      let resolveGenerate: (blob: Blob) => void = () => {};
      mockGeneratePptx.mockReturnValueOnce(
        new Promise<Blob>((resolve) => {
          resolveGenerate = resolve;
        })
      );
      const user = userEvent.setup();
      render(<EditorHeader />);

      await clickPptxDownload(user);

      const generatingButton = await screen.findByRole("button", {
        name: PDF_GENERATING_SHORT,
      });
      expect(generatingButton).toBeDisabled();

      resolveGenerate(new Blob(["pptx"]));

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
        ).not.toBeDisabled();
      });
      expect(mockGeneratePptx).toHaveBeenCalledTimes(1);
    });

    it("生成に失敗したらエラーを通知し、ダウンロードしない", async () => {
      mockStoreState.items = [createTestItem()];
      mockPreparePptxGenerationData.mockResolvedValueOnce({
        items: [],
        images: {},
      });
      mockGeneratePptx.mockRejectedValueOnce(new Error("PPTX生成エラー"));
      const user = userEvent.setup();
      render(<EditorHeader />);

      await clickPptxDownload(user);

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith("PPTX生成エラー");
      });
      expect(mockDownloadBlob).not.toHaveBeenCalled();
      expect(mockToastError).not.toHaveBeenCalledWith(PDF_NO_CARDS_ERROR);
      expect(
        screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
      ).not.toBeDisabled();
    });

    it("準備データが null のときは生成・ダウンロードせずボタンが元に戻る", async () => {
      mockStoreState.items = [createTestItem()];
      mockPreparePptxGenerationData.mockResolvedValueOnce(null);
      const user = userEvent.setup();
      render(<EditorHeader />);

      await clickPptxDownload(user);

      await waitFor(() => {
        expect(mockPreparePptxGenerationData).toHaveBeenCalledTimes(1);
      });
      expect(mockGeneratePptx).not.toHaveBeenCalled();
      expect(mockDownloadBlob).not.toHaveBeenCalled();
      expect(mockToastInfo).not.toHaveBeenCalled();
      expect(
        screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
      ).not.toBeDisabled();
    });

    it("PDFダウンロードの準備中も出力ボタンが無効になり、完了すると元に戻る", async () => {
      mockStoreState.items = [createTestItem()];
      let resolvePrepare: (data: Record<string, unknown>) => void = () => {};
      mockPreparePdfGenerationData.mockReturnValueOnce(
        new Promise<Record<string, unknown>>((resolve) => {
          resolvePrepare = resolve;
        })
      );
      const user = userEvent.setup();
      render(<EditorHeader />);

      await user.click(
        screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
      );
      await user.click(
        screen.getByRole("menuitem", { name: OUTPUT_PDF_DOWNLOAD_LABEL })
      );

      // Worker 開始前の画像準備中でもボタンが無効化され、PowerPoint との競合や二重実行を防ぐ
      const generatingButton = await screen.findByRole("button", {
        name: PDF_GENERATING_SHORT,
      });
      expect(generatingButton).toBeDisabled();

      resolvePrepare({ items: [], images: {} });

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
        ).not.toBeDisabled();
      });
      expect(mockGeneratePdf).toHaveBeenCalledTimes(1);
      expect(mockDownloadBlob).toHaveBeenCalledTimes(1);
    });
  });

  describe("画像の欠けや印刷できない文字があるままダウンロードした場合", () => {
    /** メニューからダウンロードし、終わるまで待つ */
    async function download(menuLabel: string) {
      const user = userEvent.setup();
      render(<EditorHeader />);
      await user.click(
        screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
      );
      await user.click(screen.getByRole("menuitem", { name: menuLabel }));
      await waitFor(() => {
        expect(mockDownloadBlob).toHaveBeenCalledTimes(1);
      });
    }

    const cases = [
      {
        label: OUTPUT_PDF_DOWNLOAD_LABEL,
        prepare: mockPreparePdfGenerationData,
        successMessage: PDF_DOWNLOAD_SUCCESS,
      },
      {
        label: OUTPUT_PPTX_DOWNLOAD_LABEL,
        prepare: mockPreparePptxGenerationData,
        successMessage: PPTX_DOWNLOAD_SUCCESS,
      },
    ];

    it.each(cases)(
      "$label: 画像が欠けていれば、成功の通知の代わりに閉じるまで残る警告を出す",
      async ({ label, prepare }) => {
        const items = [createTestItem({ imageSource: "img1" })];
        mockStoreState.items = items;
        prepare.mockResolvedValueOnce({ items, images: {} });

        await download(label);

        expect(mockToastWarning).toHaveBeenCalledExactlyOnceWith(
          createMissingImagesWarning(1),
          expect.objectContaining({ duration: Infinity, closeButton: true })
        );
        expect(mockToastSuccess).not.toHaveBeenCalled();
        expect(mockToastError).not.toHaveBeenCalled();
      }
    );

    it("画像の欠けと印刷できない文字が重なったら、1 件の警告にまとめて両方を知らせる", async () => {
      const items = [createTestItem({ imageSource: "img1" })];
      mockStoreState.items = items;
      mockPreparePdfGenerationData.mockResolvedValueOnce({ items, images: {} });
      mockGeneratePdf.mockResolvedValueOnce({
        blob: new Blob(["pdf"]),
        unprintableChars: ["☑"],
      });

      await download(OUTPUT_PDF_DOWNLOAD_LABEL);

      expect(mockToastWarning).toHaveBeenCalledExactlyOnceWith(
        `${createMissingImagesWarning(1)}\n${createUnprintableCharsWarning(["☑"])}`,
        expect.objectContaining({ duration: Infinity, closeButton: true })
      );
      expect(mockToastSuccess).not.toHaveBeenCalled();
    });

    it.each(cases)(
      "$label: 画像が揃っていれば、成功の通知だけを出す",
      async ({ label, prepare, successMessage }) => {
        const items = [createTestItem({ imageSource: "img1" })];
        mockStoreState.items = items;
        prepare.mockResolvedValueOnce({ items, images: { img1: "data:" } });

        await download(label);

        expect(mockToastSuccess).toHaveBeenCalledExactlyOnceWith(
          successMessage
        );
        expect(mockToastWarning).not.toHaveBeenCalled();
      }
    );
  });

  describe("PDFの準備中に画面を離れた場合", () => {
    it.each([
      { label: OUTPUT_PDF_PREVIEW_LABEL, outcome: "完了" },
      { label: OUTPUT_PDF_PREVIEW_LABEL, outcome: "失敗" },
      { label: OUTPUT_PDF_DOWNLOAD_LABEL, outcome: "完了" },
      { label: OUTPUT_PDF_DOWNLOAD_LABEL, outcome: "失敗" },
    ])(
      "$label: 離れた後に準備が $outcome しても、通知も生成もしない",
      async ({ label, outcome }) => {
        mockStoreState.items = [createTestItem()];
        let settlePreparation: () => void = () => {};
        mockPreparePdfGenerationData.mockReturnValueOnce(
          new Promise<Record<string, unknown>>((resolve, reject) => {
            settlePreparation = () => {
              if (outcome === "完了") {
                resolve({});
              } else {
                reject(new Error("画像の準備に失敗"));
              }
            };
          })
        );
        const user = userEvent.setup();
        const { unmount } = render(<EditorHeader />);

        await user.click(
          screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
        );
        await user.click(screen.getByRole("menuitem", { name: label }));
        expect(mockPreparePdfGenerationData).toHaveBeenCalledTimes(1);

        unmount();
        await act(async () => {
          settlePreparation();
          // ハンドラの後続処理（await の後）まで進める
          await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(mockToastInfo).not.toHaveBeenCalled();
        expect(mockToastError).not.toHaveBeenCalled();
        expect(mockGeneratePdf).not.toHaveBeenCalled();
      }
    );
  });

  describe("PDFプレビュー", () => {
    it("生成した PDF の Object URL でプレビューを開き、閉じると URL を解放する", async () => {
      const mockUrl = "blob:http://localhost/preview-pdf";
      const createSpy = vi
        .spyOn(URL, "createObjectURL")
        .mockReturnValue(mockUrl);
      const revokeSpy = vi
        .spyOn(URL, "revokeObjectURL")
        .mockImplementation(() => {});
      try {
        mockStoreState.items = [createTestItem()];
        const user = userEvent.setup();
        render(<EditorHeader />);

        await user.click(
          screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
        );
        await user.click(
          screen.getByRole("menuitem", { name: OUTPUT_PDF_PREVIEW_LABEL })
        );

        const modal = await screen.findByTestId("pdf-preview-modal");
        expect(modal).toHaveAttribute("data-pdf-url", mockUrl);
        expect(createSpy).toHaveBeenCalledTimes(1);
        expect(revokeSpy).not.toHaveBeenCalled();

        await user.click(
          screen.getByRole("button", { name: "プレビューを閉じる" })
        );

        expect(revokeSpy).toHaveBeenCalledWith(mockUrl);
        expect(
          screen.queryByTestId("pdf-preview-modal")
        ).not.toBeInTheDocument();
      } finally {
        createSpy.mockRestore();
        revokeSpy.mockRestore();
      }
    });

    it("画像の欠けと印刷できない文字の警告をプレビューに渡す", async () => {
      const createSpy = vi
        .spyOn(URL, "createObjectURL")
        .mockReturnValue("blob:http://localhost/preview-pdf");
      try {
        const items = [
          createTestItem({ id: "item-1", imageSource: "img-1" }),
          createTestItem({ id: "item-2", imageSource: "img-2" }),
        ];
        mockStoreState.items = items;
        mockPreparePdfGenerationData.mockResolvedValueOnce({
          items,
          images: {},
        });
        mockGeneratePdf.mockResolvedValueOnce({
          blob: new Blob(["pdf"]),
          unprintableChars: ["☑"],
        });
        const user = userEvent.setup();
        render(<EditorHeader />);

        await user.click(
          screen.getByRole("button", { name: OUTPUT_MENU_TOOLTIP })
        );
        await user.click(
          screen.getByRole("menuitem", { name: OUTPUT_PDF_PREVIEW_LABEL })
        );

        const modal = await screen.findByTestId("pdf-preview-modal");
        expect(modal).toHaveTextContent(createMissingImagesWarning(2));
        expect(modal).toHaveTextContent(createUnprintableCharsWarning(["☑"]));
        expect(mockToastWarning).not.toHaveBeenCalled();
      } finally {
        createSpy.mockRestore();
      }
    });
  });
});
