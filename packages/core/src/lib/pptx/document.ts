/**
 * PowerPoint（.pptx）ファイル全体の組み立て
 */

import {
  PDF_COLORS,
  PDF_TEXT_STYLE,
  PPTX_FONT_FAMILY,
  PPTX_MIME_TYPE,
  PPTX_SLIDE_SIZE_A4_LANDSCAPE,
} from "@rehab-grid/core/lib/constants";
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import {
  type PptxGenerationData,
  type PptxGenerationOptions,
} from "@rehab-grid/core/types";
import { formatPageNumber } from "@rehab-grid/core/utils/pdf";
import type PptxGenJS from "pptxgenjs";

import { addPptxCard } from "./card";
import { addPptxCheckTable } from "./checkTable";
import { addPptxHeader } from "./header";
import {
  computePptxSlideGeometry,
  type PptxSlideGeometry,
  ptToInches,
  toInchRect,
  toPptxHex,
} from "./layout";
import { PPTX_BASE_TEXT_OPTIONS } from "./text";

/**
 * ページ番号を追加する
 *
 * @param slide - スライド
 * @param geometry - スライドの座標
 * @param text - 「1 / 4」形式の文字列
 */
function addPageNumber(
  slide: PptxGenJS.Slide,
  geometry: PptxSlideGeometry,
  text: string
): void {
  slide.addText(text, {
    ...PPTX_BASE_TEXT_OPTIONS,
    ...toInchRect(geometry.footer),
    fontSize: PDF_TEXT_STYLE.footerSize,
    color: toPptxHex(PDF_COLORS.textSecondary),
    align: "center",
    valign: "middle",
    wrap: false,
  });
}

/**
 * PPTX 生成データから、スライド形式（1 スライド 1 運動）の PowerPoint ファイルを生成する
 *
 * レイアウトタイプ（grid1〜4・slide）に関わらず、PDF のスライド形式と同じページ構成にする。
 * - カード 1 枚につきヘッダー付きのスライドを 1 枚（カードがなければヘッダーだけのスライドを 1 枚）
 * - 実施チェック表は末尾に追加（1週間はヘッダー付き、1か月はヘッダーなし）
 * - 2 枚以上になるときは全スライドの下部中央にページ番号を置く
 *
 * PptxGenJS は初期表示のバンドルに含めないよう、呼び出し時に動的に読み込む。
 * 画像は data URL で埋め込み、外部への通信は発生しない。
 *
 * @param data - PPTX 生成に必要なデータ（メタ情報・設定・アイテム・画像）
 * @param options - スライドサイズ（省略時は A4 横）・出力日（省略時は現在）
 * @returns PPTX ファイルの Blob
 */
export async function generatePptx(
  data: PptxGenerationData,
  options: PptxGenerationOptions = {}
): Promise<Blob> {
  const { default: PptxGenJSClass } = await import("pptxgenjs");
  const slideSize = options.slideSize ?? PPTX_SLIDE_SIZE_A4_LANDSCAPE;
  const outputDate = options.outputDate ?? new Date();
  const settings = resolveProjectSettings(data.settings);
  const { printColorMode, checkTable } = settings;
  const sortedItems = [...data.items].sort((a, b) => a.order - b.order);
  const geometry = computePptxSlideGeometry(slideSize);

  const pres = new PptxGenJSClass();
  pres.defineLayout({
    name: slideSize.name,
    width: ptToInches(slideSize.widthPt),
    height: ptToInches(slideSize.heightPt),
  });
  pres.layout = slideSize.name;
  // PowerPoint 上で後から追加したテキストボックスも游ゴシックになるようにする
  pres.theme = {
    headFontFace: PPTX_FONT_FAMILY,
    bodyFontFace: PPTX_FONT_FAMILY,
  };
  pres.title = data.meta.title;

  const background = {
    color: toPptxHex(
      printColorMode === "monochrome"
        ? PDF_COLORS.monochromeSlideBackground
        : PDF_COLORS.slideBackground
    ),
  };
  const slides: PptxGenJS.Slide[] = [];
  const addSlide = (): PptxGenJS.Slide => {
    const slide = pres.addSlide();
    slide.background = background;
    slides.push(slide);
    return slide;
  };
  const addSlideWithHeader = (): PptxGenJS.Slide => {
    const slide = addSlide();
    addPptxHeader(slide, geometry, data.meta.title, settings.header, outputDate);
    return slide;
  };

  // カード番号は並び順の連番にする（インポートしたデータの order が飛んでいても 1 から振る）
  sortedItems.forEach((item, index) => {
    addPptxCard(
      addSlideWithHeader(),
      geometry,
      item,
      item.imageSource ? data.images[item.imageSource] : undefined,
      settings,
      index + 1
    );
  });
  if (slides.length === 0) {
    addSlideWithHeader();
  }

  if (checkTable === "weekly") {
    addPptxCheckTable(
      addSlideWithHeader(),
      geometry,
      sortedItems,
      "weekly",
      printColorMode
    );
  } else if (checkTable === "monthly") {
    addPptxCheckTable(
      addSlide(),
      geometry,
      sortedItems,
      "monthly",
      printColorMode
    );
  }

  if (slides.length > 1) {
    slides.forEach((slide, index) => {
      addPageNumber(
        slide,
        geometry,
        formatPageNumber(index + 1, slides.length)
      );
    });
  }

  const output = await pres.write({ outputType: "blob" });
  if (!(output instanceof Blob)) {
    throw new Error("PowerPoint ファイルの生成結果が Blob ではありません");
  }
  return new Blob([output], { type: PPTX_MIME_TYPE });
}
