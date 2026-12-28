"use client";

import { TEMPLATE_LOAD_ERROR } from "@rehab-grid/core/lib/constants";
import { useModalStore } from "@rehab-grid/core/lib/store/useModalStore";
import { getTemplateById } from "@rehab-grid/core/lib/templates";
import { cn } from "@rehab-grid/core/lib/utils";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { openTemplateInEditor } from "./openTemplateInEditor";

/**
 * 棚に並べる代表のテンプレート（表示順。縦の紙 4 枚の後に、横の紙 2 枚を 1 列に重ねる）
 *
 * @remarks
 * すべて TEMPLATES に存在することをテストで確かめている
 */
export const SHELF_TEMPLATES = [
  { id: "knee-osteoarthritis", isLandscape: false },
  { id: "low-back-pain", isLandscape: false },
  { id: "frozen-shoulder", isLandscape: false },
  { id: "seated-in-a-chair-for-stroke", isLandscape: false },
  { id: "fall-prevention-locomo", isLandscape: true },
  { id: "swallowing", isLandscape: true },
] as const;

/**
 * 代表のテンプレートの棚（押すと、新しい指導箋として編集画面で開く）
 */
export function TemplateShelf() {
  const router = useRouter();
  const tryNavigateToEditor = useModalStore(
    (state) => state.tryNavigateToEditor
  );
  const setTemplateSelectOpen = useModalStore(
    (state) => state.setTemplateSelectOpen
  );
  const [openingTemplateId, setOpeningTemplateId] = useState<string | null>(
    null
  );

  const openTemplate = async (templateId: string) => {
    setOpeningTemplateId(templateId);
    try {
      // 成功すると編集画面へ移ってこの部品は消えるため、二重押しを防ぐ状態は戻さない
      await openTemplateInEditor(templateId, router);
    } catch {
      // 編集画面のコードを読み込めなかったとき（オフラインなど）
      toast.error(TEMPLATE_LOAD_ERROR);
      setOpeningTemplateId(null);
    }
  };

  const openAllTemplates = () => {
    setTemplateSelectOpen(true);
    router.push("/training");
  };

  return (
    <section className="px-page py-[clamp(64px,7.5vw,108px)]">
      <h2 className="text-center text-[clamp(30px,3.7vw,54px)] leading-[1.3] font-bold tracking-[-0.02em] lg:text-left">
        10種類以上の
        <span className="inline-block">テンプレートを用意</span>
      </h2>
      <div className="mt-2.5 mb-[clamp(26px,3vw,42px)] flex flex-wrap items-end justify-between gap-x-10 gap-y-2.5 lg:items-center">
        <p className="w-full text-center text-[clamp(17px,1.35vw,19px)] leading-[1.8] font-bold lg:w-auto lg:text-left">
          <span className="block lg:inline">
            選ぶと、そのまま編集画面で開きます。
          </span>
          <span className="block lg:inline">
            患者さんに合わせて
            <span className="inline-block whitespace-nowrap">
              書き換えてください。
            </span>
          </span>
        </p>
        <button
          type="button"
          disabled={openingTemplateId !== null}
          onClick={() => tryNavigateToEditor(router, openAllTemplates)}
          className="ml-auto min-h-11 cursor-pointer font-bold text-blue-700 underline decoration-blue-700/40 underline-offset-6 hover:decoration-current focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground disabled:cursor-wait disabled:opacity-50"
        >
          すべてのテンプレートを見る
        </button>
      </div>

      <ul
        aria-busy={openingTemplateId !== null}
        className="grid grid-cols-2 gap-x-4 gap-y-6.5 lg:grid-cols-5 lg:gap-x-[clamp(16px,2vw,30px)] lg:gap-y-5.5"
      >
        {SHELF_TEMPLATES.map(({ id, isLandscape }) => (
          <li
            key={id}
            className={isLandscape ? "lg:col-start-5" : "lg:row-span-2"}
          >
            <button
              type="button"
              disabled={openingTemplateId !== null}
              onClick={() =>
                tryNavigateToEditor(router, () => void openTemplate(id))
              }
              className={cn(
                "group block w-full cursor-pointer text-left text-sm leading-normal font-bold lg:text-[15px]",
                "enabled:hover:text-orange-700 disabled:cursor-wait",
                "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground",
                openingTemplateId !== null &&
                  openingTemplateId !== id &&
                  "opacity-50"
              )}
            >
              <Image
                src={`/images/top-page/template-${id}.webp`}
                alt=""
                width={520}
                height={isLandscape ? 368 : 735}
                className="mb-2.5 h-auto w-full shadow-[0_0_0_1px_var(--color-zinc-300)] transition-[translate,box-shadow] duration-250 ease-out group-enabled:group-hover:-translate-y-1 group-enabled:group-hover:shadow-[0_0_0_1px_var(--color-primary),0_14px_24px_-14px_#0006] motion-reduce:transition-none"
              />
              {getTemplateById(id)?.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
