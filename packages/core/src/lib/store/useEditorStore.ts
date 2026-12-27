/**
 * エディタの状態管理ストア
 *
 * 自主トレーニング指導箋エディタの状態を管理する Zustand ストア
 * IndexedDB との連携によるオートセーブ機能と、編集履歴（Undo / Redo）を提供
 */

import { applyBackupToDB } from "@rehab-grid/core/lib/backup/restore";
import {
  ACTIVE_PROJECT_ID_STORAGE_KEY,
  AUTOSAVE_DELAY,
  BACKUP_REPLACE_LOCKED_MESSAGE,
  DEFAULT_ITEM_TITLE,
  HISTORY_LIMIT,
  HISTORY_MERGE_WINDOW_MS,
  MAX_ITEM_COUNT,
  MAX_PRECAUTIONS_COUNT,
  PROJECT_DELETE_LOCKED_MESSAGE,
  PROJECT_OVERWRITE_LOCKED_MESSAGE,
  PROJECT_SWITCH_FAILED_MESSAGE,
} from "@rehab-grid/core/lib/constants";
import {
  createNewProject,
  deleteImage,
  deleteProject as deleteProjectFromDB,
  duplicateProject as duplicateProjectInDB,
  listProjects,
  loadProject,
  saveProject,
} from "@rehab-grid/core/lib/db";
import { resolveProjectSettings } from "@rehab-grid/core/lib/settings";
import { registerAutosaveFlusher } from "@rehab-grid/core/lib/store/autosaveFlusher";
import {
  acquireProjectLock,
  type EditLockStatus,
  listProjectIdsHeldElsewhere,
  releaseProjectLock,
  waitUntilLockSettled,
} from "@rehab-grid/core/lib/store/projectEditLock";
import {
  type BackupCategorySelection,
  type BackupRestoreMode,
  type BackupRestoreSummary,
  type Dosages,
  type EditorItem,
  type ImportOpenMode,
  type ImportResult,
  type ParsedBackup,
  type Precaution,
  type ProjectFile,
  type ProjectMeta,
  type ResolvedProjectSettings,
  type RightPanelTab,
} from "@rehab-grid/core/types";
import { debounce } from "@rehab-grid/core/utils/debounce";
import { applyImportResult } from "@rehab-grid/core/utils/project";
import {
  readLocalStorage,
  requestPersistentStorage,
  writeLocalStorage,
} from "@rehab-grid/core/utils/storage";
import { cloneItemWithNewIds } from "@rehab-grid/core/utils/template";
import { nanoid } from "nanoid";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { shallow } from "zustand/shallow";

/**
 * 編集履歴の 1 件（Undo / Redo で復元する対象）
 *
 * @remarks
 * ストアは不変更新なので、スナップショットは参照を共有するだけで済む。
 * 選択状態・右パネルのタブ・モバイル UI の開閉は履歴の対象外。
 */
type EditorSnapshot = {
  /** プロジェクトメタ情報 */
  meta: ProjectMeta;
  /** アイテム一覧 */
  items: EditorItem[];
  /** プロジェクト設定（デフォルト値補完済み） */
  settings: ResolvedProjectSettings;
};

/**
 * 直前に記録した履歴の情報（連続入力のマージ判定に使う）
 */
type LastHistoryCommit = {
  /** 記録時の mergeKey（マージしない操作は undefined） */
  mergeKey: string | undefined;
  /** 記録した時刻（Date.now()） */
  at: number;
};

/**
 * エディタストアの状態
 */
type EditorState = EditorSnapshot & {
  /** 初期読み込み完了フラグ */
  isLoaded: boolean;
  /** 編集中のプロジェクトID（オートセーブの保存先） */
  projectId: string;
  /** プロジェクトの切り替え・作成・複製・削除・インポートの処理中か（処理中は一覧の操作を無効にする） */
  isSwitchingProject: boolean;
  /** 選択中のアイテムID */
  selectedItemId: string | null;
  /** 右パネル（デスクトップ）で開いているタブ */
  rightPanelTab: RightPanelTab;
  /**
   * 編集中の指導箋の編集ロックの状態
   *
   * @remarks
   * held-elsewhere の間は、同じ指導箋を別のタブが編集しているため、編集もオートセーブもしない
   */
  editLock: EditLockStatus;
  /** 今の指導箋の自動保存に失敗し、まだ保存できていないか */
  isSaveFailed: boolean;
  /** 起動時に保存済みの指導箋を読み込めなかったか */
  isLoadFailed: boolean;

  // 編集履歴（永続化しない）
  /** Undo で戻れる過去の状態（末尾が直前の状態） */
  past: EditorSnapshot[];
  /** Redo で進める状態（先頭が次の状態） */
  future: EditorSnapshot[];
  /** 直前に記録した履歴の情報 */
  lastHistoryCommit: LastHistoryCommit | null;

  // モバイルUI用ステート
  /** モバイル画像ライブラリサイドバーの開閉状態 */
  mobileImageLibraryOpen: boolean;
  /** モバイルプロパティパネルサイドバーの開閉状態 */
  mobilePropertyPanelOpen: boolean;
  /** 画像選択対象のアイテムID（モバイル用） */
  mobileImageLibraryTargetItemId: string | null;
};

/**
 * updateItem / updateSettings のオプション
 */
type HistoryMergeOptions = {
  /**
   * 連続入力を 1 件の履歴にまとめるためのキー
   *
   * @remarks
   * 直前の記録と同じキーで、HISTORY_MERGE_WINDOW_MS 以内なら新しい履歴を積まない。
   * 例: `${itemId}:title`、`settings:themeColor`
   */
  mergeKey?: string;
};

/**
 * addNewItem のオプション
 */
type AddNewItemOptions = {
  /** カードのタイトル（デフォルト: DEFAULT_ITEM_TITLE） */
  title?: string;
  /** カードに設定する画像ID */
  imageSource?: string;
  /** 運動の説明・手順（デフォルト: ""） */
  description?: string;
  /** 負荷・回数設定（省略時は未設定） */
  dosages?: Dosages;
  /** 注意点一覧（省略時は未設定） */
  precautions?: Precaution[];
};

/**
 * addNewItemsWithImages の結果
 */
