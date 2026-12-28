/**
 * StorageFailureBanner（保存・読み込みの失敗を知らせる帯）のユニットテスト
 */
import {
  LOAD_FAILED_NOTICE,
  LOAD_FAILED_RELOAD_LABEL,
  SAVE_FAILED_NOTICE,
  SAVE_FAILED_RETRY_LABEL,
  SAVE_RETRY_FAILED_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import { StorageFailureBanner } from "@rehab-grid/ui/components/editor/StorageFailureBanner";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockFlushAutosave, mockToastError, mockToastSuccess } = vi.hoisted(
  () => ({
    mockFlushAutosave: vi.fn(),
    mockToastError: vi.fn(),
    mockToastSuccess: vi.fn(),
  })
);

vi.mock("sonner", () => ({
  toast: { error: mockToastError, success: mockToastSuccess },
}));

/** モック用のストア状態 */
let mockStoreState: { isSaveFailed: boolean; isLoadFailed: boolean };

vi.mock("@/lib/store/useEditorStore", () => ({
  useEditorStore: (selector: (state: unknown) => unknown) =>
    selector({ ...mockStoreState, flushAutosave: mockFlushAutosave }),
}));

describe("StorageFailureBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStoreState = { isSaveFailed: false, isLoadFailed: false };
    mockFlushAutosave.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("失敗していなければ何も表示しない", () => {
    const { container } = render(<StorageFailureBanner />);

    expect(container).toBeEmptyDOMElement();
  });

  it("保存に失敗していれば、案内と「もう一度保存」を出す", () => {
    mockStoreState.isSaveFailed = true;
    render(<StorageFailureBanner />);

    expect(screen.getByRole("alert")).toHaveTextContent(SAVE_FAILED_NOTICE);
    expect(
      screen.getByRole("button", { name: SAVE_FAILED_RETRY_LABEL })
    ).toBeEnabled();
  });

  it("起動時の読み込みに失敗していれば、案内と「再読み込み」を出す", () => {
    mockStoreState.isLoadFailed = true;
    render(<StorageFailureBanner />);

    expect(screen.getByRole("alert")).toHaveTextContent(LOAD_FAILED_NOTICE);
    expect(
      screen.getByRole("button", { name: LOAD_FAILED_RELOAD_LABEL })
    ).toBeEnabled();
  });

  it("「再読み込み」でページを読み込み直す", async () => {
    mockStoreState.isLoadFailed = true;
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });
    const user = userEvent.setup();
    render(<StorageFailureBanner />);

    await user.click(
      screen.getByRole("button", { name: LOAD_FAILED_RELOAD_LABEL })
    );

    expect(reload).toHaveBeenCalledOnce();
  });

  it("両方失敗していれば、保存の失敗だけを出す", () => {
    mockStoreState = { isSaveFailed: true, isLoadFailed: true };
    render(<StorageFailureBanner />);

    expect(screen.getByRole("alert")).toHaveTextContent(SAVE_FAILED_NOTICE);
    expect(screen.queryByText(LOAD_FAILED_NOTICE)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: LOAD_FAILED_RELOAD_LABEL })
    ).not.toBeInTheDocument();
  });

  it("「もう一度保存」の実行中はボタンを押せず、成功したら通知しない", async () => {
    mockStoreState.isSaveFailed = true;
    let resolveSave: () => void = () => undefined;
    mockFlushAutosave.mockImplementation(
      async () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        })
    );
    const user = userEvent.setup();
    render(<StorageFailureBanner />);
    const button = screen.getByRole("button", { name: SAVE_FAILED_RETRY_LABEL });

    await user.click(button);

    expect(mockFlushAutosave).toHaveBeenCalledOnce();
    expect(button).toBeDisabled();

    await act(async () => {
      resolveSave();
      await Promise.resolve();
    });

    expect(button).toBeEnabled();
    expect(mockToastError).not.toHaveBeenCalled();
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it("「もう一度保存」も失敗したら、トーストで知らせてまた押せるようにする", async () => {
    mockStoreState.isSaveFailed = true;
    mockFlushAutosave.mockRejectedValue(new Error("QuotaExceededError"));
    const user = userEvent.setup();
    render(<StorageFailureBanner />);
    const button = screen.getByRole("button", { name: SAVE_FAILED_RETRY_LABEL });

    await user.click(button);

    expect(mockToastError).toHaveBeenCalledWith(SAVE_RETRY_FAILED_MESSAGE);
    expect(button).toBeEnabled();
  });
});
