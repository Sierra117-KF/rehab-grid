/**
 * 画像関連の定数
 *
 * 画像アップロード時のバリデーション設定
 */

/** アップロード可能な最大ファイルサイズ（20MB） */
export const MAX_FILE_SIZE = 20 * 1024 * 1024;

/** インポート可能なJSONファイルの最大サイズ（10MB） */
export const MAX_IMPORT_JSON_SIZE = 10 * 1024 * 1024;

/** インポート可能なZIPファイルの最大サイズ（50MB） */
export const MAX_IMPORT_ZIP_SIZE = 50 * 1024 * 1024;

/** ZIPファイル内の画像の最大数（ZIP爆弾対策） */
export const MAX_ZIP_IMAGE_COUNT = 15;

/** ZIPファイル展開後の合計最大サイズ（100MB、ZIP爆弾対策） */
export const MAX_ZIP_EXTRACTED_SIZE = 100 * 1024 * 1024;

/** 一括バックアップZIPファイルの最大サイズ（200MB） */
export const MAX_BACKUP_ZIP_SIZE = 200 * 1024 * 1024;

/** 一括バックアップZIPファイル展開後の合計最大サイズ（250MB、ZIP爆弾対策） */
export const MAX_BACKUP_EXTRACTED_SIZE = 250 * 1024 * 1024;

/** 一括バックアップ内 backup.json の最大サイズ（20MB） */
export const MAX_BACKUP_JSON_SIZE = 20 * 1024 * 1024;

/**
 * 一括バックアップZIPファイル内の画像の最大数
 *
 * @remarks
 * 容量の歯止めはサイズの上限が担う（書き出しは `MAX_BACKUP_ZIP_SIZE`、
 * 復元時の ZIP 爆弾対策は `MAX_BACKUP_EXTRACTED_SIZE`）
 */
export const MAX_BACKUP_IMAGE_COUNT = 1000;

/** 一括バックアップ内の各カテゴリの最大レコード数（DoS対策） */
export const MAX_BACKUP_RECORD_COUNT = 500;

/** 許可される画像形式 */
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] as const;

/** 許可される画像形式の型 */
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

/** input[type=file] の accept 属性用文字列 */
export const IMAGE_ACCEPT_TYPES = ALLOWED_IMAGE_TYPES.join(",");

/**
 * 画像フィルターカテゴリの型
 *
 * ファイル名の接頭語に基づいて画像をフィルタリングするためのカテゴリ定義
 */
export type ImageFilterCategory = {
  /** Selectコンポーネントの値（"all" = すべて） */
  value: string;
  /** ファイル名検索用の接頭語（空文字 = フィルタなし） */
  prefix: string;
  /** 表示ラベル */
  label: string;
  /** ユーザー取り込み画像のみ表示するフラグ */
  isUserImported?: boolean;
};

/** 「取り込み画像」フィルターの値 */
export const IMPORTED_IMAGE_FILTER = "imported";

/** 画像ライブラリの表示方法（grid / list）を保持する localStorage のキー */
export const IMAGE_LIBRARY_VIEW_MODE_STORAGE_KEY =
  "rehab-grid-image-library-view-mode";

/**
 * 姿勢カテゴリの定義
 *
 * @remarks
 * フィルター選択肢・表示名の接頭辞除去・一覧表示の姿勢ラベルで共有する（単一の信頼源）
 */
export const IMAGE_POSTURE_CATEGORIES = [
  { value: "standing", prefix: "standing_", label: "立位" },
  { value: "sitting", prefix: "sitting_", label: "座位" },
  { value: "lying", prefix: "lying_", label: "臥位" },
] as const;

/** 姿勢カテゴリの要素型 */
export type ImagePostureCategory = (typeof IMAGE_POSTURE_CATEGORIES)[number];

/** 姿勢カテゴリの値（"standing" | "sitting" | "lying"） */
export type ImagePostureCategoryValue = ImagePostureCategory["value"];

/**
 * 画像フィルターカテゴリ一覧
 *
 * @remarks
 * - "all": 全画像を表示
 * - "imported": 取り込み画像
 * - "standing": 立位の運動画像（standing_*.jpg）
 * - "sitting": 座位の運動画像（sitting_*.jpg）
 * - "lying": 臥位の運動画像（lying_*.jpg）
 */
export const IMAGE_FILTER_CATEGORIES: readonly ImageFilterCategory[] = [
  { value: "all", prefix: "", label: "すべて" },
  {
    value: IMPORTED_IMAGE_FILTER,
    prefix: "",
    label: "取り込み画像",
    isUserImported: true,
  },
  ...IMAGE_POSTURE_CATEGORIES,
];

/** デフォルトのフィルター値 */
export const DEFAULT_IMAGE_FILTER = "all";

/**
 * 画像表示名から除去する接頭辞一覧
 *
 * @remarks
 * ホバープレビューやその他のUI表示時に、
 * ファイル名からこれらの接頭辞を除去して読みやすくする
 */
export const IMAGE_DISPLAY_NAME_PREFIXES: readonly string[] =
  IMAGE_POSTURE_CATEGORIES.map((category) => category.prefix);

/**
 * 画像表示名から除去する番号パターン
 *
 * @remarks
 * サンプル画像のファイル名形式 `{position}_{order:2桁}_{displayName}`
 * から番号部分（例: "01_"）を除去するための正規表現
 *
 * @example
 * "01_スクワット".replace(IMAGE_DISPLAY_NAME_NUMBER_PATTERN, "") // "スクワット"
 */
export const IMAGE_DISPLAY_NAME_NUMBER_PATTERN = /^\d+_/;

// ============================================================================
// 画像編集
// ============================================================================

/** 編集した画像の表示名に付ける接尾辞（ライブラリで元画像と区別する） */
export const EDITED_IMAGE_NAME_SUFFIX = "_編集";

/** 元画像のファイル名が空のときに使う表示名 */
export const EDITED_IMAGE_FALLBACK_NAME = "画像";

/** 2分割で合成した画像の表示名に付ける接尾辞（ライブラリで元画像と区別する） */
export const TWO_PANEL_IMAGE_NAME_SUFFIX = "_2分割";

/** 2分割で合成した画像の、元画像名が両方空のときに使う表示名 */
export const TWO_PANEL_IMAGE_FALLBACK_NAME = "2分割画像";

/** 画像編集のトリミングで拡大できる最大倍率 */
export const IMAGE_EDIT_MAX_ZOOM = 4;

/** 画像編集の拡大スライダーの刻み幅 */
export const IMAGE_EDIT_ZOOM_STEP = 0.05;

/** 画像編集のプレビューを描画するときの長辺の最大サイズ（px） */
export const IMAGE_EDIT_PREVIEW_MAX_SIZE = 800;

/**
 * 注釈の色の選択肢
 *
 * @remarks
 * 白黒印刷でも見分けやすいよう、明度の異なる色を選んでいる
 */
export const ANNOTATION_COLORS = [
  { value: "#dc2626", label: "赤" },
  { value: "#2563eb", label: "青" },
  { value: "#16a34a", label: "緑" },
  { value: "#111827", label: "黒" },
] as const;

/**
 * 注釈の線の太さの選択肢
 *
 * @remarks
 * `ratio` は出力画像の長辺に対する比率。解像度が違っても見た目の太さが変わらない
 */
export const ANNOTATION_STROKE_WIDTHS = [
  { ratio: 0.008, label: "細" },
  { ratio: 0.014, label: "中" },
  { ratio: 0.022, label: "太" },
] as const;
