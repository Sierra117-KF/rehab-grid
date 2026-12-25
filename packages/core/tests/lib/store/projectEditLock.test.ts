/**
 * 指導箋ごとの編集ロック（Web Locks API）のユニットテスト
 *
 * jsdom には navigator.locks が無いため、同一オリジンの全タブで共有されるロックを
 * 1 つの Set で表すモックに置き換える
 */

import type * as ProjectEditLockModule from "@rehab-grid/core/lib/store/projectEditLock";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** ロックを取ったときにコールバックへ渡す値 */
type MockLock = { name: string; mode: LockMode };

/** ロック取得時のコールバック */
type LockCallback = (lock: MockLock | null) => Promise<void> | undefined;

/**
 * navigator.locks のモックを作る
 *
 * @remarks
 * ifAvailable の要求だけを扱う。実物と同じく、コールバックは非同期で呼ばれ、
 * コールバックが返した Promise が解決するまでロックを保持する
 */
function createMockLockManager() {
  const heldNames = new Set<string>();
  const request = vi.fn(
    async (name: string, _options: LockOptions, callback: LockCallback) => {
      await Promise.resolve();
      if (heldNames.has(name)) {
        await callback(null);
        return;
      }
      heldNames.add(name);
      try {
        await callback({ name, mode: "exclusive" });
      } finally {
        heldNames.delete(name);
      }
    }
  );
  const query = vi.fn(
    async (): Promise<LockManagerSnapshot> =>
      Promise.resolve({
        held: [...heldNames].map((name) => ({ name })),
        pending: [],
      })
  );
  return { heldNames, request, query };
}

/** テスト対象のモジュール（ロックの保持状態をテストごとに初期化するため毎回読み込み直す） */
let lockModule: typeof ProjectEditLockModule;
let lockManager: ReturnType<typeof createMockLockManager>;

/** 指導箋 ID からロック名を作る */
const lockName = (projectId: string) => `rehab-grid:project:${projectId}`;

/** 非同期の取得・解放が終わるまで待つ */
const flush = async () => {
  await lockModule.waitUntilLockSettled();
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
};

