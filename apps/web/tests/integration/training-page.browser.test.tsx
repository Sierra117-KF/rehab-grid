/**
 * トレーニングページ結合テスト（ブラウザモード）
 *
 * 自主トレーニング指導箋エディタの主要ユーザーフローを
 * 実ブラウザ環境で検証する結合テスト
 */
import {
  APPLY_DOSAGES_TO_ALL_TOOLTIP,
  APPLY_PRECAUTIONS_ALL_AT_LIMIT_MESSAGE,
  APPLY_PRECAUTIONS_TO_ALL_TOOLTIP,
  APPLY_TEXT_STYLE_TO_ALL_TOOLTIP,
  BUTTON_ADD_CARD,
  createApplyToAllSuccessMessage,
  createCardsFromImagesMessage,
  createImagesFailedMessage,
  createNonImageFilesIgnoredMessage,
  DELETE_CONFIRM_TITLE,
  DELETE_SUCCESS_MESSAGE,
  DESCRIPTION_SELECTION_BOLD_ARIA_LABEL,
  DESCRIPTION_TEXT_STYLE_LABEL,
  DUPLICATE_BUTTON_LABEL,
  EMPTY_STATE_PHOTO_HEADING,
  EMPTY_STATE_TEMPLATE_HEADING,
  EMPTY_STATE_TITLE,
  MAX_ITEM_COUNT,
  UNDO_LABEL,
  UNDO_STALE_MESSAGE,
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

// 画像圧縮だけモック（filterImageFiles などは本物のまま）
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
// 結合テストではページのメインフロー（カード追加・編集）に集中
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

async function renderPage() {
  await render(<TrainingEditorPage />);
}

function getImageLibraryAddButton() {
  return page
    .getByRole("region", { name: "画像ライブラリ" })
    .getByRole("button", { name: BUTTON_ADD_CARD });
}

function getCanvas() {
  return page.getByRole("region", { name: "キャンバス" });
}

function getCardByTitle(title: string) {
  return page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: title }) })
    .first();
}

