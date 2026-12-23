/**
 * lib/pptx/document.ts のテスト
 *
 * 実際に .pptx（ZIP）を生成し、JSZip で展開した XML の構造を検証する
 */

import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import {
  type EditorItem,
  type PptxGenerationData,
  type PptxImageAsset,
  type ProjectSettings,
} from "@rehab-grid/core/types";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";

import { generatePptx } from "@/lib/pptx";

import { createTestItem, createTestMeta } from "../pdf/pdfTestUtils";

// ============================================================================
// テスト用データ
// ============================================================================

/** 1×1 の PNG 画像 */
const PNG_IMAGE: PptxImageAsset = {
  dataUrl:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  width: 1,
  height: 1,
};

/** 1×1 の JPEG 画像 */
const JPEG_IMAGE: PptxImageAsset = {
  dataUrl:
    "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  width: 1,
  height: 1,
};

/** 出力日（日付欄を「出力日を印字」にしたときに使う） */
const OUTPUT_DATE = new Date(2026, 10, 28);

/** A4 横の EMU（841.89pt × 595.28pt） */
const A4_LANDSCAPE_EMU = { cx: 10692003, cy: 7560056 } as const;

/**
 * テスト用の PPTX 生成データを作る
 */
function createData(
  items: EditorItem[],
  settings: Partial<ProjectSettings> = {},
  images: Record<string, PptxImageAsset> = {}
): PptxGenerationData {
  return {
    meta: createTestMeta({ title: "腰痛予防の体操" }),
    settings: resolveProjectSettings(settings),
    items,
    images,
  };
}

/** 生成した .pptx を展開した結果 */
type ExtractedPptx = {
  zip: JSZip;
  /** スライドの XML（スライド番号順） */
  slides: string[];
};

/**
 * PPTX を生成して展開する
 */
async function generateAndExtract(
  data: PptxGenerationData
): Promise<ExtractedPptx> {
  const blob = await generatePptx(data, { outputDate: OUTPUT_DATE });
  // jsdom の Blob は arrayBuffer() を持たないため、Blob のまま渡す（JSZip が FileReader で読む）
  const zip = await JSZip.loadAsync(blob);
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort(
      (a, b) =>
        Number(/(\d+)\.xml$/.exec(a)?.[1]) - Number(/(\d+)\.xml$/.exec(b)?.[1])
    );
  const slides = await Promise.all(
    slideNames.map(async (name) => readFile(zip, name))
  );
  return { zip, slides };
}

/**
 * ZIP 内のファイルを文字列で読む
 */
async function readFile(zip: JSZip, name: string): Promise<string> {
  const file = zip.file(name);
  if (!file) throw new Error(`${name} がありません`);
  return file.async("string");
}

/**
 * XML から <a:t> の文字列を出現順に取り出す
 */
function extractTexts(xml: string): string[] {
  return Array.from(xml.matchAll(/<a:t>([^<]*)<\/a:t>/g), (m) => m[1] ?? "");
}

/**
 * XML から段落（<a:p>…</a:p>）を取り出す
 */
function extractParagraphs(xml: string): string[] {
  return Array.from(xml.matchAll(/<a:p>[\s\S]*?<\/a:p>/g), (m) => m[0]);
}

/**
 * 指定した属性値の出現回数を数える
 */
function countMatches(xml: string, pattern: RegExp): number {
  return Array.from(xml.matchAll(pattern)).length;
}

// ============================================================================
// テスト
// ============================================================================

