/**
 * サンプル運動プリセット関連の型定義
 */

import { type Dosages } from "./editor";

/**
 * サンプル画像に紐づく標準運動プリセット
 */
export type SampleExercisePreset = {
  /** 対応するサンプル画像ID（例: "sample_standing_05"） */
  imageId: string;
  /** カードに自動入力する運動名（例: "スクワット"） */
  title: string;
  /** 患者向けの平易な手順説明 */
  description: string;
  /** 標準的な用量目安 */
  dosages: Dosages;
  /** 代表的な注意点（カード反映時に nanoid() で ID 採番する） */
  precautions: readonly string[];
};
