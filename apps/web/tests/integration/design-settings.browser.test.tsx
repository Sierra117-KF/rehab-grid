/**
 * デザイン設定（右パネルのタブ）結合テスト（ブラウザモード）
 *
 * @remarks
 * 実ブラウザ（Vitest Browser Mode）上で、右パネルの「デザイン設定」タブを開き、
 * 以下が成立することを検証する。
 * - カードの選択・タブ・キャンバス上部の要約に合わせてタブが切り替わる
 * - レイアウト（grid1/grid2/grid3/grid4）を選ぶとストアと Canvas の表示（gridTemplateColumns）が更新される
 * - スライドを選ぶと Canvas が 1 列の横型カードになる
 * - テーマカラーを選ぶと Canvas のカードの枠線と用量の区切り線の色が変わり、元に戻すで戻る
 */

import {
  CARD_NUMBER_TOGGLE_LABEL,
  CHECK_TABLE_LABEL,
  DESIGN_SETTINGS_ADVANCED_LABEL,
  DESIGN_SETTINGS_LABEL,
  LABELS,
  MONOCHROME_TOGGLE_LABEL,
  PATIENT_NAME_BOX_TOGGLE_LABEL,
  RIGHT_PANEL_CARD_TAB_LABEL,
  SHEET_DATE_MODE_LABEL,
  SHEET_SUMMARY_BUTTON_LABEL,
  TEXT_SCALE_SMALL_HINT,
  UNDO_TOOLTIP,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import type { LayoutType } from "@rehab-grid/core/types";
import { EditorHeader } from "@rehab-grid/ui/components/editor/EditorHeader";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import TrainingEditorPage from "@/app/(editor)/training/page";
import {
  createTestItem,
  getInitialEditorState,
} from "@/tests/mocks/browser-common";

// ========== モック設定 ==========

// next/image のモック（ブラウザモード用）
// next/image・next/link は CJS のため、ファクトリーの戻り値がそのまま module.exports になり、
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

// next/link のモック（process等のNode依存を避ける）
vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return (props: Record<string, unknown>) => {
    const { href, children, ...rest } = props as {
      href?: unknown;
      children?: ReactNode;
    } & Record<string, unknown>;

    const hrefString = typeof href === "string" ? href : "#";
    return createElement("a", { href: hrefString, ...rest }, children);
  };
});

// デスクトップUIに固定
vi.mock("@/hooks/useMediaQuery", () => ({
  useMediaQuery: () => false,
  useIsMobile: () => false,
}));

// Workerを起動しない（今回のテスト対象外）
vi.mock("@/hooks/usePdfWorker", () => ({
  usePdfWorker: () => ({
    state: { isGenerating: false, progress: 0, error: null },
    generatePdf: async () => await Promise.resolve(null),
    cancel: () => {},
  }),
}));

// 画像URL解決は不要（IndexedDB/Dexie依存を避ける）
vi.mock("@/hooks/useCanvasImages", () => ({
  useCanvasImages: () => new Map<string, string>(),
}));

// グローバルpaste監視は無効化（副作用を避ける）
vi.mock("@/hooks/usePasteImage", () => ({
  usePasteImage: () => {},
}));

// EditorHeader / TrainingEditorPage が参照する db を最小実装でモック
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
    transaction: vi.fn(
      async (_mode: string, _tables: unknown[], fn: () => unknown) => await fn()
    ),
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

// ========== ヘルパー ==========

async function renderEditor() {
  await render(
    <>
      <EditorHeader />
      <TrainingEditorPage />
    </>
  );
}

function getDesignSettingsTab() {
  return page.getByRole("tab", { name: DESIGN_SETTINGS_LABEL });
}

/**
 * 運動カードの枠線と用量の区切り線の実際の描画色を取得する
 *
 * @remarks
 * どちらもインライン style で CSS 変数を参照しているため、globals.css（Tailwind）を
 * 読み込まないブラウザテストでも実際の色を検証できる。
 */
