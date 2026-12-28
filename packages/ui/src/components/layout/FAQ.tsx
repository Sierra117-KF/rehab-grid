"use client";

import { cn } from "@rehab-grid/core/lib/utils";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";

/**
 * FAQアイテムのデータ構造
 */
export type FAQItem = {
  question: string;
  answer: string;
};

/**
 * FAQデータ
 * 初めて使用するユーザー向けの質問と回答
 */
export const FAQ_ITEMS: FAQItem[] = [
  {
    question: "利用料金はかかりますか？",
    answer: "全ての機能を無料で使えます。",
  },
  {
    question: "会員登録やログインは必要ですか？",
    answer: "不要です。アカウントを作らずに、指導箋を作成できます。",
  },
  {
    question: "自分で撮った写真も使えますか？",
    answer:
      "使えます。ドラッグ＆ドロップ、貼り付け（Ctrl+V）、ファイル選択のほか、スマートフォンではカメラで撮影して追加できます。",
  },
  {
    question: "データはどこに保存されますか？",
    answer:
      "お使いの端末内（ブラウザ）に自動保存されます。外部へは一切送信されません。大切なデータは「まとめてバックアップ（ZIP）」で書き出しておけます。",
  },
  {
    question: "PowerPointで編集できますか？",
    answer:
      "できます。A4横の1枚に運動を1つずつ載せた、編集できるスライド（.pptx）で保存できます。",
  },
  {
    question: "このアプリの開発者は誰？",
    answer: "現役の理学療法士です。趣味でアプリ開発をしています。",
  },
];

/**
 * 個別のFAQアイテムコンポーネント（Props）
 */
type FAQItemProps = {
  item: FAQItem;
  index: number;
  isOpen: boolean;
  onToggle: () => void;
};

/**
 * FAQアイテム（アコーディオン形式）
 */
function FAQItemComponent({ item, index, isOpen, onToggle }: FAQItemProps) {
  const contentId = `faq-content-${index}`;
  const Icon = isOpen ? Minus : Plus;

  return (
    <div className="border-t border-border">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center gap-3 py-4 text-left lg:py-5 focus-visible:outline-3 focus-visible:outline-foreground"
        aria-expanded={isOpen}
        aria-controls={contentId}
      >
        <Icon className="size-4 shrink-0 text-orange-700" aria-hidden="true" />
        <span className="font-bold lg:text-[17px]">{item.question}</span>
      </button>
      <div
        id={contentId}
        role="region"
        className={cn(
          "grid transition-all duration-200",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden">
          <p className="pb-4.5 pl-7 leading-[1.8]">{item.answer}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * FAQセクションコンポーネント
 *
 * @remarks
 * - 外側の余白と幅は、置く側（トップページ）が決める
 * - 初めて使用するユーザー向けのよくある質問を掲載
 * - アコーディオン形式で開閉可能
 */
export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  /**
   * アコーディオンの開閉を切り替える
   * @param index - トグルするアイテムのインデックス
   */
  const handleToggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section>
      <h2 className="mb-4 text-[clamp(24px,2.4vw,34px)] leading-[1.3] font-bold tracking-[-0.02em]">
        よくある質問
      </h2>
      {FAQ_ITEMS.map((item, index) => (
        <FAQItemComponent
          key={item.question}
          item={item}
          index={index}
          isOpen={openIndex === index}
          onToggle={() => handleToggle(index)}
        />
      ))}
    </section>
  );
}
