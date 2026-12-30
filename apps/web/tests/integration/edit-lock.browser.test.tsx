/**
 * 複数タブの同時編集の防止 結合テスト（ブラウザモード）
 *
 * 実ブラウザの navigator.locks で、別のタブが同じ指導箋のロックを持っている状態を作り、
 * 読み取り専用のオーバーレイ表示・編集の停止・「再確認」での復帰を検証する。
 *
 * @remarks
 * ロックは同一オリジンの他のテストファイルとも共有されるため、指導箋 ID は crypto.randomUUID() で一意にする
 */
import {
  BUTTON_DELETE,
  EDIT_LOCK_HELD_ELSEWHERE_TITLE,
  EDIT_LOCK_OPEN_OTHER_LABEL,
  EDIT_LOCK_RETRY_LABEL,
  PROJECT_DELETE_LOCKED_MESSAGE,
  PROJECT_LIST_DELETE_LABEL,
  PROJECT_LIST_LABEL,
  PROJECT_LIST_NEW_LABEL,
  PROJECT_LIST_SEARCH_LABEL,
} from "@rehab-grid/core/lib/constants";
import {
  deleteProject,
  listProjects,
  loadProject,
} from "@rehab-grid/core/lib/db";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { type ProjectFile, type ProjectSummary } from "@rehab-grid/core/types";
import { Toaster } from "@rehab-grid/ui/components/wrapped/Toaster";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import TrainingEditorPage from "@/app/(editor)/training/page";
import {
  createDataTransferItem,
  createTestImageFile,
  createTestItem,
  createTestMeta,
  dispatchPasteEvent,
  getInitialEditorState,
  waitForNoStateChange,
} from "@/tests/mocks/browser-common";

// ========== モック設定 ==========

const { mockUseLiveQuery, mockProcessAndSaveImage, mockSaveProject } =
  vi.hoisted(() => ({
    mockUseLiveQuery: vi.fn(
      (_querier?: unknown): ProjectSummary[] => []
    ),
    mockProcessAndSaveImage: vi.fn(),
    mockSaveProject: vi.fn(),
  }));

// Dexie のモック
vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: mockUseLiveQuery,
}));

// IndexedDB (Dexie) のモック
vi.mock("@rehab-grid/core/lib/db", () => ({
  db: {
    images: {
      orderBy: vi.fn(() => ({
        reverse: vi.fn(() => ({
          toArray: vi.fn(async () => Promise.resolve([])),
        })),
      })),
      put: vi.fn().mockResolvedValue(undefined),
      get: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      bulkGet: vi.fn().mockResolvedValue([]),
    },
    projects: {
      put: vi.fn().mockResolvedValue(undefined),
      get: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    },
  },
  loadProject: vi.fn().mockResolvedValue(undefined),
  saveProject: mockSaveProject,
  createNewProject: () => ({
    meta: {
      version: "1.0.0",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-01-01T00:00:00.000Z",
      title: "無題の指導箋",
      projectType: "training",
    },
    settings: {
      layoutType: "grid2",
      themeColor: "#3b82f6",
      textScale: "large",
    },
    items: [],
  }),
  deleteProject: vi.fn().mockResolvedValue(undefined),
  deleteImage: vi.fn().mockResolvedValue(undefined),
  saveImage: vi.fn().mockResolvedValue(undefined),
  getImage: vi.fn().mockResolvedValue(undefined),
  getImages: vi.fn().mockResolvedValue(new Map()),
  getImageRecord: vi.fn().mockResolvedValue(undefined),
  listProjects: vi.fn().mockResolvedValue([]),
  duplicateProject: vi.fn().mockResolvedValue(undefined),
  collectReferencedImageIds: vi.fn().mockResolvedValue(new Set()),
  saveUserTemplate: vi.fn().mockResolvedValue("user-template-id"),
  listUserTemplates: vi.fn().mockResolvedValue([]),
  getUserTemplate: vi.fn().mockResolvedValue(undefined),
  deleteUserTemplate: vi.fn().mockResolvedValue(undefined),
  saveExerciseCard: vi.fn().mockResolvedValue("exercise-card-id"),
  listExerciseCards: vi.fn().mockResolvedValue([]),
  deleteExerciseCard: vi.fn().mockResolvedValue(undefined),
  addCustomSnippet: vi.fn().mockResolvedValue(undefined),
  listCustomSnippets: vi.fn().mockResolvedValue([]),
  deleteCustomSnippet: vi.fn().mockResolvedValue(undefined),
  createProjectRecord: vi.fn((id: string, data: unknown) => ({ id, data })),
}));

