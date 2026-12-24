import {
  BUTTON_CLOSE,
  CARD_NUMBER_TOGGLE_LABEL,
  CHECK_TABLE_LABEL,
  DESIGN_SETTINGS_DESCRIPTION,
  DESIGN_SETTINGS_LABEL,
  DESIGN_SETTINGS_PRINT_COLOR_HEADING,
  ELDERLY_PRESET,
  PAGE_ORIENTATION_NARROW_NOTE,
  PAGE_ORIENTATION_SINGLE_COLUMN_NOTE,
  PAGE_ORIENTATION_SLIDE_NOTE,
  PATIENT_NAME_BOX_TOGGLE_LABEL,
  SHEET_DATE_MODE_LABEL,
  SHEET_HEADER_SLIDE_NOTE,
  TEXT_SCALE_SINGLE_COLUMN_NOTE,
  TEXT_SCALE_SLIDE_NOTE,
  THEME_COLOR_HEX_INVALID_MESSAGE,
  THEME_COLOR_HEX_LABEL,
  THEME_COLOR_MONOCHROME_NOTE,
  THEME_COLOR_PICKER_LABEL,
} from "@rehab-grid/core/lib/constants";
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import { type ResolvedProjectSettings } from "@rehab-grid/core/types";
import { DesignSettingsDialog } from "@rehab-grid/ui/components/editor/DesignSettingsDialog";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

/**
 * DesignSettingsDialog をレンダリングし、コールバックと再描画関数を返す
 */
function setupDialog(settings: Partial<ResolvedProjectSettings> = {}) {
  const props = {
    open: true,
    onOpenChange: vi.fn(),
    settings: { ...resolveProjectSettings(undefined), ...settings },
    onSettingsChange: vi.fn(),
  };
  const { rerender } = render(<DesignSettingsDialog {...props} />);
  return {
    props,
    rerenderWith: (next: Partial<ResolvedProjectSettings>) =>
      rerender(
        <DesignSettingsDialog
          {...props}
          settings={{ ...props.settings, ...next }}
        />
      ),
  };
}

/** セクション（見出し付きの region）内のボタンを取得 */
function getSectionButton(section: string, name: string | RegExp) {
  return within(screen.getByRole("region", { name: section })).getByRole(
    "button",
    { name }
  );
}

/** カラーコード入力欄を取得 */
function getHexInput() {
  return screen.getByRole("textbox", { name: THEME_COLOR_HEX_LABEL });
}

