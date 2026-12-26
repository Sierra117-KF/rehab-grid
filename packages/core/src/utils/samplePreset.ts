/**
 * サンプル運動プリセット関連の純粋関数ユーティリティ
 *
 * 未編集カードの判定、プリセット内容との一致判定、
 * カード更新オブジェクトの構築、用量ラベルに合わせた標準テキストの取得、
 * 画像を設定するときの反映内容の判定を行う
 */

import {
  DEFAULT_ITEM_TITLE,
  getSampleExercisePreset,
  getTemplateExerciseVariants,
  LABELS,
} from "@rehab-grid/core/lib/constants";
import {
  type EditorItem,
  type SampleExercisePreset,
} from "@rehab-grid/core/types";
import { nanoid } from "nanoid";

import { parseBoldMarkup } from "./boldMarkup";

/** プリセットの判定・反映対象となるカードのフィールド群 */
type PresetTargetItem = Pick<
  EditorItem,
  "title" | "description" | "dosages" | "precautions"
>;

/** カードに画像を設定するときの反映内容 */
export type ImageAssignment = {
  /** カードに反映する内容（undefined なら何もしない） */
  updates: Partial<EditorItem> | undefined;
  /** 標準テキストの適用を案内するか */
  shouldOfferPreset: boolean;
};

/**
 * カードが未編集（テキスト・用量・注意点のいずれも入力されていない）かどうかを判定する
 *
 * @remarks
 * タイトルが空白または既定値（`DEFAULT_ITEM_TITLE`）であり、説明・用量・注意点の
 * いずれにも非空白の入力がない場合のみ `true` を返す。
 *
 * @param item - 判定対象のカード（必要フィールドのみ）
 * @returns 未編集なら `true`
 */
export function isItemUnedited(item: PresetTargetItem): boolean {
  const trimmedTitle = item.title.trim();
  const isTitleUnedited =
    trimmedTitle === "" || trimmedTitle === DEFAULT_ITEM_TITLE;
  if (!isTitleUnedited) {
    return false;
  }

  if (item.description.trim() !== "") {
    return false;
  }

  const hasDosages =
    item.dosages !== undefined &&
    (item.dosages.reps.trim() !== "" ||
      item.dosages.sets.trim() !== "" ||
      item.dosages.frequency.trim() !== "");
  if (hasDosages) {
    return false;
  }

  if (item.precautions?.some((precaution) => precaution.value.trim() !== "")) {
    return false;
  }

  return true;
}

/**
 * カードの内容が指定プリセットと値ベースで完全一致するかを判定する
 *
 * @remarks
 * 注意点の ID は比較せず、文言（`value`）の並びと内容のみで一致を判定する。
 * 適用前にこの関数で確認することで、同一内容の再適用による空振り Undo 履歴を防ぐ。
 *
 * @param item - 比較対象のカード（必要フィールドのみ）
 * @param preset - 比較対象のサンプル運動プリセット
 * @returns すべてのフィールド値が完全一致すれば `true`
 */
export function isItemMatchingPreset(
  item: PresetTargetItem,
  preset: SampleExercisePreset
): boolean {
  if (item.title !== preset.title || item.description !== preset.description) {
    return false;
  }

  if (
    item.dosages?.reps !== preset.dosages.reps ||
    item.dosages.sets !== preset.dosages.sets ||
    item.dosages.frequency !== preset.dosages.frequency
  ) {
    return false;
  }

  const itemPrecautions = item.precautions ?? [];
  if (itemPrecautions.length !== preset.precautions.length) {
    return false;
  }

  return itemPrecautions.every(
    (precaution, index) => precaution.value === preset.precautions[index]
  );
}

/**
 * カードの内容が、プリセットを読み込んだまま手を加えていないものかを判定する
 *
 * @remarks
 * v1.10.3 以前のプリセットには太字の記号がなかったため、記号を除いた文章との一致も認める。
 * カード側の記号は無視しない（利用者が自分で付けた太字を、画像の差し替えで上書きしないため）
 *
 * @param item - 判定対象のカード（必要フィールドのみ）
 * @param preset - 比較対象のサンプル運動プリセット
 * @returns 読み込んだままなら `true`
 */