export type AddItemsResult = {
  /** 追加したカードの枚数 */
  addedCount: number;
  /** 上限（MAX_ITEM_COUNT）のため追加しなかった画像の枚数 */
  skippedCount: number;
};

/**
 * appendPrecautionsToAll の結果
 */
type AppendPrecautionsResult = {
  /** 注意点が追加されたカードの枚数 */
  updatedCount: number;
  /** 上限（MAX_PRECAUTIONS_COUNT）を超えたため追加しなかった注意点の件数（全カード合計） */
  skippedCount: number;
};

/**
 * エディタストアのアクション
 */
type EditorActions = {
  /** DBからプロジェクトを初期化（編集履歴もクリアする。編集中のプロジェクトIDは変えない） */
  initializeFromDB: (data: ProjectFile) => void;
  /**
   * 指定IDのプロジェクトとして開く（編集履歴をクリアし、次回起動時に開くプロジェクトとして記録する）
   *
   * @remarks
   * 保留中のオートセーブは破棄するため、必要なら呼び出し前に確定させておく
   */
  openProject: (projectId: string, data: ProjectFile) => void;
  /**
   * 保存済みの別のプロジェクトへ切り替える
   *
   * @remarks
   * 保留中のオートセーブを元のプロジェクトへ保存し終えてから読み込む
   *
   * @returns 実行したか（ほかの処理の実行中なら false。すでに開いているプロジェクトなら true）
   */
  switchProject: (projectId: string) => Promise<boolean>;
  /**
   * 新しい空のプロジェクトを作って開く（カードやタイトルを編集した時点で保存される）
   *
   * @returns 実行したか（ほかの処理の実行中なら false）
   */
  createProject: () => Promise<boolean>;
  /**
   * プロジェクトを複製して保存する（開いているプロジェクトは変えない）
   *
   * @returns 複製したプロジェクトのID（複製元が存在しない場合は undefined）
   */
  duplicateProject: (projectId: string) => Promise<string | undefined>;
  /**
   * インポート結果（ファイル・テンプレート）を保存して開く
   *
   * @remarks
   * 現在の指導箋を別のタブが編集中なら、overwrite は上書きせずに reject する
   *
   * @param mode - new: 新しい指導箋として開く / overwrite: 現在の指導箋に上書き
   * @returns 実行したか（ほかの処理の実行中なら false）
   */
  openImportResult: (
    result: ImportResult,
    mode: ImportOpenMode
  ) => Promise<boolean>;
  /**
   * 一括バックアップを IndexedDB へ復元する
   *
   * @remarks
   * replace 時は保留中のオートセーブを破棄してから全テーブルを入れ替え、復元後の最新指導箋を開く。
   * merge 時は保留中のオートセーブを確定してから追加し、現在開いている指導箋を維持する。
   * 別のタブが 1 件でも指導箋を編集中なら、replace は何も変えずに reject する。
   *
   * @param backup - 検証済みの一括バックアップ
   * @param selection - 復元対象とするカテゴリの選択状態
   * @param mode - 復元方法（merge: 追加 / replace: 全置換）
   * @returns 復元件数サマリー（他処理の実行中でスキップされた場合は undefined）
   */
  restoreBackup: (
    backup: ParsedBackup,
    selection: BackupCategorySelection,
    mode: BackupRestoreMode
  ) => Promise<BackupRestoreSummary | undefined>;
  /**
   * 別のタブが編集中で止まっている指導箋の編集ロックを取り直す
   *
   * @remarks
   * 取れたら、止まっている間に相手のタブが保存した内容を DB から読み直して開く
   * （消えていたら残りのうち最新の指導箋、なければ新しい空の指導箋を開く）
   *
   * @returns 編集できるようになったか（まだ別のタブが編集中、または他の処理の実行中なら false）
   */
  retryEditLock: () => Promise<boolean>;
  /**
   * 保留中のオートセーブを今すぐ保存し、完了を待つ
   *
   * @remarks
   * ページを再読み込みする前（アプリの更新など）に呼び、直前の編集を失わないようにする。
   * 保存に失敗した場合は reject する
   */
  flushAutosave: () => Promise<void>;
  /** アイテム一覧を設定 */
  setItems: (items: EditorItem[]) => void;
  /**
   * 保存済みのカード（マイ運動）のコピーを末尾に追加し、選択する
   *
   * @remarks
   * カード・注意点の ID を振り直すため、同じカードを何度追加しても重ならない
   *
   * @returns 追加したアイテムのID（最大数に達している場合は null）
   */
  addItem: (item: EditorItem) => string | null;
  /** 新しいアイテムを作成して追加（ID自動生成、選択状態も設定） */
  addNewItem: (options?: AddNewItemOptions) => string | null;
  /**
   * 画像ごとに新しいカードを作って末尾に追加する（1 件の履歴）
   *
   * @remarks
   * 上限を超える分は追加しない。1 枚も追加できないときは履歴を積まない。
   * 追加した最初のカードを選択する
   */
  addNewItemsWithImages: (imageIds: string[]) => AddItemsResult;
  /** アイテムを更新 */
  updateItem: (
    id: string,
    updates: Partial<EditorItem>,
    options?: HistoryMergeOptions
  ) => void;
  /** アイテムを削除 */
  deleteItem: (id: string) => void;
  /**
   * アイテムを複製して元の直後に挿入し、複製を選択する
   *
   * @returns 複製したアイテムのID（最大数に達している・元が存在しない場合は null）
   */
  duplicateItem: (id: string) => string | null;
  /**
   * 全アイテムの用量を上書きする
   *
   * @returns 値が変わったアイテムの枚数（0 なら履歴を積まない）
   */
  applyDosagesToAll: (dosages: Dosages) => number;
  /**
   * 全アイテムに注意点を追記する（同じ文言・空文字は追加しない）
   */
  appendPrecautionsToAll: (values: string[]) => AppendPrecautionsResult;
  /** アイテムを並び替え */
  reorderItems: (items: EditorItem[]) => void;
  /**
   * プロジェクト設定を部分的に更新（レイアウトタイプ・テーマカラー・印刷スタイル等）
   *
   * @remarks
   * 用量ラベル（dosageLabels）・ヘッダーの項目（header）は全キーそろった値で渡す
   */
  updateSettings: (
    updates: Partial<ResolvedProjectSettings>,
    options?: HistoryMergeOptions
  ) => void;
  /** 選択中のアイテムIDを設定（右パネルのタブも合わせて切り替える） */
  setSelectedItemId: (id: string | null) => void;
  /** 右パネルのタブを切り替える（カードの選択は変えない） */
  setRightPanelTab: (tab: RightPanelTab) => void;
  /** プロジェクトタイトルを更新 */
  setProjectTitle: (title: string) => void;
  /** 直前の操作を取り消す */
  undo: () => void;
  /** 取り消した操作をやり直す */
  redo: () => void;
  /**
   * プロジェクトを削除する（省略時は編集中のプロジェクト）
   *
   * @remarks
   * 編集中のプロジェクトを削除した場合は、残りのうち最新のもの（なければ新しい空のプロジェクト）を開く。
   * 別のタブが編集中のプロジェクトは削除せずに reject する
   *
   * @returns 実行したか（ほかの処理の実行中なら false）
   */
  deleteProject: (projectId?: string) => Promise<boolean>;
  /** 画像を削除し、関連するアイテムのimageSourceをクリア */
  deleteImageAndClearReferences: (imageId: string) => Promise<void>;

  // モバイルUI用アクション
  /** モバイル画像ライブラリサイドバーの開閉を設定 */
  setMobileImageLibraryOpen: (
    open: boolean,
    targetItemId?: string | null
  ) => void;
  /** モバイルプロパティパネルサイドバーの開閉を設定 */
  setMobilePropertyPanelOpen: (open: boolean) => void;
};

