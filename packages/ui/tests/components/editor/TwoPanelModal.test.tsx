import {
  BUTTON_CANCEL,
  IMAGE_EDIT_LOAD_FAILED_MESSAGE,
  IMAGE_EDIT_SAVE_LABEL,
  IMAGE_EDIT_SAVING_LABEL,
  IMAGE_EDIT_ZOOM_LABEL,
  TWO_PANEL_CHANGE_IMAGE_LABEL,
  TWO_PANEL_LABEL,
  TWO_PANEL_LEFT_LABEL,
  TWO_PANEL_PICKER_BACK_LABEL,
  TWO_PANEL_PICKER_EMPTY_MESSAGE,
  TWO_PANEL_PICKER_TITLE_LEFT,
  TWO_PANEL_PICKER_TITLE_RIGHT,
  TWO_PANEL_RIGHT_LABEL,
  TWO_PANEL_SAVE_REQUIRED_HINT,
  TWO_PANEL_SELECT_IMAGE_LABEL,
  TWO_PANEL_SWAP_LABEL,
} from "@rehab-grid/core/lib/constants";
import type { ImageEditSource } from "@rehab-grid/core/utils/imageEdit";
import {
  TwoPanelModal,
  type TwoPanelModalProps,
} from "@rehab-grid/ui/components/editor/TwoPanelModal";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

// next/image モック
vi.mock("next/image", async () => {
  const { mockNextImage } = await import("@/tests/mocks/next-image");
  return mockNextImage;
});

// useLiveQuery モック
const { mockUseLiveQuery } = vi.hoisted(() => ({
  mockUseLiveQuery: vi.fn(),
}));
vi.mock("dexie-react-hooks", () => ({
  useLiveQuery: mockUseLiveQuery,
}));

// useObjectUrls モック
const { mockUseObjectUrls } = vi.hoisted(() => ({
  mockUseObjectUrls: vi.fn(() => new Map<string, string>()),
}));
vi.mock("@rehab-grid/core/hooks/useObjectUrls", () => ({
  useObjectUrls: mockUseObjectUrls,
}));

// sonner モック
const { mockToastError } = vi.hoisted(() => ({
  mockToastError: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: mockToastError,
  },
}));

// Canvas 描画だけをモックし、hitTestTwoPanel / createTwoPanelSlot は実装を使う
const { mockDrawTwoPanelImage } = vi.hoisted(() => ({
  mockDrawTwoPanelImage: vi.fn(),
}));
vi.mock(
  import("@rehab-grid/core/utils/twoPanelImage"),
  async (importOriginal) => ({
    ...(await importOriginal()),
    drawTwoPanelImage: mockDrawTwoPanelImage,
  })
);

// loadImageEditSource だけをモックし、clampCrop / getCropRect / panCrop は実装を使う
const { mockLoadImageEditSource } = vi.hoisted(() => ({
  mockLoadImageEditSource: vi.fn(),
}));
vi.mock(
  import("@rehab-grid/core/utils/imageEdit"),
  async (importOriginal) => ({
    ...(await importOriginal()),
    loadImageEditSource: mockLoadImageEditSource,
  })
);

/**
 * テスト用の画像ソースを生成する
 */
function createImageSource(
  displayName: string,
  width = 1200,
  height = 800
): ImageEditSource {
  return {
    image: {
      source: document.createElement("canvas"),
      width,
      height,
    },
    displayName,
  };
}

/**
 * テスト用の IndexedDB 画像レコードを生成する
 */
function createStoredImage(id: string, fileName: string) {
  return {
    id,
    blob: new Blob(["test"], { type: "image/webp" }),
    createdAt: new Date(),
    fileName,
  };
}

/** デフォルトの取り込み画像一覧 */
const DEFAULT_STORED_IMAGES = [
  createStoredImage("img-1", "開始.webp"),
  createStoredImage("img-2", "終了.webp"),
];

/**
 * TwoPanelModal のセットアップヘルパー
 */
