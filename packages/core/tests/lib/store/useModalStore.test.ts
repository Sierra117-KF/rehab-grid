import {
  SECURITY_DISCLAIMER_EXPIRY_MS,
  SECURITY_DISCLAIMER_TIMESTAMP_KEY,
  SECURITY_DISCLAIMER_VERSION_KEY,
} from "@rehab-grid/core/lib/constants";
import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * ストアの初期状態
 *
 * @remarks
 * beforeEachでストアをリセットする際に使用する。
 * テスト間の独立性を確保するため、各テスト開始時にこの状態に戻す。
 */
const INITIAL_STATE = {
  isSecurityDisclaimerOpen: false,
  afterConsent: null,
  isDesignSettingsOpen: false,
  isTemplateSelectOpen: false,
};

describe("useModalStore", () => {
  beforeEach(() => {
    // テスト間の独立性を確保するため、ストアを初期状態にリセット
    useModalStore.setState(INITIAL_STATE);
    // ストレージをクリア
    localStorage.clear();
  });

  afterEach(() => {
    // 途中で失敗しても、フェイクタイマーを後続のテストに残さない
    vi.useRealTimers();
  });

  describe("初期状態", () => {
    it("isSecurityDisclaimerOpen が初期値 false である", () => {
      const state = useModalStore.getState();

      expect(state.isSecurityDisclaimerOpen).toBeFalsy();
    });
  });

  describe("setDesignSettingsOpen", () => {
    it("デザイン設定ダイアログを開閉できる", () => {
      const { setDesignSettingsOpen } = useModalStore.getState();
      expect(useModalStore.getState().isDesignSettingsOpen).toBeFalsy();

      setDesignSettingsOpen(true);
      expect(useModalStore.getState().isDesignSettingsOpen).toBeTruthy();

      setDesignSettingsOpen(false);
      expect(useModalStore.getState().isDesignSettingsOpen).toBeFalsy();
    });
  });

  describe("setTemplateSelectOpen", () => {
    it("テンプレート選択モーダルは閉じた状態で始まり、開閉できる", () => {
      const { setTemplateSelectOpen } = useModalStore.getState();
      expect(useModalStore.getState().isTemplateSelectOpen).toBeFalsy();

      setTemplateSelectOpen(true);
      expect(useModalStore.getState().isTemplateSelectOpen).toBeTruthy();

      setTemplateSelectOpen(false);
      expect(useModalStore.getState().isTemplateSelectOpen).toBeFalsy();
    });
  });

  describe("openSecurityDisclaimer", () => {
    it("呼び出し後に isSecurityDisclaimerOpen が true になる", () => {
      const { openSecurityDisclaimer } = useModalStore.getState();

      openSecurityDisclaimer();

      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeTruthy();
    });

    it("既に true の状態で呼び出しても true のままである", () => {
      // Arrange: 既にモーダルが開いている状態
      useModalStore.setState({ isSecurityDisclaimerOpen: true });
      const { openSecurityDisclaimer } = useModalStore.getState();

      // Act
      openSecurityDisclaimer();

      // Assert
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeTruthy();
    });
  });

  describe("closeSecurityDisclaimer", () => {
    it("呼び出し後に isSecurityDisclaimerOpen が false になる", () => {
      // Arrange: モーダルが開いている状態
      useModalStore.setState({ isSecurityDisclaimerOpen: true });
      const { closeSecurityDisclaimer } = useModalStore.getState();

      // Act
      closeSecurityDisclaimer();

      // Assert
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeFalsy();
    });

    it("既に false の状態で呼び出しても false のままである", () => {
      const { closeSecurityDisclaimer } = useModalStore.getState();

      closeSecurityDisclaimer();

      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeFalsy();
    });
  });

  describe("状態遷移", () => {
    it("open → close → open の連続操作が正しく動作する", () => {
      const { openSecurityDisclaimer, closeSecurityDisclaimer } =
        useModalStore.getState();

      // 初期状態: false
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeFalsy();

      // open → true
      openSecurityDisclaimer();
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeTruthy();

      // close → false
      closeSecurityDisclaimer();
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeFalsy();

      // open → true
      openSecurityDisclaimer();
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeTruthy();
    });
  });

  describe("checkDisclaimerRequired", () => {
    it("まだ同意していなければ true を返す", () => {
      expect(useModalStore.getState().checkDisclaimerRequired()).toBeTruthy();
    });

    it("同意してから 30 日たつまでは false、30 日たつと true を返す", () => {
      vi.useFakeTimers();
      const { checkDisclaimerRequired, recordDisclaimerConsent } =
        useModalStore.getState();

      recordDisclaimerConsent();
      vi.advanceTimersByTime(SECURITY_DISCLAIMER_EXPIRY_MS - 1);
      // 新しいタブには sessionStorage が引き継がれない
      sessionStorage.clear();
      expect(checkDisclaimerRequired()).toBeFalsy();

      vi.advanceTimersByTime(1);
      expect(checkDisclaimerRequired()).toBeTruthy();
    });

    it("同意時刻が数値として読めなければ true を返す", () => {
      const { checkDisclaimerRequired, recordDisclaimerConsent } =
        useModalStore.getState();

      recordDisclaimerConsent();
      localStorage.setItem(SECURITY_DISCLAIMER_TIMESTAMP_KEY, "invalid");

      expect(checkDisclaimerRequired()).toBeTruthy();
    });

    it("30 日以内でも、同意した後に文面のバージョンが変わっていれば true を返す", () => {
      const { checkDisclaimerRequired, recordDisclaimerConsent } =
        useModalStore.getState();

      recordDisclaimerConsent();
      localStorage.setItem(SECURITY_DISCLAIMER_VERSION_KEY, "0");

      expect(checkDisclaimerRequired()).toBeTruthy();
    });

    it("バージョンを記録していなかった頃の同意だけなら true を返す", () => {
      localStorage.setItem(
        SECURITY_DISCLAIMER_TIMESTAMP_KEY,
        Date.now().toString()
      );

      expect(useModalStore.getState().checkDisclaimerRequired()).toBeTruthy();
    });
  });

  describe("recordDisclaimerConsent", () => {
    it("有効期限と「続きから再開」の判定に使う同意時刻を localStorage に残す", () => {
      const now = Date.now();
      vi.setSystemTime(now);
      const { recordDisclaimerConsent } = useModalStore.getState();

      recordDisclaimerConsent();

      expect(localStorage.getItem(SECURITY_DISCLAIMER_TIMESTAMP_KEY)).toBe(
        now.toString()
      );
    });
  });

  describe("tryNavigateToEditor", () => {
    it("モーダル表示が必要な場合は openSecurityDisclaimer を呼ぶ", () => {
      const mockRouter = { push: vi.fn() };
      const { tryNavigateToEditor } = useModalStore.getState();

      tryNavigateToEditor(mockRouter);

      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeTruthy();
      expect(mockRouter.push).not.toHaveBeenCalled();
    });

    it("モーダル表示が不要な場合は router.push を呼ぶ", () => {
      // 同意済みにしてモーダルをスキップ
      useModalStore.getState().recordDisclaimerConsent();
      const mockRouter = { push: vi.fn() };
      const { tryNavigateToEditor } = useModalStore.getState();

      tryNavigateToEditor(mockRouter);

      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeFalsy();
      expect(mockRouter.push).toHaveBeenCalledWith("/training");
    });

    it("同意が不要なら、渡した処理をすぐ実行する", () => {
      useModalStore.getState().recordDisclaimerConsent();
      const mockRouter = { push: vi.fn() };
      const openEditor = vi.fn();

      useModalStore.getState().tryNavigateToEditor(mockRouter, openEditor);

      expect(openEditor).toHaveBeenCalledTimes(1);
      // 遷移も渡した処理に任せる
      expect(mockRouter.push).not.toHaveBeenCalled();
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeFalsy();
    });

    it("同意が必要なら、渡した処理を実行せずに覚えてモーダルを開く", () => {
      const openEditor = vi.fn();

      useModalStore
        .getState()
        .tryNavigateToEditor({ push: vi.fn() }, openEditor);

      expect(openEditor).not.toHaveBeenCalled();
      expect(useModalStore.getState().isSecurityDisclaimerOpen).toBeTruthy();
      expect(useModalStore.getState().afterConsent).toBe(openEditor);
    });

    it("モーダルを閉じると処理を捨て、次に開いたときに持ち越さない", () => {
      const mockRouter = { push: vi.fn() };
      const openTemplate = vi.fn();
      const { tryNavigateToEditor, closeSecurityDisclaimer } =
        useModalStore.getState();

      tryNavigateToEditor(mockRouter, openTemplate);
      closeSecurityDisclaimer();
      expect(useModalStore.getState().afterConsent).toBeNull();

      tryNavigateToEditor(mockRouter);
      useModalStore.getState().afterConsent?.();

      expect(openTemplate).not.toHaveBeenCalled();
      expect(mockRouter.push).toHaveBeenCalledWith("/training");
    });
  });
});
