"use client";

import { AppErrorScreen } from "@rehab-grid/ui/components/layout/AppErrorScreen";

/**
 * 描画中の例外を受け止めるエラーページ
 *
 * @remarks
 * エディタのヘッダーは `(editor)/layout.tsx` にあり、同じ階層の error.tsx では受け止められないため、ここに置く
 */
export default function ErrorPage() {
  return (
    <div className="h-screen">
      <AppErrorScreen />
    </div>
  );
}
