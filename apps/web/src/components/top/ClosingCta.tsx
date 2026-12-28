import { CreateSheetButton } from "./CreateSheetButton";

/**
 * ページの最後の作成ボタン（黒い帯）
 */
export function ClosingCta() {
  return (
    <section className="flex flex-col gap-x-12 gap-y-5.5 bg-foreground px-page py-[clamp(44px,5vw,72px)] text-white lg:flex-row lg:items-center lg:justify-between">
      <h2 className="text-center lg:text-left text-[clamp(30px,3.7vw,54px)] leading-[1.3] font-bold tracking-[-0.02em]">
        次の1枚から、
        <span className="inline-block">試してみてください。</span>
      </h2>
      <CreateSheetButton />
    </section>
  );
}
