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
 * キーボードでの並び替え（KeyboardSensor）は「カードのキーボード操作」で検証しています。
 *
 * @see tests/unit/utils/editor.test.ts - 並び替えロジックの単体テスト
 */
import {
  CANVAS_DROP_FILES_TO_ADD_CARDS,
  CANVAS_DROP_FILES_TO_LIBRARY,
  createCardsFromImagesMessage,
  createCardsSkippedAtLimitMessage,
  DEFAULT_ITEM_TITLE,
  DUPLICATE_TOOLTIP,
  getSampleExercisePreset,
  IMAGE_DRAG_TYPE,
  INLINE_EDIT_TITLE_LABEL,
  MAX_ITEM_COUNT,
  PAST_TEMPLATE_EXERCISE_VARIANTS,
  SAMPLE_IMAGES,
  SAMPLE_PRESET_ALREADY_APPLIED_MESSAGE,
  SAMPLE_PRESET_APPLIED_MESSAGE,
  SAMPLE_PRESET_APPLY_ACTION_LABEL,
  SAMPLE_PRESET_APPLY_BUTTON_LABEL,
  SAMPLE_PRESET_APPLY_STALE_MESSAGE,
  SAMPLE_PRESET_IMAGE_REPLACED_MESSAGE,
  UNDO_LABEL,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import { parseBoldMarkup } from "@rehab-grid/core/utils/boldMarkup";
import { buildItemUpdatesFromPreset } from "@rehab-grid/core/utils/samplePreset";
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
        // ドラッグ可能なサムネイルボタン（最初のサンプル画像）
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
        ),
        // ドラッグ可能なサムネイルボタン（取り込み画像：プリセットなし）
        React.createElement(
          "button",
          {
            type: "button",
            draggable: true,
            onDragStart: (e: React.DragEvent<HTMLButtonElement>) =>
              handleDragStart(e, "imported-img-1"),
            ["data-testid"]: "draggable-imported-thumbnail",
            ["data-image-id"]: "imported-img-1",
          },
          "取り込み画像"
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
    // テスト間でトーストが残らないようにクリア
    toast.dismiss();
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

  describe("サンプル画像の標準テキスト自動入力", () => {
    const sampleImageId = SAMPLE_IMAGES[0]?.id ?? "";

    function getRequiredPreset() {
      const preset = getSampleExercisePreset(sampleImageId);
      if (preset === undefined) {
        throw new Error(`プリセットが見つかりません: ${sampleImageId}`);
      }
      return preset;
    }

    it("空きキャンバスへサンプル画像をドロップすると標準テキスト・用量・注意点が自動入力され Ctrl+Z 1回で取り消せる", async () => {
      const preset = getRequiredPreset();
      await renderPage();

      simulateDragAndDrop(
        getDraggableThumbnail().element(),
        getCanvas().element(),
        IMAGE_DRAG_TYPE,
        sampleImageId
      );

      await expect.poll(() => useEditorStore.getState().items.length).toBe(1);

      const createdItem = useEditorStore.getState().items[0];
      expect(createdItem?.imageSource).toBe(sampleImageId);
      expect(createdItem?.title).toBe(preset.title);
      expect(createdItem?.description).toBe(preset.description);
      expect(createdItem?.dosages).toEqual(preset.dosages);
      expect(createdItem?.precautions?.map((p) => p.value)).toEqual(
        preset.precautions
      );
      expect(useEditorStore.getState().past).toHaveLength(1);

      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(() => useEditorStore.getState().items.length).toBe(0);
    });

    it("未編集カードへサンプル画像をドロップすると画像と標準内容が一括反映され Ctrl+Z 1回で未編集状態へ戻る", async () => {
      const preset = getRequiredPreset();
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-1",
            title: DEFAULT_ITEM_TITLE,
            description: "",
          }),
        ],
      });
      await renderPage();

      simulateDragAndDrop(
        getDraggableThumbnail().element(),
        page.getByTestId("card-item-1").element(),
        IMAGE_DRAG_TYPE,
        sampleImageId
      );

      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource)
        .toBe(sampleImageId);

      const updatedItem = useEditorStore.getState().items[0];
      expect(updatedItem?.title).toBe(preset.title);
      expect(updatedItem?.description).toBe(preset.description);
      expect(updatedItem?.dosages).toEqual(preset.dosages);
      expect(updatedItem?.precautions?.map((p) => p.value)).toEqual(
        preset.precautions
      );
      expect(useEditorStore.getState().past).toHaveLength(1);

      await userEvent.keyboard("{Control>}z{/Control}");
      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource)
        .toBe("");

      const revertedItem = useEditorStore.getState().items[0];
      expect(revertedItem?.title).toBe(DEFAULT_ITEM_TITLE);
      expect(revertedItem?.description).toBe("");
      expect(revertedItem?.dosages).toBeUndefined();
      expect(revertedItem?.precautions).toBeUndefined();
    });

    it("編集済みカードへサンプル画像をドロップすると既存テキストを保持しトーストから任意適用・元に戻すができる", async () => {
      const preset = getRequiredPreset();
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-1",
            title: "独自の運動",
            description: "独自手順",
          }),
        ],
      });
      await renderPageWithToaster();

      simulateDragAndDrop(
        getDraggableThumbnail().element(),
        page.getByTestId("card-item-1").element(),
        IMAGE_DRAG_TYPE,
        sampleImageId
      );

      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource)
        .toBe(sampleImageId);
      expect(useEditorStore.getState().items[0]?.title).toBe("独自の運動");
      expect(useEditorStore.getState().items[0]?.description).toBe("独自手順");

      await expect
        .element(page.getByText(SAMPLE_PRESET_IMAGE_REPLACED_MESSAGE))
        .toBeInTheDocument();
      const applyActionButton = page.getByRole("button", {
        name: SAMPLE_PRESET_APPLY_ACTION_LABEL,
      });
      await expect.element(applyActionButton).toBeInTheDocument();

      await userEvent.click(applyActionButton);

      await expect
        .poll(() => useEditorStore.getState().items[0]?.title)
        .toBe(preset.title);
      const appliedItem = useEditorStore.getState().items[0];
      expect(appliedItem?.description).toBe(preset.description);
      expect(appliedItem?.dosages).toEqual(preset.dosages);
      expect(appliedItem?.precautions?.map((p) => p.value)).toEqual(
        preset.precautions
      );

      await expect
        .element(page.getByText(SAMPLE_PRESET_APPLIED_MESSAGE))
        .toBeInTheDocument();
      await userEvent.click(page.getByRole("button", { name: UNDO_LABEL }));

      await expect
        .poll(() => useEditorStore.getState().items[0]?.title)
        .toBe("独自の運動");
      const undoneItem = useEditorStore.getState().items[0];
      expect(undoneItem?.description).toBe("独自手順");
      expect(undoneItem?.imageSource).toBe(sampleImageId);
    });

    it.each([
      { name: "標準テキスト", removesBold: false },
      { name: "太字のない旧版の標準テキスト", removesBold: true },
    ])(
      "前のサンプル画像の$nameのままのカードへ別のサンプル画像をドロップすると新しい標準内容へ一括で差し替わる",
      async ({ removesBold }) => {
        const preset = getRequiredPreset();
        const previousImageId = SAMPLE_IMAGES[1]?.id ?? "";
        const previousPreset = getSampleExercisePreset(previousImageId);
        if (previousPreset === undefined) {
          throw new Error(`プリセットが見つかりません: ${previousImageId}`);
        }
        useEditorStore.setState({
          ...getInitialEditorState(),
          items: [
            createTestItem({
              id: "item-1",
              imageSource: previousImageId,
              ...buildItemUpdatesFromPreset(
                removesBold
                  ? {
                      ...previousPreset,
                      description: parseBoldMarkup(previousPreset.description)
                        .text,
                      precautions: previousPreset.precautions.map(
                        (value) => parseBoldMarkup(value).text
                      ),
                    }
                  : previousPreset
              ),
            }),
          ],
        });
        await renderPageWithToaster();

        simulateDragAndDrop(
          getDraggableThumbnail().element(),
          page.getByTestId("card-item-1").element(),
          IMAGE_DRAG_TYPE,
          sampleImageId
        );

        await expect
          .poll(() => useEditorStore.getState().items[0]?.imageSource)
          .toBe(sampleImageId);
        const updatedItem = useEditorStore.getState().items[0];
        expect(updatedItem?.title).toBe(preset.title);
        expect(updatedItem?.description).toBe(preset.description);
        expect(updatedItem?.dosages).toEqual(preset.dosages);
        expect(updatedItem?.precautions?.map((p) => p.value)).toEqual(
          preset.precautions
        );
        expect(useEditorStore.getState().past).toHaveLength(1);
        // 自動で差し替えたので「標準テキストを適用」トーストは出さない
        await expect
          .element(page.getByText(SAMPLE_PRESET_IMAGE_REPLACED_MESSAGE))
          .not.toBeInTheDocument();

        await userEvent.keyboard("{Control>}z{/Control}");
        await expect
          .poll(() => useEditorStore.getState().items[0]?.imageSource)
          .toBe(previousImageId);
        expect(useEditorStore.getState().items[0]?.title).toBe(
          previousPreset.title
        );
      }
    );

    it("回数欄のラベルが「秒数」の指導箋では、どの操作で入れても標準テキストの回数に単位が付く", async () => {
      const preset = getRequiredPreset();
      const dosagesWithUnit = {
        ...preset.dosages,
        reps: `${preset.dosages.reps}回`,
      };
      const pastVariant = PAST_TEMPLATE_EXERCISE_VARIANTS[0];
      if (pastVariant === undefined) {
        throw new Error("以前のテンプレートの文章が見つかりません");
      }
      const initialState = getInitialEditorState();
      useEditorStore.setState({
        ...initialState,
        settings: {
          ...initialState.settings,
          dosageLabels: {
            ...initialState.settings.dosageLabels,
            reps: "秒数",
          },
        },
        items: [
          createTestItem({
            id: "item-1",
            imageSource: pastVariant.imageId,
            ...buildItemUpdatesFromPreset(pastVariant),
          }),
        ],
      });
      await renderPage();

      // 以前の公式テンプレートのままのカードへのドロップ
      simulateDragAndDrop(
        getDraggableThumbnail().element(),
        page.getByTestId("card-item-1").element(),
        IMAGE_DRAG_TYPE,
        sampleImageId
      );
      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource)
        .toBe(sampleImageId);
      expect(useEditorStore.getState().items[0]?.title).toBe(preset.title);
      expect(useEditorStore.getState().items[0]?.dosages).toEqual(
        dosagesWithUnit
      );

      // 空きキャンバスへのドロップ
      simulateDragAndDrop(
        getDraggableThumbnail().element(),
        getCanvas().element(),
        IMAGE_DRAG_TYPE,
        sampleImageId
      );
      await expect.poll(() => useEditorStore.getState().items.length).toBe(2);
      const createdItem = useEditorStore.getState().items[1];
      expect(createdItem?.dosages).toEqual(dosagesWithUnit);

      // PropertyPanel の読み込みボタン（単位のない回数がすでに入っているカード）
      useEditorStore
        .getState()
        .updateItem(createdItem?.id ?? "", { dosages: preset.dosages });
      await userEvent.click(
        page.getByRole("button", { name: SAMPLE_PRESET_APPLY_BUTTON_LABEL })
      );
      await expect
        .poll(() => useEditorStore.getState().items[1]?.dosages)
        .toEqual(dosagesWithUnit);
    });

    it("PropertyPanel のボタンから標準テキストを読み込み・元に戻すでき、一致済みでの再押下では履歴を増やさない", async () => {
      const preset = getRequiredPreset();
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-1",
            imageSource: sampleImageId,
            title: "独自の運動",
            description: "独自手順",
          }),
        ],
        selectedItemId: "item-1",
      });
      await renderPageWithToaster();

      const applyButton = page.getByRole("button", {
        name: SAMPLE_PRESET_APPLY_BUTTON_LABEL,
      });
      await expect.element(applyButton).toBeInTheDocument();

      await userEvent.click(applyButton);

      await expect
        .poll(() => useEditorStore.getState().items[0]?.title)
        .toBe(preset.title);
      expect(useEditorStore.getState().items[0]?.description).toBe(
        preset.description
      );
      expect(useEditorStore.getState().items[0]?.dosages).toEqual(
        preset.dosages
      );
      expect(
        useEditorStore.getState().items[0]?.precautions?.map((p) => p.value)
      ).toEqual(preset.precautions);

      await expect
        .element(page.getByText(SAMPLE_PRESET_APPLIED_MESSAGE))
        .toBeInTheDocument();
      await userEvent.click(page.getByRole("button", { name: UNDO_LABEL }));

      await expect
        .poll(() => useEditorStore.getState().items[0]?.title)
        .toBe("独自の運動");
      expect(useEditorStore.getState().items[0]?.description).toBe("独自手順");

      // 再度読み込み、すでに標準内容と一致している状態でもう一度押す
      await userEvent.click(applyButton);
      await expect
        .poll(() => useEditorStore.getState().items[0]?.title)
        .toBe(preset.title);
      const pastCountAfterApply = useEditorStore.getState().past.length;

      await userEvent.click(applyButton);

      await expect
        .element(page.getByText(SAMPLE_PRESET_ALREADY_APPLIED_MESSAGE))
        .toBeInTheDocument();
      expect(useEditorStore.getState().past).toHaveLength(pastCountAfterApply);
    });

    it("取り込み画像 ID をドロップしても標準テキストは自動入力されない", async () => {
      await renderPage();

      // 空きキャンバスへ取り込み画像をドロップ
      simulateDragAndDrop(
        page.getByTestId("draggable-imported-thumbnail").element(),
        getCanvas().element(),
        IMAGE_DRAG_TYPE,
        "imported-img-1"
      );

      await expect.poll(() => useEditorStore.getState().items.length).toBe(1);
      const createdItem = useEditorStore.getState().items[0];
      expect(createdItem?.imageSource).toBe("imported-img-1");
      expect(createdItem?.title).toBe(DEFAULT_ITEM_TITLE);
      expect(createdItem?.description).toBe("");
      expect(createdItem?.dosages).toBeUndefined();
      expect(createdItem?.precautions).toBeUndefined();

      // 未編集カードへ取り込み画像をドロップ
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-unedited",
            title: DEFAULT_ITEM_TITLE,
            description: "",
          }),
        ],
      });

      const uneditedCard = page.getByTestId("card-item-unedited");
      await expect.element(uneditedCard).toBeInTheDocument();

      simulateDragAndDrop(
        page.getByTestId("draggable-imported-thumbnail").element(),
        uneditedCard.element(),
        IMAGE_DRAG_TYPE,
        "imported-img-1"
      );

      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource)
        .toBe("imported-img-1");
      const updatedItem = useEditorStore.getState().items[0];
      expect(updatedItem?.title).toBe(DEFAULT_ITEM_TITLE);
      expect(updatedItem?.description).toBe("");
      expect(updatedItem?.dosages).toBeUndefined();
      expect(updatedItem?.precautions).toBeUndefined();
    });

    it("編集済みカード差し替え後に Ctrl+Z で画像を戻してからトーストの適用を押すと stale 案内を出しカードを書き換えない", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-1",
            title: "独自の運動",
            description: "独自手順",
          }),
        ],
      });
      await renderPageWithToaster();

      simulateDragAndDrop(
        getDraggableThumbnail().element(),
        page.getByTestId("card-item-1").element(),
        IMAGE_DRAG_TYPE,
        sampleImageId
      );

      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource)
        .toBe(sampleImageId);
      const applyActionButton = page.getByRole("button", {
        name: SAMPLE_PRESET_APPLY_ACTION_LABEL,
      });
      await expect.element(applyActionButton).toBeInTheDocument();

      // 画像差し替えを Ctrl+Z で戻す
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect
        .poll(() => useEditorStore.getState().items[0]?.imageSource)
        .toBe("");

      // 残っているトーストの「標準テキストを適用」をクリック
      await userEvent.click(applyActionButton);

      await expect
        .element(page.getByText(SAMPLE_PRESET_APPLY_STALE_MESSAGE))
        .toBeInTheDocument();
      const item = useEditorStore.getState().items[0];
      expect(item?.imageSource).toBe("");
      expect(item?.title).toBe("独自の運動");
      expect(item?.description).toBe("独自手順");
    });
  });

  describe("OS からキャンバスへの写真のドロップ", () => {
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
          new DragEvent("dragover", {
            bubbles: true,
            cancelable: true,
            dataTransfer,
          })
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

  describe("カードのキーボード操作", () => {
    const cardB = () => page.getByTestId("card-item-2");

    /** 並び順（タイトル） */
    const getTitles = () =>
      useEditorStore.getState().items.map((item) => item.title);

    /** 2 枚のカードを表示し、左のカードから Tab で右のカード（運動B）へフォーカスを移す */
    async function setupFocusedCard(selectedItemId: string | null = null) {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", order: 0, title: "運動A" }),
          createTestItem({ id: "item-2", order: 1, title: "運動B" }),
        ],
        selectedItemId,
      });
      await renderPage();

      (page.getByTestId("card-item-1").element() as HTMLElement).focus();
      // カードの中の複製ボタンを通って次のカードへ進む
      await userEvent.keyboard("{Tab}{Tab}");
      await expect.element(cardB()).toHaveFocus();
    }

    /** カードをつかむ（KeyboardSensor は次のタスクで矢印キーなどを受け付け始める） */
    async function pickUp() {
      await userEvent.keyboard(" ");
      await expect.element(cardB()).toHaveClass("shadow-2xl");
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    /** つかんだカードを前へ動かし、運動A が場所を空けるまで待つ（テストでは CSS を読み込まず、カードは縦に並ぶ） */
    async function moveUp() {
      await userEvent.keyboard("{ArrowUp}");
      await expect
        .poll(
          () =>
            (page.getByTestId("card-item-1").element() as HTMLElement).style
              .transform
        )
        .not.toBe("");
    }

    it("Enter で選択してもドラッグは始まらず、Esc で解除できる。フォーカスはカードに残る", async () => {
      await setupFocusedCard();

      await userEvent.keyboard("{Enter}");
      await expect.element(cardB()).toHaveAttribute("aria-pressed", "true");
      await expect.element(cardB()).not.toHaveClass("shadow-2xl");
      await expect.element(cardB()).toHaveFocus();

      await userEvent.keyboard("{Escape}");
      await expect.element(cardB()).toHaveAttribute("aria-pressed", "false");
      await expect.element(cardB()).toHaveFocus();
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it.each([
      { keyName: "Space", key: " " },
      { keyName: "Enter", key: "{Enter}" },
    ])(
      "Space でつかんで矢印キーで動かし、$keyName で置ける。選択は変わらない",
      async ({ key }) => {
        await setupFocusedCard("item-1");

        await pickUp();
        await moveUp();
        await userEvent.keyboard(key);

        await expect.poll(getTitles).toEqual(["運動B", "運動A"]);
        expect(useEditorStore.getState().selectedItemId).toBe("item-1");
      }
    );

    it("つかんでいる間の Esc は並べ替えの取り消しだけで、選択は次の Esc で解除される", async () => {
      await setupFocusedCard("item-2");

      await pickUp();
      await moveUp();
      await userEvent.keyboard("{Escape}");

      // つかんだ見た目が残らず、並び順も選択も元のまま
      await expect.element(cardB()).not.toHaveClass("shadow-2xl");
      expect(getTitles()).toEqual(["運動A", "運動B"]);
      expect(useEditorStore.getState().selectedItemId).toBe("item-2");

      await expect.element(cardB()).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await expect
        .poll(() => useEditorStore.getState().selectedItemId)
        .toBeNull();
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
