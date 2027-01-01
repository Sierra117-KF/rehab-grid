/**
 * ImageLibraryPanel コンポーネントのユニットテスト
 *
 * 画像ライブラリパネルの振る舞いをユーザー視点でテストする
 *
 * @remarks
 * - dnd-kit モックは tests/setup.jsdom.ts でグローバルに登録済み
 * - next/image モックは共通モックファイルを使用
 */
import {
  BUTTON_ADD_CARD,
  BUTTON_CANCEL,
  BUTTON_DELETE,
  createDeleteAllLabel,
  createImagesUsedInOtherProjectsWarning,
  createSelectedImagesDeleteLabel,
  IMAGE_DELETE_DESCRIPTION,
  IMAGE_DELETE_TITLE,
  IMAGE_DRAG_TYPE,
  IMAGE_LIBRARY_BULK_DELETE,
  IMAGE_LIBRARY_BULK_DELETE_END,
  IMAGE_LIBRARY_CATEGORY_LABEL,
  IMAGE_LIBRARY_CLICK_INSTRUCTION,
  IMAGE_LIBRARY_DROP_INSTRUCTION,
  IMAGE_LIBRARY_IMPORTED_LABEL,
  IMAGE_LIBRARY_NO_MATCHES,
  IMAGE_LIBRARY_SEARCH_CLEAR,
  IMAGE_LIBRARY_SEARCH_LABEL,
  IMAGE_LIBRARY_UPLOADING,
  IMAGE_LIBRARY_VIEW_GRID,
  IMAGE_LIBRARY_VIEW_LIST,
  IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY,
  IMAGE_USED_IN_OTHER_PROJECTS_WARNING,
  SAMPLE_IMAGES,
} from "@rehab-grid/core/lib/constants";
import { ImageLibraryPanel } from "@rehab-grid/ui/components/editor/ImageLibraryPanel";
import type * as ImageListRowModule from "@rehab-grid/ui/components/editor/ImageLibraryPanel/ImageListRow";
import type * as ThumbnailCardModule from "@rehab-grid/ui/components/editor/ImageLibraryPanel/ThumbnailCard";
import { ThumbnailGrid } from "@rehab-grid/ui/components/editor/ImageLibraryPanel/ThumbnailGrid";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// next/imageモック（動的インポートでホイスト問題を回避）
vi.mock("next/image", async () => {
  const { mockNextImage } = await import("@/tests/mocks/next-image");
  return mockNextImage;
});

// useLiveQueryモック
const { mockUseLiveQuery } = vi.hoisted(() => ({
  mockUseLiveQuery: vi.fn(),
}));
vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: mockUseLiveQuery,
}));

// useImageUploadモック（動的に状態を変更可能）
const { mockUploadImages, mockClearError, mockUseImageUpload } = vi.hoisted(
  () => ({
    mockUploadImages: vi.fn(),
    mockClearError: vi.fn(),
    mockUseImageUpload: vi.fn(),
  })
);
vi.mock("@/hooks/useImageUpload", () => ({
  useImageUpload: mockUseImageUpload,
}));

// useObjectUrlsモック
const { mockUseObjectUrls } = vi.hoisted(() => ({
  mockUseObjectUrls: vi.fn(() => new Map<string, string>()),
}));
vi.mock("@/hooks/useObjectUrls", () => ({
  useObjectUrls: mockUseObjectUrls,
}));

// useEditorStoreモック
const { mockDeleteImageAndClearReferences } = vi.hoisted(() => ({
  mockDeleteImageAndClearReferences: vi.fn(),
}));
vi.mock("@/lib/store/useEditorStore", () => ({
  useEditorStore: (selector: (state: unknown) => unknown) =>
    selector({
      deleteImageAndClearReferences: mockDeleteImageAndClearReferences,
    }),
}));

// sonnerモック
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// 1 件分の描画を画像IDで記録する（実物のコンポーネントをそのまま描画する）
const { mockItemRender } = vi.hoisted(() => ({
  mockItemRender: vi.fn<(imageId: string) => void>(),
}));
vi.mock(
  "@rehab-grid/ui/components/editor/ImageLibraryPanel/ThumbnailCard",
  async (importOriginal) => {
    const { ThumbnailCard } =
      await importOriginal<typeof ThumbnailCardModule>();
    return {
      ThumbnailCard: (props: Parameters<typeof ThumbnailCard>[0]) => {
        mockItemRender(props.image.id);
        return ThumbnailCard(props);
      },
    };
  }
);
vi.mock(
  "@rehab-grid/ui/components/editor/ImageLibraryPanel/ImageListRow",
  async (importOriginal) => {
    const { ImageListRow } = await importOriginal<typeof ImageListRowModule>();
    return {
      ImageListRow: (props: Parameters<typeof ImageListRow>[0]) => {
        mockItemRender(props.image.id);
        return ImageListRow(props);
      },
    };
  }
);

/**
 * テスト用の画像データを生成
 */
function createTestImage(
  overrides: Partial<{ id: string; fileName: string }> = {}
) {
  return {
    id: "test-image-1",
    blob: new Blob(["test"], { type: "image/png" }),
    createdAt: new Date(),
    fileName: "test_image",
    ...overrides,
  };
}

