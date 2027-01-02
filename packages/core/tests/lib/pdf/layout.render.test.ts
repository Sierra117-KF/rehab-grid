// @vitest-environment node
/**
 * lib/pdf/layout.ts の見積もりを、実際の @react-pdf/renderer のレイアウト結果と突き合わせるテスト
 *
 * @react-pdf/renderer はモックせず、Worker と同じフォント・ハイフネーション設定で PDF のレイアウトを計算する。
 * 見積もりの規則そのものを確かめるため、ページ下端の余裕（PDF_PAGE_ESTIMATE_MARGIN）は 0 にする
 * （余裕の効き目は layout.test.ts で確かめる）。
 */

import { fileURLToPath } from "node:url";

import { type DocumentProps, Font, pdf } from "@react-pdf/renderer";
import type * as Constants from "@rehab-grid/core/lib/constants";
import {
  PDF_EXT_FONT_FAMILY,
  PDF_FONT_FAMILY,
} from "@rehab-grid/core/lib/constants";
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import {
  type EditorItem,
  type ProjectSettings,
  type ResolvedProjectSettings,
} from "@rehab-grid/core/types";
import { calculatePdfCardWidth } from "@rehab-grid/core/utils/pdf";
import { cloneElement } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@rehab-grid/core/lib/constants", async (importOriginal) => ({
  ...(await importOriginal<typeof Constants>()),
  PDF_PAGE_ESTIMATE_MARGIN: 0,
}));

/** react-pdf が onRender に渡すレイアウト結果のキー */
const LAYOUT_DATA_KEY = "_INTERNAL__LAYOUT__DATA_";

import { buildPdfDocument } from "@/lib/pdf/document";
import { splitPdfWord } from "@/lib/pdf/hyphenation";
import { estimatePdfCardHeight, estimatePdfLayout } from "@/lib/pdf/layout";

import { createTestItem, createTestMeta } from "./pdfTestUtils";

/** レイアウト結果のノード（必要な項目だけ） */
type LayoutLine = {
  string?: string;
  box?: { width: number; height: number };
  runs?: { positions?: { xAdvance?: number }[] }[];
};

type LayoutNode = {
  type: string;
  value?: string;
  props?: { wrap?: boolean };
  style?: { borderTopLeftRadius?: number };
  box?: { top: number; width: number; height: number };
  lines?: LayoutLine[];
  children?: LayoutNode[];
};

beforeAll(() => {
  const fontPath = (name: string) =>
    fileURLToPath(
      new URL(`../../../../assets/fonts/${name}.woff`, import.meta.url)
    );
  for (const [family, fileName] of [
    [PDF_FONT_FAMILY, "NotoSansJP"],
    [PDF_EXT_FONT_FAMILY, "NotoSansJP-Ext"],
  ] as const) {
    Font.register({
      family,
      fonts: [
        { src: fontPath(`${fileName}-Regular`), fontWeight: "normal" },
        { src: fontPath(`${fileName}-Bold`), fontWeight: "bold" },
      ],
    });
  }
  // pdf.worker.ts と同じ設定
  Font.registerHyphenationCallback(splitPdfWord);
});

/** 実際のレイアウトツリー全体を取得する */
async function computePdfLayoutTree(
  items: EditorItem[],
  settings: ResolvedProjectSettings
): Promise<{ children: LayoutNode[] }> {
  const doc = buildPdfDocument({
    meta: createTestMeta(),
    settings,
    items,
    images: {},
  });
  let layout: { children: LayoutNode[] } | undefined;
  await pdf(
    cloneElement<DocumentProps>(doc, {
      // レイアウト結果は型定義にない内部のキーで渡される
      onRender: (result) => {
        layout = (result as Record<string, unknown>)[LAYOUT_DATA_KEY] as
          | typeof layout
          | undefined;
      },
    })
  ).toBuffer();
  if (layout === undefined) throw new Error("レイアウトを取得できませんでした");
  return layout;
}

