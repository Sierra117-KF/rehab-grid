/**
 * D&D機能 結合テスト（ブラウザモード）
 *
 * エディタページにおけるドラッグ＆ドロップ機能を
 * 実ブラウザ環境で検証する結合テスト
 *
 * @remarks
 * 対象:
 * - ImageLibraryからCanvasへの画像ドロップ（HTML5 D&D API）
 * - Canvas内のカード表示確認
 *
 * Canvas内のカード並び替え（dnd-kit）について:
 * dnd-kit は PointerEvents を使用しており、HTML5 D&D API（userEvent.dragAndDrop）
 * では動作しません。並び替えロジック自体は単体テスト（reorderEditorItems）で検証しています。
 *
 * @see tests/unit/utils/editor.test.ts - 並び替えロジックの単体テスト
 */
import {
  CANVAS_DROP_FILES_TO_ADD_CARDS,
  CANVAS_DROP_FILES_TO_LIBRARY,
  createCardsFromImagesMessage,
  createCardsSkippedAtLimitMessage,
  DUPLICATE_TOOLTIP,
  IMAGE_DRAG_TYPE,
  INLINE_EDIT_TITLE_LABEL,
  MAX_ITEM_COUNT,
  SAMPLE_IMAGES,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { Toaster } from "@rehab-grid/ui/components/wrapped/Toaster";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import TrainingEditorPage from "@/app/(editor)/training/page";
import {
  createTestItem,
  getInitialEditorState,
  simulateDragAndDrop,
} from "@/tests/mocks/browser-common";

// ========== モック設定 ==========

let alertSpy: MockInstance | undefined;
let confirmSpy: MockInstance | undefined;

// モック関数の定義（vi.hoisted で巻き上げ）
// 注意: vi.hoisted 内では外部モジュールからインポートした関数を使用できない
const { mockUseLiveQuery, mockProcessAndSaveImage } = vi.hoisted(() => ({
  mockUseLiveQuery: vi.fn(() => []),
  mockProcessAndSaveImage: vi.fn(),
}));

// Dexie のモック
vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: mockUseLiveQuery,
}));

// 画像圧縮だけモック（Web Worker の圧縮に依存しないため。filterImageFiles などは本物のまま）
vi.mock("@rehab-grid/core/utils/image", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  processAndSaveImage: mockProcessAndSaveImage,
}));