function setupModal(
  overrides: Partial<TwoPanelModalProps> = {},
  options: { storedImages?: ReturnType<typeof createStoredImage>[] } = {}
) {
  const storedImages =
    "storedImages" in options ? options.storedImages : DEFAULT_STORED_IMAGES;

  mockUseLiveQuery.mockReturnValue(storedImages);
  mockUseObjectUrls.mockReturnValue(
    new Map(
      storedImages?.map((img) => [img.id, `blob:http://localhost/${img.id}`]) ??
        []
    )
  );

  const props: TwoPanelModalProps = {
    initialLeft: createImageSource("開始"),
    onClose: vi.fn(),
    onSave: vi.fn(async () => Promise.resolve()),
    ...overrides,
  };
  render(<TwoPanelModal {...props} />);
  return props;
}

/**
 * プレビュー Canvas の矩形を 600×360 に固定して返す
 *
 * @remarks
 * 論理座標 1200×720 のちょうど 1/2 スケールなので、
 * 左コマ中央は (150, 180)、右コマ中央は (450, 180) になる
 */
function mockPreviewRect() {
  const preview = screen.getByRole("img", { name: "2分割のプレビュー" });
  vi.spyOn(preview, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ x: 0, y: 0, width: 600, height: 360 })
  );
  return preview;
}