/**
 * ImageLibraryPanel セットアップヘルパー
 */
type SetupOptions = {
  images?: ReturnType<typeof createTestImage>[];
  /** 他の指導箋で使われている画像ID（collectReferencedImageIds の結果） */
  otherProjectImageIds?: string[];
  isUploading?: boolean;
  error?: string | null;
};

/**
 * ImageLibraryPanel セットアップヘルパー
 */
function setupImageLibraryPanel(
  props: Partial<{
    onAddCard: () => void;
    canAddCard: boolean;
    onImageSelect: (imageId: string) => void;
    isMobile: boolean;
  }> = {},
  options: SetupOptions = {}
) {
  const {
    images,
    otherProjectImageIds = [],
    isUploading = false,
    error = null,
  } = options;

  // デフォルトのモック戻り値を設定
  // 画像一覧は依存配列なし、他の指導箋の参照は [projectId] を依存配列に持つ
  // 他の指導箋の参照は、オートセーブでの再実行と同じく毎回新しい配列を返す
  mockUseLiveQuery.mockImplementation(
    (_query: unknown, deps: unknown[] = []) =>
      deps.length === 0 ? images : [...otherProjectImageIds]
  );
  mockUseObjectUrls.mockReturnValue(
    new Map(
      images?.map((img) => [img.id, `blob:http://localhost/${img.id}`]) ?? []
    )
  );
  mockUseImageUpload.mockReturnValue({
    uploadImages: mockUploadImages,
    isUploading,
    error,
    clearError: mockClearError,
  });

  const defaultProps = {
    onAddCard: vi.fn(),
    canAddCard: true,
    onImageSelect: vi.fn(),
    isMobile: false,
    ...props,
  };

  const { rerender, unmount } = render(<ImageLibraryPanel {...defaultProps} />);
  return {
    ...defaultProps,
    unmount,
    /** 一部の props だけを変えて再描画する */
    rerenderPanel: (nextProps: Partial<typeof defaultProps>) => {
      rerender(<ImageLibraryPanel {...defaultProps} {...nextProps} />);
    },
  };
}

