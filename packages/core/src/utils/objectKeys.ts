/**
 * オブジェクトのキーを、キーの型を保ったまま取り出す
 *
 * `Object.keys()` は `string[]` を返すため、型アサーションなしではキーとして使えない。
 *
 * @param object - キーを取り出すプレーンなオブジェクト
 */
export function objectKeys<T extends object>(
  object: T
): Extract<keyof T, string>[] {
  const keys: Extract<keyof T, string>[] = [];
  for (const key in object) {
    keys.push(key);
  }
  return keys;
}
