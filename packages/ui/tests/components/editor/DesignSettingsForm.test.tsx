import {
  CARD_NUMBER_TOGGLE_LABEL,
  CHECK_TABLE_LABEL,
  CHECK_TABLE_NOTES,
  DESIGN_SETTINGS_ADVANCED_LABEL,
  MONOCHROME_TOGGLE_LABEL,
  PAGE_ORIENTATION_NARROW_NOTE,
  PAGE_ORIENTATION_SINGLE_COLUMN_NOTE,
  PAGE_ORIENTATION_SLIDE_NOTE,
  PATIENT_NAME_BOX_TOGGLE_LABEL,
  SHEET_DATE_MODE_LABEL,
  SHEET_HEADER_SLIDE_NOTE,
  TEXT_SCALE_HINT,
  TEXT_SCALE_PPTX_NOTE,
  TEXT_SCALE_SMALL_HINT,
  THEME_COLOR_HEX_INVALID_MESSAGE,
  THEME_COLOR_HEX_LABEL,
  THEME_COLOR_MONOCHROME_NOTE,
  THEME_COLOR_PICKER_LABEL,
} from "@rehab-grid/core/lib/constants";
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import { type ResolvedProjectSettings } from "@rehab-grid/core/types";
import { DesignSettingsForm } from "@rehab-grid/ui/components/editor/DesignSettingsForm";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * DesignSettingsForm をレンダリングし、コールバックと再描画関数を返す
 */
