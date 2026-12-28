/**
 * トップページからテンプレートを開く処理 結合テスト（ブラウザモード）
 *
 * @remarks
 * 実際の IndexedDB とエディタストアを使い、前回の指導箋を失わずに新しい指導箋として開くこと、
 * 起動時の読み込みと競合しないことを検証する。テンプレートの取得（fetch）だけをモックする。
 */
import { db, listProjects, saveProject } from "@rehab-grid/core/lib/db";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import type { ProjectFile } from "@rehab-grid/core/types";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestItem, createTestMeta } from "@/tests/mocks/browser-common";

import { openTemplateInEditor } from "../../src/components/top/openTemplateInEditor";

const { mockLoadTemplate } = vi.hoisted(() => ({ mockLoadTemplate: vi.fn() }));

vi.mock("@/utils/template", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  loadTemplate: mockLoadTemplate,
}));

const PREVIOUS_ID = "previous-project";

/** タイトルとカード 1 枚だけを持つ指導箋を作る */
function createProject(title: string): ProjectFile {
  return {
    meta: { ...createTestMeta(), title },
    settings: { layoutType: "grid2", themeColor: "#3b82f6" },
    items: [createTestItem({ id: `${title}-item`, title: `${title}のカード` })],
  };
}

describe("openTemplateInEditor", () => {
  beforeEach(async () => {
    // モジュール読み込み時の初期化を終えてから、前回の指導箋がある状態を作る
    await vi.waitFor(() =>
      expect(useEditorStore.getState().isLoaded).toBe(true)
    );
    await Promise.all([db.projects.clear(), db.images.clear()]);
    const previous = createProject("前回の指導箋");
    await saveProject(PREVIOUS_ID, previous);
    useEditorStore.getState().openProject(PREVIOUS_ID, previous);
    mockLoadTemplate.mockResolvedValue({
      project: createProject("テンプレート"),
      images: new Map(),
    });
  });

  it("新しい指導箋として開いて編集画面へ移り、前回の指導箋も残る", async () => {
    const router = { push: vi.fn() };

    await openTemplateInEditor("knee-osteoarthritis", router);

    const state = useEditorStore.getState();
    expect(mockLoadTemplate).toHaveBeenCalledWith("knee-osteoarthritis");
    expect(state.meta.title).toBe("テンプレート");
    expect(state.projectId).not.toBe(PREVIOUS_ID);
    expect(router.push).toHaveBeenCalledExactlyOnceWith("/training");

    const titles = (await listProjects()).map((project) => project.title);
    expect(titles.sort()).toEqual(["テンプレート", "前回の指導箋"].sort());
  });

  it("起動時の読み込みが遅れても、終わるのを待ってから開くので上書きされない", async () => {
    const router = { push: vi.fn() };
    useEditorStore.setState({ isLoaded: false });

    const opening = openTemplateInEditor("knee-osteoarthritis", router);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(mockLoadTemplate).not.toHaveBeenCalled();

    // 起動時の処理が、遅れて前回の指導箋を開く
    useEditorStore
      .getState()
      .openProject(PREVIOUS_ID, createProject("前回の指導箋"));
    await opening;

    expect(useEditorStore.getState().meta.title).toBe("テンプレート");
    expect(router.push).toHaveBeenCalledWith("/training");
  });

  it("テンプレートを読み込めなくても編集画面へ移り、前回の指導箋を開いたままにする", async () => {
    const router = { push: vi.fn() };
    mockLoadTemplate.mockRejectedValue(new Error("読み込み失敗"));

    await openTemplateInEditor("knee-osteoarthritis", router);

    expect(useEditorStore.getState().projectId).toBe(PREVIOUS_ID);
    expect(router.push).toHaveBeenCalledWith("/training");
  });
});
