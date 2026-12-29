"use client";

import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import { SecurityDisclaimerModal } from "@rehab-grid/ui/components/layout/SecurityDisclaimerModal";
import { useDisclaimerOnEditor } from "@rehab-grid/ui/components/layout/useDisclaimerOnEditor";
import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";

/**
 * セキュリティ免責モーダルのプロバイダーコンポーネント
 *
 * @remarks
 * エディタを開く操作があるページ（トップ・情報ページ）と、エディタのレイアウトに置く。
 * ルートレイアウトに置くと `app/error.tsx` の外側になり、エラーの案内画面にモーダルがかぶさる。
 *
 * エディタページ（/training）に直接アクセスした場合でも、
 * 初回・期限切れ後・文面のバージョンが変わった後はモーダルを自動表示し、利用規約への同意を求める。
 *
 * @returns セキュリティ免責モーダルコンポーネント
 */
export function DisclaimerModalProvider() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    isSecurityDisclaimerOpen,
    afterConsent,
    closeSecurityDisclaimer,
    recordDisclaimerConsent,
  } = useModalStore();

  useDisclaimerOnEditor("/training");

  /**
   * 同意後の処理ハンドラ
   *
   * @remarks
   * 同意を記録し、モーダルを閉じてから、モーダルを開いた側が渡した処理を実行する
   * （閉じるとストアの afterConsent は消えるが、ここでは描画時の値を使うので残る）。
   * 渡されていなければ /training へ遷移し、すでにいる場合は何もしない。
   */
  const handleAgree = useCallback(() => {
    recordDisclaimerConsent();
    closeSecurityDisclaimer();
    if (afterConsent) {
      afterConsent();
    } else if (pathname !== "/training") {
      router.push("/training");
    }
  }, [
    afterConsent,
    closeSecurityDisclaimer,
    recordDisclaimerConsent,
    router,
    pathname,
  ]);

  /**
   * キャンセル時の処理ハンドラ
   *
   * @remarks
   * エディタページで直接アクセスした場合、キャンセル時はトップページへ遷移する。
   * トップページから開いた場合は遷移なし（モーダルが閉じるのみ）。
   */
  const handleCancel = useCallback(() => {
    if (pathname === "/training") {
      router.push("/");
    }
  }, [pathname, router]);

  // エディタページで直接アクセスした場合は外側クリックで閉じない
  const isDirectAccess = pathname === "/training";

  return (
    <SecurityDisclaimerModal
      open={isSecurityDisclaimerOpen}
      onOpenChange={(open) => {
        if (!open) closeSecurityDisclaimer();
      }}
      onAgree={handleAgree}
      onCancel={handleCancel}
      preventDismiss={isDirectAccess}
    />
  );
}
