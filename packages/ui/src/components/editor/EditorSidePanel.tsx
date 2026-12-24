"use client";

/**
 * エディタの右パネル（デスクトップ）
 *
 * 1 枚のカードの内容を変える「カードの編集」と、指導箋全体の見た目を変える「デザイン設定」を
 * タブで切り替える。キャンバスを見ながらどちらも変えられるようにする。
 */

import {
  DESIGN_SETTINGS_LABEL,
  RIGHT_PANEL_CARD_TAB_LABEL,
  RIGHT_PANEL_LABEL,
} from "@rehab-grid/core/lib/constants";
import { type RightPanelTab } from "@rehab-grid/core/types";

import { TabList } from "./TabList";

/** タブの一覧（表示順） */
const RIGHT_PANEL_TABS: readonly { value: RightPanelTab; label: string }[] = [
  { value: "card", label: RIGHT_PANEL_CARD_TAB_LABEL },
  { value: "design", label: DESIGN_SETTINGS_LABEL },
];

/**
 * EditorSidePanel コンポーネントの Props
 */
type EditorSidePanelProps = {
  /** 開いているタブ */
  activeTab: RightPanelTab;
  /** タブが押されたときのハンドラ */
  onTabChange: (tab: RightPanelTab) => void;
  /** 「カードの編集」の中身（スクロールは中身の側で行う） */
  cardPanel: React.ReactNode;
  /** 「デザイン設定」の中身 */
  designPanel: React.ReactNode;
};

/**
 * エディタの右パネル
 *
 * @remarks
 * 開いていないタブの中身も外さずに隠す。カードを選ぶたびにタブが切り替わるため、
 * 外すと「くわしい設定」の開閉がそのつど元に戻ってしまう
 */
export function EditorSidePanel({
  activeTab,
  onTabChange,
  cardPanel,
  designPanel,
}: EditorSidePanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3 pt-3">
        <TabList
          label={RIGHT_PANEL_LABEL}
          tabs={RIGHT_PANEL_TABS}
          value={activeTab}
          onChange={onTabChange}
        />
      </div>
      <div
        role="tabpanel"
        aria-label={RIGHT_PANEL_CARD_TAB_LABEL}
        hidden={activeTab !== "card"}
        className="min-h-0 flex-1"
      >
        {cardPanel}
      </div>
      <div
        role="tabpanel"
        aria-label={DESIGN_SETTINGS_LABEL}
        hidden={activeTab !== "design"}
        className="min-h-0 flex-1 overflow-y-auto p-4"
      >
        {designPanel}
      </div>
    </div>
  );
}
