/**
 * サンプル画像の定数とユーティリティ
 *
 * 開発者が用意したサンプル自主トレ画像のマニフェストを管理
 */

/**
 * サンプル画像の型定義
 */
export type SampleImage = {
  /** サンプル画像ID（sample_ プレフィックス） */
  id: string;
  /** ファイル名（拡張子なし） */
  fileName: string;
  /** 静的ファイルパス */
  path: string;
};

/** サンプル画像IDのプレフィックス */
export const SAMPLE_IMAGE_ID_PREFIX = "sample_";

/**
 * サンプル画像のマニフェスト
 *
 * @remarks
 * - 画像は `public/images/samples/` に配置
 * - ファイル名形式: `{position}_{order:2桁}_{displayName}.webp`
 * - 表示順序は配列の並び順で制御（姿勢ごとに下肢 → 体幹 → 上肢 → 首・肩 → 呼吸・口腔の順で整理）
 * - `id` は既存プロジェクト・テンプレートとの後方互換性のため変更しない
 */
export const SAMPLE_IMAGES: readonly SampleImage[] = [
  // ==========================================================================
  // 臥位（lying: 30 枚）
  // ==========================================================================

  // 臥位 - 下肢（股関節・殿部）
  {
    id: "sample_lying_01",
    fileName: "lying_01_ヒップアップ",
    path: "/images/samples/lying_01_hip-up.webp",
  },
  {
    id: "sample_lying_02",
    fileName: "lying_02_足上げ（SLR）",
    path: "/images/samples/lying_02_SLR.webp",
  },
  {
    id: "sample_lying_03",
    fileName: "lying_03_股関節回旋",
    path: "/images/samples/lying_03_hip-rotation.webp",
  },
  {
    id: "sample_lying_04",
    fileName: "lying_04_股関節外転",
    path: "/images/samples/lying_04_hip-abduction.webp",
  },
  {
    id: "sample_lying_05",
    fileName: "lying_05_股関節伸展",
    path: "/images/samples/lying_05_hip-extension.webp",
  },
  {
    id: "sample_lying_25",
    fileName: "lying_25_クラムシェル（貝開き運動）",
    path: "/images/samples/lying_25_clamshell.webp",
  },
  {
    id: "sample_lying_26",
    fileName: "lying_26_側臥位 股関節外転",
    path: "/images/samples/lying_26_side-lying-hip-abduction.webp",
  },
  {
    id: "sample_lying_30",
    fileName: "lying_30_膝挟み運動（内転筋）",
    path: "/images/samples/lying_30_hip-adduction-squeeze.webp",
  },
  {
    id: "sample_lying_27",
    fileName: "lying_27_お尻ストレッチ（4の字）",
    path: "/images/samples/lying_27_glute-stretch.webp",
  },

  // 臥位 - 下肢（膝関節）
  {
    id: "sample_lying_21",
    fileName: "lying_21_クアドセッティング",
    path: "/images/samples/lying_21_quad-setting.webp",
  },
  {
    id: "sample_lying_22",
    fileName: "lying_22_ヒールスライド（踵滑り）",
    path: "/images/samples/lying_22_heel-slide.webp",
  },
  {
    id: "sample_lying_06",
    fileName: "lying_06_膝関節屈伸",
    path: "/images/samples/lying_06_knee-extension.webp",
  },

  // 臥位 - 下肢（足関節・足指）
  {
    id: "sample_lying_13",
    fileName: "lying_13_足関節底背屈",
    path: "/images/samples/lying_13_ankle-exercise.webp",
  },
  {
    id: "sample_lying_14",
    fileName: "lying_14_足指じゃんけん",
    path: "/images/samples/lying_14_toe-rock-paper-scissors.webp",
  },

  // 臥位 - 体幹・基本動作（仰向け・側臥位）
  {
    id: "sample_lying_07",
    fileName: "lying_07_上体起こし",
    path: "/images/samples/lying_07_trunk-curl.webp",
  },
  {
    id: "sample_lying_08",
    fileName: "lying_08_腹部ブレーシング",
    path: "/images/samples/lying_08_abdominal-bracing.webp",
  },
  {
    id: "sample_lying_09",
    fileName: "lying_09_DNS 3 ヶ月肢位",
    path: "/images/samples/lying_09_3-month-exercise.webp",
  },
  {
    id: "sample_lying_10",
    fileName: "lying_10_体幹回旋",
    path: "/images/samples/lying_10_trunk-rotation.webp",
  },
  {
    id: "sample_lying_23",
    fileName: "lying_23_両膝抱えストレッチ",
    path: "/images/samples/lying_23_double-knee-to-chest.webp",
  },
  {
    id: "sample_lying_28",
    fileName: "lying_28_胸郭開き（オープンブック）",
    path: "/images/samples/lying_28_open-book.webp",
  },
  {
    id: "sample_lying_11",
    fileName: "lying_11_寝返り",
    path: "/images/samples/lying_11_roll-over.webp",
  },

  // 臥位 - 体幹・全身（四つ這い）
  {
    id: "sample_lying_15",
    fileName: "lying_15_キャットエクササイズ",
    path: "/images/samples/lying_15_cat-exercise.webp",
  },
  {
    id: "sample_lying_16",
    fileName: "lying_16_ライオンエクササイズ",
    path: "/images/samples/lying_16_lion-exercise.webp",
  },
  {
    id: "sample_lying_17",
    fileName: "lying_17_四つ這い肩関節屈曲",
    path: "/images/samples/lying_17_quadruped-shoulder-flexion.webp",
  },
  {
    id: "sample_lying_18",
    fileName: "lying_18_四つ這い股関節伸展1",
    path: "/images/samples/lying_18_quadruped-hip-extension1.webp",
  },
  {
    id: "sample_lying_19",
    fileName: "lying_19_四つ這い股関節伸展2",
    path: "/images/samples/lying_19_quadruped-hip-extension2.webp",
  },
  {
    id: "sample_lying_20",
    fileName: "lying_20_ハンドニー",
    path: "/images/samples/lying_20_hand-knee.webp",
  },

  // 臥位 - 上肢・肩
  {
    id: "sample_lying_12",
    fileName: "lying_12_麻痺側上肢リーチング",
    path: "/images/samples/lying_12_arm-extension.webp",
  },
  {
    id: "sample_lying_24",
    fileName: "lying_24_仰向けバンザイ（肩関節屈曲）",
    path: "/images/samples/lying_24_supine-shoulder-flexion.webp",
  },

  // 臥位 - 呼吸
  {
    id: "sample_lying_29",
    fileName: "lying_29_腹式呼吸（臥位）",
    path: "/images/samples/lying_29_diaphragmatic-breathing.webp",
  },

  // ==========================================================================
  // 座位（sitting: 28 枚）
  // ==========================================================================

  // 座位 - 下肢
  {
    id: "sample_sitting_01",
    fileName: "sitting_01_股関節屈曲",
    path: "/images/samples/sitting_01_hip-fexion.webp",
  },
  {
    id: "sample_sitting_13",
    fileName: "sitting_13_膝関節伸展",
    path: "/images/samples/sitting_13_knee-extension.webp",
  },
  {
    id: "sample_sitting_02",
    fileName: "sitting_02_ハムストレッチ",
    path: "/images/samples/sitting_02_ham-stretching.webp",
  },
  {
    id: "sample_sitting_25",
    fileName: "sitting_25_かかと上げ（座位）",
    path: "/images/samples/sitting_25_seated-calf-raise.webp",
  },
  {
    id: "sample_sitting_03",
    fileName: "sitting_03_足関節底背屈",
    path: "/images/samples/sitting_03_ankle-exercise.webp",
  },

  // 座位 - 体幹・姿勢
  {
    id: "sample_sitting_24",
    fileName: "sitting_24_骨盤の前後傾（椅子）",
    path: "/images/samples/sitting_24_seated-pelvic-tilt.webp",
  },
  {
    id: "sample_sitting_21",
    fileName: "sitting_21_体幹前傾（前方リーチ）",
    path: "/images/samples/sitting_21_seated-forward-reach.webp",
  },
  {
    id: "sample_sitting_22",
    fileName: "sitting_22_体幹側屈（体側伸ばし）",
    path: "/images/samples/sitting_22_seated-side-bend.webp",
  },
  {
    id: "sample_sitting_23",
    fileName: "sitting_23_体幹回旋（座位ひねり）",
    path: "/images/samples/sitting_23_seated-trunk-rotation.webp",
  },
  {
    id: "sample_sitting_28",
    fileName: "sitting_28_胸開きストレッチ（座位）",
    path: "/images/samples/sitting_28_chest-opening-stretch.webp",
  },
  {
    id: "sample_sitting_05",
    fileName: "sitting_05_ブリュガー体操",
    path: "/images/samples/sitting_05-brugger-exercise.webp",
  },

  // 座位 - 上肢（腕・手首・手指）
  {
    id: "sample_sitting_04",
    fileName: "sitting_04_麻痺側上肢挙上",
    path: "/images/samples/sitting_04_arm-raise.webp",
  },
  {
    id: "sample_sitting_08",
    fileName: "sitting_08_タオル拭き",
    path: "/images/samples/sitting_08_towel-wipes.webp",
  },
  {
    id: "sample_sitting_09",
    fileName: "sitting_09_棒体操",
    path: "/images/samples/sitting_09_bar-exercise.webp",
  },
  {
    id: "sample_sitting_27",
    fileName: "sitting_27_手首の運動（掌背屈）",
    path: "/images/samples/sitting_27_wrist-flexion-extension.webp",
  },
  {
    id: "sample_sitting_26",
    fileName: "sitting_26_手指のグーパー運動",
    path: "/images/samples/sitting_26_hand-open-close.webp",
  },

  // 座位 - 首・肩
  {
    id: "sample_sitting_14",
    fileName: "sitting_14_首の体操（前後屈）",
    path: "/images/samples/sitting_14_neck-flexion-extension.webp",
  },
  {
    id: "sample_sitting_15",
    fileName: "sitting_15_首の体操（側屈）",
    path: "/images/samples/sitting_15_neck-side-stretch.webp",
  },
  {
    id: "sample_sitting_16",
    fileName: "sitting_16_首の体操（回旋）",
    path: "/images/samples/sitting_16_neck-rotation.webp",
  },
  {
    id: "sample_sitting_17",
    fileName: "sitting_17_肩すくめ運動",
    path: "/images/samples/sitting_17_shoulder-shrug.webp",
  },
  {
    id: "sample_sitting_18",
    fileName: "sitting_18_肩回し体操",
    path: "/images/samples/sitting_18_shoulder-rolls.webp",
  },
  {
    id: "sample_sitting_06",
    fileName: "sitting_06_肩甲骨外旋 1",
    path: "/images/samples/sitting_06_scapular-external-rotation1.webp",
  },
  {
    id: "sample_sitting_07",
    fileName: "sitting_07_肩甲骨外旋 2",
    path: "/images/samples/sitting_07_scapular-external-rotation2.webp",
  },

  // 座位 - 呼吸・口腔
  {
    id: "sample_sitting_19",
    fileName: "sitting_19_深呼吸（バンザイ呼吸）",
    path: "/images/samples/sitting_19_deep-breathing-arms-up.webp",
  },
  {
    id: "sample_sitting_20",
    fileName: "sitting_20_口すぼめ呼吸",
    path: "/images/samples/sitting_20_pursed-lip-breathing.webp",
  },
  {
    id: "sample_sitting_10",
    fileName: "sitting_10_口唇体操",
    path: "/images/samples/sitting_10_lip-exercise.webp",
  },
  {
    id: "sample_sitting_11",
    fileName: "sitting_11_舌体操 1",
    path: "/images/samples/sitting_11_tongue-exercise1.webp",
  },
  {
    id: "sample_sitting_12",
    fileName: "sitting_12_舌体操 2",
    path: "/images/samples/sitting_12_tongue-exercise2.webp",
  },

  // ==========================================================================
  // 立位（standing: 24 枚）
  // ==========================================================================

  // 立位 - 起立訓練
  {
    id: "sample_standing_01",
    fileName: "standing_01_起立訓練（テーブル）",
    path: "/images/samples/standing_01_stand-up-table.webp",
  },
  {
    id: "sample_standing_02",
    fileName: "standing_02_起立訓練（右手すり）",
    path: "/images/samples/standing_02_stand-up-right-side-rail.webp",
  },
  {
    id: "sample_standing_03",
    fileName: "standing_03_起立訓練（左手すり）",
    path: "/images/samples/standing_03_stand-up-left-side-rail.webp",
  },
  {
    id: "sample_standing_04",
    fileName: "standing_04_起立訓練（椅子）",
    path: "/images/samples/standing_04_stand-up-chair.webp",
  },

  // 立位 - 下肢（総合筋力）
  {
    id: "sample_standing_05",
    fileName: "standing_05_スクワット",
    path: "/images/samples/standing_05_squat.webp",
  },
  {
    id: "sample_standing_24",
    fileName: "standing_24_壁もたれスクワット",
    path: "/images/samples/standing_24_wall-squat.webp",
  },
  {
    id: "sample_standing_21",
    fileName: "standing_21_フロントランジ（浅め・支持あり）",
    path: "/images/samples/standing_21_mini-lunge.webp",
  },
  {
    id: "sample_standing_08",
    fileName: "standing_08_テーブルデッドリフト",
    path: "/images/samples/standing_08_table-dead-lift.webp",
  },

  // 立位 - 下肢（股関節・膝・足関節）
  {
    id: "sample_standing_12",
    fileName: "standing_12_立位 もも上げ（支持あり）",
    path: "/images/samples/standing_12_standing-marching.webp",
  },
  {
    id: "sample_standing_13",
    fileName: "standing_13_立位 股関節外転（横足上げ）",
    path: "/images/samples/standing_13_standing-hip-abduction.webp",
  },
  {
    id: "sample_standing_14",
    fileName: "standing_14_立位 股関節伸展（後ろ足上げ）",
    path: "/images/samples/standing_14_standing-hip-extension.webp",
  },
  {
    id: "sample_standing_15",
    fileName: "standing_15_立位 膝曲げ（ハム強化）",
    path: "/images/samples/standing_15_standing-hamstring-curl.webp",
  },
  {
    id: "sample_standing_06",
    fileName: "standing_06_カーフレイズ",
    path: "/images/samples/standing_06_calf-raise.webp",
  },
  {
    id: "sample_standing_16",
    fileName: "standing_16_つま先上げ（立位）",
    path: "/images/samples/standing_16_standing-toe-raise.webp",
  },

  // 立位 - 下肢（ストレッチ）
  {
    id: "sample_standing_23",
    fileName: "standing_23_太もも前ストレッチ（立位）",
    path: "/images/samples/standing_23_standing-quad-stretch.webp",
  },
  {
    id: "sample_standing_07",
    fileName: "standing_07_カーフストレッチ",
    path: "/images/samples/standing_07_calf-stretching.webp",
  },

  // 立位 - バランス・ステップ
  {
    id: "sample_standing_11",
    fileName: "standing_11_片脚立位（支持あり）",
    path: "/images/samples/standing_11_single-leg-stance.webp",
  },
  {
    id: "sample_standing_17",
    fileName: "standing_17_つぎ足立ち（タンデム立位）",
    path: "/images/samples/standing_17_tandem-stance.webp",
  },
  {
    id: "sample_standing_18",
    fileName: "standing_18_左右の体重移動（支持あり）",
    path: "/images/samples/standing_18_weight-shift-lateral.webp",
  },
  {
    id: "sample_standing_19",
    fileName: "standing_19_前後ステップ（支持あり）",
    path: "/images/samples/standing_19_forward-step.webp",
  },
  {
    id: "sample_standing_20",
    fileName: "standing_20_サイドステップ（横歩き）",
    path: "/images/samples/standing_20_side-step.webp",
  },

  // 立位 - 上肢・肩
  {
    id: "sample_standing_09",
    fileName: "standing_09_腕立て伏せ（壁）",
    path: "/images/samples/standing_09_wall-push-up.webp",
  },
  {
    id: "sample_standing_10",
    fileName: "standing_10_壁スライド",
    path: "/images/samples/standing_10_wall-slide.webp",
  },
  {
    id: "sample_standing_22",
    fileName: "standing_22_振り子運動（コッドマン体操）",
    path: "/images/samples/standing_22_pendulum-exercise.webp",
  },
] as const;

