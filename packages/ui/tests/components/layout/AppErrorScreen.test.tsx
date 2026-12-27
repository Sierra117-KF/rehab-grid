/**
 * AppErrorScreen（画面を表示できなかったときの案内）のユニットテスト
 */
import {
  APP_ERROR_DATA_WARNING,
  APP_ERROR_DESCRIPTION,
  APP_ERROR_TITLE,
  LOAD_FAILED_RELOAD_LABEL,
} from "@rehab-grid/core/lib/constants";
import { AppErrorScreen } from "@rehab-grid/ui/components/layout/AppErrorScreen";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("AppErrorScreen", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("起きたことと直し方、データを消さないよう促す注意を出す", () => {
    render(<AppErrorScreen />);

    expect(
      screen.getByRole("heading", { name: APP_ERROR_TITLE })
    ).toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(APP_ERROR_DESCRIPTION);
    expect(alert).toHaveTextContent(APP_ERROR_DATA_WARNING);
  });

  it("「再読み込み」でページを読み込み直す", async () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });
    const user = userEvent.setup();
    render(<AppErrorScreen />);

    await user.click(
      screen.getByRole("button", { name: LOAD_FAILED_RELOAD_LABEL })
    );

    expect(reload).toHaveBeenCalledOnce();
  });
});
