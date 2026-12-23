import {
  CUSTOM_SNIPPET_ADD_LABEL,
  CUSTOM_SNIPPET_DELETE_LABEL,
  CUSTOM_SNIPPET_DUPLICATE_MESSAGE,
  CUSTOM_SNIPPET_EMPTY_MESSAGE,
  CUSTOM_SNIPPET_INPUT_LABEL,
  CUSTOM_SNIPPET_INVALID_MESSAGE,
  MAX_PRECAUTIONS_COUNT,
  PRECAUTION_SNIPPET_CATEGORIES,
  PRECAUTION_SNIPPETS,
  SNIPPET_ADD_BUTTON_LABEL,
  SNIPPET_DIALOG_DESCRIPTION,
  SNIPPET_DIALOG_TITLE,
  SNIPPET_MAX_EXCEEDED_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import type {
  PrecautionSnippet,
  PrecautionSnippetCategoryId,
} from "@rehab-grid/core/lib/constants/precautions";
import type { CustomSnippetRecord } from "@rehab-grid/core/types";
import {
  PrecautionSnippetDialog,
  type PrecautionSnippetDialogProps,
} from "@rehab-grid/ui/components/editor/PrecautionSnippetDialog";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockUseLiveQuery,
  mockAddCustomSnippet,
  mockDeleteCustomSnippet,
  mockToastError,
} = vi.hoisted(() => ({
  mockUseLiveQuery: vi.fn(),
  mockAddCustomSnippet: vi.fn(),
  mockDeleteCustomSnippet: vi.fn(),
  mockToastError: vi.fn(),
}));

vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: mockUseLiveQuery,
}));

vi.mock("@/lib/db", () => ({
  listCustomSnippets: vi.fn(),
  addCustomSnippet: mockAddCustomSnippet,
  deleteCustomSnippet: mockDeleteCustomSnippet,
}));

vi.mock("sonner", () => ({
  toast: { error: mockToastError },
}));

/** 登録済みのマイ定型文 */
const CUSTOM_SNIPPET: CustomSnippetRecord = {
  id: "custom-1",
  value: "膝がつま先より前に出ないように",
  createdAt: new Date(2026, 10, 26),
};

/**
 * 指定カテゴリの最初のスニペットを取得
 *
 * テストで定型文の具体的な内容に依存しないよう、
 * 定数から動的にスニペットを取得する。
 */
function getFirstSnippetByCategory(
  categoryId: PrecautionSnippetCategoryId
): PrecautionSnippet {
  const snippet = PRECAUTION_SNIPPETS.find((s) => s.category === categoryId);
  if (!snippet) {
    throw new Error(`No snippet found for category: ${categoryId}`);
  }
  return snippet;
}

/**
 * 異なるカテゴリから複数のスニペットを取得（複数選択テスト用）
 *
 * カテゴリの順番で1つずつ取得することで、
 * 定型文の追加・削除があっても安定したテストを実現。
 */
function getSnippetsFromDifferentCategories(count: number): PrecautionSnippet[] {
  const result: PrecautionSnippet[] = [];
  for (const category of PRECAUTION_SNIPPET_CATEGORIES) {
    if (result.length >= count) break;
    const snippet = PRECAUTION_SNIPPETS.find((s) => s.category === category.id);
    if (snippet) result.push(snippet);
  }
  return result;
}

/**
 * デフォルトのpropsを生成
 */
function createDefaultProps(): PrecautionSnippetDialogProps {
  return {
    open: true,
    onOpenChange: vi.fn(),
    onSelect: vi.fn(),
    currentCount: 0,
  };
}

/**
 * PrecautionSnippetDialog のセットアップヘルパー
 *
 * テストごとに props を組み立てる重複を減らし、Arrange/Act/Assert を明確にする。
 */
function setupDialog(
  overrides: Partial<PrecautionSnippetDialogProps> = {}
): PrecautionSnippetDialogProps {
  const props = { ...createDefaultProps(), ...overrides };
  render(<PrecautionSnippetDialog {...props} />);
  return props;
}