/** 編集履歴を空にした状態 */
const EMPTY_HISTORY = {
  past: [],
  future: [],
  lastHistoryCommit: null,
} satisfies Pick<EditorState, "past" | "future" | "lastHistoryCommit">;

/** 初期プロジェクトデータ */
const initialProject = createNewProject();

/**
 * カードの選択と、それに合わせて開く右パネルのタブを作る
 *
 * @remarks
 * 選択を変える操作は必ずこれを使い、選択とタブを 1 回の更新で同時に変える。
 * ただし Undo / Redo ではタブを変えない（デザイン設定を取り消したときに、カードのタブへ移らないようにする）。
 * 空のキャンバスでは設定を変えても見た目に表れないため、デザイン設定は開かない
 *
 * @param selectedItemId - 選択するアイテムのID（選択を外すなら null）
 * @param items - 更新後のアイテム一覧
 */
function toSelectionState(selectedItemId: string | null, items: EditorItem[]) {
  return {
    selectedItemId,
    rightPanelTab:
      selectedItemId === null && items.length > 0 ? "design" : "card",
  } satisfies Partial<EditorState>;
}

/**
 * プロジェクトデータからストアに入れる状態を作る
 *
 * @remarks
 * 初期値・DB 復元・インポート・テンプレート適用・プロジェクト削除の共通の入口。
 * IndexedDB からの復元は Zod を通らないため、ここで設定のデフォルト値を補う。
 */
function projectToState(data: ProjectFile) {
  return {
    meta: data.meta,
    items: data.items,
    settings: resolveProjectSettings(data.settings),
    // 別のプロジェクトに切り替わるため、選択状態と前のプロジェクトの履歴は捨てる
    ...toSelectionState(null, data.items),
    ...EMPTY_HISTORY,
  } satisfies Partial<EditorState>;
}

/**
 * 状態から保存・履歴用のスナップショットを取り出す
 */
function toSnapshot(state: EditorSnapshot): EditorSnapshot {
  return {
    meta: state.meta,
    items: state.items,
    settings: state.settings,
  };
}

/**
 * 用量が同じ値かどうか
 */
function isSameDosages(a: Dosages | undefined, b: Dosages | undefined) {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.reps === b.reps && a.sets === b.sets && a.frequency === b.frequency;
}

/**
 * 注意点一覧が同じ値かどうか
 */
function isSamePrecautions(
  a: Precaution[] | undefined,
  b: Precaution[] | undefined
) {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  if (a.length !== b.length) return false;
  return a.every((item, index) => {
    const other = b[index];
    if (other === undefined) return false;
    return item.id === other.id && item.value === other.value;
  });
}

/**
 * アイテム 1 件が同じ値かどうか
 */
function isSameItem(a: EditorItem, b: EditorItem) {
  if (a === b) return true;
  return (
    a.id === b.id &&
    a.order === b.order &&
    a.title === b.title &&
    a.imageSource === b.imageSource &&
    a.description === b.description &&
    isSameDosages(a.dosages, b.dosages) &&
    isSamePrecautions(a.precautions, b.precautions)
  );
}

/**
 * 設定の 1 項目が同じ値かどうか
 *
 * @remarks
 * テーマカラーは大文字・小文字を区別しない（インポートした大文字 HEX と
 * UI からの小文字 HEX を同じ色とみなす）。
 * 用量ラベル・ヘッダーの項目は毎回新しいオブジェクトで渡されるため shallow で中身を比べる。
 */
function isSameSettingValue<K extends keyof ResolvedProjectSettings>(
  key: K,
  current: ResolvedProjectSettings[K],
  next: ResolvedProjectSettings[K] | undefined
): boolean {
  if (key === "themeColor") {
    return (
      typeof current === "string" &&
      typeof next === "string" &&
      current.toLowerCase() === next.toLowerCase()
    );
  }
  return shallow(current, next);
}

/**
 * プロジェクト設定がすべて同じ値かどうか
 */
function isSameSettings(
  a: ResolvedProjectSettings,
  b: ResolvedProjectSettings
) {
  if (a === b) return true;
  return (Object.keys(a) as (keyof ResolvedProjectSettings)[]).every((key) =>
    isSameSettingValue(key, a[key], b[key])
  );
}

/**
 * 2 つのスナップショットが同じ内容かどうか
 */
function isSameSnapshot(a: EditorSnapshot, b: EditorSnapshot) {
  if (!shallow(a.meta, b.meta)) return false;
  if (!isSameSettings(a.settings, b.settings)) return false;
  if (a.items === b.items) return true;
  if (a.items.length !== b.items.length) return false;
  return a.items.every((item, index) => {
    const other = b.items[index];
    return other !== undefined && isSameItem(item, other);
  });
}

/**
 * updates がアイテムの値を 1 つでも変えるかどうか
 *
 * @remarks
 * アクションは値が同じでも新しいオブジェクトを作るため、参照比較では変化なしを検出できない。
 * 変化のない更新で履歴を積まないよう、キーごとに値を比較する。
 */
