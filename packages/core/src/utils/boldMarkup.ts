/**
 * 説明・注意点の文中の `**太字**` 記法
 *
 * 切り詰めや行数の見積もりは単純な文字列を前提にしているため、先に記号を外して太字の範囲だけを覚えておき、
 * 表示する文字列が決まったあとで範囲を合わせ直す（parseBoldMarkup → 切り詰め・改行の挿入 → toBoldSegments）。
 */

/** 太字かどうかが同じ文字のまとまり */
export type TextSegment = {
  /** 文字列 */
  text: string;
  /** 太字か */
  bold: boolean;
};

/** 記号を外した文章の中の、太字の範囲 */
export type BoldRange = {
  /** 開始位置 */
  start: number;
  /** 終了位置（最後の文字の次） */
  end: number;
};

/** 太字の部分を囲む記号 */
const BOLD_MARKER = "**";

/** 太字の部分（改行をまたぐもの・中身が空のもの・閉じていないものは対象外） */
const BOLD_PATTERN = /\*\*([^*\r\n]+)\*\*/g;

/**
 * `**` の記号を外した文章と、太字の範囲を求める
 *
 * @remarks
 * 結果をもう一度渡すと、文字として残した `*` まで記号とみなすことがある。必ず元の文章に 1 回だけ使う
 *
 * @param source - 記号付きの文章
 * @returns 記号を外した文章と、その中の太字の範囲
 */
export function parseBoldMarkup(source: string): {
  text: string;
  boldRanges: BoldRange[];
} {
  const boldRanges: BoldRange[] = [];
  let text = "";
  let sourceIndex = 0;
  for (const match of source.matchAll(BOLD_PATTERN)) {
    text += source.slice(sourceIndex, match.index);
    const start = text.length;
    text += match[1] ?? "";
    boldRanges.push({ start, end: text.length });
    sourceIndex = match.index + match[0].length;
  }
  return { text: text + source.slice(sourceIndex), boldRanges };
}

/**
 * 切り詰め・改行の挿入をした後の文章を、太字の範囲に沿って分ける
 *
 * @remarks
 * 2 つの文章を先頭から照らし合わせる。表示する文章にだけある文字は次のように扱う。
 * - 長い半角語を折り返すための改行（breakPdfOverflowWords）: 元の文章の位置を進めない
 * - 切り詰めで末尾に付いた「…」: 直前の文字と同じ太さにする
 *
 * @param plainText - 記号を外した文章（parseBoldMarkup の text）
 * @param displayedText - 表示する文章（plainText を切り詰め、改行を挿入したもの）
 * @param boldRanges - plainText の中の太字の範囲
 * @returns 太さごとに分けた文章（太字の範囲がなければ全体で 1 つ）
 */
export function toBoldSegments(
  plainText: string,
  displayedText: string,
  boldRanges: BoldRange[]
): TextSegment[] {
  if (boldRanges.length === 0) return [{ text: displayedText, bold: false }];

  const segments: TextSegment[] = [];
  // 切り詰めなくても末尾の空白は落ちることがあるため、続きがあるかは空白を除いた最後の文字で判断する
  const lastPlainIndex = plainText.trimEnd().length - 1;
  let plainIndex = 0;
  let isBold = false;
  // 太字の範囲と同じ UTF-16 の位置で照らし合わせる
  for (let i = 0; i < displayedText.length; i += 1) {
    const char = displayedText.charAt(i);
    // 元の文章に続きがあるのに「…」で終わるなら、切り詰めで付いた「…」（同じ位置に元からの「…」があっても区別する）
    const isAddedEllipsis =
      char === "…" &&
      i === displayedText.length - 1 &&
      plainIndex < lastPlainIndex;
    if (!isAddedEllipsis && char === plainText.charAt(plainIndex)) {
      const position = plainIndex;
      isBold = boldRanges.some(
        ({ start, end }) => start <= position && position < end
      );
      plainIndex += 1;
    }
    const last = segments.at(-1);
    if (last?.bold === isBold) {
      last.text += char;
    } else {
      segments.push({ text: char, bold: isBold });
    }
  }
  return segments;
}

/**
 * 入力欄の選択範囲の太字を切り替えた結果
 */
export type BoldMarkupToggleResult = {
  /** 切り替えた後の文章 */
  value: string;
  /** 切り替えた後も同じ文字を選ぶための、選択範囲の開始位置 */
  selectionStart: number;
  /** 切り替えた後も同じ文字を選ぶための、選択範囲の終了位置 */
  selectionEnd: number;
};

/**
 * 選択範囲を `**` で囲む。すでに太字の部分の中を選んでいれば、その部分の記号を外す
 *
 * @remarks
 * 記号を外す操作は文字数が減るだけなので、文字数が上限いっぱいでも行える。
 * 囲んでも太字にならない選択（改行や `*` を含むなど）では、記号が文字として残らないよう何もしない
 *
 * @param source - 記号付きの文章
 * @param selectionStart - 選択範囲の開始位置
 * @param selectionEnd - 選択範囲の終了位置
 * @param maxLength - 最大文字数（記号も数える）
 * @returns 切り替えた結果（選択がない・囲めないときは null）
 */
export function toggleBoldMarkup(
  source: string,
  selectionStart: number,
  selectionEnd: number,
  maxLength: number
): BoldMarkupToggleResult | null {
  if (selectionStart >= selectionEnd) return null;

  const markerLength = BOLD_MARKER.length;
  for (const match of source.matchAll(BOLD_PATTERN)) {
    const start = match.index;
    const end = start + match[0].length;
    if (start <= selectionStart && selectionEnd <= end) {
      const content = match[1] ?? "";
      return {
        value: source.slice(0, start) + content + source.slice(end),
        selectionStart: start,
        selectionEnd: start + content.length,
      };
    }
  }

  const value = [
    source.slice(0, selectionStart),
    source.slice(selectionStart, selectionEnd),
    source.slice(selectionEnd),
  ].join(BOLD_MARKER);
  const becomesBold = Array.from(value.matchAll(BOLD_PATTERN)).some(
    (match) =>
      match.index === selectionStart &&
      match[0].length === selectionEnd - selectionStart + markerLength * 2
  );
  if (!becomesBold || value.length > maxLength) return null;
  return {
    value,
    selectionStart: selectionStart + markerLength,
    selectionEnd: selectionEnd + markerLength,
  };
}
