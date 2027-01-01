/**
 * 空文字なら既定値を返す
 *
 * @param text - 判定する文字列（空白も空とみなす場合は、呼び出し側で trim しておく）
 * @param defaultText - 空文字のときに使う値
 */
export function defaultIfEmpty(text: string, defaultText: string): string {
  return text === "" ? defaultText : text;
}
