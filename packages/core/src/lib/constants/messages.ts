/**
 * メッセージ定数
 *
 * エラーメッセージ、通知メッセージなどを定義
 */

import { MAX_ITEM_COUNT } from "./editor";

/** 不明なエラー時のデフォルトメッセージ */
export const UNKNOWN_ERROR_MESSAGE = "不明なエラーが発生しました";

// 読み込み（インポート）関連メッセージ
/** 読み込み成功メッセージ */
export const IMPORT_SUCCESS_MESSAGE = "指導箋を読み込みました";

/** 対応していないファイル形式 */
export const IMPORT_ERROR_INVALID_FORMAT = "対応していないファイル形式です";

/** バリデーションエラー */
export const IMPORT_ERROR_VALIDATION = "ファイル形式が正しくありません";

/** 破損したZIPファイル */
export const IMPORT_ERROR_CORRUPTED_ZIP = "ZIPファイルが破損しています";

/** ZIPに指導箋またはバックアップのデータがない */
export const IMPORT_ERROR_NO_PROJECT =
  "ZIPファイルに指導箋またはバックアップのデータがありません";

/** 上書き確認ダイアログのタイトル */
export const IMPORT_CONFIRM_TITLE = "指導箋を開きますか？";

/** 上書き確認ダイアログの説明 */
export const IMPORT_CONFIRM_DESCRIPTION =
  "新しい指導箋として開くと、現在の指導箋はそのまま「マイ指導箋」に残ります。上書きすると現在の指導箋の内容は失われます。";

/** ファイルサイズ超過エラー */
export const IMPORT_ERROR_FILE_TOO_LARGE = "ファイルサイズが大きすぎます";

/** ZIPファイル内の画像数超過エラー */
export const IMPORT_ERROR_TOO_MANY_IMAGES = "ZIPファイル内の画像数が多すぎます";

/** ZIPファイル展開後サイズ超過エラー */
export const IMPORT_ERROR_EXTRACTED_TOO_LARGE =
  "ZIPファイルの展開後サイズが大きすぎます";

// カード削除関連メッセージ
/** カード削除成功メッセージ */
export const DELETE_SUCCESS_MESSAGE = "カードを削除しました";

/** カード削除確認ダイアログのタイトル */
export const DELETE_CONFIRM_TITLE = "カードを削除";

/** カード削除確認ダイアログの説明 */
export const DELETE_CONFIRM_DESCRIPTION =
  "このカードを削除してもよろしいですか？";

// 編集履歴（Undo / Redo）関連メッセージ
/** 元に戻すボタンのラベル */
export const UNDO_LABEL = "元に戻す";

/** やり直すボタンのラベル */
export const REDO_LABEL = "やり直す";

/** 元に戻すボタンのツールチップ */
export const UNDO_TOOLTIP = "元に戻す（Ctrl+Z）";

/** やり直すボタンのツールチップ */
export const REDO_TOOLTIP = "やり直す（Ctrl+Shift+Z）";

/** トーストの「元に戻す」を押したが、その後に別の操作が行われていた場合の案内 */
export const UNDO_STALE_MESSAGE =
  "他の操作が行われたため、ヘッダーの［元に戻す］を使ってください";

// カード複製・一括適用関連メッセージ
/** カード複製ボタンのラベル */
export const DUPLICATE_BUTTON_LABEL = "このカードを複製";

/** 複製ボタンに表示する短いラベル（ボタンの名前は DUPLICATE_BUTTON_LABEL） */
export const DUPLICATE_BUTTON_SHORT_LABEL = "複製";

/** プロパティパネルの削除ボタンの名前 */
export const DELETE_CARD_BUTTON_LABEL = "このカードを削除";

/** 削除ボタンに表示する短いラベル（ボタンの名前は DELETE_CARD_BUTTON_LABEL） */
export const DELETE_CARD_BUTTON_SHORT_LABEL = "削除";

/** カード上の複製ボタンのツールチップ */
export const DUPLICATE_TOOLTIP = "カードを複製";

/** 用量（回数・セット・頻度）の入力欄の見出し */
export const DOSAGE_SECTION_LABEL = "用量";

/** 説明の入力欄で、選択範囲を太字にするボタンの名前（支援技術向け） */
export const DESCRIPTION_SELECTION_BOLD_ARIA_LABEL =
  "説明の選択範囲を太字にする";

/**
 * 注意点の入力欄の名前（支援技術向け）を作る
 *
 * @param position - 何番目の注意点か（1 始まり）
 * @returns 入力欄の名前
 */
export function createPrecautionInputLabel(position: number): string {
  return `注意点${String(position)}`;
}

/** 注意点の入力欄で、選択範囲を太字にするボタンの名前（支援技術向け） */
export const PRECAUTION_SELECTION_BOLD_ARIA_LABEL =
  "注意点の選択範囲を太字にする";

/** 選択範囲を太字にするボタンのツールチップ */
export const SELECTION_BOLD_TOOLTIP =
  "選択範囲を太字にする（前後に ** を付けます。もう一度押すと外れます）";

/** 全カードに反映ボタンのラベル */
export const APPLY_TO_ALL_LABEL = "全カードに反映";

/**
 * 用量の全カード反映ボタンのツールチップ（兼 aria-label）を生成
 *
 * @param labels - 現在の用量ラベル（省略時はデフォルトの回数・セット・頻度）
 * @returns 表示用文言
 */
export function createApplyDosagesToAllTooltip(
  labels: { reps: string; sets: string; frequency: string } = {
    reps: "回数",
    sets: "セット",
    frequency: "頻度",
  }
): string {
  return `このカードの${labels.reps}・${labels.sets}・${labels.frequency}を全カードに反映`;
}

/** 用量の全カード反映ボタンのデフォルトツールチップ */
export const APPLY_DOSAGES_TO_ALL_TOOLTIP = createApplyDosagesToAllTooltip();

/** 注意点の全カード反映ボタンのツールチップ */
export const APPLY_PRECAUTIONS_TO_ALL_TOOLTIP =
  "このカードの注意点を全カードに追加";

/** 一括適用で値が変わるカードがなかった場合のメッセージ */
export const APPLY_TO_ALL_NO_TARGET_MESSAGE = "反映するカードがありません";

/** 注意点の一括適用で、他の全カードが上限に達しているため追加できなかった場合のメッセージ */
export const APPLY_PRECAUTIONS_ALL_AT_LIMIT_MESSAGE =
  "他のカードは注意点が上限に達しているため追加できませんでした";

/**
 * 一括適用が完了したときのメッセージを生成
 *
 * @param updatedCount - 値が変わったカードの枚数
 * @param skippedCount - 上限を超えたため追加しなかった注意点の件数
 * @returns 表示用メッセージ
 */
export function createApplyToAllSuccessMessage(
  updatedCount: number,
  skippedCount = 0
): string {
  const base = `${String(updatedCount)}枚のカードに反映しました`;
  return skippedCount > 0
    ? `${base}（上限を超える${String(skippedCount)}件は追加していません）`
    : base;
}

// 画像編集関連メッセージ
/** 画像編集ボタンのラベル（モーダルのタイトルも兼ねる） */
export const IMAGE_EDIT_LABEL = "画像を編集";

/** 画像編集モーダルの説明 */
export const IMAGE_EDIT_DESCRIPTION =
  "編集した画像は新しい画像として保存されます。元の画像はライブラリに残ります";

/** 画像編集モーダルの「向き」セクションの見出し */
export const IMAGE_EDIT_ORIENTATION_HEADING = "向き";

/** 全体を左右反転するボタンのラベル */
export const IMAGE_EDIT_FLIP_WHOLE_LABEL = "全体を左右反転";

/** 左半分と右半分をそれぞれ左右反転するボタンのラベル */
export const IMAGE_EDIT_FLIP_PANELS_LABEL = "2コマずつ左右反転";

/** 2コマずつ左右反転の説明 */
export const IMAGE_EDIT_FLIP_PANELS_HINT =
  "左右2コマの画像は、コマの順番を変えずに向きだけ反転します";

/** 90°回転ボタンのラベル */
export const IMAGE_EDIT_ROTATE_LABEL = "右に90°回転";

/** 画像編集モーダルの「トリミング」セクションの見出し */
export const IMAGE_EDIT_CROP_HEADING = "トリミング（横5:縦3）";