// IndexedDB (Dexie) のモック
// 注意: vi.mock ファクトリは巻き上げられるため、外部関数を呼び出せない
vi.mock("@/lib/db", () => ({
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
      title: "無題のプロジェクト",
      projectType: "training",
    },
    settings: {
      layoutType: "grid2",
      themeColor: "#3b82f6",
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

// デスクトップUIに固定（カード上の複製ボタンはデスクトップのみ表示）
vi.mock("@/hooks/useMediaQuery", () => ({
  useMediaQuery: () => false,
  useIsMobile: () => false,
}));

// next/image のモック（ブラウザモード用）
// next/image は CJS のため、ファクトリーの戻り値がそのまま module.exports になり、
// default import はその全体を受け取る（Vite 8 の CJS interop）。よってコンポーネント関数を直接返す
vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return (props: Record<string, unknown>) => {
    const { src, alt, className, draggable } = props;
    return createElement("img", {
      src: src as string,
      alt: alt as string,
      className: className as string,
      draggable: draggable as boolean,
    });
  };
});

// ImageLibraryPanel をモック（D&Dテストではイベントをプログラム的にシミュレート）
vi.mock("@/components/editor/ImageLibraryPanel", async () => {
  const React = await import("react");
  const constants = await import("@/lib/constants");
  const imageDragType = constants.IMAGE_DRAG_TYPE;
  const sampleImages = constants.SAMPLE_IMAGES;

  // 最初のサンプル画像を取得（型安全のため）
  const firstImage = sampleImages[0];
  if (!firstImage) {
    throw new Error("SAMPLE_IMAGES is empty");
  }
  const sampleImageId = firstImage.id;

  return {
    ImageLibraryPanel: ({
      onAddCard,
      canAddCard,
    }: {
      onAddCard?: () => void;
      canAddCard?: boolean;
    }) => {
      // サンプル画像のドラッグをシミュレートするボタンを提供
      const handleDragStart = (
        e: React.DragEvent<HTMLButtonElement>,
        imageId: string
      ) => {
        e.dataTransfer.setData(imageDragType, imageId);
        e.dataTransfer.effectAllowed = "copy";
      };

      return React.createElement(
        "div",
        {
          role: "region",
          ["aria-label"]: "画像ライブラリ",
          ["data-testid"]: "image-library-panel",
        },
        // カード追加ボタン
        React.createElement(
          "button",
          {
            type: "button",
            onClick: onAddCard,
            disabled: !canAddCard,
          },
          "カードを追加"
        ),
        // ドラッグ可能なサムネイルボタン（最初のサンプル画像のみ）
        React.createElement(
          "button",
          {
            type: "button",
            draggable: true,
            onDragStart: (e: React.DragEvent<HTMLButtonElement>) =>
              handleDragStart(e, sampleImageId),
            ["data-testid"]: "draggable-thumbnail",
            ["data-image-id"]: sampleImageId,
          },
          "サンプル画像"
        )
      );
    },
  };
});

// ========== ヘルパー関数 ==========

/**
 * ページをレンダリング
 */
async function renderPage() {
  await render(<TrainingEditorPage />);
}

/**
 * ドラッグ可能なサムネイルを取得
 */
function getDraggableThumbnail() {
  return page.getByTestId("draggable-thumbnail");
}

/**
 * キャンバス領域を取得
 */
function getCanvas() {
  return page.getByRole("region", { name: "キャンバス" });
}

/**
 * テスト用の写真ファイルを作る
 *
 * @param count - 枚数
 */
function createPhotoFiles(count: number) {
  return Array.from(
    { length: count },
    (_, i) => new File(["x"], `photo${String(i)}.png`, { type: "image/png" })
  );
}

/**
 * OS（エクスプローラーなど）からファイルを落とす操作を再現する
 *
 * @remarks
 * スクリプトで作った DataTransfer は実際のドラッグ中ではないため、Chromium は dropEffect の
 * 代入を無視する（常に "none"）。dropEffect の検証は jsdom の単体テストで行い、ここでは見ない
 *
 * @param target - 落とす先の要素
 * @param files - 落とすファイル
 * @returns dispatch した dragover / drop イベント
 */
function dropFiles(target: Element, files: File[]) {
  const dataTransfer = new DataTransfer();
  for (const file of files) dataTransfer.items.add(file);

  const dragOver = new DragEvent("dragover", {
    bubbles: true,
    cancelable: true,
    dataTransfer,
  });
  const drop = new DragEvent("drop", {
    bubbles: true,
    cancelable: true,
    dataTransfer,
  });
  target.dispatchEvent(dragOver);
  target.dispatchEvent(drop);
  return { dragOver, drop };
}

// ========== テストスイート ==========

describe("D&D機能", () => {
  beforeEach(() => {
    // ストアを初期状態にリセット
    useEditorStore.setState(getInitialEditorState());

    // useLiveQuery のモックをリセット
    mockUseLiveQuery.mockReturnValue([]);

    // 写真の取り込みは 1 枚ごとに別の画像 ID で成功させる
    let uploadCount = 0;
    mockProcessAndSaveImage.mockImplementation(async () => {
      uploadCount += 1;
      return Promise.resolve({
        success: true,
        imageId: `dropped-img-${String(uploadCount)}`,
      });
    });

    // スレッドブロッキングダイアログのモック
    alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    // ストアをリセット
    useEditorStore.setState(getInitialEditorState());

    alertSpy?.mockRestore();
    confirmSpy?.mockRestore();
    vi.clearAllMocks();
  });

  describe("ImageLibraryからCanvasへの画像ドロップ", () => {
    // テストで使用するサンプル画像ID
    const sampleImageId = SAMPLE_IMAGES[0]?.id ?? "";

    it("サムネイル画像を既存カードにドロップすると画像が設定される", async () => {
      // カードを1つ持つ状態で開始
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
      });

      await renderPage();

      // カードが画像なしで表示されていることを確認
      // 注意: SortableCard のドロップハンドラーは data-testid 要素に設定されている
      // role="listitem" は外側のラッパーであり、ドロップハンドラーを持たない
      const card = page.getByTestId("card-item-1");
      await expect.element(card).toBeInTheDocument();

      // ドラッグ可能なサムネイルとカード要素を取得
      const thumbnail = getDraggableThumbnail();
      const thumbnailElement = thumbnail.element();
      const cardElement = card.element();

      // HTML5 D&D イベントを手動でディスパッチ
      // userEvent.dragAndDrop では dataTransfer が正しく伝播しない場合があるため
      simulateDragAndDrop(
        thumbnailElement,
        cardElement,
        IMAGE_DRAG_TYPE,
        sampleImageId
      );

      // ストアの状態が更新されたことを確認（非同期ストア更新の待機）
      // ドロップ後にupdateItemが呼ばれ、imageSourceが設定されるのを待つ
      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource, {
          timeout: 5000,
        })
        .toBeTruthy();

      // カードに画像が表示されることを確認
      const cardImage = card.getByRole("img");
      await expect.element(cardImage).toBeVisible();
    });

    it("サムネイル画像をキャンバス空きエリアにドロップすると新規カードが作成される", async () => {
      // 空の状態で開始
      useEditorStore.setState(getInitialEditorState());

      await renderPage();

      // キャンバスを取得
      const canvas = getCanvas();

      // 初期状態でカードがないことを確認
      expect(useEditorStore.getState().items).toHaveLength(0);

      // ドラッグ可能なサムネイルとキャンバス要素を取得
      const thumbnail = getDraggableThumbnail();
      const thumbnailElement = thumbnail.element();
      const canvasElement = canvas.element();

      // HTML5 D&D イベントを手動でディスパッチ
      // userEvent.dragAndDrop では dataTransfer が正しく伝播しない場合があるため
      simulateDragAndDrop(
        thumbnailElement,
        canvasElement,
        IMAGE_DRAG_TYPE,
        sampleImageId
      );

      // ストアに新規カードが追加されたことを確認（非同期ストア更新の待機）
      // ドロップ後にtryAddCardが呼ばれ、アイテムが追加されるのを待つ
      await expect
        .poll(() => useEditorStore.getState().items.length, { timeout: 5000 })
        .toBeGreaterThan(0);

      // 作成されたカードにimageSourceが設定されていることを確認
      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource, {
          timeout: 5000,
        })
        .toBeTruthy();

      // 新規カードがDOMに表示されることを確認（リストアイテムが存在）
      await expect.element(page.getByRole("listitem")).toBeInTheDocument();

      // 作成されたカードに画像が設定されていることを確認
      // 注意: ネストされたロケーターの代わりにページレベルから直接検索
      const cardImage = page.getByRole("listitem").getByRole("img");
      await expect.element(cardImage).toBeVisible();
    });

    it("最大数到達時は空きエリアへのドロップで新規カードが作成されない", async () => {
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

      // キャンバスを取得
      const canvas = getCanvas();

      // 初期状態で最大数のカードがあることを確認
      await expect
        .element(page.getByRole("listitem"))
        .toHaveLength(MAX_ITEM_COUNT);

      // ドラッグ可能なサムネイルとキャンバス要素を取得
      const thumbnail = getDraggableThumbnail();
      const thumbnailElement = thumbnail.element();
      const canvasElement = canvas.element();

      // HTML5 D&D イベントを手動でディスパッチ
      simulateDragAndDrop(
        thumbnailElement,
        canvasElement,
        IMAGE_DRAG_TYPE,
        sampleImageId
      );

      // カード数が変わっていないことを確認
      await expect
        .element(page.getByRole("listitem"))
        .toHaveLength(MAX_ITEM_COUNT);
    });
  });

  describe("OS からキャンバスへの写真のドロップ", () => {
    /** トースト表示用の Toaster（本番はルートレイアウトに置かれる）と一緒に描画する */
    async function renderPageWithToaster() {
      await render(
        <>
          <TrainingEditorPage />
          <Toaster />
        </>
      );
    }

    it("空のキャンバスに写真を落とすと 1 枚につき 1 枚のカードができる", async () => {
      await renderPageWithToaster();

      dropFiles(getCanvas().element(), createPhotoFiles(3));

      await expect
        .poll(() => useEditorStore.getState().items.map((i) => i.imageSource))
        .toEqual(["dropped-img-1", "dropped-img-2", "dropped-img-3"]);
      await expect
        .element(page.getByText(createCardsFromImagesMessage(3)))
        .toBeInTheDocument();
    });

    it("カードの上に落としてもカードの画像は差し替えず、末尾にカードが並ぶ", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", imageSource: "original-img" })],
      });
      await renderPageWithToaster();

      dropFiles(page.getByTestId("card-item-1").element(), createPhotoFiles(1));

      await expect
        .poll(() => useEditorStore.getState().items.map((i) => i.imageSource))
        .toEqual(["original-img", "dropped-img-1"]);
    });

    it("上限のときはライブラリ追加の案内を出し、カードを作らず画像ライブラリにだけ追加する", async () => {
      const maxItems = Array.from({ length: MAX_ITEM_COUNT }, (_, i) =>
        createTestItem({ id: `item-${String(i)}`, order: i })
      );
      useEditorStore.setState({ ...getInitialEditorState(), items: maxItems });
      await renderPageWithToaster();

      const dragOverTransfer = new DataTransfer();
      for (const file of createPhotoFiles(2)) dragOverTransfer.items.add(file);
      getCanvas()
        .element()
        .dispatchEvent(
          new DragEvent("dragover", {
            bubbles: true,
            cancelable: true,
            dataTransfer: dragOverTransfer,
          })
        );
      await expect
        .element(page.getByText(CANVAS_DROP_FILES_TO_LIBRARY))
        .toBeInTheDocument();

      dropFiles(getCanvas().element(), createPhotoFiles(2));

      await expect
        .element(page.getByText(createCardsSkippedAtLimitMessage(2)))
        .toBeInTheDocument();
      // 画像ライブラリへの取り込みは行う
      expect(mockProcessAndSaveImage).toHaveBeenCalledTimes(2);
      expect(useEditorStore.getState().items).toHaveLength(MAX_ITEM_COUNT);
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("ドラッグ中は「ドロップしてカードを追加」を重ねて表示する", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1" })],
      });
      await renderPageWithToaster();

      const dataTransfer = new DataTransfer();
      for (const file of createPhotoFiles(1)) dataTransfer.items.add(file);
      getCanvas()
        .element()
        .dispatchEvent(
          new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer })
        );

      await expect
        .element(page.getByText(CANVAS_DROP_FILES_TO_ADD_CARDS))
        .toBeInTheDocument();
    });

    it("キャンバスの外に落としたファイルは、ブラウザーが開かないよう既定の動作を止める", async () => {
      await renderPageWithToaster();

      const { dragOver, drop } = dropFiles(
        page.getByRole("region", { name: "画像ライブラリ" }).element(),
        createPhotoFiles(1)
      );

      expect(dragOver.defaultPrevented).toBeTruthy();
      expect(drop.defaultPrevented).toBeTruthy();
      expect(mockProcessAndSaveImage).not.toHaveBeenCalled();
      expect(useEditorStore.getState().items).toHaveLength(0);
    });
    it("インライン編集の入力欄へのテキストドロップは既定の動作を止めない", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "運動A" })],
        selectedItemId: "item-1",
      });
      await renderPageWithToaster();

      const card = page.getByTestId("card-item-1");
      await userEvent.dblClick(card.getByText("運動A"));
      const input = page.getByLabelText(INLINE_EDIT_TITLE_LABEL);
      await expect.element(input).toBeVisible();

      const dataTransfer = new DataTransfer();
      dataTransfer.setData("text/plain", "スクワット");
      const drop = new DragEvent("drop", {
        bubbles: true,
        cancelable: true,
        dataTransfer,
      });
      input.element().dispatchEvent(drop);

      expect(drop.defaultPrevented).toBeFalsy();
    });
  });

  describe("Canvas内のカード表示確認", () => {
    /**
     * このセクションではカードの表示とアクセシビリティ属性を確認します。
     *
     * @remarks
     * 並び替え機能のテストについて:
     * dnd-kit は PointerEvents（pointerdown/pointermove/pointerup）を使用しており、
     * HTML5 D&D API（userEvent.dragAndDrop）では動作しません。
     * 並び替えロジック（reorderEditorItems）は単体テストで検証しています。
     *
     * @see tests/unit/utils/editor.test.ts
     */
    it("複数カードがグリッドに正しく表示され、必要な属性を持つ", async () => {
      // カードを3つ持つ状態で開始
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", order: 0, title: "運動A" }),
          createTestItem({ id: "item-2", order: 1, title: "運動B" }),
          createTestItem({ id: "item-3", order: 2, title: "運動C" }),
        ],
      });

      await renderPage();

      // 全カードが表示されていることを確認
      await expect.element(page.getByText("運動A")).toBeInTheDocument();
      await expect.element(page.getByText("運動B")).toBeInTheDocument();
      await expect.element(page.getByText("運動C")).toBeInTheDocument();

      // 各カードがdata-testid属性を持っていることを確認
      const card1 = page.getByTestId("card-item-1");
      const card2 = page.getByTestId("card-item-2");
      const card3 = page.getByTestId("card-item-3");

      await expect.element(card1).toBeInTheDocument();
      await expect.element(card2).toBeInTheDocument();
      await expect.element(card3).toBeInTheDocument();

      // 選択状態のdata属性を確認（初期状態では未選択）
      await expect.element(card1).toHaveAttribute("data-selected", "false");
      await expect.element(card2).toHaveAttribute("data-selected", "false");
      await expect.element(card3).toHaveAttribute("data-selected", "false");
    });
  });

  describe("カード上の複製ボタン", () => {
    it("押すとドラッグも元カードの選択も起きず、直後に複製が入って選択される", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", order: 0, title: "運動A" }),
          createTestItem({ id: "item-2", order: 1, title: "運動B" }),
        ],
      });

      await renderPage();

      const card = page.getByTestId("card-item-1");
      await card.hover();
      // 実ブラウザの pointerdown → click が dnd-kit の PointerSensor・カードの onClick に届かないことを確認する
      await card.getByRole("button", { name: DUPLICATE_TOOLTIP }).click();

      // 並び替えが起きていれば順序が崩れる
      await expect
        .poll(() => useEditorStore.getState().items.map((item) => item.title))
        .toEqual(["運動A", "運動A", "運動B"]);

      const { items, selectedItemId } = useEditorStore.getState();
      expect(items.map((item) => item.order)).toEqual([0, 1, 2]);
      expect(selectedItemId).toBe(items[1]?.id);
      await expect.element(card).toHaveAttribute("data-selected", "false");
      // 記録された操作は複製の 1 件だけ（並び替えは記録されていない）
      expect(useEditorStore.getState().past).toHaveLength(1);
    });
  });

  describe("カード上のインライン編集", () => {
    it("入力中の Space・Enter でドラッグが始まらず、確定は 1 件の履歴になり Ctrl+Z で元に戻る", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", order: 0, title: "運動A" }),
          createTestItem({ id: "item-2", order: 1, title: "運動B" }),
        ],
        selectedItemId: "item-1",
      });

      await renderPage();

      const card = page.getByTestId("card-item-1");
      await userEvent.dblClick(card.getByText("運動A"));
      const input = page.getByLabelText(INLINE_EDIT_TITLE_LABEL);
      await expect.element(input).toHaveFocus();

      // KeyboardSensor は Space / Enter でドラッグを始めて preventDefault するため、
      // カードまで伝わると空白が入力できず、Enter でも確定しない
      await userEvent.keyboard("{Control>}a{/Control}右 ひざ{Enter}");

      await expect
        .poll(() => useEditorStore.getState().items.map((item) => item.title))
        .toEqual(["右 ひざ", "運動B"]);
      await expect.element(input).not.toBeInTheDocument();
      expect(useEditorStore.getState().past).toHaveLength(1);

      await userEvent.keyboard("{Control>}z{/Control}");
      await expect
        .poll(() => useEditorStore.getState().items[0]?.title)
        .toBe("運動A");
    });
  });
});
