/**
 * Service Worker - リハぐり PWA
 *
 * オフライン動作を実現するためのService Worker。
 * このファイルはテンプレートで、generate-sw.mjs が CACHE_NAME のビルドIDを
 * 埋め込んで public/sw.js に出力します（public/sw.js は直接編集しないこと）。
 *
 * キャッシュ戦略（同一オリジンの GET のみ扱う）:
 * - /_next/static/ 配下（ファイル名にハッシュが付き中身が不変）: キャッシュ優先
 * - /images/samples/・/fonts/・/templates/ 配下（ビルド間でほぼ変わらない大きなアセット）: キャッシュ優先
 * - それ以外（HTML, アイコン等）: ネットワーク優先、失敗時はキャッシュ
 *
 * CACHE_NAME はビルドごとに変わるため、デプロイ後に新しい Service Worker が
 * activate された時点で旧ビルドのキャッシュはまとめて削除されます。
 * キャッシュ優先のアセットも、デプロイごとに 1 回だけ取り直す動きになります。
 *
 * 更新の流れ:
 * - 初回はインストール後そのまま有効になる
 * - 2 回目以降（デプロイ後）は新しい Service Worker が waiting のまま待機し、
 *   画面の「更新する」から SKIP_WAITING を受け取ったときだけ有効になる
 *   （開いているタブの裏で入れ替わり、旧版の JS や PDF Worker が動き続けるのを防ぐ）
 *
 * 注意:
 * - IndexedDBのデータはService Workerとは独立して永続化されます
 * - 画面・PDF 用フォントと全 JS チャンク（PDF Worker・PowerPoint 生成・ZIP 書き出し等の動的 import を含む）は
 *   インストール時にプリキャッシュするため、デプロイ直後にオフラインになっても PDF・PowerPoint を生成できます
 * - サンプル画像・テンプレートはプリキャッシュしません（使わない利用者にまで配らない）。
 *   オフラインで使えるのは一度表示したものだけです
 * - ハッシュの付かないファイルは、ネットワークから取るときに HTTP キャッシュを再検証する（cache: "no-cache"）。
 *   Cloudflare Pages は Cache-Control 未指定でも 4 時間のキャッシュを付けるため、
 *   そのまま fetch すると旧版を拾って新しい CACHE_NAME に閉じ込め、次のデプロイまで更新されなくなる
 */

const CACHE_NAME = "rehab-grid-__BUILD_ID__";

/**
 * キャッシュする静的アセット
 * Next.js static exportで生成されるファイルを想定
 */
const STATIC_ASSETS = [
  "/",
  "/training",
  "/privacy",
  "/terms",
  "/changelog",
  "/manifest.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
  "/icons/logo.png",
  // 画面・PDF 生成用フォント（packages/core の PDF_FONT_PATHS と揃える）
  "/fonts/NotoSansJP-Regular.woff",
  "/fonts/NotoSansJP-Bold.woff",
  // PDF 専用の追加フォント（packages/core の PDF_EXT_FONT_PATHS と揃える）
  "/fonts/NotoSansJP-Ext-Regular.woff",
  "/fonts/NotoSansJP-Ext-Bold.woff",
];

/**
 * インストール時にプリキャッシュする JS チャンク（/_next/static/chunks/ 配下のハッシュ付きファイルすべて）
 *
 * ビルド後に generate-sw.mjs --out が out/ から集めて埋め込む（開発サーバー用の public/sw.js では空）。
 * PDF Worker や PowerPoint 生成（pptxgenjs）・ZIP 書き出し（jszip）のチャンクは初めて使うときに読み込まれるため、
 * プリキャッシュしないとデプロイ直後のオフラインでは使えない
 */
const PRECACHE_CHUNKS = __PRECACHE_CHUNKS__;

/**
 * キャッシュ優先で返すパス接頭辞
 * - /_next/static/: ファイル名にハッシュが付き中身が不変
 * - それ以外: ビルド間でほぼ変わらない大きなアセット（CACHE_NAME の切り替えで取り直す）
 */
