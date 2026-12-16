/**
 * EditLockOverlay（別のタブが編集中のときの読み取り専用オーバーレイ）のユニットテスト
 */
import {
  EDIT_LOCK_HELD_ELSEWHERE_DESCRIPTION,
  EDIT_LOCK_HELD_ELSEWHERE_TITLE,
  EDIT_LOCK_OPEN_OTHER_LABEL,
  EDIT_LOCK_RETRY_LABEL,
  EDIT_LOCK_STILL_HELD_MESSAGE,
  PROJECT_LIST_NEW_LABEL,
} from "@rehab-grid/core/lib/constants";
import { EditLockOverlay } from "@rehab-grid/ui/components/editor/EditLockOverlay";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRetryEditLock,
  mockCreateProject,
  mockToastInfo,
  mockToastError,
} = vi.hoisted(() => ({
  mockRetryEditLock: vi.fn(),
  mockCreateProject: vi.fn(),
  mockToastInfo: vi.fn(),
  mockToastError: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { info: mockToastInfo, error: mockToastError },
}));

/** モック用のストア状態 */
let mockStoreState: {
  projectId: string;
  editLock: string;
  isSwitchingProject: boolean;
};

vi.mock("@/lib/store/useEditorStore", () => ({
  useEditorStore: (selector: (state: unknown) => unknown) =>
    selector({
      ...mockStoreState,
      retryEditLock: mockRetryEditLock,
      createProject: mockCreateProject,
    }),
}));

/**
 * ProjectListModal のモック（一覧の中身は ProjectListModal.test.tsx で確認する）
 */
vi.mock("@/components/editor/ProjectListModal", () => ({
  ProjectListModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="project-list-modal" /> : null,
}));

describe("EditLockOverlay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStoreState = {
      projectId: "project-a",
      editLock: "held-elsewhere",
      isSwitchingProject: false,
    };
    mockRetryEditLock.mockResolvedValue(false);
    mockCreateProject.mockResolvedValue(undefined);
  });

  it.each(["acquired", "checking", "unsupported"])(
    "編集ロックが %s のときは何も表示しない",
    (editLock) => {
      mockStoreState.editLock = editLock;
      render(<EditLockOverlay />);

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    }
  );

  it("別のタブが編集中なら、閉じるボタンのないダイアログで知らせる", () => {
    render(<EditLockOverlay />);

    const dialog = screen.getByRole("dialog", {
      name: EDIT_LOCK_HELD_ELSEWHERE_TITLE,
    });
    expect(dialog).toHaveTextContent(EDIT_LOCK_HELD_ELSEWHERE_DESCRIPTION);
    expect(
      screen.queryByRole("button", { name: "Close" })
    ).not.toBeInTheDocument();
  });

  it("Escape では閉じない", async () => {
    const user = userEvent.setup();
    render(<EditLockOverlay />);

    await user.keyboard("{Escape}");

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("「再確認」でまだ別のタブが編集中なら、トーストで知らせる", async () => {
    const user = userEvent.setup();
    render(<EditLockOverlay />);

    await user.click(screen.getByRole("button", { name: EDIT_LOCK_RETRY_LABEL }));

    expect(mockRetryEditLock).toHaveBeenCalledOnce();
    expect(mockToastInfo).toHaveBeenCalledWith(EDIT_LOCK_STILL_HELD_MESSAGE);
  });

  it("「再確認」で編集できるようになったら、トーストは出さない", async () => {
    mockRetryEditLock.mockResolvedValue(true);
    const user = userEvent.setup();
    render(<EditLockOverlay />);

    await user.click(screen.getByRole("button", { name: EDIT_LOCK_RETRY_LABEL }));

    expect(mockRetryEditLock).toHaveBeenCalledOnce();
    expect(mockToastInfo).not.toHaveBeenCalled();
  });

  it("「再確認」で読み直しに失敗したら、エラーをトーストで知らせる", async () => {
    mockRetryEditLock.mockRejectedValue(new Error("読み込みに失敗"));
    const user = userEvent.setup();
    render(<EditLockOverlay />);

    await user.click(screen.getByRole("button", { name: EDIT_LOCK_RETRY_LABEL }));

    expect(mockToastError).toHaveBeenCalledWith("読み込みに失敗");
  });

  it("「別の指導箋を開く」で指導箋の一覧を開く", async () => {
    const user = userEvent.setup();
    render(<EditLockOverlay />);
    expect(screen.queryByTestId("project-list-modal")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: EDIT_LOCK_OPEN_OTHER_LABEL })
    );

    expect(screen.getByTestId("project-list-modal")).toBeInTheDocument();
  });

  it("一覧を開いたあと別の指導箋へ移ったら、一覧は閉じた扱いになる", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<EditLockOverlay />);
    await user.click(
      screen.getByRole("button", { name: EDIT_LOCK_OPEN_OTHER_LABEL })
    );

    // 移った先の指導箋も別のタブが編集中だった
    mockStoreState.projectId = "project-b";
    rerender(<EditLockOverlay />);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByTestId("project-list-modal")).not.toBeInTheDocument();
  });

  it("「新しい指導箋」で新しい指導箋を作って開く", async () => {
    const user = userEvent.setup();
    render(<EditLockOverlay />);

    await user.click(
      screen.getByRole("button", { name: PROJECT_LIST_NEW_LABEL })
    );

    expect(mockCreateProject).toHaveBeenCalledOnce();
  });

  it("切り替えなどの処理中はボタンを押せない", () => {
    mockStoreState.isSwitchingProject = true;
    render(<EditLockOverlay />);

    for (const name of [
      EDIT_LOCK_RETRY_LABEL,
      EDIT_LOCK_OPEN_OTHER_LABEL,
      PROJECT_LIST_NEW_LABEL,
    ]) {
      expect(screen.getByRole("button", { name })).toBeDisabled();
    }
  });
});
