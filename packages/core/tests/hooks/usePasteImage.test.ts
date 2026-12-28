import { usePasteImage } from "@rehab-grid/core/hooks/usePasteImage";
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * テスト用の画像ファイルを生成
 */
function createTestImageFile(name = "test.png", type = "image/png"): File {
  return new File(["dummy"], name, { type });
}

/**
 * テスト用の DataTransferItem を生成
 */
function createDataTransferItem(
  type: string,
  file: File | null
): DataTransferItem {
  return {
    kind: file ? "file" : "string",
    type,
    getAsFile: () => file,
    getAsString: vi.fn(),
    webkitGetAsEntry: vi.fn(),
  };
}

/**
 * ファイルから DataTransferItem を生成
 */
function createFileItem(file: File): DataTransferItem {
  return createDataTransferItem(file.type, file);
}

/**
 * 文字（text/plain）の DataTransferItem を生成
 */
function createTextItem(): DataTransferItem {
  return createDataTransferItem("text/plain", null);
}

/**
 * テスト用の DataTransferItemList を生成
 */
function createDataTransferItemList(
  items: DataTransferItem[]
): DataTransferItemList {
  const list = {
    length: items.length,
    add: vi.fn(),
    clear: vi.fn(),
    remove: vi.fn(),
    [Symbol.iterator]: function* () {
      for (const item of items) yield item;
    },
  } as unknown as DataTransferItemList;

  // インデックスアクセス用のプロパティを追加
  items.forEach((item, index) => {
    Object.defineProperty(list, index, { value: item, enumerable: true });
  });

  return list;
}

/**
 * 貼り付けイベントを発火する
 *
 * @param items - クリップボードの中身（null の場合は clipboardData が null）
 * @param target - 貼り付け先の要素
 */
function paste(
  items: DataTransferItem[] | null,
  target: EventTarget = document.body
): void {
  const event = new Event("paste", { bubbles: true });
  Object.defineProperty(event, "clipboardData", {
    value: items === null ? null : { items: createDataTransferItemList(items) },
  });
  target.dispatchEvent(event);
}

/**
 * 要素を body に追加して返す
 */
function appendElement(
  tagName: string,
  attributes: Record<string, string> = {}
): HTMLElement {
  const element = document.createElement(tagName);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  document.body.append(element);
  return element;
}