const CACHE_FIRST_PATH_PREFIXES = [
  "/_next/static/",
  "/images/samples/",
  "/fonts/",
  "/templates/",
];

/**
 * ハッシュの付かないファイルを取得するときの fetch オプション
 *
 * HTTP キャッシュがあっても必ずサーバーに確かめる（変わっていなければ 304 で中身は送られない）
 */
const REVALIDATE = { cache: "no-cache" };

/**
 * インストール時: 静的アセットをキャッシュ
 *
 * ハッシュの付かないアセットは HTTP キャッシュの旧版を新しい CACHE_NAME に保存しないよう再検証する。
 * PRECACHE_CHUNKS（/_next/static/chunks/）はハッシュ付きで不変のため HTTP キャッシュをそのまま使う。
 * 有効化は画面からの SKIP_WAITING を待つ（初回は待機する旧版がないのでそのまま有効になる）
 */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[SW] Caching static assets");
      return cache.addAll([
        ...STATIC_ASSETS.map((url) => new Request(url, REVALIDATE)),
        ...PRECACHE_CHUNKS,
      ]);
    })
  );
});

/**
 * 画面の「更新する」から呼ばれたときだけ、待機中の新しい Service Worker を有効にする
 */
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    event.waitUntil(self.skipWaiting());
  }
});

/**
 * アクティベーション時: 古いキャッシュを削除し、既存のクライアントを制御下に置く
 */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => {
              console.log("[SW] Deleting old cache:", name);
              return caches.delete(name);
            })
        );
      }),
      self.clients.claim(),
    ])
  );
});

/**
 * 成功したレスポンスを現在のビルドのキャッシュに保存する
 */
function putInCache(event, response) {
  if (!response.ok) return;
  const responseClone = response.clone();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone))
  );
}

/**
 * キャッシュから Worker のスクリプトを返すときに、要求の URL を引き継がせる
 *
 * Worker の location はレスポンスの URL になる。Turbopack の Worker は URL のハッシュ（#params=...）
 * から起動設定を読むため、ハッシュなしの URL で保存したキャッシュ（プリキャッシュなど）を
 * そのまま返すと "Missing worker bootstrap config" で起動できない。
 * URL を持たない新しいレスポンスにすると、ブラウザは要求の URL（ハッシュ付き）を使う
 */
function withRequestUrlForWorker(event, response) {
  if (event.request.destination !== "worker") return response;
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

/**
 * キャッシュ優先: キャッシュになければネットワークから取得して保存
 *
 * /_next/static/ はファイル名にハッシュが付き中身が変わらないので、HTTP キャッシュをそのまま使う
 */
async function cacheFirst(event, url) {
  const cachedResponse = await caches.match(event.request, {
    cacheName: CACHE_NAME,
  });
  if (cachedResponse) return withRequestUrlForWorker(event, cachedResponse);

  const response = url.pathname.startsWith("/_next/static/")
    ? await fetch(event.request)
    : await fetch(event.request, REVALIDATE);
  putInCache(event, response);
  return response;
}

/**
 * ネットワーク優先: オフライン時はキャッシュから返す
 *
 * HTML は再検証して取得する（HTTP キャッシュの旧版が、もう配信されていない旧ビルドのチャンクを読みに行かないように）
 */
async function networkFirst(event) {
  try {
    const response = await fetch(event.request, REVALIDATE);
    putInCache(event, response);
    return response;
  } catch (error) {
    const cachedResponse = await caches.match(event.request, {
      cacheName: CACHE_NAME,
    });
    if (cachedResponse) return cachedResponse;
    // 未訪問ページへの遷移はトップページで代替する
    if (event.request.mode === "navigate") {
      const fallback = await caches.match("/", { cacheName: CACHE_NAME });
      if (fallback) return fallback;
    }
    throw error;
  }
}

/**
 * フェッチ時: 同一オリジンの GET だけを扱い、それ以外はブラウザに任せる
 */
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (CACHE_FIRST_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(cacheFirst(event, url));
    return;
  }
  event.respondWith(networkFirst(event));
});
