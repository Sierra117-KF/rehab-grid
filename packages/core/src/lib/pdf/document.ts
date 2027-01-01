/**
 * PDFドキュメント全体の組み立て
 */

import { Document, type DocumentProps, Page, View } from "@react-pdf/renderer";
import {
  getPdfContentSize,
  getPdfPageSize,
  LAYOUT_COLUMNS,
  PDF_PAGE_SIZE_LANDSCAPE,
  PDF_SLIDE,
} from "@rehab-grid/core/lib/constants";
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import {
  type EditorItem,
  type PdfGenerationData,
  type PrintColorMode,
  type ResolvedProjectSettings,
} from "@rehab-grid/core/types";
import { calculatePdfCardWidth } from "@rehab-grid/core/utils/pdf";
import { createElement, type ReactElement } from "react";

import { createCard, createSlideCard } from "./card";
import {
  createMonthlyCheckTable,
  createWeeklyCheckTable,
} from "./checkTable";
import { createFooter } from "./footer";
import { createHeader } from "./header";
import { normalizePdfData } from "./normalizeText";
import { pdfStyles as styles } from "./styles";

/**
 * PDF生成データからPDFドキュメント全体の要素を生成する
 *
 * 1ページ目の先頭にヘッダーを置き、その下にカードを列数ごとの行にまとめて並べる。
 * 実施チェック表は、1週間ならカードの後ろに、1か月なら A4 横の別ページに置く。
 * スライドはカード 1 枚ごとにヘッダー付きの A4 横のページを作る（buildSlidePages）。
 * 2 ページ以上になるときは全ページの下端にページ番号を出す。
 * PDF に描けない見えない文字（BOM など）は、組み立てる前に取り除く（normalizePdfData）。
 * Worker へはメッセージ経由でデータが渡るため、設定の不正値はデフォルト値として扱う
 * （レイアウトタイプは grid2）。
 *
 * @param rawData - PDF生成に必要なデータ（メタ情報、設定、アイテム、画像等）
 * @param outputDate - 出力日（ヘッダーの日付欄を「出力日を印字」にしたときに使う。省略時は現在）
 * @returns react-pdf/renderer の Document 要素
 */
export function buildPdfDocument(
  rawData: PdfGenerationData,
  outputDate: Date = new Date()
): ReactElement<DocumentProps> {
  const data = normalizePdfData({
    ...rawData,
    settings: resolveProjectSettings(rawData.settings),
  });
  const { settings } = data;
  const { layoutType, pageOrientation, printColorMode, checkTable } = settings;
  const sortedItems = [...data.items].sort((a, b) => a.order - b.order);

  if (layoutType === "slide") {
    return createElement(
      Document,
      null,
      ...buildSlidePages(data, sortedItems, settings, outputDate)
    ) as ReactElement<DocumentProps>;
  }

  const cardWidth = calculatePdfCardWidth(layoutType, pageOrientation);
  const pageSize = getPdfPageSize(layoutType, pageOrientation);

  // カード番号は並び順の連番にする（インポートしたデータの order が飛んでいても 1 から振る）
  const cards = sortedItems.map((item, index) =>
    createCard(
      item,
      cardWidth,
      item.imageSource === "" ? undefined : data.images[item.imageSource],
      settings,
      index + 1
    )
  );

  // 列数ごとに行の View にまとめる。行は wrap={false} にし、ページに収まらなければ行ごと次のページへ送る
  // （A4 収容見積もり（layout.ts）と同じ規則で改ページさせるため）
  const columns = LAYOUT_COLUMNS[layoutType];
  const rows = Array.from(
    { length: Math.ceil(cards.length / columns) },
    (_, rowIndex) =>
      createElement(
        View,
        { key: `row-${String(rowIndex)}`, wrap: false, style: styles.gridRow },
        ...cards.slice(rowIndex * columns, (rowIndex + 1) * columns)
      )
  );

  const pageContent = [
    createHeader(data.meta.title, settings.header, outputDate),
    createElement(View, { key: "grid", style: styles.gridContainer }, ...rows),
  ];
  if (checkTable === "weekly") {
    pageContent.push(
      createWeeklyCheckTable(
        sortedItems,
        getPdfContentSize(layoutType, pageOrientation).width,
        printColorMode
      )
    );
  }
  pageContent.push(createFooter());

  const pages: ReactElement[] = [
    createElement(
      Page,
      {
        key: "cards",
        size: [pageSize.width, pageSize.height],
        style: styles.page,
      },
      ...pageContent
    ),
  ];
  if (checkTable === "monthly") {
    pages.push(
      createMonthlyCheckTablePage(sortedItems, printColorMode)
    );
  }

  return createElement(
    Document,
    null,
    ...pages
  ) as ReactElement<DocumentProps>;
}