describe("TwoPanelModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLElement.prototype.setPointerCapture = vi.fn();
  });

  it("initialLeft ありで開くと左に画像が入り、右が空のため保存できず案内文が出る", () => {
    const initialLeft = createImageSource("開始");
    setupModal({ initialLeft });

    expect(
      screen.getByRole("dialog", { name: TWO_PANEL_LABEL })
    ).toBeInTheDocument();

    const leftRegion = screen.getByRole("region", {
      name: TWO_PANEL_LEFT_LABEL,
    });
    const rightRegion = screen.getByRole("region", {
      name: TWO_PANEL_RIGHT_LABEL,
    });

    expect(
      within(leftRegion).getByRole("button", {
        name: TWO_PANEL_CHANGE_IMAGE_LABEL,
      })
    ).toBeInTheDocument();
    expect(
      within(leftRegion).getByLabelText(
        `${TWO_PANEL_LEFT_LABEL}の${IMAGE_EDIT_ZOOM_LABEL}`
      )
    ).toBeInTheDocument();

    expect(
      within(rightRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    ).toBeInTheDocument();
    expect(
      within(rightRegion).queryByLabelText(
        `${TWO_PANEL_RIGHT_LABEL}の${IMAGE_EDIT_ZOOM_LABEL}`
      )
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    ).toBeDisabled();
    expect(screen.getByText(TWO_PANEL_SAVE_REQUIRED_HINT)).toBeInTheDocument();

    expect(mockDrawTwoPanelImage).toHaveBeenCalledWith(
      expect.any(HTMLCanvasElement),
      {
        left: expect.objectContaining({
          image: initialLeft.image,
          displayName: "開始",
        }),
        right: null,
      },
      expect.any(Number)
    );
  });

  it("initialLeft = null で開くと左右とも空になる", () => {
    setupModal({ initialLeft: null });

    const leftRegion = screen.getByRole("region", {
      name: TWO_PANEL_LEFT_LABEL,
    });
    const rightRegion = screen.getByRole("region", {
      name: TWO_PANEL_RIGHT_LABEL,
    });

    expect(
      within(leftRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    ).toBeInTheDocument();
    expect(
      within(rightRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: TWO_PANEL_SWAP_LABEL })
    ).toBeDisabled();
  });

  it("右の「画像を選ぶ」からピッカーで取り込み画像を選ぶと編集画面に戻り保存できる", async () => {
    const user = userEvent.setup();
    const rightSource = createImageSource("終了");
    mockLoadImageEditSource.mockResolvedValue(rightSource);

    setupModal();

    const rightRegion = screen.getByRole("region", {
      name: TWO_PANEL_RIGHT_LABEL,
    });
    await user.click(
      within(rightRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    );

    // ピッカー表示中は見出しと取り込み画像一覧が出て、フッターは出ない
    expect(screen.getByText(TWO_PANEL_PICKER_TITLE_RIGHT)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "開始" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "終了" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "終了" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
      ).toBeEnabled();
    });
    expect(mockLoadImageEditSource).toHaveBeenCalledWith("img-2");
    expect(
      screen.queryByText(TWO_PANEL_SAVE_REQUIRED_HINT)
    ).not.toBeInTheDocument();
  });

  it("取り込み画像が 0 件のときは空状態の文言が出て、「戻る」で編集画面に戻る", async () => {
    const user = userEvent.setup();
    setupModal({ initialLeft: null }, { storedImages: [] });

    const leftRegion = screen.getByRole("region", {
      name: TWO_PANEL_LEFT_LABEL,
    });
    await user.click(
      within(leftRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    );

    expect(screen.getByText(TWO_PANEL_PICKER_TITLE_LEFT)).toBeInTheDocument();
    expect(
      screen.getByText(TWO_PANEL_PICKER_EMPTY_MESSAGE)
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: TWO_PANEL_PICKER_BACK_LABEL })
    );

    expect(
      screen.getByRole("img", { name: "2分割のプレビュー" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    ).toBeDisabled();
  });

  it("取り込み画像の読み込み中（undefined）は一覧も空状態メッセージも出さない", async () => {
    const user = userEvent.setup();
    setupModal({ initialLeft: null }, { storedImages: undefined });

    const leftRegion = screen.getByRole("region", {
      name: TWO_PANEL_LEFT_LABEL,
    });
    await user.click(
      within(leftRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    );

    expect(screen.getByText(TWO_PANEL_PICKER_TITLE_LEFT)).toBeInTheDocument();
    expect(
      screen.queryByText(TWO_PANEL_PICKER_EMPTY_MESSAGE)
    ).not.toBeInTheDocument();
  });

  it("空コマの位置をクリックするとそのコマのピッカーが開く", () => {
    setupModal();
    const preview = mockPreviewRect();

    // 右コマ中央（論理座標 x=900, y=360 → 表示座標 x=450, y=180）
    fireEvent.pointerDown(preview, { clientX: 450, clientY: 180, pointerId: 1 });

    expect(screen.getByText(TWO_PANEL_PICKER_TITLE_RIGHT)).toBeInTheDocument();
  });

  it("カーソルの形がポインターの乗っているコマに合わせて変わる", () => {
    setupModal();
    const preview = mockPreviewRect();

    // 画像のある左コマ
    fireEvent.pointerMove(preview, { clientX: 150, clientY: 180 });
    expect(preview).toHaveClass("cursor-grab");

    // 空の右コマ
    fireEvent.pointerMove(preview, { clientX: 450, clientY: 180 });
    expect(preview).toHaveClass("cursor-pointer");

    // 中央の隙間（論理座標 x=600）
    fireEvent.pointerMove(preview, { clientX: 300, clientY: 180 });
    expect(preview).toHaveClass("cursor-default");

    fireEvent.pointerMove(preview, { clientX: 150, clientY: 180 });
    fireEvent.pointerLeave(preview);
    expect(preview).toHaveClass("cursor-default");
  });

  it("入替で左右の内容が入れ替わる", async () => {
    const user = userEvent.setup();
    const leftSource = createImageSource("開始");
    const rightSource = createImageSource("終了");
    mockLoadImageEditSource.mockResolvedValue(rightSource);

    const props = setupModal({ initialLeft: leftSource });

    const rightRegion = screen.getByRole("region", {
      name: TWO_PANEL_RIGHT_LABEL,
    });
    await user.click(
      within(rightRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    );
    await user.click(screen.getByRole("button", { name: "終了" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
      ).toBeEnabled();
    });

    await user.click(
      screen.getByRole("button", { name: TWO_PANEL_SWAP_LABEL })
    );
    await user.click(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    );

    expect(props.onSave).toHaveBeenCalledWith({
      left: expect.objectContaining({
        image: rightSource.image,
        displayName: "終了",
      }),
      right: expect.objectContaining({
        image: leftSource.image,
        displayName: "開始",
      }),
    });
  });

  it("拡大スライダーの値が保存時の crop.zoom に反映される", async () => {
    const user = userEvent.setup();
    const rightSource = createImageSource("終了");
    mockLoadImageEditSource.mockResolvedValue(rightSource);

    const props = setupModal();

    const rightRegion = screen.getByRole("region", {
      name: TWO_PANEL_RIGHT_LABEL,
    });
    await user.click(
      within(rightRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    );
    await user.click(screen.getByRole("button", { name: "終了" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
      ).toBeEnabled();
    });

    fireEvent.change(
      screen.getByLabelText(`${TWO_PANEL_LEFT_LABEL}の${IMAGE_EDIT_ZOOM_LABEL}`),
      { target: { value: "2.5" } }
    );
    fireEvent.change(
      screen.getByLabelText(
        `${TWO_PANEL_RIGHT_LABEL}の${IMAGE_EDIT_ZOOM_LABEL}`
      ),
      { target: { value: "1.5" } }
    );

    await user.click(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    );

    expect(props.onSave).toHaveBeenCalledWith({
      left: expect.objectContaining({
        crop: expect.objectContaining({ zoom: 2.5 }),
      }),
      right: expect.objectContaining({
        crop: expect.objectContaining({ zoom: 1.5 }),
      }),
    });
  });

  it("画像があるコマをドラッグすると、そのコマの位置だけが動く", async () => {
    const user = userEvent.setup();
    const rightSource = createImageSource("終了");
    mockLoadImageEditSource.mockResolvedValue(rightSource);

    const props = setupModal();

    const rightRegion = screen.getByRole("region", {
      name: TWO_PANEL_RIGHT_LABEL,
    });
    await user.click(
      within(rightRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    );
    await user.click(screen.getByRole("button", { name: "終了" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
      ).toBeEnabled();
    });

    const preview = mockPreviewRect();
    // 左コマ中央 (150, 180) から右へ 60px ドラッグ（画像が右へ動くので centerX は小さくなる）
    fireEvent.pointerDown(preview, { clientX: 150, clientY: 180, pointerId: 1 });
    fireEvent.pointerMove(preview, { clientX: 210, clientY: 180, pointerId: 1 });
    fireEvent.pointerUp(preview, { clientX: 210, clientY: 180, pointerId: 1 });

    await user.click(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    );

    const saved = vi.mocked(props.onSave).mock.calls[0]?.[0];
    expect(saved).toBeDefined();
    expect(saved?.left.crop.centerX).toBeLessThan(0.5);
    expect(saved?.right.crop.centerX).toBe(0.5);
  });

  it("保存で onSave が { left, right } で呼ばれ、完了まで保存ボタンが押せない", async () => {
    const user = userEvent.setup();
    const leftSource = createImageSource("開始");
    const rightSource = createImageSource("終了");
    mockLoadImageEditSource.mockResolvedValue(rightSource);

    let resolveSave!: () => void;
    const onSave = vi.fn(
      async () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        })
    );

    setupModal({ initialLeft: leftSource, onSave });

    const rightRegion = screen.getByRole("region", {
      name: TWO_PANEL_RIGHT_LABEL,
    });
    await user.click(
      within(rightRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    );
    await user.click(screen.getByRole("button", { name: "終了" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
      ).toBeEnabled();
    });

    await user.click(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    );

    expect(onSave).toHaveBeenCalledWith({
      left: expect.objectContaining({
        image: leftSource.image,
        displayName: "開始",
      }),
      right: expect.objectContaining({
        image: rightSource.image,
        displayName: "終了",
      }),
    });
    expect(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVING_LABEL })
    ).toBeDisabled();

    resolveSave();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
      ).toBeEnabled();
    });
  });

  it("画像の読み込みに失敗したときはエラー通知を出し、保存できないままになる", async () => {
    const user = userEvent.setup();
    mockLoadImageEditSource.mockRejectedValue(new Error("decode failed"));

    setupModal();

    const rightRegion = screen.getByRole("region", {
      name: TWO_PANEL_RIGHT_LABEL,
    });
    await user.click(
      within(rightRegion).getByRole("button", {
        name: TWO_PANEL_SELECT_IMAGE_LABEL,
      })
    );
    await user.click(screen.getByRole("button", { name: "終了" }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        IMAGE_EDIT_LOAD_FAILED_MESSAGE
      );
    });
    expect(
      screen.getByRole("button", { name: IMAGE_EDIT_SAVE_LABEL })
    ).toBeDisabled();
  });

  it("キャンセルで onClose が呼ばれ、保存はされない", async () => {
    const user = userEvent.setup();
    const props = setupModal();

    await user.click(screen.getByRole("button", { name: BUTTON_CANCEL }));

    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.onSave).not.toHaveBeenCalled();
  });
});
