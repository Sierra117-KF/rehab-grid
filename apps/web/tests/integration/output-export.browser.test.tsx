/**
 * PDF・PowerPoint 出力 結合テスト（Browser Mode）
 *
 * @remarks
 * - UIフロー（ダウンロードメニュー → 生成 → ダウンロード/プレビュー）を実ブラウザで検証する
 * - PDF Worker 実行と実ダウンロードは不安定要因になりやすいため、`usePdfWorker.generatePdf` と
 *   `downloadBlob` はモックして「呼び出し」と「表示」を確認する
 * - PowerPoint も `generatePptx` / `preparePptxGenerationData` をモックする
 *   （実 .pptx の構造は core の document.test.ts、Turbopack のバンドルは本番ビルドで確認する）
 */
import {
  createMissingImagesWarning,
  OUTPUT_MENU_TOOLTIP,
  OUTPUT_PDF_DOWNLOAD_LABEL,
  OUTPUT_PDF_PREVIEW_LABEL,
  OUTPUT_PPTX_DOWNLOAD_LABEL,
  PDF_DOWNLOAD_LABEL,
  PDF_DOWNLOAD_SUCCESS,
  PDF_GENERATING_MESSAGE,
  PDF_NO_CARDS_ERROR,
  PDF_PREVIEW_GENERATING,
  PDF_PREVIEW_TITLE,
  PPTX_DOWNLOAD_SUCCESS,
  PPTX_GENERATING_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import type { LayoutType } from "@rehab-grid/core/types";
import { EditorHeader } from "@rehab-grid/ui/components/editor/EditorHeader";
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

import {
  createTestItem,
  createTestMeta,
  getInitialEditorState,
} from "@/tests/mocks/browser-common";

/** ストアの初期設定（getInitialEditorState の既定値）と同じ値 */
const TEST_SETTINGS = getInitialEditorState().settings;

// =============================================================================
// モック設定（Browser Mode）
// =============================================================================

let alertSpy: MockInstance | undefined;
let confirmSpy: MockInstance | undefined;

const {
  mockToastSuccess,
  mockToastError,
  mockToastWarning,
  mockToastInfo,
  mockGeneratePdf,
  mockDownloadBlob,
  mockPreparePdfGenerationData,
  mockGeneratePdfFilename,
  mockGeneratePptx,
  mockPreparePptxGenerationData,
} = vi.hoisted(() => ({
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
  mockToastWarning: vi.fn(),
  mockToastInfo: vi.fn(),
  mockGeneratePdf: vi.fn(),
  mockDownloadBlob: vi.fn(),
  mockPreparePdfGenerationData: vi.fn(),
  mockGeneratePdfFilename: vi.fn(() => "test.pdf"),
  mockGeneratePptx: vi.fn(),
  mockPreparePptxGenerationData: vi.fn(),
}));

// sonner（トースト）のモック
vi.mock("sonner", () => ({
  toast: {
    success: mockToastSuccess,
    error: mockToastError,
    warning: mockToastWarning,
    info: mockToastInfo,
  },
}));

// IndexedDB (Dexie) のモック
// @remarks
// useEditorStore はモジュールスコープで loadProject() を呼び出すため、
// 実DBへ触れないように /lib/db をモックする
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
      where: vi.fn(() => ({
        anyOf: vi.fn(() => ({
          toArray: vi.fn(async () => Promise.resolve([])),
        })),
      })),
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

// useIsMobile を常に false（デスクトップ）を返すようにモック
// @remarks
// OutputMenu はモバイルではプレビューを出さないため、テストを安定させる
vi.mock("@/hooks/useMediaQuery", () => ({
  useMediaQuery: vi.fn(() => false),
  useIsMobile: vi.fn(() => false),
}));

// usePdfWorker のモック（Worker実行はしない）
vi.mock("@/hooks/usePdfWorker", () => ({
  usePdfWorker: () => ({
    state: { isGenerating: false, progress: 0, error: null },
    generatePdf: mockGeneratePdf,
    cancel: vi.fn(),
  }),
}));

// PDFユーティリティのモック（画像読み込み失敗などの詳細は単体テスト側で担保）
vi.mock("@/utils/pdf", () => ({
  preparePdfGenerationData: mockPreparePdfGenerationData,
  generatePdfFilename: mockGeneratePdfFilename,
}));

// PowerPoint 生成のモック（pptxgenjs による実生成は core の単体テストで担保）
vi.mock("@/lib/pptx", () => ({
  generatePptx: mockGeneratePptx,
}));

vi.mock("@/utils/pptx", () => ({
  preparePptxGenerationData: mockPreparePptxGenerationData,
  generatePptxFilename: vi.fn(() => "test.pptx"),
}));

// ダウンロード実行はモック（アンカーclickの副作用を避ける）
vi.mock("@/utils/download", () => ({
  downloadBlob: mockDownloadBlob,
}));

// next/image のモック（ブラウザモード用）
// next/image・next/link は CJS のため、ファクトリーの戻り値がそのまま module.exports になり、
// default import はその全体を受け取る（Vite 8 の CJS interop）。よってコンポーネント関数を直接返す
vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return (props: Record<string, unknown>) => {
    const { src, alt, className, draggable } = props;
    return createElement("img", { src, alt, className, draggable });
  };
});

