/**
 * エディタのグローバルなキー操作・貼り付けを受け付けてよい状況かの判定
 */

/**
 * ブラウザ標準のキー操作に任せる入力要素のセレクタ
 *
 * @remarks
 * 入力欄の中の Ctrl+Z はブラウザ標準の文字単位の取り消しにする。
 * ドロップダウンとカラーピッカーには標準の取り消しがないため、含めない
 * （右パネルのデザイン設定を変えた直後の Ctrl+Z で元に戻せるようにする）。
 */
const NATIVE_KEY_HANDLING_SELECTOR = [
  'input:not([type="color"])',
  "textarea",
  '[contenteditable]:not([contenteditable="false"])',
].join(",");

/**
 * 開いているダイアログを検出するセレクタ
 *
 * @remarks
 * ダイアログのオーバーレイをクリックした場合や、ダイアログ内のボタンが押下直後に
 * disabled になってフォーカスが document.body へ落ちた場合でも、背後のエディタが
 * 変わらないよう DOM 上の存在で判定する。
 */
const DIALOG_SELECTOR = '[role="dialog"], [role="alertdialog"]';

/**
 * キー操作や貼り付けをブラウザ標準の動きに任せる入力要素（またはその中の要素）か
 *
 * @remarks
 * 文字の入力欄のほか、チェックボックスなどの input も含む（カラーピッカーは除く）
 *
 * @param target - イベントの発生元
 * @returns 入力要素、またはその中の要素なら true
 */
export function isNativeInputTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest(NATIVE_KEY_HANDLING_SELECTOR) !== null
  );
}

/**
 * ダイアログ（モーダル・モバイルのサイドパネル等）が開いているか
 *
 * @returns 開いているダイアログが 1 つでもあれば true
 */
export function isDialogOpen(): boolean {
  return document.querySelector(DIALOG_SELECTOR) !== null;
}
