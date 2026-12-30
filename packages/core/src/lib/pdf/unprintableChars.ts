/**
 * PDF に印刷できない文字の検出
 */

import { isValidElement, type ReactNode } from "react";

/**
 * 字形がなくても化けない文字（改行・異体字セレクタと、絵文字をつなぐ ZWJ）
 *
 * ほかの見えない文字は normalizePdfData で取り除いてある。漏れがあれば化けるので、ここでは除外しない
 */
const HARMLESS_CHAR_PATTERN = /[\n\u200D\p{Variation_Selector}]/u;

/**
 * PDF のドキュメント要素に含まれる文字のうち、フォントに字形がないものを集める
 *
 * react-pdf は字形のない文字を警告なしに別の文字へ化けさせるため、生成時に調べて知らせる。
 * 入力データではなく組み立て後の要素を調べるので、非表示の項目や切り詰めた文字は含まない。
 *
 * @param node - buildPdfDocument で組み立てた要素
 * @param hasGlyph - コードポイントの字形があるかどうかを返す関数
 * @returns 印刷できない文字（重複なし・出現順。国旗や肌色付きの絵文字も、見た目の 1 文字にまとめる）
 */
export function collectUnprintableChars(
  node: ReactNode,
  hasGlyph: (codePoint: number) => boolean
): string[] {
  const segmenter = new Intl.Segmenter("ja", { granularity: "grapheme" });
  const chars = Array.from(
    segmenter.segment(collectText(node)),
    ({ segment }) => segment
  );
  return Array.from(new Set(chars)).filter((char) =>
    Array.from(char).some(
      (part) =>
        !HARMLESS_CHAR_PATTERN.test(part) && !hasGlyph(part.codePointAt(0) ?? 0)
    )
  );
}

/** 要素ツリーの文字列を改行でつなげて返す（別々の要素の文字が 1 文字に結合しないように） */
function collectText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(collectText).join("\n");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return collectText(node.props.children);
  }
  return "";
}