describe("generatePptx", () => {
  describe("ファイル全体", () => {
    it("スライドサイズを A4 横（29.7cm × 21cm）にする", async () => {
      const { zip } = await generateAndExtract(createData([createTestItem()]));
      const presentation = await readFile(zip, "ppt/presentation.xml");

      const match = /<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(presentation);
      expect(match).not.toBeNull();
      expect(Math.abs(Number(match?.[1]) - A4_LANDSCAPE_EMU.cx)).toBeLessThanOrEqual(1000);
      expect(Math.abs(Number(match?.[2]) - A4_LANDSCAPE_EMU.cy)).toBeLessThanOrEqual(1000);
    });

    it("テーマの見出し・本文フォントを游ゴシックにする", async () => {
      const { zip } = await generateAndExtract(createData([createTestItem()]));
      const theme = await readFile(zip, "ppt/theme/theme1.xml");

      expect(theme).toMatch(/<a:majorFont><a:latin typeface="Yu Gothic"\/>/);
      expect(theme).toMatch(/<a:minorFont><a:latin typeface="Yu Gothic"\/>/);
    });

    it("PPTX の MIME タイプの Blob を返す", async () => {
      const blob = await generatePptx(createData([createTestItem()]));

      expect(blob.type).toBe(
        "application/vnd.openxmlformats-officedocument.presentationml.presentation"
      );
    });
  });

  describe("スライド構成", () => {
    it.each(["grid2", "grid4", "slide"] as const)(
      "レイアウトが %s でも、カード 1 枚につき 1 スライドを並び順に作る",
      async (layoutType) => {
        const items = [
          createTestItem({ id: "b", order: 1, title: "スクワット" }),
          createTestItem({ id: "a", order: 0, title: "かかと上げ" }),
          createTestItem({ id: "c", order: 2, title: "ブリッジ" }),
        ];
        const { slides } = await generateAndExtract(
          createData(items, { layoutType })
        );

        expect(slides).toHaveLength(3);
        expect(extractTexts(slides[0] ?? "")).toContain("かかと上げ");
        expect(extractTexts(slides[1] ?? "")).toContain("スクワット");
        expect(extractTexts(slides[2] ?? "")).toContain("ブリッジ");
      }
    );

    it("カードがなければヘッダーだけのスライドを 1 枚作る", async () => {
      const { slides } = await generateAndExtract(createData([]));

      expect(slides).toHaveLength(1);
      expect(extractTexts(slides[0] ?? "")).toContain("腰痛予防の体操");
    });

    it("1 枚だけのときはページ番号を出さない", async () => {
      const { slides } = await generateAndExtract(createData([createTestItem()]));

      expect(extractTexts(slides[0] ?? "").some((t) => t.includes(" / "))).toBeFalsy();
    });

    it("2 枚以上のときは全スライドにページ番号を出す", async () => {
      const items = [
        createTestItem({ id: "a", order: 0 }),
        createTestItem({ id: "b", order: 1 }),
      ];
      const { slides } = await generateAndExtract(
        createData(items, { checkTable: "weekly" })
      );

      expect(slides).toHaveLength(3);
      expect(extractTexts(slides[0] ?? "")).toContain("1 / 3");
      expect(extractTexts(slides[1] ?? "")).toContain("2 / 3");
      expect(extractTexts(slides[2] ?? "")).toContain("3 / 3");
    });
  });

  describe("テキストの書式", () => {
    it("全テキストに ja-JP と游ゴシックを付け、説明・注意点は pt 固定の行間にする", async () => {
      const item = createTestItem({
        description: "背筋を伸ばして座ります。",
        dosages: { reps: "10回", sets: "3セット", frequency: "1日2回" },
        precautions: [{ id: "p1", value: "痛みが出たら中止" }],
      });
      const { slides } = await generateAndExtract(
        createData([item], {
          showCardNumbers: true,
          header: { showPatientNameBox: true, dateMode: "printed" },
        })
      );
      const xml = slides[0] ?? "";

      const runProps = Array.from(xml.matchAll(/<a:rPr [^>]*>/g), (m) => m[0]);
      expect(runProps.length).toBeGreaterThan(0);
      expect(runProps.every((prop) => prop.includes('lang="ja-JP"'))).toBeTruthy();
      const typefaces = Array.from(
        xml.matchAll(/<a:latin typeface="([^"]+)"/g),
        (m) => m[1]
      );
      expect(typefaces.length).toBeGreaterThan(0);
      expect(typefaces.every((face) => face === "Yu Gothic")).toBeTruthy();
      // 説明 14pt × 1.4 = 19.6pt、注意点 13pt × 1.3 = 16.9pt
      expect(xml).toContain('<a:spcPts val="1960"/>');
      expect(xml).toContain('<a:spcPts val="1690"/>');
    });

    it("説明 200 文字を切り詰めずに出し、注意点は 1 件ずつ別の段落にする", async () => {
      const description = "ゆっくり膝を伸ばして5秒止めます。".repeat(12).slice(0, 200);
      const precautionValues = Array.from(
        { length: 5 },
        (_, index) =>
          `${String(index + 1)}件目：痛みやしびれが出たときはすぐに中止し、無理をせず担当のセラピストに相談しましょう。`.slice(0, 50)
      );
      const item = createTestItem({
        description,
        precautions: precautionValues.map((value, index) => ({
          id: `p${String(index)}`,
          value,
        })),
      });
      const { slides } = await generateAndExtract(createData([item]));
      const xml = slides[0] ?? "";

      expect(extractTexts(xml)).toContain(description);
      expect(xml).not.toContain("…");
      const precautionParagraphs = extractParagraphs(xml).filter((p) =>
        p.includes("• ")
      );
      expect(precautionParagraphs).toHaveLength(5);
      precautionParagraphs.forEach((paragraph, index) => {
        expect(extractTexts(paragraph)).toEqual([
          `• ${precautionValues[index] ?? ""}`,
        ]);
      });
    });

    it("注意点の中に改行があっても、項目間の余白（spcBef）は各項目の先頭行だけに付ける", async () => {
      const item = createTestItem({
        precautions: [
          { id: "p1", value: "1件目" },
          { id: "p2", value: "2件目1行目\n2件目2行目" },
        ],
      });
      const { slides } = await generateAndExtract(createData([item]));
      const paragraphs = extractParagraphs(slides[0] ?? "");
      const secondHead = paragraphs.find((p) => p.includes("2件目1行目"));
      const secondTail = paragraphs.find((p) => p.includes("2件目2行目"));

      expect(secondHead).toContain('<a:spcBef><a:spcPts val="200"/></a:spcBef>');
      expect(secondTail).not.toContain("<a:spcBef>");
    });
  });

  describe("カードごとの文字の見た目", () => {
    /** 指定した文字列を含む段落の、文字の書式（a:rPr）を取り出す */
    const getRunProps = (xml: string, text: string) =>
      /<a:rPr [^>]*>/.exec(
        extractParagraphs(xml).find((p) => p.includes(text)) ?? ""
      )?.[0] ?? "";
    const item = createTestItem({
      description: "背筋を伸ばして座ります。",
      precautions: [{ id: "p1", value: "痛みが出たら中止" }],
    });

    it("選んだサイズと太字を説明・注意点に反映する", async () => {
      const { slides } = await generateAndExtract(
        createData([
          {
            ...item,
            textStyle: {
              descriptionSize: "xlarge",
              descriptionBold: true,
              precautionSize: "large",
              precautionBold: true,
            },
          },
        ])
      );
      const xml = slides[0] ?? "";

      // 14pt × 1.5 = 21pt、13pt × 1.25 = 16.25pt
      const description = getRunProps(xml, "背筋を伸ばして");
      expect(description).toContain('sz="2100"');
      expect(description).toContain('b="1"');
      const precaution = getRunProps(xml, "痛みが出たら中止");
      expect(precaution).toMatch(/sz="162[05]"/);
      expect(precaution).toContain('b="1"');
    });

    it("未設定のカードは従来のサイズのまま、太字の指定を付けない", async () => {
      const { slides } = await generateAndExtract(createData([item]));
      const xml = slides[0] ?? "";

      const description = getRunProps(xml, "背筋を伸ばして");
      expect(description).toContain('sz="1400"');
      expect(description).not.toContain("b=");
      const precaution = getRunProps(xml, "痛みが出たら中止");
      expect(precaution).toContain('sz="1300"');
      expect(precaution).not.toContain("b=");
    });
  });

  describe("文中の **太字**", () => {
    /** 段落の中の run を、文字列と太さの組にして取り出す */
    const getRuns = (paragraph: string) =>
      Array.from(
        paragraph.matchAll(/<a:r><a:rPr ([^>]*)>[\s\S]*?<a:t>([^<]*)<\/a:t>/g),
        (m) => [m[2], m[1]?.includes('b="1"')]
      );
    /** 指定した文字列を含む段落の run */
    const findRuns = (xml: string, text: string) =>
      getRuns(extractParagraphs(xml).find((p) => p.includes(text)) ?? "");

    const markupItem = createTestItem({
      description: "膝を**ゆっくり**曲げる",
      precautions: [
        { id: "p1", value: "**痛み**が出たら中止" },
        { id: "p2", value: "無理を**しない**" },
      ],
    });

    it("記号を外し、囲んだ部分だけを太字の run にする", async () => {
      const { slides } = await generateAndExtract(createData([markupItem]));
      const xml = slides[0] ?? "";

      expect(findRuns(xml, "ゆっくり")).toEqual([
        ["膝を", false],
        ["ゆっくり", true],
        ["曲げる", false],
      ]);
      expect(findRuns(xml, "痛み")).toEqual([
        ["• ", false],
        ["痛み", true],
        ["が出たら中止", false],
      ]);
      expect(xml).not.toContain("**");
    });

    it("カード全体が太字なら、記号を外して 1 つの run にする", async () => {
      const { slides } = await generateAndExtract(
        createData([
          {
            ...markupItem,
            textStyle: { descriptionBold: true, precautionBold: true },
          },
        ])
      );
      const xml = slides[0] ?? "";

      expect(findRuns(xml, "ゆっくり")).toEqual([["膝をゆっくり曲げる", true]]);
      expect(findRuns(xml, "痛み")).toEqual([["• 痛みが出たら中止", true]]);
    });

    it("改行・空行・太字で始まる行があっても、記号なしのときと段落の数・区切りが変わらない", async () => {
      const lines = ["1行目を**強調**", "", "**2行目**と**3つ目**", "最後の行"];
      const item = createTestItem({
        description: lines.join("\n"),
        precautions: [
          { id: "p1", value: "注意1\r\n**続き**です" },
          { id: "p2", value: "**注意2**\n続き" },
        ],
      });
      const removeMarkup = (text: string) => text.replaceAll("**", "");
      const plainItem = createTestItem({
        description: removeMarkup(item.description),
        precautions: item.precautions?.map((p) => ({
          ...p,
          value: removeMarkup(p.value),
        })),
      });
      const { slides } = await generateAndExtract(
        createData([item, { ...plainItem, id: "plain", order: 1 }], {
          header: { showPatientNameBox: false, dateMode: "none" },
          showCardNumbers: false,
        })
      );
      const [markup, plain] = slides.map((xml) =>
        extractParagraphs(xml).map((p) => extractTexts(p).join(""))
      );

      expect(markup?.filter((text) => !text.includes(" / "))).toEqual(
        plain?.filter((text) => !text.includes(" / "))
      );
      expect(markup).toEqual(
        expect.arrayContaining([
          "1行目を強調",
          "2行目と3つ目",
          "最後の行",
          "• 注意1",
          "続きです",
          "• 注意2",
        ])
      );
    });

    it("注意点どうしの間隔は、2 件目の先頭行のすべての run に同じ値で付ける", async () => {
      const { slides } = await generateAndExtract(createData([markupItem]));
      const paragraph =
        extractParagraphs(slides[0] ?? "").find((p) => p.includes("しない")) ??
        "";

      const paragraphProps = Array.from(
        paragraph.matchAll(/<a:pPr[\s\S]*?<\/a:pPr>/g),
        (m) => m[0]
      );
      expect(new Set(paragraphProps).size).toBe(1);
      expect(paragraphProps[0]).toContain(
        '<a:spcBef><a:spcPts val="200"/></a:spcBef>'
      );
    });
  });

  describe("カードの中身", () => {
    it("用量（カスタムラベル）・カード番号バッジ・ヘッダーを出す", async () => {
      const item = createTestItem({
        title: "スクワット",
        dosages: { reps: "10回", sets: "3セット", frequency: "1日2回" },
      });
      const { slides } = await generateAndExtract(
        createData([item], {
          showCardNumbers: true,
          dosageLabels: { reps: "回数", sets: "セット数", frequency: "ペース" },
          header: { showPatientNameBox: true, dateMode: "printed" },
        })
      );
      const xml = slides[0] ?? "";
      const texts = extractTexts(xml);

      expect(texts).toEqual(
        expect.arrayContaining([
          "腰痛予防の体操",
          "日付:",
          "2026年11月28日",
          "氏名:",
          "1",
          "スクワット",
          "10回",
          "3セット",
          "1日2回",
          "回数",
          "セット数",
          "ペース",
        ])
      );
      // カード番号バッジは円の図形内テキスト
      expect(xml).toContain('prst="ellipse"');
    });

    it("カード番号を出さない設定ではバッジを作らない", async () => {
      const { slides } = await generateAndExtract(
        createData([createTestItem()], { showCardNumbers: false })
      );

      expect(slides[0]).not.toContain('prst="ellipse"');
    });

    it("日付欄を記入欄にすると空枠を置き、出力日は印字しない", async () => {
      const { slides } = await generateAndExtract(
        createData([createTestItem()], {
          header: { showPatientNameBox: false, dateMode: "blank" },
        })
      );
      const texts = extractTexts(slides[0] ?? "");

      expect(texts).toContain("日付:");
      expect(texts).not.toContain("2026年11月28日");
      expect(texts).not.toContain("氏名:");
    });

    it("カードの外枠の角丸（adj）を半径 8pt 相当の値にする", async () => {
      const { slides } = await generateAndExtract(createData([createTestItem()]));
      const adjValues = Array.from(
        (slides[0] ?? "").matchAll(/<a:gd name="adj" fmla="val (\d+)"\/>/g),
        (m) => Number(m[1])
      );

      // 8pt ÷ カードの高さ 460.28pt × 100000 ≒ 1738
      expect(adjValues.some((value) => Math.abs(value - 1738) <= 2)).toBeTruthy();
    });

    it("空白のみの運動名は「無題の運動」として表示する", async () => {
      const { slides } = await generateAndExtract(
        createData([createTestItem({ title: "   " })])
      );

      expect(extractTexts(slides[0] ?? "")).toContain("無題の運動");
    });

    it("画像は ppt/media に格納し（PNG・JPEG 両対応）、画像なしのカードもエラーなく作る", async () => {
      const items = [
        createTestItem({ id: "a", order: 0, imageSource: "img1" }),
        createTestItem({ id: "b", order: 1, imageSource: "img2" }),
        createTestItem({ id: "c", order: 2, imageSource: "" }),
        createTestItem({ id: "d", order: 3, imageSource: "missing" }),
      ];
      const { zip, slides } = await generateAndExtract(
        createData(items, {}, { img1: PNG_IMAGE, img2: JPEG_IMAGE })
      );

      const mediaFiles = Object.values(zip.files).filter(
        (file) => file.name.startsWith("ppt/media/") && !file.dir
      );
      expect(mediaFiles).toHaveLength(2);
      expect(mediaFiles.some((file) => file.name.endsWith(".png"))).toBeTruthy();
      expect(mediaFiles.some((file) => file.name.endsWith(".jpeg"))).toBeTruthy();
      expect(countMatches(slides[0] ?? "", /<p:pic>/g)).toBe(1);
      expect(countMatches(slides[1] ?? "", /<p:pic>/g)).toBe(1);
      expect(countMatches(slides[2] ?? "", /<p:pic>/g)).toBe(0);
      expect(countMatches(slides[3] ?? "", /<p:pic>/g)).toBe(0);
    });

    it("画像は縦横比を保って枠の中央に置く", async () => {
      const wideImage: PptxImageAsset = { ...PNG_IMAGE, width: 1600, height: 900 };
      const { slides } = await generateAndExtract(
        createData(
          [createTestItem({ imageSource: "wide" })],
          {},
          { wide: wideImage }
        )
      );
      const pic = /<p:pic>[\s\S]*?<\/p:pic>/.exec(slides[0] ?? "")?.[0] ?? "";
      const ext = /<a:ext cx="(\d+)" cy="(\d+)"\/>/.exec(pic);

      expect(ext).not.toBeNull();
      expect(Number(ext?.[1]) / Number(ext?.[2])).toBeCloseTo(16 / 9, 2);
    });

    it("カラーと白黒で背景色・枠線の色を切り替える", async () => {
      const item = createTestItem({
        precautions: [{ id: "p1", value: "無理をしない" }],
      });
      const { slides: colorSlides } = await generateAndExtract(
        createData([item], { printColorMode: "color", themeColor: "#3b82f6" })
      );
      const { slides: monoSlides } = await generateAndExtract(
        createData([item], { printColorMode: "monochrome", themeColor: "#3b82f6" })
      );
      const colorXml = colorSlides[0] ?? "";
      const monoXml = monoSlides[0] ?? "";

      expect(colorXml).toMatch(/<p:bg>[\s\S]*?srgbClr val="F8FAFC"/);
      expect(monoXml).toMatch(/<p:bg>[\s\S]*?srgbClr val="FFFFFF"/);
      // カードの枠線：カラーはテーマカラー、白黒は濃いグレー
      expect(colorXml).toContain('<a:srgbClr val="3B82F6"');
      expect(monoXml).not.toContain('<a:srgbClr val="3B82F6"');
      expect(monoXml).toContain('<a:srgbClr val="64748B"');
      // 注意点：カラーはアンバーの塗り・内側余白 10pt（127000 EMU）、白黒は濃い枠線・内側余白 11pt（139700 EMU）
      expect(colorXml).toContain('<a:srgbClr val="FEF3C7"');
      expect(colorXml).toContain('lIns="127000"');
      expect(monoXml).toContain('<a:srgbClr val="334155"');
      expect(monoXml).toContain('lIns="139700"');
    });
  });

  describe("実施チェック表", () => {
    const items = [
      createTestItem({ id: "a", order: 0, title: "スクワット" }),
      createTestItem({ id: "b", order: 1, title: "" }),
    ];

    it("1週間の表はヘッダー付きの末尾スライドに、見出し・案内文と 8 列の表を置く", async () => {
      const { slides } = await generateAndExtract(
        createData(items, { checkTable: "weekly" })
      );
      const xml = slides.at(-1) ?? "";
      const texts = extractTexts(xml);

      expect(slides).toHaveLength(3);
      expect(xml).toContain("<a:tbl>");
      expect(countMatches(xml, /<a:gridCol /g)).toBe(8);
      expect(texts).toEqual(
        expect.arrayContaining([
          "腰痛予防の体操",
          "自主トレ実施チェック表（1週間）",
          "  実施した日に○をつけましょう",
          "運動",
          "月",
          "日",
          "スクワット",
          "無題の運動",
        ])
      );
      // 表のセルにも ja-JP を付ける
      const tableRunProps = Array.from(
        (/<a:tbl>[\s\S]*<\/a:tbl>/.exec(xml)?.[0] ?? "").matchAll(/<a:rPr [^>]*>/g),
        (m) => m[0]
      );
      expect(tableRunProps.length).toBeGreaterThan(0);
      expect(tableRunProps.every((prop) => prop.includes('lang="ja-JP"'))).toBeTruthy();
    });

    it("1か月の表はヘッダーなしの末尾スライドに 32 列で置き、日付のセルの余白を 1pt に抑える", async () => {
      const { slides } = await generateAndExtract(
        createData(items, {
          checkTable: "monthly",
          header: { showPatientNameBox: true, dateMode: "none" },
        })
      );
      const xml = slides.at(-1) ?? "";
      const texts = extractTexts(xml);

      expect(slides).toHaveLength(3);
      expect(countMatches(xml, /<a:gridCol /g)).toBe(32);
      expect(texts).toContain("自主トレ実施チェック表（　　月）");
      expect(texts).toContain("31");
      expect(texts).not.toContain("氏名:");
      // 1pt = 12700 EMU（「31」が 2 行に折り返さないよう狭くする）
      const dayCell = /<a:tc>(?:(?!<\/a:tc>)[\s\S])*<a:t>31<\/a:t>[\s\S]*?<a:tcPr([^>]*)>/.exec(xml);
      expect(dayCell?.[1]).toContain('marL="12700"');
      expect(dayCell?.[1]).toContain('marR="12700"');
      // 運動名のセルは左右 4pt = 50800 EMU
      const nameCell = /<a:t>スクワット<\/a:t>[\s\S]*?<a:tcPr([^>]*)>/.exec(xml);
      expect(nameCell?.[1]).toContain('marL="50800"');
      // チェック欄の空セルは 9pt・中央揃え・ja-JP（PowerPoint 上で「○」を打ちやすい書式）
      const emptyCells = Array.from(
        xml.matchAll(/<a:tc>(?:(?!<a:t>)[\s\S])*?<\/a:tc>/g),
        (m) => m[0]
      );
      expect(emptyCells.length).toBeGreaterThan(0);
      expect(
        emptyCells.every(
          (cell) =>
            cell.includes('algn="ctr"') &&
            cell.includes('lang="ja-JP"') &&
            cell.includes('sz="900"')
        )
      ).toBeTruthy();
    });

    it("チェック表の見出し行はカラーで薄グレー、白黒で白背景にする", async () => {
      const { slides: colorSlides } = await generateAndExtract(
        createData(items, { checkTable: "weekly", printColorMode: "color" })
      );
      const { slides: monoSlides } = await generateAndExtract(
        createData(items, { checkTable: "weekly", printColorMode: "monochrome" })
      );

      expect(colorSlides.at(-1)).toContain('<a:srgbClr val="F1F5F9"/>');
      expect(monoSlides.at(-1)).not.toContain('<a:srgbClr val="F1F5F9"/>');
    });
  });
});