// next/link のモック
vi.mock("next/link", () => {
  const Link = ({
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
  );
  return Link;
});

async function renderHeader() {
  await render(<EditorHeader />);
}

/** ヘッダー右上のダウンロード（PDF・PowerPoint）ボタン */
function getOutputMenuButton() {
  return page.getByRole("button", { name: OUTPUT_MENU_TOOLTIP });
}

async function openOutputMenu() {
  await userEvent.click(getOutputMenuButton());
}

/** メニュー項目をクリックする（トリガーボタンの「ダウンロード」と衝突しないよう menuitem で取得） */
async function clickMenuItem(name: string) {
  await userEvent.click(page.getByRole("menuitem", { name, exact: true }));
}

describe("PDF出力（EditorHeader経由）", () => {
  beforeEach(() => {
    // ストアを初期状態にリセット
    useEditorStore.setState(getInitialEditorState());

    // スレッドブロッキングダイアログのモック（Browser Modeの注意事項）
    alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    alertSpy?.mockRestore();
    confirmSpy?.mockRestore();
    vi.clearAllMocks();
  });

  it("空プロジェクトではダウンロードボタンが無効（=実行できない）", async () => {
    useEditorStore.setState(getInitialEditorState({ items: [] }));

    await renderHeader();

    await expect.element(getOutputMenuButton()).toBeDisabled();
  });

  it("ダウンロードメニュー → PDFダウンロードでPDF生成→ダウンロードが実行される", async () => {
    const meta = createTestMeta({ title: "テストプロジェクト" });
    const items = [createTestItem({ id: "item-1", title: "スクワット" })];

    useEditorStore.setState(getInitialEditorState({ meta, items }));

    const blob = new Blob(["PDF"], { type: "application/pdf" });
    mockPreparePdfGenerationData.mockResolvedValueOnce({
      meta,
      settings: TEST_SETTINGS,
      items,
      images: {},
    });
    mockGeneratePdf.mockResolvedValueOnce({ blob, unprintableChars: [] });

    await renderHeader();

    await openOutputMenu();
    await clickMenuItem(OUTPUT_PDF_DOWNLOAD_LABEL);

    // 生成開始トースト
    expect(mockToastInfo).toHaveBeenCalledWith(PDF_GENERATING_MESSAGE);

    // 生成呼び出しが行われる
    expect(mockPreparePdfGenerationData).toHaveBeenCalledTimes(1);
    expect(mockPreparePdfGenerationData).toHaveBeenCalledWith(
      items,
      meta,
      TEST_SETTINGS
    );
    expect(mockGeneratePdf).toHaveBeenCalledTimes(1);

    // ダウンロードが行われる
    expect(mockDownloadBlob).toHaveBeenCalledTimes(1);
    expect(mockDownloadBlob).toHaveBeenCalledWith(blob, "test.pdf");

    // 成功トースト
    expect(mockToastSuccess).toHaveBeenCalledWith(PDF_DOWNLOAD_SUCCESS);
  });

  it("スライドの設定でも、その設定のまま PDF 生成→ダウンロードが実行される", async () => {
    const meta = createTestMeta({ title: "テストプロジェクト" });
    const items = [
      createTestItem({ id: "item-1", title: "スクワット", order: 0 }),
      createTestItem({ id: "item-2", title: "ランジ", order: 1 }),
    ];
    const settings = { ...TEST_SETTINGS, layoutType: "slide" as const };

    useEditorStore.setState(getInitialEditorState({ meta, items, settings }));

    const blob = new Blob(["PDF"], { type: "application/pdf" });
    mockPreparePdfGenerationData.mockResolvedValueOnce({
      meta,
      settings,
      items,
      images: {},
    });
    mockGeneratePdf.mockResolvedValueOnce({ blob, unprintableChars: [] });

    await renderHeader();

    await openOutputMenu();
    await clickMenuItem(OUTPUT_PDF_DOWNLOAD_LABEL);

    expect(mockPreparePdfGenerationData).toHaveBeenCalledWith(
      items,
      meta,
      settings
    );
    expect(mockGeneratePdf).toHaveBeenCalledTimes(1);
    expect(mockDownloadBlob).toHaveBeenCalledWith(blob, "test.pdf");
    expect(mockToastSuccess).toHaveBeenCalledWith(PDF_DOWNLOAD_SUCCESS);
  });

  it("ダウンロードメニュー → PDFプレビューでプレビューモーダルが表示され、閉じられる", async () => {
    const meta = createTestMeta({ title: "テストプロジェクト" });
    const items = [createTestItem({ id: "item-1", title: "スクワット" })];

    useEditorStore.setState(getInitialEditorState({ meta, items }));

    const blob = new Blob(["PDF"], { type: "application/pdf" });
    mockPreparePdfGenerationData.mockResolvedValueOnce({
      meta,
      settings: TEST_SETTINGS,
      items,
      images: {},
    });
    mockGeneratePdf.mockResolvedValueOnce({ blob, unprintableChars: [] });

    await renderHeader();

    await openOutputMenu();
    await clickMenuItem(OUTPUT_PDF_PREVIEW_LABEL);

    // 生成開始トースト
    expect(mockToastInfo).toHaveBeenCalledWith(PDF_PREVIEW_GENERATING);

    // モーダル表示
    await expect
      .element(page.getByRole("heading", { name: PDF_PREVIEW_TITLE }))
      .toBeInTheDocument();

    // 閉じる（ボタンはアイコンのみのため title 属性で取得）
    const dialogEl = page.getByRole("dialog").element();
    const closeButton = dialogEl.querySelector('button[title="閉じる"]');
    if (!(closeButton instanceof HTMLButtonElement)) {
      throw new Error('閉じるボタン（button[title="閉じる"]）が見つかりません');
    }
    closeButton.click();

    // モーダルが閉じる
    await expect
      .element(page.getByRole("heading", { name: PDF_PREVIEW_TITLE }))
      .not.toBeInTheDocument();
  });

  it("プレビューモーダル内のダウンロードでダウンロードが実行される", async () => {
    const meta = createTestMeta({ title: "テストプロジェクト" });
    const items = [createTestItem({ id: "item-1", title: "スクワット" })];

    useEditorStore.setState(getInitialEditorState({ meta, items }));

    const blob = new Blob(["PDF"], { type: "application/pdf" });
    mockPreparePdfGenerationData.mockResolvedValueOnce({
      meta,
      settings: TEST_SETTINGS,
      items,
      images: {},
    });
    mockGeneratePdf.mockResolvedValueOnce({ blob, unprintableChars: [] });

    await renderHeader();

    await openOutputMenu();
    await clickMenuItem(OUTPUT_PDF_PREVIEW_LABEL);

    // モーダル表示
    await expect
      .element(page.getByRole("heading", { name: PDF_PREVIEW_TITLE }))
      .toBeInTheDocument();

    // プレビュー内のダウンロード
    const dialogEl = page.getByRole("dialog").element();
    const downloadButton = dialogEl.querySelector(
      `button[title="${PDF_DOWNLOAD_LABEL}"]`
    );
    if (!(downloadButton instanceof HTMLButtonElement)) {
      throw new Error(
        `ダウンロードボタン（button[title="${PDF_DOWNLOAD_LABEL}"]）が見つかりません`
      );
    }
    downloadButton.click();

    expect(mockDownloadBlob).toHaveBeenCalledTimes(1);
    expect(mockDownloadBlob).toHaveBeenCalledWith(blob, "test.pdf");
    expect(mockToastSuccess).toHaveBeenCalledWith(PDF_DOWNLOAD_SUCCESS);
  });

  it("画像付きカードでもPDF生成→ダウンロードできる（画像Map空=読み込み失敗相当でも継続）", async () => {
    const meta = createTestMeta({ title: "テストプロジェクト" });
    const items = [
      createTestItem({
        id: "item-1",
        title: "スクワット",
        imageSource: "img-missing-1",
      }),
    ];

    useEditorStore.setState(getInitialEditorState({ meta, items }));

    const blob = new Blob(["PDF"], { type: "application/pdf" });
    mockPreparePdfGenerationData.mockResolvedValueOnce({
      meta,
      settings: TEST_SETTINGS,
      items,
      images: {}, // 画像取得/変換に失敗したケースを想定
    });
    mockGeneratePdf.mockResolvedValueOnce({ blob, unprintableChars: [] });

    await renderHeader();

    await openOutputMenu();
    await clickMenuItem(OUTPUT_PDF_DOWNLOAD_LABEL);

    expect(mockPreparePdfGenerationData).toHaveBeenCalledWith(
      items,
      meta,
      TEST_SETTINGS
    );
    expect(mockGeneratePdf).toHaveBeenCalledTimes(1);
    expect(mockDownloadBlob).toHaveBeenCalledWith(blob, "test.pdf");

    // 画像が欠けたことを、成功の通知の代わりに警告で知らせる
    expect(mockToastWarning).toHaveBeenCalledWith(
      createMissingImagesWarning(1),
      expect.objectContaining({ duration: Infinity, closeButton: true })
    );
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it("（参考）空状態はダウンロードボタン無効のため、実行時エラー（トースト）は発生しない", async () => {
    // 仕様確認用のテスト（壊れにくさのため、トーストよりもボタン状態を優先）
    useEditorStore.setState(getInitialEditorState({ items: [] }));

    await renderHeader();

    await expect.element(getOutputMenuButton()).toBeDisabled();

    // UI的には押せないため、エラートーストも発生しない
    expect(mockToastError).not.toHaveBeenCalledWith(PDF_NO_CARDS_ERROR);
  });
});

describe("PowerPoint出力（EditorHeader経由）", () => {
  beforeEach(() => {
    useEditorStore.setState(getInitialEditorState());
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it.each<LayoutType>(["grid2", "slide"])(
    "レイアウトが %s でも、ダウンロードメニューから PowerPoint 生成→ダウンロードまで完走する",
    async (layoutType) => {
      const meta = createTestMeta({ title: "テストプロジェクト" });
      const items = [
        createTestItem({ id: "item-1", title: "スクワット", order: 0 }),
        createTestItem({ id: "item-2", title: "ランジ", order: 1 }),
      ];
      const settings = { ...TEST_SETTINGS, layoutType };
      useEditorStore.setState(getInitialEditorState({ meta, items, settings }));

      const pptxData = { meta, settings, items, images: {} };
      const blob = new Blob(["PPTX"]);
      mockPreparePptxGenerationData.mockResolvedValueOnce(pptxData);
      mockGeneratePptx.mockResolvedValueOnce(blob);

      await renderHeader();

      await openOutputMenu();
      await clickMenuItem(OUTPUT_PPTX_DOWNLOAD_LABEL);

      await expect
        .poll(() => mockToastSuccess)
        .toHaveBeenCalledWith(PPTX_DOWNLOAD_SUCCESS);
      expect(mockToastInfo).toHaveBeenCalledWith(PPTX_GENERATING_MESSAGE);
      expect(mockPreparePptxGenerationData).toHaveBeenCalledWith(
        items,
        meta,
        settings
      );
      expect(mockGeneratePptx).toHaveBeenCalledWith(pptxData);
      expect(mockDownloadBlob).toHaveBeenCalledWith(blob, "test.pptx");
      // PDF の生成は走らない
      expect(mockGeneratePdf).not.toHaveBeenCalled();
    }
  );
});
