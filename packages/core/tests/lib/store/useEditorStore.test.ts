import {
  ACTIVE_PROJECT_ID_STORAGE_KEY,
  AUTOSAVE_DELAY,
  BACKUP_REPLACE_LOCKED_MESSAGE,
  DEFAULT_ITEM_TITLE,
  HISTORY_LIMIT,
  HISTORY_MERGE_WINDOW_MS,
  MAX_ITEM_COUNT,
  PROJECT_DELETE_LOCKED_MESSAGE,
  PROJECT_OVERWRITE_LOCKED_MESSAGE,
  PROJECT_SWITCH_FAILED_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import {
  flushRegisteredAutosave,
  isRegisteredSaveFailed,
} from "@rehab-grid/core/lib/store/autosaveFlusher";
import { stateToProjectFile, useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import {
  type EditorItem,
  type ProjectFile,
  type ProjectMeta,
  type ResolvedProjectSettings,
} from "@rehab-grid/core/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** 印刷スタイル（2-2）・ヘッダーとチェック表（2-3）のデフォルト値。ストアに入る設定は resolveProjectSettings で補われる */
const DEFAULT_PRINT_STYLE = {
  printColorMode: "color",
  textScale: "standard",
  pageOrientation: "auto",
  showCardNumbers: false,
  dosageLabels: { reps: "回数", sets: "セット", frequency: "頻度" },
  header: {
    showPatientNameBox: true,
    dateMode: "none",
  },
  checkTable: "none",
} satisfies Partial<ResolvedProjectSettings>;

/**
 * テスト用の（デフォルト値補完済みの）プロジェクト設定を生成
 */
const createTestSettings = (
  overrides: Partial<ResolvedProjectSettings> = {}
): ResolvedProjectSettings => ({
  layoutType: "grid2",
  themeColor: "#3b82f6",
  ...DEFAULT_PRINT_STYLE,
  ...overrides,
});

/**
 * モック関数の定義
 *
 * @remarks
 * vi.hoisted でモック関数を事前定義し、vi.mock 内で参照できるようにする
 * loadProject と createNewProject はモジュール読み込み時に呼び出されるため、
 * デフォルトの戻り値を設定した状態で定義する
 */
const {
  mockSaveProject,
  mockLoadProject,
  mockListProjects,
  mockDeleteProject,
  mockDuplicateProject,
  mockDeleteImage,
  mockApplyImportResult,
  mockApplyBackupToDB,
  mockAcquireProjectLock,
  mockReleaseProjectLock,
  mockWaitUntilLockSettled,
  mockListProjectIdsHeldElsewhere,
} = vi.hoisted(() => ({
  // 既定では Web Locks API が無い環境（従来どおり編集・保存できる）として振る舞う
  mockAcquireProjectLock: vi.fn(
    (
      _projectId: string,
      _onSettled: (status: "acquired" | "held-elsewhere") => void
    ): string => "unsupported"
  ),
  mockReleaseProjectLock: vi.fn(),
  mockWaitUntilLockSettled: vi.fn(async (): Promise<void> => Promise.resolve()),
  // 既定では、ほかのタブは何も編集していない
  mockListProjectIdsHeldElsewhere: vi.fn(
    async (): Promise<string[]> => Promise.resolve([])
  ),
  mockSaveProject: vi.fn(),
  // loadProject / listProjects はモジュール読み込み時に呼び出されるため、
  // デフォルトで空の結果を返す Promise を返す
  mockLoadProject: vi.fn().mockResolvedValue(undefined),
  mockListProjects: vi.fn().mockResolvedValue([]),
  mockDeleteProject: vi.fn(),
  mockDuplicateProject: vi.fn(),
  mockDeleteImage: vi.fn(),
  mockApplyImportResult: vi.fn(),
  mockApplyBackupToDB: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  loadProject: mockLoadProject,
  listProjects: mockListProjects,
  saveProject: mockSaveProject,
  deleteProject: mockDeleteProject,
  duplicateProject: mockDuplicateProject,
  deleteImage: mockDeleteImage,
  // createNewProject はモジュール読み込み時に呼び出されるため、
  // 常に同じ形式のデータを返す関数として定義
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
}));

vi.mock("@/utils/project", () => ({
  applyImportResult: mockApplyImportResult,
}));

vi.mock("@/lib/backup/restore", () => ({
  applyBackupToDB: mockApplyBackupToDB,
}));

// ロックそのものの動きは projectEditLock.test.ts で確認し、ここではロックの結果に対するストアの振る舞いを確認する
vi.mock("@/lib/store/projectEditLock", () => ({
  acquireProjectLock: mockAcquireProjectLock,
  releaseProjectLock: mockReleaseProjectLock,
  waitUntilLockSettled: mockWaitUntilLockSettled,
  listProjectIdsHeldElsewhere: mockListProjectIdsHeldElsewhere,
}));

/**
 * テスト用の初期メタデータ
 */
const createTestMeta = (overrides: Partial<ProjectMeta> = {}): ProjectMeta => ({
  version: "1.0.0",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
  title: "テストプロジェクト",
  projectType: "training",
  ...overrides,
});

/**
 * テスト用のEditorItemを生成
 */
const createTestItem = (overrides: Partial<EditorItem> = {}): EditorItem => ({
  id: "test-item-1",
  order: 0,
  title: "テスト運動",
  imageSource: "",
  description: "",
  ...overrides,
});

/**
 * テスト用のProjectFileを生成
 */
const createTestProjectFile = (
  overrides: Partial<ProjectFile> = {}
): ProjectFile => ({
  meta: createTestMeta(),
  settings: {
    layoutType: "grid2",
    themeColor: "#3b82f6",
  },
  items: [],
  ...overrides,
});

/**
 * ストアの初期状態を取得
 */
const getInitialState = () => ({
  isLoaded: false,
  projectId: "project-a",
  isSwitchingProject: false,
  isSaveFailed: false,
  isLoadFailed: false,
  editLock: "acquired" as const,
  meta: createTestMeta({ title: "無題の指導箋" }),
  items: [],
  settings: createTestSettings(),
  selectedItemId: null,
  rightPanelTab: "card" as const,
  past: [],
  future: [],
  lastHistoryCommit: null,
  mobileImageLibraryOpen: false,
  mobilePropertyPanelOpen: false,
  mobileImageLibraryTargetItemId: null,
});

describe("useEditorStore", () => {
  beforeEach(() => {
    // モック関数をリセット
    vi.clearAllMocks();

    // ストアを初期状態にリセット
    useEditorStore.setState(getInitialState());
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("初期状態", () => {
    it("isLoaded が false である", () => {
      expect(useEditorStore.getState().isLoaded).toBeFalsy();
    });

    it("items が空配列である", () => {
      expect(useEditorStore.getState().items).toEqual([]);
    });

    it("settings が既定値（grid2・#3b82f6・印刷スタイルは現行の見た目）である", () => {
      expect(useEditorStore.getState().settings).toEqual({
        layoutType: "grid2",
        themeColor: "#3b82f6",
        ...DEFAULT_PRINT_STYLE,
      });
    });

    it("selectedItemId が null である", () => {
      expect(useEditorStore.getState().selectedItemId).toBeNull();
    });

    it("mobileImageLibraryOpen が false である", () => {
      expect(useEditorStore.getState().mobileImageLibraryOpen).toBeFalsy();
    });

    it("mobilePropertyPanelOpen が false である", () => {
      expect(useEditorStore.getState().mobilePropertyPanelOpen).toBeFalsy();
    });

    it("mobileImageLibraryTargetItemId が null である", () => {
      expect(
        useEditorStore.getState().mobileImageLibraryTargetItemId
      ).toBeNull();
    });
  });

  describe("initializeFromDB", () => {
    it("DBデータでストアを初期化できる", () => {
      const projectData = createTestProjectFile({
        meta: createTestMeta({ title: "読み込みテスト" }),
        items: [createTestItem({ id: "item-1", title: "運動A" })],
        settings: { layoutType: "grid3", themeColor: "#ff0000" },
      });

      useEditorStore.getState().initializeFromDB(projectData);

      const state = useEditorStore.getState();
      expect(state.isLoaded).toBeTruthy();
      expect(state.meta.title).toBe("読み込みテスト");
      expect(state.items).toHaveLength(1);
      expect(state.items[0]?.title).toBe("運動A");
      expect(state.settings).toEqual({
        layoutType: "grid3",
        themeColor: "#ff0000",
        ...DEFAULT_PRINT_STYLE,
      });
    });

    it("初期化後に isLoaded が true になる", () => {
      expect(useEditorStore.getState().isLoaded).toBeFalsy();

      useEditorStore.getState().initializeFromDB(createTestProjectFile());

      expect(useEditorStore.getState().isLoaded).toBeTruthy();
    });

    it("IndexedDB の古い・壊れた設定はデフォルト値で補う（Zod を通らない経路）", () => {
      useEditorStore.getState().initializeFromDB(
        createTestProjectFile({
          // @ts-expect-error - 旧バージョンや破損データで設定が欠けている場合を想定
          settings: { layoutType: "grid5" },
        })
      );

      expect(useEditorStore.getState().settings).toEqual({
        layoutType: "grid2",
        themeColor: "#3b82f6",
        ...DEFAULT_PRINT_STYLE,
      });
    });

    it("選択中のカードの選択を解除する（別のプロジェクトに切り替わるため）", () => {
      useEditorStore.setState({ selectedItemId: "item-1" });

      useEditorStore.getState().initializeFromDB(
        createTestProjectFile({ items: [createTestItem({ id: "item-1" })] })
      );

      expect(useEditorStore.getState().selectedItemId).toBeNull();
    });
  });

  describe("setItems", () => {
    it("アイテム一覧を設定できる", () => {
      const items = [
        createTestItem({ id: "1", title: "運動A", order: 0 }),
        createTestItem({ id: "2", title: "運動B", order: 1 }),
      ];

      useEditorStore.getState().setItems(items);

      expect(useEditorStore.getState().items).toHaveLength(2);
      expect(useEditorStore.getState().items[0]?.title).toBe("運動A");
      expect(useEditorStore.getState().items[1]?.title).toBe("運動B");
    });

    it("空配列を設定できる", () => {
      useEditorStore.setState({
        items: [createTestItem()],
      });

      useEditorStore.getState().setItems([]);

      expect(useEditorStore.getState().items).toEqual([]);
    });
  });

  describe("addItem", () => {
    it("カード・注意点の ID を振り直したコピーを追加し、選択する", () => {
      const item = createTestItem({
        id: "saved-item",
        title: "スクワット",
        dosages: { reps: "10回", sets: "3セット", frequency: "" },
        precautions: [{ id: "saved-precaution", value: "膝を前に出さない" }],
      });

      const newId = useEditorStore.getState().addItem(item);

      const [added] = useEditorStore.getState().items;
      expect(newId).toBe(added?.id);
      expect(added?.id).not.toBe("saved-item");
      expect(added?.precautions?.[0]?.id).not.toBe("saved-precaution");
      expect(added).toMatchObject({
        title: "スクワット",
        dosages: { reps: "10回", sets: "3セット", frequency: "" },
        precautions: [{ value: "膝を前に出さない" }],
      });
      expect(useEditorStore.getState().selectedItemId).toBe(newId);
    });

    it("同じカードを 2 回追加しても ID は重ならず、末尾の並び順になる", () => {
      useEditorStore.setState({
        items: [createTestItem({ id: "existing", order: 0 })],
      });
      const saved = createTestItem({ id: "saved", title: "追加", order: 5 });

      useEditorStore.getState().addItem(saved);
      useEditorStore.getState().addItem(saved);

      const { items } = useEditorStore.getState();
      expect(items.map((item) => item.order)).toEqual([0, 1, 2]);
      expect(new Set(items.map((item) => item.id)).size).toBe(3);
    });

    it("1 回の追加は 1 件の履歴になり、Undo で元に戻る", () => {
      useEditorStore.getState().addItem(createTestItem({ id: "saved" }));

      useEditorStore.getState().undo();

      expect(useEditorStore.getState().items).toHaveLength(0);
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("MAX_ITEM_COUNT に達すると追加されない", () => {
      // MAX_ITEM_COUNT(10)個のアイテムを設定
      const maxItems = Array.from({ length: MAX_ITEM_COUNT }, (_, i) =>
        createTestItem({ id: `item-${i}`, order: i })
      );
      useEditorStore.setState({ items: maxItems });

      // 11個目を追加しようとする
      const newItem = createTestItem({ id: "overflow", order: MAX_ITEM_COUNT });
      const result = useEditorStore.getState().addItem(newItem);

      // 追加されないことを確認
      expect(result).toBeNull();
      expect(useEditorStore.getState().items).toHaveLength(MAX_ITEM_COUNT);
    });

    it("MAX_ITEM_COUNT - 1 の状態から追加できる", () => {
      // 9個のアイテムを設定
      const items = Array.from({ length: MAX_ITEM_COUNT - 1 }, (_, i) =>
        createTestItem({ id: `item-${i}`, order: i })
      );
      useEditorStore.setState({ items });

      // 10個目を追加
      const newItem = createTestItem({
        id: "tenth",
        order: MAX_ITEM_COUNT - 1,
      });
      useEditorStore.getState().addItem(newItem);

      expect(useEditorStore.getState().items).toHaveLength(MAX_ITEM_COUNT);
    });
  });

  describe("addNewItem", () => {
    it("新規アイテムを作成し、IDを返す", () => {
      const id = useEditorStore.getState().addNewItem();

      expect(id).not.toBeNull();
      expect(typeof id).toBe("string");
      expect(useEditorStore.getState().items).toHaveLength(1);
    });

    it("新規アイテムが選択状態になる", () => {
      const id = useEditorStore.getState().addNewItem();

      expect(useEditorStore.getState().selectedItemId).toBe(id);
    });

    it("デフォルトタイトルは「新しい運動」", () => {
      useEditorStore.getState().addNewItem();

      expect(useEditorStore.getState().items[0]?.title).toBe("新しい運動");
    });

    it("カスタムタイトルを指定できる", () => {
      useEditorStore.getState().addNewItem({ title: "スクワット" });

      expect(useEditorStore.getState().items[0]?.title).toBe("スクワット");
    });

    it("画像IDを指定して追加できる", () => {
      useEditorStore.getState().addNewItem({ imageSource: "img-1" });

      expect(useEditorStore.getState().items[0]?.imageSource).toBe("img-1");
    });

    it("order が items.length に設定される", () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "1", order: 0 }),
          createTestItem({ id: "2", order: 1 }),
        ],
      });

      useEditorStore.getState().addNewItem();

      expect(useEditorStore.getState().items[2]?.order).toBe(2);
    });

    it("MAX_ITEM_COUNT に達すると null を返す", () => {
      const maxItems = Array.from({ length: MAX_ITEM_COUNT }, (_, i) =>
        createTestItem({ id: `item-${i}`, order: i })
      );
      useEditorStore.setState({ items: maxItems });

      const id = useEditorStore.getState().addNewItem();

      expect(id).toBeNull();
      expect(useEditorStore.getState().items).toHaveLength(MAX_ITEM_COUNT);
    });

    it("description・dosages・precautions を指定して 1 回の呼び出しで追加できる", () => {
      const dosages = { reps: "10", sets: "2", frequency: "1日2回" };
      const precautions = [
        { id: "p-1", value: "痛みが出たら中止" },
        { id: "p-2", value: "呼吸を止めない" },
      ];

      const id = useEditorStore.getState().addNewItem({
        title: "スクワット",
        imageSource: "sample_standing_05",
        description: "椅子に座るようにゆっくり腰を落とします。",
        dosages,
        precautions,
      });

      const [added] = useEditorStore.getState().items;
      expect(id).toBe(added?.id);
      expect(added).toMatchObject({
        title: "スクワット",
        imageSource: "sample_standing_05",
        description: "椅子に座るようにゆっくり腰を落とします。",
        dosages,
        precautions,
      });
    });

    it("オプション付き追加も 1 件の履歴になり、1 回の undo で取り消せる", () => {
      useEditorStore.getState().addNewItem({
        title: "スクワット",
        imageSource: "sample_standing_05",
        description: "椅子に座るようにゆっくり腰を落とします。",
        dosages: { reps: "10", sets: "2", frequency: "1日2回" },
        precautions: [{ id: "p-1", value: "痛みが出たら中止" }],
      });

      expect(useEditorStore.getState().past).toHaveLength(1);

      useEditorStore.getState().undo();

      expect(useEditorStore.getState().items).toHaveLength(0);
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("dosages・precautions を省略したときは、それらのプロパティを持たないカードが作られる", () => {
      useEditorStore.getState().addNewItem({ imageSource: "img-1" });

      const [added] = useEditorStore.getState().items;
      expect(added).toBeDefined();
      expect(added?.description).toBe("");
      expect(added).not.toHaveProperty("dosages");
      expect(added).not.toHaveProperty("precautions");
    });
  });

  describe("addNewItemsWithImages", () => {
    /** MAX_ITEM_COUNT までの残り枚数を指定して既存カードを並べる */
    const setItemsLeaving = (remaining: number) => {
      const count = MAX_ITEM_COUNT - remaining;
      useEditorStore.setState({
        items: Array.from({ length: count }, (_, i) =>
          createTestItem({ id: `item-${i}`, order: i })
        ),
      });
    };

    it("画像ごとにカードを作り、末尾に追加する", () => {
      const result = useEditorStore
        .getState()
        .addNewItemsWithImages(["img-1", "img-2", "img-3"]);

      expect(result).toStrictEqual({ addedCount: 3, skippedCount: 0 });
      const { items } = useEditorStore.getState();
      expect(items.map((item) => item.imageSource)).toStrictEqual([
        "img-1",
        "img-2",
        "img-3",
      ]);
      expect(
        items.every((item) => item.title === DEFAULT_ITEM_TITLE)
      ).toBeTruthy();
    });

    it("order は既存の枚数から連番になる", () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "1", order: 0 }),
          createTestItem({ id: "2", order: 1 }),
        ],
      });

      useEditorStore.getState().addNewItemsWithImages(["img-1", "img-2"]);

      expect(useEditorStore.getState().items.map((item) => item.order)).toStrictEqual([
        0, 1, 2, 3,
      ]);
    });

    it("追加した最初のカードを選択する", () => {
      useEditorStore.setState({ items: [createTestItem({ id: "existing" })] });

      useEditorStore.getState().addNewItemsWithImages(["img-1", "img-2"]);

      const { items, selectedItemId } = useEditorStore.getState();
      expect(selectedItemId).toBe(items[1]?.id);
    });

    it("上限ちょうどまで追加できる", () => {
      setItemsLeaving(2);

      const result = useEditorStore
        .getState()
        .addNewItemsWithImages(["img-1", "img-2"]);

      expect(result).toStrictEqual({ addedCount: 2, skippedCount: 0 });
      expect(useEditorStore.getState().items).toHaveLength(MAX_ITEM_COUNT);
    });

    it("上限を超える分は追加せず、skippedCount に数える", () => {
      setItemsLeaving(1);

      const result = useEditorStore
        .getState()
        .addNewItemsWithImages(["img-1", "img-2", "img-3"]);

      expect(result).toStrictEqual({ addedCount: 1, skippedCount: 2 });
      const { items } = useEditorStore.getState();
      expect(items).toHaveLength(MAX_ITEM_COUNT);
      expect(items.at(-1)?.imageSource).toBe("img-1");
    });

    it("空きがないときは何も追加せず、履歴も積まない", () => {
      setItemsLeaving(0);

      const result = useEditorStore
        .getState()
        .addNewItemsWithImages(["img-1", "img-2"]);

      expect(result).toStrictEqual({ addedCount: 0, skippedCount: 2 });
      expect(useEditorStore.getState().items).toHaveLength(MAX_ITEM_COUNT);
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("空配列のときは何もしない", () => {
      const result = useEditorStore.getState().addNewItemsWithImages([]);

      expect(result).toStrictEqual({ addedCount: 0, skippedCount: 0 });
      expect(useEditorStore.getState().items).toHaveLength(0);
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("1 件の履歴になり、1 回の undo で全部消える", () => {
      useEditorStore
        .getState()
        .addNewItemsWithImages(["img-1", "img-2", "img-3"]);

      expect(useEditorStore.getState().past).toHaveLength(1);

      useEditorStore.getState().undo();

      expect(useEditorStore.getState().items).toHaveLength(0);
    });
  });

  describe("updateItem", () => {
    it("特定アイテムのプロパティを更新できる", () => {
      useEditorStore.setState({
        items: [createTestItem({ id: "target", title: "元のタイトル" })],
      });

      useEditorStore
        .getState()
        .updateItem("target", { title: "新しいタイトル" });

      expect(useEditorStore.getState().items[0]?.title).toBe("新しいタイトル");
    });

    it("複数のプロパティを同時に更新できる", () => {
      useEditorStore.setState({
        items: [
          createTestItem({
            id: "target",
            title: "元",
            description: "元の説明",
          }),
        ],
      });

      useEditorStore.getState().updateItem("target", {
        title: "新しいタイトル",
        description: "新しい説明",
        imageSource: "img-123",
      });

      const item = useEditorStore.getState().items[0];
      expect(item?.title).toBe("新しいタイトル");
      expect(item?.description).toBe("新しい説明");
      expect(item?.imageSource).toBe("img-123");
    });

    it("存在しないIDの場合は何も変更されない", () => {
      const originalItem = createTestItem({ id: "existing", title: "元" });
      useEditorStore.setState({ items: [originalItem] });

      useEditorStore.getState().updateItem("non-existent", { title: "変更" });

      expect(useEditorStore.getState().items[0]?.title).toBe("元");
    });

    it("他のアイテムに影響しない", () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "1", title: "運動A", order: 0 }),
          createTestItem({ id: "2", title: "運動B", order: 1 }),
        ],
      });

      useEditorStore.getState().updateItem("1", { title: "更新後" });

      expect(useEditorStore.getState().items[0]?.title).toBe("更新後");
      expect(useEditorStore.getState().items[1]?.title).toBe("運動B");
    });
  });

  describe("deleteItem", () => {
    it("アイテムを削除できる", () => {
      useEditorStore.setState({
        items: [createTestItem({ id: "to-delete" })],
      });

      useEditorStore.getState().deleteItem("to-delete");

      expect(useEditorStore.getState().items).toHaveLength(0);
    });

    it("order が再採番される", () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "a", order: 0 }),
          createTestItem({ id: "b", order: 1 }),
          createTestItem({ id: "c", order: 2 }),
        ],
      });

      useEditorStore.getState().deleteItem("b");

      const { items } = useEditorStore.getState();
      expect(items).toHaveLength(2);
      expect(items[0]?.id).toBe("a");
      expect(items[0]?.order).toBe(0);
      expect(items[1]?.id).toBe("c");
      expect(items[1]?.order).toBe(1);
    });

    it("選択中のアイテムを削除すると selectedItemId が null になる", () => {
      useEditorStore.setState({
        items: [createTestItem({ id: "selected" })],
        selectedItemId: "selected",
      });

      useEditorStore.getState().deleteItem("selected");

      expect(useEditorStore.getState().selectedItemId).toBeNull();
    });

    it("選択中でないアイテムを削除しても selectedItemId は変わらない", () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "selected", order: 0 }),
          createTestItem({ id: "other", order: 1 }),
        ],
        selectedItemId: "selected",
      });

      useEditorStore.getState().deleteItem("other");

      expect(useEditorStore.getState().selectedItemId).toBe("selected");
    });

    it("存在しないIDの場合は何も変更されない", () => {
      useEditorStore.setState({
        items: [createTestItem({ id: "existing" })],
      });

      useEditorStore.getState().deleteItem("non-existent");

      expect(useEditorStore.getState().items).toHaveLength(1);
    });
  });

  describe("duplicateItem", () => {
    const source = createTestItem({
      id: "source",
      order: 0,
      title: "スクワット",
      imageSource: "sample_standing_01",
      description: "膝を曲げる",
      dosages: { reps: "10回", sets: "3セット", frequency: "1日2回" },
      precautions: [
        { id: "p1", value: "痛みが出たら中止" },
        { id: "p2", value: "呼吸を止めない" },
      ],
    });

    it("元カードの直後に同じ内容で挿入し、order を連番に振り直す", () => {
      useEditorStore.setState({
        items: [source, createTestItem({ id: "next", order: 1 })],
      });

      const newId = useEditorStore.getState().duplicateItem("source");

      const { items } = useEditorStore.getState();
      expect(items.map((item) => item.id)).toEqual(["source", newId, "next"]);
      expect(items.map((item) => item.order)).toEqual([0, 1, 2]);
      expect(items[1]).toMatchObject({
        title: "スクワット",
        imageSource: "sample_standing_01",
        description: "膝を曲げる",
        dosages: { reps: "10回", sets: "3セット", frequency: "1日2回" },
        precautions: [
          { value: "痛みが出たら中止" },
          { value: "呼吸を止めない" },
        ],
      });
    });

    it("カードと注意点の ID がすべて新しくなり、複製が選択される", () => {
      useEditorStore.setState({ items: [source] });

      const newId = useEditorStore.getState().duplicateItem("source");

      const { items, selectedItemId } = useEditorStore.getState();
      const copy = items[1];
      expect(newId).not.toBeNull();
      expect(newId).not.toBe("source");
      expect(copy?.id).toBe(newId);
      expect(selectedItemId).toBe(newId);
      const copyPrecautionIds = copy?.precautions?.map((p) => p.id) ?? [];
      expect(copyPrecautionIds).toHaveLength(2);
      expect(copyPrecautionIds).not.toContain("p1");
      expect(copyPrecautionIds).not.toContain("p2");
    });

    it("元カードを編集しても複製には影響しない", () => {
      useEditorStore.setState({ items: [source] });
      const newId = useEditorStore.getState().duplicateItem("source");

      useEditorStore.getState().updateItem("source", {
        dosages: { reps: "20回", sets: "3セット", frequency: "1日2回" },
      });

      const copy = useEditorStore
        .getState()
        .items.find((item) => item.id === newId);
      expect(copy?.dosages?.reps).toBe("10回");
      expect(copy?.dosages).not.toBe(source.dosages);
      expect(copy?.precautions).not.toBe(source.precautions);
    });

    it("最大数に達している場合は null を返し、何も変更しない", () => {
      const items = Array.from({ length: MAX_ITEM_COUNT }, (_, i) =>
        createTestItem({ id: `item-${String(i)}`, order: i })
      );
      useEditorStore.setState({ items });

      expect(useEditorStore.getState().duplicateItem("item-0")).toBeNull();
      expect(useEditorStore.getState().items).toBe(items);
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("存在しない ID の場合は null を返す", () => {
      useEditorStore.setState({ items: [source] });

      expect(useEditorStore.getState().duplicateItem("missing")).toBeNull();
      expect(useEditorStore.getState().items).toHaveLength(1);
    });

    it("Undo 1 回で複製前に戻る", () => {
      useEditorStore.setState({ items: [source] });
      useEditorStore.getState().duplicateItem("source");

      useEditorStore.getState().undo();

      expect(useEditorStore.getState().items).toEqual([source]);
      expect(useEditorStore.getState().selectedItemId).toBeNull();
    });
  });

  describe("applyDosagesToAll", () => {
    const dosages = { reps: "10回", sets: "3セット", frequency: "1日2回" };

    it("全カードの用量を上書きし、変わった枚数を返す", () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "a", order: 0, dosages }),
          createTestItem({ id: "b", order: 1 }),
          createTestItem({
            id: "c",
            order: 2,
            dosages: { reps: "5回", sets: "", frequency: "" },
          }),
        ],
      });

      const updatedCount = useEditorStore.getState().applyDosagesToAll(dosages);

      expect(updatedCount).toBe(2);
      const { items } = useEditorStore.getState();
      for (const item of items) {
        expect(item.dosages).toEqual(dosages);
      }
      // カード間で同じオブジェクトを共有しない
      expect(items[1]?.dosages).not.toBe(items[2]?.dosages);
    });

    it("空欄もそのままコピーする", () => {
      const partial = { reps: "10回", sets: "", frequency: "" };
      useEditorStore.setState({
        items: [
          createTestItem({ id: "a", order: 0, dosages: partial }),
          createTestItem({ id: "b", order: 1, dosages }),
        ],
      });

      useEditorStore.getState().applyDosagesToAll(partial);

      expect(useEditorStore.getState().items[1]?.dosages).toEqual(partial);
    });

    it("変わるカードがなければ 0 を返し、履歴を積まない", () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "a", order: 0, dosages }),
          createTestItem({ id: "b", order: 1, dosages: { ...dosages } }),
        ],
      });

      expect(useEditorStore.getState().applyDosagesToAll(dosages)).toBe(0);
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("Undo 1 回で全カードが元に戻る", () => {
      const items = [
        createTestItem({ id: "a", order: 0, dosages }),
        createTestItem({ id: "b", order: 1 }),
        createTestItem({ id: "c", order: 2 }),
      ];
      useEditorStore.setState({ items });
      useEditorStore.getState().applyDosagesToAll(dosages);

      useEditorStore.getState().undo();

      expect(useEditorStore.getState().items).toBe(items);
    });
  });

  describe("appendPrecautionsToAll", () => {
    it("全カードに注意点を追加し、カードごとに別の ID を振る", () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "a", order: 0 }),
          createTestItem({ id: "b", order: 1 }),
        ],
      });

      const result = useEditorStore
        .getState()
        .appendPrecautionsToAll(["痛みが出たら中止"]);

      expect(result).toEqual({ updatedCount: 2, skippedCount: 0 });
      const [a, b] = useEditorStore.getState().items;
      expect(a?.precautions?.map((p) => p.value)).toEqual(["痛みが出たら中止"]);
      expect(b?.precautions?.map((p) => p.value)).toEqual(["痛みが出たら中止"]);
      expect(a?.precautions?.[0]?.id).not.toBe(b?.precautions?.[0]?.id);
    });

    it("同じ文言（前後の空白は無視）と空文字は追加しない", () => {
      useEditorStore.setState({
        items: [
          createTestItem({
            id: "a",
            order: 0,
            precautions: [{ id: "p1", value: " 痛みが出たら中止 " }],
          }),
          createTestItem({ id: "b", order: 1 }),
        ],
      });

      const result = useEditorStore
        .getState()
        .appendPrecautionsToAll(["痛みが出たら中止", "", "   ", "痛みが出たら中止"]);

      expect(result).toEqual({ updatedCount: 1, skippedCount: 0 });
      const [a, b] = useEditorStore.getState().items;
      expect(a?.precautions).toHaveLength(1);
      expect(b?.precautions?.map((p) => p.value)).toEqual(["痛みが出たら中止"]);
    });

    it("上限を超える分は捨て、その件数を返す", () => {
      const existing = ["A", "B", "C", "D"].map((value, i) => ({
        id: `e${String(i)}`,
        value,
      }));
      useEditorStore.setState({
        items: [
          createTestItem({ id: "a", order: 0, precautions: existing }),
          createTestItem({ id: "b", order: 1 }),
        ],
      });

      const result = useEditorStore
        .getState()
        .appendPrecautionsToAll(["X", "Y", "Z"]);

      // a は残り 1 枠なので X だけ入り、Y・Z の 2 件が切り捨て
      expect(result).toEqual({ updatedCount: 2, skippedCount: 2 });
      const [a, b] = useEditorStore.getState().items;
      expect(a?.precautions?.map((p) => p.value)).toEqual([
        "A",
        "B",
        "C",
        "D",
        "X",
      ]);
      expect(b?.precautions?.map((p) => p.value)).toEqual(["X", "Y", "Z"]);
    });

    it("追加するカードがなければ履歴を積まない", () => {
      useEditorStore.setState({
        items: [
          createTestItem({
            id: "a",
            order: 0,
            precautions: [{ id: "p1", value: "痛みが出たら中止" }],
          }),
        ],
      });

      const result = useEditorStore
        .getState()
        .appendPrecautionsToAll(["痛みが出たら中止"]);

      expect(result).toEqual({ updatedCount: 0, skippedCount: 0 });
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("Undo 1 回で全カードが元に戻る", () => {
      const items = [
        createTestItem({ id: "a", order: 0 }),
        createTestItem({ id: "b", order: 1 }),
      ];
      useEditorStore.setState({ items });
      useEditorStore.getState().appendPrecautionsToAll(["痛みが出たら中止"]);

      useEditorStore.getState().undo();

      expect(useEditorStore.getState().items).toBe(items);
    });
  });

  describe("reorderItems", () => {
    it("アイテムを並び替えできる", () => {
      const reorderedItems = [
        createTestItem({ id: "b", order: 0 }),
        createTestItem({ id: "a", order: 1 }),
      ];

      useEditorStore.getState().reorderItems(reorderedItems);

      expect(useEditorStore.getState().items).toEqual(reorderedItems);
    });
  });

  describe("updateSettings", () => {
    it.each([["grid1"], ["grid2"], ["grid3"], ["grid4"]] as const)(
      "layoutType を '%s' に設定できる",
      (layout) => {
        useEditorStore.getState().updateSettings({ layoutType: layout });

        expect(useEditorStore.getState().settings.layoutType).toBe(layout);
      }
    );

    it("指定した項目だけを更新し、他の項目は保つ", () => {
      useEditorStore.getState().updateSettings({ themeColor: "#059669" });

      expect(useEditorStore.getState().settings).toEqual(
        createTestSettings({ themeColor: "#059669" })
      );
    });

    it("複数の項目（用途別プリセット）をまとめて更新し、履歴は 1 件になる", () => {
      useEditorStore.getState().updateSettings({
        textScale: "large",
        showCardNumbers: true,
      });

      const state = useEditorStore.getState();
      expect(state.settings).toMatchObject({
        textScale: "large",
        showCardNumbers: true,
      });
      expect(state.past).toHaveLength(1);
    });

    it("用量ラベルは中身が同じなら、新しいオブジェクトでも履歴を積まない", () => {
      const labels = { reps: "秒数", sets: "左右", frequency: "目安" };
      useEditorStore.getState().updateSettings({ dosageLabels: labels });
      useEditorStore.getState().updateSettings({ dosageLabels: { ...labels } });

      const state = useEditorStore.getState();
      expect(state.settings.dosageLabels).toEqual(labels);
      expect(state.past).toHaveLength(1);
    });

    it("用量ラベルの 1 キーだけが変わっても変更として記録する", () => {
      const labels = { reps: "秒数", sets: "左右", frequency: "目安" };
      useEditorStore.getState().updateSettings({ dosageLabels: labels });
      useEditorStore
        .getState()
        .updateSettings({ dosageLabels: { ...labels, frequency: "強度" } });

      const state = useEditorStore.getState();
      expect(state.settings.dosageLabels.frequency).toBe("強度");
      expect(state.past).toHaveLength(2);
    });

    it("ヘッダーの項目は中身が同じなら、新しいオブジェクトでも履歴を積まない", () => {
      const header = {
        ...DEFAULT_PRINT_STYLE.header,
        dateMode: "blank" as const,
      };
      useEditorStore.getState().updateSettings({ header });
      useEditorStore.getState().updateSettings({ header: { ...header } });

      const state = useEditorStore.getState();
      expect(state.settings.header.dateMode).toBe("blank");
      expect(state.past).toHaveLength(1);
    });

    it("実施チェック表を変更して元に戻せる", () => {
      useEditorStore.getState().updateSettings({ checkTable: "weekly" });
      expect(useEditorStore.getState().settings.checkTable).toBe("weekly");

      useEditorStore.getState().undo();
      expect(useEditorStore.getState().settings.checkTable).toBe("none");
    });
  });

  describe("setSelectedItemId", () => {
    it("アイテムIDを選択状態にできる", () => {
      useEditorStore.getState().setSelectedItemId("item-123");

      expect(useEditorStore.getState().selectedItemId).toBe("item-123");
    });

    it("null を設定して選択解除できる", () => {
      useEditorStore.setState({ selectedItemId: "item-123" });

      useEditorStore.getState().setSelectedItemId(null);

      expect(useEditorStore.getState().selectedItemId).toBeNull();
    });
  });

  describe("rightPanelTab", () => {
    const getTab = () => useEditorStore.getState().rightPanelTab;

    beforeEach(() => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "a", order: 0 }),
          createTestItem({ id: "b", order: 1 }),
        ],
        rightPanelTab: "design",
      });
    });

    it("カードを選ぶと「カードの編集」、選択を外すと「デザイン設定」になる", () => {
      const { setSelectedItemId } = useEditorStore.getState();

      setSelectedItemId("a");
      expect(getTab()).toBe("card");

      setSelectedItemId(null);
      expect(getTab()).toBe("design");
    });

    it("選択中のカードを選び直しても「カードの編集」に戻る", () => {
      const { setSelectedItemId, setRightPanelTab } = useEditorStore.getState();
      setSelectedItemId("a");
      setRightPanelTab("design");

      setSelectedItemId("a");

      expect(getTab()).toBe("card");
    });

    it.each([
      { name: "addNewItem", run: () => useEditorStore.getState().addNewItem() },
      {
        name: "addItem",
        run: () =>
          useEditorStore.getState().addItem(createTestItem({ id: "saved" })),
      },
      {
        name: "addNewItemsWithImages",
        run: () => useEditorStore.getState().addNewItemsWithImages(["img-1"]),
      },
      {
        name: "duplicateItem",
        run: () => useEditorStore.getState().duplicateItem("a"),
      },
    ])("$name でカードが増えると「カードの編集」になる", ({ run }) => {
      run();

      expect(getTab()).toBe("card");
    });

    it("選択中のカードを削除すると「デザイン設定」になり、最後の 1 枚なら「カードの編集」のままになる", () => {
      const { setSelectedItemId, deleteItem } = useEditorStore.getState();

      setSelectedItemId("a");
      deleteItem("a");
      expect(getTab()).toBe("design");

      setSelectedItemId("b");
      deleteItem("b");
      expect(getTab()).toBe("card");
    });

    it("選択していないカードを削除してもタブは変わらない", () => {
      const { setSelectedItemId, deleteItem } = useEditorStore.getState();
      setSelectedItemId("a");

      deleteItem("b");

      expect(getTab()).toBe("card");
    });

    it("setRightPanelTab は選択も履歴も変えない", () => {
      const { setSelectedItemId, setRightPanelTab } = useEditorStore.getState();
      setSelectedItemId("a");

      setRightPanelTab("design");

      expect(getTab()).toBe("design");
      expect(useEditorStore.getState().selectedItemId).toBe("a");
      expect(useEditorStore.getState().past).toHaveLength(0);
    });

    it("Undo / Redo ではタブを変えない（履歴にも含めない）", () => {
      const { setSelectedItemId, setRightPanelTab, updateSettings, addNewItem } =
        useEditorStore.getState();
      setSelectedItemId("a");
      setRightPanelTab("design");
      updateSettings({ layoutType: "grid4" });
      expect(useEditorStore.getState().past[0]).not.toHaveProperty(
        "rightPanelTab"
      );

      useEditorStore.getState().undo();
      expect(getTab()).toBe("design");
      useEditorStore.getState().redo();
      expect(getTab()).toBe("design");

      // 追加の取り消しで選択が外れたときも、タブはそのままにする
      addNewItem();
      useEditorStore.getState().undo();
      expect(useEditorStore.getState().selectedItemId).toBeNull();
      expect(getTab()).toBe("card");
    });

    it("カードのある指導箋を開くと「デザイン設定」、空の指導箋なら「カードの編集」になる", () => {
      const { openProject } = useEditorStore.getState();
      const project = {
        meta: createTestMeta(),
        settings: createTestSettings(),
      };
      useEditorStore.setState({ rightPanelTab: "card" });

      openProject("project-b", {
        ...project,
        items: [createTestItem({ id: "c" })],
      });
      expect(getTab()).toBe("design");

      openProject("project-c", { ...project, items: [] });
      expect(getTab()).toBe("card");
    });
  });

  describe("setProjectTitle", () => {
    it("プロジェクトタイトルを更新できる", () => {
      useEditorStore.getState().setProjectTitle("新しいプロジェクト名");

      expect(useEditorStore.getState().meta.title).toBe("新しいプロジェクト名");
    });

    it("meta の他のプロパティは変更されない", () => {
      const originalMeta = createTestMeta({
        title: "元のタイトル",
        version: "2.0.0",
      });
      useEditorStore.setState({ meta: originalMeta });

      useEditorStore.getState().setProjectTitle("新しいタイトル");

      const { meta } = useEditorStore.getState();
      expect(meta.title).toBe("新しいタイトル");
      expect(meta.version).toBe("2.0.0");
      expect(meta.createdAt).toBe(originalMeta.createdAt);
    });
  });

  describe("deleteProject", () => {
    it("引数を省略すると編集中のプロジェクトをDBから削除する", async () => {
      mockDeleteProject.mockResolvedValue(undefined);

      await useEditorStore.getState().deleteProject();

      expect(mockDeleteProject).toHaveBeenCalledTimes(1);
      expect(mockDeleteProject).toHaveBeenCalledWith("project-a");
    });

    it("残りのプロジェクトがなければ新しい空のプロジェクトを開く", async () => {
      // 状態を変更
      useEditorStore.setState({
        items: [createTestItem()],
        settings: createTestSettings({
          layoutType: "grid3",
          themeColor: "#7c3aed",
        }),
        selectedItemId: "some-id",
      });
      mockDeleteProject.mockResolvedValue(undefined);

      await useEditorStore.getState().deleteProject();

      const state = useEditorStore.getState();
      expect(state.isLoaded).toBeTruthy();
      expect(state.projectId).not.toBe("project-a");
      expect(state.items).toEqual([]);
      expect(state.settings).toEqual({
        layoutType: "grid2",
        themeColor: "#3b82f6",
        ...DEFAULT_PRINT_STYLE,
        textScale: "large",
      });
      expect(state.selectedItemId).toBeNull();
    });
  });

  describe("複数プロジェクト", () => {
    /** 一覧用の概要を作る */
    const createSummary = (id: string, title = id) => ({
      id,
      title,
      updatedAt: new Date("2026-11-26T00:00:00.000Z"),
      cardCount: 1,
      layoutType: "grid2" as const,
    });

    /** オートセーブが動く状態でカードを 1 枚持たせる（2 秒後に保存が予約される） */
    const editCurrentProject = (title: string) => {
      useEditorStore.setState({ isLoaded: true });
      useEditorStore.getState().addNewItem({ title });
    };

    beforeEach(() => {
      // 前のテストで予約されたオートセーブを捨ててから始める（openProject は保留中の保存を破棄する）
      useEditorStore.getState().openProject("project-a", createTestProjectFile());
      useEditorStore.setState(getInitialState());
      vi.clearAllMocks();

      vi.useFakeTimers();
      mockSaveProject.mockResolvedValue(undefined);
      mockDeleteProject.mockResolvedValue(undefined);
      mockApplyImportResult.mockResolvedValue(undefined);
      window.localStorage.clear();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("オートセーブは予約した時点のプロジェクトIDへ保存する", async () => {
      editCurrentProject("A の運動");
      // 保存の予約後に別のプロジェクトへ切り替わっても、保存先は元のまま
      useEditorStore.setState({ projectId: "project-b" });

      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);

      expect(mockSaveProject).toHaveBeenCalledTimes(1);
      expect(mockSaveProject).toHaveBeenCalledWith(
        "project-a",
        expect.objectContaining({
          items: [expect.objectContaining({ title: "A の運動" })],
        })
      );
    });

    it("openProject はプロジェクトIDを切り替え、次回起動時に開くIDを記録し、履歴をクリアする", () => {
      editCurrentProject("A の運動");

      useEditorStore
        .getState()
        .openProject("project-b", createTestProjectFile());

      const state = useEditorStore.getState();
      expect(state.projectId).toBe("project-b");
      expect(state.items).toEqual([]);
      expect(state.past).toEqual([]);
      expect(window.localStorage.getItem(ACTIVE_PROJECT_ID_STORAGE_KEY)).toBe(
        "project-b"
      );
    });

    it("openProject は開いただけでは保存しない（一覧の更新日時を変えない）", async () => {
      useEditorStore.setState({ isLoaded: true });
      useEditorStore
        .getState()
        .openProject("project-b", createTestProjectFile());

      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);

      expect(mockSaveProject).not.toHaveBeenCalled();
    });

    it("switchProject は保留中の編集を元のプロジェクトへ保存してから切り替える", async () => {
      editCurrentProject("A の運動");
      mockLoadProject.mockResolvedValueOnce(
        createTestProjectFile({ items: [createTestItem({ title: "B の運動" })] })
      );

      await useEditorStore.getState().switchProject("project-b");

      // 2 秒待たずに元のプロジェクトへ保存されている
      expect(mockSaveProject).toHaveBeenCalledTimes(1);
      expect(mockSaveProject).toHaveBeenCalledWith(
        "project-a",
        expect.objectContaining({
          items: [expect.objectContaining({ title: "A の運動" })],
        })
      );
      expect(mockSaveProject.mock.invocationCallOrder[0]).toBeLessThan(
        mockLoadProject.mock.invocationCallOrder.at(-1) ?? 0
      );

      const state = useEditorStore.getState();
      expect(state.projectId).toBe("project-b");
      expect(state.items[0]?.title).toBe("B の運動");
      expect(state.isSwitchingProject).toBeFalsy();

      // 切り替え後に古い保存予約が発火して切り替え先を上書きしない
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      expect(mockSaveProject).toHaveBeenCalledTimes(1);
    });

    it("switchProject は切り替え先が見つからなければエラーにし、元のプロジェクトのまま", async () => {
      mockLoadProject.mockResolvedValueOnce(undefined);

      await expect(
        useEditorStore.getState().switchProject("missing")
      ).rejects.toThrow(PROJECT_SWITCH_FAILED_MESSAGE);

      const state = useEditorStore.getState();
      expect(state.projectId).toBe("project-a");
      expect(state.isSwitchingProject).toBeFalsy();
    });

    it("switchProject は編集中と同じIDなら何もしない", async () => {
      await useEditorStore.getState().switchProject("project-a");

      expect(mockLoadProject).not.toHaveBeenCalled();
    });

    it("createProject は保留中の編集を保存してから新しい空のプロジェクトを開く", async () => {
      editCurrentProject("A の運動");

      await useEditorStore.getState().createProject();

      expect(mockSaveProject).toHaveBeenCalledWith(
        "project-a",
        expect.anything()
      );
      const state = useEditorStore.getState();
      expect(state.projectId).not.toBe("project-a");
      expect(state.items).toEqual([]);
      expect(state.settings.textScale).toBe("large");
    });

    it("duplicateProject は編集中のプロジェクトを最新の内容で保存してから複製する（開いているプロジェクトは変えない）", async () => {
      editCurrentProject("A の運動");
      mockDuplicateProject.mockResolvedValueOnce("project-copy");

      const newId = await useEditorStore
        .getState()
        .duplicateProject("project-a");

      expect(newId).toBe("project-copy");
      expect(mockSaveProject).toHaveBeenCalledWith(
        "project-a",
        expect.objectContaining({
          items: [expect.objectContaining({ title: "A の運動" })],
        })
      );
      expect(mockDuplicateProject).toHaveBeenCalledWith("project-a");
      expect(useEditorStore.getState().projectId).toBe("project-a");
    });

    it("deleteProject は編集中以外のプロジェクトならDBから消すだけ", async () => {
      useEditorStore.setState({ items: [createTestItem()] });

      await useEditorStore.getState().deleteProject("project-b");

      expect(mockDeleteProject).toHaveBeenCalledWith("project-b");
      const state = useEditorStore.getState();
      expect(state.projectId).toBe("project-a");
      expect(state.items).toHaveLength(1);
    });

    it("deleteProject は編集中のプロジェクトを消すと残りの最新のプロジェクトを開き、保留中の保存を捨てる", async () => {
      editCurrentProject("A の運動");
      mockListProjects.mockResolvedValueOnce([createSummary("project-b")]);
      mockLoadProject.mockResolvedValueOnce(
        createTestProjectFile({ items: [createTestItem({ title: "B の運動" })] })
      );

      await useEditorStore.getState().deleteProject();

      const state = useEditorStore.getState();
      expect(state.projectId).toBe("project-b");
      expect(state.items[0]?.title).toBe("B の運動");

      // 削除したプロジェクトが保留中の保存で復活しない
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      expect(mockSaveProject).not.toHaveBeenCalled();
    });

    it("openImportResult（new）は新しいIDで保存して開き、元のプロジェクトの編集も保存する", async () => {
      editCurrentProject("A の運動");
      const project = createTestProjectFile({
        items: [createTestItem({ title: "取り込んだ運動" })],
      });

      await useEditorStore
        .getState()
        .openImportResult({ project, images: new Map() }, "new");

      expect(mockSaveProject).toHaveBeenCalledWith(
        "project-a",
        expect.anything()
      );
      const state = useEditorStore.getState();
      expect(state.projectId).not.toBe("project-a");
      expect(mockApplyImportResult).toHaveBeenCalledWith(
        { project, images: new Map() },
        state.projectId
      );
      expect(state.items[0]?.title).toBe("取り込んだ運動");
    });

    it("openImportResult（overwrite）は編集中のプロジェクトIDへ保存して開く", async () => {
      const project = createTestProjectFile({
        items: [createTestItem({ title: "取り込んだ運動" })],
      });

      await useEditorStore
        .getState()
        .openImportResult({ project, images: new Map() }, "overwrite");

      expect(mockApplyImportResult).toHaveBeenCalledWith(
        { project, images: new Map() },
        "project-a"
      );
      const state = useEditorStore.getState();
      expect(state.projectId).toBe("project-a");
      expect(state.items[0]?.title).toBe("取り込んだ運動");
    });

    it("openImportResult は保存に失敗したらストアを変えない", async () => {
      useEditorStore.setState({ items: [createTestItem()] });
      mockApplyImportResult.mockRejectedValueOnce(new Error("保存失敗"));

      await expect(
        useEditorStore
          .getState()
          .openImportResult(
            { project: createTestProjectFile(), images: new Map() },
            "new"
          )
      ).rejects.toThrow("保存失敗");

      const state = useEditorStore.getState();
      expect(state.projectId).toBe("project-a");
      expect(state.items).toHaveLength(1);
      expect(state.isSwitchingProject).toBeFalsy();
    });

    it("処理中に呼ばれた切り替え・作成・インポート・削除は何もせず、false を返す", async () => {
      useEditorStore.setState({ isSwitchingProject: true });
      const { switchProject, createProject, openImportResult, deleteProject } =
        useEditorStore.getState();

      await expect(switchProject("project-b")).resolves.toBeFalsy();
      // 別の指導箋へ切り替えている途中かもしれないため、今と同じ ID でも成功とみなさない
      await expect(switchProject("project-a")).resolves.toBeFalsy();
      await expect(createProject()).resolves.toBeFalsy();
      await expect(
        openImportResult(
          { project: createTestProjectFile(), images: new Map() },
          "new"
        )
      ).resolves.toBeFalsy();
      await expect(deleteProject()).resolves.toBeFalsy();

      expect(mockLoadProject).not.toHaveBeenCalled();
      expect(mockSaveProject).not.toHaveBeenCalled();
      expect(mockApplyImportResult).not.toHaveBeenCalled();
      expect(mockDeleteProject).not.toHaveBeenCalled();
      expect(useEditorStore.getState().projectId).toBe("project-a");
    });

    it("切り替え・作成・インポート・削除は、実行したら true を返す", async () => {
      mockLoadProject.mockResolvedValueOnce(createTestProjectFile());
      const { switchProject, createProject, openImportResult, deleteProject } =
        useEditorStore.getState();

      await expect(switchProject("project-b")).resolves.toBeTruthy();
      // すでに開いている指導箋なら、読み込まなくても成功とみなす
      await expect(switchProject("project-b")).resolves.toBeTruthy();
      await expect(
        openImportResult(
          { project: createTestProjectFile(), images: new Map() },
          "overwrite"
        )
      ).resolves.toBeTruthy();
      await expect(deleteProject("project-c")).resolves.toBeTruthy();
      await expect(deleteProject()).resolves.toBeTruthy();
      await expect(createProject()).resolves.toBeTruthy();
    });
  });

  describe("deleteImageAndClearReferences", () => {
    it("画像を参照するアイテムの imageSource をクリアする", async () => {
      useEditorStore.setState({
        items: [
          createTestItem({ id: "1", imageSource: "img-target", order: 0 }),
          createTestItem({ id: "2", imageSource: "img-other", order: 1 }),
          createTestItem({ id: "3", imageSource: "img-target", order: 2 }),
        ],
      });
      mockDeleteImage.mockResolvedValue(undefined);

      await useEditorStore
        .getState()
        .deleteImageAndClearReferences("img-target");

      const { items } = useEditorStore.getState();
      expect(items[0]?.imageSource).toBe("");
      expect(items[1]?.imageSource).toBe("img-other");
      expect(items[2]?.imageSource).toBe("");
    });

    it("DBから画像を削除する", async () => {
      useEditorStore.setState({ items: [] });
      mockDeleteImage.mockResolvedValue(undefined);

      await useEditorStore.getState().deleteImageAndClearReferences("img-123");

      expect(mockDeleteImage).toHaveBeenCalledWith("img-123");
    });

    it("参照がない場合も正常に完了する", async () => {
      useEditorStore.setState({
        items: [createTestItem({ id: "1", imageSource: "other-img" })],
      });
      mockDeleteImage.mockResolvedValue(undefined);

      await useEditorStore
        .getState()
        .deleteImageAndClearReferences("non-referenced");

      // 既存のアイテムに影響しない
      expect(useEditorStore.getState().items[0]?.imageSource).toBe("other-img");
      // 画像は削除される
      expect(mockDeleteImage).toHaveBeenCalledWith("non-referenced");
    });
  });

  describe("モバイルUI用アクション", () => {
    describe("setMobileImageLibraryOpen", () => {
      it("開く際に targetItemId を設定できる", () => {
        useEditorStore.getState().setMobileImageLibraryOpen(true, "item-123");

        expect(useEditorStore.getState().mobileImageLibraryOpen).toBeTruthy();
        expect(useEditorStore.getState().mobileImageLibraryTargetItemId).toBe(
          "item-123"
        );
      });

      it("閉じる際に targetItemId が null になる", () => {
        useEditorStore.setState({
          mobileImageLibraryOpen: true,
          mobileImageLibraryTargetItemId: "item-123",
        });

        useEditorStore.getState().setMobileImageLibraryOpen(false);

        expect(useEditorStore.getState().mobileImageLibraryOpen).toBeFalsy();
        expect(
          useEditorStore.getState().mobileImageLibraryTargetItemId
        ).toBeNull();
      });

      it("targetItemId なしで開ける", () => {
        useEditorStore.getState().setMobileImageLibraryOpen(true);

        expect(useEditorStore.getState().mobileImageLibraryOpen).toBeTruthy();
        expect(
          useEditorStore.getState().mobileImageLibraryTargetItemId
        ).toBeNull();
      });
    });

    describe("setMobilePropertyPanelOpen", () => {
      it("開閉を設定できる", () => {
        useEditorStore.getState().setMobilePropertyPanelOpen(true);
        expect(useEditorStore.getState().mobilePropertyPanelOpen).toBeTruthy();

        useEditorStore.getState().setMobilePropertyPanelOpen(false);
        expect(useEditorStore.getState().mobilePropertyPanelOpen).toBeFalsy();
      });
    });
  });

  describe("編集履歴（Undo / Redo）", () => {
    /** 現在の items のタイトル一覧 */
    const titles = () => useEditorStore.getState().items.map((i) => i.title);

    beforeEach(() => {
      vi.useFakeTimers();
      useEditorStore.setState({
        items: [
          createTestItem({ id: "a", title: "運動A", order: 0 }),
          createTestItem({ id: "b", title: "運動B", order: 1 }),
        ],
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("updateItem を取り消し・やり直しできる", () => {
      const { updateItem, undo, redo } = useEditorStore.getState();
      updateItem("a", { title: "変更後" });

      undo();
      expect(titles()).toEqual(["運動A", "運動B"]);

      redo();
      expect(titles()).toEqual(["変更後", "運動B"]);
    });

    it("deleteItem を取り消すとカードが戻るが、選択状態には戻らない", () => {
      useEditorStore.setState({ selectedItemId: "a" });
      const { deleteItem, undo } = useEditorStore.getState();
      deleteItem("a");

      undo();

      expect(titles()).toEqual(["運動A", "運動B"]);
      expect(useEditorStore.getState().selectedItemId).toBeNull();
    });

    it("reorderItems を取り消せる", () => {
      const { reorderItems, undo } = useEditorStore.getState();
      reorderItems([
        createTestItem({ id: "b", title: "運動B", order: 0 }),
        createTestItem({ id: "a", title: "運動A", order: 1 }),
      ]);

      undo();

      expect(titles()).toEqual(["運動A", "運動B"]);
    });

    it("updateSettings と setProjectTitle を取り消せる", () => {
      const { updateSettings, setProjectTitle, undo } =
        useEditorStore.getState();
      updateSettings({ layoutType: "grid4" });
      updateSettings({ themeColor: "#059669" });
      setProjectTitle("新しい名前");

      undo();
      expect(useEditorStore.getState().meta.title).toBe("無題の指導箋");
      expect(useEditorStore.getState().settings.themeColor).toBe("#059669");

      undo();
      expect(useEditorStore.getState().settings).toEqual(
        createTestSettings({ layoutType: "grid4" })
      );

      undo();
      expect(useEditorStore.getState().settings.layoutType).toBe("grid2");
    });

    it("同じ mergeKey での連続した設定変更（カラーピッカーのドラッグ等）は 1 件にまとまる", () => {
      const { updateSettings } = useEditorStore.getState();
      const options = { mergeKey: "settings:themeColor" };
      updateSettings({ themeColor: "#111111" }, options);
      updateSettings({ themeColor: "#222222" }, options);
      updateSettings({ themeColor: "#333333" }, options);

      expect(useEditorStore.getState().past).toHaveLength(1);
      useEditorStore.getState().undo();
      expect(useEditorStore.getState().settings.themeColor).toBe("#3b82f6");
    });

    it("画像付きのカード追加は履歴 1 件になる", () => {
      const { addNewItem, undo } = useEditorStore.getState();
      addNewItem({ imageSource: "img-1" });

      expect(useEditorStore.getState().past).toHaveLength(1);
      undo();
      expect(titles()).toEqual(["運動A", "運動B"]);
    });

    it("Redo 後も存在するカードの選択は維持される", () => {
      const { addNewItem, undo, redo } = useEditorStore.getState();
      const newId = addNewItem();
      undo();
      useEditorStore.setState({ selectedItemId: "a" });

      redo();

      expect(useEditorStore.getState().selectedItemId).toBe("a");
      expect(useEditorStore.getState().items.at(-1)?.id).toBe(newId);
    });

    it("Undo 後に追加したカードが消えたら選択が解除される", () => {
      const { addNewItem, undo } = useEditorStore.getState();
      addNewItem();
      expect(useEditorStore.getState().selectedItemId).not.toBeNull();

      undo();

      expect(useEditorStore.getState().selectedItemId).toBeNull();
    });

    it("履歴がないときの undo / redo は何もしない", () => {
      const before = useEditorStore.getState().items;
      const { undo, redo } = useEditorStore.getState();

      undo();
      redo();

      expect(useEditorStore.getState().items).toBe(before);
    });

    it("新しい操作をすると future が消える", () => {
      const { updateItem, undo } = useEditorStore.getState();
      updateItem("a", { title: "1回目" });
      undo();
      expect(useEditorStore.getState().future).toHaveLength(1);

      updateItem("b", { title: "別の操作" });

      expect(useEditorStore.getState().future).toEqual([]);
    });

    it(`${HISTORY_LIMIT} 件を超えると古い履歴から捨てられる`, () => {
      const { updateItem } = useEditorStore.getState();
      for (let i = 1; i <= HISTORY_LIMIT + 5; i++) {
        updateItem("a", { title: `変更${i}` });
      }

      const { past, undo } = useEditorStore.getState();
      expect(past).toHaveLength(HISTORY_LIMIT);

      // 最大まで戻すと、捨てられなかった最古の状態（6回目の変更前 = 変更5）になる
      for (let i = 0; i < HISTORY_LIMIT; i++) undo();
      expect(titles()[0]).toBe("変更5");
    });

    describe("変化のない操作", () => {
      it("同じ値での updateItem は履歴を積まない", () => {
        const { updateItem } = useEditorStore.getState();
        updateItem("a", { title: "運動A" });

        expect(useEditorStore.getState().past).toEqual([]);
      });

      it("同じ値の dosages での updateItem は履歴を積まない", () => {
        const dosages = { reps: "10回", sets: "3セット", frequency: "" };
        useEditorStore.setState({
          items: [createTestItem({ id: "a", dosages })],
        });

        useEditorStore
          .getState()
          .updateItem("a", { dosages: { ...dosages } });

        expect(useEditorStore.getState().past).toEqual([]);
      });

      it("存在しない ID の updateItem / deleteItem は履歴を積まない", () => {
        const { updateItem, deleteItem } = useEditorStore.getState();
        updateItem("missing", { title: "x" });
        deleteItem("missing");

        expect(useEditorStore.getState().past).toEqual([]);
      });

      it("同じ値での updateSettings / setProjectTitle は履歴を積まない", () => {
        const { updateSettings, setProjectTitle } = useEditorStore.getState();
        const before = useEditorStore.getState().settings;
        updateSettings({ layoutType: "grid2" });
        updateSettings({ layoutType: "grid2", themeColor: "#3b82f6" });
        updateSettings({ themeColor: "#3B82F6" });
        updateSettings({});
        setProjectTitle("無題の指導箋");

        expect(useEditorStore.getState().past).toEqual([]);
        // オートセーブを起こさないよう、設定オブジェクトも差し替えない
        expect(useEditorStore.getState().settings).toBe(before);
      });

      it("選択状態の変更は履歴を積まない", () => {
        useEditorStore.getState().setSelectedItemId("a");

        expect(useEditorStore.getState().past).toEqual([]);
      });
    });

    describe("連続入力のマージ", () => {
      it(`同じ mergeKey で ${HISTORY_MERGE_WINDOW_MS}ms 以内の入力は 1 件にまとまる`, () => {
        const { updateItem } = useEditorStore.getState();
        updateItem("a", { title: "運" }, { mergeKey: "a:title" });
        vi.advanceTimersByTime(HISTORY_MERGE_WINDOW_MS);
        updateItem("a", { title: "運動" }, { mergeKey: "a:title" });
        vi.advanceTimersByTime(HISTORY_MERGE_WINDOW_MS);
        updateItem("a", { title: "運動C" }, { mergeKey: "a:title" });

        expect(useEditorStore.getState().past).toHaveLength(1);
        useEditorStore.getState().undo();
        expect(titles()[0]).toBe("運動A");
      });

      it(`${HISTORY_MERGE_WINDOW_MS}ms を超えて間が空くと別の履歴になる`, () => {
        const { updateItem } = useEditorStore.getState();
        updateItem("a", { title: "運" }, { mergeKey: "a:title" });
        vi.advanceTimersByTime(HISTORY_MERGE_WINDOW_MS + 1);
        updateItem("a", { title: "運動" }, { mergeKey: "a:title" });

        expect(useEditorStore.getState().past).toHaveLength(2);
      });

      it("別の mergeKey の入力でマージが切れる", () => {
        const { updateItem } = useEditorStore.getState();
        updateItem("a", { title: "x" }, { mergeKey: "a:title" });
        updateItem("a", { description: "y" }, { mergeKey: "a:description" });
        updateItem("a", { title: "xx" }, { mergeKey: "a:title" });

        expect(useEditorStore.getState().past).toHaveLength(3);
      });

      it("mergeKey なしの操作はマージされない", () => {
        const { updateItem } = useEditorStore.getState();
        updateItem("a", { title: "x" });
        updateItem("a", { title: "xx" });

        expect(useEditorStore.getState().past).toHaveLength(2);
      });

      it("Undo 直後の入力は Undo 前の入力とまとめない", () => {
        const { updateItem, undo } = useEditorStore.getState();
        updateItem("a", { title: "x" }, { mergeKey: "a:title" });
        updateItem("b", { title: "y" }, { mergeKey: "b:title" });
        undo();
        updateItem("a", { title: "xx" }, { mergeKey: "a:title" });

        expect(useEditorStore.getState().past).toHaveLength(2);
      });

      it("マージ中に元の値へ戻すと、変化のない履歴を取り除く", () => {
        const { updateItem } = useEditorStore.getState();
        updateItem("a", { title: "運動A1" }, { mergeKey: "a:title" });
        expect(useEditorStore.getState().past).toHaveLength(1);

        updateItem("a", { title: "運動A" }, { mergeKey: "a:title" });
        expect(useEditorStore.getState().past).toEqual([]);
      });
    });

    describe("履歴のクリア", () => {
      it("initializeFromDB で履歴がクリアされる", () => {
        const { updateItem, undo, initializeFromDB } =
          useEditorStore.getState();
        updateItem("a", { title: "1" });
        updateItem("a", { title: "2" });
        undo();

        initializeFromDB(createTestProjectFile());

        const state = useEditorStore.getState();
        expect(state.past).toEqual([]);
        expect(state.future).toEqual([]);
      });

      it("deleteProject で履歴がクリアされる", async () => {
        mockDeleteProject.mockResolvedValue(undefined);
        useEditorStore.getState().updateItem("a", { title: "1" });

        await useEditorStore.getState().deleteProject();

        expect(useEditorStore.getState().past).toEqual([]);
      });
    });

    it("画像削除は履歴に積まれず、履歴内の同じ画像への参照も消える", async () => {
      mockDeleteImage.mockResolvedValue(undefined);
      const { updateItem, undo, redo } = useEditorStore.getState();
      updateItem("a", { imageSource: "img-target" });
      updateItem("b", { imageSource: "img-target" });
      undo();
      // 現在: a に画像 / past: [初期] / future: [a・b に画像]

      await useEditorStore
        .getState()
        .deleteImageAndClearReferences("img-target");

      const imageSources = () =>
        useEditorStore.getState().items.map((i) => i.imageSource);
      expect(useEditorStore.getState().past).toHaveLength(1);
      expect(imageSources()).toEqual(["", ""]);

      redo();
      expect(imageSources()).toEqual(["", ""]);

      undo();
      undo();
      expect(imageSources()).toEqual(["", ""]);
    });

    it("履歴で参照していない無関係な画像を削除しても、past / future の参照を維持する", async () => {
      mockDeleteImage.mockResolvedValue(undefined);
      const { updateItem, undo } = useEditorStore.getState();
      updateItem("a", { title: "変更1" });
      updateItem("a", { title: "変更2" });
      undo();
      const pastBefore = useEditorStore.getState().past;
      const pastLastBefore = pastBefore.at(-1);
      const futureBefore = useEditorStore.getState().future;

      await useEditorStore
        .getState()
        .deleteImageAndClearReferences("unrelated-image");

      expect(useEditorStore.getState().past).toBe(pastBefore);
      expect(useEditorStore.getState().past.at(-1)).toBe(pastLastBefore);
      expect(useEditorStore.getState().future).toBe(futureBefore);
    });
  });

  describe("flushAutosave", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      mockSaveProject.mockReset();
      mockSaveProject.mockResolvedValue(undefined);
      useEditorStore.getState().openProject("proj-flush", createTestProjectFile());
      mockSaveProject.mockClear();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("保留中のオートセーブを待機時間前に今すぐ保存し、以後のタイマーでは二重保存しない", async () => {
      useEditorStore.getState().setProjectTitle("更新前タイトル");
      expect(mockSaveProject).not.toHaveBeenCalled();

      await useEditorStore.getState().flushAutosave();

      expect(mockSaveProject).toHaveBeenCalledTimes(1);
      expect(mockSaveProject).toHaveBeenCalledWith(
        "proj-flush",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "更新前タイトル" }),
        })
      );

      vi.advanceTimersByTime(AUTOSAVE_DELAY);
      expect(mockSaveProject).toHaveBeenCalledTimes(1);
    });

    it("保存に失敗した場合は reject し、再度の flushAutosave で未保存内容をリトライできる", async () => {
      mockSaveProject
        .mockRejectedValueOnce(new Error("IndexedDB error"))
        .mockResolvedValueOnce(undefined);

      useEditorStore.getState().setProjectTitle("失いたくない編集");

      await expect(useEditorStore.getState().flushAutosave()).rejects.toThrow(
        "IndexedDB error"
      );

      // 2 回目の flushAutosave で失敗分が確実に再保存される
      await expect(
        useEditorStore.getState().flushAutosave()
      ).resolves.toBeUndefined();
      expect(mockSaveProject).toHaveBeenCalledTimes(2);
      expect(mockSaveProject).toHaveBeenLastCalledWith(
        "proj-flush",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "失いたくない編集" }),
        })
      );

      // 成功後は不要な保存が走らない
      await useEditorStore.getState().flushAutosave();
      expect(mockSaveProject).toHaveBeenCalledTimes(2);
    });

    it("保存失敗後に別プロジェクトを開いた場合は、古い失敗分を再保存しない", async () => {
      mockSaveProject.mockRejectedValueOnce(new Error("IndexedDB error"));

      useEditorStore.getState().setProjectTitle("古い編集");
      await expect(useEditorStore.getState().flushAutosave()).rejects.toThrow(
        "IndexedDB error"
      );

      useEditorStore.getState().openProject("proj-other", createTestProjectFile());
      mockSaveProject.mockClear();

      await useEditorStore.getState().flushAutosave();
      expect(mockSaveProject).not.toHaveBeenCalled();
    });

    it("flushRegisteredAutosave から同じ flushAutosave を実行できる", async () => {
      useEditorStore.getState().setProjectTitle("外部から確定");

      await flushRegisteredAutosave();

      expect(mockSaveProject).toHaveBeenCalledTimes(1);
      expect(mockSaveProject).toHaveBeenCalledWith(
        "proj-flush",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "外部から確定" }),
        })
      );
    });
  });

  describe("保存の失敗の記録（isSaveFailed）", () => {
    /** 保存に失敗させ、タイマーからのオートセーブを 1 回走らせる */
    const failAutosaveByTimer = async (title: string) => {
      mockSaveProject.mockRejectedValueOnce(new Error("IndexedDB error"));
      useEditorStore.getState().setProjectTitle(title);
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
    };

    beforeEach(() => {
      vi.useFakeTimers();
      mockSaveProject.mockReset();
      mockSaveProject.mockResolvedValue(undefined);
      useEditorStore.getState().openProject("proj-fail", createTestProjectFile());
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("タイマーからの保存が失敗すると true になる", async () => {
      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();

      expect(isRegisteredSaveFailed()).toBeFalsy();

      await failAutosaveByTimer("保存できない編集");

      expect(mockSaveProject).toHaveBeenCalledTimes(1);
      expect(useEditorStore.getState().isSaveFailed).toBeTruthy();
      // ストアを import できない場所（Desktop 版のレイアウトなど）からも同じ結果が分かる
      expect(isRegisteredSaveFailed()).toBeTruthy();
    });

    it("失敗を記録しただけでは、次の保存を予約しない", async () => {
      await failAutosaveByTimer("保存できない編集");

      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY * 2);

      expect(mockSaveProject).toHaveBeenCalledTimes(1);
    });

    it("次の編集の保存が成功すると false に戻る", async () => {
      await failAutosaveByTimer("保存できない編集");
      expect(useEditorStore.getState().isSaveFailed).toBeTruthy();

      useEditorStore.getState().setProjectTitle("次の編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);

      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
    });

    it("flushAutosave での再試行が失敗したら true のまま、成功すると false に戻る", async () => {
      await failAutosaveByTimer("保存できない編集");

      mockSaveProject.mockRejectedValueOnce(new Error("IndexedDB error"));
      await expect(useEditorStore.getState().flushAutosave()).rejects.toThrow(
        "IndexedDB error"
      );
      expect(useEditorStore.getState().isSaveFailed).toBeTruthy();

      await useEditorStore.getState().flushAutosave();
      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
      expect(mockSaveProject).toHaveBeenLastCalledWith(
        "proj-fail",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "保存できない編集" }),
        })
      );
    });

    it("失敗中に編集中の指導箋を複製すると保存され、false に戻る", async () => {
      await failAutosaveByTimer("保存できない編集");
      expect(useEditorStore.getState().isSaveFailed).toBeTruthy();
      mockDuplicateProject.mockResolvedValueOnce("project-copy");

      await useEditorStore.getState().duplicateProject("proj-fail");

      expect(mockSaveProject).toHaveBeenCalledTimes(2);
      expect(mockSaveProject).toHaveBeenLastCalledWith(
        "proj-fail",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "保存できない編集" }),
        })
      );
      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
    });

    it("複製時の保存も失敗したら複製せず true のまま、次の flushAutosave で保存される", async () => {
      await failAutosaveByTimer("保存できない編集");
      mockSaveProject.mockRejectedValueOnce(new Error("IndexedDB error"));

      await expect(
        useEditorStore.getState().duplicateProject("proj-fail")
      ).rejects.toThrow("IndexedDB error");
      expect(mockDuplicateProject).not.toHaveBeenCalled();
      expect(useEditorStore.getState().isSaveFailed).toBeTruthy();

      await useEditorStore.getState().flushAutosave();
      expect(mockSaveProject).toHaveBeenCalledTimes(3);
      expect(mockSaveProject).toHaveBeenLastCalledWith(
        "proj-fail",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "保存できない編集" }),
        })
      );
      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
    });

    it("失敗中の指導箋の削除にも失敗したら true のまま、次の flushAutosave で保存される", async () => {
      await failAutosaveByTimer("保存できない編集");
      mockDeleteProject.mockRejectedValueOnce(new Error("delete error"));

      await expect(useEditorStore.getState().deleteProject()).rejects.toThrow(
        "delete error"
      );
      expect(useEditorStore.getState().isSaveFailed).toBeTruthy();

      // 削除に失敗しただけでは、自動で保存し直さない
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY * 2);
      expect(mockSaveProject).toHaveBeenCalledTimes(1);

      await useEditorStore.getState().flushAutosave();
      expect(mockSaveProject).toHaveBeenCalledTimes(2);
      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
    });

    it("別の指導箋を開くと、保存・読み込みの失敗はどちらも false に戻る", async () => {
      await failAutosaveByTimer("保存できない編集");
      useEditorStore.setState({ isLoadFailed: true });

      useEditorStore
        .getState()
        .openProject("proj-other", createTestProjectFile());

      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
      expect(useEditorStore.getState().isLoadFailed).toBeFalsy();
    });

    it("別の指導箋へ移った後に届いた前の指導箋の失敗は、今の指導箋の失敗にせず、再保存もしない", async () => {
      let rejectSave: (error: Error) => void = () => undefined;
      mockSaveProject.mockImplementationOnce(
        async () =>
          new Promise<void>((_resolve, reject) => {
            rejectSave = reject;
          })
      );
      useEditorStore.getState().setProjectTitle("保存中の編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);

      useEditorStore
        .getState()
        .openProject("proj-other", createTestProjectFile());
      rejectSave(new Error("IndexedDB error"));
      await vi.advanceTimersByTimeAsync(0);

      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
      await useEditorStore.getState().flushAutosave();
      expect(mockSaveProject).toHaveBeenCalledTimes(1);
    });

    describe("再試行の途中で指導箋を切り替えたとき", () => {
      /** 終わらせ方を後で決められる再試行を始める */
      const startPendingRetry = async () => {
        await failAutosaveByTimer("保存できない編集");
        const settle = {
          resolve: (): void => undefined,
          reject: (_error: Error): void => undefined,
        };
        mockSaveProject.mockImplementationOnce(
          async () =>
            new Promise<void>((resolve, reject) => {
              settle.resolve = resolve;
              settle.reject = reject;
            })
        );
        const retry = useEditorStore.getState().flushAutosave();
        await vi.advanceTimersByTimeAsync(0);
        expect(mockSaveProject).toHaveBeenCalledTimes(2);
        return { retry, settle };
      };

      it("再試行が終わるまで待ってから切り替える", async () => {
        const { retry, settle } = await startPendingRetry();
        mockLoadProject.mockResolvedValueOnce(createTestProjectFile());

        const switching = useEditorStore.getState().switchProject("proj-other");
        await vi.advanceTimersByTimeAsync(0);
        expect(useEditorStore.getState().projectId).toBe("proj-fail");

        settle.resolve();
        await retry;
        await expect(switching).resolves.toBeTruthy();
        expect(useEditorStore.getState().projectId).toBe("proj-other");
        expect(mockSaveProject).toHaveBeenCalledTimes(2);
      });

      it("再試行が失敗し、保存し直しても失敗したら、切り替えずに編集を残す", async () => {
        const { retry, settle } = await startPendingRetry();
        mockSaveProject.mockRejectedValueOnce(new Error("switch error"));

        const results = Promise.allSettled([
          retry,
          useEditorStore.getState().switchProject("proj-other"),
        ]);
        await vi.advanceTimersByTimeAsync(0);
        settle.reject(new Error("retry error"));

        await expect(results).resolves.toEqual([
          { status: "rejected", reason: new Error("retry error") },
          { status: "rejected", reason: new Error("switch error") },
        ]);
        expect(useEditorStore.getState().projectId).toBe("proj-fail");
        expect(useEditorStore.getState().isSaveFailed).toBeTruthy();
      });
    });
  });

  describe("画面を離れるときの保存と確認", () => {
    /** 画面の表示状態を変えて visibilitychange を送る */
    const changeVisibility = (state: DocumentVisibilityState) => {
      vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
      document.dispatchEvent(new Event("visibilitychange"));
    };

    /** 閉じる・再読み込みの操作を送り、確認が出るかを返す */
    const requestUnload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    /** 次の saveProject を、呼び出し側が終わらせるまで書き込み中のままにする */
    const holdNextSave = () => {
      const held = {
        resolve: (): void => undefined,
        reject: (_error: Error): void => undefined,
      };
      mockSaveProject.mockImplementationOnce(
        async () =>
          new Promise<void>((resolve, reject) => {
            held.resolve = resolve;
            held.reject = reject;
          })
      );
      return held;
    };

    beforeEach(() => {
      vi.useFakeTimers();
      mockSaveProject.mockReset();
      mockSaveProject.mockResolvedValue(undefined);
      // 未保存の控えはモジュールの変数なので、指導箋を開き直して前のテストの分を消す
      useEditorStore
        .getState()
        .openProject("proj-leave", createTestProjectFile());
    });

    afterEach(() => {
      // 未保存の控えを後のテストへ残さない
      useEditorStore
        .getState()
        .openProject("proj-leave", createTestProjectFile());
      vi.restoreAllMocks();
      vi.useRealTimers();
    });

    it("編集直後に画面が隠れたら、待ち時間を待たずに保存する", async () => {
      useEditorStore.getState().setProjectTitle("直前の編集");

      changeVisibility("hidden");
      await vi.advanceTimersByTimeAsync(0);

      expect(mockSaveProject).toHaveBeenCalledExactlyOnceWith(
        "proj-leave",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "直前の編集" }),
        })
      );
    });

    it("画面が表示されたときは保存しない", async () => {
      useEditorStore.getState().setProjectTitle("直前の編集");

      changeVisibility("visible");
      await vi.advanceTimersByTimeAsync(0);

      expect(mockSaveProject).not.toHaveBeenCalled();
    });

    it("編集直後に閉じようとしたら、すぐ保存を始めて確認を出す", async () => {
      useEditorStore.getState().setProjectTitle("直前の編集");

      expect(requestUnload()).toBeTruthy();
      await vi.advanceTimersByTimeAsync(0);

      expect(mockSaveProject).toHaveBeenCalledTimes(1);
      // 確認の間に保存が済めば、次は引き止めない
      expect(requestUnload()).toBeFalsy();
    });

    it("保存が済んだ後は確認を出さない", async () => {
      useEditorStore.getState().setProjectTitle("保存される編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      expect(mockSaveProject).toHaveBeenCalledTimes(1);

      expect(requestUnload()).toBeFalsy();
    });

    it("指導箋を開いただけなら確認を出さない", () => {
      expect(requestUnload()).toBeFalsy();
    });

    it("保存に失敗していれば確認を出し、保存し直している間も未保存とみなす", async () => {
      mockSaveProject.mockRejectedValueOnce(new Error("IndexedDB error"));
      useEditorStore.getState().setProjectTitle("保存できない編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      const retry = holdNextSave();

      expect(requestUnload()).toBeTruthy();
      await vi.advanceTimersByTimeAsync(0);
      expect(mockSaveProject).toHaveBeenCalledTimes(2);
      expect(requestUnload()).toBeTruthy();

      retry.resolve();
      await vi.advanceTimersByTimeAsync(0);
      expect(requestUnload()).toBeFalsy();
    });

    it("書き込み中に次の編集が入ったら、前の書き込みが終わっても未保存のままにする", async () => {
      const firstSave = holdNextSave();
      useEditorStore.getState().setProjectTitle("前の編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      useEditorStore.getState().setProjectTitle("次の編集");

      firstSave.resolve();
      await vi.advanceTimersByTimeAsync(0);

      expect(mockSaveProject).toHaveBeenCalledTimes(1);
      expect(requestUnload()).toBeTruthy();
    });

    it("後の編集を保存した後で前の書き込みが失敗しても、保存済みのままにし、古い内容を保存し直さない", async () => {
      const firstSave = holdNextSave();
      useEditorStore.getState().setProjectTitle("前の編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      useEditorStore.getState().setProjectTitle("次の編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      expect(mockSaveProject).toHaveBeenCalledTimes(2);

      firstSave.reject(new Error("IndexedDB error"));
      await vi.advanceTimersByTimeAsync(0);

      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
      expect(requestUnload()).toBeFalsy();
      await useEditorStore.getState().flushAutosave();
      expect(mockSaveProject).toHaveBeenCalledTimes(2);
    });

    it("後の編集の保存に失敗した後で前の書き込みが成功しても、失敗したままにする", async () => {
      const firstSave = holdNextSave();
      useEditorStore.getState().setProjectTitle("前の編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      mockSaveProject.mockRejectedValueOnce(new Error("IndexedDB error"));
      useEditorStore.getState().setProjectTitle("次の編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      expect(useEditorStore.getState().isSaveFailed).toBeTruthy();

      firstSave.resolve();
      await vi.advanceTimersByTimeAsync(0);

      expect(useEditorStore.getState().isSaveFailed).toBeTruthy();
      expect(requestUnload()).toBeTruthy();
    });

    it("別のタブが編集中なら確認を出さない", () => {
      useEditorStore.getState().setProjectTitle("このタブからは保存できない編集");
      useEditorStore.setState({ editLock: "held-elsewhere" });

      expect(requestUnload()).toBeFalsy();
    });

    it("ロックの判定中に編集し、別のタブが編集中と決まったら確認を出さない", () => {
      let settleLock: (status: "acquired" | "held-elsewhere") => void = () =>
        undefined;
      mockAcquireProjectLock.mockImplementationOnce((_projectId, onSettled) => {
        settleLock = onSettled;
        return "checking";
      });
      useEditorStore
        .getState()
        .openProject("proj-leave", createTestProjectFile());
      useEditorStore.getState().setProjectTitle("判定中の編集");

      settleLock("held-elsewhere");

      expect(requestUnload()).toBeFalsy();
    });

    it("複製の保存が終わる前に閉じようとしたら確認を出す", async () => {
      const save = holdNextSave();
      mockDuplicateProject.mockResolvedValueOnce("project-copy");
      const duplicating = useEditorStore
        .getState()
        .duplicateProject("proj-leave");
      await vi.advanceTimersByTimeAsync(0);

      expect(requestUnload()).toBeTruthy();

      save.resolve();
      await duplicating;
      expect(requestUnload()).toBeFalsy();
    });

    it("編集直後の削除に失敗したら未保存のままにし、保存を予約し直す", async () => {
      useEditorStore.getState().setProjectTitle("直前の編集");
      mockDeleteProject.mockRejectedValueOnce(new Error("delete error"));

      await expect(useEditorStore.getState().deleteProject()).rejects.toThrow(
        "delete error"
      );
      expect(mockSaveProject).not.toHaveBeenCalled();

      expect(useEditorStore.getState().isSaveFailed).toBeFalsy();
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);

      expect(mockSaveProject).toHaveBeenCalledExactlyOnceWith(
        "proj-leave",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "直前の編集" }),
        })
      );
      expect(requestUnload()).toBeFalsy();
    });

    it("削除に失敗した後で前の書き込みが終わっても、その後の編集を保存の対象から外さない", async () => {
      const firstSave = holdNextSave();
      useEditorStore.getState().setProjectTitle("前の編集");
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      useEditorStore.getState().setProjectTitle("次の編集");
      mockDeleteProject.mockRejectedValueOnce(new Error("delete error"));
      await expect(useEditorStore.getState().deleteProject()).rejects.toThrow(
        "delete error"
      );

      firstSave.resolve();
      await vi.advanceTimersByTimeAsync(0);
      await useEditorStore.getState().flushAutosave();

      expect(mockSaveProject).toHaveBeenCalledTimes(2);
      expect(mockSaveProject).toHaveBeenLastCalledWith(
        "proj-leave",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "次の編集" }),
        })
      );
    });

    it("編集がなければ、削除に失敗しても確認を出さない", async () => {
      mockDeleteProject.mockRejectedValueOnce(new Error("delete error"));

      await expect(useEditorStore.getState().deleteProject()).rejects.toThrow(
        "delete error"
      );

      expect(requestUnload()).toBeFalsy();
    });
  });

  describe("stateToProjectFile", () => {
    it("状態からProjectFile形式に変換できる", () => {
      const state = {
        isLoaded: true,
        meta: createTestMeta({ title: "テスト" }),
        items: [createTestItem({ id: "1", title: "運動A" })],
        settings: createTestSettings({
          layoutType: "grid3",
          themeColor: "#ff0000",
        }),
        selectedItemId: null,
        mobileImageLibraryOpen: false,
        mobilePropertyPanelOpen: false,
        mobileImageLibraryTargetItemId: null,
      };

      const projectFile = stateToProjectFile(state);

      expect(projectFile.meta).toEqual(state.meta);
      expect(projectFile.settings.layoutType).toBe("grid3");
      expect(projectFile.settings.themeColor).toBe("#ff0000");
      expect(projectFile.items).toEqual(state.items);
    });

    it("UI状態（selectedItemId等）は含まれない", () => {
      const state = {
        isLoaded: true,
        meta: createTestMeta(),
        items: [],
        settings: createTestSettings(),
        selectedItemId: "some-id",
        mobileImageLibraryOpen: true,
        mobilePropertyPanelOpen: true,
        mobileImageLibraryTargetItemId: "target-id",
      };

      const projectFile = stateToProjectFile(state);

      // ProjectFile には UI 状態のプロパティが含まれないことを確認
      expect(projectFile).not.toHaveProperty("selectedItemId");
      expect(projectFile).not.toHaveProperty("mobileImageLibraryOpen");
      expect(projectFile).not.toHaveProperty("mobilePropertyPanelOpen");
      expect(projectFile).not.toHaveProperty("mobileImageLibraryTargetItemId");
      expect(projectFile).not.toHaveProperty("isLoaded");
    });
  });

  describe("restoreBackup", () => {
    const dummyBackup = {
      manifest: {
        format: "rehab-grid-backup" as const,
        schemaVersion: 1 as const,
        appVersion: "1.3.3",
        exportedAt: "2026-11-26T00:00:00.000Z",
        projects: [],
        userTemplates: [],
        exerciseCards: [],
        customSnippets: [],
        images: [],
      },
      images: new Map(),
      unusedImagePaths: new Set<string>(),
      counts: {
        projects: 1,
        userTemplates: 0,
        exerciseCards: 0,
        customSnippets: 0,
        unusedImages: 0,
        totalImages: 0,
      },
    };
    const selection = {
      projects: true,
      userTemplates: false,
      exerciseCards: false,
      customSnippets: false,
      unusedImages: false,
    };

    it("merge モードでは編集中プロジェクトを維持したまま DB へマージする", async () => {
      const summary = {
        projects: 1,
        userTemplates: 0,
        exerciseCards: 0,
        customSnippets: 0,
        skippedSnippets: 0,
        images: 0,
      };
      mockApplyBackupToDB.mockResolvedValueOnce({
        summary,
        latestProjectId: "restored-1",
      });

      const result = await useEditorStore
        .getState()
        .restoreBackup(dummyBackup, selection, "merge");

      expect(result).toEqual(summary);
      expect(mockApplyBackupToDB).toHaveBeenCalledWith(
        dummyBackup,
        selection,
        "merge"
      );
      expect(useEditorStore.getState().projectId).toBe("project-a");
    });

    it("replace モードでは復元後の最新プロジェクトを開き、0件なら空の新規プロジェクトを開く", async () => {
      const restoredProject = createTestProjectFile({
        meta: createTestMeta({ title: "復元した最新指導箋" }),
      });
      mockApplyBackupToDB.mockResolvedValueOnce({
        summary: {
          projects: 1,
          userTemplates: 0,
          exerciseCards: 0,
          customSnippets: 0,
          skippedSnippets: 0,
          images: 0,
        },
        latestProjectId: "restored-latest",
      });
      mockLoadProject.mockResolvedValueOnce(restoredProject);

      await useEditorStore
        .getState()
        .restoreBackup(dummyBackup, selection, "replace");

      expect(useEditorStore.getState().projectId).toBe("restored-latest");
      expect(useEditorStore.getState().meta.title).toBe("復元した最新指導箋");

      // 復元プロジェクトが 0 件なら新しい空プロジェクトを開く
      mockApplyBackupToDB.mockResolvedValueOnce({
        summary: {
          projects: 0,
          userTemplates: 1,
          exerciseCards: 0,
          customSnippets: 0,
          skippedSnippets: 0,
          images: 0,
        },
        latestProjectId: undefined,
      });

      await useEditorStore
        .getState()
        .restoreBackup(dummyBackup, selection, "replace");

      expect(useEditorStore.getState().projectId).not.toBe("restored-latest");
      expect(useEditorStore.getState().items).toHaveLength(0);
    });

    it("replace モードでは置換前に未保存の編集を確定するため、置換失敗時も編集が失われない", async () => {
      useEditorStore.setState({
        ...getInitialState(),
        isLoaded: true,
        projectId: "project-editing",
      });
      // 未保存の編集を起こす（デバウンス待ち）
      useEditorStore.getState().setProjectTitle("未保存のタイトル");
      mockSaveProject.mockClear();
      mockApplyBackupToDB.mockRejectedValueOnce(new Error("容量不足"));

      await expect(
        useEditorStore
          .getState()
          .restoreBackup(dummyBackup, selection, "replace")
      ).rejects.toThrow("容量不足");

      // 置換前に saveProject が実行されて未保存の編集が保護されている
      expect(mockSaveProject).toHaveBeenCalledWith(
        "project-editing",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "未保存のタイトル" }),
        })
      );
      expect(useEditorStore.getState().projectId).toBe("project-editing");
    });

    it("別のタブが指導箋を編集中なら、replace は何も変えずに断る", async () => {
      mockListProjectIdsHeldElsewhere.mockResolvedValueOnce(["project-b"]);

      await expect(
        useEditorStore
          .getState()
          .restoreBackup(dummyBackup, selection, "replace")
      ).rejects.toThrow(BACKUP_REPLACE_LOCKED_MESSAGE);

      expect(mockApplyBackupToDB).not.toHaveBeenCalled();
      const state = useEditorStore.getState();
      expect(state.projectId).toBe("project-a");
      expect(state.isSwitchingProject).toBeFalsy();
    });

    it("merge は既存の指導箋を書き換えないため、ほかのタブが編集中かを確認せずに実行する", async () => {
      mockApplyBackupToDB.mockResolvedValueOnce({
        summary: undefined,
        latestProjectId: undefined,
      });

      await useEditorStore
        .getState()
        .restoreBackup(dummyBackup, selection, "merge");

      expect(mockListProjectIdsHeldElsewhere).not.toHaveBeenCalled();
      expect(mockApplyBackupToDB).toHaveBeenCalledWith(
        dummyBackup,
        selection,
        "merge"
      );
    });
  });

  describe("編集ロック（複数タブ）", () => {
    /** acquireProjectLock に渡された「判定が終わったとき」のコールバック */
    let settleLock: (status: "acquired" | "held-elsewhere") => void;
    /** waitUntilLockSettled が返す Promise を解決する */
    let resolveSettled: () => void;

    /** 次の acquireProjectLock を「判定中」にする（settleLock で結果を返す） */
    const holdLockCheck = () => {
      mockAcquireProjectLock.mockImplementationOnce(
        (_projectId: string, onSettled: typeof settleLock) => {
          settleLock = onSettled;
          return "checking";
        }
      );
      mockWaitUntilLockSettled.mockImplementationOnce(
        async () =>
          new Promise<void>((resolve) => {
            resolveSettled = resolve;
          })
      );
    };

    /** 別のタブが編集中の指導箋 project-a を開いた状態にする */
    const openHeldElsewhere = (data = createTestProjectFile()) => {
      mockAcquireProjectLock.mockReturnValueOnce("checking");
      useEditorStore.getState().openProject("project-a", data);
      useEditorStore.setState({ editLock: "held-elsewhere" });
    };

    beforeEach(() => {
      vi.useFakeTimers();
      mockSaveProject.mockResolvedValue(undefined);
      mockDuplicateProject.mockResolvedValue("project-copy");
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("openProject はロックの即時の状態を入れ、判定が終わったら結果に置き換える", () => {
      holdLockCheck();
      useEditorStore.getState().openProject("project-a", createTestProjectFile());

      expect(mockAcquireProjectLock).toHaveBeenCalledWith(
        "project-a",
        expect.any(Function)
      );
      expect(useEditorStore.getState().editLock).toBe("checking");

      settleLock("held-elsewhere");
      expect(useEditorStore.getState().editLock).toBe("held-elsewhere");
    });

    it("別のタブが編集中なら、カードの追加・編集・タイトル変更で状態が変わらず、戻り値も未実行を示す", () => {
      openHeldElsewhere(
        createTestProjectFile({ items: [createTestItem({ id: "item-1" })] })
      );
      const before = useEditorStore.getState();

      expect(useEditorStore.getState().addNewItem({ title: "追加" })).toBeNull();
      expect(
        useEditorStore.getState().addItem(createTestItem({ id: "item-2" }))
      ).toBeNull();
      expect(useEditorStore.getState().duplicateItem("item-1")).toBeNull();
      expect(
        useEditorStore.getState().addNewItemsWithImages(["img-1", "img-2"])
      ).toEqual({ addedCount: 0, skippedCount: 2 });
      expect(
        useEditorStore
          .getState()
          .applyDosagesToAll({ reps: "10回", sets: "3セット", frequency: "毎日" })
      ).toBe(0);
      expect(
        useEditorStore.getState().appendPrecautionsToAll(["無理をしない"])
      ).toEqual({ updatedCount: 0, skippedCount: 0 });
      useEditorStore.getState().updateItem("item-1", { title: "変更" });
      useEditorStore.getState().setProjectTitle("新しいタイトル");

      const after = useEditorStore.getState();
      expect(after.items).toBe(before.items);
      expect(after.meta).toBe(before.meta);
      expect(after.past).toHaveLength(0);
    });

    it("別のタブが編集中なら、Undo / Redo で状態が変わらない", () => {
      const pastSnapshot = {
        meta: createTestMeta({ title: "過去" }),
        items: [],
        settings: createTestSettings(),
      };
      openHeldElsewhere();
      useEditorStore.setState({ past: [pastSnapshot], future: [pastSnapshot] });
      const before = useEditorStore.getState();

      useEditorStore.getState().undo();
      useEditorStore.getState().redo();

      const after = useEditorStore.getState();
      expect(after.meta).toBe(before.meta);
      expect(after.past).toBe(before.past);
      expect(after.future).toBe(before.future);
    });

    it("別のタブが編集中なら、予約されたオートセーブも DB に書き込まず、flushAutosave も成功で終わる", async () => {
      openHeldElsewhere();
      // 編集操作以外（画像の削除など）で状態が変わった場合も書き込まない
      useEditorStore.setState({ items: [createTestItem()] });

      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      await expect(
        useEditorStore.getState().flushAutosave()
      ).resolves.toBeUndefined();

      expect(mockSaveProject).not.toHaveBeenCalled();
    });

    it.each([
      ["acquired", 1],
      ["held-elsewhere", 0],
    ] as const)(
      "判定中に予約された保存は判定の完了を待ち、結果が %s なら %i 回書き込む",
      async (status, saveCount) => {
        holdLockCheck();
        useEditorStore.getState().openProject("project-a", createTestProjectFile());
        useEditorStore.getState().setProjectTitle("判定中の編集");

        await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
        expect(mockSaveProject).not.toHaveBeenCalled();

        settleLock(status);
        resolveSettled();
        await vi.advanceTimersByTimeAsync(0);

        expect(mockSaveProject).toHaveBeenCalledTimes(saveCount);
      }
    );

    it("判定中に予約された保存の待機中に別の指導箋へ移ったら、ロック未確定の指導箋へ書き込まない", async () => {
      holdLockCheck();
      useEditorStore.getState().openProject("project-a", createTestProjectFile());
      useEditorStore.getState().setProjectTitle("判定中の編集");

      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      expect(mockSaveProject).not.toHaveBeenCalled();

      // 判定が終わる前に別の指導箋へ切り替わる
      useEditorStore.getState().openProject("project-b", createTestProjectFile());
      resolveSettled();
      await vi.advanceTimersByTimeAsync(0);

      expect(mockSaveProject).not.toHaveBeenCalled();
    });

    it("別のタブが編集中の指導箋への上書きインポートは断り、DB を上書きしない", async () => {
      openHeldElsewhere();

      await expect(
        useEditorStore
          .getState()
          .openImportResult(
            { project: createTestProjectFile(), images: new Map() },
            "overwrite"
          )
      ).rejects.toThrow(PROJECT_OVERWRITE_LOCKED_MESSAGE);

      expect(mockApplyImportResult).not.toHaveBeenCalled();
    });

    it("別のタブが編集中の指導箋は削除を断り、保留中の保存も捨てない", async () => {
      // オートセーブは初期読み込みの完了後にだけ予約される
      useEditorStore.setState({ isLoaded: true });
      useEditorStore.getState().setProjectTitle("未保存のタイトル");
      mockListProjectIdsHeldElsewhere.mockResolvedValueOnce(["project-a"]);

      await expect(useEditorStore.getState().deleteProject()).rejects.toThrow(
        PROJECT_DELETE_LOCKED_MESSAGE
      );

      expect(mockDeleteProject).not.toHaveBeenCalled();
      expect(useEditorStore.getState().projectId).toBe("project-a");

      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
      expect(mockSaveProject).toHaveBeenCalledWith(
        "project-a",
        expect.objectContaining({
          meta: expect.objectContaining({ title: "未保存のタイトル" }),
        })
      );
    });

    it("別のタブが編集しているのが違う指導箋なら、削除できる", async () => {
      mockListProjectIdsHeldElsewhere.mockResolvedValueOnce(["project-b"]);

      await useEditorStore.getState().deleteProject("project-c");

      expect(mockDeleteProject).toHaveBeenCalledWith("project-c");
    });

    it("別のタブが編集中の指導箋を複製するときは、古い内容で上書きせず DB の内容を複製する", async () => {
      openHeldElsewhere();

      await useEditorStore.getState().duplicateProject("project-a");

      expect(mockSaveProject).not.toHaveBeenCalled();
      expect(mockDuplicateProject).toHaveBeenCalledWith("project-a");
    });

    describe("retryEditLock", () => {
      it("ロックが取れたら DB から読み直して開き、true を返す", async () => {
        openHeldElsewhere(
          createTestProjectFile({ meta: createTestMeta({ title: "古い内容" }) })
        );
        holdLockCheck();
        mockLoadProject.mockResolvedValueOnce(
          createTestProjectFile({
            meta: createTestMeta({ title: "相手が保存した内容" }),
          })
        );
        // 開き直すときは同じ ID のロックを持っているので、即座に acquired が返る
        mockAcquireProjectLock.mockReturnValueOnce("acquired");

        const promise = useEditorStore.getState().retryEditLock();
        settleLock("acquired");
        resolveSettled();

        await expect(promise).resolves.toBeTruthy();
        expect(mockLoadProject).toHaveBeenCalledWith("project-a");
        const state = useEditorStore.getState();
        expect(state.projectId).toBe("project-a");
        expect(state.meta.title).toBe("相手が保存した内容");
        expect(state.editLock).toBe("acquired");
      });

      it("まだ別のタブが編集中なら false を返し、読み直さない", async () => {
        openHeldElsewhere();
        holdLockCheck();

        const promise = useEditorStore.getState().retryEditLock();
        settleLock("held-elsewhere");
        resolveSettled();

        await expect(promise).resolves.toBeFalsy();
        expect(mockLoadProject).not.toHaveBeenCalled();
        expect(useEditorStore.getState().editLock).toBe("held-elsewhere");
      });

      it("止まっている間に指導箋が削除されていたら、残りのうち最新の指導箋を開く", async () => {
        openHeldElsewhere();
        mockAcquireProjectLock.mockReturnValueOnce("acquired");
        mockLoadProject
          .mockResolvedValueOnce(undefined)
          .mockResolvedValueOnce(
            createTestProjectFile({ meta: createTestMeta({ title: "最新" }) })
          );
        mockListProjects.mockResolvedValueOnce([
          {
            id: "project-latest",
            title: "最新",
            updatedAt: new Date(),
            cardCount: 0,
            layoutType: "grid2",
          },
        ]);

        await expect(
          useEditorStore.getState().retryEditLock()
        ).resolves.toBeTruthy();

        const state = useEditorStore.getState();
        expect(state.projectId).toBe("project-latest");
        expect(state.meta.title).toBe("最新");
      });

      it("ロック取得後に DB の読み込みが失敗したら、取ったロックを手放してエラーを返す", async () => {
        openHeldElsewhere();
        holdLockCheck();
        mockLoadProject.mockRejectedValueOnce(new Error("読み込み失敗"));

        const promise = useEditorStore.getState().retryEditLock();
        settleLock("acquired");
        resolveSettled();

        await expect(promise).rejects.toThrow("読み込み失敗");
        expect(mockReleaseProjectLock).toHaveBeenCalledOnce();
        expect(useEditorStore.getState().editLock).toBe("held-elsewhere");
      });
    });
  });
});