/** トリミングの有無を切り替えるチェックボックスのラベル */
export const IMAGE_EDIT_CROP_TOGGLE_LABEL = "トリミングする";

/** トリミングの拡大率スライダーのラベル */
export const IMAGE_EDIT_ZOOM_LABEL = "拡大";

/** トリミング位置の調整方法の案内 */
export const IMAGE_EDIT_CROP_HINT =
  "注釈ツールを選んでいないときは、画像をドラッグして位置を調整できます";

/** 画像編集モーダルの「注釈」セクションの見出し */
export const IMAGE_EDIT_ANNOTATION_HEADING = "注釈";

/** 注釈の描き方の案内 */
export const IMAGE_EDIT_ANNOTATION_HINT =
  "ツールを選んで画像上をドラッグすると描けます";

/** 注釈ツール（矢印）のラベル */
export const ANNOTATION_TOOL_ARROW_LABEL = "矢印";

/** 注釈ツール（直線）のラベル */
export const ANNOTATION_TOOL_LINE_LABEL = "直線";

/** 注釈ツール（丸）のラベル */
export const ANNOTATION_TOOL_CIRCLE_LABEL = "丸";

/** 注釈ツール（四角）のラベル */
export const ANNOTATION_TOOL_RECT_LABEL = "四角";

/** 注釈の色の選択欄のラベル */
export const ANNOTATION_COLOR_LABEL = "色";

/** 注釈の線の太さの選択欄のラベル */
export const ANNOTATION_STROKE_LABEL = "太さ";

/** 注釈を 1 つ取り消すボタンのラベル */
export const ANNOTATION_UNDO_LABEL = "1つ戻す";

/** 注釈をすべて消すボタンのラベル */
export const ANNOTATION_CLEAR_LABEL = "全消去";

/** 画像編集の保存ボタンのラベル */
export const IMAGE_EDIT_SAVE_LABEL = "保存してカードに反映";

/** 画像編集の保存中ラベル */
export const IMAGE_EDIT_SAVING_LABEL = "保存中...";

/** 画像の読み込みに失敗したときのメッセージ */
export const IMAGE_EDIT_LOAD_FAILED_MESSAGE = "画像を読み込めませんでした";

/** 画像の編集・保存に失敗したときのメッセージ */
export const IMAGE_EDIT_FAILED_MESSAGE = "画像の編集に失敗しました";

/** 処理中にカードの画像が差し替えられたため、編集結果を反映しなかったときのメッセージ */
export const IMAGE_EDIT_STALE_MESSAGE =
  "処理中にカードの画像が変更されたため、編集結果は反映していません（編集した画像はライブラリに保存されています）";

// 2分割で並べる関連メッセージ
/** 2分割ボタンのラベル（モーダルのタイトルも兼ねる） */
export const TWO_PANEL_LABEL = "2分割で並べる";

/** 2分割ボタンのツールチップ */
export const TWO_PANEL_TOOLTIP =
  "取り込み画像2枚を左右に並べて、1枚のカード画像にまとめます";

/** 2分割モーダルの説明 */
export const TWO_PANEL_DESCRIPTION =
  "作った画像は新しい画像として保存されます。矢印などの注釈は、保存後に「画像を編集」で描けます";

/** 左コマのラベル */
export const TWO_PANEL_LEFT_LABEL = "左";

/** 右コマのラベル */
export const TWO_PANEL_RIGHT_LABEL = "右";

/** 未選択コマで画像を選ぶボタンのラベル */
export const TWO_PANEL_SELECT_IMAGE_LABEL = "画像を選ぶ";

/** 選択済みコマで画像を変更するボタンのラベル */
export const TWO_PANEL_CHANGE_IMAGE_LABEL = "画像を変更";

/** 左右のコマを入れ替えるボタンのラベル */
export const TWO_PANEL_SWAP_LABEL = "左 ⇄ 右 入替";

/** 空コマのプレビュー内に表示する案内文 */
export const TWO_PANEL_EMPTY_SLOT_HINT = "クリックして画像を選択";

/** コマ内の位置調整方法の案内 */
export const TWO_PANEL_DRAG_HINT =
  "画像をドラッグすると、コマの中で位置を動かせます";

/** 左右のどちらかが未選択で保存できないときの案内 */
export const TWO_PANEL_SAVE_REQUIRED_HINT =
  "左右両方の画像を選ぶと保存できます";

/** 左コマの画像ピッカーの見出し */
export const TWO_PANEL_PICKER_TITLE_LEFT = "左の画像を選択";

/** 右コマの画像ピッカーの見出し */
export const TWO_PANEL_PICKER_TITLE_RIGHT = "右の画像を選択";

/** 画像ピッカーから編集画面へ戻るボタンのラベル */
export const TWO_PANEL_PICKER_BACK_LABEL = "戻る";

/** 画像ピッカーに表示できる取り込み画像がないときのメッセージ */
export const TWO_PANEL_PICKER_EMPTY_MESSAGE =
  "取り込み画像がありません。先に画像ライブラリへ写真を取り込んでください";

// プロジェクト削除関連メッセージ
/** プロジェクト削除ボタンのツールチップ */
export const PROJECT_DELETE_TOOLTIP = "現在の指導箋を削除";

/** プロジェクト削除確認ダイアログのタイトル */
export const PROJECT_DELETE_CONFIRM_TITLE = "指導箋を削除";

/** プロジェクト削除確認ダイアログの説明 */
export const PROJECT_DELETE_CONFIRM_DESCRIPTION =
  "現在表示されている指導箋を削除します。この操作は元に戻せません。保存する場合は事前に「書き出し」から保存してください。";

/** プロジェクト削除成功メッセージ */
export const PROJECT_DELETE_SUCCESS_MESSAGE = "指導箋を削除しました";

/**
 * 指導箋一覧で削除するときの確認ダイアログの説明を生成
 *
 * @param title - 削除する指導箋のタイトル
 * @returns ダイアログ説明文
 */
export function createProjectDeleteConfirmDescription(title: string): string {
  return `「${title}」を削除します。この操作は元に戻せません。保存する場合は事前に開いて「書き出し」から保存してください。`;
}

// 指導箋一覧（複数プロジェクト保存）関連メッセージ
/** 指導箋一覧を開くボタンのラベル・一覧のタイトル */
export const PROJECT_LIST_LABEL = "マイ指導箋";

/** 指導箋一覧を開くボタンのツールチップ */
export const PROJECT_LIST_TOOLTIP = "保存した指導箋の一覧（切り替え・新規作成・複製・削除）";

/** 指導箋一覧の説明 */
export const PROJECT_LIST_DESCRIPTION =
  "この端末に保存した指導箋を切り替え・複製・削除できます。";

/** 指導箋一覧の検索欄のラベル */
export const PROJECT_LIST_SEARCH_LABEL = "タイトルで検索";

/** 指導箋一覧の検索欄のプレースホルダー */
export const PROJECT_LIST_SEARCH_PLACEHOLDER = "タイトルで検索（例: 腰痛）";

/** 新しい指導箋を作るボタンのラベル */
export const PROJECT_LIST_NEW_LABEL = "新しい指導箋";

/** 検索に一致する指導箋がないときのメッセージ */
export const PROJECT_LIST_NO_MATCHES = "該当する指導箋がありません";

/** 編集中の指導箋に付けるバッジ */
export const PROJECT_LIST_CURRENT_BADGE = "編集中";

/** 指導箋一覧の複製ボタンのラベル */
export const PROJECT_LIST_DUPLICATE_LABEL = "複製";

/** 指導箋一覧の削除ボタンのラベル */
export const PROJECT_LIST_DELETE_LABEL = "削除";

/** 指導箋一覧に置くバックアップの案内 */
export const PROJECT_LIST_BACKUP_NOTICE =
  "指導箋はこのブラウザの中にだけ保存されます。ブラウザのデータ削除などで消えることがあるため、大切なデータは「書き出し」の「まとめてバックアップ（ZIP）」で保存してください（「読み込み」から復元できます）。";

/** 新しい指導箋を作ったときのメッセージ */
export const PROJECT_CREATE_SUCCESS_MESSAGE = "新しい指導箋を作成しました";

/** 指導箋を複製したときのメッセージ */
export const PROJECT_DUPLICATE_SUCCESS_MESSAGE = "指導箋を複製しました";

