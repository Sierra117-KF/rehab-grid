import {
  DESIGN_SETTINGS_LABEL,
  RIGHT_PANEL_CARD_TAB_LABEL,
} from "@rehab-grid/core/lib/constants";
import { type RightPanelTab } from "@rehab-grid/core/types";
import { EditorSidePanel } from "@rehab-grid/ui/components/editor/EditorSidePanel";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

/**
 * EditorSidePanel をレンダリングし、コールバックと開くタブを変える関数を返す
 */
function setupPanel(activeTab: RightPanelTab) {
  const onTabChange = vi.fn();
  const createPanel = (tab: RightPanelTab) => (
    <EditorSidePanel
      activeTab={tab}
      onTabChange={onTabChange}
      cardPanel={<p>カードの中身</p>}
      designPanel={
        <details>
          <summary>くわしい設定</summary>
          設定の中身
        </details>
      }
    />
  );
  const { rerender } = render(createPanel(activeTab));
  return {
    onTabChange,
    showTab: (tab: RightPanelTab) => rerender(createPanel(tab)),
  };
}

describe("EditorSidePanel", () => {
  it.each([
    { activeTab: "card", label: RIGHT_PANEL_CARD_TAB_LABEL },
    { activeTab: "design", label: DESIGN_SETTINGS_LABEL },
  ] as const)(
    "$activeTab のとき、そのタブだけが選択状態になり中身が見える",
    ({ activeTab, label }) => {
      setupPanel(activeTab);

      expect(screen.getByRole("tab", { selected: true })).toHaveAccessibleName(
        label
      );
      // 隠した側はロールで見つからないため、見えている 1 つだけが取れる
      expect(screen.getByRole("tabpanel")).toHaveAccessibleName(label);
    }
  );

  it("タブを押すと onTabChange に渡る", async () => {
    const user = userEvent.setup();
    const { onTabChange } = setupPanel("card");

    await user.click(screen.getByRole("tab", { name: DESIGN_SETTINGS_LABEL }));

    expect(onTabChange).toHaveBeenCalledExactlyOnceWith("design");
  });

  it("タブを行き来しても、開いた「くわしい設定」は開いたままになる", async () => {
    const user = userEvent.setup();
    const { showTab } = setupPanel("design");
    await user.click(screen.getByText("くわしい設定"));

    showTab("card");
    expect(screen.getByText("設定の中身")).not.toBeVisible();

    showTab("design");
    expect(screen.getByText("設定の中身")).toBeVisible();
  });
});
