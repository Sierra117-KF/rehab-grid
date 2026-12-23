"use client";

/**
 * PDF生成Worker呼び出しフック
 *
 * Web Workerを使用してメインスレッドをブロックせずにPDFを生成
 */

import { WORKER_ERROR_MESSAGE } from "@rehab-grid/core/lib/constants";
import {
  type PdfGenerationData,
  type PdfGenerationState,
  type PdfWorkerResponse,
} from "@rehab-grid/core/types";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * usePdfWorker フックの戻り値
 */
type UsePdfWorkerReturn = {
  /** 生成状態 */
  state: PdfGenerationState;
  /** PDF生成を開始 */
  generatePdf: (data: PdfGenerationData) => Promise<Blob | null>;
  /** 生成をキャンセル */
  cancel: () => void;
};

/**
 * PDF生成Workerを呼び出すカスタムフック
 *
 * @remarks
 * アンマウント時に Worker を終了し、生成中の PDF は破棄する。
 * このとき `generatePdf` の Promise は解決も拒否もされない（離れた画面の結果を通知しないため）
 *
 * @example
 * ```tsx
 * const { state, generatePdf, cancel } = usePdfWorker();
 *
 * const handleExport = async () => {
 *   const blob = await generatePdf({
 *     meta: project.meta,
 *     settings: resolveProjectSettings(project.settings),
 *     items: project.items,
 *     images: imageDataUrls,
 *   });
 *   if (blob) {
 *     downloadBlob(blob, "training-sheet.pdf");
 *   }
 * };
 * ```
 */
export function usePdfWorker(): UsePdfWorkerReturn {
  const [state, setState] = useState<PdfGenerationState>({
    isGenerating: false,
    progress: 0,
    error: null,
  });

  const workerRef = useRef<Worker | null>(null);
  const resolveRef = useRef<((blob: Blob | null) => void) | null>(null);
  const rejectRef = useRef<((error: Error) => void) | null>(null);
  const isUnmountedRef = useRef(false);

  /**
   * Workerを初期化
   */
  const initWorker = useCallback(() => {
    if (workerRef.current) {
      return workerRef.current;
    }

    const worker = new Worker(
      new URL("../workers/pdf.worker.ts", import.meta.url),
      { type: "module" }
    );

    const handleError = (message: string) => {
      setState({
        isGenerating: false,
        progress: 0,
        error: message,
      });
      rejectRef.current?.(new Error(message));
      resolveRef.current = null;
      rejectRef.current = null;
    };

    worker.onmessage = (event: MessageEvent<PdfWorkerResponse>) => {
      const response = event.data;

      switch (response.type) {
        case "progress":
          setState((prev) => ({ ...prev, progress: response.progress }));
          break;

        case "success":
          setState({ isGenerating: false, progress: 100, error: null });
          resolveRef.current?.(response.blob);
          resolveRef.current = null;
          rejectRef.current = null;
          break;

        case "error":
          handleError(response.message);
          break;
      }
    };

    worker.onerror = (error) => {
      handleError(error.message || WORKER_ERROR_MESSAGE);
    };

    workerRef.current = worker;
    return worker;
  }, []);

  /**
   * PDF生成を開始
   */
  const generatePdf = useCallback(
    async (data: PdfGenerationData): Promise<Blob | null> => {
      return new Promise((resolve, reject) => {
        // 画像の準備中に画面を離れた場合。ここで Worker を作ると終了する機会がなく残り続ける
        if (isUnmountedRef.current) {
          return;
        }
        setState({ isGenerating: true, progress: 0, error: null });
        resolveRef.current = resolve;
        rejectRef.current = reject;

        const worker = initWorker();
        worker.postMessage({ type: "generate", data });
      });
    },
    [initWorker]
  );

  /**
   * 生成をキャンセル
   */
  const cancel = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setState({ isGenerating: false, progress: 0, error: null });
    resolveRef.current?.(null);
    resolveRef.current = null;
    rejectRef.current = null;
  }, []);

  // useEffect例外: リソース解放（Worker はフォントを保持するため、画面を離れるときに終了する）
  // cancel() は Promise を null で解決し、離れた後に失敗のトーストが出るため使わない
  useEffect(() => {
    // StrictMode の再マウントでも ref は保持されるため、マウントのたびに戻す
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      workerRef.current?.terminate();
      workerRef.current = null;
      resolveRef.current = null;
      rejectRef.current = null;
    };
  }, []);

  return { state, generatePdf, cancel };
}
