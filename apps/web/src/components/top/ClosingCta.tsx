import { CreateSheetButton } from "./CreateSheetButton";

/**
 * ページの最後の作成ボタン（黒い帯）
 */
export function ClosingCta() {
  return (
    <section className="bg-foreground px-[max(5vw,20px)] py-[clamp(44px,5vw,72px)] text-white">
      <h2 className="mb-5.5 text-[clamp(30px,3.7vw,54px)] leading-[1.3] font-bold tracking-[-0.02em]">
        次の1枚から、
        <span className="inline-block">試してみてください。</span>
      </h2>
      <CreateSheetButton />
    </section>
  );
}
