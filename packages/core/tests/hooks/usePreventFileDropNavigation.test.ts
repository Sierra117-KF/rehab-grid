import { usePreventFileDropNavigation } from "@rehab-grid/core/hooks/usePreventFileDropNavigation";
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

/** テスト用の dataTransfer（jsdom には DataTransfer が無いため、使う項目だけ持たせる） */
type TestDataTransfer = {
  types: string[];
  dropEffect: string;
};

/**
 * dataTransfer 付きのドラッグイベントを作る
 *
 * @param type - イベントの種類
 * @param types - dataTransfer.types
 */
function createDragEvent(type: "dragover" | "drop", types: string[]) {
  const dataTransfer: TestDataTransfer = { types, dropEffect: "copy" };
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: dataTransfer });
  return { event, dataTransfer };
}

describe("usePreventFileDropNavigation", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it.each(["dragover", "drop"] as const)(
    "未処理のファイルの %s は止め、禁止カーソルにする",
    (type) => {
      renderHook(() => {
        usePreventFileDropNavigation();
      });
      const { event, dataTransfer } = createDragEvent(type, ["Files"]);

      document.body.dispatchEvent(event);

      expect(event.defaultPrevented).toBeTruthy();
      expect(dataTransfer.dropEffect).toBe("none");
    }
  );

  it("ファイル以外のドラッグには触れない", () => {
    renderHook(() => {
      usePreventFileDropNavigation();
    });
    const { event, dataTransfer } = createDragEvent("dragover", [
      "text/plain",
    ]);

    document.body.dispatchEvent(event);

    expect(event.defaultPrevented).toBeFalsy();
    expect(dataTransfer.dropEffect).toBe("copy");
  });

  it("ドロップ先がすでに受け付けたイベントは dropEffect を上書きしない", () => {
    renderHook(() => {
      usePreventFileDropNavigation();
    });
    const target = document.createElement("div");
    document.body.append(target);
    target.addEventListener("dragover", (e) => {
      e.preventDefault();
    });
    const { event, dataTransfer } = createDragEvent("dragover", ["Files"]);

    target.dispatchEvent(event);

    expect(event.defaultPrevented).toBeTruthy();
    expect(dataTransfer.dropEffect).toBe("copy");
  });

  it("アンマウントするとリスナーを解除する", () => {
    const { unmount } = renderHook(() => {
      usePreventFileDropNavigation();
    });
    unmount();
    const { event, dataTransfer } = createDragEvent("drop", ["Files"]);

    document.body.dispatchEvent(event);

    expect(event.defaultPrevented).toBeFalsy();
    expect(dataTransfer.dropEffect).toBe("copy");
  });
});