describe("usePasteImage", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  describe("基本動作", () => {
    it("画像をペーストすると、そのファイルで onPaste が呼ばれる", () => {
      const onPaste = vi.fn();
      const imageFile = createTestImageFile();
      renderHook(() => usePasteImage({ onPaste }));

      paste([createFileItem(imageFile)]);

      expect(onPaste).toHaveBeenCalledTimes(1);
      expect(onPaste).toHaveBeenCalledWith(imageFile);
    });

    it("テキストをペーストすると onPaste は呼ばれない", () => {
      const onPaste = vi.fn();
      renderHook(() => usePasteImage({ onPaste }));

      paste([createTextItem()]);

      expect(onPaste).not.toHaveBeenCalled();
    });

    it("clipboardData が null の場合は静かにスキップ", () => {
      const onPaste = vi.fn();
      renderHook(() => usePasteImage({ onPaste }));

      paste(null);

      expect(onPaste).not.toHaveBeenCalled();
    });

    it("入力欄の外では、文字と一緒に入っている最初の画像だけを渡す", () => {
      const onPaste = vi.fn();
      const firstImage = createTestImageFile("first.png");
      renderHook(() => usePasteImage({ onPaste }));

      paste([
        createTextItem(),
        createFileItem(firstImage),
        createFileItem(createTestImageFile("second.jpg", "image/jpeg")),
      ]);

      expect(onPaste).toHaveBeenCalledTimes(1);
      expect(onPaste).toHaveBeenCalledWith(firstImage);
    });
  });

  describe("貼り付けた場所", () => {
    it("入力欄に文字と画像をペーストすると onPaste は呼ばれない", () => {
      const onPaste = vi.fn();
      renderHook(() => usePasteImage({ onPaste }));

      paste(
        [createTextItem(), createFileItem(createTestImageFile())],
        appendElement("textarea")
      );

      expect(onPaste).not.toHaveBeenCalled();
    });

    it("入力欄に画像だけをペーストすると onPaste が呼ばれる", () => {
      const onPaste = vi.fn();
      const imageFile = createTestImageFile();
      renderHook(() => usePasteImage({ onPaste }));

      paste([createFileItem(imageFile)], appendElement("textarea"));

      expect(onPaste).toHaveBeenCalledWith(imageFile);
    });

    it("入力欄に HTML と画像をペーストすると、文字の貼り付けとみなさず onPaste が呼ばれる", () => {
      const onPaste = vi.fn();
      const imageFile = createTestImageFile();
      renderHook(() => usePasteImage({ onPaste }));

      // ブラウザで画像をコピーすると、text/html と画像の組になることがある
      paste(
        [createDataTransferItem("text/html", null), createFileItem(imageFile)],
        appendElement("textarea")
      );

      expect(onPaste).toHaveBeenCalledWith(imageFile);
    });

    it("入力欄に .txt ファイルと画像をペーストすると、文字の貼り付けとみなさず onPaste が呼ばれる", () => {
      const onPaste = vi.fn();
      const imageFile = createTestImageFile();
      renderHook(() => usePasteImage({ onPaste }));

      paste(
        [
          createFileItem(new File(["memo"], "memo.txt", { type: "text/plain" })),
          createFileItem(imageFile),
        ],
        appendElement("textarea")
      );

      expect(onPaste).toHaveBeenCalledWith(imageFile);
    });

    it.each(["dialog", "alertdialog"])(
      "%s が開いているときは onPaste は呼ばれない",
      (role) => {
        const onPaste = vi.fn();
        renderHook(() => usePasteImage({ onPaste }));
        appendElement("div", { role });

        paste([createFileItem(createTestImageFile())]);

        expect(onPaste).not.toHaveBeenCalled();
      }
    );
  });

  describe("画像の選び方", () => {
    it("対応していない形式（SVG）が先にあっても、対応している形式を渡す", () => {
      const onPaste = vi.fn();
      const pngFile = createTestImageFile();
      renderHook(() => usePasteImage({ onPaste }));

      paste([
        createFileItem(createTestImageFile("test.svg", "image/svg+xml")),
        createFileItem(pngFile),
      ]);

      expect(onPaste).toHaveBeenCalledTimes(1);
      expect(onPaste).toHaveBeenCalledWith(pngFile);
    });

    it("対応していない形式（SVG）だけのときは onPaste は呼ばれない", () => {
      const onPaste = vi.fn();
      renderHook(() => usePasteImage({ onPaste }));

      paste([createFileItem(createTestImageFile("test.svg", "image/svg+xml"))]);

      expect(onPaste).not.toHaveBeenCalled();
    });

    it("先頭の画像を取り出せないときは、次の画像を渡す", () => {
      const onPaste = vi.fn();
      const nextImage = createTestImageFile("next.png");
      const unreadableItem = createFileItem(createTestImageFile());
      vi.spyOn(unreadableItem, "getAsFile").mockReturnValue(null);
      renderHook(() => usePasteImage({ onPaste }));

      paste([unreadableItem, createFileItem(nextImage)]);

      expect(onPaste).toHaveBeenCalledTimes(1);
      expect(onPaste).toHaveBeenCalledWith(nextImage);
    });
  });

  describe("enabled オプション", () => {
    it("enabled=false のとき、onPaste は呼ばれない", () => {
      const onPaste = vi.fn();
      renderHook(() => usePasteImage({ onPaste, enabled: false }));

      paste([createFileItem(createTestImageFile())]);

      expect(onPaste).not.toHaveBeenCalled();
    });

    it("enabled が true→false に変わるとリスナーが解除される", () => {
      const onPaste = vi.fn();
      const { rerender } = renderHook(
        ({ enabled }) => usePasteImage({ onPaste, enabled }),
        { initialProps: { enabled: true } }
      );

      paste([createFileItem(createTestImageFile())]);
      expect(onPaste).toHaveBeenCalledTimes(1);

      rerender({ enabled: false });

      paste([createFileItem(createTestImageFile())]);
      expect(onPaste).toHaveBeenCalledTimes(1); // 回数は増えない
    });

    it("enabled が false→true に変わるとリスナーが再登録される", () => {
      const onPaste = vi.fn();
      const { rerender } = renderHook(
        ({ enabled }) => usePasteImage({ onPaste, enabled }),
        { initialProps: { enabled: false } }
      );

      paste([createFileItem(createTestImageFile())]);
      expect(onPaste).not.toHaveBeenCalled();

      rerender({ enabled: true });

      paste([createFileItem(createTestImageFile())]);
      expect(onPaste).toHaveBeenCalledTimes(1);
    });
  });

  describe("クリーンアップ", () => {
    it("アンマウント時にイベントリスナーが解除される", () => {
      const onPaste = vi.fn();
      const { unmount } = renderHook(() => usePasteImage({ onPaste }));

      unmount();
      paste([createFileItem(createTestImageFile())]);

      expect(onPaste).not.toHaveBeenCalled();
    });
  });
});
