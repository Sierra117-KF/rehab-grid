import { useCreateCardsFromFiles } from "@rehab-grid/core/hooks/useCreateCardsFromFiles";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * モック関数とストアの状態（vi.hoisted で事前定義）
 */
const { mockUploadImages, mockAddNewItemsWithImages, mockStoreState } =
  vi.hoisted(() => ({
    mockUploadImages: vi.fn<(files: File[]) => Promise<string[]>>(),
    mockAddNewItemsWithImages: vi.fn<
      (imageIds: string[]) => { addedCount: number; skippedCount: number }
    >(),
    mockStoreState: { projectId: "project-a" },
  }));

vi.mock("@/hooks/useImageUpload", () => ({
  useImageUpload: () => ({
    uploadImages: mockUploadImages,
    isUploading: false,
  }),
}));

vi.mock("@/lib/store/useEditorStore", () => ({
  useEditorStore: {
    getState: () => ({
      projectId: mockStoreState.projectId,
      addNewItemsWithImages: mockAddNewItemsWithImages,
    }),
  },
}));

/**
 * テスト用の File を生成
 */
function createTestFile(name: string, type = "image/jpeg"): File {
  return new File([new Uint8Array(8)], name, { type });
}

describe("useCreateCardsFromFiles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStoreState.projectId = "project-a";
    // 既定では、渡された画像をすべて取り込めたことにする
    mockUploadImages.mockImplementation(async (files) =>
      Promise.resolve(files.map((file) => `id-${file.name}`))
    );
    mockAddNewItemsWithImages.mockImplementation((imageIds) => ({
      addedCount: imageIds.length,
      skippedCount: 0,
    }));
  });

  it("取り込んだ画像の ID でカードを作り、件数を返す", async () => {
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("a.jpg"),
        createTestFile("b.png", "image/png"),
      ]);
    });

    expect(mockAddNewItemsWithImages).toHaveBeenCalledWith(["id-a.jpg", "id-b.png"]);
    expect(created).toStrictEqual({
      addedCount: 2,
      skippedCount: 0,
      failedCount: 0,
      ignoredCount: 0,
      stale: false,
    });
  });

  it("画像ではないファイルは取り込まず、ignoredCount に数える", async () => {
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("a.jpg"),
        createTestFile("memo.pdf", "application/pdf"),
      ]);
    });

    expect(mockUploadImages).toHaveBeenCalledWith([
      expect.objectContaining({ name: "a.jpg" }),
    ]);
    expect(created).toMatchObject({ addedCount: 1, ignoredCount: 1 });
  });

  it("画像が 1 枚もなければ取り込まない", async () => {
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("memo.pdf", "application/pdf"),
      ]);
    });

    expect(mockUploadImages).not.toHaveBeenCalled();
    expect(mockAddNewItemsWithImages).not.toHaveBeenCalled();
    expect(created).toMatchObject({ addedCount: 0, ignoredCount: 1 });
  });

  it("空の入力では何もしない", async () => {
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([]);
    });

    expect(mockUploadImages).not.toHaveBeenCalled();
    expect(created).toStrictEqual({
      addedCount: 0,
      skippedCount: 0,
      failedCount: 0,
      ignoredCount: 0,
      stale: false,
    });
  });

  it("取り込めなかった画像は failedCount に数え、成功分だけカードにする", async () => {
    mockUploadImages.mockResolvedValueOnce(["id-a.jpg"]);
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("a.jpg"),
        createTestFile("broken.jpg"),
      ]);
    });

    expect(mockAddNewItemsWithImages).toHaveBeenCalledWith(["id-a.jpg"]);
    expect(created).toMatchObject({ addedCount: 1, failedCount: 1 });
  });

  it("上限を超える分も全部取り込み、skippedCount を返す", async () => {
    mockAddNewItemsWithImages.mockReturnValueOnce({
      addedCount: 1,
      skippedCount: 2,
    });
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("a.jpg"),
        createTestFile("b.jpg"),
        createTestFile("c.jpg"),
      ]);
    });

    // 上限で止めるのはストアの役目なので、取り込みは 3 枚とも行う
    expect(mockUploadImages).toHaveBeenCalledWith([
      expect.objectContaining({ name: "a.jpg" }),
      expect.objectContaining({ name: "b.jpg" }),
      expect.objectContaining({ name: "c.jpg" }),
    ]);
    expect(created).toMatchObject({ addedCount: 1, skippedCount: 2 });
  });

  it("処理中の再呼び出しは無視する", async () => {
    let resolveUpload: (ids: string[]) => void = () => undefined;
    mockUploadImages.mockImplementationOnce(
      async () =>
        new Promise((resolve) => {
          resolveUpload = resolve;
        })
    );
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let first: Promise<unknown> = Promise.resolve();
    let second;
    await act(async () => {
      first = result.current.createCardsFromFiles([createTestFile("a.jpg")]);
      second = await result.current.createCardsFromFiles([
        createTestFile("b.jpg"),
      ]);
    });

    expect(second).toStrictEqual({
      addedCount: 0,
      skippedCount: 0,
      failedCount: 0,
      ignoredCount: 0,
      stale: false,
    });
    expect(mockUploadImages).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveUpload(["id-a.jpg"]);
      await first;
    });

    // 終わったあとは、また受け付ける
    await act(async () => {
      await result.current.createCardsFromFiles([createTestFile("c.jpg")]);
    });
    expect(mockUploadImages).toHaveBeenCalledTimes(2);
  });

  it("取り込み中に指導箋が切り替わったら、カードを作らず stale を返す", async () => {
    mockUploadImages.mockImplementationOnce(async (files) => {
      mockStoreState.projectId = "project-b";
      return Promise.resolve(files.map((file) => `id-${file.name}`));
    });
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("a.jpg"),
      ]);
    });

    expect(mockAddNewItemsWithImages).not.toHaveBeenCalled();
    expect(created).toStrictEqual({
      addedCount: 0,
      skippedCount: 0,
      failedCount: 0,
      ignoredCount: 0,
      stale: true,
    });
  });

  it("全件取り込みに失敗したら、指導箋が切り替わっていても stale にせず failedCount のみ返す", async () => {
    mockUploadImages.mockImplementationOnce(async () => {
      mockStoreState.projectId = "project-b";
      return Promise.resolve([]);
    });
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("broken-1.jpg"),
        createTestFile("broken-2.jpg"),
      ]);
    });

    expect(mockAddNewItemsWithImages).not.toHaveBeenCalled();
    expect(created).toStrictEqual({
      addedCount: 0,
      skippedCount: 0,
      failedCount: 2,
      ignoredCount: 0,
      stale: false,
    });
  });

  it("一部成功・一部失敗・一部無視の途中で指導箋が切り替わっても各件数を保持する", async () => {
    mockUploadImages.mockImplementationOnce(async () => {
      mockStoreState.projectId = "project-b";
      return Promise.resolve(["id-a.jpg"]);
    });
    const { result } = renderHook(() => useCreateCardsFromFiles());

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("a.jpg"),
        createTestFile("broken.jpg"),
        createTestFile("memo.pdf", "application/pdf"),
      ]);
    });

    expect(mockAddNewItemsWithImages).not.toHaveBeenCalled();
    expect(created).toStrictEqual({
      addedCount: 0,
      skippedCount: 0,
      failedCount: 1,
      ignoredCount: 1,
      stale: true,
    });
  });

  it("取り込み処理が例外で終わってもロックが解除され、次の呼び出しを受け付ける", async () => {
    mockUploadImages.mockRejectedValueOnce(new Error("DB error"));
    const { result } = renderHook(() => useCreateCardsFromFiles());

    await act(async () => {
      await expect(
        result.current.createCardsFromFiles([createTestFile("a.jpg")])
      ).rejects.toThrow("DB error");
    });

    let created;
    await act(async () => {
      created = await result.current.createCardsFromFiles([
        createTestFile("b.jpg"),
      ]);
    });

    expect(mockUploadImages).toHaveBeenCalledTimes(2);
    expect(created).toMatchObject({ addedCount: 1, stale: false });
  });
});