/** 指導箋を切り替えられなかったときのメッセージ */
export const PROJECT_SWITCH_FAILED_MESSAGE = "指導箋を開けませんでした";

/** ほかの処理の実行中で、操作を受け付けなかったときのメッセージ */
export const PROJECT_TRANSITION_BUSY_MESSAGE =
  "ほかの処理を実行中です。終わってから、もう一度お試しください";

/** 複製した指導箋のタイトルに付ける文字列 */
export const PROJECT_COPY_SUFFIX = "のコピー";

/** 新しい指導箋として開くボタンのラベル（インポート・テンプレート適用） */
export const OPEN_AS_NEW_PROJECT_LABEL = "新しい指導箋で開く";

/** 現在の指導箋に上書きするボタンのラベル（インポート・テンプレート適用） */
export const OVERWRITE_CURRENT_PROJECT_LABEL = "現在の指導箋に上書き";

// 複数タブの同時編集の防止関連メッセージ
/** 同じ指導箋を別のタブが編集中のときの見出し */
export const EDIT_LOCK_HELD_ELSEWHERE_TITLE = "この指導箋は別のタブで編集中です";

/** 同じ指導箋を別のタブが編集中のときの説明 */
export const EDIT_LOCK_HELD_ELSEWHERE_DESCRIPTION =
  "上書きを防ぐため、このタブでは編集できません。もう一方のタブを閉じるか別の指導箋に移ってから「再確認」を押してください。";

/** 編集できるかを確かめ直すボタンのラベル */
export const EDIT_LOCK_RETRY_LABEL = "再確認";

/** 別の指導箋を開く（一覧を開く）ボタンのラベル */
export const EDIT_LOCK_OPEN_OTHER_LABEL = "別の指導箋を開く";

/** 再確認しても、まだ別のタブが編集中だったときのメッセージ */
export const EDIT_LOCK_STILL_HELD_MESSAGE = "まだ別のタブで編集中です";

/** 別のタブが編集中の指導箋を削除しようとしたときのメッセージ */
export const PROJECT_DELETE_LOCKED_MESSAGE =
  "この指導箋は別のタブで編集中のため削除できません。もう一方のタブを閉じるか別の指導箋に移ってから、もう一度お試しください";

/** 別のタブが編集中の指導箋に上書きしようとしたときのメッセージ */
export const PROJECT_OVERWRITE_LOCKED_MESSAGE =
  "この指導箋は別のタブで編集中のため上書きできません";

/** 別のタブが指導箋を編集中に、全置換の復元をしようとしたときのメッセージ */
export const BACKUP_REPLACE_LOCKED_MESSAGE =
  "別のタブで指導箋を編集中のため、すべて置き換えることはできません。ほかのタブを閉じてから、もう一度お試しください";

// 保存・読み込みの失敗の通知関連メッセージ
/** 自動保存に失敗しているときの案内 */
export const SAVE_FAILED_NOTICE =
  "変更を自動保存できていません。このまま閉じると、変更が失われます。もう一度保存しても直らないときは、「書き出し」メニューからファイルに保存してください";

/** 自動保存をやり直すボタンのラベル */
export const SAVE_FAILED_RETRY_LABEL = "もう一度保存";

/** 保存のやり直しにも失敗したときのメッセージ */
export const SAVE_RETRY_FAILED_MESSAGE =
  "保存できませんでした。端末の空き容量を確認してください";

/** 起動時に保存済みの指導箋を読み込めなかったときの案内 */
export const LOAD_FAILED_NOTICE =
  "保存済みの指導箋を読み込めませんでした。ページを再読み込みしてください";

/** 再読み込みボタンのラベル */
export const LOAD_FAILED_RELOAD_LABEL = "再読み込み";

// 画面を表示できなかったときの案内画面関連メッセージ
/** 案内画面の見出し */
export const APP_ERROR_TITLE = "画面を表示できませんでした";

/** 案内画面の説明（原因を問わず出るため、データの読み込みの失敗は「起こりうる原因」として書く） */
export const APP_ERROR_DESCRIPTION =
  "保存済みのデータを読み込めないときなどに起こります。再読み込みしても直らないときは、この画面を閉じてから開き直してください。";

/** 案内画面で、保存データを消さないよう促す注意 */
export const APP_ERROR_DATA_WARNING =
  "ブラウザやアプリのデータを削除すると、保存済みの指導箋も消えます。直そうとして削除しないでください。";

// PDF出力関連メッセージ
/** 出力対象のカードがない場合のエラーメッセージ（PDF・PowerPoint 共通） */
export const PDF_NO_CARDS_ERROR = "出力するカードがありません";

/** PDF生成中のメッセージ */
export const PDF_GENERATING_MESSAGE = "PDF を生成しています...";

/** PDFダウンロード成功メッセージ */
export const PDF_DOWNLOAD_SUCCESS = "PDF をダウンロードしました";

/** PDF生成失敗メッセージ */
export const PDF_GENERATE_FAILED = "PDF 生成に失敗しました";

// PowerPoint出力関連メッセージ
/** PowerPoint生成中のメッセージ */
export const PPTX_GENERATING_MESSAGE = "PowerPoint を生成しています...";

/** PowerPointダウンロード成功メッセージ */
export const PPTX_DOWNLOAD_SUCCESS = "PowerPoint をダウンロードしました";

/** PowerPoint生成失敗メッセージ */
export const PPTX_GENERATE_FAILED = "PowerPoint 生成に失敗しました";

/**
 * 画像が欠けたまま出力したときの警告を生成（PDF・PowerPoint 共通）
 *
 * @param count - 画像が欠けているカードの枚数
 * @returns 表示用メッセージ
 */
export function createMissingImagesWarning(count: number): string {
  return `${String(count)}枚のカードの画像を読み込めず、画像なしで出力しました。印刷する前に内容を確認してください`;
}

/** 印刷できない文字の警告に並べる文字数の上限（超えた分は文字数だけを出す） */
const UNPRINTABLE_CHARS_DISPLAY_LIMIT = 10;

/**
 * PDF に印刷できない文字があったときの警告を生成
 *
 * @param chars - 印刷できない文字（重複なし）
 * @returns 表示用メッセージ
 */
export function createUnprintableCharsWarning(chars: string[]): string {
  const shown = chars
    .slice(0, UNPRINTABLE_CHARS_DISPLAY_LIMIT)
    .map((char) => `「${char}」`)
    .join("");
  const restCount = chars.length - UNPRINTABLE_CHARS_DISPLAY_LIMIT;
  const rest = restCount > 0 ? `ほか${String(restCount)}文字` : "";
  return `${shown}${rest}は PDF に正しく印刷できません。別の文字に置き換えて、もう一度出力してください`;
}

/** Workerエラー時のデフォルトメッセージ */
export const WORKER_ERROR_MESSAGE = "Worker でエラーが発生しました";

/** ファイル読み込み失敗メッセージ */
export const IMPORT_FAILED_MESSAGE = "ファイルの読み込みに失敗しました";

// PDFプレビューモーダルのラベル
/** PDFダウンロードのラベル（プレビューモーダル内のボタン） */
export const PDF_DOWNLOAD_LABEL = "ダウンロード";

/** PDFプレビューモーダルのタイトル */
export const PDF_PREVIEW_TITLE = "PDFプレビュー";

/** PDFプレビューフルスクリーンボタンのツールチップ */
export const PDF_PREVIEW_FULLSCREEN_TOOLTIP = "フルスクリーン";

/** PDFプレビュー生成中メッセージ */
export const PDF_PREVIEW_GENERATING = "プレビューを生成中...";

// ヘッダー右上の出力メニュー（PDF・PowerPoint）のラベル
/** 出力メニューボタンのラベル */
export const OUTPUT_MENU_LABEL = "ダウンロード";

/** 出力メニューボタンのツールチップ・アクセシブルネーム（表示中のラベルを先頭に含める：WCAG 2.5.3） */
export const OUTPUT_MENU_TOOLTIP = "ダウンロード（PDF・PowerPoint）";

/** 出力メニューの PDF プレビュー項目のラベル */
export const OUTPUT_PDF_PREVIEW_LABEL = "PDFプレビュー";

/** 出力メニューの PDF ダウンロード項目のラベル */
export const OUTPUT_PDF_DOWNLOAD_LABEL = "PDFダウンロード";

