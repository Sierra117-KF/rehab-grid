/**
 * PDF に描く文字の正規化
 */

import {
  type EditorItem,
  type PdfGenerationData,
} from "@rehab-grid/core/types";

/**
 * 取り除く文字: 見た目を持たない書式文字（BOM・双方向制御・ゼロ幅スペースなど）と、空白以外の制御文字
 *
 * 絵文字をつなぐ ZWJ は残す（外すと 1 つの絵文字がばらばらになり、警告でどの文字か分からなくなる）
 */
const REMOVED_CHAR_PATTERN =
  /(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F])\u200D|(?!\u200D)\p{Cf}|(?!\s)\p{Cc}/gu;

/** 半角の空白に置き換える文字: 改行・半角の空白・全角の空白以外の空白（タブ・NBSP・各種の幅の空白） */
const SPECIAL_SPACE_PATTERN = /[^\S\n \u3000]/g;

/**
 * PDF に描けない見えない文字を、取り除くか半角の空白に置き換える
 *
 * react-pdf は字形のない文字をコードポイントの下位 8 ビットの文字に化けさせるため、
 * Word や Web からの貼り付けに混ざる BOM が「ÿ」になったり、タブの前後の語がくっついたりする。
 * 見えない文字は知らせても利用者が直せないので、描く前にここで直す。
 *
 * @param text - 利用者が入力した文字列
 * @returns PDF に描く文字列
 */
export function normalizePdfText(text: string): string {
  return text
    .replace(REMOVED_CHAR_PATTERN, "")
    .replace(/\r\n?/g, "\n")
    .replace(SPECIAL_SPACE_PATTERN, " ");
}

/**
 * PDF に描く入力データ（指導箋名・カード・用量のラベル）の文字をまとめて正規化する
 *
 * @param data - PDF生成に必要なデータ
 * @returns 文字を正規化したデータ
 */
export function normalizePdfData(data: PdfGenerationData): PdfGenerationData {
  return {
    ...data,
    meta: { ...data.meta, title: normalizePdfText(data.meta.title) },
    settings: {
      ...data.settings,
      dosageLabels: normalizeDosageTexts(data.settings.dosageLabels),
    },
    items: data.items.map(normalizeItem),
  };
}

/** カード 1 枚の文字を正規化する */
function normalizeItem(item: EditorItem): EditorItem {
  return {
    ...item,
    title: normalizePdfText(item.title),
    description: normalizePdfText(item.description),
    dosages: item.dosages && normalizeDosageTexts(item.dosages),
    precautions: item.precautions?.map((precaution) => ({
      ...precaution,
      value: normalizePdfText(precaution.value),
    })),
  };
}

/** 用量の値・ラベルの文字を正規化する */
function normalizeDosageTexts(
  texts: Record<"reps" | "sets" | "frequency", string>
): Record<"reps" | "sets" | "frequency", string> {
  return {
    reps: normalizePdfText(texts.reps),
    sets: normalizePdfText(texts.sets),
    frequency: normalizePdfText(texts.frequency),
  };
}
