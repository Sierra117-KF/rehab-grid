import type { PdfMarkupText } from "@rehab-grid/core/lib/pdf/metrics";
import { toBoldSegments } from "@rehab-grid/core/utils/boldMarkup";

/**
 * BoldMarkupText コンポーネントの Props
 */
type BoldMarkupTextProps = {
  /** `**太字**` の記号を外した元の文章と太字の範囲 */
  markup: PdfMarkupText;
  /** 表示する文章（PDF と同じ位置で切り詰めたもの） */
  displayedText: string;
};

/**
 * 切り詰めた説明・注意点を、文中の太字の部分だけ `<strong>` にして表示する
 */
export function BoldMarkupText({ markup, displayedText }: BoldMarkupTextProps) {
  const segments = toBoldSegments(
    markup.text,
    displayedText,
    markup.boldRanges
  );
  return segments.map(({ text, bold }, index) => {
    if (!bold) return text;
    // 同じ文字列の太字が複数あっても区別できるよう、文章の中の位置を key にする
    const position = segments
      .slice(0, index)
      .reduce((sum, segment) => sum + segment.text.length, 0);
    return <strong key={position}>{text}</strong>;
  });
}