/** 出力メニューの PowerPoint ダウンロード項目のラベル */
export const OUTPUT_PPTX_DOWNLOAD_LABEL = "PowerPointダウンロード";

/** 出力メニューの PowerPoint ダウンロード項目に添える補足テキスト */
export const OUTPUT_PPTX_DOWNLOAD_DESCRIPTION = "編集できるスライド形式（.pptx）";

// 共通ボタンラベル
/** キャンセルボタンのラベル */
export const BUTTON_CANCEL = "キャンセル";

// 書き出しメニューのラベル
/** 軽量JSON書き出しのラベル */
export const EXPORT_JSON_LABEL = "テキストのみ（JSON）";

/** 画像付きZIP書き出しのラベル */
export const EXPORT_ZIP_LABEL = "画像付き（ZIP）";

// 読み込みボタンのラベル
/** ファイル読み込み中のラベル */
export const IMPORT_LOADING_LABEL = "読み込み中...";

/** 読み込みボタンのラベル（指導箋ファイル・一括バックアップ ZIP を中身で自動判別する） */
export const IMPORT_OPEN_LABEL = "読み込み";

/** モバイルメニューの読み込み項目に添える補足テキスト */
export const IMPORT_OPEN_DESCRIPTION = "指導箋・バックアップ（ZIP）";

/** 読み込みボタンのツールチップ（復元もここから行えることを示す） */
export const IMPORT_OPEN_TOOLTIP =
  "指導箋ファイル・バックアップ（ZIP）を読み込み";

// EditorHeader関連ラベル
/** プロジェクトタイトルラベル */
export const LABEL_PROJECT_TITLE = "タイトル：";

/** 書き出しメニューボタンのラベル */
export const EXPORT_MENU_LABEL = "書き出し";

/** 書き出しメニューボタンのツールチップ（一括バックアップもここから行えることを示す） */
export const EXPORT_MENU_TOOLTIP = "指導箋の書き出し・まとめてバックアップ";

/** 単一指導箋の書き出し失敗メッセージ */
export const EXPORT_FAILED_MESSAGE = "書き出しに失敗しました";

/** PDF・PowerPoint 生成中の短いラベル（出力メニューボタン） */
export const PDF_GENERATING_SHORT = "生成中...";

/** ホームリンクのツールチップ */
export const HOME_LINK_TOOLTIP = "トップページへ戻る";

// Canvas関連ラベル
/** カードへの画像ドロップ時のプレースホルダー */
export const CANVAS_DROP_HERE = "ここにドロップ";

/** キャンバスへ写真のファイルをドラッグしているときの案内 */
export const CANVAS_DROP_FILES_TO_ADD_CARDS = "ドロップしてカードを追加";

/** カードが上限に達しているときにキャンバスへ写真のファイルをドラッグしているときの案内 */
export const CANVAS_DROP_FILES_TO_LIBRARY =
  "ドロップして画像ライブラリに追加（カード上限）";

/** 並べ替えハンドル（モバイル）のスクリーンリーダー向けの操作説明 */
export const DRAG_HANDLE_KEYBOARD_INSTRUCTIONS =
  "Spaceでつかみ、矢印キーで動かします。もう一度Spaceを押すと置き、Escで取り消します。";

/** カード（デスクトップ）のスクリーンリーダー向けの操作説明 */
export const CARD_KEYBOARD_INSTRUCTIONS = `Enterで選択、Escで選択を解除します。${DRAG_HANDLE_KEYBOARD_INSTRUCTIONS}`;

/** カード追加ボタンのラベル */
export const BUTTON_ADD_CARD = "カードを追加";

/** モバイル用: タップで画像選択のラベル */
export const MOBILE_TAP_TO_SELECT_IMAGE = "タップで画像選択";

/** 削除ボタンのラベル */
export const BUTTON_DELETE = "削除";

/**
 * カードの最大数に達したときのメッセージを生成
 *
 * @param maxCount - カードの最大数
 * @returns 表示用メッセージ
 */
export function createMaxItemCountReachedMessage(maxCount: number): string {
  return `カードは最大${String(maxCount)}枚までです`;
}

// 空のキャンバス（最初の 1 枚までの入口）
/** 空のキャンバス - 見出し */
export const EMPTY_STATE_TITLE = "自主トレ指導箋をつくりましょう";

/** 空のキャンバス - 見出しの下の説明 */
export const EMPTY_STATE_DESCRIPTION =
  "お手持ちの写真か、テンプレートから始められます";

/** 空のキャンバス - 「写真から始める」の見出し */
export const EMPTY_STATE_PHOTO_HEADING = "写真から始める";

/** 空のキャンバス - 写真のドロップの案内（デスクトップ） */
export const EMPTY_STATE_PHOTO_DROP_HINT =
  "写真をここにドロップ（まとめて入れてもOK）";

/** 空のキャンバス - 写真を選ぶボタン */
export const EMPTY_STATE_PHOTO_SELECT_LABEL = "写真を選ぶ";

/** 空のキャンバス - カメラで撮影するボタン（モバイル） */
export const EMPTY_STATE_PHOTO_CAMERA_LABEL = "カメラで撮影";

/** 空のキャンバス - 写真からカードを作る仕組みの説明 */
export const EMPTY_STATE_PHOTO_DESCRIPTION = `1枚の写真から1枚のカードを作ります（最大${String(MAX_ITEM_COUNT)}枚）`;

/** 空のキャンバス - 貼り付けの案内（デスクトップ） */
export const EMPTY_STATE_PASTE_HINT =
  "Ctrl+V（Mac は ⌘+V）で貼り付けることもできます";

/** 空のキャンバス - 「テンプレートから始める」の見出し */
export const EMPTY_STATE_TEMPLATE_HEADING = "テンプレートから始める";

/**
 * 空のキャンバス - テンプレートをすべて見るボタンのラベルを生成
 *
 * @param count - 公式テンプレートの件数
 * @returns 表示用ラベル
 */
export function createEmptyStateShowAllTemplatesLabel(count: number): string {
  return `すべて見る（${String(count)}）`;
}

/** 空のキャンバス - 白紙から始める案内 */
export const EMPTY_STATE_BLANK_LABEL = "白紙から始める";

/** 空のキャンバス - 「写真から始める」と「テンプレートから始める」の区切り */
export const EMPTY_STATE_OR_LABEL = "または";

// 写真からカードを作る（ドロップ・ファイル選択・カメラ）
/**
 * 写真からカードを作ったときのメッセージを生成
 *
 * @param addedCount - 作ったカードの枚数
 * @param skippedCount - 上限のため画像ライブラリにだけ追加した枚数
 * @returns 表示用メッセージ
 */
export function createCardsFromImagesMessage(
  addedCount: number,
  skippedCount = 0
): string {
  const base = `写真から${String(addedCount)}枚のカードを作りました`;
  return skippedCount > 0
    ? `${base}（上限${String(MAX_ITEM_COUNT)}枚のため、${String(skippedCount)}枚は画像ライブラリにだけ追加しました）`
    : base;
}

/**
 * カードが上限に達していて、写真を画像ライブラリにだけ追加したときのメッセージを生成
 *
 * @param skippedCount - 画像ライブラリにだけ追加した枚数
 * @returns 表示用メッセージ
 */
export function createCardsSkippedAtLimitMessage(skippedCount: number): string {
  return `カードは上限（${String(MAX_ITEM_COUNT)}枚）のため、${String(skippedCount)}枚は画像ライブラリにだけ追加しました`;
}

/** 写真の取り込み中に別の指導箋へ切り替わったときのメッセージ */
export const CREATE_CARDS_STALE_MESSAGE =
  "処理中に別の指導箋へ切り替わったため、写真は画像ライブラリにだけ追加しました";

/**
 * 取り込めなかった画像があったときのメッセージを生成
 *
 * @param failedCount - 取り込めなかった画像の枚数
 * @returns 表示用メッセージ
 */
export function createImagesFailedMessage(failedCount: number): string {
  return `${String(failedCount)}枚の画像を取り込めませんでした`;
}

/**
 * 画像ではないファイルを無視したときのメッセージを生成
 *
 * @param ignoredCount - 無視したファイルの件数
 * @returns 表示用メッセージ
 */
export function createNonImageFilesIgnoredMessage(
  ignoredCount: number
): string {
  return `画像ではない${String(ignoredCount)}件のファイルは取り込みませんでした`;
}