/**
 * 実際のレイアウトを計算し、ページ数と各ページの先頭のカードの位置を返す
 */
async function layOutWithReactPdf(
  items: EditorItem[],
  settings: ResolvedProjectSettings
): Promise<{ pageCount: number; firstCardIndexByPage: number[] }> {
  const layout = await computePdfLayoutTree(items, settings);

  // タイトルは「カード{番号}…」で、番号は並び順（0 始まりの位置 + 1）
  const firstCardIndices = layout.children.map((page) => {
    const first = collectCards(page)[0];
    if (first === undefined) return null;
    const number = /^カード(\d+)/.exec(findCardTitle(first) ?? "")?.[1];
    return Number(number) - 1;
  });
  // カードのないページ（先頭の行が入らずヘッダーだけになった 1 ページ目）は、次のページの先頭のカードから始まる扱い。
  // カードの後ろのチェック表だけのページは数えない
  const firstCardIndexByPage: number[] = [];
  firstCardIndices.forEach((index, page) => {
    const next = firstCardIndices.slice(page).find((i) => i !== null);
    if (next !== undefined) firstCardIndexByPage.push(index ?? next);
  });
  return { pageCount: layout.children.length, firstCardIndexByPage };
}

/** カード（角丸・wrap={false} の View）をツリー順に集める */
function collectCards(node: LayoutNode): LayoutNode[] {
  if (node.props?.wrap === false && node.style?.borderTopLeftRadius !== undefined) {
    return [node];
  }
  return (node.children ?? []).flatMap(collectCards);
}

/** カード内のタイトルの文字列 */
function findCardTitle(node: LayoutNode): string | undefined {
  if (node.type === "TEXT_INSTANCE" && node.value?.startsWith("カード")) {
    return node.value;
  }
  for (const child of node.children ?? []) {
    const text = findCardTitle(child);
    if (text !== undefined) return text;
  }
  return undefined;
}

/** 決まった順に値を返す疑似乱数 */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const SAMPLE_TEXT =
  "膝を伸ばしたまま、ゆっくりと10秒かけて足を持ち上げます。痛みのない範囲で行い、反動をつけないようにしましょう。呼吸を止めずに続けてください。左右それぞれ行います。";

/** さまざまな長さの説明・用量・注意点を持つカードを作る */
function createVariedItems(count: number, seed: number): EditorItem[] {
  const random = createRandom(seed);
  const pick = <T>(values: readonly T[]): T =>
    values[Math.floor(random() * values.length)] as T;
  return Array.from({ length: count }, (_, i) => {
    const descriptionLength = pick([0, 15, 40, 90, 200]);
    const precautionCount = pick([0, 0, 1, 2, 3, 5]);
    return createTestItem({
      id: `item-${String(i)}`,
      order: i,
      title: `カード${String(i + 1)}${pick(["", "ストレッチ", "ブリッジ運動と体幹の安定"])}`,
      description: SAMPLE_TEXT.repeat(2).slice(0, descriptionLength),
      dosages: pick([
        undefined,
        { reps: "10回", sets: "3セット", frequency: "1日2回" },
        { reps: "左右10回ずつ", sets: "", frequency: "毎日朝晩食後に" },
        { reps: "", sets: "2セット", frequency: "" },
      ]),
      precautions: Array.from({ length: precautionCount }, (_precaution, j) => ({
        id: `p-${String(i)}-${String(j)}`,
        value: SAMPLE_TEXT.slice(j * 7, j * 7 + pick([8, 20, 50])),
      })),
    });
  });
}

/** 文章の 4 文字目からの 12 文字（短い文章では末尾まで）を太字の記号で囲む */
function addBoldMarkup(text: string): string {
  const bold = text.slice(3, 15);
  return bold === "" ? text : `${text.slice(0, 3)}**${bold}**${text.slice(15)}`;
}

/** ツリー内のすべての文字列を出現順に集める */
function collectTextValues(node: LayoutNode): string[] {
  return [
    ...(node.type === "TEXT_INSTANCE" ? [node.value ?? ""] : []),
    ...(node.children ?? []).flatMap(collectTextValues),
  ];
}

