/**
 * Windows 版の案内（PC のみ表示）
 */
export function WindowsDownload() {
  return (
    <div className="mt-8.5 hidden rounded-xl bg-background p-6 desktop:block">
      <h3 className="text-lg font-bold">Windows版もあります</h3>
      <p className="mt-1 leading-[1.8]">
        ブラウザを開かずに、
        <span className="inline-block whitespace-nowrap">
          デスクトップから起動できます。
        </span>
      </p>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 leading-[1.8]">
        <p>Windows 10/11（64bit）対応。</p>
        {/* 最新リリースのページを指し、リリースごとの更新を不要にする */}
        <a
          href="https://github.com/Sierra117-KF/rehab-grid/releases/latest"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-blue-700 underline decoration-blue-700/40 underline-offset-6 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground"
        >
          ダウンロード
        </a>
      </div>
    </div>
  );
}