describe("projectEditLock", () => {
  beforeEach(async () => {
    vi.resetModules();
    lockModule = await import("@rehab-grid/core/lib/store/projectEditLock");
    lockManager = createMockLockManager();
    Object.defineProperty(navigator, "locks", {
      value: lockManager,
      configurable: true,
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, "locks");
  });

  it("navigator.locks が無い環境では unsupported を返し、判定のコールバックも呼ばない", () => {
    Reflect.deleteProperty(navigator, "locks");
    const onSettled = vi.fn();

    expect(lockModule.acquireProjectLock("project-a", onSettled)).toBe(
      "unsupported"
    );
    expect(onSettled).not.toHaveBeenCalled();
  });

  it("誰も持っていなければ checking を返し、取れたら acquired を知らせて保持し続ける", async () => {
    const onSettled = vi.fn();

    expect(lockModule.acquireProjectLock("project-a", onSettled)).toBe(
      "checking"
    );
    await flush();

    expect(onSettled).toHaveBeenCalledExactlyOnceWith("acquired");
    expect(lockManager.heldNames.has(lockName("project-a"))).toBeTruthy();
    expect(lockManager.request).toHaveBeenCalledWith(
      lockName("project-a"),
      { ifAvailable: true },
      expect.any(Function)
    );
  });

  it("別のタブが持っていれば held-elsewhere を知らせる", async () => {
    lockManager.heldNames.add(lockName("project-a"));
    const onSettled = vi.fn();

    lockModule.acquireProjectLock("project-a", onSettled);
    await flush();

    expect(onSettled).toHaveBeenCalledExactlyOnceWith("held-elsewhere");
  });

  it("すでに同じ ID のロックを持っていれば、取り直さずに acquired を返す", async () => {
    lockModule.acquireProjectLock("project-a", vi.fn());
    await flush();
    lockManager.request.mockClear();

    expect(lockModule.acquireProjectLock("project-a", vi.fn())).toBe(
      "acquired"
    );
    expect(lockManager.request).not.toHaveBeenCalled();
    expect(lockManager.heldNames.has(lockName("project-a"))).toBeTruthy();
  });

  it("取れなかった ID でもう一度呼ぶと取り直し、相手が手放していれば acquired になる", async () => {
    lockManager.heldNames.add(lockName("project-a"));
    lockModule.acquireProjectLock("project-a", vi.fn());
    await flush();

    lockManager.heldNames.delete(lockName("project-a"));
    const onSettled = vi.fn();
    expect(lockModule.acquireProjectLock("project-a", onSettled)).toBe(
      "checking"
    );
    await flush();

    expect(onSettled).toHaveBeenCalledExactlyOnceWith("acquired");
  });

  it("別の ID を開くと、前の指導箋のロックを解放する", async () => {
    lockModule.acquireProjectLock("project-a", vi.fn());
    await flush();

    lockModule.acquireProjectLock("project-b", vi.fn());
    await flush();

    expect(lockManager.heldNames.has(lockName("project-a"))).toBeFalsy();
    expect(lockManager.heldNames.has(lockName("project-b"))).toBeTruthy();
  });

  it("判定中に別の ID で呼ばれたら、古い結果は知らせず、取れていても即座に解放する", async () => {
    const onSettledA = vi.fn();
    const onSettledB = vi.fn();

    lockModule.acquireProjectLock("project-a", onSettledA);
    lockModule.acquireProjectLock("project-b", onSettledB);
    await flush();

    expect(onSettledA).not.toHaveBeenCalled();
    expect(onSettledB).toHaveBeenCalledExactlyOnceWith("acquired");
    expect(lockManager.heldNames.has(lockName("project-a"))).toBeFalsy();
    expect(lockManager.heldNames.has(lockName("project-b"))).toBeTruthy();
  });

  it("waitUntilLockSettled は直近の要求の判定が終わるまで解決しない", async () => {
    const onSettled = vi.fn();
    lockModule.acquireProjectLock("project-a", onSettled);

    await lockModule.waitUntilLockSettled();

    expect(onSettled).toHaveBeenCalledExactlyOnceWith("acquired");
  });

  it("要求自体が失敗したら、編集を止めないよう unsupported を知らせる", async () => {
    lockManager.request.mockRejectedValueOnce(new Error("SecurityError"));
    const onSettled = vi.fn();

    lockModule.acquireProjectLock("project-a", onSettled);
    await flush();

    expect(onSettled).toHaveBeenCalledExactlyOnceWith("unsupported");
  });

  it("同じ ID の確認中に追加で呼ばれたら、新しい要求は出さず両方のコールバックへ結果を知らせる", async () => {
    const first = vi.fn();
    const second = vi.fn();

    expect(lockModule.acquireProjectLock("project-a", first)).toBe("checking");
    expect(lockModule.acquireProjectLock("project-a", second)).toBe("checking");
    await flush();

    expect(lockManager.request).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledExactlyOnceWith("acquired");
    expect(second).toHaveBeenCalledExactlyOnceWith("acquired");
  });

  it("releaseProjectLock は保持しているロックを解放し、次に同じ ID で取り直せる", async () => {
    lockModule.acquireProjectLock("project-a", vi.fn());
    await flush();
    expect(lockManager.heldNames.has(lockName("project-a"))).toBeTruthy();

    lockModule.releaseProjectLock();
    await flush();
    expect(lockManager.heldNames.has(lockName("project-a"))).toBeFalsy();

    const onSettled = vi.fn();
    expect(lockModule.acquireProjectLock("project-a", onSettled)).toBe(
      "checking"
    );
    await flush();
    expect(onSettled).toHaveBeenCalledExactlyOnceWith("acquired");
  });

  it("onSettled 内で同期的に解放されても、取得したロックが手放される", async () => {
    lockModule.acquireProjectLock("project-a", () => {
      lockModule.releaseProjectLock();
    });
    await flush();

    expect(lockManager.heldNames.has(lockName("project-a"))).toBeFalsy();
  });

  describe("listProjectIdsHeldElsewhere", () => {
    it("自分のロックは含めず、別のタブが持つロックの指導箋だけを返す", async () => {
      lockManager.heldNames.add(lockName("project-b"));
      lockModule.acquireProjectLock("project-a", vi.fn());
      await flush();

      await expect(lockModule.listProjectIdsHeldElsewhere()).resolves.toEqual([
        "project-b",
      ]);
    });

    it("自分の要求が判定中なら、終わるまで待ってから自分のロックを除く", async () => {
      lockModule.acquireProjectLock("project-a", vi.fn());

      await expect(lockModule.listProjectIdsHeldElsewhere()).resolves.toEqual(
        []
      );
      expect(lockManager.heldNames.has(lockName("project-a"))).toBeTruthy();
    });

    it("開こうとして取れなかった指導箋は、別のタブのものとして返す", async () => {
      lockManager.heldNames.add(lockName("project-a"));
      lockModule.acquireProjectLock("project-a", vi.fn());
      await flush();

      await expect(lockModule.listProjectIdsHeldElsewhere()).resolves.toEqual([
        "project-a",
      ]);
    });

    it("指導箋のものではないロックは無視する", async () => {
      lockManager.heldNames.add("other-app:project-a");

      await expect(lockModule.listProjectIdsHeldElsewhere()).resolves.toEqual(
        []
      );
    });

    it("問い合わせに失敗したときは、処理を止めないよう空を返す", async () => {
      lockManager.heldNames.add(lockName("project-b"));
      lockManager.query.mockRejectedValueOnce(new Error("SecurityError"));

      await expect(lockModule.listProjectIdsHeldElsewhere()).resolves.toEqual(
        []
      );
    });

    it("navigator.locks が無い環境では空を返す", async () => {
      Reflect.deleteProperty(navigator, "locks");

      await expect(lockModule.listProjectIdsHeldElsewhere()).resolves.toEqual(
        []
      );
    });
  });
});