export function isItemUnchangedFromPreset(
  item: PresetTargetItem,
  preset: SampleExercisePreset
): boolean {
  return (
    isItemMatchingPreset(item, preset) ||
    isItemMatchingPreset(item, {
      ...preset,
      description: parseBoldMarkup(preset.description).text,
      precautions: preset.precautions.map(
        (value) => parseBoldMarkup(value).text
      ),
    })
  );
}

/**
 * サンプル運動プリセットからカード更新用のフィールドオブジェクトを構築する
 *
 * @remarks
 * プリセット定数との参照共有を防ぐため `dosages` は新しいオブジェクトへコピーし、
 * `precautions` は呼び出しごとに `nanoid()` で一意な ID を採番する。
 *
 * @param preset - 反映元のサンプル運動プリセット
 * @returns カードの作成・更新にそのまま渡せるフィールド一式
 */
export function buildItemUpdatesFromPreset(
  preset: SampleExercisePreset
): Required<PresetTargetItem> {
  return {
    title: preset.title,
    description: preset.description,
    dosages: { ...preset.dosages },
    precautions: preset.precautions.map((value) => ({
      id: nanoid(),
      value,
    })),
  };
}

/**
 * サンプル画像の標準テキストを、指導箋の用量ラベルに合わせて取得する
 *
 * @remarks
 * 標準テキストの回数は、既定のラベル「回数」を前提に数字だけで書いている。
 * ラベルを「秒数」などに変えた指導箋（v1.11.0 までの「全身のストレッチ」を含む）にそのまま入れると、
 * 「10 秒数」のように読み違えるため、既定以外のラベルでは「10回」と単位を付ける
 *
 * @param imageId - 画像ID
 * @param repsLabel - 指導箋の回数欄のラベル（`settings.dosageLabels.reps`）
 * @returns カードに入れる標準テキスト（サンプル画像でなければ undefined）
 */
export function getSamplePresetForLabel(
  imageId: string,
  repsLabel: string
): SampleExercisePreset | undefined {
  const preset = getSampleExercisePreset(imageId);
  if (
    preset === undefined ||
    repsLabel === LABELS.reps ||
    !/^\d+$/.test(preset.dosages.reps)
  ) {
    return preset;
  }

  return {
    ...preset,
    dosages: { ...preset.dosages, reps: `${preset.dosages.reps}回` },
  };
}

/**
 * カードに画像を設定するとき、何を反映するかを決める
 *
 * @remarks
 * - 未編集のカードと、前のサンプル画像の標準テキスト・公式テンプレートの文章のままのカードは、
 *   守るべき入力がないため、画像と一緒に標準テキストも反映する（画像と文面の食い違いを防ぐ）
 * - 利用者が編集したカードの文章は上書きせず、画像だけを差し替える
 * - 未編集カード以外への同じサンプル画像の再適用では、何もしない（空振りの履歴を積まない）
 *
 * @param item - 対象のカード（必要フィールドのみ）
 * @param imageId - 設定する画像のID
 * @param repsLabel - 指導箋の回数欄のラベル（`settings.dosageLabels.reps`）
 * @returns カードに反映する内容と、標準テキストの適用を案内するか
 */
export function resolveImageAssignment(
  item: PresetTargetItem & Pick<EditorItem, "imageSource">,
  imageId: string,
  repsLabel: string
): ImageAssignment {
  const preset = getSamplePresetForLabel(imageId, repsLabel);
  if (preset === undefined) {
    return { updates: { imageSource: imageId }, shouldOfferPreset: false };
  }

  const isUnedited = isItemUnedited(item);
  if (!isUnedited && item.imageSource === imageId) {
    return { updates: undefined, shouldOfferPreset: false };
  }

  // ラベルを変える前に入れた文章（単位なし）と、変えた後に入れた文章（単位付き）のどちらも認める
  const providedTexts = [
    getSampleExercisePreset(item.imageSource),
    getSamplePresetForLabel(item.imageSource, repsLabel),
    ...getTemplateExerciseVariants(item.imageSource),
  ].filter((text) => text !== undefined);
  if (
    isUnedited ||
    providedTexts.some((text) => isItemUnchangedFromPreset(item, text))
  ) {
    return {
      updates: { imageSource: imageId, ...buildItemUpdatesFromPreset(preset) },
      shouldOfferPreset: false,
    };
  }

  return {
    updates: { imageSource: imageId },
    shouldOfferPreset: !isItemMatchingPreset(item, preset),
  };
}
