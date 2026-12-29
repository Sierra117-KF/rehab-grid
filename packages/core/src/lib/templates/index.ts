/**
 * テンプレートメタデータの定義
 *
 * 利用可能なテンプレート一覧を管理する
 */

import { TEMPLATE_BASE_PATH } from "@rehab-grid/core/lib/constants";
import { type TemplateMetadata } from "@rehab-grid/core/types";

/**
 * 利用可能なテンプレート一覧
 *
 * @remarks
 * 各テンプレートのデータは `public/templates/{path}/project.json` に配置
 * 画像は `public/templates/{path}/images/` に配置
 */
export const TEMPLATES: TemplateMetadata[] = [
  {
    id: "in-bed-for-stroke",
    name: "【脳卒中】ベッド上の自主トレ",
    description: "脳卒中後のベッド上でできる基本的な自主トレ",
    cardCount: 6,
    path: "in-bed-for-stroke",
  },
  {
    id: "seated-in-a-chair-for-stroke",
    name: "【脳卒中】座位の自主トレ",
    description: "脳卒中後の椅子に座って行う下肢・体幹・上肢の自主トレ",
    cardCount: 6,
    path: "seated-in-a-chair-for-stroke",
  },
  {
    id: "upper-extremity-for-stroke",
    name: "【脳卒中】上肢の自主トレ",
    description: "脳卒中後の肩・腕から手首・手指までを動かす自主トレ",
    cardCount: 6,
    path: "upper-extremity-for-stroke",
  },
  {
    id: "swallowing",
    name: "嚥下体操",
    description: "食前の準備運動から口唇・舌まで行う嚥下体操（スライド型）",
    cardCount: 6,
    path: "swallowing",
  },
  {
    id: "full-body-workout",
    name: "全身の自主トレ",
    description: "臥位・座位・立位で全身をバランスよく鍛える自主トレ",
    cardCount: 6,
    path: "full-body-workout",
  },
  {
    id: "full-body-stretching",
    name: "全身のストレッチ",
    description: "腰・お尻・胸から下肢まで全身をゆっくり伸ばすストレッチ",
    cardCount: 6,
    path: "full-body-stretching",
  },
  {
    id: "fall-prevention-locomo",
    name: "転倒予防・ロコトレ自主トレ",
    description: "転倒予防・足腰の筋力とバランスを保つ自主トレ（スライド型）",
    cardCount: 6,
    path: "fall-prevention-locomo",
  },
  {
    id: "after-lower-limb-orthopedic-surgery",
    name: "下肢の整形外科術後の自主トレ",
    description:
      "術後のベッド上で行う下肢の自主トレ（術式や荷重制限に合わせて調整してください）",
    cardCount: 8,
    path: "after-lower-limb-orthopedic-surgery",
  },
  {
    id: "knee-osteoarthritis",
    name: "変形性膝関節症の自主トレ",
    description: "膝への負担を抑えながら太ももを鍛える自主トレ",
    cardCount: 6,
    path: "knee-osteoarthritis",
  },
  {
    id: "low-back-pain",
    name: "腰痛体操（丸腰タイプ）",
    description: "腰が丸まりやすい方（屈曲型）向けの自主トレ",
    cardCount: 6,
    path: "low-back-pain",
  },
  {
    id: "low-back-pain-lordosis",
    name: "腰痛体操（反り腰・狭窄症向け）",
    description: "反り腰や腰部脊柱管狭窄症の方向けの自主トレ",
    cardCount: 6,
    path: "low-back-pain-lordosis",
  },
  {
    id: "shoulder-stiffness",
    name: "肩こり体操",
    description: "首・肩甲骨・胸まわりをほぐす肩こり改善の自主トレ",
    cardCount: 6,
    path: "shoulder-stiffness",
  },
  {
    id: "frozen-shoulder",
    name: "五十肩・肩関節の自主トレ",
    description: "肩関節の硬さをほぐし動きを広げるための自主トレ",
    cardCount: 6,
    path: "frozen-shoulder",
  },
  {
    id: "respiratory-rehab",
    name: "呼吸リハビリ・息切れ予防体操",
    description: "呼吸筋を整え息切れをやわらげる自主トレ（スライド型）",
    cardCount: 6,
    path: "respiratory-rehab",
  },
];

/**
 * 空のキャンバスに出すおすすめのテンプレートの ID（表示順）
 *
 * @remarks
 * 整形（腰・膝・肩）・脳血管・高齢者を広くカバーし、スライド型も 1 件入れる。
 * すべて {@link TEMPLATES} に存在することをテストで確かめている
 */
export const FEATURED_TEMPLATE_IDS = [
  "low-back-pain",
  "knee-osteoarthritis",
  "fall-prevention-locomo",
  "shoulder-stiffness",
  "seated-in-a-chair-for-stroke",
  "full-body-stretching",
] as const;

/**
 * テンプレートIDからメタデータを取得
 *
 * @param id - テンプレートID
 * @returns テンプレートメタデータ、見つからない場合は undefined
 */
export function getTemplateById(id: string): TemplateMetadata | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

/**
 * 公式テンプレートの仕上がりサムネイルのパスを求める
 *
 * @remarks
 * サムネイルは `scripts/generate-template-previews.mjs` が実際のキャンバスを撮影して
 * `packages/assets/templates/{path}/preview.webp` に書き出す（生成物はコミット済み）
 *
 * @param template - テンプレートメタデータ
 * @returns サムネイルの静的ファイルパス
 *
 * @example
 * ```ts
 * getTemplatePreviewPath(template) // "/templates/low-back-pain/preview.webp"
 * ```
 */
export function getTemplatePreviewPath(template: TemplateMetadata): string {
  return `${TEMPLATE_BASE_PATH}/${template.path}/preview.webp`;
}
