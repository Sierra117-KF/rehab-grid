/**
 * useEditorStore の起動時の読み込み（モジュール読み込み時に 1 回だけ走る処理）のテスト
 *
 * テストごとに vi.resetModules() でモジュールを読み直すため、useEditorStore.test.ts とは分ける
 */
import { type ProjectFile } from "@rehab-grid/core/types";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockLoadProject, mockListProjects } = vi.hoisted(() => ({
  mockLoadProject: vi.fn(),
  mockListProjects: vi.fn(),
}));

/** 保存済みの指導箋 */
const savedProject: ProjectFile = {
  meta: {
    version: "1.0.0",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    title: "保存済みの指導箋",
    projectType: "training",
  },
  settings: { layoutType: "grid2", themeColor: "#3b82f6" },
  items: [],
};

vi.mock("@/lib/db", () => ({
  loadProject: mockLoadProject,
  listProjects: mockListProjects,
  saveProject: vi.fn(),
  deleteProject: vi.fn(),
  duplicateProject: vi.fn(),
  deleteImage: vi.fn(),
  createNewProject: () => ({
    meta: {
      version: "1.0.0",
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-01-01T00:00:00.000Z",
      title: "無題の指導箋",
      projectType: "training",
    },
    settings: {
      layoutType: "grid2",
      themeColor: "#3b82f6",
      textScale: "large",
    },
    items: [],
  }),
}));

vi.mock("@/utils/project", () => ({ applyImportResult: vi.fn() }));

vi.mock("@/lib/backup/restore", () => ({ applyBackupToDB: vi.fn() }));

vi.mock("@/lib/store/projectEditLock", () => ({
  acquireProjectLock: () => "unsupported",
  releaseProjectLock: vi.fn(),
  waitUntilLockSettled: vi.fn(),
  listProjectIdsHeldElsewhere: vi.fn(),
}));

/** ストアのモジュールを読み直し、起動時の読み込みを走らせる */
async function startStore() {
  const { useEditorStore } = await import(
    "@rehab-grid/core/lib/store/useEditorStore"
  );
  return useEditorStore;
}

// モジュールの読み込みもテストの時間に入り、ほかのテストと並行すると 5 秒を超えることがあるため延ばす
describe("useEditorStore の起動時の読み込み", { timeout: 60_000 }, () => {
  beforeEach(() => {
    vi.resetModules();
    mockLoadProject.mockReset();
    mockListProjects.mockReset();
    window.localStorage.clear();
  });

  it("2 回とも失敗すると、操作できる状態のまま isLoadFailed が true になる", async () => {
    mockListProjects.mockRejectedValue(new Error("IndexedDB error"));

    const store = await startStore();

    await vi.waitFor(() => {
      expect(store.getState().isLoadFailed).toBeTruthy();
    });
    expect(mockListProjects).toHaveBeenCalledTimes(2);
    expect(store.getState().isLoaded).toBeTruthy();
  });

  it("1 回目に失敗しても、2 回目に成功すれば isLoadFailed は false のまま", async () => {
    mockListProjects
      .mockRejectedValueOnce(new Error("IndexedDB error"))
      .mockResolvedValue([{ id: "project-saved" }]);
    mockLoadProject.mockResolvedValue(savedProject);

    const store = await startStore();
    const loadFailedHistory: boolean[] = [];
    store.subscribe((state) => loadFailedHistory.push(state.isLoadFailed));

    await vi.waitFor(() => {
      expect(store.getState().projectId).toBe("project-saved");
    });
    expect(mockListProjects).toHaveBeenCalledTimes(2);
    // やり直しで直る失敗では、途中でも一度も知らせない
    expect(loadFailedHistory).not.toContain(true);
    expect(store.getState().isLoadFailed).toBeFalsy();
  });
});
