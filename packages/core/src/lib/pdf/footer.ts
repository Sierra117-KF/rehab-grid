/**
 * PDFフッター（ページ番号）要素の生成
 */

import { Text } from "@react-pdf/renderer";
import { formatPageNumber } from "@rehab-grid/core/utils/pdf";
import { createElement, type ReactElement } from "react";

import { pdfStyles as styles } from "./styles";

/**
 * ページ番号のフッター要素を生成する
 *
 * fixed 指定で、カードが次のページへ送られたときも全ページの下マージン内に描画する。
 * 1 ページだけのときは何も表示しない。
 *
 * @returns フッター要素（各 Page の子に置く）
 */
export function createFooter(): ReactElement {
  return createElement(Text, {
    key: "footer",
    fixed: true,
    style: styles.footer,
    render: ({
      pageNumber,
      totalPages,
    }: {
      pageNumber: number;
      totalPages: number;
    }) => formatPageNumber(pageNumber, totalPages),
  });
}
