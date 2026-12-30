import {
  BUTTON_CLOSE,
  PDF_DOWNLOAD_LABEL,
  PDF_PREVIEW_FULLSCREEN_TOOLTIP,
  PDF_PREVIEW_TITLE,
} from "@rehab-grid/core/lib/constants";
import { PdfPreviewModal } from "@rehab-grid/ui/components/editor/PdfPreviewModal";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// ==============================================================================
// テスト用定数
// ==============================================================================

const LOADING_TEXT = "PDFを読み込み中...";
const MOCK_PDF_URL = "blob:http://localhost/mock-url";

// ==============================================================================
// テスト用ヘルパー
// ==============================================================================

/**
 * デフォルトのpropsを生成
 */
function createDefaultProps() {
  return {
    open: true,
    onOpenChange: vi.fn(),
    pdfUrl: null as string | null,
    warnings: [] as string[],
    onDownload: vi.fn(),
  };
}

/**
 * PdfPreviewModal のセットアップヘルパー
 */
function setupModal(
  overrides: Partial<ReturnType<typeof createDefaultProps>> = {}
) {
  const props = { ...createDefaultProps(), ...overrides };
  render(<PdfPreviewModal {...props} />);
  return props;
}

// ==============================================================================
// テスト
// ==============================================================================

describe("PdfPreviewModal", () => {
  describe("モーダルの開閉", () => {
    it("open=true のときモーダルが表示される", () => {
      setupModal({ open: true });

      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText(PDF_PREVIEW_TITLE)).toBeInTheDocument();
    });

    it("open=false のときモーダルが表示されない", () => {
      setupModal({ open: false });

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("閉じるボタンをクリックすると onOpenChange(false) が呼ばれる", async () => {
      const user = userEvent.setup();
      const props = setupModal();

      const closeButton = screen.getByRole("button", {
        name: BUTTON_CLOSE,
      });
      await user.click(closeButton);

      expect(props.onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe("PDF表示", () => {
    it("pdfUrl が null のとき読み込み中テキストが表示される", () => {
      setupModal({ pdfUrl: null });

      expect(screen.getByText(LOADING_TEXT)).toBeInTheDocument();
      expect(screen.queryByTitle(PDF_PREVIEW_TITLE)).not.toBeInTheDocument();
    });

    it("pdfUrl があるとき iframe に表示される", () => {
      setupModal({ pdfUrl: MOCK_PDF_URL });

      const iframe = screen.getByTitle(PDF_PREVIEW_TITLE);
      expect(iframe).toHaveAttribute("src", MOCK_PDF_URL);
      expect(screen.queryByText(LOADING_TEXT)).not.toBeInTheDocument();
    });
  });

  describe("PDF の内容についての警告", () => {
    it("警告があるとき、1 件ごとに帯を表示する", () => {
      setupModal({ pdfUrl: MOCK_PDF_URL, warnings: ["警告A", "警告B"] });

      expect(
        screen.getAllByRole("alert").map((alert) => alert.textContent)
      ).toEqual(["警告A", "警告B"]);
      expect(screen.getByTitle(PDF_PREVIEW_TITLE)).toBeInTheDocument();
    });

    it("警告がないとき、帯を表示しない", () => {
      setupModal({ pdfUrl: MOCK_PDF_URL, warnings: [] });

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });

  describe("ダウンロードボタン", () => {
    it("ダウンロードボタンをクリックすると onDownload が呼ばれる", async () => {
      const user = userEvent.setup();
      const props = setupModal({ pdfUrl: MOCK_PDF_URL });

      const downloadButton = screen.getByRole("button", {
        name: PDF_DOWNLOAD_LABEL,
      });
      await user.click(downloadButton);

      expect(props.onDownload).toHaveBeenCalledTimes(1);
    });
  });

  describe("フルスクリーン機能", () => {
    /** 全画面の切り替えを再現する（jsdom は document.fullscreenElement を持たない） */
    function changeFullscreen(element: Element | null) {
      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        value: element,
      });
      act(() => {
        document.dispatchEvent(new Event("fullscreenchange"));
      });
    }

    afterEach(() => {
      Reflect.deleteProperty(document, "fullscreenElement");
    });

    it("全画面かどうかをボタンの押下状態で伝える", () => {
      setupModal();
      const fullscreenButton = screen.getByRole("button", {
        name: PDF_PREVIEW_FULLSCREEN_TOOLTIP,
      });
      expect(fullscreenButton).toHaveAttribute("aria-pressed", "false");

      changeFullscreen(screen.getByRole("dialog"));
      expect(fullscreenButton).toHaveAttribute("aria-pressed", "true");

      // Esc キーなど、ボタン以外で解除したときも戻る
      changeFullscreen(null);
      expect(fullscreenButton).toHaveAttribute("aria-pressed", "false");
    });

    it("フルスクリーンボタンが表示される", () => {
      setupModal();

      const fullscreenButton = screen.getByRole("button", {
        name: PDF_PREVIEW_FULLSCREEN_TOOLTIP,
      });
      expect(fullscreenButton).toBeInTheDocument();
    });

    it("フルスクリーンボタンクリックでエラーが発生しない", async () => {
      // jsdom環境ではrequestFullscreenが利用不可だが、
      // コンポーネントはエラーをキャッチするため正常に動作する
      const user = userEvent.setup();
      setupModal();

      const fullscreenButton = screen.getByRole("button", {
        name: PDF_PREVIEW_FULLSCREEN_TOOLTIP,
      });

      // エラーがthrowされないことを確認
      await expect(user.click(fullscreenButton)).resolves.not.toThrow();
    });
  });
});