const SCENARIOS: { name: string; settings: Partial<ProjectSettings> }[] = [
  { name: "2列", settings: { layoutType: "grid2" } },
  { name: "1列", settings: { layoutType: "grid1" } },
  { name: "3列（横）", settings: { layoutType: "grid3" } },
  { name: "4列（横）", settings: { layoutType: "grid4" } },
  {
    name: "2列 × 横向き × 中 × 番号",
    settings: {
      layoutType: "grid2",
      pageOrientation: "landscape",
      textScale: "large",
      showCardNumbers: true,
    },
  },
  {
    name: "3列 × 縦向き × 白黒",
    settings: {
      layoutType: "grid3",
      pageOrientation: "portrait",
      printColorMode: "monochrome",
    },
  },
  {
    name: "4列 × 縦向き × 中",
    settings: { layoutType: "grid4", pageOrientation: "portrait", textScale: "large" },
  },
  {
    name: "2列 × 日付記入欄 × 1週間",
    settings: {
      layoutType: "grid2",
      checkTable: "weekly",
      header: {
        dateMode: "blank",
      },
    },
  },
  {
    name: "3列 × 1か月",
    settings: { layoutType: "grid3", checkTable: "monthly" },
  },
  { name: "スライド", settings: { layoutType: "slide" } },
  { name: "1列 × 中", settings: { layoutType: "grid1", textScale: "large" } },
  { name: "1列 × 大", settings: { layoutType: "grid1", textScale: "xlarge" } },
  { name: "2列 × 大", settings: { layoutType: "grid2", textScale: "xlarge" } },
  {
    name: "4列 × 縦向き × 大 × 白黒",
    settings: {
      layoutType: "grid4",
      pageOrientation: "portrait",
      printColorMode: "monochrome",
      textScale: "xlarge",
    },
  },
  {
    name: "スライド × 大 × 1週間",
    settings: { layoutType: "slide", textScale: "xlarge", checkTable: "weekly" },
  },
  {
    name: "スライド × 日付記入欄 × 白黒 × 番号 × 1週間",
    settings: {
      layoutType: "slide",
      printColorMode: "monochrome",
      showCardNumbers: true,
      checkTable: "weekly",
      header: {
        dateMode: "blank",
      },
    },
  },
  {
    name: "スライド × 1か月",
    settings: { layoutType: "slide", checkTable: "monthly" },
  },
];

/** 指定した文字列を含む TEXT ノードを集める */
function collectTextNodes(node: LayoutNode, targetTexts: Set<string>): LayoutNode[] {
  const results: LayoutNode[] = [];
  if (node.type === "TEXT") {
    const text = (node.children ?? [])
      .filter((child) => child.type === "TEXT_INSTANCE")
      .map((child) => child.value ?? "")
      .join("");
    if (targetTexts.has(text)) {
      results.push(node);
    }
  }
  for (const child of node.children ?? []) {
    results.push(...collectTextNodes(child, targetTexts));
  }
  return results;
}

