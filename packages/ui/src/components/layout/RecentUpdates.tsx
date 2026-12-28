import {
  formatDate,
  getRecentEntries,
  getTotalItemCount,
} from "@rehab-grid/core/lib/changelog";
import { RECENT_ENTRIES_COUNT } from "@rehab-grid/core/lib/constants";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

/**
 * トップページ用の最新更新情報セクション
 *
 * @remarks
 * - 最新3件の更新情報を表示
 * - 外側の余白と幅は、置く側（トップページ）が決める
 * - エントリが0件の場合はnullを返す（何も表示しない）
 */
export function RecentUpdates() {
  const recentEntries = getRecentEntries(RECENT_ENTRIES_COUNT);

  // エントリがない場合は何も表示しない
  if (recentEntries.length === 0) {
    return null;
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-[clamp(24px,2.4vw,34px)] leading-[1.3] font-bold tracking-[-0.02em]">
          更新履歴
        </h2>
        <Link
          href="/changelog"
          className="flex items-center gap-1.5 text-sm font-bold text-blue-700 underline decoration-blue-700/40 underline-offset-6 hover:decoration-current"
        >
          すべて見る
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <ul>
        {recentEntries.map((entry) => (
          <li
            key={entry.version}
            className="border-t border-border py-3.5 text-[15px] leading-[1.7]"
          >
            <p className="flex flex-wrap gap-x-3 text-muted-foreground">
              <span className="font-bold text-foreground">{entry.version}</span>
              <time dateTime={entry.date}>{formatDate(entry.date)}</time>
              <span>{getTotalItemCount(entry)} 件の変更</span>
            </p>
            <h3>{entry.title}</h3>
          </li>
        ))}
      </ul>
    </section>
  );
}