function hasItemChanges(item: EditorItem, updates: Partial<EditorItem>) {
  return (Object.keys(updates) as (keyof EditorItem)[]).some((key) => {
    if (key === "dosages") return !isSameDosages(item.dosages, updates.dosages);
    return !Object.is(item[key], updates[key]);
  });
}

/**
 * 指定画像を参照しているアイテムの imageSource を空にする
 *
 * @remarks
 * 参照がなければ同じ配列を返す（不要なオートセーブを起こさないため）
 */
function clearImageReferences(items: EditorItem[], imageId: string) {
  if (!items.some((item) => item.imageSource === imageId)) return items;
  return items.map((item) =>
    item.imageSource === imageId ? { ...item, imageSource: "" } : item
  );
}

/**
 * 履歴内のスナップショットから指定画像への参照を除去する
 *
 * @remarks
 * 参照がないスナップショットは同じオブジェクト参照を返す
 * （トーストの「元に戻す」が past 末尾の参照一致で有効性を判定するため）
 */
function clearImageReferencesInHistory(
  history: EditorSnapshot[],
  imageId: string
): EditorSnapshot[] {
  if (
    !history.some((snapshot) =>
      snapshot.items.some((item) => item.imageSource === imageId)
    )
  ) {
    return history;
  }
  return history.map((snapshot) => {
    const nextItems = clearImageReferences(snapshot.items, imageId);
    return nextItems === snapshot.items
      ? snapshot
      : { ...snapshot, items: nextItems };
  });
}

/**
 * 1 枚のカードに注意点を追記した結果を返す
 *
 * @remarks
 * 前後の空白を除いて同じ文言はスキップする（values 内の重複も同様）。
 * MAX_PRECAUTIONS_COUNT を超える分は捨て、その件数を skipped で返す。
 * 注意点 ID は React の key に使われるため、カードごとに新しく振る。
 */
function appendPrecautions(item: EditorItem, values: string[]) {
  const current = item.precautions ?? [];
  const existing = new Set(current.map((precaution) => precaution.value.trim()));
  const added: Precaution[] = [];
  let skipped = 0;

  for (const value of values) {
    const normalized = value.trim();
    if (normalized === "" || existing.has(normalized)) continue;
    existing.add(normalized);

    if (current.length + added.length >= MAX_PRECAUTIONS_COUNT) {
      skipped += 1;
      continue;
    }
    added.push({ id: nanoid(), value });
  }

  return { precautions: [...current, ...added], added: added.length, skipped };
}

/**
 * 選択中のアイテムが items に存在しなければ null にする
 */
function keepSelectionIfExists(
  selectedItemId: string | null,
  items: EditorItem[]
) {
  return items.some((item) => item.id === selectedItemId)
    ? selectedItemId
    : null;
}

/**
 * ストアの状態からProjectFileを生成
 *
 * @remarks
 * エクスポート機能などで現在のプロジェクト状態を取得する際に使用
 *
 * @param state - エディタストアの状態（meta / settings / items のみ参照する）
 * @returns ProjectFile形式のデータ
 */
export function stateToProjectFile(state: EditorSnapshot): ProjectFile {
  return {
    meta: state.meta,
    settings: state.settings,
    items: state.items,
  };
}

/**
 * 前回の保存に失敗した未保存データ（再試行用）
 *
 * @remarks
 * `debounce.flush()` は実行開始時に保留引数を消すため、保存失敗後に再度 `flushAutosave()` を
 * 呼ぶと何も保存せず成功してしまう。失敗分をここに残し、次の `flushAutosave()` で再試行する。
 * 新しい変更の予約・保存成功・キャンセル（別プロジェクトを開く／削除）でクリアする
 */
let failedSave: { projectId: string; state: EditorSnapshot } | null = null;

/**
 * まだ DB に書き込めていない最新の内容（保留中・書き込み中・失敗済みを含む。なければ null）
 *
 * @remarks
 * 書き込み中に次の編集が入ることがあるため、書き終えた内容と参照を比べて、最新の内容のときだけ消す
 */
let unsavedSnapshot: EditorSnapshot | null = null;

/**
 * 今閉じると失われる編集があるか
 *
 * @remarks
 * 別のタブが編集中なら、このタブからは保存できず引き止めても意味がないため、ないものとする
 * （ロックの判定中に編集した後で、別のタブが編集中と決まることがある）
 */
function hasUnsavedChanges(): boolean {
  return (
    unsavedSnapshot !== null &&
    useEditorStore.getState().editLock !== "held-elsewhere"
  );
}

/**
 * 指導箋を DB に書き込んでよいか（このタブが編集ロックを持っているか）
 *
 * @remarks
 * 開いた直後の判定中なら、結果が出るまで待ってから決める。
 * ストアのロックの状態は今開いている指導箋のものなので、止めるのは今の指導箋への書き込みだけ
 * （予約した時点の ID へ保存する、というオートセーブの約束は変えない）
 */
async function canWriteProject(projectId: string): Promise<boolean> {
  const state = useEditorStore.getState();
  if (state.projectId !== projectId) return true;
  if (state.editLock === "checking") {
    await waitUntilLockSettled();
    const settled = useEditorStore.getState();
    // 判定中に別の指導箋へ移った場合はロックを取れたか確認できないため書かない
    return (
      settled.projectId === projectId &&
      (settled.editLock === "acquired" || settled.editLock === "unsupported")
    );
  }
  return state.editLock !== "held-elsewhere";
}

/**
 * オートセーブの保存処理（失敗時は再試行用に控え、画面で知らせる）
 *
 * @remarks
 * 別のタブが編集中の指導箋は、相手の保存を古い内容で上書きしないよう書き込まずに終える
 * （失敗ではないので再試行用にも控えない）。
 * 結果を画面と再試行用に残すのは、書いた内容が今も最新のときだけ。後の編集がある・別の指導箋へ移った後に
 * 届いた結果は残さない（古い内容での上書き、削除した指導箋の復活、今の指導箋の操作が前の失敗で止まるのを防ぐ）
 */
