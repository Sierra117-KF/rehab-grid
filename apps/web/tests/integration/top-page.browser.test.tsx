/**
 * トップページの操作 結合テスト（ブラウザモード）
 *
 * @remarks
 * テンプレートの棚から編集画面へ移る流れ（免責事項の同意を含む）と、見本の切り替えを検証する。
 * テンプレートを開く処理そのものは open-template.browser.test.ts で検証する
 */
import {
  BUTTON_CANCEL,
  SECURITY_DISCLAIMER_AGREE_BUTTON,
  SECURITY_DISCLAIMER_CHECKBOX_LABEL,
  SECURITY_DISCLAIMER_SESSION_KEY,
} from "@rehab-grid/core/lib/constants";
import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import { getTemplateById } from "@rehab-grid/core/lib/templates";
import { DisclaimerModalProvider } from "@rehab-grid/ui/components/layout/DisclaimerModalProvider";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { CreateSheetButton } from "../../src/components/top/CreateSheetButton";
import { LayoutPreview } from "../../src/components/top/LayoutPreview";
import { StepsSection } from "../../src/components/top/StepsSection";
import {
  SHELF_TEMPLATES,
  TemplateShelf,
} from "../../src/components/top/TemplateShelf";

const { mockPush, mockOpenTemplateInEditor } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockOpenTemplateInEditor: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/",
}));

vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return ({ src, alt, className }: Record<string, string>) =>
    createElement("img", { src, alt, className });
});

vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return (props: Record<string, unknown>) => createElement("a", props);
});

vi.mock("../../src/components/top/openTemplateInEditor", () => ({
  openTemplateInEditor: mockOpenTemplateInEditor,
}));

const FIRST_TEMPLATE = SHELF_TEMPLATES[0];
const FIRST_TEMPLATE_NAME = getTemplateById(FIRST_TEMPLATE.id)?.name ?? "";

/** 免責事項モーダルで、確認にチェックを入れて同意する */
async function agreeToDisclaimer() {
  await userEvent.click(
    page.getByRole("checkbox", { name: SECURITY_DISCLAIMER_CHECKBOX_LABEL })
  );
  await userEvent.click(
    page.getByRole("button", { name: SECURITY_DISCLAIMER_AGREE_BUTTON })
  );
}

describe("トップページ", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    useModalStore.setState({
      isSecurityDisclaimerOpen: false,
      afterConsent: null,
      isTemplateSelectOpen: false,
    });
    mockOpenTemplateInEditor.mockResolvedValue(undefined);
  });

  describe("テンプレートの棚", () => {
    it("代表のテンプレートがすべて存在する", () => {
      const missingIds = SHELF_TEMPLATES.map(({ id }) => id).filter(
        (id) => getTemplateById(id) === undefined
      );

      expect(missingIds).toEqual([]);
    });

    it("同意してからテンプレートを開き、開いている間は押せない", async () => {
      await render(
        <>
          <TemplateShelf />
          <DisclaimerModalProvider />
        </>
      );
      const template = page.getByRole("button", { name: FIRST_TEMPLATE_NAME });

      await userEvent.click(template);
      expect(mockOpenTemplateInEditor).not.toHaveBeenCalled();
      await agreeToDisclaimer();

      expect(mockOpenTemplateInEditor).toHaveBeenCalledExactlyOnceWith(
        FIRST_TEMPLATE.id,
        expect.anything()
      );
      await expect.element(template).toBeDisabled();
    });

    it("同意済みなら、モーダルを挟まずに開く", async () => {
      sessionStorage.setItem(SECURITY_DISCLAIMER_SESSION_KEY, "true");
      await render(<TemplateShelf />);

      await userEvent.click(
        page.getByRole("button", { name: FIRST_TEMPLATE_NAME })
      );

      expect(mockOpenTemplateInEditor).toHaveBeenCalledTimes(1);
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeFalsy();
    });

    it("編集画面のコードを読み込めなかったら、もう一度押せる状態に戻す", async () => {
      sessionStorage.setItem(SECURITY_DISCLAIMER_SESSION_KEY, "true");
      mockOpenTemplateInEditor.mockRejectedValue(new Error("offline"));
      await render(<TemplateShelf />);
      const template = page.getByRole("button", { name: FIRST_TEMPLATE_NAME });

      await userEvent.click(template);

      await expect.element(template).toBeEnabled();
    });

    it("キャンセルした後に「指導箋を作成」で同意しても、先ほどのテンプレートは開かない", async () => {
      await render(
        <>
          <TemplateShelf />
          <CreateSheetButton />
          <DisclaimerModalProvider />
        </>
      );

      await userEvent.click(
        page.getByRole("button", { name: FIRST_TEMPLATE_NAME })
      );
      await userEvent.click(page.getByRole("button", { name: BUTTON_CANCEL }));
      await userEvent.click(page.getByRole("button", { name: "指導箋を作成" }));
      await agreeToDisclaimer();

      expect(mockOpenTemplateInEditor).not.toHaveBeenCalled();
      expect(mockPush).toHaveBeenCalledExactlyOnceWith("/training");
    });

    it("「すべてのテンプレートを見る」は、一覧を開いた状態で編集画面へ移る", async () => {
      sessionStorage.setItem(SECURITY_DISCLAIMER_SESSION_KEY, "true");
      await render(<TemplateShelf />);

      await userEvent.click(
        page.getByRole("button", { name: "すべてのテンプレートを見る" })
      );

      expect(useModalStore.getState().isTemplateSelectOpen).toBeTruthy();
      expect(mockPush).toHaveBeenCalledWith("/training");
    });
  });

  it("レイアウトを切り替えると、用紙の向きとページ数の説明が変わる", async () => {
    await render(<LayoutPreview />);
    await expect
      .element(page.getByText("運動6つの見本：A4縦2ページ"))
      .toBeVisible();

    const slide = page.getByRole("button", { name: "スライド" });
    await userEvent.click(slide);

    await expect
      .element(page.getByText("運動6つの見本：A4横6ページ"))
      .toBeVisible();
    await expect.element(slide).toHaveAttribute("aria-pressed", "true");
  });

  it("運動を選ぶと選択が移り、動きは止められる", async () => {
    await render(<StepsSection />);
    const squat = page.getByRole("button", { name: "スクワット" });
    await expect.element(squat).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(squat);
    await expect.element(squat).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(page.getByRole("button", { name: "動きを止める" }));
    await expect
      .element(page.getByRole("button", { name: "動かす" }))
      .toBeVisible();
  });
});