/**
 * A4 横のページ要素を生成する
 *
 * @param key - React の key
 * @param children - ページの中身
 * @returns Page 要素
 */
function createLandscapePage(
  key: string,
  ...children: ReactElement[]
): ReactElement {
  return createElement(
    Page,
    {
      key,
      size: [PDF_PAGE_SIZE_LANDSCAPE.width, PDF_PAGE_SIZE_LANDSCAPE.height],
      style: styles.page,
    },
    ...children
  );
}

/**
 * 1か月の実施チェック表のページを生成する
 *
 * 31 日分の列は縦向きに入らないため、カードの向きに関わらず A4 横にする
 *
 * @param sortedItems - 並び順に並べたエディタアイテム
 * @param printColorMode - 印刷の色づかい
 * @returns Page 要素
 */
function createMonthlyCheckTablePage(
  sortedItems: EditorItem[],
  printColorMode: PrintColorMode
): ReactElement {
  return createLandscapePage(
    "monthlyCheckTable",
    createMonthlyCheckTable(sortedItems, printColorMode),
    createFooter()
  );
}

/**
 * スライド（A4 横・1 ページ 1 運動）のページを生成する
 *
 * カード 1 枚ごとに、ヘッダー・カード・ページ番号の A4 横のページを作る（ヘッダーは全ページに出す）。
 * カードがなければヘッダーだけのページを 1 枚作る。
 * 1週間のチェック表はスライドのページに余白がないため、ヘッダー付きの別ページに置く。
 *
 * @param data - PDF生成に必要なデータ（メタ情報・画像）
 * @param sortedItems - 並び順に並べたエディタアイテム
 * @param settings - プロジェクト設定
 * @param outputDate - 出力日
 * @returns Page 要素の配列
 */
function buildSlidePages(
  data: PdfGenerationData,
  sortedItems: EditorItem[],
  settings: ResolvedProjectSettings,
  outputDate: Date
): ReactElement[] {
  const { printColorMode, checkTable } = settings;
  const createHeaderBlock = (): ReactElement[] => [
    createHeader(data.meta.title, settings.header, outputDate),
    createElement(View, {
      key: "headerGap",
      style: { height: PDF_SLIDE.headerGap },
    }),
  ];

  // カード番号は並び順の連番にする（インポートしたデータの order が飛んでいても 1 から振る）
  const pages = sortedItems.map((item, index) =>
    createLandscapePage(
      `slide-${item.id}`,
      ...createHeaderBlock(),
      createSlideCard(
        item,
        item.imageSource === "" ? undefined : data.images[item.imageSource],
        settings,
        index + 1
      ),
      createFooter()
    )
  );
  if (pages.length === 0) {
    pages.push(
      createLandscapePage(
        "slide-empty",
        ...createHeaderBlock(),
        createFooter()
      )
    );
  }

  if (checkTable === "weekly") {
    pages.push(
      createLandscapePage(
        "weeklyCheckTable",
        ...createHeaderBlock(),
        createWeeklyCheckTable(
          sortedItems,
          getPdfContentSize("slide").width,
          printColorMode
        ),
        createFooter()
      )
    );
  } else if (checkTable === "monthly") {
    pages.push(
      createMonthlyCheckTablePage(sortedItems, printColorMode)
    );
  }

  return pages;
}