// 画像処理関数のモック
vi.mock("@rehab-grid/core/utils/image", () => ({
  processAndSaveImage: mockProcessAndSaveImage,
  validateImageFile: vi.fn(() => ({ valid: true })),
  compressImage: vi.fn(async (file: File) => Promise.resolve(file)),
  filterImageFiles: vi.fn((files: File[]) => files),
  getFileNameWithoutExtension: vi.fn((name: string) => name.replace(/\.[^.]+$/, "")),
  getDisplayFileName: vi.fn((name: string) => name),
  convertBlobToPdfSupportedDataUrl: vi.fn(async () => Promise.resolve("")),
  convertBlobToImageAsset: vi.fn(async () => Promise.resolve(null)),
  partitionImageIds: vi.fn(() => ({ userImageIds: [], sampleImageIds: [] })),
  fetchSampleImageBlobs: vi.fn(async () => Promise.resolve(new Map())),
  detectImageMimeType: vi.fn(async () => Promise.resolve("image/png")),
  isValidImageBlob: vi.fn(async () => Promise.resolve(true)),
  MAX_WIDTH_OR_HEIGHT: 1200,
  supportsWebP: vi.fn(() => true),
}));

// next/image のモック（ブラウザモード用。Vite 8 の CJS interop でコンポーネント関数を直接返す）
vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return (props: Record<string, unknown>) => {
    const { src, alt, className, draggable } = props;
    return createElement("img", { src, alt, className, draggable });
  };
});

// ImageLibraryPanel をモックして next/image の依存関係を回避
vi.mock("@/components/editor/ImageLibraryPanel", async () => {
  const { createElement } = await import("react");
  return {
    ImageLibraryPanel: () =>
      createElement("div", { role: "region", ["aria-label"]: "画像ライブラリ" }),
  };
});

// ========== ヘルパー ==========

/** 指導箋 ID からロック名を作る（projectEditLock.ts と同じ形式） */
const lockName = (projectId: string) => `rehab-grid:project:${projectId}`;

/**
 * 別のタブが指導箋のロックを持っている状態を作る
 *
 * @returns ロックを手放す関数（タブを閉じた・別の指導箋へ移ったことに相当）
 */
async function holdLockInOtherTab(projectId: string): Promise<() => void> {
  let release: () => void = () => {};
  await new Promise<void>((acquired) => {
    void navigator.locks.request(lockName(projectId), async () => {
      acquired();
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    });
  });
  return release;
}

/** テスト用の指導箋データ */
function createProjectFile(title: string): ProjectFile {
  return {
    meta: createTestMeta({ title }),
    settings: { layoutType: "grid2", themeColor: "#3b82f6" },
    items: [createTestItem({ id: "item-1", title: "スクワット" })],
  };
}

/** オーバーレイ（読み取り専用のダイアログ） */
function getOverlay() {
  return page.getByRole("dialog", { name: EDIT_LOCK_HELD_ELSEWHERE_TITLE });
}

// ========== テストケース ==========