async function performAutosave(
  projectId: string,
  state: EditorSnapshot
): Promise<void> {
  if (!(await canWriteProject(projectId))) return;
  try {
    await saveProject(projectId, stateToProjectFile(state));
    if (unsavedSnapshot === state) {
      unsavedSnapshot = null;
      failedSave = null;
      useEditorStore.setState({ isSaveFailed: false });
    }
  } catch (error) {
    if (unsavedSnapshot === state) {
      failedSave = { projectId, state };
      useEditorStore.setState({ isSaveFailed: true });
    }
    throw error;
  }
}

/**
 * オートセーブ関数（debounce適用済み）
 *
 * @remarks
 * 保存先IDはスケジュールした時点の値を引数で受け取る。
 * 実行時にストアの projectId を読むと、切り替え直後に発火したとき切り替え先へ旧プロジェクトの内容を書き込んでしまう。
 */
const debouncedSave = debounce(performAutosave, AUTOSAVE_DELAY);

/**
 * 今の内容の保存を予約する（保留中・失敗済みの分は、新しい内容で置き換える）
 */
function scheduleAutosave(projectId: string, snapshot: EditorSnapshot): void {
  failedSave = null;
  unsavedSnapshot = snapshot;
  debouncedSave(projectId, snapshot);
}

/** 最後に始めた確定処理の完了（失敗しても reject しない） */
let lastFlush: Promise<void> = Promise.resolve();

/**
 * 保留中・失敗済みのオートセーブを確定して完了を待つ
 *
 * @remarks
 * 「もう一度保存」の途中で切り替えなどが重なっても、保存の結果を待たずに進まないよう 1 つずつ実行する。
 * 前の確定処理が失敗していれば、後の呼び出しが控えられた分を保存し直す
 */
async function flushPendingAutosave(): Promise<void> {
  const flush = lastFlush.then(async () => {
    await debouncedSave.flush();
    if (failedSave !== null) {
      const retry = failedSave;
      failedSave = null;
      await performAutosave(retry.projectId, retry.state);
    }
  });
  lastFlush = flush.catch(() => undefined);
  return flush;
}

/**
 * 保留中・失敗済みのオートセーブを破棄する
 */
function cancelPendingAutosave(): void {
  debouncedSave.cancel();
  failedSave = null;
  unsavedSnapshot = null;
}

/**
 * 起動時に開くプロジェクトを DB から探す
 *
 * @remarks
 * 前回開いていたID → 更新日時が最新のもの、の順に探す。
 * 旧バージョンの 'current' のレコードも、ほかのプロジェクトと同じく一覧の 1 件として見つかる。
 *
 * @returns 開くプロジェクト（DB が空なら undefined）
 */
async function findInitialProject(): Promise<
  { projectId: string; data: ProjectFile } | undefined
> {
  const activeId = readLocalStorage(ACTIVE_PROJECT_ID_STORAGE_KEY);
  if (activeId !== undefined) {
    const data = await loadProject(activeId);
    if (data) return { projectId: activeId, data };
  }

  const [latest] = await listProjects();
  if (latest === undefined) return undefined;
  const data = await loadProject(latest.id);
  return data ? { projectId: latest.id, data } : undefined;
}

/**
 * エディタストア
 *
 * @remarks
 * subscribeWithSelector ミドルウェアを使用して、
 * 特定のステート変更のみを監視可能にする
 *
 * @example
 * ```tsx
 * // コンポーネントで使用
 * const items = useEditorStore((state) => state.items);
 * const canUndo = useEditorStore((state) => state.past.length > 0);
 * ```
 */
