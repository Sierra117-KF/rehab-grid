import Image from "next/image";

/**
 * データが端末の外に出ないことを伝える節
 */
export function LocalDataSection() {
  return (
    <section className="grid grid-cols-1 overflow-clip bg-primary-light lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-[6vw] lg:pr-[max(5vw,20px)]">
      <div className="px-[max(5vw,20px)] pt-16 lg:order-last lg:self-center lg:px-0 lg:py-[clamp(64px,7.5vw,108px)]">
        <h2 className="text-[clamp(33px,4.3vw,62px)] leading-tight font-bold tracking-[-0.02em]">
          <span className="block">データは、</span>
          <span className="inline-block whitespace-nowrap">この端末から</span>
          <span className="inline-block whitespace-nowrap">出ない。</span>
        </h2>
        <p className="mt-4.5 max-w-[34em] text-[clamp(17px,1.35vw,19px)] leading-[1.9] font-bold">
          <span className="block">
            画像も文章も、
            <span className="inline-block whitespace-nowrap">
              外部のサーバーには送りません。
            </span>
          </span>
          <span className="block">
            保存先は、お使いのブラウザの中だけ。
          </span>
          <span className="block">
            ソースコードを公開しているので、
            <span className="inline-block whitespace-nowrap">
              誰でも確かめられます。
            </span>
          </span>
        </p>
      </div>
      <Image
        src="/images/top-page/halftone-standing.webp"
        alt="テーブルに手を添えて、片脚を横へ開く運動"
        width={1138}
        height={1276}
        className="mt-6 h-auto w-[88%] max-w-140 self-end lg:mt-[clamp(36px,4vw,60px)] lg:w-full"
      />
    </section>
  );
}
