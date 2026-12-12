/**
 * Vitest 環境用グローバルセットアップ（packages/core）
 *
 * jsdom 環境では Blob.prototype.slice().arrayBuffer() の不足を補う Polyfill を適用し、
 * Node 環境（`// @vitest-environment node`）では Polyfill をスキップする。
 */
import { afterEach, vi } from "vitest";

// jsdom環境でBlob.slice().arrayBuffer()をサポートするPolyfill
// isValidImageBlob関数のテストに必要（Node環境はネイティブBlobが対応済みのためスキップ）
if (typeof FileReader !== "undefined") {
  const originalSlice = Blob.prototype.slice;
  Blob.prototype.slice = function (
    start?: number,
    end?: number,
    contentType?: string
  ): Blob {
    const slicedBlob = originalSlice.call(this, start, end, contentType);

    // arrayBufferメソッドを追加
    // jsdomのslice()実装ではarrayBufferメソッドが存在しない場合がある
    // TypeScript型定義との不一致を型アサーションで解決
    if (!(slicedBlob as Partial<Blob>).arrayBuffer) {
      slicedBlob.arrayBuffer = async function (): Promise<ArrayBuffer> {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            resolve(reader.result as ArrayBuffer);
          };
          reader.onerror = () => {
            reject(new Error("FileReader error"));
          };
          reader.readAsArrayBuffer(this);
        });
      };
    }

    return slicedBlob;
  };
}

afterEach(() => {
  vi.clearAllMocks();
});
