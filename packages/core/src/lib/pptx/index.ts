/**
 * PowerPoint（.pptx）スライドの生成
 *
 * PptxGenJS は generatePptx の中で動的に読み込むため、ここを import しても初期表示のバンドルには含まれない。
 * `@rehab-grid/core/lib/pptx` で読み込む。
 */

export { generatePptx } from "./document";
