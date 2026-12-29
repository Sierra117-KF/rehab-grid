/**
 * クリップボード画像貼り付け機能 結合テスト（ブラウザモード）
 *
 * Ctrl+V（Mac: Cmd+V）での画像貼り付けによる
 * 新規カード作成フローを実ブラウザ環境で検証する
 */
import {
  BUTTON_ADD_CARD,
  CREATE_CARDS_STALE_MESSAGE,
  createCardsFromImagesMessage,
  createImagesFailedMessage,
  EMPTY_STATE_TITLE,
  MAX_ITEM_COUNT,
  UNDO_LABEL,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { Toaster } from "@rehab-grid/ui/components/wrapped/Toaster";
import { toast } from "sonner";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

import TrainingEditorPage from "@/app/(editor)/training/page";
import {
  createDataTransferItem,
  createTestImageFile,
  createTestItem,
  dispatchPasteEvent,
  getInitialEditorState,
  waitForNoStateChange,
} from "@/tests/mocks/browser-common";

// ========== モック設定 ==========

let alertSpy: MockInstance | undefined;
let confirmSpy: MockInstance | undefined;

// モック関数の定義（vi.hoisted で巻き上げ）
const { mockUseLiveQuery, mockProcessAndSaveImage } = vi.hoisted(() => ({
  mockUseLiveQuery: vi.fn(() => []),
  mockProcessAndSaveImage: vi.fn(),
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
  saveProject: vi.fn().mockResolvedValue(undefined),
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

// next/image のモック（ブラウザモード用）
// next/image は CJS のため、ファクトリーの戻り値がそのまま module.exports になり、
// default import はその全体を受け取る（Vite 8 の CJS interop）。よってコンポーネント関数を直接返す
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
    ImageLibraryPanel: ({
      onAddCard,
      canAddCard,
    }: {
      onAddCard?: () => void;
      canAddCard?: boolean;
    }) => {
      return createElement(
        "div",
        { role: "region", ["aria-label"]: "画像ライブラリ" },
        createElement(
          "button",
          {
            type: "button",
            onClick: onAddCard,
            disabled: !canAddCard,
          },
          "カードを追加"
        )
      );
    },
  };
});

/**
 * ページをレンダリング
 */
async function renderPage() {
  await render(<TrainingEditorPage />);
}

/**
 * トースト表示用の Toaster（本番はルートレイアウトに置かれる）と一緒に描画する
 */
async function renderPageWithToaster() {
  await render(
    <>
      <TrainingEditorPage />
      <Toaster />
    </>
  );
}

/**
 * カードの枚数が指定した数になるまで待つ（カードは画像の取り込みが終わってから増える）
 */
async function waitForItemCount(count: number) {
  await vi.waitFor(() => {
    expect(useEditorStore.getState().items).toHaveLength(count);
  });
}

/**
 * 画像ライブラリ内のカード追加ボタンを取得
 */
function getImageLibraryAddButton() {
  return page
    .getByRole("region", { name: "画像ライブラリ" })
    .getByRole("button", { name: BUTTON_ADD_CARD });
}

describe("クリップボード画像貼り付け", () => {
  beforeEach(() => {
    // ストアを初期状態にリセット（指導箋を切り替えるテストがあるため、projectId も戻す）
    useEditorStore.setState({
      ...getInitialEditorState(),
      projectId: "initial-project",
    });

    // useLiveQuery のモックをリセット
    mockUseLiveQuery.mockReturnValue([]);

    // processAndSaveImage のデフォルト動作: 成功
    mockProcessAndSaveImage.mockResolvedValue({
      success: true,
      imageId: "pasted-image-id",
    });

    // スレッドブロッキングダイアログのモック
    alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    alertSpy?.mockRestore();
    confirmSpy?.mockRestore();
    // トーストの履歴はモジュール全体で共有されるため、次のテストに残さない
    toast.dismiss();
    vi.clearAllMocks();
  });

  describe("基本動作", () => {
    it("画像をペーストすると新規カードが作成される", async () => {
      await renderPage();

      // 初期状態では空の状態が表示されている
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();

      // 画像をペースト
      const imageFile = createTestImageFile();
      dispatchPasteEvent([createDataTransferItem("image/png", imageFile)]);

      // 非同期処理を待機
      await vi.waitFor(() => {
        expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(1);
      });

      // 空の状態が消える
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .not.toBeInTheDocument();

      // カードが表示される（デフォルトタイトル「新しい運動」）
      await expect.element(page.getByText("新しい運動")).toBeInTheDocument();
    });

    it("ペーストされたカードに画像IDが設定される", async () => {
      const testImageId = "test-pasted-image-123";
      mockProcessAndSaveImage.mockResolvedValue({
        success: true,
        imageId: testImageId,
      });

      await renderPage();

      // 画像をペースト
      const imageFile = createTestImageFile();
      dispatchPasteEvent([createDataTransferItem("image/png", imageFile)]);

      // 非同期処理を待機
      await vi.waitFor(() => {
        expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(1);
      });

      // ストアの状態を確認（imageSource が設定されている）
      await waitForItemCount(1);
      const { items } = useEditorStore.getState();
      const createdItem = items[0];
      expect(createdItem).toBeDefined();
      expect(createdItem?.imageSource).toBe(testImageId);
    });

    it("ペースト後のカードが自動選択される", async () => {
      await renderPage();

      // 初期状態では「カードを選択」が表示
      await expect.element(page.getByText("カードを選択")).toBeInTheDocument();

      // 画像をペースト
      const imageFile = createTestImageFile();
      dispatchPasteEvent([createDataTransferItem("image/png", imageFile)]);

      // 非同期処理を待機
      await vi.waitFor(() => {
        expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(1);
      });

      // PropertyPanel に編集フォームが表示される（運動名入力欄が表示）
      await expect.element(page.getByLabelText("運動名")).toBeInTheDocument();
    });

    it("作成を知らせるトーストの「元に戻す」で、増えたカードが消える", async () => {
      await renderPageWithToaster();

      dispatchPasteEvent([
        createDataTransferItem("image/png", createTestImageFile()),
      ]);

      await expect
        .element(page.getByText(createCardsFromImagesMessage(1)))
        .toBeInTheDocument();
      expect(useEditorStore.getState().items).toHaveLength(1);

      // 画面上部にも同じ名前の「元に戻す」ボタンがあるため、トーストの中で探す
      await page
        .getByRole("listitem")
        .filter({ hasText: createCardsFromImagesMessage(1) })
        .getByRole("button", { name: UNDO_LABEL })
        .click();

      await waitForItemCount(0);
    });
  });

  describe("貼り付けた場所", () => {
    beforeEach(() => {
      useEditorStore.setState(
        getInitialEditorState({
          items: [createTestItem({ id: "existing-item" })],
          selectedItemId: "existing-item",
        })
      );
    });

    it("説明欄に文字と画像をペーストしてもカードは増えない", async () => {
      await renderPage();

      dispatchPasteEvent(
        [
          createDataTransferItem("text/plain", null),
          createDataTransferItem("image/png", createTestImageFile()),
        ],
        page.getByLabelText("説明").element()
      );
      await waitForNoStateChange();

      expect(mockProcessAndSaveImage).not.toHaveBeenCalled();
      expect(useEditorStore.getState().items).toHaveLength(1);
    });

    it("説明欄に画像だけをペーストするとカードが増える", async () => {
      await renderPage();

      dispatchPasteEvent(
        [createDataTransferItem("image/png", createTestImageFile())],
        page.getByLabelText("説明").element()
      );

      await waitForItemCount(2);
      expect(useEditorStore.getState().items[1]?.imageSource).toBe(
        "pasted-image-id"
      );
    });
  });

  describe("エラーハンドリング", () => {
    it("画像処理が失敗した場合、カードは作成されない", async () => {
      mockProcessAndSaveImage.mockResolvedValue({
        success: false,
        error: "圧縮に失敗しました",
      });

      await renderPage();

      // 初期状態では空の状態が表示されている
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();

      // 画像をペースト
      const imageFile = createTestImageFile();
      dispatchPasteEvent([createDataTransferItem("image/png", imageFile)]);

      // 非同期処理を待機
      await vi.waitFor(() => {
        expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(1);
      });

      // 状態変化がないことを確認するための待機
      await waitForNoStateChange();

      // 空の状態がまだ表示されている（カードは作成されない）
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();

      // ストアの状態を確認
      const { items } = useEditorStore.getState();
      expect(items).toHaveLength(0);
    });

    it("画像処理が失敗した場合、エラーのトーストが表示される", async () => {
      mockProcessAndSaveImage.mockResolvedValue({
        success: false,
        error: "圧縮に失敗しました",
      });

      await renderPageWithToaster();

      dispatchPasteEvent([
        createDataTransferItem("image/png", createTestImageFile()),
      ]);

      await expect
        .element(page.getByText(createImagesFailedMessage(1)))
        .toBeInTheDocument();
    });

    it("処理中に指導箋を切り替えると、切り替え先にカードは作成されない", async () => {
      let finishProcessing: (() => void) | undefined;
      mockProcessAndSaveImage.mockReturnValue(
        new Promise((resolve) => {
          finishProcessing = () => {
            resolve({ success: true, imageId: "pasted-image-id" });
          };
        })
      );

      await renderPageWithToaster();

      dispatchPasteEvent([
        createDataTransferItem("image/png", createTestImageFile()),
      ]);
      await vi.waitFor(() => {
        expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(1);
      });

      // 画像の処理が終わる前に、別の指導箋へ切り替わる
      useEditorStore.setState({ projectId: "another-project" });
      finishProcessing?.();

      await expect
        .element(page.getByText(CREATE_CARDS_STALE_MESSAGE))
        .toBeInTheDocument();
      expect(useEditorStore.getState().items).toHaveLength(0);
    });

    it("最大数到達時はカードが追加されない", async () => {
      // 最大数のアイテムを設定
      const maxItems = Array.from({ length: MAX_ITEM_COUNT }, (_, i) =>
        createTestItem({
          id: `item-${String(i)}`,
          order: i,
          title: `運動${String(i + 1)}`,
        })
      );
      useEditorStore.setState({ ...getInitialEditorState(), items: maxItems });

      await renderPage();

      // 追加ボタンが無効化されていることを確認
      const addButton = getImageLibraryAddButton();
      await expect.element(addButton).toBeDisabled();

      // 画像をペースト
      const imageFile = createTestImageFile();
      dispatchPasteEvent([createDataTransferItem("image/png", imageFile)]);

      // 非同期処理を待機
      await vi.waitFor(() => {
        expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(1);
      });

      // 状態変化がないことを確認するための待機
      await waitForNoStateChange();

      // ストアの状態を確認（アイテム数は変わらない）
      const { items } = useEditorStore.getState();
      expect(items).toHaveLength(MAX_ITEM_COUNT);
    });

    it("テキストをペーストしてもカードは作成されない", async () => {
      await renderPage();

      // 初期状態では空の状態が表示されている
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();

      // テキストをペースト
      dispatchPasteEvent([createDataTransferItem("text/plain", null)]);

      // 状態変化がないことを確認するための待機
      await waitForNoStateChange();

      // processAndSaveImage は呼ばれない
      expect(mockProcessAndSaveImage).not.toHaveBeenCalled();

      // 空の状態がまだ表示されている
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();
    });

    it("clipboardData が空の場合は何も起きない", async () => {
      await renderPage();

      // 初期状態では空の状態が表示されている
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();

      // 空の clipboardData をペースト
      dispatchPasteEvent(null);

      // 状態変化がないことを確認するための待機
      await waitForNoStateChange();

      // processAndSaveImage は呼ばれない
      expect(mockProcessAndSaveImage).not.toHaveBeenCalled();

      // 空の状態がまだ表示されている
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();
    });
  });

  describe("複数アイテムの処理", () => {
    it("複数アイテムがある場合、最初の画像のみ処理される", async () => {
      const testImageId = "first-image-id";
      mockProcessAndSaveImage.mockResolvedValue({
        success: true,
        imageId: testImageId,
      });

      await renderPage();

      // 複数のアイテムを含むペースト（テキスト + 画像2枚）
      const imageFile1 = createTestImageFile("image1.png");
      const imageFile2 = createTestImageFile("image2.png");
      dispatchPasteEvent([
        createDataTransferItem("text/plain", null),
        createDataTransferItem("image/png", imageFile1),
        createDataTransferItem("image/jpeg", imageFile2),
      ]);

      // 非同期処理を待機
      await vi.waitFor(() => {
        expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(1);
      });

      // 最初の画像のみ処理される
      expect(mockProcessAndSaveImage).toHaveBeenCalledWith(
        imageFile1,
        expect.any(Function),
        expect.any(Function)
      );

      // カードは1つだけ作成される
      await waitForItemCount(1);
      const { items } = useEditorStore.getState();
      const createdItem = items[0];
      expect(createdItem).toBeDefined();
      expect(createdItem?.imageSource).toBe(testImageId);
    });
  });

  describe("既存カードがある状態でのペースト", () => {
    it("既存カードがある状態でペーストすると追加でカードが作成される", async () => {
      // 既存のカードを設定
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "existing-item", title: "既存の運動" })],
      });

      await renderPage();

      // 既存カードが表示されている
      await expect.element(page.getByText("既存の運動")).toBeInTheDocument();

      // 画像をペースト
      const imageFile = createTestImageFile();
      dispatchPasteEvent([createDataTransferItem("image/png", imageFile)]);

      // 非同期処理を待機
      await vi.waitFor(() => {
        expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(1);
      });

      // カードが2つになる
      await waitForItemCount(2);

      // 新しいカードが表示される
      await expect.element(page.getByText("新しい運動")).toBeInTheDocument();
      // 既存のカードも残っている
      await expect.element(page.getByText("既存の運動")).toBeInTheDocument();
    });
  });
});
