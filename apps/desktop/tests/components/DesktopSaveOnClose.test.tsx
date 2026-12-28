import { registerAutosaveFlusher } from "@rehab-grid/core/lib/store/autosaveFlusher";
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DesktopSaveOnClose } from "@/components/DesktopSaveOnClose";

/** ウィンドウを閉じる操作のイベント（テストで使う部分だけ） */
type CloseEvent = { preventDefault: () => void };

const {
  mockIsTauri,
  mockOnCloseRequested,
  mockUnlisten,
  mockFlushAutosave,
  mockIsSaveFailed,
} = vi.hoisted(() => ({
  mockIsTauri: vi.fn(),
  mockOnCloseRequested: vi.fn(),
  mockUnlisten: vi.fn(),
  mockFlushAutosave: vi.fn(),
  mockIsSaveFailed: vi.fn(),
}));

vi.mock("@tauri-apps/api/core", () => ({ isTauri: mockIsTauri }));

vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => ({ onCloseRequested: mockOnCloseRequested }),
}));

/**
 * ウィンドウを閉じる操作を送る
 *
 * @returns ハンドラーの完了と、閉じるのを止めたかを調べるモック
 */
const requestClose = () => {
  const preventDefault = vi.fn();
  const handler = mockOnCloseRequested.mock.calls[0]?.[0] as (
    event: CloseEvent
  ) => Promise<void>;
  return { handled: handler({ preventDefault }), preventDefault };
};

describe("DesktopSaveOnClose", () => {
  beforeEach(() => {
    mockIsSaveFailed.mockReturnValue(false);
    mockIsTauri.mockReturnValue(true);
    mockOnCloseRequested.mockResolvedValue(mockUnlisten);
    mockFlushAutosave.mockResolvedValue(undefined);
    registerAutosaveFlusher(mockFlushAutosave, mockIsSaveFailed);
  });

  afterEach(() => {
    registerAutosaveFlusher(undefined);
  });

  it("エディタを開いていないページでは、そのまま閉じるのを許す", async () => {
    registerAutosaveFlusher(undefined);
    render(<DesktopSaveOnClose />);

    const { handled, preventDefault } = requestClose();
    await handled;

    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("保存が終わるまで待ってから、閉じるのを許す", async () => {
    let finishSave: () => void = () => undefined;
    mockFlushAutosave.mockImplementationOnce(
      async () =>
        new Promise<void>((resolve) => {
          finishSave = resolve;
        })
    );
    render(<DesktopSaveOnClose />);

    const onHandled = vi.fn();
    const { handled, preventDefault } = requestClose();
    const waiting = handled.then(onHandled);
    await Promise.resolve();
    expect(mockFlushAutosave).toHaveBeenCalledOnce();
    expect(onHandled).not.toHaveBeenCalled();

    finishSave();
    await waiting;
    expect(onHandled).toHaveBeenCalledOnce();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("初めて保存に失敗したら、閉じるのをやめる", async () => {
    mockFlushAutosave.mockImplementationOnce(async () => {
      // ストアは失敗すると isSaveFailed を立ててから reject する
      mockIsSaveFailed.mockReturnValue(true);
      return Promise.reject(new Error("IndexedDB error"));
    });
    render(<DesktopSaveOnClose />);

    const { handled, preventDefault } = requestClose();
    await handled;

    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it("失敗の帯が出た後にもう一度閉じたら、保存に失敗しても閉じる", async () => {
    mockIsSaveFailed.mockReturnValue(true);
    mockFlushAutosave.mockRejectedValueOnce(new Error("IndexedDB error"));
    render(<DesktopSaveOnClose />);

    const { handled, preventDefault } = requestClose();
    await handled;

    expect(mockFlushAutosave).toHaveBeenCalledOnce();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("画面から外れたら登録を解除する", async () => {
    const { unmount } = render(<DesktopSaveOnClose />);

    unmount();

    await vi.waitFor(() => {
      expect(mockUnlisten).toHaveBeenCalledOnce();
    });
  });

  it("Tauri の外（ブラウザでの開発時）では登録しない", () => {
    mockIsTauri.mockReturnValue(false);

    render(<DesktopSaveOnClose />);

    expect(mockOnCloseRequested).not.toHaveBeenCalled();
  });
});