describe("PrecautionSnippetDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // 既定ではマイ定型文なし
    mockUseLiveQuery.mockReturnValue([]);
    mockAddCustomSnippet.mockResolvedValue(undefined);
    mockDeleteCustomSnippet.mockResolvedValue(undefined);
  });

  describe("表示テスト", () => {
    it("ダイアログが開いているときタイトルが表示される", () => {
      setupDialog();

      expect(screen.getByText(SNIPPET_DIALOG_TITLE)).toBeInTheDocument();
    });

    it("説明文が表示される", () => {
      setupDialog();

      expect(screen.getByText(SNIPPET_DIALOG_DESCRIPTION)).toBeInTheDocument();
    });

    it("全カテゴリが表示される", () => {
      setupDialog();

      for (const category of PRECAUTION_SNIPPET_CATEGORIES) {
        expect(screen.getByText(category.label)).toBeInTheDocument();
      }
    });

    it("全ての定型文がボタンとして表示される", () => {
      setupDialog();

      // 定義されている全てのスニペットがボタンとして表示される
      for (const snippet of PRECAUTION_SNIPPETS) {
        expect(
          screen.getByRole("button", { name: snippet.value })
        ).toBeInTheDocument();
      }
    });

    it("open=false のときダイアログが表示されない", () => {
      setupDialog({ open: false });

      expect(screen.queryByText(SNIPPET_DIALOG_TITLE)).not.toBeInTheDocument();
    });
  });

  describe("選択機能", () => {
    it("定型文をクリックで選択状態になる", async () => {
      const user = userEvent.setup();
      setupDialog();

      const snippet = getFirstSnippetByCategory("breathing");
      const snippetButton = screen.getByRole("button", { name: snippet.value });
      await user.click(snippetButton);

      // 選択中の件数が1になることを確認
      expect(screen.getByText(/選択中: 1 件/)).toBeInTheDocument();
    });

    it("選択済みアイテムを再クリックで選択解除", async () => {
      const user = userEvent.setup();
      setupDialog();

      const snippet = getFirstSnippetByCategory("breathing");
      const snippetButton = screen.getByRole("button", { name: snippet.value });
      await user.click(snippetButton);
      expect(screen.getByText(/選択中: 1 件/)).toBeInTheDocument();

      await user.click(snippetButton);
      expect(screen.getByText(/選択中: 0 件/)).toBeInTheDocument();
    });

    it("複数選択が可能", async () => {
      const user = userEvent.setup();
      setupDialog();

      const snippets = getSnippetsFromDifferentCategories(3);
      for (const snippet of snippets) {
        await user.click(screen.getByRole("button", { name: snippet.value }));
      }

      expect(screen.getByText(/選択中: 3 件/)).toBeInTheDocument();
    });

    it("選択中の件数と追加可能件数が表示される", () => {
      setupDialog({ currentCount: 2 });

      // 残り3件選択可能
      expect(screen.getByText(/追加可能: 3 件/)).toBeInTheDocument();
    });
  });

  describe("選択制限", () => {
    it("currentCount=3 のとき、残り2件まで選択可能", async () => {
      const user = userEvent.setup();
      setupDialog({ currentCount: 3 });

      expect(screen.getByText(/追加可能: 2 件/)).toBeInTheDocument();

      // 2件選択できる
      const snippets = getSnippetsFromDifferentCategories(2);
      for (const snippet of snippets) {
        await user.click(screen.getByRole("button", { name: snippet.value }));
      }

      expect(screen.getByText(/選択中: 2 件/)).toBeInTheDocument();
    });

    it("残り件数を超える選択ができない", async () => {
      const user = userEvent.setup();
      setupDialog({ currentCount: 4 }); // 残り1件のみ

      // 異なるカテゴリから2つのスニペットを取得
      const snippets = getSnippetsFromDifferentCategories(2);
      const firstSnippet = snippets[0]!;
      const secondSnippet = snippets[1]!;

      // 1件選択
      await user.click(screen.getByRole("button", { name: firstSnippet.value }));
      expect(screen.getByText(/選択中: 1 件/)).toBeInTheDocument();

      // 2件目は選択できない（ボタンが無効化されている）
      const secondButton = screen.getByRole("button", {
        name: secondSnippet.value,
      });
      expect(secondButton).toBeDisabled();
    });

    it("currentCount=MAX のとき警告メッセージが表示される", () => {
      setupDialog({ currentCount: MAX_PRECAUTIONS_COUNT });

      expect(screen.getByText(SNIPPET_MAX_EXCEEDED_MESSAGE)).toBeInTheDocument();
    });

    it("currentCount=MAX のとき全ての定型文ボタンが無効化される", () => {
      setupDialog({ currentCount: MAX_PRECAUTIONS_COUNT });

      // 定型文は必ず存在するが、型安全のため存在確認
      const firstSnippetValue = PRECAUTION_SNIPPETS[0]?.value ?? "";
      const snippetButton = screen.getByRole("button", { name: firstSnippetValue });
      expect(snippetButton).toBeDisabled();
    });
  });

  describe("ボタン動作", () => {
    it("選択なしの場合、追加ボタンが無効", () => {
      setupDialog();

      const addButton = screen.getByRole("button", { name: SNIPPET_ADD_BUTTON_LABEL });
      expect(addButton).toBeDisabled();
    });

    it("選択ありの場合、追加ボタンが有効", async () => {
      const user = userEvent.setup();
      setupDialog();

      const snippet = getFirstSnippetByCategory("breathing");
      await user.click(screen.getByRole("button", { name: snippet.value }));

      const addButton = screen.getByRole("button", {
        name: SNIPPET_ADD_BUTTON_LABEL,
      });
      expect(addButton).toBeEnabled();
    });

    it("追加ボタンクリックで onSelect が選択値配列で呼ばれる", async () => {
      const user = userEvent.setup();
      const props = setupDialog();

      const snippets = getSnippetsFromDifferentCategories(2);
      const selectedValues = snippets.map((s) => s.value);
      for (const snippet of snippets) {
        await user.click(screen.getByRole("button", { name: snippet.value }));
      }

      const addButton = screen.getByRole("button", {
        name: SNIPPET_ADD_BUTTON_LABEL,
      });
      await user.click(addButton);

      expect(props.onSelect).toHaveBeenCalledTimes(1);
      expect(props.onSelect).toHaveBeenCalledWith(
        expect.arrayContaining(selectedValues)
      );
    });

    it("追加ボタンクリック後、ダイアログが閉じる", async () => {
      const user = userEvent.setup();
      const props = setupDialog();

      const snippet = getFirstSnippetByCategory("breathing");
      await user.click(screen.getByRole("button", { name: snippet.value }));

      const addButton = screen.getByRole("button", {
        name: SNIPPET_ADD_BUTTON_LABEL,
      });
      await user.click(addButton);

      expect(props.onOpenChange).toHaveBeenCalledWith(false);
    });

    it("キャンセルボタンクリックで onOpenChange(false) が呼ばれる", async () => {
      const user = userEvent.setup();
      const props = setupDialog();

      const cancelButton = screen.getByRole("button", { name: "キャンセル" });
      await user.click(cancelButton);

      expect(props.onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe("リセット動作", () => {
    it("ダイアログを閉じると選択状態がリセットされる", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();

      const { rerender } = render(
        <PrecautionSnippetDialog
          open
          onOpenChange={onOpenChange}
          onSelect={vi.fn()}
          currentCount={0}
        />
      );

      // 選択する
      const snippet = getFirstSnippetByCategory("breathing");
      await user.click(screen.getByRole("button", { name: snippet.value }));
      expect(screen.getByText(/選択中: 1 件/)).toBeInTheDocument();

      // キャンセルでダイアログを閉じる
      const cancelButton = screen.getByRole("button", { name: "キャンセル" });
      await user.click(cancelButton);

      // 再度開く
      rerender(
        <PrecautionSnippetDialog
          open
          onOpenChange={onOpenChange}
          onSelect={vi.fn()}
          currentCount={0}
        />
      );

      // 選択状態がリセットされている
      expect(screen.getByText(/選択中: 0 件/)).toBeInTheDocument();
    });
  });

  describe("マイ定型文", () => {
    it("登録がなければ案内を表示する", () => {
      setupDialog();

      expect(screen.getByText(CUSTOM_SNIPPET_EMPTY_MESSAGE)).toBeInTheDocument();
    });

    it("入力した定型文を前後の空白を除いて登録し、入力欄を空にする", async () => {
      const user = userEvent.setup();
      setupDialog();

      const input = screen.getByRole("textbox", {
        name: CUSTOM_SNIPPET_INPUT_LABEL,
      });
      await user.type(input, "  息を止めない  ");
      await user.click(
        screen.getByRole("button", { name: CUSTOM_SNIPPET_ADD_LABEL })
      );

      expect(mockAddCustomSnippet).toHaveBeenCalledWith("息を止めない");
      expect(input).toHaveValue("");
    });

    it("Enter キーでも登録できる", async () => {
      const user = userEvent.setup();
      setupDialog();

      await user.type(
        screen.getByRole("textbox", { name: CUSTOM_SNIPPET_INPUT_LABEL }),
        "息を止めない{Enter}"
      );

      expect(mockAddCustomSnippet).toHaveBeenCalledWith("息を止めない");
    });

    it("組み込み・登録済みと同じ文言は登録せず、案内を表示する", async () => {
      const user = userEvent.setup();
      mockUseLiveQuery.mockReturnValue([CUSTOM_SNIPPET]);
      setupDialog();
      const input = screen.getByRole("textbox", {
        name: CUSTOM_SNIPPET_INPUT_LABEL,
      });
      const builtIn = getFirstSnippetByCategory("safety").value;

      await user.type(input, `${builtIn}{Enter}`);
      expect(screen.getByRole("alert")).toHaveTextContent(
        CUSTOM_SNIPPET_DUPLICATE_MESSAGE
      );

      await user.clear(input);
      await user.type(input, `${CUSTOM_SNIPPET.value}{Enter}`);
      expect(screen.getByRole("alert")).toHaveTextContent(
        CUSTOM_SNIPPET_DUPLICATE_MESSAGE
      );

      expect(mockAddCustomSnippet).not.toHaveBeenCalled();
    });

    it("保存に失敗したら入力した文言を戻す", async () => {
      const user = userEvent.setup();
      mockAddCustomSnippet.mockRejectedValue(new Error("failed"));
      setupDialog();
      const input = screen.getByRole("textbox", {
        name: CUSTOM_SNIPPET_INPUT_LABEL,
      });

      await user.type(input, "息を止めない{Enter}");

      await waitFor(() => {
        expect(input).toHaveValue("息を止めない");
      });
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    it("登録済みのマイ定型文を選んで追加できる", async () => {
      const user = userEvent.setup();
      mockUseLiveQuery.mockReturnValue([CUSTOM_SNIPPET]);
      const props = setupDialog();

      await user.click(
        screen.getByRole("button", { name: CUSTOM_SNIPPET.value })
      );
      await user.click(
        screen.getByRole("button", { name: SNIPPET_ADD_BUTTON_LABEL })
      );

      expect(props.onSelect).toHaveBeenCalledWith([CUSTOM_SNIPPET.value]);
    });

    it("一覧では **太字** の記号を外して見せ、追加するときは記号付きのまま渡す", async () => {
      const user = userEvent.setup();
      mockUseLiveQuery.mockReturnValue([
        { ...CUSTOM_SNIPPET, value: "息を**止めない**" },
      ]);
      const props = setupDialog();

      expect(
        screen.getByRole("button", {
          name: `${CUSTOM_SNIPPET_DELETE_LABEL}: 息を止めない`,
        })
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "息を止めない" }));
      await user.click(
        screen.getByRole("button", { name: SNIPPET_ADD_BUTTON_LABEL })
      );

      expect(props.onSelect).toHaveBeenCalledWith(["息を**止めない**"]);
    });

    it("マイ定型文は削除でき、組み込みの定型文には削除ボタンがない", async () => {
      const user = userEvent.setup();
      mockUseLiveQuery.mockReturnValue([CUSTOM_SNIPPET]);
      setupDialog();

      const deleteButtons = screen.getAllByRole("button", {
        name: new RegExp(CUSTOM_SNIPPET_DELETE_LABEL),
      });
      expect(deleteButtons).toHaveLength(1);

      await user.click(
        screen.getByRole("button", {
          name: `${CUSTOM_SNIPPET_DELETE_LABEL}: ${CUSTOM_SNIPPET.value}`,
        })
      );

      expect(mockDeleteCustomSnippet).toHaveBeenCalledWith(CUSTOM_SNIPPET.id);
    });

    it("HTML タグのみの入力は登録せずエラーを表示し、タグ付き重複も登録しない", async () => {
      const user = userEvent.setup();
      mockUseLiveQuery.mockReturnValue([CUSTOM_SNIPPET]);
      setupDialog();
      const input = screen.getByRole("textbox", {
        name: CUSTOM_SNIPPET_INPUT_LABEL,
      });
      const builtIn = getFirstSnippetByCategory("safety").value;

      await user.type(input, "<b></b>{Enter}");
      expect(screen.getByRole("alert")).toHaveTextContent(
        CUSTOM_SNIPPET_INVALID_MESSAGE
      );

      await user.clear(input);
      await user.type(input, `<b> ${builtIn} </b>{Enter}`);
      expect(screen.getByRole("alert")).toHaveTextContent(
        CUSTOM_SNIPPET_DUPLICATE_MESSAGE
      );

      expect(mockAddCustomSnippet).not.toHaveBeenCalled();
    });

    it("マイ定型文の読み込み中は登録できない", async () => {
      const user = userEvent.setup();
      mockUseLiveQuery.mockReturnValue(undefined);
      setupDialog();
      const input = screen.getByRole("textbox", {
        name: CUSTOM_SNIPPET_INPUT_LABEL,
      });

      await user.type(input, "息を止めない");
      expect(
        screen.getByRole("button", { name: CUSTOM_SNIPPET_ADD_LABEL })
      ).toBeDisabled();

      await user.keyboard("{Enter}");
      expect(mockAddCustomSnippet).not.toHaveBeenCalled();
    });

    it("マイ定型文の削除に失敗したらエラートーストを出し、選択状態を維持する", async () => {
      const user = userEvent.setup();
      mockUseLiveQuery.mockReturnValue([CUSTOM_SNIPPET]);
      mockDeleteCustomSnippet.mockRejectedValueOnce(new Error("削除エラー"));
      setupDialog();

      await user.click(
        screen.getByRole("button", { name: CUSTOM_SNIPPET.value })
      );
      expect(screen.getByText(/選択中: 1 件/)).toBeInTheDocument();

      await user.click(
        screen.getByRole("button", {
          name: `${CUSTOM_SNIPPET_DELETE_LABEL}: ${CUSTOM_SNIPPET.value}`,
        })
      );

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith("削除エラー");
      });
      expect(screen.getByText(/選択中: 1 件/)).toBeInTheDocument();
    });

    it("選択した項目を追加して閉じると、マイ定型文の入力欄とエラーもリセットされる", async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      const { rerender } = render(
        <PrecautionSnippetDialog
          open
          onOpenChange={onOpenChange}
          onSelect={vi.fn()}
          currentCount={0}
        />
      );
      const builtIn = getFirstSnippetByCategory("breathing");
      const input = screen.getByRole("textbox", {
        name: CUSTOM_SNIPPET_INPUT_LABEL,
      });

      // 重複エラーを出した状態で組み込み定型文を追加して閉じる
      await user.type(input, `${builtIn.value}{Enter}`);
      expect(screen.getByRole("alert")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: builtIn.value }));
      await user.click(
        screen.getByRole("button", { name: SNIPPET_ADD_BUTTON_LABEL })
      );

      rerender(
        <PrecautionSnippetDialog
          open
          onOpenChange={onOpenChange}
          onSelect={vi.fn()}
          currentCount={0}
        />
      );

      expect(
        screen.getByRole("textbox", { name: CUSTOM_SNIPPET_INPUT_LABEL })
      ).toHaveValue("");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });
});