export const useEditorStore = create<EditorState & EditorActions>()(
  subscribeWithSelector((set, get) => {
    /**
     * 履歴に記録しながら状態を更新する
     *
     * @remarks
     * 変更前の状態を past に積み、future を空にする。
     * mergeKey が直前の記録と同じで、HISTORY_MERGE_WINDOW_MS 以内なら past は据え置く。
     *
     * @param next - 更新する状態
     * @param mergeKey - 連続入力をまとめるためのキー
     */
    const commit = (next: Partial<EditorState>, mergeKey?: string) => {
      // 別のタブが編集中の指導箋は変えない（ショートカット等どの経路から呼ばれても止める）
      if (get().editLock === "held-elsewhere") return;
      set((state) => {
        const now = Date.now();
        const last = state.lastHistoryCommit;
        const shouldMerge =
          mergeKey !== undefined &&
          last?.mergeKey === mergeKey &&
          now - last.at <= HISTORY_MERGE_WINDOW_MS;

        if (shouldMerge) {
          const base = state.past.at(-1);
          const nextSnapshot = toSnapshot({ ...state, ...next });
          // マージ中に変更前の状態と完全に同じ値に戻ったら、空振りの履歴を取り除く
          if (base !== undefined && isSameSnapshot(base, nextSnapshot)) {
            return {
              ...next,
              past: state.past.slice(0, -1),
              future: [],
              lastHistoryCommit: null,
            };
          }
        }

        return {
          ...next,
          past: shouldMerge
            ? state.past
            : [...state.past, toSnapshot(state)].slice(-HISTORY_LIMIT),
          future: [],
          lastHistoryCommit: { mergeKey, at: now },
        };
      });
    };

    /**
     * プロジェクトの切り替え系の処理を 1 つずつ実行する
     *
     * @remarks
     * 「保存の確定 → 読み込み → ストアへの反映」の途中で別の切り替えが割り込むと、
     * 保存先と内容が食い違う恐れがあるため、処理中に呼ばれた操作は何もしない。
     */
    const runProjectTransition = async <T>(
      task: () => Promise<T>
    ): Promise<T | undefined> => {
      if (get().isSwitchingProject) return undefined;
      set({ isSwitchingProject: true });
      try {
        return await task();
      } finally {
        set({ isSwitchingProject: false });
      }
    };

    /**
     * 新しい空のプロジェクトを開く
     */
    const openNewProject = () => {
      get().openProject(nanoid(), createNewProject());
    };

    /**
     * 保存済みのうち最新のプロジェクトを開く（なければ新しい空のプロジェクト）
     */
    const openLatestProject = async () => {
      const [latest] = await listProjects();
      const data = latest ? await loadProject(latest.id) : undefined;
      if (latest && data) {
        get().openProject(latest.id, data);
      } else {
        openNewProject();
      }
    };

    return {
      // 状態の初期値（空の状態で開始）
      isLoaded: false,
      projectId: nanoid(),
      isSwitchingProject: false,
      // 初期 ID はどのタブも持たない新しい ID なので、ロックを取らなくても競合しない
      editLock: "acquired",
      isSaveFailed: false,
      isLoadFailed: false,
      ...projectToState(initialProject),

      // モバイルUI用ステートの初期値
      mobileImageLibraryOpen: false,
      mobilePropertyPanelOpen: false,
      mobileImageLibraryTargetItemId: null,

      // アクション
      initializeFromDB: (data) =>
        set({ isLoaded: true, ...projectToState(data) }),

      openProject: (projectId, data) => {
        const editLock = acquireProjectLock(projectId, (settledLock) => {
          if (get().projectId === projectId) {
            set({ editLock: settledLock });
          }
        });
        set({
          isLoaded: true,
          projectId,
          editLock,
          // 別の指導箋を開いたら、前の失敗は関係なくなる
          isSaveFailed: false,
          isLoadFailed: false,
          ...projectToState(data),
        });
        // 読み込んだ内容は DB と同じなので、この set を拾ったオートセーブは捨てる
        // （開いただけで更新日時が変わり、一覧の並び順が入れ替わるのを防ぐ）
        cancelPendingAutosave();
        writeLocalStorage(ACTIVE_PROJECT_ID_STORAGE_KEY, projectId);
      },

      switchProject: async (projectId) =>
        (await runProjectTransition(async () => {
          // 別のプロジェクトへ切り替えている途中なら、まだ同じ ID でも成功とみなさないよう、ここで判定する
          if (projectId === get().projectId) return true;

          // 編集中の内容を元のプロジェクトへ保存し終えてから切り替える
          await flushPendingAutosave();
          const data = await loadProject(projectId);
          if (!data) throw new Error(PROJECT_SWITCH_FAILED_MESSAGE);
          get().openProject(projectId, data);
          return true;
        })) ?? false,

      createProject: async () =>
        (await runProjectTransition(async () => {
          await flushPendingAutosave();
          openNewProject();
          // 保存件数が増えると、ブラウザに消されたときの損失が大きくなるため
          void requestPersistentStorage();
          return true;
        })) ?? false,

      duplicateProject: async (projectId) =>
        runProjectTransition(async () => {
          // 編集中のプロジェクトは保存前の変更も含めて複製する（未保存の新規プロジェクトも複製できる）。
          // 別のタブが編集中なら、相手の保存を古い内容で上書きしないよう DB の内容を複製する
          if (
            projectId === get().projectId &&
            (await canWriteProject(projectId))
          ) {
            // 未編集の新規プロジェクトには保留中の保存がないため、予約してから確定する
            scheduleAutosave(projectId, toSnapshot(get()));
            await flushPendingAutosave();
          }
          const newId = await duplicateProjectInDB(projectId);
          if (newId !== undefined) void requestPersistentStorage();
          return newId;
        }),

      openImportResult: async (result, mode) =>
        (await runProjectTransition(async () => {
          // 新規でも上書きでも、編集中の内容はいったん元のプロジェクトへ保存しておく
          // （上書きの保存に失敗しても直前の編集を失わない。保留中の保存が上書き後に発火することも防ぐ）
          await flushPendingAutosave();
          const projectId = mode === "new" ? nanoid() : get().projectId;
          // 別のタブが編集中の指導箋は上書きしない
          if (mode === "overwrite" && !(await canWriteProject(projectId))) {
            throw new Error(PROJECT_OVERWRITE_LOCKED_MESSAGE);
          }
          await applyImportResult(result, projectId);
          get().openProject(projectId, result.project);
          if (mode === "new") void requestPersistentStorage();
          return true;
        })) ?? false,

      restoreBackup: async (backup, selection, mode) =>
        runProjectTransition(async () => {
          // 別のタブが編集中のまま全データを消すと、相手のオートセーブで画像の欠けた指導箋が復活する
          if (
            mode === "replace" &&
            (await listProjectIdsHeldElsewhere()).length > 0
          ) {
            throw new Error(BACKUP_REPLACE_LOCKED_MESSAGE);
          }

          // 置換でも追加でも、先に未保存の編集を確定しておく
          // （置換が失敗しても直前の編集や failedSave を失わない。成功すれば全消去される）
          await flushPendingAutosave();

          if (mode === "replace") {
            const { summary, latestProjectId } = await applyBackupToDB(
              backup,
              selection,
              "replace"
            );
            const data =
              latestProjectId !== undefined
                ? await loadProject(latestProjectId)
                : undefined;
            if (latestProjectId !== undefined && data !== undefined) {
              get().openProject(latestProjectId, data);
            } else {
              openNewProject();
            }
            void requestPersistentStorage();
            return summary;
          }

          const { summary } = await applyBackupToDB(backup, selection, "merge");
          void requestPersistentStorage();
          return summary;
        }),

      retryEditLock: async () =>
        (await runProjectTransition(async () => {
          const { projectId } = get();
          let editLock = acquireProjectLock(projectId, (settledLock) => {
            editLock = settledLock;
          });
          const acquiredNewly = editLock === "checking";
          if (editLock === "checking") await waitUntilLockSettled();
          // 判定中に別の指導箋へ移った場合（checking のまま）も取れなかった扱いにする
          if (editLock !== "acquired" && editLock !== "unsupported") {
            return false;
          }

          // 止まっている間に相手のタブが保存した内容を読み直す（同じ ID なのでロックは手放さない）
          try {
            const data = await loadProject(projectId);
            if (data) {
              get().openProject(projectId, data);
            } else {
              await openLatestProject();
            }
          } catch (error) {
            // 読み込みに失敗してオーバーレイが残るなら、取ったばかりのロックを手放して他タブを妨げない
            if (acquiredNewly && editLock === "acquired") {
              releaseProjectLock();
            }
            throw error;
          }
          return true;
        })) ?? false,

      flushAutosave: flushPendingAutosave,

      setItems: (items) => commit({ items }),

      addItem: (item) => {
        // UI以外の経路でも最大数を超えないよう、ストア側で保証する
        const { items, editLock } = get();
        if (editLock === "held-elsewhere" || items.length >= MAX_ITEM_COUNT) {
          return null;
        }

        const newItem = { ...cloneItemWithNewIds(item), order: items.length };
        const nextItems = [...items, newItem];
        commit({
          items: nextItems,
          ...toSelectionState(newItem.id, nextItems),
        });
        return newItem.id;
      },

      addNewItem: ({
        title = DEFAULT_ITEM_TITLE,
        imageSource = "",
        description = "",
        dosages,
        precautions,
      } = {}) => {
        // UI以外の経路（貼り付け等）でも最大数を超えないよう、ストア側で保証する
        const { items, editLock } = get();
        if (editLock === "held-elsewhere" || items.length >= MAX_ITEM_COUNT) {
          return null;
        }

        // 画像・プリセット付きのカード追加も 1 件の履歴になるよう、1 回の commit で作る
        const newItem: EditorItem = {
          id: nanoid(),
          order: items.length,
          title,
          imageSource,
          description,
          ...(dosages !== undefined && { dosages }),
          ...(precautions !== undefined && { precautions }),
        };
        const nextItems = [...items, newItem];
        commit({
          items: nextItems,
          ...toSelectionState(newItem.id, nextItems),
        });
        return newItem.id;
      },

      addNewItemsWithImages: (imageIds) => {
        const { items, editLock } = get();
        if (editLock === "held-elsewhere") {
          return { addedCount: 0, skippedCount: imageIds.length };
        }
        const available = Math.max(0, MAX_ITEM_COUNT - items.length);
        const newItems: EditorItem[] = imageIds
          .slice(0, available)
          .map((imageSource, index) => ({
            id: nanoid(),
            order: items.length + index,
            title: DEFAULT_ITEM_TITLE,
            imageSource,
            description: "",
          }));
        const skippedCount = imageIds.length - newItems.length;

        const [firstItem] = newItems;
        // 1 枚も追加できないときは、空振りの履歴を積まない
        if (firstItem === undefined) return { addedCount: 0, skippedCount };

        // 複数枚でも「元に戻す」1 回で戻せるよう、1 回の commit で追加する
        const nextItems = [...items, ...newItems];
        commit({
          items: nextItems,
          ...toSelectionState(firstItem.id, nextItems),
        });
        return { addedCount: newItems.length, skippedCount };
      },

      updateItem: (id, updates, options) => {
        const { items } = get();
        const target = items.find((item) => item.id === id);
        if (!target || !hasItemChanges(target, updates)) return;

        commit(
          {
            items: items.map((item) =>
              item.id === id ? { ...item, ...updates } : item
            ),
          },
          options?.mergeKey
        );
      },

      deleteItem: (id) => {
        const { items, selectedItemId } = get();
        if (!items.some((item) => item.id === id)) return;

        // 削除後にorderを詰め直す
        const nextItems = items
          .filter((item) => item.id !== id)
          .map((item, index) => ({ ...item, order: index }));
        commit({
          items: nextItems,
          // 選択していないカードを削除したときは、選択もタブもそのままにする
          ...(selectedItemId === id && toSelectionState(null, nextItems)),
        });
      },

      duplicateItem: (id) => {
        const { items, editLock } = get();
        if (editLock === "held-elsewhere") return null;
        const index = items.findIndex((item) => item.id === id);
        const source = items[index];
        if (source === undefined || items.length >= MAX_ITEM_COUNT) {
          return null;
        }

        // PDF は order、Canvas は配列順で描画するため、挿入後に order を振り直して一致させる
        const copy = cloneItemWithNewIds(source);
        const nextItems = [
          ...items.slice(0, index + 1),
          copy,
          ...items.slice(index + 1),
        ].map((item, order) => ({ ...item, order }));

        commit({ items: nextItems, ...toSelectionState(copy.id, nextItems) });
        return copy.id;
      },

      applyDosagesToAll: (dosages) => {
        const { items, editLock } = get();
        if (editLock === "held-elsewhere") return 0;
        let updatedCount = 0;
        const nextItems = items.map((item) => {
          if (isSameDosages(item.dosages, dosages)) return item;
          updatedCount += 1;
          // 参照を共有しないよう、カードごとに新しいオブジェクトにする
          return { ...item, dosages: { ...dosages } };
        });

        if (updatedCount > 0) commit({ items: nextItems });
        return updatedCount;
      },

      appendPrecautionsToAll: (values) => {
        const { items, editLock } = get();
        if (editLock === "held-elsewhere") {
          return { updatedCount: 0, skippedCount: 0 };
        }
        let updatedCount = 0;
        let skippedCount = 0;
        const nextItems = items.map((item) => {
          const result = appendPrecautions(item, values);
          skippedCount += result.skipped;
          if (result.added === 0) return item;
          updatedCount += 1;
          return { ...item, precautions: result.precautions };
        });

        if (updatedCount > 0) commit({ items: nextItems });
        return { updatedCount, skippedCount };
      },

      reorderItems: (items) => commit({ items }),

      updateSettings: (updates, options) => {
        const { settings } = get();
        const hasChanges = (
          Object.keys(updates) as (keyof ResolvedProjectSettings)[]
        ).some((key) => !isSameSettingValue(key, settings[key], updates[key]));
        if (!hasChanges) return;

        commit({ settings: { ...settings, ...updates } }, options?.mergeKey);
      },

      setSelectedItemId: (id) =>
        set((state) => toSelectionState(id, state.items)),

      setRightPanelTab: (tab) => set({ rightPanelTab: tab }),

      setProjectTitle: (title) => {
        const { meta } = get();
        if (meta.title === title) return;
        commit({ meta: { ...meta, title } });
      },

      undo: () =>
        set((state) => {
          const previous = state.past.at(-1);
          if (!previous || state.editLock === "held-elsewhere") return {};

          return {
            ...previous,
            past: state.past.slice(0, -1),
            future: [toSnapshot(state), ...state.future],
            // 取り消し後の入力は、取り消し前の入力とまとめない
            lastHistoryCommit: null,
            // 削除の取り消しで戻ったカードは選択しない（選択は履歴の対象外）
            selectedItemId: keepSelectionIfExists(
              state.selectedItemId,
              previous.items
            ),
          };
        }),

      redo: () =>
        set((state) => {
          const [next, ...rest] = state.future;
          if (!next || state.editLock === "held-elsewhere") return {};

          return {
            ...next,
            past: [...state.past, toSnapshot(state)].slice(-HISTORY_LIMIT),
            future: rest,
            lastHistoryCommit: null,
            selectedItemId: keepSelectionIfExists(
              state.selectedItemId,
              next.items
            ),
          };
        }),

      deleteProject: async (projectId = get().projectId) =>
        (await runProjectTransition(async () => {
          // 別のタブが編集中の指導箋を消すと、相手のオートセーブで復活する。
          // 断ったときに編集を失わないよう、保留中の保存を捨てる前に判定する
          if ((await listProjectIdsHeldElsewhere()).includes(projectId)) {
            throw new Error(PROJECT_DELETE_LOCKED_MESSAGE);
          }

          if (projectId !== get().projectId) {
            await deleteProjectFromDB(projectId);
            return true;
          }

          const hadUnsavedSnapshot = unsavedSnapshot !== null;
          // 保留中の保存が削除後に発火して、消したプロジェクトを復活させないよう捨てる
          cancelPendingAutosave();
          try {
            await deleteProjectFromDB(projectId);
          } catch (error) {
            // 未保存の編集を捨てたままにしないよう、保存の対象に戻す
            if (hadUnsavedSnapshot) {
              const snapshot = toSnapshot(get());
              if (get().isSaveFailed) {
                // 失敗の帯が出ているので、自動ではやり直さず「もう一度保存」を待つ
                unsavedSnapshot = snapshot;
                failedSave = { projectId, state: snapshot };
              } else {
                scheduleAutosave(projectId, snapshot);
              }
            }
            throw error;
          }

          // 残りのうち最新のプロジェクトを開く（なければ新しい空のプロジェクト）
          await openLatestProject();
          return true;
        })) ?? false,

      deleteImageAndClearReferences: async (imageId) => {
        // 画像の Blob は IndexedDB から消えるため、Undo で imageSource だけ戻ると参照切れになる。
        // そのためこの操作は履歴に積まず、履歴内の同じ画像への参照も空にする。
        set((state) => ({
          items: clearImageReferences(state.items, imageId),
          past: clearImageReferencesInHistory(state.past, imageId),
          future: clearImageReferencesInHistory(state.future, imageId),
        }));

        // IndexedDBから画像を削除
        await deleteImage(imageId);
      },

      // モバイルUI用アクション
      setMobileImageLibraryOpen: (open, targetItemId = null) =>
        set({
          mobileImageLibraryOpen: open,
          mobileImageLibraryTargetItemId: open ? targetItemId : null,
        }),

      setMobilePropertyPanelOpen: (open) =>
        set({
          mobilePropertyPanelOpen: open,
        }),
    };
  })
);

