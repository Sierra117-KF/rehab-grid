import { CreateSheetButton } from "./CreateSheetButton";
import { LayoutPreview } from "./LayoutPreview";

/**
 * ヒーロー（見出し・説明・作成ボタンと、出来上がりの見本）
 */
export function HeroSection() {
  return (
    <section className="grid grid-cols-1 bg-background lg:min-h-[clamp(640px,100svh,860px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
      <div className="self-center px-[max(5vw,20px)] pt-28 pb-10 lg:pt-21 lg:pr-[3vw]">
        <h1 className="w-max text-[clamp(60px,20vw,120px)] leading-[0.94] font-bold tracking-[-0.05em] lg:text-[clamp(56px,7.6vw,118px)]">
          REHAB{" "}
          <span className="block text-right text-primary">GRID</span>
        </h1>
        <p className="mt-6 text-[clamp(19px,1.6vw,23px)] leading-relaxed font-bold">
          自主トレ指導箋の作成支援ツール
        </p>
        <p className="mt-1 mb-7 text-[17px] leading-[1.8]">
          <span className="block">
            画像を置けば、
            <span className="inline-block whitespace-nowrap">
              レイアウトも説明文もそろいます。
            </span>
          </span>
          <span className="block">無料、登録なし。</span>
        </p>
        <CreateSheetButton />
      </div>
      <LayoutPreview />
    </section>
  );
}
