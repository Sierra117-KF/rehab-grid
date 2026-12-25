import {
  BUTTON_CLOSE,
  DESIGN_SETTINGS_DESCRIPTION,
  DESIGN_SETTINGS_LABEL,
  PATIENT_NAME_BOX_TOGGLE_LABEL,
} from "@rehab-grid/core/lib/constants";
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import { type DesignSettingsSection } from "@rehab-grid/core/types";
import { DesignSettingsDialog } from "@rehab-grid/ui/components/editor/DesignSettingsDialog";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

/**
 * DesignSettingsDialog をレンダリングし、コールバックを返す
 */
function setupDialog({
  open = true,
  initialSection,
}: { open?: boolean; initialSection?: DesignSettingsSection } = {}) {
  const props = { onOpenChange: vi.fn(), onSettingsChange: vi.fn() };
  render(
    <DesignSettingsDialog
      open={open}
      settings={resolveProjectSettings(undefined)}
      initialSection={initialSection}
      {...props}
    />
  );
  return props;
}

/** 氏名欄のスイッチを取得 */
function getPatientNameSwitch() {
  return screen.getByRole("switch", { name: PATIENT_NAME_BOX_TOGGLE_LABEL });
}

// 設定項目ごとの動作は DesignSettingsForm.test.tsx で確かめる
describe("DesignSettingsDialog", () => {
  it("タイトル・説明・設定が表示される", () => {
    setupDialog();

    expect(
      screen.getByRole("heading", { name: DESIGN_SETTINGS_LABEL })
    ).toBeInTheDocument();
    expect(screen.getByText(DESIGN_SETTINGS_DESCRIPTION)).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "レイアウト" })
    ).toBeInTheDocument();
  });

  it("open=false のときは表示されない", () => {
    setupDialog({ open: false });

    expect(screen.queryByText(DESIGN_SETTINGS_LABEL)).not.toBeInTheDocument();
  });

  it("設定を変えても、ダイアログは閉じない", async () => {
    const user = userEvent.setup();
    const props = setupDialog();

    await user.click(screen.getByRole("button", { name: "4列" }));

    expect(props.onSettingsChange).toHaveBeenCalledWith({
      layoutType: "grid4",
    });
    expect(props.onOpenChange).not.toHaveBeenCalled();
  });

  it("セクション指定で開くと、氏名欄のスイッチにフォーカスする", () => {
    setupDialog({ initialSection: "sheet" });

    expect(getPatientNameSwitch()).toHaveFocus();
  });

  it("セクションを指定しなければ、氏名欄のスイッチにはフォーカスしない", () => {
    setupDialog();

    expect(getPatientNameSwitch()).not.toHaveFocus();
  });

  it("「閉じる」で onOpenChange(false) が呼ばれる", async () => {
    const user = userEvent.setup();
    const props = setupDialog();

    await user.click(screen.getByRole("button", { name: BUTTON_CLOSE }));

    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });
});
