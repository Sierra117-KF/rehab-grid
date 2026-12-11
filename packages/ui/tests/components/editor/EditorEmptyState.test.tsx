import {
  BUTTON_ADD_CARD,
  createEmptyStateShowAllTemplatesLabel,
  EMPTY_STATE_PASTE_HINT,
  EMPTY_STATE_PHOTO_CAMERA_LABEL,
  EMPTY_STATE_PHOTO_DROP_HINT,
  EMPTY_STATE_PHOTO_SELECT_LABEL,
  EMPTY_STATE_TITLE,
  IMAGE_LIBRARY_UPLOADING,
  IMAGE_LIBRARY_VIDEO_NOT_SUPPORTED,
  IMAGE_UPLOAD_WARNING,
} from "@rehab-grid/core/lib/constants";
import {
  FEATURED_TEMPLATE_IDS,
  getTemplateById,
  TEMPLATES,
} from "@rehab-grid/core/lib/templates";
import {
  EditorEmptyState,
  type EditorEmptyStateProps,
} from "@rehab-grid/ui/components/editor/EmptyState";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockToastError } = vi.hoisted(() => ({
  mockToastError: vi.fn(),
}));

vi.mock("next/image", async () => {
  const { mockNextImage } = await import("@/tests/mocks/next-image");
  return mockNextImage;
});

vi.mock("sonner", () => ({
  toast: { error: mockToastError },
}));

/** おすすめのテンプレート（表示順） */
const FEATURED_TEMPLATES = FEATURED_TEMPLATE_IDS.map((id) => {
  const template = getTemplateById(id);
  if (template === undefined) throw new Error(`missing template: ${id}`);
  return template;
});

/** 最初のおすすめテンプレート */
const FIRST_FEATURED = FEATURED_TEMPLATES[0];
if (FIRST_FEATURED === undefined) throw new Error("no featured templates");

/**
 * EditorEmptyState を描画する
 */
function setup(overrides: Partial<EditorEmptyStateProps> = {}) {
  const props: EditorEmptyStateProps = {
    onFilesSelected: vi.fn(),
    isUploading: false,
    onTemplateSelect: vi.fn(),
    onOpenAllTemplates: vi.fn(),
    onAddBlankCard: vi.fn(),
    applyingTemplateId: null,
    ...overrides,
  };
  render(<EditorEmptyState {...props} />);
  return props;
}

/**
 * テンプレートのボタンを名前で取得する（サムネイルの alt も名前に含まれるため部分一致）
 */
function getTemplateButton(name: string) {
  return screen.getByRole("button", {
    name: (accessibleName) => accessibleName.includes(name),
  });
}

/** 写真の file input（ギャラリー） */
function getFileInput() {
  return screen.getByTestId<HTMLInputElement>("empty-state-file-input");
}

/** 写真の file input（カメラ） */
function getCameraInput() {
  return screen.getByTestId<HTMLInputElement>("empty-state-camera-input");
}

/** 操作ボタン（写真・テンプレート・すべて見る・白紙）を全部取得する */
function getAllActionButtons() {
  return screen.getAllByRole("button");
}