describe("DesignSettingsDialog", () => {
  it("タイトル・説明・各セクションが表示される", () => {
    setupDialog();

    expect(
      screen.getByRole("heading", { name: DESIGN_SETTINGS_LABEL })
    ).toBeInTheDocument();
    expect(screen.getByText(DESIGN_SETTINGS_DESCRIPTION)).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "レイアウト" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "テーマカラー" })
    ).toBeInTheDocument();
  });

  it("open=false のときは表示されない", () => {
    render(
      <DesignSettingsDialog
        open={false}
        onOpenChange={vi.fn()}
        settings={resolveProjectSettings(undefined)}
        onSettingsChange={vi.fn()}
      />
    );

    expect(screen.queryByText(DESIGN_SETTINGS_LABEL)).not.toBeInTheDocument();
  });

  describe("レイアウト", () => {
    it("現在の列数が選択状態になり、枠線色のクラスが切り替わる", () => {
      setupDialog({ layoutType: "grid3" });

      const selected = screen.getByRole("button", { name: "3列" });
      const unselected = screen.getByRole("button", { name: "2列" });
      expect(selected).toHaveAttribute("aria-pressed", "true");
      expect(selected).toHaveClass("border-orange-500");
      expect(unselected).toHaveAttribute("aria-pressed", "false");
      expect(unselected).toHaveClass("border-border");
    });

    it("列数を選ぶと onSettingsChange が呼ばれ、ダイアログは閉じない", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(screen.getByRole("button", { name: "4列" }));

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        layoutType: "grid4",
      });
      expect(props.onOpenChange).not.toHaveBeenCalled();
    });

    it("「スライド」を選ぶと layoutType に slide が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(getSectionButton("レイアウト", "スライド"));

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        layoutType: "slide",
      });
    });
  });

  describe("スライド", () => {
    it("用紙の向きは「横」を選択表示し、「自動」「縦」は選べず、理由を表示する", () => {
      setupDialog({ layoutType: "slide", pageOrientation: "auto" });

      const landscape = getSectionButton("用紙の向き（PDF）", "横");
      expect(landscape).toHaveAttribute("aria-pressed", "true");
      expect(landscape).toBeEnabled();
      expect(getSectionButton("用紙の向き（PDF）", "自動")).toBeDisabled();
      expect(getSectionButton("用紙の向き（PDF）", "縦")).toBeDisabled();
      expect(screen.getByText(PAGE_ORIENTATION_SLIDE_NOTE)).toBeInTheDocument();
    });

    it("「横」を押しても保存してある向きを書き換えない", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog({
        layoutType: "slide",
        pageOrientation: "portrait",
      });

      await user.click(getSectionButton("用紙の向き（PDF）", "横"));

      expect(props.onSettingsChange).not.toHaveBeenCalled();
    });

    it("文字サイズとヘッダーの扱いの注記を表示する", () => {
      setupDialog({ layoutType: "slide" });

      expect(screen.getByText(TEXT_SCALE_SLIDE_NOTE)).toBeInTheDocument();
      expect(screen.getByText(SHEET_HEADER_SLIDE_NOTE)).toBeInTheDocument();
    });

    it("スライド以外では注記を表示しない", () => {
      setupDialog({ layoutType: "grid2" });

      expect(
        screen.queryByText(PAGE_ORIENTATION_SLIDE_NOTE)
      ).not.toBeInTheDocument();
      expect(screen.queryByText(TEXT_SCALE_SLIDE_NOTE)).not.toBeInTheDocument();
      expect(screen.queryByText(SHEET_HEADER_SLIDE_NOTE)).not.toBeInTheDocument();
    });
  });

  describe("テーマカラー", () => {
    it("プリセットを選ぶと mergeKey 付きで onSettingsChange が呼ばれる", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(screen.getByRole("button", { name: "エメラルド" }));

      expect(props.onSettingsChange).toHaveBeenCalledWith(
        { themeColor: "#059669" },
        { mergeKey: "settings:themeColor" }
      );
    });

    it("現在の色のプリセットが選択状態になり、枠線色のクラスで区別される（大文字の HEX でも一致する）", () => {
      setupDialog({ themeColor: "#C2410C" });

      const selected = screen.getByRole("button", { name: "オレンジ" });
      const unselected = screen.getByRole("button", { name: "ブルー" });
      expect(selected).toHaveAttribute("aria-pressed", "true");
      expect(selected).toHaveClass("border-foreground");
      expect(unselected).toHaveClass("border-transparent");
      expect(getHexInput()).toHaveValue("#c2410c");
    });

    it("カラーピッカーで選んだ色が onSettingsChange に渡される", () => {
      const { props } = setupDialog();

      fireEvent.input(screen.getByLabelText(THEME_COLOR_PICKER_LABEL), {
        target: { value: "#123456" },
      });

      expect(props.onSettingsChange).toHaveBeenCalledWith(
        { themeColor: "#123456" },
        { mergeKey: "settings:themeColor" }
      );
    });

    it("カラーコードは正しい形式になった時点で小文字にして反映する", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.clear(getHexInput());
      await user.type(getHexInput(), "#ABCDE");
      expect(props.onSettingsChange).not.toHaveBeenCalled();
      expect(screen.getByText(THEME_COLOR_HEX_INVALID_MESSAGE)).toBeInTheDocument();

      await user.type(getHexInput(), "F");
      expect(props.onSettingsChange).toHaveBeenCalledExactlyOnceWith(
        { themeColor: "#abcdef" },
        { mergeKey: "settings:themeColor" }
      );
    });

    it("不正なカラーコードのままフォーカスが外れると現在の色に戻る", async () => {
      const user = userEvent.setup();
      setupDialog();

      await user.clear(getHexInput());
      await user.type(getHexInput(), "#12");
      await user.tab();

      expect(getHexInput()).toHaveValue("#3b82f6");
      expect(
        screen.queryByText(THEME_COLOR_HEX_INVALID_MESSAGE)
      ).not.toBeInTheDocument();
    });

    it("外部（Undo 等）で色が変わるとカラーコード欄も追従する", () => {
      const { rerenderWith } = setupDialog();

      rerenderWith({ themeColor: "#7c3aed" });

      expect(getHexInput()).toHaveValue("#7c3aed");
    });

    it("白黒モードのときだけ、テーマカラーが反映されない注意を表示する", () => {
      const { rerenderWith } = setupDialog({ printColorMode: "color" });
      expect(
        screen.queryByText(THEME_COLOR_MONOCHROME_NOTE)
      ).not.toBeInTheDocument();

      rerenderWith({ printColorMode: "monochrome" });
      expect(screen.getByText(THEME_COLOR_MONOCHROME_NOTE)).toBeInTheDocument();
    });
  });

  describe("用紙の向き", () => {
    it("向きを選ぶと onSettingsChange に pageOrientation が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(getSectionButton("用紙の向き（PDF）", "横"));

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        pageOrientation: "landscape",
      });
    });

    it("1列のときは横向きを選べず、理由を表示する", () => {
      setupDialog({ layoutType: "grid1" });

      expect(getSectionButton("用紙の向き（PDF）", "横")).toBeDisabled();
      expect(getSectionButton("用紙の向き（PDF）", "縦")).toBeEnabled();
      expect(
        screen.getByText(PAGE_ORIENTATION_SINGLE_COLUMN_NOTE)
      ).toBeInTheDocument();
    });

    it("4列 × 縦向きのときだけ、カードが細くなる注意を表示する", () => {
      const { rerenderWith } = setupDialog({
        layoutType: "grid4",
        pageOrientation: "portrait",
      });
      expect(screen.getByText(PAGE_ORIENTATION_NARROW_NOTE)).toBeInTheDocument();

      rerenderWith({ pageOrientation: "auto" });
      expect(
        screen.queryByText(PAGE_ORIENTATION_NARROW_NOTE)
      ).not.toBeInTheDocument();
    });
  });

  describe("用途別プリセット", () => {
    /** 「高齢者向け」のチェックボックスを取得 */
    function getElderlyCheckbox() {
      return screen.getByRole("checkbox", { name: /高齢者向け/ });
    }

    it.each([
      { name: /標準カラー/, printColorMode: "color" },
      { name: /白黒・インク節約/, printColorMode: "monochrome" },
    ])("色の 2 択（$name）は印刷の色だけを変える", async (preset) => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(getSectionButton("用途別プリセット", preset.name));

      expect(props.onSettingsChange).toHaveBeenCalledExactlyOnceWith({
        printColorMode: preset.printColorMode,
      });
    });

    it("「高齢者向け」を ON にすると、大きめの文字とカード番号をまとめて適用する", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(getElderlyCheckbox());

      expect(props.onSettingsChange).toHaveBeenCalledExactlyOnceWith({
        textScale: "large",
        showCardNumbers: true,
      });
    });

    it("「高齢者向け」は枠の中の説明文をクリックしても 1 回だけ切り替わる", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(screen.getByText(ELDERLY_PRESET.description));

      expect(props.onSettingsChange).toHaveBeenCalledExactlyOnceWith(
        ELDERLY_PRESET.onSettings
      );
    });

    it("色の 2 択のグループ名は「印刷の色」で、「高齢者向け」を含まない", () => {
      setupDialog();

      const group = within(
        screen.getByRole("region", { name: "用途別プリセット" })
      ).getByRole("group", { name: DESIGN_SETTINGS_PRINT_COLOR_HEADING });

      expect(within(group).getAllByRole("button")).toHaveLength(2);
      expect(group).not.toContainElement(getElderlyCheckbox());
    });

    it("「高齢者向け」を OFF にすると、標準の文字・番号なしに戻す", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog({
        textScale: "large",
        showCardNumbers: true,
      });

      await user.click(getElderlyCheckbox());

      expect(props.onSettingsChange).toHaveBeenCalledExactlyOnceWith({
        textScale: "standard",
        showCardNumbers: false,
      });
    });

    it.each(["color", "monochrome"] as const)(
      "印刷の色が %s のとき、色の選択状態は「高齢者向け」の ON/OFF に影響されない",
      (printColorMode) => {
        const { rerenderWith } = setupDialog({ printColorMode });
        const expectColorSelection = () => {
          expect(
            getSectionButton("用途別プリセット", /標準カラー/)
          ).toHaveAttribute("aria-pressed", String(printColorMode === "color"));
          expect(
            getSectionButton("用途別プリセット", /白黒・インク節約/)
          ).toHaveAttribute(
            "aria-pressed",
            String(printColorMode === "monochrome")
          );
        };
        expect(getElderlyCheckbox()).not.toBeChecked();
        expectColorSelection();

        rerenderWith({ textScale: "large", showCardNumbers: true });

        expect(getElderlyCheckbox()).toBeChecked();
        expectColorSelection();
      }
    );

    it("文字サイズとカード番号の片方だけがそろっているときは「高齢者向け」を OFF と表示する", () => {
      const { rerenderWith } = setupDialog({ textScale: "large" });
      expect(getElderlyCheckbox()).not.toBeChecked();

      rerenderWith({ textScale: "standard", showCardNumbers: true });
      expect(getElderlyCheckbox()).not.toBeChecked();
    });
  });

  describe("印刷の色・文字サイズ・カード番号", () => {
    it("白黒を選ぶと printColorMode が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(getSectionButton("印刷の色", "白黒"));

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        printColorMode: "monochrome",
      });
    });

    it("文字サイズ「大きめ」を選ぶと textScale が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(getSectionButton("文字サイズ", "大きめ"));

      expect(props.onSettingsChange).toHaveBeenCalledWith({ textScale: "large" });
    });

    it("1列のときは「1列は常に大きめ」と表示する", () => {
      setupDialog({ layoutType: "grid1" });

      expect(screen.getByText(TEXT_SCALE_SINGLE_COLUMN_NOTE)).toBeInTheDocument();
    });

    it("カード番号のチェックで showCardNumbers を切り替える", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(
        screen.getByRole("checkbox", { name: CARD_NUMBER_TOGGLE_LABEL })
      );

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        showCardNumbers: true,
      });
    });
  });

  describe("用量のラベル", () => {
    function getLabelInput(defaultLabel: string) {
      return screen.getByRole("textbox", { name: `「${defaultLabel}」の欄` });
    }

    it("候補を選ぶと、そのキーだけを差し替えた 3 キーの値が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(
        screen.getByRole("button", { name: "「回数」の欄を「秒数」にする" })
      );

      expect(props.onSettingsChange).toHaveBeenCalledWith(
        { dosageLabels: { reps: "秒数", sets: "セット", frequency: "頻度" } },
        undefined
      );
    });

    it("自由入力は入力のたびに、欄ごとの mergeKey 付きで反映する", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.clear(getLabelInput("頻度"));
      await user.type(getLabelInput("頻度"), "強度");

      expect(props.onSettingsChange).toHaveBeenLastCalledWith(
        { dosageLabels: { reps: "回数", sets: "セット", frequency: "強度" } },
        { mergeKey: "settings:dosageLabels:frequency" }
      );
    });

    it("空欄にするとデフォルトのラベルを反映し、入力中は空欄のまま表示する", async () => {
      const user = userEvent.setup();
      const { props, rerenderWith } = setupDialog({
        dosageLabels: { reps: "秒数", sets: "セット", frequency: "頻度" },
      });

      await user.clear(getLabelInput("回数"));

      expect(props.onSettingsChange).toHaveBeenLastCalledWith(
        { dosageLabels: { reps: "回数", sets: "セット", frequency: "頻度" } },
        { mergeKey: "settings:dosageLabels:reps" }
      );
      // 親が反映した値で再描画しても、入力中の空欄は保つ
      rerenderWith({
        dosageLabels: { reps: "回数", sets: "セット", frequency: "頻度" },
      });
      expect(getLabelInput("回数")).toHaveValue("");

      // フォーカスが外れたら反映済みの値を表示する
      await user.tab();
      expect(getLabelInput("回数")).toHaveValue("回数");
    });

    it("外部（Undo・プリセット等）でラベルが変わると入力欄も追従する", () => {
      const { rerenderWith } = setupDialog();

      rerenderWith({
        dosageLabels: { reps: "回数", sets: "左右", frequency: "頻度" },
      });

      expect(getLabelInput("セット")).toHaveValue("左右");
    });
  });

  describe("ヘッダー・チェック表（PDF・PowerPoint）", () => {
    const defaultHeader = resolveProjectSettings(undefined).header;

    it("氏名欄のチェックを外すと showPatientNameBox: false のヘッダーが渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(
        screen.getByRole("checkbox", { name: PATIENT_NAME_BOX_TOGGLE_LABEL })
      );

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        header: { ...defaultHeader, showPatientNameBox: false },
      });
    });

    it("日付欄「記入欄」を選ぶと dateMode が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(
        within(
          screen.getByRole("group", { name: SHEET_DATE_MODE_LABEL })
        ).getByRole("button", { name: "記入欄" })
      );

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        header: { ...defaultHeader, dateMode: "blank" },
      });
    });

    it("実施チェック表「1か月」を選ぶと checkTable が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupDialog();

      await user.click(
        within(screen.getByRole("group", { name: CHECK_TABLE_LABEL })).getByRole(
          "button",
          { name: "1か月" }
        )
      );

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        checkTable: "monthly",
      });
    });

    it("セクション指定で開くと、氏名欄のチェックボックスにフォーカスする", () => {
      render(
        <DesignSettingsDialog
          open
          onOpenChange={vi.fn()}
          settings={resolveProjectSettings(undefined)}
          onSettingsChange={vi.fn()}
          initialSection="sheet"
        />
      );

      expect(
        screen.getByRole("checkbox", { name: PATIENT_NAME_BOX_TOGGLE_LABEL })
      ).toHaveFocus();
    });
  });

  it("「閉じる」で onOpenChange(false) が呼ばれる", async () => {
    const user = userEvent.setup();
    const { props } = setupDialog();

    await user.click(screen.getByRole("button", { name: BUTTON_CLOSE }));

    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });
});