describe("用量の自動縮小（実際の PDF レンダリングで 1 行に収まること）", () => {
  const LONG_DOSAGE_SCENARIOS: {
    name: string;
    settings: Partial<ProjectSettings>;
  }[] = [
    { name: "3列（横・小）", settings: { layoutType: "grid3" } },
    {
      name: "3列（横・中）",
      settings: { layoutType: "grid3", textScale: "large" },
    },
    {
      name: "3列（縦・中）",
      settings: {
        layoutType: "grid3",
        pageOrientation: "portrait",
        textScale: "large",
      },
    },
    { name: "4列（横・小）", settings: { layoutType: "grid4" } },
    {
      name: "4列（縦・中）",
      settings: {
        layoutType: "grid4",
        pageOrientation: "portrait",
        textScale: "large",
      },
    },
  ];

  it.each(LONG_DOSAGE_SCENARIOS)(
    "$name で長い全角・半角の用量値とラベルがすべて 1 行に収まる",
    { timeout: 60_000 },
    async ({ settings }) => {
      const dosageLabels = {
        reps: "左右それぞれ",
        sets: "セット回数",
        frequency: "１日の目安",
      };
      const resolved = resolveProjectSettings({ ...settings, dosageLabels });
      const items = [
        createTestItem({
          id: "long-1",
          order: 0,
          title: "カード1",
          dosages: {
            reps: "左右各１０回ずつ",
            sets: "３〜５セット",
            frequency: "毎日朝昼晩３回",
          },
        }),
        createTestItem({
          id: "long-2",
          order: 1,
          title: "カード2",
          dosages: {
            reps: "１２３４５６７８９０",
            sets: "WWWWWWWWWW",
            frequency: "ABCDEFGHIJ",
          },
        }),
      ];
      const layout = await computePdfLayoutTree(items, resolved);
      const targetTexts = new Set([
        "左右各１０回ずつ",
        "３〜５セット",
        "毎日朝昼晩３回",
        "１２３４５６７８９０",
        "WWWWWWWWWW",
        "ABCDEFGHIJ",
        dosageLabels.reps,
        dosageLabels.sets,
        dosageLabels.frequency,
      ]);

      const nodes = layout.children.flatMap((page) =>
        collectTextNodes(page, targetTexts)
      );
      // 2枚 × (値3件 + ラベル3件) = 12 ノード
      expect(nodes).toHaveLength(12);
      for (const node of nodes) {
        expect(node.lines?.length).toBe(1);
      }
    }
  );
});

/**
 * 1 行の実際の可視描画幅（末尾の折り返し空白を除いた全グリフの xAdvance の和）を返す
 *
 * react-pdf（textkit）は行末の空白を描画しないが内部の positions には残すため、
 * 末尾の空白分のグリフは除外して実測する。
 */
function measureRealLineWidth(line: LayoutLine): number {
  const text = line.string ?? "";
  const trailingSpaces = text.length - text.trimEnd().length;
  const advances = (line.runs ?? []).flatMap((run) =>
    (run.positions ?? []).map((pos) => pos.xAdvance ?? 0)
  );
  const visibleCount = Math.max(0, advances.length - trailingSpaces);
  return advances.slice(0, visibleCount).reduce((sum, w) => sum + w, 0);
}

/** レイアウト済み（行と大きさが決まった）の TEXT ノードをすべて集める */
function collectLaidOutTexts(
  node: LayoutNode
): { box: NonNullable<LayoutNode["box"]>; lines: LayoutLine[] }[] {
  const { type, box, lines, children = [] } = node;
  return [
    ...(type === "TEXT" && box !== undefined && lines !== undefined
      ? [{ box, lines }]
      : []),
    ...children.flatMap((child) => collectLaidOutTexts(child)),
  ];
}

/**
 * カード内のすべての TEXT ノードについて、各行の実測描画幅が自身の幅（box.width）を
 * はみ出していないことを検証する
 */
function expectNoHorizontalOverflow(node: LayoutNode) {
  const texts = collectLaidOutTexts(node);
  // 1 件も見つからないまま成功しないようにする
  expect(texts).not.toHaveLength(0);
  for (const { box, lines } of texts) {
    for (const line of lines) {
      // 浮動小数点丸め誤差のみ許容（1pt 未満）
      expect(measureRealLineWidth(line)).toBeLessThanOrEqual(box.width + 1);
    }
  }
}

/**
 * カード内のすべての TEXT ノードについて、行の高さの合計が自身の高さ（box.height）に収まることを検証する
 *
 * ページに入りきらないカードは縦に押し縮められ、箱からはみ出した行が次の項目に重なる
 */
function expectNoLineOverlap(node: LayoutNode) {
  const texts = collectLaidOutTexts(node);
  expect(texts).not.toHaveLength(0);
  for (const { box, lines } of texts) {
    const linesHeight = lines.reduce(
      (sum, line) => sum + (line.box?.height ?? 0),
      0
    );
    // Yoga の丸め誤差のみ許容
    expect(linesHeight).toBeLessThanOrEqual(box.height + 0.1);
  }
}