describe("EditorEmptyState", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("デスクトップ", () => {
    it("見出し・ドロップと貼り付けの案内・患者様の写真の警告を出す", () => {
      setup();

      expect(
        screen.getByRole("heading", { name: EMPTY_STATE_TITLE })
      ).toBeInTheDocument();
      expect(screen.getByText(EMPTY_STATE_PHOTO_DROP_HINT)).toBeInTheDocument();
      expect(screen.getByText(EMPTY_STATE_PASTE_HINT)).toBeInTheDocument();
      expect(screen.getByText(IMAGE_UPLOAD_WARNING)).toBeInTheDocument();
    });

    it("カメラのボタンと入力は出さない", () => {
      setup();

      expect(
        screen.queryByRole("button", { name: EMPTY_STATE_PHOTO_CAMERA_LABEL })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("empty-state-camera-input")
      ).not.toBeInTheDocument();
    });

    it("写真の入力は複数選択でき、画像の形式だけを受け付ける", () => {
      setup();

      const input = getFileInput();
      expect(input).toHaveAttribute("multiple");
      expect(input.accept).toContain("image/jpeg");
    });

    it("「写真を選ぶ」で隠れた file input を開く", async () => {
      const user = userEvent.setup();
      setup();
      const clickSpy = vi.spyOn(getFileInput(), "click");

      await user.click(
        screen.getByRole("button", { name: EMPTY_STATE_PHOTO_SELECT_LABEL })
      );

      expect(clickSpy).toHaveBeenCalledTimes(1);
    });

    it("写真を選ぶと onFilesSelected に全部渡し、同じ写真を選び直せるよう value を戻す", async () => {
      const user = userEvent.setup();
      const props = setup();
      const files = [
        new File(["a"], "a.png", { type: "image/png" }),
        new File(["b"], "b.jpg", { type: "image/jpeg" }),
      ];

      const input = getFileInput();
      await user.upload(input, files);

      expect(props.onFilesSelected).toHaveBeenCalledTimes(1);
      expect(props.onFilesSelected).toHaveBeenCalledWith(files);
      expect(input.value).toBe("");
    });

    it("おすすめのテンプレート 6 件を表示順に並べ、サムネイルを付ける", () => {
      setup();

      const buttons = FEATURED_TEMPLATES.map((template) =>
        getTemplateButton(template.name)
      );
      expect(buttons).toHaveLength(6);
      // 表示順（DOM の並び）が FEATURED_TEMPLATE_IDS の順であること
      buttons.slice(1).forEach((button, index) => {
        const previous = buttons[index];
        if (previous === undefined) throw new Error("unreachable");
        expect(
          previous.compareDocumentPosition(button) &
            Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
      });
      expect(
        screen.getByRole("img", { name: `${FIRST_FEATURED.name}の仕上がり` })
      ).toHaveAttribute("src", `/templates/${FIRST_FEATURED.path}/preview.webp`);
    });

    it("テンプレートを押すと onTemplateSelect に ID を渡す", async () => {
      const user = userEvent.setup();
      const props = setup();

      await user.click(getTemplateButton(FIRST_FEATURED.name));

      expect(props.onTemplateSelect).toHaveBeenCalledWith(FIRST_FEATURED.id);
    });

    it("「すべて見る」に公式テンプレートの件数を出し、押すと onOpenAllTemplates を呼ぶ", async () => {
      const user = userEvent.setup();
      const props = setup();

      await user.click(
        screen.getByRole("button", {
          name: createEmptyStateShowAllTemplatesLabel(TEMPLATES.length),
        })
      );

      expect(props.onOpenAllTemplates).toHaveBeenCalledTimes(1);
    });

    it("「カードを追加」で onAddBlankCard を呼ぶ", async () => {
      const user = userEvent.setup();
      const props = setup();

      await user.click(screen.getByRole("button", { name: BUTTON_ADD_CARD }));

      expect(props.onAddBlankCard).toHaveBeenCalledTimes(1);
    });

    it("Tab で 写真を選ぶ → テンプレート → すべて見る → カードを追加 の順に移れる", async () => {
      const user = userEvent.setup();
      setup();

      await user.tab();
      expect(
        screen.getByRole("button", { name: EMPTY_STATE_PHOTO_SELECT_LABEL })
      ).toHaveFocus();

      for (const template of FEATURED_TEMPLATES) {
        await user.tab();
        expect(getTemplateButton(template.name)).toHaveFocus();
      }

      await user.tab();
      expect(
        screen.getByRole("button", {
          name: createEmptyStateShowAllTemplatesLabel(TEMPLATES.length),
        })
      ).toHaveFocus();

      await user.tab();
      expect(
        screen.getByRole("button", { name: BUTTON_ADD_CARD })
      ).toHaveFocus();
    });
  });

  describe("モバイル", () => {
    it("「カメラで撮影」「写真を選ぶ」の 2 ボタンを出し、ドロップと貼り付けの案内は出さない", () => {
      setup({ isMobile: true });

      expect(
        screen.getByRole("button", { name: EMPTY_STATE_PHOTO_CAMERA_LABEL })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: EMPTY_STATE_PHOTO_SELECT_LABEL })
      ).toBeInTheDocument();
      expect(
        screen.queryByText(EMPTY_STATE_PHOTO_DROP_HINT)
      ).not.toBeInTheDocument();
      expect(screen.queryByText(EMPTY_STATE_PASTE_HINT)).not.toBeInTheDocument();
      expect(screen.getByText(IMAGE_UPLOAD_WARNING)).toBeInTheDocument();
    });

    it("カメラの入力は背面カメラで撮影する", () => {
      setup({ isMobile: true });

      expect(getCameraInput()).toHaveAttribute("capture", "environment");
    });

    it("カメラで撮った写真を onFilesSelected に渡す", () => {
      const props = setup({ isMobile: true });
      const photo = new File(["a"], "photo.jpg", { type: "image/jpeg" });

      fireEvent.change(getCameraInput(), { target: { files: [photo] } });

      expect(props.onFilesSelected).toHaveBeenCalledWith([photo]);
    });

    it("カメラで動画を選んだときはエラーを出し、onFilesSelected は呼ばない", () => {
      const props = setup({ isMobile: true });
      const video = new File(["v"], "movie.mp4", { type: "video/mp4" });

      fireEvent.change(getCameraInput(), { target: { files: [video] } });

      expect(mockToastError).toHaveBeenCalledWith(
        IMAGE_LIBRARY_VIDEO_NOT_SUPPORTED
      );
      expect(props.onFilesSelected).not.toHaveBeenCalled();
    });
  });

  describe("処理中の相互排他", () => {
    it("写真の取り込み中はすべての操作ボタンと隠し入力を無効にし、取り込み中と知らせる", () => {
      setup({ isUploading: true });

      getAllActionButtons().forEach((button) => {
        expect(button).toBeDisabled();
      });
      expect(getFileInput()).toBeDisabled();
      expect(screen.getByRole("status")).toHaveTextContent(
        IMAGE_LIBRARY_UPLOADING
      );
    });

    it("テンプレートの適用中はすべての操作ボタンを無効にし、押したテンプレートにだけスピナーを出す", () => {
      setup({ applyingTemplateId: FIRST_FEATURED.id });

      getAllActionButtons().forEach((button) => {
        expect(button).toBeDisabled();
      });
      const spinners = screen.getAllByTestId("empty-state-template-spinner");
      expect(spinners).toHaveLength(1);
      expect(getTemplateButton(FIRST_FEATURED.name)).toContainElement(
        spinners[0] ?? null
      );
      expect(getTemplateButton(FIRST_FEATURED.name)).toHaveAttribute(
        "aria-busy",
        "true"
      );
    });

    it("処理中でなければ取り込み中の表示もスピナーも出さない", () => {
      setup();

      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("empty-state-template-spinner")
      ).not.toBeInTheDocument();
      getAllActionButtons().forEach((button) => {
        expect(button).toBeEnabled();
      });
    });
  });
});