/**
 * オートセーブの設定
 *
 * @remarks
 * items, settings, meta の変更を監視し、
 * 変更があった場合に debounce 付きで保存を実行。
 * Undo / Redo で値が戻った場合もここで保存される（past / future だけの変化では保存しない）。
 */
useEditorStore.subscribe(
  (state) => ({
    items: state.items,
    settings: state.settings,
    meta: state.meta,
  }),
  () => {
    // 初期読み込み完了後かつプロジェクト切り替え・復元処理中でないときのみオートセーブを予約する
    // （別のタブが編集中のときは予約もしない）
    const state = useEditorStore.getState();
    if (
      state.isLoaded &&
      !state.isSwitchingProject &&
      state.editLock !== "held-elsewhere"
    ) {
      // 保存先はこの時点のプロジェクトID（実行時に読むと切り替え先へ書き込む恐れがある）
      scheduleAutosave(state.projectId, toSnapshot(state));
    }
  },
  { equalityFn: shallow }
);

// アプリ更新などの外部処理から保留中のオートセーブを確定できるよう登録する
registerAutosaveFlusher(
  async () => useEditorStore.getState().flushAutosave(),
  () => useEditorStore.getState().isSaveFailed
);

/**
 * 画面を離れるときに、待ち時間を打ち切って保存する
 *
 * @remarks
 * エディタを開いた後にアプリ内の別のページへ移ってから閉じても効くよう、
 * コンポーネントのフックではなくモジュールスコープで登録する
 */