// 画像ライブラリパネル関連
/** カテゴリ選択のラベル（aria-label） */
export const IMAGE_LIBRARY_CATEGORY_LABEL = "画像のカテゴリ";

/** カテゴリ選択のプレースホルダー */
export const IMAGE_LIBRARY_CATEGORY_PLACEHOLDER = "カテゴリを選択";

/** アップロード中メッセージ */
export const IMAGE_LIBRARY_UPLOADING = "アップロード中...";

/** ドラッグ＆ドロップ案内 */
export const IMAGE_LIBRARY_DROP_INSTRUCTION = "ドラッグ＆ドロップ";

/** クリック選択案内 */
export const IMAGE_LIBRARY_CLICK_INSTRUCTION = "または クリックして選択";

/** フィルター結果なしメッセージ */
export const IMAGE_LIBRARY_NO_MATCHES = "該当する画像がありません";

/** まとめて削除ボタンのラベル */
export const IMAGE_LIBRARY_BULK_DELETE = "まとめて削除";

/** まとめて削除終了ボタンのラベル */
export const IMAGE_LIBRARY_BULK_DELETE_END = "まとめて削除を終わる";

/** モバイル用 ギャラリーボタンの短縮ラベル */
export const IMAGE_LIBRARY_GALLERY_SHORT = "画像";

/** モバイル用 貼り付けボタンの短縮ラベル */
export const IMAGE_LIBRARY_PASTE_SHORT = "貼付";

/** モバイル用 カメラボタンの短縮ラベル */
export const IMAGE_LIBRARY_CAMERA_SHORT = "撮影";

/** 貼り付け成功メッセージ */
export const IMAGE_LIBRARY_PASTE_SUCCESS = "画像を貼り付けました";

/** クリップボードに画像がないメッセージ */
export const IMAGE_LIBRARY_NO_IMAGE_IN_CLIPBOARD =
  "クリップボードに画像がありません";

/** クリップボード貼り付け失敗メッセージ（権限拒否やAPI未対応など） */
export const IMAGE_LIBRARY_PASTE_FAILED =
  "クリップボードからの画像の読み取りに失敗しました";

/** クリップボードアクセス権限エラーメッセージ */
export const IMAGE_LIBRARY_CLIPBOARD_NOT_ALLOWED =
  "クリップボードへのアクセスが許可されていません";

/** カメラ撮影成功メッセージ */
export const IMAGE_LIBRARY_CAMERA_SUCCESS = "写真を保存しました";

/** 動画ファイル非対応メッセージ */
export const IMAGE_LIBRARY_VIDEO_NOT_SUPPORTED = "動画ファイルは保存できません";

/** 選択した画像を削除ボタンのラベル */
export const IMAGE_LIBRARY_DELETE_SELECTED = "選択した画像を削除";

/** 画像検索欄のラベル（aria-label） */
export const IMAGE_LIBRARY_SEARCH_LABEL = "画像を検索";

/** 画像検索欄のプレースホルダー */
export const IMAGE_LIBRARY_SEARCH_PLACEHOLDER = "運動名で検索";

/** 画像検索のクリアボタンのラベル */
export const IMAGE_LIBRARY_SEARCH_CLEAR = "検索をクリア";

/** 画像ライブラリの表示切り替え（グループ）のラベル */
export const IMAGE_LIBRARY_VIEW_MODE_LABEL = "画像ライブラリの表示方法";

/** 画像ライブラリをサムネイルで表示するボタンのラベル */
export const IMAGE_LIBRARY_VIEW_GRID = "サムネイルで表示";

/** 画像ライブラリを運動名の一覧で表示するボタンのラベル */
export const IMAGE_LIBRARY_VIEW_LIST = "運動名の一覧で表示";

/** 画像ライブラリで取り込み画像に付けるラベル */
export const IMAGE_LIBRARY_IMPORTED_LABEL = "取込";

// 画像削除ダイアログ関連
/** 単一画像削除ダイアログのタイトル */
export const IMAGE_DELETE_TITLE = "画像を削除";

/** 単一画像削除ダイアログの説明 */
export const IMAGE_DELETE_DESCRIPTION =
  "この画像をライブラリから削除しますか？この操作は取り消せません。";

/** 選択画像削除ダイアログのタイトル */
export const IMAGE_DELETE_SELECTED_TITLE = "選択した画像を削除";

/** 表示中画像削除ダイアログのタイトル */
const IMAGE_DELETE_DISPLAYED_TITLE = "表示中の画像を削除";

/** 全画像削除ダイアログのタイトル */
const IMAGE_DELETE_ALL_TITLE = "全ての画像を削除";

// 動的メッセージ生成関数

/**
 * 画像削除成功メッセージを生成
 *
 * @param count - 削除した画像数
 * @returns トースト用メッセージ
 */
export function createImageDeleteSuccessMessage(count: number): string {
  return `${String(count)}件の画像を削除しました`;
}

/**
 * 表示中画像削除成功メッセージを生成
 *
 * @param count - 削除した画像数
 * @param isFiltered - フィルター適用中かどうか
 * @returns トースト用メッセージ
 */
export function createDisplayedImagesDeleteMessage(
  count: number,
  isFiltered: boolean
): string {
  return isFiltered
    ? `表示中の画像（${String(count)}件）を削除しました`
    : `全ての画像（${String(count)}件）を削除しました`;
}

/**
 * 削除ボタンのラベルを生成
 *
 * @param count - 画像数
 * @param isFiltered - フィルター適用中かどうか
 * @returns ボタンラベル
 */
export function createDeleteAllLabel(
  count: number,
  isFiltered: boolean
): string {
  return isFiltered
    ? `表示中の画像を削除（${String(count)}件）`
    : `全ての画像を削除（${String(count)}件）`;
}

/**
 * 削除ダイアログのタイトルを生成
 *
 * @param isFiltered - フィルター適用中かどうか
 * @returns ダイアログタイトル
 */
export function createDeleteAllDialogTitle(isFiltered: boolean): string {
  return isFiltered ? IMAGE_DELETE_DISPLAYED_TITLE : IMAGE_DELETE_ALL_TITLE;
}

/**
 * 削除ダイアログの説明を生成
 *
 * @param count - 画像数
 * @param isFiltered - フィルター適用中かどうか
 * @returns ダイアログ説明文
 */
export function createDeleteAllDialogDescription(
  count: number,
  isFiltered: boolean
): string {
  return isFiltered
    ? `フィルター中の${String(count)}件の画像を削除しますか？この操作は取り消せません。`
    : `ライブラリ内の全ての画像（${String(count)}件）を削除しますか？この操作は取り消せません。`;
}

/**
 * 選択画像削除ダイアログの説明を生成
 *
 * @param count - 選択画像数
 * @returns ダイアログ説明文
 */
export function createSelectedImagesDeleteDescription(count: number): string {
  return `選択した${String(count)}件の画像をライブラリから削除しますか？この操作は取り消せません。`;
}

/** 他の指導箋でも使われている画像を削除するときの警告 */
export const IMAGE_USED_IN_OTHER_PROJECTS_WARNING =
  "この画像は他の指導箋（またはマイテンプレート・マイ運動）でも使われています。削除すると、それらのカードは画像なしになります。";

/**
 * 他の指導箋でも使われている画像をまとめて削除するときの警告を生成
 *
 * @param count - 他の指導箋でも使われている画像の数
 * @returns 警告文
 */
export function createImagesUsedInOtherProjectsWarning(count: number): string {
  return `うち${String(count)}件の画像は他の指導箋（またはマイテンプレート・マイ運動）でも使われています。削除すると、それらのカードは画像なしになります。`;
}

/**
 * 選択画像削除ボタンのラベルを生成
 *
 * @param count - 選択画像数
 * @returns ボタンラベル（件数付き）
 */
export function createSelectedImagesDeleteLabel(count: number): string {
  return count > 0
    ? `${IMAGE_LIBRARY_DELETE_SELECTED}（${String(count)}件）`
    : IMAGE_LIBRARY_DELETE_SELECTED;
}

// セキュリティ免責モーダル関連
/** モーダルタイトル */
export const SECURITY_DISCLAIMER_TITLE = "ご利用前の確認事項";

/** セキュリティについての見出し */
export const SECURITY_DISCLAIMER_SECURITY_TITLE = "セキュリティについて";

