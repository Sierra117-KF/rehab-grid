/**
 * 指導箋ごとの編集ロック（Web Locks API）
 *
 * 同じ指導箋を複数のタブで開いたとき、先に開いたタブだけが編集できるようにする。
 * ロックはタブが閉じる・クラッシュするとブラウザが自動で解放するため、後始末は要らない。
 *
 * @remarks
 * 取得の待機や奪取（steal）は行わないため、一度取ったロックが他のタブに奪われることはない。
 * 保持し続けるのは、タブを閉じるか別の指導箋のロックを取りにいくまで。
 */

/**
 * 編集ロックの状態
 *
 * - checking: 取得できるか確認中（編集はできる。保存は判定を待つ）
 * - acquired: このタブが編集できる
 * - held-elsewhere: 別のタブが編集中（このタブは読み取り専用）
 * - unsupported: Web Locks API が使えない環境（従来どおり編集できる）
 */
export type EditLockStatus =
  | "checking"
  | "acquired"
  | "held-elsewhere"
  | "unsupported";

/** ロック名の接頭辞（同一オリジンの全タブで共有される） */
const LOCK_NAME_PREFIX = "rehab-grid:project:";

/** 取得を試みている、または保持している指導箋の ID（取れなかったときは undefined に戻す） */
let targetProjectId: string | undefined;

/** targetProjectId のロックを保持しているか */
let isHeld = false;

/** 取得結果を受け取るコールバック */
type LockSettledCallback = (status: Exclude<EditLockStatus, "checking">) => void;

/** 保持しているロックを解放する関数 */
let releaseHeldLock: (() => void) | undefined;

/** 確認中の判定結果を待つコールバック一覧 */
let pendingCallbacks: LockSettledCallback[] = [];

/** 取得要求の世代番号（新しい要求が来たら古い要求の結果を反映しないために使う） */
let generation = 0;

/** 直近の取得要求の判定が終わると解決する Promise */
let settled: Promise<void> = Promise.resolve();

/**
 * 保持しているロックを解放する
 */
function releaseCurrentLock(): void {
  releaseHeldLock?.();
  releaseHeldLock = undefined;
  isHeld = false;
}

/**
 * 保持している編集ロックを手放し、確認中の要求があれば破棄する
 *
 * @remarks
 * ロック取得直後の読み込み失敗など、このタブを編集可能にできなかったときに呼ぶ
 */
export function releaseProjectLock(): void {
  releaseCurrentLock();
  targetProjectId = undefined;
  pendingCallbacks = [];
  generation += 1;
}

/**
 * 指導箋の編集ロックを取りにいく
 *
 * @remarks
 * 取れるかどうかは非同期で決まるため、即座に決まる状態を返し、判定結果は onSettled で知らせる。
 * 判定の前に別の ID で呼ばれた場合、古い要求の結果は onSettled に渡さず、取れていても即座に解放する。
 *
 * @param projectId - 編集する指導箋の ID
 * @param onSettled - 判定が終わったときに呼ばれる（後から別の要求が来た場合は呼ばれない）
 * @returns 即座に決まる状態（すでに同じ ID のロックを持っていれば acquired、確認を始めたら checking）
 */
export function acquireProjectLock(
  projectId: string,
  onSettled: LockSettledCallback
): EditLockStatus {
  // 非セキュアコンテキストや古いブラウザでは navigator.locks が無い
  if (typeof navigator === "undefined" || !("locks" in navigator)) {
    return "unsupported";
  }

  // 上書きインポートなど、同じ指導箋を開き直すときはロックを手放さない
  if (projectId === targetProjectId) {
    if (isHeld) return "acquired";
    // すでに同じ ID を確認中なら、同じ判定結果をこの呼び出し側にも知らせる
    pendingCallbacks.push(onSettled);
    return "checking";
  }

  releaseCurrentLock();
  targetProjectId = projectId;
  generation += 1;
  const requestGeneration = generation;
  const callbacks = [onSettled];
  pendingCallbacks = callbacks;

  settled = new Promise<void>((resolveSettled) => {
    navigator.locks
      .request(
        `${LOCK_NAME_PREFIX}${projectId}`,
        { ifAvailable: true },
        // 取れなかった・不要になったときは undefined を返して即座に解放し、
        // 取れたときは解放するまで解決しない Promise を返して保持し続ける
        (lock): Promise<void> | undefined => {
          // 判定中に別の指導箋へ移った（取れていても、コールバックを抜けると解放される）
          if (requestGeneration !== generation) {
            resolveSettled();
            return undefined;
          }

          if (lock === null) {
            // 次に同じ ID で呼ばれたときは取り直す
            targetProjectId = undefined;
            pendingCallbacks = [];
            resolveSettled();
            for (const callback of callbacks) {
              callback("held-elsewhere");
            }
            return undefined;
          }

          // onSettled 内で同期的に解放・切り替えが起きても手放せるよう、先に解放手段を用意する
          // （Promise のコンストラクタ関数は同期実行されるため、この時点で releaseHeldLock が埋まる）
          const holdPromise = new Promise<void>((release) => {
            releaseHeldLock = release;
          });
          isHeld = true;
          pendingCallbacks = [];
          resolveSettled();
          for (const callback of callbacks) {
            callback("acquired");
          }
          // この Promise が解決するまでロックを保持する
          return holdPromise;
        }
      )
      .catch(() => {
        // 要求自体が失敗した（ストレージが使えない等）。編集を止めずに従来どおり動かす
        if (requestGeneration === generation) {
          targetProjectId = undefined;
          pendingCallbacks = [];
          resolveSettled();
          for (const callback of callbacks) {
            callback("unsupported");
          }
          return;
        }
        resolveSettled();
      });
  });

  return "checking";
}

/**
 * 直近の取得要求の判定が終わるまで待つ
 *
 * @remarks
 * 判定中に予約されたオートセーブが、書き込んでよいかを決める前に呼ぶ
 */
export async function waitUntilLockSettled(): Promise<void> {
  await settled;
}

/**
 * 別のタブが編集中の指導箋の ID を調べる
 *
 * @remarks
 * 削除・全置換のように、開いていない指導箋も書き換える処理の前に呼ぶ。
 * Web Locks API が使えない・問い合わせに失敗した場合は、従来どおり処理を止めないよう空を返す
 *
 * @returns 別のタブがロックを持っている指導箋の ID
 */
export async function listProjectIdsHeldElsewhere(): Promise<string[]> {
  if (typeof navigator === "undefined" || !("locks" in navigator)) return [];
  // 自分の要求が判定中だと、自分のロックを他タブのものと誤認するため待つ
  await waitUntilLockSettled();
  try {
    const { held = [] } = await navigator.locks.query();
    const ownProjectId = isHeld ? targetProjectId : undefined;
    return held
      .map((lock) => lock.name ?? "")
      .filter((name) => name.startsWith(LOCK_NAME_PREFIX))
      .map((name) => name.slice(LOCK_NAME_PREFIX.length))
      .filter((projectId) => projectId !== ownProjectId);
  } catch {
    return [];
  }
}