describe("ImageLibraryPanel", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("初期表示", () => {
    it("カード追加ボタンが表示される", () => {
      setupImageLibraryPanel();

      expect(
        screen.getByRole("button", { name: BUTTON_ADD_CARD })
      ).toBeInTheDocument();
    });

    it("ドロップゾーンが表示される", () => {
      setupImageLibraryPanel();

      expect(
        screen.getByText(IMAGE_LIBRARY_DROP_INSTRUCTION)
      ).toBeInTheDocument();
      expect(
        screen.getByText(IMAGE_LIBRARY_CLICK_INSTRUCTION)
      ).toBeInTheDocument();
    });

    it("取り込み画像がない場合、サンプル画像が表示される", () => {
      // images: [] は IndexedDB の取り込み画像が空の状態
      // SAMPLE_IMAGES はデフォルトで表示されるため、プレースホルダーではなくサンプル画像が表示される
      setupImageLibraryPanel({}, { images: [] });

      // サンプル画像がすべて表示されることを確認
      // 各サンプル画像は fileName を alt 属性として持つ
      const images = screen.getAllByRole("img");
      expect(images).toHaveLength(SAMPLE_IMAGES.length);
    });
  });

  describe("カード追加機能", () => {
    it("カード追加ボタンクリックでonAddCardが呼ばれる", async () => {
      const user = userEvent.setup();
      const props = setupImageLibraryPanel();

      await user.click(screen.getByRole("button", { name: BUTTON_ADD_CARD }));

      expect(props.onAddCard).toHaveBeenCalledTimes(1);
    });

    it("canAddCard=false のときボタンが無効になる", () => {
      setupImageLibraryPanel({ canAddCard: false });

      expect(
        screen.getByRole("button", { name: BUTTON_ADD_CARD })
      ).toBeDisabled();
    });
  });

  describe("画像表示", () => {
    it("画像があるときサムネイルが表示される", () => {
      const testImage = createTestImage({
        id: "img-1",
        fileName: "exercise_01",
      });
      setupImageLibraryPanel({}, { images: [testImage] });

      // 画像は fileName を alt 属性として持つ
      const image = screen.getByAltText("exercise_01");
      expect(image).toBeInTheDocument();
    });

    it("複数画像が正しく表示される", () => {
      const images = [
        createTestImage({ id: "img-1", fileName: "exercise_01" }),
        createTestImage({ id: "img-2", fileName: "exercise_02" }),
        createTestImage({ id: "img-3", fileName: "exercise_03" }),
      ];
      setupImageLibraryPanel({}, { images });

      // 各画像の alt 属性（ファイル名）で存在を確認
      expect(screen.getByAltText("exercise_01")).toBeInTheDocument();
      expect(screen.getByAltText("exercise_02")).toBeInTheDocument();
      expect(screen.getByAltText("exercise_03")).toBeInTheDocument();
    });

    it("ファイル名がalt属性に設定される", () => {
      const testImage = createTestImage({
        id: "img-1",
        fileName: "standing_squat",
      });
      setupImageLibraryPanel({}, { images: [testImage] });

      // 画像要素の alt 属性にファイル名が設定される
      const image = screen.getByAltText("standing_squat");
      expect(image).toBeInTheDocument();
    });
  });

  describe("アップロード状態", () => {
    it("アップロード中に『アップロード中...』が表示される", () => {
      setupImageLibraryPanel({}, { isUploading: true });

      expect(screen.getByText(IMAGE_LIBRARY_UPLOADING)).toBeInTheDocument();
    });
  });

  describe("エラー表示", () => {
    it("エラー時にエラーメッセージが表示される", () => {
      const errorMessage = "ファイルサイズが大きすぎます";
      setupImageLibraryPanel({}, { error: errorMessage });

      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  describe("フィルター機能", () => {
    it("フィルターコンボボックスが名前付きで表示される", () => {
      setupImageLibraryPanel();

      // フィルタードロップダウンが存在する
      const filterTrigger = screen.getByRole("combobox", {
        name: IMAGE_LIBRARY_CATEGORY_LABEL,
      });
      expect(filterTrigger).toBeInTheDocument();
    });

    // Note: Radix UIのSelectはjsdom環境でPortalが正しく動作しないため、
    // フィルターの選択動作はブラウザテストまたはE2Eで検証する
  });

  describe("まとめて削除モード", () => {
    it("「まとめて削除」ボタンでモード切り替え", async () => {
      const user = userEvent.setup();
      const images = [createTestImage({ id: "img-1" })];
      setupImageLibraryPanel({}, { images });

      // まとめて削除ボタンをクリック
      const bulkDeleteButton = screen.getByRole("button", {
        name: IMAGE_LIBRARY_BULK_DELETE,
      });
      await user.click(bulkDeleteButton);

      // モード切り替え後のUIを確認
      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE_END })
      ).toBeInTheDocument();
    });

    it("画像がない場合、まとめて削除ボタンが無効になる", () => {
      setupImageLibraryPanel({}, { images: [] });

      const bulkDeleteButton = screen.getByRole("button", {
        name: IMAGE_LIBRARY_BULK_DELETE,
      });
      expect(bulkDeleteButton).toBeDisabled();
    });

    it("「まとめて削除を終わる」でモード終了", async () => {
      const user = userEvent.setup();
      const images = [createTestImage({ id: "img-1" })];
      setupImageLibraryPanel({}, { images });

      // まとめて削除モードに入る
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      );

      // モードを終了
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE_END })
      );

      // 元の状態に戻る
      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      ).toBeInTheDocument();
    });

    it("選択画像がない場合、選択削除ボタンが無効になる", async () => {
      const user = userEvent.setup();
      const images = [createTestImage({ id: "img-1" })];
      setupImageLibraryPanel({}, { images });

      // まとめて削除モードに入る
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      );

      // 「選択した画像を削除（0件）」ボタンを確認
      const deleteSelectedButton = screen.getByRole("button", {
        name: /選択した画像を削除/,
      });
      expect(deleteSelectedButton).toBeDisabled();
    });
  });

  describe("個別削除", () => {
    it("サムネイル内の削除ボタンから確認ダイアログを経て画像を削除できる", async () => {
      const user = userEvent.setup();
      const images = [createTestImage({ id: "img-1", fileName: "test_image" })];
      setupImageLibraryPanel({}, { images });

      // 画像が表示されていることを確認
      expect(screen.getByAltText("test_image")).toBeInTheDocument();

      // サムネイルカード内の削除ボタンを取得
      const deleteButton = screen.getByRole("button", { name: /画像を削除/i });
      await user.click(deleteButton);

      // 確認ダイアログが表示される
      expect(screen.getByText(IMAGE_DELETE_TITLE)).toBeInTheDocument();
      expect(screen.getByText(IMAGE_DELETE_DESCRIPTION)).toBeInTheDocument();

      // 削除を実行
      const confirmDeleteButton = screen.getByRole("button", {
        name: BUTTON_DELETE,
      });
      await user.click(confirmDeleteButton);

      // ストアの削除関数が呼ばれることを確認
      expect(mockDeleteImageAndClearReferences).toHaveBeenCalledWith("img-1");
    });

    it("他の指導箋で使われている画像は、確認ダイアログで警告を出す", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        {
          images: [createTestImage({ id: "img-1" })],
          otherProjectImageIds: ["img-1"],
        }
      );

      await user.click(screen.getByRole("button", { name: /画像を削除/i }));

      expect(
        screen.getByText(IMAGE_USED_IN_OTHER_PROJECTS_WARNING)
      ).toBeInTheDocument();
    });

    it("他の指導箋で使われていない画像には警告を出さない", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        {
          images: [createTestImage({ id: "img-1" })],
          otherProjectImageIds: ["img-other"],
        }
      );

      await user.click(screen.getByRole("button", { name: /画像を削除/i }));

      expect(
        screen.queryByText(IMAGE_USED_IN_OTHER_PROJECTS_WARNING)
      ).not.toBeInTheDocument();
    });
  });

  describe("他の指導箋で使われている画像のまとめて削除", () => {
    const importedImages = [
      createTestImage({ id: "img-1", fileName: "knee_exercise" }),
      createTestImage({ id: "img-2", fileName: "shoulder_exercise" }),
    ];

    it("選択した画像のうち他の指導箋で使われている件数を警告する", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        { images: importedImages, otherProjectImageIds: ["img-1"] }
      );

      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      );
      await user.click(screen.getByAltText("knee_exercise"));
      await user.click(screen.getByAltText("shoulder_exercise"));
      await user.click(
        screen.getByRole("button", { name: /選択した画像を削除/ })
      );

      expect(
        screen.getByText(createImagesUsedInOtherProjectsWarning(1))
      ).toBeInTheDocument();
    });

    it("表示中の画像を削除するときも他の指導箋で使われている件数を警告する", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        { images: importedImages, otherProjectImageIds: ["img-1", "img-2"] }
      );

      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      );
      await user.click(
        screen.getByRole("button", { name: createDeleteAllLabel(2, true) })
      );

      expect(
        screen.getByText(createImagesUsedInOtherProjectsWarning(2))
      ).toBeInTheDocument();
    });
  });

  describe("ドロップゾーン操作", () => {
    it("ドロップゾーンがtabIndex=0を持ちキーボード操作可能", () => {
      setupImageLibraryPanel();

      // ドロップゾーンはrole=buttonでフォーカス可能
      const dropzone = screen.getByRole("button", {
        name: /ドラッグ＆ドロップ/i,
      });
      expect(dropzone).toHaveAttribute("tabIndex", "0");
    });
  });

  describe("サンプル画像", () => {
    it("サンプル画像には削除ボタンが表示されない", () => {
      // images: [] はサンプル画像のみ表示される状態
      setupImageLibraryPanel({}, { images: [] });

      // 削除ボタンが存在しないことを確認
      expect(
        screen.queryByRole("button", { name: /画像を削除/i })
      ).not.toBeInTheDocument();
    });

    it("一覧には元画像ではなく軽量サムネイルを読み込む", () => {
      setupImageLibraryPanel({}, { images: [] });

      // 先頭は SAMPLE_IMAGES の先頭（lying_01）
      const [firstImage] = screen.getAllByRole("img");
      expect(firstImage).toHaveAttribute(
        "src",
        "/images/samples/thumbs/lying_01_hip-up.webp"
      );
    });

    it("取り込み画像には削除ボタンが表示される", () => {
      const testImage = createTestImage({ id: "img-1", fileName: "test_image" });
      setupImageLibraryPanel({}, { images: [testImage] });

      // 削除ボタンが存在することを確認
      expect(
        screen.getByRole("button", { name: /画像を削除/i })
      ).toBeInTheDocument();
    });

    it.each([
      ["デスクトップ", false],
      ["モバイル", true],
    ])(
      "%sのサムネイル表示で、取り込み画像だけに「取込」のラベルが付く",
      (_label, isMobile) => {
        const images = [
          createTestImage({ id: "img-1", fileName: "test_image_1" }),
          createTestImage({ id: "img-2", fileName: "test_image_2" }),
        ];
        setupImageLibraryPanel({ isMobile }, { images });

        // サンプル画像も並んでいるため、ラベルの数が取り込み画像の枚数と同じになる
        expect(screen.getAllByText(IMAGE_LIBRARY_IMPORTED_LABEL)).toHaveLength(
          images.length
        );
      }
    );
  });

  describe("並び順", () => {
    // useLiveQuery は createdAt の降順（新しい順）で返すため、モックもその順で渡す
    const importedImages = [
      createTestImage({ id: "img-new", fileName: "newer_photo" }),
      createTestImage({ id: "img-old", fileName: "older_photo" }),
    ];

    it("サムネイル表示では取り込み画像（新しい順）がサンプル画像より先に並ぶ", () => {
      setupImageLibraryPanel({}, { images: importedImages });

      const images = screen.getAllByRole("img");
      expect(images).toHaveLength(SAMPLE_IMAGES.length + 2);
      expect(images[0]).toHaveAttribute("alt", "newer_photo");
      expect(images[1]).toHaveAttribute("alt", "older_photo");
      expect(images[2]).toHaveAttribute(
        "src",
        "/images/samples/thumbs/lying_01_hip-up.webp"
      );
    });

    it("運動名の一覧表示でも取り込み画像（新しい順）がサンプル画像より先に並ぶ", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: importedImages });

      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_LIST })
      );

      const rows = screen.getAllByRole("listitem");
      expect(rows).toHaveLength(SAMPLE_IMAGES.length + 2);
      expect(rows[0]).toHaveTextContent("newer_photo");
      expect(rows[1]).toHaveTextContent("older_photo");
      expect(rows[2]).toHaveTextContent("ヒップアップ");
      expect(rows[2]).not.toHaveTextContent(IMAGE_LIBRARY_IMPORTED_LABEL);
    });
  });

  describe("モバイルモード", () => {
    it("isMobile=true の場合、カード追加ボタンが表示されない", () => {
      setupImageLibraryPanel({ isMobile: true, canAddCard: true });

      expect(
        screen.queryByRole("button", { name: BUTTON_ADD_CARD })
      ).not.toBeInTheDocument();
    });

    it("isMobile=true の場合、ドロップゾーンの代わりにモバイルボタンが表示される", () => {
      setupImageLibraryPanel({ isMobile: true });

      // ドロップゾーンが表示されないことを確認
      expect(
        screen.queryByRole("button", { name: /ドラッグ＆ドロップ/i })
      ).not.toBeInTheDocument();
    });

    it("モバイルでサムネイルをクリックするとonImageSelectが呼ばれる", async () => {
      const user = userEvent.setup();
      const testImage = createTestImage({ id: "img-1", fileName: "test_image" });
      const props = setupImageLibraryPanel({ isMobile: true }, { images: [testImage] });

      // サムネイル画像をクリック
      const thumbnail = screen.getByAltText("test_image");
      await user.click(thumbnail);

      expect(props.onImageSelect).toHaveBeenCalledWith("img-1");
    });

    it("モバイルでも検索欄が表示される", () => {
      setupImageLibraryPanel({ isMobile: true });

      expect(
        screen.getByRole("textbox", { name: IMAGE_LIBRARY_SEARCH_LABEL })
      ).toBeInTheDocument();
    });
  });

  describe("キーワード検索", () => {
    /** 検索欄に入力する */
    async function search(
      user: ReturnType<typeof userEvent.setup>,
      query: string
    ) {
      await user.type(
        screen.getByRole("textbox", { name: IMAGE_LIBRARY_SEARCH_LABEL }),
        query
      );
    }

    it("ひらがなでカタカナの運動名のサンプル画像に絞り込める", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await search(user, "すくわっと");

      // サンプル画像は今後も増えるため、件数固定ではなく
      // 「スクワットを含む画像だけが絞り込まれる」ことを検証する
      const altTexts = screen
        .getAllByRole("img")
        .map((img) => img.getAttribute("alt") ?? "");
      expect(altTexts).toContain("standing_05_スクワット");
      expect(altTexts.filter((alt) => !alt.includes("スクワット"))).toEqual([]);
      expect(
        screen.queryByAltText("lying_02_足上げ（SLR）")
      ).not.toBeInTheDocument();
    });

    it("小文字の英字で「足上げ（SLR）」がヒットする", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await search(user, "slr");

      expect(screen.getAllByRole("img")).toHaveLength(1);
      expect(screen.getByAltText("lying_02_足上げ（SLR）")).toBeInTheDocument();
    });

    it("空白区切りの複数語はすべてを含む画像だけに絞り込む", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await search(user, "股関節 伸展");

      // サンプル画像は今後も増えるため、件数や一覧の完全一致ではなく
      // 「すべての語を含むものだけが残る」という振る舞いを検証する
      const altTexts = screen
        .getAllByRole("img")
        .map((img) => img.getAttribute("alt") ?? "");
      expect(altTexts).toContain("lying_05_股関節伸展");
      expect(
        altTexts.filter(
          (alt) => !(alt.includes("股関節") && alt.includes("伸展"))
        )
      ).toEqual([]);
      // 片方の語しか含まない画像は除外される
      expect(
        screen.queryByAltText("lying_04_股関節外転")
      ).not.toBeInTheDocument();
    });

    it("取り込み画像もファイル名で検索できる", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        {
          images: [
            createTestImage({ id: "img-1", fileName: "knee_exercise.png" }),
            createTestImage({ id: "img-2", fileName: "shoulder_exercise.png" }),
          ],
        }
      );

      await search(user, "knee");

      expect(screen.getAllByRole("img")).toHaveLength(1);
      expect(screen.getByAltText("knee_exercise.png")).toBeInTheDocument();
    });

    it("該当する画像がないとき「該当なし」を表示する", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await search(user, "存在しない運動");

      expect(screen.queryAllByRole("img")).toHaveLength(0);
      expect(screen.getByText(IMAGE_LIBRARY_NO_MATCHES)).toBeInTheDocument();
    });

    it("クリアボタンで検索語が消え、全画像の表示に戻る", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await search(user, "すくわっと");
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_SEARCH_CLEAR })
      );

      expect(
        screen.getByRole("textbox", { name: IMAGE_LIBRARY_SEARCH_LABEL })
      ).toHaveValue("");
      expect(screen.getAllByRole("img")).toHaveLength(SAMPLE_IMAGES.length);
      expect(
        screen.queryByRole("button", { name: IMAGE_LIBRARY_SEARCH_CLEAR })
      ).not.toBeInTheDocument();
    });

    describe("まとめて削除モードとの併用", () => {
      const importedImages = [
        createTestImage({ id: "img-1", fileName: "knee_exercise.png" }),
        createTestImage({ id: "img-2", fileName: "shoulder_exercise.png" }),
      ];

      it("検索結果の取り込み画像だけが「表示中の画像を削除」の対象になる", async () => {
        const user = userEvent.setup();
        setupImageLibraryPanel({}, { images: importedImages });

        await user.click(
          screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
        );
        await search(user, "knee");

        expect(
          screen.getByRole("button", { name: createDeleteAllLabel(1, true) })
        ).toBeEnabled();
      });

      it("検索結果が 0 件のとき「表示中の画像を削除」を押せない", async () => {
        const user = userEvent.setup();
        setupImageLibraryPanel({}, { images: importedImages });

        await user.click(
          screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
        );
        await search(user, "存在しない");

        expect(
          screen.getByRole("button", { name: createDeleteAllLabel(0, true) })
        ).toBeDisabled();
      });

      it("検索語を変えると画像の選択が解除される", async () => {
        const user = userEvent.setup();
        setupImageLibraryPanel({}, { images: importedImages });

        await user.click(
          screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
        );
        await user.click(screen.getByAltText("shoulder_exercise.png"));
        expect(
          screen.getByRole("button", {
            name: createSelectedImagesDeleteLabel(1),
          })
        ).toBeEnabled();

        // 選択した「shoulder」が非表示になる検索語に変える
        await search(user, "knee");

        expect(
          screen.getByRole("button", {
            name: createSelectedImagesDeleteLabel(0),
          })
        ).toBeDisabled();
      });
    });
  });

  describe("サムネイルのクリック", () => {
    it("デスクトップの通常モードではクリックしても何もしない（配置は D&D で行う）", async () => {
      const user = userEvent.setup();
      const props = setupImageLibraryPanel(
        {},
        { images: [createTestImage({ id: "img-1", fileName: "test_image" })] }
      );

      await user.click(screen.getByAltText("test_image"));

      expect(props.onImageSelect).not.toHaveBeenCalled();
      expect(props.onAddCard).not.toHaveBeenCalled();
    });

    it("まとめて削除モード中はクリックで選択を切り替える", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        { images: [createTestImage({ id: "img-1", fileName: "test_image" })] }
      );

      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      );
      await user.click(screen.getByAltText("test_image"));

      expect(
        screen.getByRole("button", { name: createSelectedImagesDeleteLabel(1) })
      ).toBeEnabled();
    });

    it.each([
      { buttonName: BUTTON_DELETE, label: "削除" },
      { buttonName: BUTTON_CANCEL, label: "キャンセル" },
    ])(
      "モバイルで削除確認ダイアログの $label を押しても画像は反映されない",
      async ({ buttonName }) => {
        const user = userEvent.setup();
        const props = setupImageLibraryPanel(
          { isMobile: true },
          { images: [createTestImage({ id: "img-1", fileName: "test_image" })] }
        );

        await user.click(screen.getByRole("button", { name: /画像を削除/i }));
        await user.click(screen.getByRole("button", { name: buttonName }));

        expect(props.onImageSelect).not.toHaveBeenCalled();
      }
    );
  });

  describe.each([
    { viewName: "サムネイル", viewButton: IMAGE_LIBRARY_VIEW_GRID },
    { viewName: "運動名の一覧", viewButton: IMAGE_LIBRARY_VIEW_LIST },
  ])("キーボードでの選択（$viewName）", ({ viewButton }) => {
    const images = [createTestImage({ id: "img-1", fileName: "knee.png" })];

    /** 画像を選ぶボタン（中身の拡張子や「取込」を含まない表示名で探す） */
    function getSelectButton() {
      return screen.getByRole("button", { name: /knee$/ });
    }

    it("まとめて削除モードでは Enter で選択、Space で解除でき、状態を aria-pressed で伝える", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images });
      await user.click(screen.getByRole("button", { name: viewButton }));
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      );
      expect(getSelectButton()).toHaveAttribute("aria-pressed", "false");

      getSelectButton().focus();
      await user.keyboard("{Enter}");

      expect(getSelectButton()).toHaveAttribute("aria-pressed", "true");
      expect(getSelectButton()).toHaveFocus();
      expect(
        screen.getByRole("button", { name: createSelectedImagesDeleteLabel(1) })
      ).toBeEnabled();

      await user.keyboard(" ");

      expect(getSelectButton()).toHaveAttribute("aria-pressed", "false");
      expect(
        screen.getByRole("button", { name: createSelectedImagesDeleteLabel(0) })
      ).toBeDisabled();
    });

    it("モバイルでは Enter で画像を反映し、選択状態のないボタンとして伝える", async () => {
      const user = userEvent.setup();
      const props = setupImageLibraryPanel({ isMobile: true }, { images });
      await user.click(screen.getByRole("button", { name: viewButton }));

      expect(getSelectButton()).not.toHaveAttribute("aria-pressed");
      getSelectButton().focus();
      await user.keyboard("{Enter}");

      expect(props.onImageSelect).toHaveBeenCalledExactlyOnceWith("img-1");
    });

    it.each([
      { buttonName: BUTTON_DELETE, key: "{Enter}" },
      { buttonName: BUTTON_CANCEL, key: " " },
    ])(
      "モバイルで削除確認ダイアログの $buttonName をキーで押しても画像は反映されない",
      async ({ buttonName, key }) => {
        const user = userEvent.setup();
        const props = setupImageLibraryPanel({ isMobile: true }, { images });
        await user.click(screen.getByRole("button", { name: viewButton }));

        // 削除ボタンは選択ボタンの中に入れ子にしない
        expect(
          within(getSelectButton()).queryByRole("button")
        ).not.toBeInTheDocument();
        screen.getByRole("button", { name: IMAGE_DELETE_TITLE }).focus();
        await user.keyboard("{Enter}");
        screen.getByRole("button", { name: buttonName }).focus();
        await user.keyboard(key);

        expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
        expect(props.onImageSelect).not.toHaveBeenCalled();
      }
    );

    it("デスクトップの通常モードでは選択ボタンを出さず、ドラッグだけを受け付ける", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images });
      await user.click(screen.getByRole("button", { name: viewButton }));

      expect(
        screen.queryByRole("button", { name: /knee$/ })
      ).not.toBeInTheDocument();
    });
  });

  describe("表示切り替え（サムネイル / 運動名の一覧）", () => {
    /** 運動名の一覧表示に切り替える */
    async function switchToListView(user: ReturnType<typeof userEvent.setup>) {
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_LIST })
      );
    }

    /** 運動名から一覧の行（listitem）を取得する */
    function getListRow(exerciseName: string) {
      const row = screen
        .getAllByRole("listitem")
        .find((item) => within(item).queryByText(exerciseName));
      if (!row) throw new Error(`「${exerciseName}」の行が見つからない`);
      return row;
    }

    it("初期表示はサムネイルで、サムネイルボタンが押下状態になる", () => {
      setupImageLibraryPanel({}, { images: [] });

      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_GRID })
      ).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_LIST })
      ).toHaveAttribute("aria-pressed", "false");
      expect(screen.getAllByRole("img")).toHaveLength(SAMPLE_IMAGES.length);
    });

    it("一覧に切り替えると画像の代わりに運動名が表示される", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await switchToListView(user);

      expect(screen.queryAllByRole("img")).toHaveLength(0);
      expect(screen.getAllByRole("listitem")).toHaveLength(SAMPLE_IMAGES.length);
      expect(screen.getByText("スクワット")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_LIST })
      ).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_GRID })
      ).toHaveAttribute("aria-pressed", "false");
    });

    it("サムネイルに戻すと画像の表示に戻る", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await switchToListView(user);
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_GRID })
      );

      expect(screen.getAllByRole("img")).toHaveLength(SAMPLE_IMAGES.length);
      expect(screen.queryByText("スクワット")).not.toBeInTheDocument();
    });

    it.each([
      { exerciseName: "スクワット", postureLabel: "立位" },
      { exerciseName: "股関節屈曲", postureLabel: "座位" },
      { exerciseName: "足上げ（SLR）", postureLabel: "臥位" },
    ])(
      "サンプル画像 $exerciseName の行に姿勢ラベル $postureLabel が付く",
      async ({ exerciseName, postureLabel }) => {
        const user = userEvent.setup();
        setupImageLibraryPanel({}, { images: [] });

        await switchToListView(user);

        expect(
          within(getListRow(exerciseName)).getByText(postureLabel)
        ).toBeInTheDocument();
      }
    );

    it("取り込み画像は「取込」、姿勢の接頭辞が付いた取り込み画像は姿勢ラベルで表示される", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        {
          images: [
            createTestImage({ id: "img-1", fileName: "knee_exercise.png" }),
            createTestImage({
              id: "img-2",
              fileName: "standing_自作スクワット.png",
            }),
          ],
        }
      );

      await switchToListView(user);

      expect(
        within(getListRow("knee_exercise")).getByText(
          IMAGE_LIBRARY_IMPORTED_LABEL
        )
      ).toBeInTheDocument();
      expect(
        within(getListRow("自作スクワット")).getByText("立位")
      ).toBeInTheDocument();
    });

    it("一覧表示でも検索で絞り込める", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await switchToListView(user);
      await user.type(
        screen.getByRole("textbox", { name: IMAGE_LIBRARY_SEARCH_LABEL }),
        "すくわっと"
      );

      expect(screen.getByText("スクワット")).toBeInTheDocument();
      expect(screen.queryByText("足上げ（SLR）")).not.toBeInTheDocument();
    });

    it("一覧表示で該当する画像がないとき「該当なし」を表示する", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await switchToListView(user);
      await user.type(
        screen.getByRole("textbox", { name: IMAGE_LIBRARY_SEARCH_LABEL }),
        "存在しない運動"
      );

      expect(screen.getByText(IMAGE_LIBRARY_NO_MATCHES)).toBeInTheDocument();
    });

    it("検索中に表示を切り替えても検索結果が保たれる", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await user.type(
        screen.getByRole("textbox", { name: IMAGE_LIBRARY_SEARCH_LABEL }),
        "すくわっと"
      );
      await switchToListView(user);

      expect(screen.getByText("スクワット")).toBeInTheDocument();
      expect(screen.queryByText("足上げ（SLR）")).not.toBeInTheDocument();
    });

    it("行をドラッグすると画像IDがドラッグデータに入る（運動カードへの D&D）", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        { images: [createTestImage({ id: "img-1", fileName: "knee_exercise" })] }
      );

      await switchToListView(user);
      const setData = vi.fn();
      fireEvent.dragStart(getListRow("knee_exercise"), {
        dataTransfer: { setData, effectAllowed: "" },
      });

      expect(setData).toHaveBeenCalledWith(IMAGE_DRAG_TYPE, "img-1");
    });

    it("取り込み画像の行の削除ボタンから確認ダイアログを経て削除できる", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        { images: [createTestImage({ id: "img-1", fileName: "knee_exercise" })] }
      );

      await switchToListView(user);
      await user.click(
        within(getListRow("knee_exercise")).getByRole("button", {
          name: /画像を削除/i,
        })
      );
      await user.click(screen.getByRole("button", { name: BUTTON_DELETE }));

      expect(mockDeleteImageAndClearReferences).toHaveBeenCalledWith("img-1");
    });

    it("サンプル画像の行には削除ボタンが表示されない", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await switchToListView(user);

      expect(
        screen.queryByRole("button", { name: /画像を削除/i })
      ).not.toBeInTheDocument();
    });

    it("まとめて削除モード中は行のクリックで選択を切り替える", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel(
        {},
        { images: [createTestImage({ id: "img-1", fileName: "knee_exercise" })] }
      );

      await switchToListView(user);
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      );
      await user.click(screen.getByText("knee_exercise"));

      expect(
        screen.getByRole("button", { name: createSelectedImagesDeleteLabel(1) })
      ).toBeEnabled();
    });

    it("モバイルで行をタップすると onImageSelect が呼ばれる", async () => {
      const user = userEvent.setup();
      const props = setupImageLibraryPanel(
        { isMobile: true },
        { images: [createTestImage({ id: "img-1", fileName: "knee_exercise" })] }
      );

      await switchToListView(user);
      await user.click(screen.getByText("knee_exercise"));

      expect(props.onImageSelect).toHaveBeenCalledWith("img-1");
    });

    it("選択した表示方法が localStorage に保存され、再マウント後も維持される", async () => {
      const user = userEvent.setup();
      const { unmount } = setupImageLibraryPanel({}, { images: [] });

      await switchToListView(user);
      expect(
        window.localStorage.getItem(IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY)
      ).toBe("list");

      unmount();

      setupImageLibraryPanel({}, { images: [] });
      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_LIST })
      ).toHaveAttribute("aria-pressed", "true");
      expect(screen.getAllByRole("listitem")).toHaveLength(SAMPLE_IMAGES.length);
    });

    it("localStorage に不正な値が入っていても既定のサムネイル表示にフォールバックする", () => {
      window.localStorage.setItem(
        IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY,
        "invalid"
      );
      setupImageLibraryPanel({}, { images: [] });

      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_GRID })
      ).toHaveAttribute("aria-pressed", "true");
      expect(screen.getAllByRole("img")).toHaveLength(SAMPLE_IMAGES.length);
    });

    it("localStorage へ書き込めない環境でもセッション内で表示を切り替えられる", async () => {
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });

      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images: [] });

      await switchToListView(user);

      expect(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_LIST })
      ).toHaveAttribute("aria-pressed", "true");
      expect(screen.getAllByRole("listitem")).toHaveLength(SAMPLE_IMAGES.length);
    });
  });

  describe("再描画の抑制", () => {
    const images = [
      createTestImage({ id: "img-1", fileName: "shoulder_exercise" }),
      createTestImage({ id: "img-2", fileName: "knee_exercise" }),
      createTestImage({ id: "img-3", fileName: "ankle_exercise" }),
    ];

    /** 操作で描画し直された画像IDを返す */
    function getRenderedIds() {
      return mockItemRender.mock.calls.map(([imageId]) => imageId);
    }

    it("他の指導箋の参照が同じ内容の新しい配列になっても、一覧を再描画しない", () => {
      // memo の中身を監視する（memo を外すと type がなくなり、このテストは失敗する）
      const gridRender = vi.spyOn(
        ThumbnailGrid as unknown as { type: () => ReactNode },
        "type"
      );
      const { rerenderPanel } = setupImageLibraryPanel(
        {},
        { images, otherProjectImageIds: ["img-1", "img-2"] }
      );
      expect(gridRender).toHaveBeenCalled();
      gridRender.mockClear();

      // パネルだけに関わる props を変え、useLiveQuery から新しい配列を受け取らせる
      rerenderPanel({ canAddCard: false });

      expect(
        screen.getByRole("button", { name: BUTTON_ADD_CARD })
      ).toBeDisabled();
      expect(gridRender).not.toHaveBeenCalled();
    });

    it("ドラッグの開始と終了では、ドラッグした画像だけを再描画する", () => {
      setupImageLibraryPanel({}, { images });
      const thumbnail = screen.getByAltText("knee_exercise");

      mockItemRender.mockClear();
      fireEvent.dragStart(thumbnail, {
        dataTransfer: { setData: vi.fn(), effectAllowed: "" },
      });
      expect(getRenderedIds()).toEqual(["img-2"]);

      mockItemRender.mockClear();
      fireEvent.dragEnd(thumbnail);
      expect(getRenderedIds()).toEqual(["img-2"]);
    });

    it("まとめて削除モードでの選択では、選択した画像だけを再描画する", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images });
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_BULK_DELETE })
      );

      mockItemRender.mockClear();
      await user.click(screen.getByAltText("knee_exercise"));

      expect(getRenderedIds()).toEqual(["img-2"]);
    });

    it("一覧表示の検索で位置が変わっても、残った行を再描画しない", async () => {
      const user = userEvent.setup();
      setupImageLibraryPanel({}, { images });
      await user.click(
        screen.getByRole("button", { name: IMAGE_LIBRARY_VIEW_LIST })
      );

      mockItemRender.mockClear();
      await user.type(
        screen.getByRole("textbox", { name: IMAGE_LIBRARY_SEARCH_LABEL }),
        "knee"
      );

      expect(screen.getAllByRole("listitem")).toHaveLength(1);
      expect(getRenderedIds()).toEqual([]);
    });
  });
});