/** セキュリティについての説明 */
export const SECURITY_DISCLAIMER_SECURITY_DESCRIPTION =
  "本アプリは外部サーバーへのデータ送信を行わず、データは全てお使いの端末内にのみ保存されます。しかし、予期せぬ状況において完全な情報保護を保証するものではありません。";

/** 端末・ブラウザの安全性の見出し */
export const SECURITY_DISCLAIMER_DEVICE_TITLE = "端末・ブラウザの安全性";

/** 端末・ブラウザの安全性の説明 */
export const SECURITY_DISCLAIMER_DEVICE_DESCRIPTION =
  "お使いの端末やブラウザがマルウェア等に侵害されている場合、入力された情報を保護できません。";

/** 要配慮個人情報の入力禁止の見出し */
export const SECURITY_DISCLAIMER_PRIVACY_TITLE = "要配慮個人情報の入力禁止";

/** 要配慮個人情報の入力禁止の説明 */
export const SECURITY_DISCLAIMER_PRIVACY_DESCRIPTION =
  "患者様の顔写真、氏名、病歴等の要配慮個人情報の入力は禁止されています。禁止事項に違反した場合の責任は利用者に帰属します。";

/** データの保存とバックアップの見出し */
export const SECURITY_DISCLAIMER_BACKUP_TITLE = "データの保存とバックアップ";

/** データの保存とバックアップの説明（Web 版） */
export const SECURITY_DISCLAIMER_BACKUP_DESCRIPTION =
  "作成した指導箋やマイ運動は、このブラウザに保存されます。閲覧データを削除すると消えるため、大切なデータはZIPで書き出してください。共有PCにデータを残したくない場合は、ゲストモードやシークレットモードも使えます（閉じるとデータは消えます）。";

/** データの保存とバックアップの説明（Desktop 版） */
export const SECURITY_DISCLAIMER_BACKUP_DESCRIPTION_DESKTOP =
  "作成した指導箋やマイ運動は、このPCのアプリ内に保存されます。PCの故障や初期化で消えることがあるため、大切なデータはZIPで書き出してください。";

/** 利用規約リンクテキスト */
export const SECURITY_DISCLAIMER_TERMS_LINK =
  "詳しくは利用規約をご確認ください";

/** 同意ボタンのラベル */
export const SECURITY_DISCLAIMER_AGREE_BUTTON = "同意して進む";

/** 確認チェックボックスのラベル */
export const SECURITY_DISCLAIMER_CHECKBOX_LABEL = "上記の内容を確認しました";

/** スクロール案内テキスト */
export const SECURITY_DISCLAIMER_SCROLL_HINT =
  "▼ 全て表示されない場合は下にスクロールしてください";

// デザイン設定関連
/** デザイン設定のラベル（右パネルのタブ・モバイルのメニュー・ダイアログのタイトル） */
export const DESIGN_SETTINGS_LABEL = "デザイン設定";

/** デザイン設定ダイアログの説明 */
export const DESIGN_SETTINGS_DESCRIPTION =
  "変更は指導箋全体にすぐ反映されます";

/** デザイン設定のレイアウトセクションの見出し */
export const DESIGN_SETTINGS_LAYOUT_HEADING = "レイアウト";

/** デザイン設定の用紙の向きセクションの見出し */
export const DESIGN_SETTINGS_ORIENTATION_HEADING = "用紙の向き（PDF）";

/** 用紙の向き「自動」の説明 */
export const PAGE_ORIENTATION_AUTO_HINT = "自動：1〜2列は縦、3〜4列は横";

/** 1列のときに横向きを選べない理由 */
export const PAGE_ORIENTATION_SINGLE_COLUMN_NOTE =
  "1列は縦向き固定です（横向きでは1枚のカードがページに収まりません）";

/** スライドのときに向きを選べない理由 */
export const PAGE_ORIENTATION_SLIDE_NOTE =
  "スライドは常にA4横です（1ページに運動を1つずつ配置します）";

/** 4列を縦向きにしたときの注意 */
export const PAGE_ORIENTATION_NARROW_NOTE =
  "4列を縦向きにするとカードが細くなり、回数などの数値が窮屈になります";

/** デザイン設定の文字の大きさセクションの見出し */
export const DESIGN_SETTINGS_TEXT_SCALE_HEADING = "文字の大きさ";

/** 文字の大きさの選び方の目安（「小」のときに表示） */
export const TEXT_SCALE_HINT = "高齢の方には「中」以上がおすすめです";

/** 小さい文字が向く場面の案内（「中」「大」のときに表示） */
export const TEXT_SCALE_SMALL_HINT =
  "4列のときや文章が長いときは「小」が向いています";

/** PowerPoint では縮むことがある旨の案内（「中」「大」のときに表示） */
export const TEXT_SCALE_PPTX_NOTE =
  "PowerPoint では、文章が長いと枠に収まるよう自動で小さくなります";

/** デザイン設定の印刷・出力セクションの見出し */
export const DESIGN_SETTINGS_OUTPUT_HEADING = "印刷・出力";

/** 氏名欄・日付・チェック表がキャンバスに出ないことの案内 */
export const DESIGN_SETTINGS_OUTPUT_DESCRIPTION =
  "氏名欄・日付・チェック表は、PDF・PowerPoint だけに表示されます";

/** 白黒・インク節約モードの切り替えのラベル */
export const MONOCHROME_TOGGLE_LABEL = "白黒印刷用にする";

/** 白黒・インク節約モードの説明 */
export const MONOCHROME_TOGGLE_DESCRIPTION =
  "注意点の塗りつぶしをなくします（画像はカラーのまま）";

/** デザイン設定の、折りたたんだ設定の見出し */
export const DESIGN_SETTINGS_ADVANCED_LABEL = "詳細設定";

/** 折りたたんだ設定に何があるかの案内 */
export const DESIGN_SETTINGS_ADVANCED_SUMMARY =
  "用紙の向き・用量のラベル・カラーコード";

/** スライドのときのヘッダーの扱い */
export const SHEET_HEADER_SLIDE_NOTE =
  "スライドではヘッダーが全ページに表示されます";

/** カード番号の表示切り替えのラベル */
export const CARD_NUMBER_TOGGLE_LABEL = "カードに番号を付ける";

/** デザイン設定の用量ラベルセクションの見出し */
export const DESIGN_SETTINGS_DOSAGE_LABEL_HEADING = "用量のラベル";

/** 用量ラベルの説明 */
export const DOSAGE_LABEL_DESCRIPTION =
  "「回数」「セット」「頻度」の欄の名前を変えられます（6文字まで。空欄にすると元に戻ります）";

/**
 * 用量ラベルの入力欄のラベルを作る
 *
 * @param defaultLabel - その欄のデフォルトのラベル（例: 「回数」）
 * @returns 入力欄のラベル（例: 「回数」の欄）
 */
export const createDosageLabelInputLabel = (defaultLabel: string): string =>
  `「${defaultLabel}」の欄`;

/** 氏名欄の表示切り替えのラベル */
export const PATIENT_NAME_BOX_TOGGLE_LABEL = "氏名の記入欄（手書き用）";

/** ヘッダーの日付欄の見出し */
export const SHEET_DATE_MODE_LABEL = "日付";

/** 実施チェック表の見出し */
export const CHECK_TABLE_LABEL = "実施チェック表";

/** 実施チェック表の出力先の説明（選んだ種類の分だけ表示する） */
export const CHECK_TABLE_NOTES = {
  weekly: "カードの後ろに追加します",
  monthly: "A4横の別ページに追加します（月と日付は手書き）",
} as const;

/** キャンバス上部のヘッダー・チェック表の要約の見出し */
export const SHEET_SUMMARY_LABEL = "出力時のみ";

/** 要約：ヘッダー */
export const SHEET_SUMMARY_HEADER_LABEL = "ヘッダー";

/** 要約：チェック表 */
export const SHEET_SUMMARY_CHECK_TABLE_LABEL = "チェック表";

/** 要約：ヘッダーにタイトルしか出さないとき */
export const SHEET_SUMMARY_TITLE_ONLY = "タイトルのみ";

/** 要約：氏名欄 */
export const SHEET_SUMMARY_PATIENT_NAME_BOX = "氏名欄";

/** 要約：日付の記入欄 */
export const SHEET_SUMMARY_DATE_BLANK = "日付欄";

