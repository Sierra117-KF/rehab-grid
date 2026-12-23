/**
 * クラスで決まる基準の文字サイズに、カードごとの倍率を掛けるスタイルを作る
 *
 * @remarks
 * em は親の文字サイズが基準になる。同じ要素に付けるとクラスのサイズが無視されるため、
 * 基準サイズのクラスは親要素に付け、このスタイルは子要素に付ける
 *
 * @param scale - 文字サイズの倍率（CARD_TEXT_SCALES）
 * @returns 文字サイズのスタイル（標準サイズなら undefined）
 */
export function getTextScaleStyle(
  scale: number
): React.CSSProperties | undefined {
  return scale === 1 ? undefined : { fontSize: `${String(scale)}em` };
}