function getThemeColors() {
  const card = page.getByTestId("card-item-1").element();
  // デザイン設定にも同じ文言の候補ボタンがあるため、カード内に絞って探す
  const label = page
    .getByTestId("card-item-1")
    .getByText(LABELS.reps, { exact: true })
    .element();
  return {
    cardBorder: getComputedStyle(card).borderTopColor,
    divider: getComputedStyle(label).borderTopColor,
  };
}

async function expectCanvasColumns(expectedColumns: number) {
  // Canvasは inline style で gridTemplateColumns を設定しているため、attributeで検証する
  // 実ブラウザでは `0px` としてシリアライズされるため、その形式に合わせて比較する
  const expectedStyle = `grid-template-columns: repeat(${String(
    expectedColumns
  )}, minmax(0px, 1fr));`;

  await expect
    .element(page.getByTestId("canvas-grid"))
    .toHaveAttribute("style", expectedStyle);
}

describe("デザイン設定（browser）", () => {
  beforeEach(() => {
    // アイテムが0件だと canvas-grid が存在しないため、最低1件は入れておく
    useEditorStore.setState(
      getInitialEditorState({
        items: [
          createTestItem({ id: "item-1", title: "テスト運動", order: 0 }),
        ],
      })
    );

    vi.clearAllMocks();
  });

  afterEach(() => {
    useEditorStore.setState(getInitialEditorState());
    vi.clearAllMocks();
  });

  it("カードを選ぶ・タブを押す・余白を押す操作に合わせてタブが切り替わる", async () => {
    await renderEditor();
    const designTab = getDesignSettingsTab();
    const cardTab = page.getByRole("tab", { name: RIGHT_PANEL_CARD_TAB_LABEL });

    await userEvent.click(page.getByTestId("card-item-1"));
    await expect.element(cardTab).toHaveAttribute("aria-selected", "true");
    await expect.element(page.getByLabelText("運動名")).toBeVisible();

    // タブを切り替えても、カードの選択はそのまま（ダイアログも出さない）
    await userEvent.click(designTab);
    await expect.element(designTab).toHaveAttribute("aria-selected", "true");
    expect(useEditorStore.getState().selectedItemId).toBe("item-1");
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

    // 選択中のカードをもう一度押すと、カードの編集に戻る
    await userEvent.click(page.getByTestId("card-item-1"));
    await expect.element(cardTab).toHaveAttribute("aria-selected", "true");

    // 余白を押して選択を外すと、デザイン設定になる
    page
      .getByTestId("canvas")
      .element()
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await expect.element(designTab).toHaveAttribute("aria-selected", "true");
    expect(useEditorStore.getState().selectedItemId).toBeNull();
  });

  it("デザイン設定を変えて元に戻しても、カードのタブには移らない", async () => {
    await renderEditor();
    await userEvent.click(page.getByTestId("card-item-1"));
    await userEvent.click(getDesignSettingsTab());

    await userEvent.click(page.getByRole("button", { name: "4列" }));
    await expectCanvasColumns(4);
    await userEvent.click(page.getByRole("button", { name: UNDO_TOOLTIP }));

    await expectCanvasColumns(2);
    await expect
      .element(getDesignSettingsTab())
      .toHaveAttribute("aria-selected", "true");
  });

  it("「デザイン設定」のタブでレイアウトの選択肢が表示される", async () => {
    await renderEditor();

    await userEvent.click(getDesignSettingsTab());

    // 5つのレイアウトオプション（ラベル）を確認
    await expect
      .element(page.getByRole("button", { name: "1列" }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "2列" }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "3列" }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "4列" }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "スライド" }))
      .toBeInTheDocument();
  });

  it("「スライド」に切り替えると、ストアと Canvas（1 列の横型カード）が更新される", async () => {
    await renderEditor();
    await expectCanvasColumns(2);

    await userEvent.click(getDesignSettingsTab());
    await userEvent.click(page.getByRole("button", { name: "スライド" }));

    await expect
      .poll(() => useEditorStore.getState().settings.layoutType, {
        timeout: 5000,
      })
      .toBe("slide");
    // 用紙の向きの保存値は書き換えない（ほかのレイアウトに戻したとき元に戻す）
    expect(useEditorStore.getState().settings.pageOrientation).toBe("auto");

    await expectCanvasColumns(1);
    await expect
      .element(page.getByTestId("card-item-1").getByTestId("slide-card-body"))
      .toBeInTheDocument();
    await expect
      .element(page.getByTestId("slide-left-column"))
      .toBeInTheDocument();
    await expect
      .element(page.getByTestId("slide-right-column"))
      .toBeInTheDocument();
  });

  it.each([
    { label: "1列", layoutType: "grid1" as const, columns: 1 },
    { label: "2列", layoutType: "grid2" as const, columns: 2 },
    { label: "3列", layoutType: "grid3" as const, columns: 3 },
    { label: "4列", layoutType: "grid4" as const, columns: 4 },
  ] satisfies { label: string; layoutType: LayoutType; columns: number }[])(
    "レイアウトを '$label' に切り替えると Canvas 表示が更新される",
    async ({ label, layoutType, columns }) => {
      await renderEditor();

      // 初期状態（grid2）
      await expectCanvasColumns(2);

      await userEvent.click(getDesignSettingsTab());
      await userEvent.click(page.getByRole("button", { name: label }));

      // ストアが更新される
      await expect
        .poll(() => useEditorStore.getState().settings.layoutType, {
          timeout: 5000,
        })
        .toBe(layoutType);

      // Canvas 表示が更新される
      await expectCanvasColumns(columns);
    }
  );

  it("テーマカラーを選ぶと Canvas のカードの枠線と区切り線の色が変わり、元に戻すで戻る", async () => {
    useEditorStore.setState({
      items: [
        createTestItem({
          id: "item-1",
          dosages: { reps: "10回", sets: "", frequency: "" },
        }),
      ],
    });
    await renderEditor();

    // 既定のブルー（枠線は #3b82f6、区切り線は白地に 30% 重ねた #c4dafc）
    const defaultColors = {
      cardBorder: "rgb(59, 130, 246)",
      divider: "rgb(196, 218, 252)",
    };
    await expect.poll(getThemeColors).toEqual(defaultColors);

    await userEvent.click(getDesignSettingsTab());
    await userEvent.click(page.getByRole("button", { name: "エメラルド" }));

    // エメラルド（枠線は #059669、区切り線は #b4e0d2）
    await expect.poll(getThemeColors).toEqual({
      cardBorder: "rgb(5, 150, 105)",
      divider: "rgb(180, 224, 210)",
    });
    expect(useEditorStore.getState().settings.themeColor).toBe("#059669");

    await userEvent.click(page.getByRole("button", { name: UNDO_TOOLTIP }));

    await expect.poll(getThemeColors).toEqual(defaultColors);
    expect(useEditorStore.getState().settings.themeColor).toBe("#3b82f6");
  });

  it("「白黒印刷用にする」で Canvas がテーマカラーの代わりに slate 系の色になり、元に戻すで戻る", async () => {
    useEditorStore.setState({
      items: [
        createTestItem({
          id: "item-1",
          dosages: { reps: "10回", sets: "", frequency: "" },
        }),
      ],
    });
    await renderEditor();

    await userEvent.click(getDesignSettingsTab());
    await userEvent.click(
      page.getByRole("switch", { name: MONOCHROME_TOGGLE_LABEL })
    );

    // 枠線 slate-500・区切り線 slate-300
    await expect.poll(getThemeColors).toEqual({
      cardBorder: "rgb(100, 116, 139)",
      divider: "rgb(203, 213, 225)",
    });
    expect(useEditorStore.getState().settings.printColorMode).toBe(
      "monochrome"
    );

    await userEvent.click(page.getByRole("button", { name: UNDO_TOOLTIP }));

    await expect.poll(getThemeColors).toEqual({
      cardBorder: "rgb(59, 130, 246)",
      divider: "rgb(196, 218, 252)",
    });
  });

  it("新しい指導箋を作ると、文字の大きさは「中」で、「小」が向く場面の案内が出る", async () => {
    useEditorStore.setState((state) => ({
      settings: { ...state.settings, textScale: "standard" },
    }));
    await renderEditor();

    await useEditorStore.getState().createProject();
    await userEvent.click(getDesignSettingsTab());

    await expect
      .element(page.getByRole("button", { name: "中", exact: true }))
      .toHaveAttribute("aria-pressed", "true");
    await expect.element(page.getByText(TEXT_SCALE_SMALL_HINT)).toBeVisible();
  });

  // 2〜4 列の大きさは Tailwind のクラスで決まり、この環境では CSS を読み込まないため、
  // 倍率（インラインスタイル）で拡大する 1 列で確かめる
  it(
    "文字の大きさ「大」で全カードの説明と注意点が大きくなり、元に戻す 1 回で戻る（1列）",
    async () => {
      useEditorStore.setState((state) => ({
        settings: {
          ...state.settings,
          layoutType: "grid1",
          textScale: "standard",
        },
        items: ["item-1", "item-2"].map((id, order) =>
          createTestItem({
            id,
            order,
            description: "膝を曲げる",
            precautions: [{ id: `p-${id}`, value: "痛みが出たら中止" }],
          })
        ),
      }));
      await renderEditor();
      const getFontSizes = () =>
        ["item-1", "item-2"].flatMap((id) =>
          ["膝を曲げる", "• 痛みが出たら中止"].map((text) =>
            Math.round(
              Number.parseFloat(
                getComputedStyle(
                  page.getByTestId(`card-${id}`).getByText(text).element()
                ).fontSize
              )
            )
          )
        );
      const smallSizes = getFontSizes();

      await userEvent.click(getDesignSettingsTab());
      await userEvent.click(page.getByRole("button", { name: "大", exact: true }));

      await expect
        .poll(getFontSizes)
        .toEqual(smallSizes.map((size) => Math.round(size * 1.5)));

      await userEvent.click(page.getByRole("button", { name: UNDO_TOOLTIP }));
      await expect.poll(getFontSizes).toEqual(smallSizes);
    }
  );

  it("カード番号と用量のラベルの変更が Canvas に反映される", async () => {
    useEditorStore.setState({
      items: [
        createTestItem({
          id: "item-1",
          title: "スクワット",
          dosages: { reps: "30", sets: "", frequency: "" },
        }),
      ],
    });
    await renderEditor();
    const card = page.getByTestId("card-item-1");

    await userEvent.click(getDesignSettingsTab());
    await userEvent.click(
      page.getByRole("switch", { name: CARD_NUMBER_TOGGLE_LABEL })
    );
    await userEvent.click(page.getByText(DESIGN_SETTINGS_ADVANCED_LABEL));
    await userEvent.click(
      page.getByRole("button", { name: "「回数」の欄を「秒数」にする" })
    );

    await expect
      .element(card.getByRole("heading", { name: "1スクワット" }))
      .toBeInTheDocument();
    await expect
      .element(card.getByText("秒数", { exact: true }))
      .toBeInTheDocument();
    expect(useEditorStore.getState().settings).toMatchObject({
      showCardNumbers: true,
      dosageLabels: { reps: "秒数", sets: "セット", frequency: "頻度" },
    });
  });

  it("キャンバス上部の要約からヘッダー・チェック表の設定を開き、変更が要約に反映される", async () => {
    await renderEditor();

    const summary = page.getByTitle(SHEET_SUMMARY_BUTTON_LABEL);
    await expect
      .element(summary)
      .toHaveTextContent("出力時のみヘッダー：氏名欄／チェック表：なし");

    await userEvent.click(summary);

    // 右パネルのタブが開き、氏名欄にフォーカスする
    const patientNameToggle = page.getByRole("switch", {
      name: PATIENT_NAME_BOX_TOGGLE_LABEL,
    });
    await expect.element(patientNameToggle).toHaveFocus();

    await userEvent.selectOptions(
      page.getByRole("combobox", { name: SHEET_DATE_MODE_LABEL }),
      "記入欄"
    );
    await userEvent.selectOptions(
      page.getByRole("combobox", { name: CHECK_TABLE_LABEL }),
      "1週間"
    );

    expect(useEditorStore.getState().settings).toMatchObject({
      header: { dateMode: "blank" },
      checkTable: "weekly",
    });

    await expect
      .element(page.getByTitle(SHEET_SUMMARY_BUTTON_LABEL))
      .toHaveTextContent("出力時のみヘッダー：日付欄・氏名欄／チェック表：1週間");
  });
});