/** 要約：出力日の印字 */
export const SHEET_SUMMARY_DATE_PRINTED = "出力日";

/** 要約ボタンの説明（クリックで設定を開く） */
export const SHEET_SUMMARY_BUTTON_LABEL = "ヘッダー・チェック表の設定を開く";

/**
 * キャンバス上部の A4 ページ数の目安
 *
 * @param pageCount - 見積もったページ数
 * @returns 「目安: A4 2ページ」形式の文言
 */
export function createPageEstimateLabel(pageCount: number): string {
  return `目安: A4 ${String(pageCount)}ページ`;
}

/**
 * 2 ページ目に送られるカードの案内
 *
 * @param cardNumber - 2 ページ目の先頭になるカードの番号（1 始まり）
 * @returns 「7枚目から2ページ目」形式の文言
 */
export function createPageEstimateCardDetail(cardNumber: number): string {
  return `${String(cardNumber)}枚目から2ページ目`;
}

/**
 * カードは 1 ページに収まり、実施チェック表だけが次のページになるときの案内
 *
 * @param page - チェック表のページ（1 始まり）
 * @returns 「チェック表は2ページ目」形式の文言
 */
export function createPageEstimateCheckTableDetail(page: number): string {
  return `チェック表は${String(page)}ページ目`;
}

/** ページ数の目安の説明（見積もりであること） */
export const PAGE_ESTIMATE_DESCRIPTION =
  "文字数と設定から見積もった目安です。仕上がりはPDFプレビューで確認してください";

/**
 * キャンバスのカードの間に出す改ページの目安の文言
 *
 * @param page - ここから始まるページ（1 始まり）
 * @returns 「ここから2ページ目（目安）」形式の文言
 */
export function createPageBreakLabel(page: number): string {
  return `ここから${String(page)}ページ目（目安）`;
}

/** 選択中のカードのタイトル・用量に出すインライン編集の案内 */
export const INLINE_EDIT_HINT = "ダブルクリックで編集";

/** インライン編集の入力欄の説明（Enter で確定、Esc で取り消し） */
export const INLINE_EDIT_INPUT_HINT = "Enterで確定、Escで取り消し";

/** カード上で運動名を編集する入力欄のラベル（プロパティパネルの「運動名」と区別する） */
export const INLINE_EDIT_TITLE_LABEL = "運動名（カード上で編集）";

/**
 * カード上で用量を編集する入力欄のラベル
 *
 * @param dosageLabel - 用量のラベル（「回数」など）
 * @returns 「回数（カード上で編集）」形式の文言
 */
export function createInlineDosageInputLabel(dosageLabel: string): string {
  return `${dosageLabel}（カード上で編集）`;
}

/** デザイン設定のテーマカラーセクションの見出し */
export const DESIGN_SETTINGS_THEME_COLOR_HEADING = "テーマカラー";

/** 白黒モード選択中にテーマカラーが反映されないことの案内 */
export const THEME_COLOR_MONOCHROME_NOTE =
  "白黒印刷用のあいだは使われません";

/** テーマカラーのカラーピッカーのラベル */
export const THEME_COLOR_PICKER_LABEL = "ほかの色を選ぶ";

/** テーマカラーのカラーコード入力欄のラベル */
export const THEME_COLOR_HEX_LABEL = "カラーコード";

/** テーマカラーのカラーコードが不正なときの案内 */
export const THEME_COLOR_HEX_INVALID_MESSAGE =
  "#RRGGBB の形式（例: #3b82f6）で入力してください";

/** ダイアログの「閉じる」ボタンのラベル */
export const BUTTON_CLOSE = "閉じる";

// 画像アップロード関連
/** 画像アップロード時の警告メッセージ */
export const IMAGE_UPLOAD_WARNING = "患者様の画像は使用禁止";

// 右パネル関連
/** 右パネルのタブ全体の名前（支援技術向け） */
export const RIGHT_PANEL_LABEL = "編集パネル";

/** 右パネルの、選択中のカードを編集するタブのラベル */
export const RIGHT_PANEL_CARD_TAB_LABEL = "カードの編集";

// プロパティパネル関連
/** プロパティパネルの個人情報入力禁止警告メッセージ */
export const PROPERTY_PANEL_WARNING = "氏名・個人情報の入力は禁止";

// CTAボタンラベル関連
/** 指導箋作成ボタンのラベル（初回ユーザー向け） */
export const CTA_BUTTON_LABEL_CREATE = "指導箋を作成";

/** 続きから再開ボタンのラベル（リピーター向け） */
export const CTA_BUTTON_LABEL_RESUME = "続きから再開";

// 一括バックアップ・復元関連メッセージ
/** 書き出しメニューの見出し（現在の指導箋） */
export const BACKUP_MENU_CURRENT_SECTION = "この指導箋";

/** 書き出しメニューの見出し（端末の全データ・マイライブラリ） */
export const BACKUP_MENU_ALL_SECTION = "全データ・マイライブラリ";

/** まとめてバックアップメニュー項目のラベル */
export const BACKUP_EXPORT_ALL_LABEL = "まとめてバックアップ（ZIP）";

/** まとめてバックアップダイアログのタイトル */
export const BACKUP_EXPORT_DIALOG_TITLE = "まとめてバックアップ";

/** まとめてバックアップダイアログの説明 */
export const BACKUP_EXPORT_DIALOG_DESCRIPTION =
  "この端末に保存されているデータを1つのZIPファイルにまとめます。別のPCへの移行や、同僚へのマイ運動・テンプレート配布にも使えます。";

/** バックアップに含める画像の補足案内 */
export const BACKUP_INCLUDED_IMAGES_NOTE =
  "選択した指導箋・マイテンプレート・マイ運動で使われている取り込み画像は自動で含まれます。";

/** バックアップ時の個人情報に関する注意書き */
export const BACKUP_EXPORT_PRIVACY_NOTE =
  "バックアップファイルには登録済みの画像やテキストが含まれます。個人情報が含まれていないか確認のうえ、取り扱いにご注意ください。";

/** バックアップ実行ボタンのラベル */
export const BACKUP_EXPORT_BUTTON_LABEL = "バックアップを作成";

/** バックアップ作成中のラベル */
export const BACKUP_EXPORT_LOADING_LABEL = "作成中...";

/** バックアップできるデータが0件のときの案内 */
export const BACKUP_EXPORT_EMPTY_MESSAGE =
  "バックアップできるデータがありません";

/** バックアップ対象が1つも選ばれていないときの案内 */
export const BACKUP_EXPORT_SELECT_REQUIRED =
  "バックアップする項目を1つ以上選んでください";

/** まとめてバックアップ成功メッセージ */
export const BACKUP_EXPORT_SUCCESS_MESSAGE =
  "まとめてバックアップをダウンロードしました";

/** まとめてバックアップ失敗メッセージ */
export const BACKUP_EXPORT_FAILED_MESSAGE =
  "バックアップの作成に失敗しました";

/** バックアップカテゴリ名：マイ指導箋 */
export const BACKUP_CATEGORY_PROJECTS_LABEL = "マイ指導箋";

/** バックアップカテゴリ名：マイテンプレート */
export const BACKUP_CATEGORY_TEMPLATES_LABEL = "マイテンプレート";

/** バックアップカテゴリ名：マイ運動 */
export const BACKUP_CATEGORY_EXERCISE_CARDS_LABEL = "マイ運動";

/** バックアップカテゴリ名：マイ定型文 */
export const BACKUP_CATEGORY_CUSTOM_SNIPPETS_LABEL = "マイ定型文";

/** バックアップカテゴリ名：未使用の取り込み画像 */
export const BACKUP_CATEGORY_UNUSED_IMAGES_LABEL = "未使用の取り込み画像";

/** バックアップ復元ダイアログのタイトル */
export const BACKUP_RESTORE_DIALOG_TITLE = "バックアップから復元";

/** バックアップ復元ダイアログの説明 */
export const BACKUP_RESTORE_DIALOG_DESCRIPTION =
  "復元するデータと復元方法を選んでください。";

/** 復元対象カテゴリの見出し */
export const BACKUP_RESTORE_CATEGORIES_HEADING = "復元するデータ";

/** 復元方法の見出し */
export const BACKUP_RESTORE_MODE_HEADING = "復元方法";

