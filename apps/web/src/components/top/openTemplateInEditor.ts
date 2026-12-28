import type { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import type { RouterLike } from "@rehab-grid/core/types";

/**
 * エディタストアが、起動時の DB の読み込みを終えるまで待つ
 *
 * @remarks
 * ストアは読み込まれた時点で前回の指導箋を開きにいく。待たずにテンプレートを開くと、
 * 後から前回の指導箋で上書きされうる。読み込みに失敗しても isLoaded は true になる
 */
async function waitUntilLoaded(store: typeof useEditorStore): Promise<void> {
  if (store.getState().isLoaded) return;
  await new Promise<void>((resolve) => {
    const unsubscribe = store.subscribe(
      (state) => state.isLoaded,
      () => {
        unsubscribe();
        resolve();
      }
    );
  });
}

/**
 * 公式テンプレートを新しい指導箋として開き、編集画面へ移る
 *
 * @remarks
 * テンプレートの読み込みに失敗したときは applyTemplate がトーストで知らせる。
 * その場合も編集画面へは移り、前回の指導箋が開く
 *
 * @param templateId - テンプレートの ID
 * @param router - ルーターオブジェクト（Next.js の useRouter()）
 */
export async function openTemplateInEditor(
  templateId: string,
  router: RouterLike
): Promise<void> {
  // 編集画面のコードは重いため、トップページの表示時ではなく、押されたときに読み込む
  const [{ useEditorStore }, { applyTemplate }] = await Promise.all([
    import("@rehab-grid/core/lib/store/useEditorStore"),
    import("@rehab-grid/ui/components/editor/applyTemplate"),
  ]);
  await waitUntilLoaded(useEditorStore);
  await applyTemplate(templateId, "new", "official");
  router.push("/training");
}
