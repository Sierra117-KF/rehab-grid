import {
  SECURITY_DISCLAIMER_EXPIRY_MS,
  SECURITY_DISCLAIMER_TIMESTAMP_KEY,
  SECURITY_DISCLAIMER_VERSION,
  SECURITY_DISCLAIMER_VERSION_KEY,
} from "@rehab-grid/core/lib/constants";
import type { ModalState } from "@rehab-grid/core/types";
import { create } from "zustand";

/**
 * アプリケーション全体のモーダル状態を管理するZustandストア
 *
 * @remarks
 * セキュリティ免責モーダルなど、複数のコンポーネントから参照されるモーダルの
 * 状態を一元管理することで、DRY原則を遵守し、コードの重複を防ぐ。
 *
 * セキュリティ免責モーダルは、同意した文面のバージョンと時刻を localStorage に残し、
 * 文面のバージョンが変わったときと、有効期限を過ぎたときに再表示する。
 */
export const useModalStore = create<ModalState>((set, get) => ({
  isSecurityDisclaimerOpen: false,
  openSecurityDisclaimer: () => set({ isSecurityDisclaimerOpen: true }),
  closeSecurityDisclaimer: () =>
    set({ isSecurityDisclaimerOpen: false, afterConsent: null }),
  afterConsent: null,

  checkDisclaimerRequired: () => {
    const agreedVersion = localStorage.getItem(SECURITY_DISCLAIMER_VERSION_KEY);
    if (agreedVersion !== SECURITY_DISCLAIMER_VERSION) return true;

    const agreedAt = Number(
      localStorage.getItem(SECURITY_DISCLAIMER_TIMESTAMP_KEY)
    );
    // 時刻が壊れていて NaN になったときも再表示するよう、「期限内である」ことを確かめる
    const isWithinExpiry = Date.now() - agreedAt < SECURITY_DISCLAIMER_EXPIRY_MS;
    return !isWithinExpiry;
  },

  recordDisclaimerConsent: () => {
    localStorage.setItem(
      SECURITY_DISCLAIMER_VERSION_KEY,
      SECURITY_DISCLAIMER_VERSION
    );
    localStorage.setItem(
      SECURITY_DISCLAIMER_TIMESTAMP_KEY,
      Date.now().toString()
    );
  },

  tryNavigateToEditor: (
    router,
    openEditor = () => router.push("/training")
  ) => {
    if (get().checkDisclaimerRequired()) {
      set({ isSecurityDisclaimerOpen: true, afterConsent: openEditor });
    } else {
      openEditor();
    }
  },

  isDesignSettingsOpen: false,
  designSettingsSection: null,
  setDesignSettingsOpen: (open, section) =>
    set({ isDesignSettingsOpen: open, designSettingsSection: section ?? null }),

  isExerciseCardLibraryOpen: false,
  setExerciseCardLibraryOpen: (open) =>
    set({ isExerciseCardLibraryOpen: open }),

  isTemplateSelectOpen: false,
  setTemplateSelectOpen: (open) => set({ isTemplateSelectOpen: open }),
}));
