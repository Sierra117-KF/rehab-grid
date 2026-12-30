"use client";

import { SECURITY_DISCLAIMER_BACKUP_DESCRIPTION_DESKTOP } from "@rehab-grid/core/lib/constants";
import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import { SecurityDisclaimerModal } from "@rehab-grid/ui/components/layout/SecurityDisclaimerModal";
import { useDisclaimerOnEditor } from "@rehab-grid/ui/components/layout/useDisclaimerOnEditor";
import { useCallback } from "react";

/**
 * Desktop版専用のセキュリティ免責モーダルプロバイダー
 *
 * @remarks
 * Web版のDisclaimerModalProviderをDesktop環境向けにカスタマイズ。
 * - エディタページ（/）にいる時のみモーダルを表示（ページに置き、エラーの案内画面にはかぶせない）
 * - 常にpreventDismiss=true（外側クリック・Escape無効）
 * - キャンセルボタン非表示（showCancelButton=false）
 * - 未同意のまま他ページから戻った時もモーダルを再表示（useDisclaimerOnEditor が pathname を監視）
 * - データの保存とバックアップの説明は、ブラウザに触れない Desktop 版の文面にする
 */
export function DesktopDisclaimerModalProvider() {
  const {
    isSecurityDisclaimerOpen,
    closeSecurityDisclaimer,
    recordDisclaimerConsent,
  } = useModalStore();

  useDisclaimerOnEditor("/");

  /**
   * 同意ボタンクリック時のハンドラ
   *
   * 同意を記録してモーダルを閉じる。Desktop版ではページ遷移なし。
   */
  const handleAgree = useCallback(() => {
    recordDisclaimerConsent();
    closeSecurityDisclaimer();
  }, [closeSecurityDisclaimer, recordDisclaimerConsent]);

  /**
   * モーダル開閉状態変更ハンドラ
   */
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        closeSecurityDisclaimer();
      }
    },
    [closeSecurityDisclaimer],
  );

  return (
    <SecurityDisclaimerModal
      open={isSecurityDisclaimerOpen}
      onOpenChange={handleOpenChange}
      onAgree={handleAgree}
      preventDismiss
      showCancelButton={false}
      backupDescription={SECURITY_DISCLAIMER_BACKUP_DESCRIPTION_DESKTOP}
    />
  );
}