if (typeof window !== "undefined") {
  const saveNow = () => {
    // 失敗は isSaveFailed の帯で知らせるため、ここでは捨てる
    flushPendingAutosave().catch(() => undefined);
  };

  // タブの切り替えや、スマートフォンでアプリを離れたとき（そのまま閉じられることがある）
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveNow();
  });

  window.addEventListener("beforeunload", (event) => {
    if (!hasUnsavedChanges()) return;
    saveNow();
    // 離脱直前の書き込みは完了が保証されないため、ブラウザの確認を出して保存の時間を作る
    event.preventDefault();
  });
}

/**
 * モジュール読み込み時にDBからプロジェクトを初期化
 *
 * @remarks
 * useEffect を使用せず、モジュールスコープで初期化を実行
 * クライアントサイドでのみ実行される
 */
if (typeof window !== "undefined") {
  void findInitialProject()
    .then((initial) => {
      if (initial) {
        useEditorStore.getState().openProject(initial.projectId, initial.data);
      } else {
        // DB が空の場合も openProject を通して一貫した状態遷移を保証する
        // （新しいプロジェクトはカードやタイトルを編集した時点で保存される）
        useEditorStore.getState().openProject(nanoid(), createNewProject());
      }
    })
    .catch(() => {
      // 以下のケースで DB の読み込みが失敗する可能性がある：
      // - ブラウザのストレージ制限やプライベートモードによる制限
      // - DB初期化中のタイミング競合（テスト環境含む）
      //
      // 失敗時は「UIを操作可能にする」最小限として isLoaded のみ true にする。
      // 保存先は初期値の新しい ID のままなので、編集しても既存のプロジェクトを上書きしない。
      useEditorStore.setState({ isLoaded: true });

      // 一時的な失敗（DB初期化中など）に備え、1回だけ遅延リトライする。
      // 成功すれば正しいデータで初期化される（この場合は読み込んだデータで上書きされる）。
      setTimeout(() => {
        void findInitialProject()
          .then((initial) => {
            if (initial) {
              useEditorStore
                .getState()
                .openProject(initial.projectId, initial.data);
            }
          })
          .catch(() => {
            // 2回目も失敗した場合は、空の状態のまま画面で知らせる
            useEditorStore.setState({ isLoadFailed: true });
          });
      }, 0);
    });
}
