"use client";

import {
  APP_ERROR_DATA_WARNING,
  APP_ERROR_DESCRIPTION,
  APP_ERROR_TITLE,
  LOAD_FAILED_RELOAD_LABEL,
} from "@rehab-grid/core/lib/constants";
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
import { AlertTriangle, RefreshCw } from "lucide-react";

/**
 * 描画中の例外で画面を表示できなかったときの案内（各アプリの `error.tsx` から使う）
 *
 * @remarks
 * IndexedDB を読めないと `useLiveQuery` が描画中に例外を投げるため、主にそのときに出る。
 * 起動時の読み込みはページの読み込みごとに 1 回だけなので、描き直しではなく再読み込みで直す。
 * 高さは親に合わせる（親が高さを持つ前提）。
 */
export function AppErrorScreen() {
  return (
    <main className="flex h-full overflow-auto bg-background px-6 py-12 text-foreground">
      <div
        role="alert"
        className="m-auto flex max-w-md flex-col items-center gap-4 text-center"
      >
        <AlertTriangle className="size-10 text-destructive" />
        <h1 className="text-2xl font-bold">{APP_ERROR_TITLE}</h1>
        <p className="text-muted-foreground">{APP_ERROR_DESCRIPTION}</p>
        <p className="text-sm font-bold">{APP_ERROR_DATA_WARNING}</p>
        <Button
          size="lg"
          onClick={() => {
            window.location.reload();
          }}
          className="mt-2 gap-2"
        >
          <RefreshCw className="size-4" />
          {LOAD_FAILED_RELOAD_LABEL}
        </Button>
      </div>
    </main>
  );
}