describe("TrainingEditorPage", () => {
  beforeEach(() => {
    // ストアを初期状態にリセット
    useEditorStore.setState(getInitialEditorState());

    // useLiveQuery のモックをリセット
    mockUseLiveQuery.mockReturnValue([]);

    // processAndSaveImage のデフォルト動作: 連番 ID で成功
    let uploadedSeq = 0;
    mockProcessAndSaveImage.mockImplementation(async () => {
      uploadedSeq += 1;
      return Promise.resolve({
        success: true,
        imageId: `uploaded-img-${String(uploadedSeq)}`,
      });
    });

    // スレッドブロッキングダイアログのモック
    alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    alertSpy?.mockRestore();
    confirmSpy?.mockRestore();
    vi.clearAllMocks();
  });

  describe("初期表示", () => {
    it("空の状態に「写真から始める」「テンプレートから始める」「白紙から始める」が並ぶ", async () => {
      await renderPage();

      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();
      await expect
        .element(
          page.getByRole("heading", { name: EMPTY_STATE_PHOTO_HEADING })
        )
        .toBeInTheDocument();
      await expect
        .element(
          page.getByRole("heading", { name: EMPTY_STATE_TEMPLATE_HEADING })
        )
        .toBeInTheDocument();
      await expect
        .element(getCanvas().getByRole("button", { name: BUTTON_ADD_CARD }))
        .toBeInTheDocument();
    });

    it("DB の初期読み込みが終わるまでは空の状態を出さない", async () => {
      useEditorStore.setState(getInitialEditorState({ isLoaded: false }));

      await renderPage();

      await expect
        .element(page.getByRole("region", { name: "キャンバス" }))
        .toBeInTheDocument();
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .not.toBeInTheDocument();

      // 読み込みが終わったら出す
      useEditorStore.setState({ isLoaded: true });
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();
    });

    it("3カラムレイアウトのキャンバス領域が表示される", async () => {
      await renderPage();

      // キャンバス領域が表示される
      await expect
        .element(page.getByRole("region", { name: "キャンバス" }))
        .toBeInTheDocument();
    });
  });

  describe("カード追加フロー", () => {
    it("「カードを追加」ボタンで新規カードが作成される", async () => {
      await renderPage();

      // 初期状態では空の状態が表示されている
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();

      // カードを追加（ImageLibraryPanel内のボタンを使用）
      const addButton = getImageLibraryAddButton();
      await userEvent.click(addButton);

      // 空の状態が消える
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .not.toBeInTheDocument();

      // カードが表示される（デフォルトタイトル「新しい運動」）
      await expect.element(page.getByText("新しい運動")).toBeInTheDocument();
    });

    it("空のキャンバスの「カードを追加」（白紙から始める）で新規カードが作成され、自動選択状態になる", async () => {
      await renderPage();

      await userEvent.click(
        getCanvas().getByRole("button", { name: BUTTON_ADD_CARD })
      );

      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .not.toBeInTheDocument();
      await expect.element(page.getByText("新しい運動")).toBeInTheDocument();
      const { items, selectedItemId } = useEditorStore.getState();
      expect(items).toHaveLength(1);
      // クリックのバブリングで新規カードの選択が外れていないこと
      expect(selectedItemId).toBe(items[0]?.id);
      await expect.element(page.getByLabelText("運動名")).toBeInTheDocument();
    });

    it("空のキャンバスの「写真から始める」で複数枚選ぶとカードが並び、「元に戻す」で空に戻る", async () => {
      await render(
        <>
          <TrainingEditorPage />
          <Toaster />
        </>
      );

      const input = page.getByTestId("empty-state-file-input");
      const files = [
        new File(["a"], "photo1.png", { type: "image/png" }),
        new File(["b"], "photo2.jpg", { type: "image/jpeg" }),
      ];
      await userEvent.upload(input, files);

      await expect
        .poll(() => useEditorStore.getState().items.length)
        .toBe(2);
      const { items, selectedItemId } = useEditorStore.getState();
      expect(selectedItemId).toBe(items[0]?.id);
      await expect.element(page.getByLabelText("運動名")).toBeInTheDocument();
      await expect
        .element(page.getByText(createCardsFromImagesMessage(2)))
        .toBeInTheDocument();

      // トーストの「元に戻す」1 回で全カードが消えて空の状態に戻る
      await userEvent.click(page.getByRole("button", { name: UNDO_LABEL }));
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();
      expect(useEditorStore.getState().items).toHaveLength(0);
    });

    it("空のキャンバスで上限を超える写真や画像以外・失敗が混ざった場合、それぞれの案内トーストが出る", async () => {
      let callCount = 0;
      mockProcessAndSaveImage.mockImplementation(async () => {
        callCount += 1;
        // 1 枚目だけ失敗、残り 11 枚は成功（10 枚がカード化、1 枚がライブラリのみ）
        if (callCount === 1) {
          return Promise.resolve({ success: false, error: "壊れた画像" });
        }
        return Promise.resolve({
          success: true,
          imageId: `uploaded-img-${String(callCount)}`,
        });
      });

      await render(
        <>
          <TrainingEditorPage />
          <Toaster />
        </>
      );

      const files = [
        ...Array.from(
          { length: MAX_ITEM_COUNT + 2 },
          (_, i) => new File(["x"], `p${String(i)}.png`, { type: "image/png" })
        ),
        new File(["doc"], "memo.pdf", { type: "application/pdf" }),
      ];
      await userEvent.upload(page.getByTestId("empty-state-file-input"), files);

      await expect
        .poll(() => useEditorStore.getState().items.length)
        .toBe(MAX_ITEM_COUNT);
      await expect
        .element(page.getByText(createCardsFromImagesMessage(MAX_ITEM_COUNT, 1)))
        .toBeInTheDocument();
      await expect
        .element(page.getByText(createImagesFailedMessage(1)))
        .toBeInTheDocument();
      await expect
        .element(page.getByText(createNonImageFilesIgnoredMessage(1)))
        .toBeInTheDocument();
    });

    it("新規カードが自動的に選択状態になる", async () => {
      await renderPage();

      // カードを追加（ImageLibraryPanel内のボタンを使用）
      const addButton = getImageLibraryAddButton();
      await userEvent.click(addButton);

      // PropertyPanel に編集フォームが表示される（運動名入力欄が表示）
      await expect.element(page.getByLabelText("運動名")).toBeInTheDocument();
    });

    it("最大数に達すると追加ボタンが無効化される", async () => {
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

      // 追加ボタンを取得（ImageLibraryPanel内のボタン）
      const addButton = getImageLibraryAddButton();

      // ボタンが無効化されている
      await expect.element(addButton).toBeDisabled();
    });
  });

  describe("カード選択・編集フロー", () => {
    it("カードクリックで選択状態になり PropertyPanel に編集フォームが表示される", async () => {
      // カードを1つ持つ状態で開始
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
      });

      await renderPage();

      // PropertyPanel には最初「カードを選択」が表示されている
      await expect.element(page.getByText("カードを選択")).toBeInTheDocument();

      // カードをクリック
      const card = getCardByTitle("スクワット");
      await userEvent.click(card.getByRole("heading", { name: "スクワット" }));

      // PropertyPanel に編集フォームが表示される
      await expect.element(page.getByLabelText("運動名")).toBeInTheDocument();

      // 運動名の入力欄にタイトルが表示されている
      const titleInput = page.getByLabelText("運動名");
      await expect.element(titleInput).toHaveValue("スクワット");
    });

    it("運動名の編集が Canvas に反映される", async () => {
      // カードを1つ持つ状態で開始
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });

      await renderPage();

      // 運動名入力欄をクリア＆新しい値を入力
      const titleInput = page.getByLabelText("運動名");
      await userEvent.clear(titleInput);
      await userEvent.fill(titleInput, "腕立て伏せ");

      // Canvas 側に反映される
      await expect.element(page.getByText("腕立て伏せ")).toBeInTheDocument();
    });

    it("説明の編集が Canvas に反映される", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });

      await renderPage();

      // 説明入力欄に入力
      const descInput = page.getByLabelText("説明");
      await userEvent.fill(descInput, "膝を90度に曲げてゆっくり立ち上がる");

      // Canvas 側のカード内に反映される（p要素で表示される）
      const card = getCardByTitle("スクワット");
      await expect
        .element(card.getByText("膝を90度に曲げてゆっくり立ち上がる"))
        .toBeInTheDocument();
    });

    it("回数・セット・頻度の編集が機能する", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });

      await renderPage();

      // 回数入力欄をラベルで探して入力
      const repsInput = page.getByLabelText("回数");
      await userEvent.fill(repsInput, "10回");

      // Canvas 側に反映される
      await expect.element(page.getByText("10回")).toBeInTheDocument();
    });

    it("注意点の追加が機能する", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });

      await renderPage();

      // 「追加」ボタンで注意点を追加（exact: true で完全一致）
      const addPrecautionButton = page.getByRole("button", {
        name: "追加",
        exact: true,
      });
      await userEvent.click(addPrecautionButton);

      // 注意点入力欄が表示される
      const precautionInput = page.getByPlaceholder("注意点を入力");
      await expect.element(precautionInput).toBeInTheDocument();

      // 注意点を入力
      await userEvent.fill(precautionInput, "痛みが出たら中止");

      // Canvas 側のカード内に反映される
      const card = getCardByTitle("スクワット");
      await expect
        .element(card.getByText(/痛みが出たら中止/))
        .toBeInTheDocument();
    });
  });

  describe("カード削除フロー", () => {
    it("削除ボタンで確認ダイアログが表示される", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });

      await renderPage();

      // 削除ボタンをクリック
      const deleteButton = page.getByRole("button", {
        name: /このカードを削除/,
      });
      await userEvent.click(deleteButton);

      // 確認ダイアログが表示される（ダイアログのheadingで確認）
      await expect
        .element(page.getByRole("heading", { name: DELETE_CONFIRM_TITLE }))
        .toBeInTheDocument();
    });

    it("確認後にカードが削除され選択状態が解除される", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });

      await renderPage();

      // カードが表示されていることを確認
      await expect.element(page.getByText("スクワット")).toBeInTheDocument();

      // 削除ボタンをクリック
      const deleteButton = page.getByRole("button", {
        name: /このカードを削除/,
      });
      await userEvent.click(deleteButton);

      // 確認ダイアログで「削除」をクリック
      const confirmButton = page.getByRole("button", { name: "削除" });
      await userEvent.click(confirmButton);

      // カードが削除される（空の状態が表示される）
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();

      // PropertyPanel には「カードを選択」が表示される
      await expect.element(page.getByText("カードを選択")).toBeInTheDocument();
    });
  });

  describe("元に戻す（Undo）", () => {
    /** トースト表示用の Toaster（本番はルートレイアウトに置かれる）と一緒に描画する */
    async function renderPageWithToaster() {
      await render(
        <>
          <TrainingEditorPage />
          <Toaster />
        </>
      );
    }

    /** 選択中のカードを確認ダイアログ経由で削除する */
    async function deleteSelectedCard() {
      await userEvent.click(
        page.getByRole("button", { name: /このカードを削除/ })
      );
      await userEvent.click(page.getByRole("button", { name: "削除" }));
    }

    it("削除トーストの「元に戻す」でカードが戻る", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });
      await renderPageWithToaster();

      await deleteSelectedCard();
      await expect
        .element(page.getByText(DELETE_SUCCESS_MESSAGE))
        .toBeInTheDocument();
      await userEvent.click(page.getByRole("button", { name: UNDO_LABEL }));

      await expect
        .element(getCardByTitle("スクワット"))
        .toBeInTheDocument();
    });

    it("削除後に別の操作をしていたら、トーストの「元に戻す」は何も取り消さず案内を出す", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", title: "スクワット" }),
          createTestItem({ id: "item-2", order: 1, title: "腕立て伏せ" }),
        ],
        selectedItemId: "item-1",
      });
      await renderPageWithToaster();

      await deleteSelectedCard();
      await userEvent.click(getImageLibraryAddButton());
      await userEvent.click(page.getByRole("button", { name: UNDO_LABEL }));

      await expect
        .element(page.getByText(UNDO_STALE_MESSAGE))
        .toBeInTheDocument();
      expect(useEditorStore.getState().items.map((i) => i.title)).toEqual([
        "腕立て伏せ",
        "新しい運動",
      ]);
    });

    it("Ctrl+Z で直前の操作を取り消し、Ctrl+Shift+Z でやり直せる", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });
      await renderPage();

      await deleteSelectedCard();
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();

      await userEvent.keyboard("{Control>}z{/Control}");
      await expect
        .element(getCardByTitle("スクワット"))
        .toBeInTheDocument();

      await userEvent.keyboard("{Control>}{Shift>}Z{/Shift}{/Control}");
      await expect
        .element(page.getByText(EMPTY_STATE_TITLE))
        .toBeInTheDocument();
    });

    it("入力欄にフォーカスがあるときの Ctrl+Z はエディタの履歴を戻さない", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [createTestItem({ id: "item-1", title: "スクワット" })],
        selectedItemId: "item-1",
      });
      // 入力前の別操作を履歴に積んでおき、入力欄内の Ctrl+Z で取り消されないことを確認する
      useEditorStore.getState().updateSettings({ layoutType: "grid3" });
      await renderPage();

      const titleInput = page.getByLabelText("運動名");
      await userEvent.fill(titleInput, "腕立て伏せ");
      await userEvent.keyboard("{Control>}z{/Control}");
      await userEvent.keyboard("{Control>}z{/Control}");

      // ブラウザ標準の取り消しに任せ、エディタの undo は発火しない
      const { settings, past, future } = useEditorStore.getState();
      expect(settings.layoutType).toBe("grid3");
      expect(past).toHaveLength(1);
      expect(future).toHaveLength(0);
    });

    it("用量の「全カードに反映」はトーストの「元に戻す」で全カードが元に戻る", async () => {
      const dosages = { reps: "10回", sets: "3セット", frequency: "1日2回" };
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", title: "スクワット", dosages }),
          createTestItem({ id: "item-2", order: 1, title: "腕立て伏せ" }),
          createTestItem({ id: "item-3", order: 2, title: "ブリッジ" }),
        ],
        selectedItemId: "item-1",
      });
      await renderPageWithToaster();

      await userEvent.click(
        page.getByRole("button", { name: APPLY_DOSAGES_TO_ALL_TOOLTIP })
      );
      await expect
        .element(page.getByText(createApplyToAllSuccessMessage(2)))
        .toBeInTheDocument();
      expect(
        useEditorStore.getState().items.map((item) => item.dosages)
      ).toEqual([dosages, dosages, dosages]);

      await userEvent.click(page.getByRole("button", { name: UNDO_LABEL }));

      await expect
        .poll(() => useEditorStore.getState().items.map((item) => item.dosages))
        .toEqual([dosages, undefined, undefined]);
    });

    it("説明を「特大」にするとキャンバスの文字が大きくなり、元に戻す 1 回で戻る", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-1",
            title: "スクワット",
            description: "膝を曲げる",
          }),
        ],
        selectedItemId: "item-1",
      });
      await renderPage();

      const description = getCanvas().getByText("膝を曲げる");
      const getFontSize = () =>
        Number.parseFloat(getComputedStyle(description.element()).fontSize);
      const standardSize = getFontSize();

      await userEvent.click(
        page
          .getByRole("group", { name: DESCRIPTION_TEXT_STYLE_LABEL })
          .getByRole("button", { name: "特大" })
      );
      await expect.poll(getFontSize).toBeCloseTo(standardSize * 1.5, 1);

      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(getFontSize).toBeCloseTo(standardSize, 1);
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("説明の一部を選んで太字にするとキャンバスに反映され、元に戻す 1 回で戻る", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-1",
            title: "スクワット",
            description: "膝をゆっくり曲げる",
          }),
        ],
        selectedItemId: "item-1",
      });
      await renderPage();

      const input = page
        .getByRole("textbox", { name: "説明", exact: true })
        .element() as HTMLTextAreaElement;
      input.focus();
      input.setSelectionRange(2, 6);
      await userEvent.click(
        page.getByRole("button", {
          name: DESCRIPTION_SELECTION_BOLD_ARIA_LABEL,
        })
      );

      const bold = getCanvas().getByText("ゆっくり", { exact: true });
      await expect.element(bold).toBeInTheDocument();
      expect(getComputedStyle(bold.element()).fontWeight).toBe("700");
      // 入力欄のフォーカスと選択が残り、続けて操作できる
      expect(document.activeElement).toBe(input);
      expect(
        input.value.slice(input.selectionStart, input.selectionEnd)
      ).toBe("ゆっくり");

      // 入力欄の中では Ctrl+Z がブラウザの操作になるため、フォーカスを外してから押す
      input.blur();
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect
        .element(getCanvas().getByText("膝をゆっくり曲げる", { exact: true }))
        .toBeInTheDocument();
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("文字の見た目の「全カードに反映」は、トーストの「元に戻す」で全カードが元に戻る", async () => {
      const textStyle = { precautionSize: "large" } as const;
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", title: "スクワット", textStyle }),
          createTestItem({ id: "item-2", order: 1, title: "腕立て伏せ" }),
        ],
        selectedItemId: "item-1",
      });
      await renderPageWithToaster();

      await userEvent.click(
        page.getByRole("button", { name: APPLY_TEXT_STYLE_TO_ALL_TOOLTIP })
      );
      await expect
        .element(page.getByText(createApplyToAllSuccessMessage(1)))
        .toBeInTheDocument();
      expect(
        useEditorStore.getState().items.map((item) => item.textStyle)
      ).toEqual([textStyle, textStyle]);

      await userEvent.click(page.getByRole("button", { name: UNDO_LABEL }));

      await expect
        .poll(() =>
          useEditorStore.getState().items.map((item) => item.textStyle)
        )
        .toEqual([textStyle, undefined]);
    });

    it("反映後に別の操作をしていたら、トーストの「元に戻す」は何も取り消さない", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-1",
            title: "スクワット",
            precautions: [{ id: "p1", value: "痛みが出たら中止" }],
          }),
          createTestItem({ id: "item-2", order: 1, title: "腕立て伏せ" }),
        ],
        selectedItemId: "item-1",
      });
      await renderPageWithToaster();

      await userEvent.click(
        page.getByRole("button", { name: APPLY_PRECAUTIONS_TO_ALL_TOOLTIP })
      );
      await userEvent.click(getImageLibraryAddButton());
      await userEvent.click(page.getByRole("button", { name: UNDO_LABEL }));

      await expect
        .element(page.getByText(UNDO_STALE_MESSAGE))
        .toBeInTheDocument();
      const { items } = useEditorStore.getState();
      expect(items).toHaveLength(3);
      expect(items[1]?.precautions?.map((p) => p.value)).toEqual([
        "痛みが出たら中止",
      ]);
    });

    it("他の全カードが注意点の上限に達して追加できなかったときは上限の案内を出す", async () => {
      const fullPrecautions = ["A", "B", "C", "D", "E"].map((value, index) => ({
        id: `full-${String(index)}`,
        value,
      }));
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({
            id: "item-1",
            title: "スクワット",
            precautions: [{ id: "p1", value: "痛みが出たら中止" }],
          }),
          createTestItem({
            id: "item-2",
            order: 1,
            title: "腕立て伏せ",
            precautions: fullPrecautions,
          }),
        ],
        selectedItemId: "item-1",
      });
      await renderPageWithToaster();

      await userEvent.click(
        page.getByRole("button", { name: APPLY_PRECAUTIONS_TO_ALL_TOOLTIP })
      );

      await expect
        .element(page.getByText(APPLY_PRECAUTIONS_ALL_AT_LIMIT_MESSAGE))
        .toBeInTheDocument();
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("「このカードを複製」で直後に同じ内容のカードが入り、Ctrl+Z で消える", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", title: "スクワット" }),
          createTestItem({ id: "item-2", order: 1, title: "腕立て伏せ" }),
        ],
        selectedItemId: "item-1",
      });
      await renderPage();

      await userEvent.click(
        page.getByRole("button", { name: DUPLICATE_BUTTON_LABEL })
      );

      expect(useEditorStore.getState().items.map((i) => i.title)).toEqual([
        "スクワット",
        "スクワット",
        "腕立て伏せ",
      ]);
      await expect
        .element(page.getByRole("button", { name: DUPLICATE_BUTTON_LABEL }))
        .toBeInTheDocument();

      await userEvent.keyboard("{Control>}z{/Control}");
      expect(useEditorStore.getState().items.map((i) => i.title)).toEqual([
        "スクワット",
        "腕立て伏せ",
      ]);
    });
  });

  describe("キャンバス操作", () => {
    it("別のカードをクリックすると選択が切り替わる", async () => {
      useEditorStore.setState({
        ...getInitialEditorState(),
        items: [
          createTestItem({ id: "item-1", title: "スクワット" }),
          createTestItem({ id: "item-2", order: 1, title: "腕立て伏せ" }),
        ],
        selectedItemId: "item-1",
      });

      await renderPage();

      // 最初は item-1 が選択されている（運動名が「スクワット」）
      const titleInput = page.getByLabelText("運動名");
      await expect.element(titleInput).toHaveValue("スクワット");

      // item-2 をクリック
      const card2 = getCardByTitle("腕立て伏せ");
      await userEvent.click(card2.getByRole("heading", { name: "腕立て伏せ" }));

      // item-2 が選択され、運動名が「腕立て伏せ」に切り替わる
      await expect.element(titleInput).toHaveValue("腕立て伏せ");
    });
  });
});