/**
 * サンプル画像ID→メタデータのインデックス
 *
 * @remarks
 * `getSampleImagePath` 等の O(1) 参照に使用する
 */
const SAMPLE_IMAGE_BY_ID: ReadonlyMap<string, SampleImage> = new Map(
  SAMPLE_IMAGES.map((img) => [img.id, img])
);

/**
 * サンプル画像かどうかを判定
 *
 * @param imageId - 画像ID
 * @returns サンプル画像の場合は true
 *
 * @example
 * ```ts
 * isSampleImage("sample_standing_01") // true
 * isSampleImage("abc123")             // false
 * ```
 */
export function isSampleImage(imageId: string): boolean {
  return imageId.startsWith(SAMPLE_IMAGE_ID_PREFIX);
}

/**
 * サンプル画像IDから静的ファイルパスを取得
 *
 * @param imageId - サンプル画像ID
 * @returns 静的ファイルパス、見つからない場合は undefined
 *
 * @example
 * ```ts
 * getSampleImagePath("sample_standing_01")
 * // "/images/samples/standing_01_スクワット.webp"
 * ```
 */
export function getSampleImagePath(imageId: string): string | undefined {
  return SAMPLE_IMAGE_BY_ID.get(imageId)?.path;
}

/**
 * サンプル画像の静的ファイルパスから一覧用サムネイルのパスを求める
 *
 * @remarks
 * サムネイルは `scripts/generate-sample-thumbnails.mjs` が元画像と同じファイル名で
 * `thumbs/` に書き出す。画像ライブラリの一覧表示専用で、カード・PDF・ZIP は元画像を使う
 *
 * @param path - サンプル画像の静的ファイルパス（`SampleImage.path`）
 * @returns サムネイルの静的ファイルパス
 *
 * @example
 * ```ts
 * getSampleThumbnailPath("/images/samples/standing_05_squat.webp")
 * // "/images/samples/thumbs/standing_05_squat.webp"
 * ```
 */
export function getSampleThumbnailPath(path: string): string {
  const slashIndex = path.lastIndexOf("/");
  return `${path.slice(0, slashIndex + 1)}thumbs/${path.slice(slashIndex + 1)}`;
}

/**
 * サンプル画像IDからファイル名を取得
 *
 * @param imageId - サンプル画像ID
 * @returns ファイル名（拡張子なし）、見つからない場合は undefined
 */
export function getSampleImageFileName(imageId: string): string | undefined {
  return SAMPLE_IMAGE_BY_ID.get(imageId)?.fileName;
}