function setupForm(settings: Partial<ResolvedProjectSettings> = {}) {
  const props = {
    settings: { ...resolveProjectSettings(undefined), ...settings },
    onSettingsChange: vi.fn(),
  };
  const { rerender } = render(<DesignSettingsForm {...props} />);
  return {
    props,
    rerenderWith: (next: Partial<ResolvedProjectSettings>) =>
      rerender(
        <DesignSettingsForm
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

// jsdom にないため用意する（「詳細設定」を開いたときのスクロールで使う）
const mockScrollIntoView = vi.fn();
const mockMatchMedia = vi.fn();

describe("DesignSettingsForm", () => {
  beforeEach(() => {
    mockMatchMedia.mockReturnValue({ matches: false });
    vi.stubGlobal("matchMedia", mockMatchMedia);
    Element.prototype.scrollIntoView = mockScrollIntoView;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    // unstubAllGlobals はプロトタイプを戻さないため、足したものを取り除く
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it("各セクションが表示される", () => {
    setupForm();

    expect(
      screen.getByRole("region", { name: "レイアウト" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "テーマカラー" })
    ).toBeInTheDocument();
  });

  it("使う頻度の低い設定は、「詳細設定」を開くまで隠す", async () => {
    const user = userEvent.setup();
    setupForm();
    const getOrientationRegion = () =>
      screen.getByRole("region", { name: "用紙の向き（PDF）" });
    expect(getOrientationRegion()).not.toBeVisible();
    expect(getHexInput()).not.toBeVisible();

    await user.click(screen.getByText(DESIGN_SETTINGS_ADVANCED_LABEL));

    expect(getOrientationRegion()).toBeVisible();
    expect(getHexInput()).toBeVisible();
  });

  it.each([
    { name: "なめらかに", prefersReducedMotion: false, behavior: "smooth" },
    {
      name: "動きを減らす設定ならすぐに",
      prefersReducedMotion: true,
      behavior: "auto",
    },
  ])(
    "「詳細設定」を開くと、中身が見える位置まで $name スクロールする（閉じるときは動かさない）",
    async ({ prefersReducedMotion, behavior }) => {
      mockMatchMedia.mockReturnValue({ matches: prefersReducedMotion });
      const user = userEvent.setup();
      setupForm();
      const summary = screen.getByText(DESIGN_SETTINGS_ADVANCED_LABEL);

      await user.click(summary);
      await waitFor(() => {
        expect(mockScrollIntoView).toHaveBeenCalledExactlyOnceWith({
          behavior,
          block: "nearest",
        });
      });

      // toggle イベントは開閉のあとに非同期で届くため、届くまで待つ
      const details = screen
        .getAllByRole("group")
        .find((element) => element.tagName === "DETAILS");
      const toggled = new Promise((resolve) => {
        details?.addEventListener("toggle", resolve, { once: true });
      });
      await user.click(summary);
      await toggled;
      expect(details).not.toHaveAttribute("open");
      expect(mockScrollIntoView).toHaveBeenCalledTimes(1);
    }
  );

  describe("レイアウト", () => {
    it("現在の列数が選択状態になり、枠線色のクラスが切り替わる", () => {
      setupForm({ layoutType: "grid3" });

      const selected = screen.getByRole("button", { name: "3列" });
      const unselected = screen.getByRole("button", { name: "2列" });
      expect(selected).toHaveAttribute("aria-pressed", "true");
      expect(selected).toHaveClass("border-orange-500");
      expect(unselected).toHaveAttribute("aria-pressed", "false");
      expect(unselected).toHaveClass("border-border");
    });

    it("列数を選ぶと onSettingsChange に layoutType が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

      await user.click(screen.getByRole("button", { name: "4列" }));

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        layoutType: "grid4",
      });
    });

    it("「スライド」を選ぶと layoutType に slide が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

      await user.click(getSectionButton("レイアウト", "スライド"));

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        layoutType: "slide",
      });
    });
  });

  describe("スライド", () => {
    it("用紙の向きは「横」を選択表示し、「自動」「縦」は選べず、理由を表示する", () => {
      setupForm({ layoutType: "slide", pageOrientation: "auto" });

      const landscape = getSectionButton("用紙の向き（PDF）", "横");
      expect(landscape).toHaveAttribute("aria-pressed", "true");
      expect(landscape).toBeEnabled();
      expect(getSectionButton("用紙の向き（PDF）", "自動")).toBeDisabled();
      expect(getSectionButton("用紙の向き（PDF）", "縦")).toBeDisabled();
      expect(screen.getByText(PAGE_ORIENTATION_SLIDE_NOTE)).toBeInTheDocument();
    });

    it("「横」を押しても保存してある向きを書き換えない", async () => {
      const user = userEvent.setup();
      const { props } = setupForm({
        layoutType: "slide",
        pageOrientation: "portrait",
      });

      await user.click(getSectionButton("用紙の向き（PDF）", "横"));

      expect(props.onSettingsChange).not.toHaveBeenCalled();
    });

    it("ヘッダーの扱いの注記を表示する", () => {
      setupForm({ layoutType: "slide" });

      expect(screen.getByText(SHEET_HEADER_SLIDE_NOTE)).toBeInTheDocument();
    });

    it("スライド以外では注記を表示しない", () => {
      setupForm({ layoutType: "grid2" });

      expect(
        screen.queryByText(PAGE_ORIENTATION_SLIDE_NOTE)
      ).not.toBeInTheDocument();
      expect(screen.queryByText(SHEET_HEADER_SLIDE_NOTE)).not.toBeInTheDocument();
    });
  });

  describe("テーマカラー", () => {
    it("プリセットを選ぶと mergeKey 付きで onSettingsChange が呼ばれる", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

      await user.click(screen.getByRole("button", { name: "エメラルド" }));

      expect(props.onSettingsChange).toHaveBeenCalledWith(
        { themeColor: "#059669" },
        { mergeKey: "settings:themeColor" }
      );
    });

    it("現在の色のプリセットが選択状態になり、枠線色のクラスで区別される（大文字の HEX でも一致する）", () => {
      setupForm({ themeColor: "#C2410C" });

      const selected = screen.getByRole("button", { name: "オレンジ" });
      const unselected = screen.getByRole("button", { name: "ブルー" });
      expect(selected).toHaveAttribute("aria-pressed", "true");
      expect(selected).toHaveClass("border-foreground");
      expect(unselected).toHaveClass("border-transparent");
      expect(getHexInput()).toHaveValue("#c2410c");
    });

    it("カラーピッカーで選んだ色が onSettingsChange に渡される", () => {
      const { props } = setupForm();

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
      const { props } = setupForm();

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
      setupForm();

      await user.clear(getHexInput());
      await user.type(getHexInput(), "#12");
      await user.tab();

      expect(getHexInput()).toHaveValue("#3b82f6");
      expect(
        screen.queryByText(THEME_COLOR_HEX_INVALID_MESSAGE)
      ).not.toBeInTheDocument();
    });

    it("外部（Undo 等）で色が変わるとカラーコード欄も追従する", () => {
      const { rerenderWith } = setupForm();

      rerenderWith({ themeColor: "#7c3aed" });

      expect(getHexInput()).toHaveValue("#7c3aed");
    });

    it("白黒モードのときだけ、テーマカラーが反映されない注意を表示する", () => {
      const { rerenderWith } = setupForm({ printColorMode: "color" });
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
      const { props } = setupForm();

      await user.click(getSectionButton("用紙の向き（PDF）", "横"));

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        pageOrientation: "landscape",
      });
    });

    it("1列のときは横向きを選べず、理由を表示する", () => {
      setupForm({ layoutType: "grid1" });

      expect(getSectionButton("用紙の向き（PDF）", "横")).toBeDisabled();
      expect(getSectionButton("用紙の向き（PDF）", "縦")).toBeEnabled();
      expect(
        screen.getByText(PAGE_ORIENTATION_SINGLE_COLUMN_NOTE)
      ).toBeInTheDocument();
    });

    it("4列 × 縦向きのときだけ、カードが細くなる注意を表示する", () => {
      const { rerenderWith } = setupForm({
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

  describe("文字の大きさ・カード番号・白黒印刷", () => {
    it("「大」を選ぶと textScale が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

      await user.click(getSectionButton("文字の大きさ", "大"));

      expect(props.onSettingsChange).toHaveBeenCalledExactlyOnceWith({
        textScale: "xlarge",
      });
    });

    it("「小」では選び方の目安を、「中」以上では「小」が向く場面と PowerPoint の注意を表示する", () => {
      const { rerenderWith } = setupForm();
      expect(screen.getByText(TEXT_SCALE_HINT)).toBeInTheDocument();
      expect(screen.queryByText(TEXT_SCALE_SMALL_HINT)).not.toBeInTheDocument();
      expect(screen.queryByText(TEXT_SCALE_PPTX_NOTE)).not.toBeInTheDocument();

      for (const textScale of ["large", "xlarge"] as const) {
        rerenderWith({ textScale });

        expect(screen.queryByText(TEXT_SCALE_HINT)).not.toBeInTheDocument();
        expect(screen.getByText(TEXT_SCALE_SMALL_HINT)).toBeInTheDocument();
        expect(screen.getByText(TEXT_SCALE_PPTX_NOTE)).toBeInTheDocument();
      }
    });

    it("カード番号のスイッチで showCardNumbers を切り替える", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

      await user.click(
        screen.getByRole("switch", { name: CARD_NUMBER_TOGGLE_LABEL })
      );

      expect(props.onSettingsChange).toHaveBeenCalledExactlyOnceWith({
        showCardNumbers: true,
      });
    });

    it.each([
      { from: "color", to: "monochrome" },
      { from: "monochrome", to: "color" },
    ] as const)(
      "白黒印刷用のスイッチで printColorMode を $from から $to に切り替える",
      async ({ from, to }) => {
        const user = userEvent.setup();
        const { props } = setupForm({ printColorMode: from });
        const toggle = screen.getByRole("switch", {
          name: MONOCHROME_TOGGLE_LABEL,
        });
        expect(toggle).toHaveAttribute(
          "aria-checked",
          String(from === "monochrome")
        );

        await user.click(toggle);

        expect(props.onSettingsChange).toHaveBeenCalledExactlyOnceWith({
          printColorMode: to,
        });
      }
    );
  });

  describe("用量のラベル", () => {
    function getLabelInput(defaultLabel: string) {
      return screen.getByRole("textbox", { name: `「${defaultLabel}」の欄` });
    }

    it("候補を選ぶと、そのキーだけを差し替えた 3 キーの値が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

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
      const { props } = setupForm();

      await user.clear(getLabelInput("頻度"));
      await user.type(getLabelInput("頻度"), "強度");

      expect(props.onSettingsChange).toHaveBeenLastCalledWith(
        { dosageLabels: { reps: "回数", sets: "セット", frequency: "強度" } },
        { mergeKey: "settings:dosageLabels:frequency" }
      );
    });

    it("空欄にするとデフォルトのラベルを反映し、入力中は空欄のまま表示する", async () => {
      const user = userEvent.setup();
      const { props, rerenderWith } = setupForm({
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

    it("外部（Undo 等）でラベルが変わると入力欄も追従する", () => {
      const { rerenderWith } = setupForm();

      rerenderWith({
        dosageLabels: { reps: "回数", sets: "左右", frequency: "頻度" },
      });

      expect(getLabelInput("セット")).toHaveValue("左右");
    });
  });

  describe("ヘッダー・チェック表（PDF・PowerPoint）", () => {
    const defaultHeader = resolveProjectSettings(undefined).header;

    it("氏名欄のスイッチを切ると showPatientNameBox: false のヘッダーが渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

      await user.click(
        screen.getByRole("switch", { name: PATIENT_NAME_BOX_TOGGLE_LABEL })
      );

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        header: { ...defaultHeader, showPatientNameBox: false },
      });
    });

    it("日付欄「記入欄」を選ぶと dateMode が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

      await user.selectOptions(
        screen.getByRole("combobox", { name: SHEET_DATE_MODE_LABEL }),
        "記入欄"
      );

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        header: { ...defaultHeader, dateMode: "blank" },
      });
    });

    it("実施チェック表「1か月」を選ぶと checkTable が渡される", async () => {
      const user = userEvent.setup();
      const { props } = setupForm();

      await user.selectOptions(
        screen.getByRole("combobox", { name: CHECK_TABLE_LABEL }),
        "1か月"
      );

      expect(props.onSettingsChange).toHaveBeenCalledWith({
        checkTable: "monthly",
      });
    });

    it("チェック表の出力先は、選んだ種類の分だけ表示する", () => {
      const { rerenderWith } = setupForm();
      expect(
        screen.queryByText(CHECK_TABLE_NOTES.weekly)
      ).not.toBeInTheDocument();

      rerenderWith({ checkTable: "monthly" });

      expect(screen.getByText(CHECK_TABLE_NOTES.monthly)).toBeInTheDocument();
      expect(
        screen.queryByText(CHECK_TABLE_NOTES.weekly)
      ).not.toBeInTheDocument();
    });
  });
});