/**
 * ノードの上端から、子孫のうち最も下にある要素の下端までの高さ
 *
 * box.top は親の上端からの位置
 */
function measureContentBottom(node: LayoutNode): number {
  return Math.max(
    0,
    ...(node.children ?? []).map(
      (child) =>
        (child.box?.top ?? 0) +
        Math.max(child.box?.height ?? 0, measureContentBottom(child))
    )
  );
}

describe("注意点の折り返し・省略（実際の PDF レンダリングで縦にも横にもはみ出さないこと）", () => {
  it(
    "縦型カード（2列・4列縦・中）で長い全角・半角連続・改行入りの注意点が枠内に収まり、3行超は省略される",
    { timeout: 60_000 },
    async () => {
      const precautions = [
        { id: "p1", value: `前をまっすぐ向く${"え".repeat(42)}` },
        { id: "p2", value: `肩の力を抜く${"q".repeat(43)}` },
        { id: "p3", value: `肩の力を抜く ${"q".repeat(42)}` },
        { id: "p4", value: `親指に力を入れる ${"ｒ".repeat(40)}` },
        { id: "p5", value: "W".repeat(50) },
      ];
      const item = createTestItem({
        id: "precaution-overflow",
        order: 0,
        title: "カード1",
        description: `呼${"あ".repeat(120)}\n${"q".repeat(70)}`,
        precautions,
      });

      for (const settings of [
        resolveProjectSettings({ layoutType: "grid2" }),
        resolveProjectSettings({
          layoutType: "grid4",
          pageOrientation: "portrait",
          textScale: "large",
          printColorMode: "monochrome",
        }),
      ]) {
        const layout = await computePdfLayoutTree([item], settings);
        const cards = layout.children.flatMap(collectCards);
        expect(cards).toHaveLength(1);
        expectNoHorizontalOverflow(cards[0]!);
      }
    }
  );
});

describe("最大入力のカード（実際の PDF レンダリングで 1 ページに収まること）", () => {
  it.each([
    { layoutType: "grid1", textScale: "standard" },
    { layoutType: "grid1", textScale: "xlarge" },
    { layoutType: "grid2", textScale: "xlarge" },
    { layoutType: "grid3", textScale: "large" },
    { layoutType: "grid3", textScale: "xlarge" },
    { layoutType: "grid4", textScale: "standard" },
    { layoutType: "grid4", textScale: "large" },
    { layoutType: "grid4", textScale: "xlarge" },
  ] as const)(
    "1 ページに収まり、中身がカードからはみ出さず、行も重ならない（$layoutType・$textScale）",
    { timeout: 60_000 },
    async ({ layoutType, textScale }) => {
      const settings = resolveProjectSettings({ layoutType, textScale });
      const item = createTestItem({
        title: "カード1",
        description: SAMPLE_TEXT.repeat(3).slice(0, 200),
        dosages: { reps: "10回", sets: "3セット", frequency: "1日2回" },
        precautions: Array.from({ length: 5 }, (_, i) => ({
          id: `p-${String(i)}`,
          value: SAMPLE_TEXT.slice(0, 50),
        })),
      });

      const layout = await computePdfLayoutTree([item], settings);

      expect(layout.children).toHaveLength(1);
      const card = layout.children.flatMap(collectCards)[0]!;
      const cardHeight = card.box?.height ?? 0;
      // ページに押し込まれて縮んでいない（見積もりどおりの高さで描かれている）
      expect(cardHeight).toBeCloseTo(
        estimatePdfCardHeight(item, calculatePdfCardWidth(layoutType), settings),
        1
      );
      // 枠線 1 + 余白 8 の内側に収まる
      expect(measureContentBottom(card)).toBeLessThanOrEqual(cardHeight - 9 + 0.01);
      expectNoHorizontalOverflow(card);
      expectNoLineOverlap(card);
    }
  );

  it(
    "1 行ずつに減らしても 1 ページ目に入らない 2列横向き・大は、次のページに送られ、行は重ならない",
    { timeout: 60_000 },
    async () => {
      const settings = resolveProjectSettings({
        layoutType: "grid2",
        textScale: "xlarge",
        pageOrientation: "landscape",
        printColorMode: "monochrome",
        showCardNumbers: true,
      });
      const item = createTestItem({
        title: "カード1",
        description: SAMPLE_TEXT.repeat(3).slice(0, 200),
        dosages: { reps: "10回", sets: "3セット", frequency: "1日2回" },
        precautions: Array.from({ length: 5 }, (_, i) => ({
          id: `p-${String(i)}`,
          value: SAMPLE_TEXT.slice(0, 50),
        })),
      });

      const layout = await computePdfLayoutTree([item], settings);

      expect(layout.children.map((page) => collectCards(page).length)).toEqual([
        0, 1,
      ]);
      const card = layout.children.flatMap(collectCards)[0]!;
      // ページに押し込まれて縮んでいない（見積もりどおりの高さで描かれている）
      expect(card.box?.height).toBeCloseTo(
        estimatePdfCardHeight(
          item,
          calculatePdfCardWidth("grid2", "landscape"),
          settings
        ),
        1
      );
      expectNoHorizontalOverflow(card);
      expectNoLineOverlap(card);
    }
  );
});

