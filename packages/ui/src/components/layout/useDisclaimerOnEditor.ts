"use client";

import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * エディタを開いたとき、同意が必要なら免責モーダルを表示する
 *
 * @remarks
 * useEffect例外: 同意の記録は sessionStorage / localStorage にあり、URL の直接入力や
 * 戻る操作でもエディタに入れるため、イベントハンドラでは代替できない
 *
 * @param editorPath - エディタのパス（Web 版は "/training"、Desktop 版は "/"）
 */
export function useDisclaimerOnEditor(editorPath: string) {
  const pathname = usePathname();
  const { checkDisclaimerRequired, openSecurityDisclaimer } = useModalStore();

  useEffect(() => {
    if (pathname === editorPath && checkDisclaimerRequired()) {
      openSecurityDisclaimer();
    }
  }, [pathname, editorPath, checkDisclaimerRequired, openSecurityDisclaimer]);
}
