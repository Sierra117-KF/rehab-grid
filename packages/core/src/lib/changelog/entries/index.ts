/**
 * 更新エントリのバレルエクスポート
 *
 * @remarks
 * 新しいエントリを追加する際は:
 * 1. このディレクトリにバージョン名のファイルを作成（例: v0.2.0.ts）
 * 2. template.ts を参考にエントリを定義
 * 3. このファイルでインポート＆配列の末尾に追加
 */
import type { ChangelogEntry } from "@rehab-grid/core/types";

import { entryV100 } from "./v1.0.0";
import { entryV110 } from "./v1.1.0";
import { entryV120 } from "./v1.2.0";
import { entryV130 } from "./v1.3.0";
import { entryV131 } from "./v1.3.1";
import { entryV132 } from "./v1.3.2";
import { entryV133 } from "./v1.3.3";
import { entryV140 } from "./v1.4.0";
import { entryV150 } from "./v1.5.0";
import { entryV160 } from "./v1.6.0";
import { entryV170 } from "./v1.7.0";
import { entryV180 } from "./v1.8.0";
import { entryV181 } from "./v1.8.1";
import { entryV190 } from "./v1.9.0";
import { entryV1100 } from "./v1.10.0";
import { entryV1101 } from "./v1.10.1";
import { entryV1102 } from "./v1.10.2";
import { entryV1103 } from "./v1.10.3";
import { entryV1110 } from "./v1.11.0";
import { entryV1111 } from "./v1.11.1";
import { entryV1120 } from "./v1.12.0";
import { entryV1121 } from "./v1.12.1";
import { entryV1130 } from "./v1.13.0";

/**
 * すべての更新エントリ（古い順）
 *
 * @remarks
 * 新しいエントリは配列の末尾に追加すること。
 * 表示時は getRecentEntries() が日付順にソートするため、
 * ここでの順序は問わない。
 */
// prettier-ignore
export const entries: ChangelogEntry[] = [
  entryV100,
  entryV110,
  entryV120,
  entryV130,
  entryV131,
  entryV132,
  entryV133,
  entryV140,
  entryV150,
  entryV160,
  entryV170,
  entryV180,
  entryV181,
  entryV190,
  entryV1100,
  entryV1101,
  entryV1102,
  entryV1103,
  entryV1110,
  entryV1111,
  entryV1120,
  entryV1121,
  entryV1130,
];