describe("スライドの最悪の入力（実際の PDF レンダリングでカードからはみ出さないこと）", () => {
  it.each([
    { name: "小", textScale: "standard" },
    { name: "大", textScale: "xlarge" },
  ] as const)(
    "日付印字・白黒・番号・用量・説明 200 文字・長い注意点 5 件でも、1 カード 1 ページでカードの中に収まる（$name）",
    { timeout: 60_000 },
    async ({ textScale }) => {
      const settings = resolveProjectSettings({
        layoutType: "slide",
        textScale,
        printColorMode: "monochrome",
        showCardNumbers: true,
        header: {
          dateMode: "printed",
        },
      });
      const longItem = (
        i: number,
        precautionText: string,
        description = SAMPLE_TEXT.repeat(3).slice(0, 200)
      ) =>
        createTestItem({
          id: `worst-${String(i)}`,
          order: i,
          title: `カード${String(i + 1)}ブリッジ運動と体幹の安定性向上`,
          description,
          dosages: { reps: "左右各１０回ずつ", sets: "３〜５セット", frequency: "毎日朝昼晩３回" },
          precautions: Array.from({ length: 5 }, (_p, j) => ({
            id: `p-${String(i)}-${String(j)}`,
            value: precautionText,
          })),
        });
      // 全角・半角混在・改行入り・空白なし長文半角・全角英字連続・幅広半角英大文字のパターン
      const items = [
        longItem(0, "あ".repeat(50)),
        longItem(1, SAMPLE_TEXT.slice(0, 50)),
        longItem(2, "痛み\nしびれ\nめまいが出たら中止"),
        longItem(3, "W".repeat(50), "a".repeat(200)),
        longItem(
          4,
          "ROM MMT ADL SLR TUG ".repeat(3).slice(0, 50),
          "WWWWW ".repeat(34).slice(0, 200)
        ),
        longItem(5, `肩の力を抜く${"q".repeat(43)}`),
        longItem(6, `肩の力を抜く ${"q".repeat(42)}`),
        longItem(7, `親指に力を入れる ${"ｒ".repeat(40)}`),
      ];

      const layout = await computePdfLayoutTree(items, settings);

      expect(layout.children).toHaveLength(items.length);
      for (const page of layout.children) {
        const cards = collectCards(page);
        expect(cards).toHaveLength(1);
        const card = cards[0]!;
        // 枠線 1 + スライド内側余白 16 の内側に収まる（縦方向。Yoga の float32 丸め誤差のみ許容）
        expect(measureContentBottom(card)).toBeLessThanOrEqual(
          (card.box?.height ?? 0) - 17 + 0.01
        );
        // テキストが枠の右端をはみ出さない（横方向）
        expectNoHorizontalOverflow(card);
      }
    }
  );
});

