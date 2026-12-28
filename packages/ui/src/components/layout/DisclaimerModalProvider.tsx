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
 * 初回または期限切れ後はモーダルを自動表示し、利用規約への同意を求める。
 *
 * @returns セキュリティ免責モーダルコンポーネント
 */
export function DisclaimerModalProvider() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    isSecurityDisclaimerOpen,
    closeSecurityDisclaimer,
    recordDisclaimerConsent,
  } = useModalStore();

  useDisclaimerOnEditor("/training");

  /**
   * 同意後の処理ハンドラ
   *
   * @remarks
   * 同意を記録し、モーダルを閉じる。
   * すでにエディタページにいる場合は遷移をスキップする。
   */
  const handleAgree = useCallback(() => {
    recordDisclaimerConsent();
    closeSecurityDisclaimer();
    // すでに /training にいる場合は遷移不要
    if (pathname !== "/training") {
      router.push("/training");
    }
  }, [closeSecurityDisclaimer, recordDisclaimerConsent, router, pathname]);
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
