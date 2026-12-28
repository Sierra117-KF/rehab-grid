/**
 * PDF に印刷できない文字の検出
 */

import { isValidElement, type ReactNode } from "react";

/** 見た目を持たない文字（制御・書式文字、空白、異体字セレクタ）。字形がなくても知らせない */
const INVISIBLE_CHAR_PATTERN = /[\p{Cc}\p{Cf}\p{Z}\p{Variation_Selector}]/u;

/**
 * PDF のドキュメント要素に含まれる文字のうち、フォントに字形がないものを集める
 *
 * react-pdf は字形のない文字を警告なしに別の文字へ化けさせるため、生成時に調べて知らせる。
 * 入力データではなく組み立て後の要素を調べるので、非表示の項目や切り詰めた文字は含まない。
 *
 * @param node - buildPdfDocument で組み立てた要素
 * @param hasGlyph - コードポイントの字形があるかどうかを返す関数
 * @returns 印刷できない文字（重複なし・出現順）
 */
export function collectUnprintableChars(
  node: ReactNode,
  hasGlyph: (codePoint: number) => boolean
): string[] {
  return Array.from(new Set(collectText(node))).filter(
    (char) =>
      !INVISIBLE_CHAR_PATTERN.test(char) && !hasGlyph(char.codePointAt(0) ?? 0)
  );
}

/** 要素ツリーの文字列をつなげて返す */
function collectText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(collectText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return collectText(node.props.children);
  }
  return "";
}