describe("estimatePdfLayout と実際の PDF の一致", () => {
  it.each(SCENARIOS)(
    "$name：ページ数と各ページの先頭のカード",
    { timeout: 60_000 },
    async ({ settings }) => {
      const resolved = resolveProjectSettings(settings);
      for (const count of [4, 10]) {
        const items = createVariedItems(count, count);
        const actual = await layOutWithReactPdf(items, resolved);
        const estimate = estimatePdfLayout(items, resolved);
        expect({ count, ...actual }).toEqual({
          count,
          pageCount: estimate.pageCount,
          firstCardIndexByPage: estimate.firstCardIndexByPage,
        });
      }
    }
  );

  it.each(SCENARIOS)(
    "$name：文中の **太字** が混ざっていても一致し、記号が残らない",
    { timeout: 60_000 },
    async ({ settings }) => {
      const resolved = resolveProjectSettings(settings);
      const items = createVariedItems(10, 10).map((item) => ({
        ...item,
        description: addBoldMarkup(item.description),
        precautions: item.precautions?.map((p) => ({
          ...p,
          value: addBoldMarkup(p.value),
        })),
      }));
      const actual = await layOutWithReactPdf(items, resolved);
      const estimate = estimatePdfLayout(items, resolved);
      expect(actual).toEqual({
        pageCount: estimate.pageCount,
        firstCardIndexByPage: estimate.firstCardIndexByPage,
      });

      const tree = await computePdfLayoutTree(items, resolved);
      expect(tree.children.flatMap(collectTextValues).join("\n")).not.toContain(
        "**"
      );
    }
  );
});

describe("文中の **太字**（実際の PDF レンダリングで枠からはみ出さないこと）", () => {
  it.each(["grid2", "grid4", "slide"] as const)(
    "太字と通常の文字が混ざった長い英数字・全角文字が、枠の右端をはみ出さない（%s）",
    { timeout: 60_000 },
    async (layoutType) => {
      const settings = resolveProjectSettings({ layoutType });
      const item = createTestItem({
        title: "カード1",
        description: `${"q".repeat(30)}**${"W".repeat(60)}**${"b".repeat(40)} **ROM** MMT ${"あ".repeat(40)}`,
        precautions: [
          { id: "p1", value: `肩の力を**抜く${"q".repeat(30)}**qqqq` },
          { id: "p2", value: `**${"あ".repeat(20)}**${"い".repeat(26)}` },
          { id: "p3", value: `ROM **MMT ADL** SLR **TUG** ${"W".repeat(20)}` },
        ],
      });

      const layout = await computePdfLayoutTree([item], settings);

      const cards = layout.children.flatMap(collectCards);
      expect(cards).toHaveLength(1);
      expectNoHorizontalOverflow(cards[0]!);
      expect(measureContentBottom(cards[0]!)).toBeLessThanOrEqual(
        cards[0]!.box?.height ?? 0
      );
    }
  );

  it("最大入力・「大」のカードでも 1 ページに収まり、見積もりどおりの高さになる", { timeout: 60_000 }, async () => {
    const settings = resolveProjectSettings({
      layoutType: "grid3",
      textScale: "xlarge",
    });
    const item = createTestItem({
      title: "カード1",
      description: addBoldMarkup(SAMPLE_TEXT.repeat(3)).slice(0, 200),
      precautions: Array.from({ length: 5 }, (_, i) => ({
        id: `p-${String(i)}`,
        value: addBoldMarkup(SAMPLE_TEXT.slice(0, 46)),
      })),
    });

    const layout = await computePdfLayoutTree([item], settings);

    expect(layout.children).toHaveLength(1);
    expect(layout.children.flatMap(collectCards)[0]!.box?.height).toBeCloseTo(
      estimatePdfCardHeight(item, calculatePdfCardWidth("grid3"), settings),
      1
    );
  });
});

