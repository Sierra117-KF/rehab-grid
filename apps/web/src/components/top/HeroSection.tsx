import { CreateSheetButton } from "./CreateSheetButton";
import { LayoutPreview } from "./LayoutPreview";

/**
 * ヒーロー（見出し・説明・作成ボタンと、出来上がりの見本）
 */
export function HeroSection() {
  return (
    <section className="grid grid-cols-1 bg-background lg:min-h-[clamp(640px,100svh,920px)] lg:grid-cols-[max(24px,calc((100%-1104px)/2))_min(42%,30rem)_minmax(0,1fr)]">
      <div className="self-center px-5 pt-28 pb-10 text-center lg:col-start-2 lg:w-fit lg:px-0 lg:pt-21 lg:text-left">
        {/* PC では、文字の内側の余白のぶん左へ寄せ、下の文章と左端を揃えて見せる */}
        <h1 className="mx-auto w-max text-[clamp(60px,20vw,120px)] leading-[0.94] font-bold tracking-[-0.05em] lg:mx-0 lg:-ml-[0.06em] lg:text-[clamp(96px,10vw,140px)]">
          REHAB{" "}
          <span className="block text-right text-primary-vivid">GRID</span>
        </h1>
        <p className="mt-6 text-[clamp(19px,2vw,28px)] leading-relaxed font-bold">
          自主トレ指導箋の作成支援ツール
        </p>
        <p className="mt-1 mb-7 text-[17px] leading-[1.8] xl:text-lg xl:leading-[1.8]">
          <span className="block">
            画像を置けば、
            <span className="inline-block whitespace-nowrap">
              レイアウトも説明文もそろいます。
            </span>
          </span>
          <span className="block">無料、登録なし。</span>
        </p>
        <div className="lg:text-center">
          <CreateSheetButton />
        </div>
      </div>
      <LayoutPreview />
    </section>
  );
}
