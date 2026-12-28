/**
 * PDF の折り返し位置の設定
 */

import { CJK_PATTERN } from "@rehab-grid/core/lib/constants";

/**
 * 語を折り返せる単位に分ける（react-pdf の Font.registerHyphenationCallback に渡す）
 *
 * 日本語・全角文字を含む語は 1 文字ずつ、半角のみの語はまとまりのまま返す。
 * react-pdf は「TheraBandを使って」を文字種の切れ目で 2 語に分け、文字列だけを返すと
 * その間で改行したときに行末へ「-」を足すため、どの単位にも hyphen: null を付けて止める。
 *
 * @param word - 空白と文字種の切れ目で区切られた語
 * @returns 折り返せる単位（行末にハイフンを付けない）
 */
export function splitPdfWord(word: string): { string: string; hyphen: null }[] {
  const parts = CJK_PATTERN.test(word) ? Array.from(word) : [word];
  return parts.map((part) => ({ string: part, hyphen: null }));
}