/** レイアウト結果のノードから、行ごとの文字列をすべて集める */
function collectLineStrings(node: LayoutNode): string[] {
  return [
    ...(node.lines ?? []).map((line) => line.string ?? ""),
    ...(node.children ?? []).flatMap(collectLineStrings),
  ];
}

describe("英数字と日本語の境目の折り返し（実際の PDF レンダリング）", () => {
  it.each(["TheraBand", "Theraband-X"])(
    "「%s」の直後で改行しても、行末に余計なハイフンが付かない",
    async (word) => {
      // 前に置く漢字を 1 文字ずつ増やす。次の「を」と同じ幅ずつずれるので、境目で改行する行が必ずできる
      const items = Array.from({ length: 20 }, (_, i) =>
        createTestItem({
          id: `item-${String(i)}`,
          order: i,
          title: `カード${String(i + 1)}`,
          description: `${"膝".repeat(i)}${word}を使って行う運動です`,
        })
      );
      const layout = await computePdfLayoutTree(
        items,
        resolveProjectSettings({ layoutType: "grid4" })
      );

      const lines = layout.children.flatMap(collectLineStrings);
      expect(lines.some((line) => line.trimEnd().endsWith(word))).toBeTruthy();
      expect(lines.filter((line) => line.trimEnd().endsWith("-"))).toEqual([]);
    }
  );
});

describe("互換漢字の折り返し（実際の PDF レンダリング）", () => {
  it("﨑だけが続く説明も、ほかの漢字と同じ位置で折り返す", async () => {
    const heights = await Promise.all(
      ["﨑", "崎"].map(async (char) => {
        const layout = await computePdfLayoutTree(
          [createTestItem({ title: "カード1", description: `膝${char.repeat(60)}` })],
          resolveProjectSettings({ layoutType: "grid4" })
        );
        const card = layout.children.flatMap(collectCards)[0]!;
        expectNoHorizontalOverflow(card);
        return card.box?.height;
      })
    );

    expect(heights[0]).toBe(heights[1]);
  });
});

describe("追加フォント（実際の PDF レンダリングで化けないこと）", () => {
  /** PDF に埋め込まれたフォント名（字形のない文字があると Helvetica が入る） */
  async function listEmbeddedFonts(title: string): Promise<string[]> {
    const doc = buildPdfDocument({
      meta: createTestMeta({ title }),
      settings: resolveProjectSettings({}),
      items: [createTestItem({ title, description: title })],
      images: {},
    });
    const chunks: Uint8Array[] = [];
    for await (const chunk of await pdf(doc).toBuffer()) {
      chunks.push(chunk as unknown as Uint8Array);
    }
    const content = Buffer.concat(chunks).toString("latin1");
    return Array.from(content.matchAll(/\/BaseFont \/([\w+-]+)/g), (m) => m[1]!);
  }

  it("第2水準漢字・拡張漢字を含んでも、標準フォントへ置き換わらない", async () => {
    const fontNames = await listEmbeddedFonts("膀胱訓練 髙橋 﨑山 渡邉 跛行 橈骨 肩甲棘 臍 顆");

    expect(fontNames).toContainEqual(expect.stringContaining("NotoSansJP"));
    expect(fontNames).not.toContainEqual(expect.stringContaining("Helvetica"));
  });

  it("貼り付けに混ざる見えない文字があっても、標準フォントの別の文字に化けない", async () => {
    const fontNames = await listEmbeddedFonts("\uFEFF膝を\u202C伸ばす\t10回\u00A0\u205F3セット\u2063");

    expect(fontNames).not.toContainEqual(expect.stringContaining("Helvetica"));
  });

  it("どちらのフォントにもない文字は標準フォントへ置き換わる（警告が必要な理由）", async () => {
    expect(await listEmbeddedFonts("☑ 運動")).toContainEqual(
      expect.stringContaining("Helvetica")
    );
  });
});
