import {
  PROJECT_TRANSITION_BUSY_MESSAGE,
  TEMPLATE_APPLY_SUCCESS,
  TEMPLATE_LOAD_ERROR,
} from "@rehab-grid/core/lib/constants";
import { applyTemplate } from "@rehab-grid/ui/components/editor/applyTemplate";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * モック関数の定義（vi.hoisted で事前定義）
 */
const {
  mockLoadTemplate,
  mockLoadUserTemplate,
  mockOpenImportResult,
  mockToastSuccess,
  mockToastError,
  mockToastInfo,
} = vi.hoisted(() => ({
  mockLoadTemplate: vi.fn(),
  mockLoadUserTemplate: vi.fn(),
  mockOpenImportResult: vi.fn(),
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
  mockToastInfo: vi.fn(),
}));

vi.mock("@/utils/template", () => ({
  loadTemplate: mockLoadTemplate,
  loadUserTemplate: mockLoadUserTemplate,
}));

vi.mock("@/lib/store/useEditorStore", () => ({
  useEditorStore: {
    getState: () => ({ openImportResult: mockOpenImportResult }),
  },
}));

vi.mock("sonner", () => ({
  toast: {
    success: mockToastSuccess,
    error: mockToastError,
    info: mockToastInfo,
  },
}));

const OFFICIAL_RESULT = {
  project: { meta: { title: "公式" }, items: [], settings: {} },
  images: new Map(),
};
const USER_RESULT = {
  project: { meta: { title: "マイ" }, items: [], settings: {} },
  images: new Map(),
};

describe("applyTemplate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoadTemplate.mockResolvedValue(OFFICIAL_RESULT);
    mockLoadUserTemplate.mockResolvedValue(USER_RESULT);
    mockOpenImportResult.mockResolvedValue(true);
  });

  it("公式テンプレートを読み込み、指定した開き方で開いて成功を知らせる", async () => {
    await applyTemplate("low-back-pain", "new", "official");

    expect(mockLoadTemplate).toHaveBeenCalledWith("low-back-pain");
    expect(mockLoadUserTemplate).not.toHaveBeenCalled();
    expect(mockOpenImportResult).toHaveBeenCalledWith(OFFICIAL_RESULT, "new");
    expect(mockToastSuccess).toHaveBeenCalledWith(TEMPLATE_APPLY_SUCCESS);
  });

  it("マイテンプレートは IndexedDB から読み込む", async () => {
    await applyTemplate("user-template-1", "overwrite", "user");

    expect(mockLoadUserTemplate).toHaveBeenCalledWith("user-template-1");
    expect(mockLoadTemplate).not.toHaveBeenCalled();
    expect(mockOpenImportResult).toHaveBeenCalledWith(USER_RESULT, "overwrite");
  });

  it("読み込みに失敗したらエラーの内容を知らせ、開かない", async () => {
    mockLoadTemplate.mockRejectedValueOnce(new Error("見つかりません"));

    await applyTemplate("missing", "overwrite", "official");

    expect(mockOpenImportResult).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledWith("見つかりません");
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it("ほかの処理の実行中で適用できなかったら、成功とせずに案内する", async () => {
    mockOpenImportResult.mockResolvedValueOnce(false);

    await applyTemplate("low-back-pain", "new", "official");

    expect(mockToastInfo).toHaveBeenCalledWith(PROJECT_TRANSITION_BUSY_MESSAGE);
    expect(mockToastSuccess).not.toHaveBeenCalled();
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it("Error 以外で失敗したら既定の文言で知らせる", async () => {
    mockOpenImportResult.mockRejectedValueOnce("unknown");

    await applyTemplate("low-back-pain", "new", "official");

    expect(mockToastError).toHaveBeenCalledWith(TEMPLATE_LOAD_ERROR);
  });
});
