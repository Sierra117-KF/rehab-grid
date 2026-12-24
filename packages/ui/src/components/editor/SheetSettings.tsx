"use client";

/**
 * ヘッダー・チェック表設定コンポーネント
 *
 * PDF・PowerPoint の先頭（ヘッダー）に出す氏名欄・日付と、自主トレ実施チェック表を設定する。
 * デザイン設定ダイアログの「印刷・出力」セクションで使う。
 */

import {
  CHECK_TABLE_LABEL,
  CHECK_TABLE_NOTES,
  CHECK_TABLE_OPTIONS,
  PATIENT_NAME_BOX_TOGGLE_LABEL,
  SHEET_DATE_MODE_LABEL,
  SHEET_DATE_MODE_OPTIONS,
} from "@rehab-grid/core/lib/constants";
import {
  type CheckTableType,
  type SheetHeaderSettings,
} from "@rehab-grid/core/types";

import { SettingsSelect } from "./SettingsSelect";
import { SettingsSwitch } from "./SettingsSwitch";

/**
 * SheetSettings コンポーネントの Props
 */
type SheetSettingsProps = {
  /** 現在のヘッダーの項目 */
  header: SheetHeaderSettings;
  /** 現在の実施チェック表 */
  checkTable: CheckTableType;
  /** ヘッダーの項目の変更ハンドラ（全キーそろった値で呼ばれる） */
  onHeaderChange: (header: SheetHeaderSettings) => void;
  /** 実施チェック表の変更ハンドラ */
  onCheckTableChange: (checkTable: CheckTableType) => void;
  /** 氏名欄のスイッチの ref（ダイアログをこの設定から開くときにフォーカスする） */
  firstControlRef?: React.Ref<HTMLButtonElement>;
};

/**
 * ヘッダー・チェック表設定コンポーネント
 */
export function SheetSettings({
  header,
  checkTable,
  onHeaderChange,
  onCheckTableChange,
  firstControlRef,
}: SheetSettingsProps) {
  return (
    <>
      <SettingsSwitch
        ref={firstControlRef}
        label={PATIENT_NAME_BOX_TOGGLE_LABEL}
        checked={header.showPatientNameBox}
        onCheckedChange={(showPatientNameBox) =>
          onHeaderChange({ ...header, showPatientNameBox })
        }
      />
      <SettingsSelect
        label={SHEET_DATE_MODE_LABEL}
        options={SHEET_DATE_MODE_OPTIONS}
        value={header.dateMode}
        onChange={(dateMode) => onHeaderChange({ ...header, dateMode })}
      />
      <SettingsSelect
        label={CHECK_TABLE_LABEL}
        options={CHECK_TABLE_OPTIONS}
        value={checkTable}
        onChange={onCheckTableChange}
      />
      {checkTable !== "none" ? (
        <p className="text-xs text-muted-foreground">
          {CHECK_TABLE_NOTES[checkTable]}
        </p>
      ) : null}
    </>
  );
}