describe("複数タブの同時編集の防止", () => {
  /** 別のタブが持っているロックを手放す関数 */
  let releaseOtherTab: (() => void) | undefined;

  beforeEach(() => {
    useEditorStore.setState(getInitialEditorState());
    mockUseLiveQuery.mockReturnValue([]);
    mockSaveProject.mockResolvedValue(undefined);
    mockProcessAndSaveImage.mockResolvedValue({
      success: true,
      imageId: "pasted-image-id",
    });
  });

  afterEach(() => {
    releaseOtherTab?.();
    releaseOtherTab = undefined;
    vi.clearAllMocks();
  });

  it("別のタブが編集中の指導箋を開くと、全画面のオーバーレイで編集を止め、オートセーブもしない", async () => {
    const projectId = crypto.randomUUID();
    releaseOtherTab = await holdLockInOtherTab(projectId);

    useEditorStore
      .getState()
      .openProject(projectId, createProjectFile("腰痛体操"));
    await render(<TrainingEditorPage />);

    await expect.element(getOverlay()).toBeInTheDocument();
    expect(useEditorStore.getState().editLock).toBe("held-elsewhere");

    // キーボードショートカット・ストアの操作のどちらからも変わらない
    useEditorStore.getState().addNewItem({ title: "追加" });
    await userEvent.keyboard("{Control>}z{/Control}");
    expect(useEditorStore.getState().items).toHaveLength(1);

    await useEditorStore.getState().flushAutosave();
    expect(mockSaveProject).not.toHaveBeenCalled();
  });

  it("別のタブが編集中なら、画像を貼り付けても画像の保存もカードの追加も起きない", async () => {
    const projectId = crypto.randomUUID();
    releaseOtherTab = await holdLockInOtherTab(projectId);
    useEditorStore
      .getState()
      .openProject(projectId, createProjectFile("腰痛体操"));
    await render(<TrainingEditorPage />);
    await expect.element(getOverlay()).toBeInTheDocument();

    dispatchPasteEvent([
      createDataTransferItem("image/png", createTestImageFile()),
    ]);
    await waitForNoStateChange();

    expect(mockProcessAndSaveImage).not.toHaveBeenCalled();
    expect(useEditorStore.getState().items).toHaveLength(1);
  });

  it("相手がロックを手放したあと「再確認」すると、DB の最新内容を読み直して編集できる", async () => {
    const projectId = crypto.randomUUID();
    releaseOtherTab = await holdLockInOtherTab(projectId);
    useEditorStore
      .getState()
      .openProject(projectId, createProjectFile("古い内容"));
    await render(<TrainingEditorPage />);
    await expect.element(getOverlay()).toBeInTheDocument();

    // まだ相手が持っている間は、再確認しても止まったまま
    await userEvent.click(
      page.getByRole("button", { name: EDIT_LOCK_RETRY_LABEL })
    );
    await expect.element(getOverlay()).toBeInTheDocument();
    expect(loadProject).not.toHaveBeenCalled();

    // 相手のタブが保存してから閉じた
    vi.mocked(loadProject).mockResolvedValueOnce(
      createProjectFile("相手が保存した内容")
    );
    releaseOtherTab();
    releaseOtherTab = undefined;

    await userEvent.click(
      page.getByRole("button", { name: EDIT_LOCK_RETRY_LABEL })
    );

    await expect.element(getOverlay()).not.toBeInTheDocument();
    expect(loadProject).toHaveBeenCalledWith(projectId);
    const state = useEditorStore.getState();
    expect(state.editLock).toBe("acquired");
    expect(state.meta.title).toBe("相手が保存した内容");

    // 編集できる
    state.setProjectTitle("このタブで編集");
    await useEditorStore.getState().flushAutosave();
    expect(mockSaveProject).toHaveBeenCalledWith(
      projectId,
      expect.objectContaining({
        meta: expect.objectContaining({ title: "このタブで編集" }),
      })
    );
  });

  it("オーバーレイから「別の指導箋を開く」で一覧を操作し、別の指導箋へ移って編集できる", async () => {
    const lockedId = crypto.randomUUID();
    const otherId = crypto.randomUUID();
    releaseOtherTab = await holdLockInOtherTab(lockedId);

    mockUseLiveQuery.mockImplementation((querier) =>
      querier === listProjects
        ? [
            {
              id: lockedId,
              title: "腰痛体操",
              updatedAt: new Date(2026, 11, 17, 9, 0),
              cardCount: 1,
              layoutType: "grid2",
            },
            {
              id: otherId,
              title: "膝の自主トレ",
              updatedAt: new Date(2026, 11, 16, 9, 0),
              cardCount: 2,
              layoutType: "grid2",
            },
          ]
        : []
    );
    vi.mocked(loadProject).mockResolvedValueOnce(
      createProjectFile("膝の自主トレ")
    );

    useEditorStore
      .getState()
      .openProject(lockedId, createProjectFile("腰痛体操"));
    await render(<TrainingEditorPage />);
    await expect.element(getOverlay()).toBeInTheDocument();

    // 一覧モーダルを開いて検索入力できる（オーバーレイのダイアログに阻害されない）
    await userEvent.click(
      page.getByRole("button", { name: EDIT_LOCK_OPEN_OTHER_LABEL })
    );
    const listDialog = page.getByRole("dialog", { name: PROJECT_LIST_LABEL });
    await expect.element(listDialog).toBeInTheDocument();

    const searchInput = page.getByRole("textbox", {
      name: PROJECT_LIST_SEARCH_LABEL,
    });
    await userEvent.type(searchInput, "膝");
    await expect.element(searchInput).toHaveValue("膝");

    // Escape で一覧だけ閉じ、オーバーレイは残る
    await userEvent.keyboard("{Escape}");
    await expect.element(listDialog).not.toBeInTheDocument();
    await expect.element(getOverlay()).toBeInTheDocument();

    // 再度一覧を開いて別の指導箋へ切り替えると、オーバーレイが消えて編集できる
    await userEvent.click(
      page.getByRole("button", { name: EDIT_LOCK_OPEN_OTHER_LABEL })
    );
    await expect.element(listDialog).toBeInTheDocument();
    await userEvent.click(
      page.getByRole("button", { name: /膝の自主トレ.*カード/ })
    );

    await expect.element(getOverlay()).not.toBeInTheDocument();
    expect(useEditorStore.getState().projectId).toBe(otherId);
    expect(useEditorStore.getState().editLock).toBe("acquired");
  });

  it("オーバーレイの一覧から、別のタブが編集中の指導箋を削除しようとすると断る", async () => {
    const lockedId = crypto.randomUUID();
    releaseOtherTab = await holdLockInOtherTab(lockedId);
    mockUseLiveQuery.mockImplementation((querier) =>
      querier === listProjects
        ? [
            {
              id: lockedId,
              title: "腰痛体操",
              updatedAt: new Date(2026, 11, 17, 9, 0),
              cardCount: 1,
              layoutType: "grid2",
            },
          ]
        : []
    );
    useEditorStore
      .getState()
      .openProject(lockedId, createProjectFile("腰痛体操"));
    // Toaster は本番ではルートレイアウトに置かれる
    await render(
      <>
        <TrainingEditorPage />
        <Toaster />
      </>
    );
    await expect.element(getOverlay()).toBeInTheDocument();

    await userEvent.click(
      page.getByRole("button", { name: EDIT_LOCK_OPEN_OTHER_LABEL })
    );
    await userEvent.click(
      page.getByRole("button", {
        name: `腰痛体操を${PROJECT_LIST_DELETE_LABEL}`,
      })
    );
    await userEvent.click(
      page
        .getByRole("alertdialog")
        .getByRole("button", { name: BUTTON_DELETE })
    );

    await expect
      .element(page.getByText(PROJECT_DELETE_LOCKED_MESSAGE))
      .toBeInTheDocument();
    expect(deleteProject).not.toHaveBeenCalled();
    expect(useEditorStore.getState().projectId).toBe(lockedId);
  });

  it("オーバーレイから「新しい指導箋」で別の指導箋を作って編集できる", async () => {
    const lockedId = crypto.randomUUID();
    releaseOtherTab = await holdLockInOtherTab(lockedId);

    useEditorStore
      .getState()
      .openProject(lockedId, createProjectFile("腰痛体操"));
    await render(<TrainingEditorPage />);
    await expect.element(getOverlay()).toBeInTheDocument();

    await userEvent.click(
      page.getByRole("button", { name: PROJECT_LIST_NEW_LABEL })
    );

    await expect.element(getOverlay()).not.toBeInTheDocument();
    expect(useEditorStore.getState().projectId).not.toBe(lockedId);
    expect(useEditorStore.getState().editLock).toBe("acquired");
  });
});