/** 復元方法：追加（マージ）のラベル */
export const BACKUP_RESTORE_MODE_MERGE_LABEL = "現在のデータに追加する（推奨）";

/** 復元方法：追加（マージ）の説明 */
export const BACKUP_RESTORE_MODE_MERGE_DESCRIPTION =
  "この端末のデータは残したまま、選択した項目を追加します。同じバックアップを複数回復元すると、マイ定型文以外は重複して追加されます（同じ文言のマイ定型文はスキップされます）。";

/** 復元方法：すべて置き換えのラベル */
export const BACKUP_RESTORE_MODE_REPLACE_LABEL =
  "端末のデータをすべて置き換える";

/** 復元方法：すべて置き換えの説明 */
export const BACKUP_RESTORE_MODE_REPLACE_DESCRIPTION =
  "この端末のすべてのデータを削除し、バックアップの内容に入れ替えます。PC移行や完全復元に使います。";

/** 復元実行ボタンのラベル（追加） */
export const BACKUP_RESTORE_BUTTON_LABEL = "復元する";

/** 復元実行ボタンのラベル（置き換え） */
export const BACKUP_RESTORE_REPLACE_BUTTON_LABEL = "すべて置き換えて復元";

/** 復元中のラベル */
export const BACKUP_RESTORE_LOADING_LABEL = "復元中...";

/** 復元対象が1つも選ばれていないときの案内 */
export const BACKUP_RESTORE_SELECT_REQUIRED =
  "復元する項目を1つ以上選んでください";

/** バックアップ内に復元できるデータが0件のときの案内 */
export const BACKUP_RESTORE_EMPTY_BACKUP_MESSAGE =
  "このバックアップには復元できるデータが含まれていません";

/** 復元失敗メッセージ */
export const BACKUP_RESTORE_FAILED_MESSAGE =
  "バックアップの復元に失敗しました";

/** ZIP に backup.json が含まれないエラー */
export const BACKUP_ERROR_NO_BACKUP =
  "ZIPファイルにバックアップデータがありません";

/** サポート対象外のバックアップバージョンエラー */
export const BACKUP_ERROR_UNSUPPORTED_VERSION =
  "このバージョンでは読み込めないバックアップ形式です";

/** バックアップのファイルサイズまたは展開後サイズが上限を超えたエラー */
export const BACKUP_EXPORT_ERROR_TOO_LARGE = `バックアップのサイズが上限を超えているため作成できません。対象を絞るか、指導箋を1件ずつ開いて「${EXPORT_ZIP_LABEL}」で書き出してください`;

/**
 * バックアップのカテゴリ件数が上限を超えたエラーメッセージを生成
 *
 * @param categoryLabel - カテゴリ名（例: 「マイ指導箋」）
 * @param count - 現在の件数
 * @param max - 上限件数
 * @returns エラーメッセージ
 */
export function createBackupRecordLimitExceededMessage(
  categoryLabel: string,
  count: number,
  max: number
): string {
  return `${categoryLabel}が上限（${String(max)}件）を超えています（現在${String(count)}件）。不要なデータを整理するか、対象を絞ってください`;
}

/**
 * バックアップの取り込み画像枚数が上限を超えたエラーメッセージを生成
 *
 * @param count - 対象の画像枚数
 * @param max - 上限枚数
 * @returns エラーメッセージ
 */
export function createBackupImageLimitExceededMessage(
  count: number,
  max: number
): string {
  return `対象の取り込み画像が上限（${String(max)}枚）を超えています（現在${String(count)}枚）。対象を絞るか不要な画像を整理してください`;
}

/**
 * 「すべて置き換える」選択時の警告メッセージを生成
 *
 * @param currentCounts - 現在の端末に保存されている件数サマリー
 * @returns 警告メッセージ
 */
export function createBackupReplaceWarning(currentCounts: {
  projects: number;
  userTemplates: number;
  exerciseCards: number;
  customSnippets: number;
  totalImages: number;
}): string {
  const parts: string[] = [];
  if (currentCounts.projects > 0) {
    parts.push(`${BACKUP_CATEGORY_PROJECTS_LABEL} ${String(currentCounts.projects)}件`);
  }
  if (currentCounts.userTemplates > 0) {
    parts.push(
      `${BACKUP_CATEGORY_TEMPLATES_LABEL} ${String(currentCounts.userTemplates)}件`
    );
  }
  if (currentCounts.exerciseCards > 0) {
    parts.push(
      `${BACKUP_CATEGORY_EXERCISE_CARDS_LABEL} ${String(currentCounts.exerciseCards)}件`
    );
  }
  if (currentCounts.customSnippets > 0) {
    parts.push(
      `${BACKUP_CATEGORY_CUSTOM_SNIPPETS_LABEL} ${String(currentCounts.customSnippets)}件`
    );
  }
  if (currentCounts.totalImages > 0) {
    parts.push(`取り込み画像 ${String(currentCounts.totalImages)}枚`);
  }

  if (parts.length === 0) {
    return "端末のデータをバックアップの内容に入れ替えます。この操作は元に戻せません。";
  }

  return `現在の端末にあるデータ（${parts.join("・")}）はすべて削除されます。この操作は元に戻せません。`;
}

/**
 * 復元完了トーストのメッセージを生成
 *
 * @param summary - 復元された各カテゴリの件数
 * @param mode - 復元方法
 * @returns 完了メッセージ
 */
export function createBackupRestoreSuccessMessage(
  summary: {
    projects: number;
    userTemplates: number;
    exerciseCards: number;
    customSnippets: number;
    skippedSnippets: number;
    images: number;
  },
  mode: "merge" | "replace"
): string {
  const parts: string[] = [];
  if (summary.projects > 0) {
    parts.push(`${BACKUP_CATEGORY_PROJECTS_LABEL}${String(summary.projects)}件`);
  }
  if (summary.userTemplates > 0) {
    parts.push(
      `${BACKUP_CATEGORY_TEMPLATES_LABEL}${String(summary.userTemplates)}件`
    );
  }
  if (summary.exerciseCards > 0) {
    parts.push(
      `${BACKUP_CATEGORY_EXERCISE_CARDS_LABEL}${String(summary.exerciseCards)}件`
    );
  }
  if (summary.customSnippets > 0) {
    parts.push(
      `${BACKUP_CATEGORY_CUSTOM_SNIPPETS_LABEL}${String(summary.customSnippets)}件`
    );
  }
  if (summary.images > 0) {
    parts.push(`画像${String(summary.images)}枚`);
  }

  const actionLabel =
    mode === "replace" ? "データを置き換えて復元しました" : "データを復元しました";
  const detail = parts.length > 0 ? `（${parts.join("・")}）` : "";
  const skippedNote =
    summary.skippedSnippets > 0
      ? ` ※重複する定型文${String(summary.skippedSnippets)}件はスキップ`
      : "";

  return `${actionLabel}${detail}${skippedNote}`;
}

// サンプル運動プリセット関連メッセージ
/** プロパティパネルの標準テキスト読み込みボタンのラベル */
export const SAMPLE_PRESET_APPLY_BUTTON_LABEL = "標準の運動名・説明を読み込む";

/** プロパティパネルの標準テキスト読み込みボタンのツールチップ */
export const SAMPLE_PRESET_APPLY_TOOLTIP =
  "このサンプル画像の標準的な運動名・説明・回数・注意点をカードに反映します";

/** 編集済みカードの画像をサンプルに差し替えたときのトーストメッセージ */
export const SAMPLE_PRESET_IMAGE_REPLACED_MESSAGE = "画像を差し替えました";

/** 編集済みカード差し替えトースト内のアクションボタンラベル */
export const SAMPLE_PRESET_APPLY_ACTION_LABEL = "標準テキストを適用";

/** 標準テキストをカードに反映したときの完了メッセージ */
export const SAMPLE_PRESET_APPLIED_MESSAGE =
  "標準の運動名・説明を読み込みました";

/** カードの内容がすでに標準テキストと同じときの案内メッセージ */
export const SAMPLE_PRESET_ALREADY_APPLIED_MESSAGE =
  "すでに標準の運動名・説明と同じ内容です";

/** トーストの「標準テキストを適用」を押したが、カードが削除・画像変更されていたときの案内 */
export const SAMPLE_PRESET_APPLY_STALE_MESSAGE =
  "カードの状態が変わったため適用できませんでした";
