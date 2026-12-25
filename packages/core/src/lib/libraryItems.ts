/**
 * 指導箋・マイテンプレート・マイ運動が持つカードの列挙
 */

import { type EditorItem, type ProjectFile } from "@rehab-grid/core/types";

/**
 * カードを持つデータの一覧（DB のレコード・バックアップのマニフェストの両方を受け取れる形）
 *
 * @remarks
 * カードを持つテーブルを増やすときは必須のキーを足す。呼び出し側がすべて型エラーになり、漏れを防げる
 */
type LibraryItemSource = {
  /** 指導箋 */
  projects: readonly { data: Pick<ProjectFile, "items"> }[];
  /** マイテンプレート */
  userTemplates: readonly { data: Pick<ProjectFile, "items"> }[];
  /** マイ運動 */
  exerciseCards: readonly { item: EditorItem }[];
};

/**
 * 指導箋・マイテンプレート・マイ運動のカードをすべて集める
 *
 * @param source - カードを持つデータの一覧
 * @returns すべてのカード
 */
export function collectLibraryItems(source: LibraryItemSource): EditorItem[] {
  return [
    ...source.projects.flatMap((entry) => entry.data.items),
    ...source.userTemplates.flatMap((entry) => entry.data.items),
    ...source.exerciseCards.map((entry) => entry.item),
  ];
}
