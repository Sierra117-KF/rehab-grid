/**
 * Service Worker 生成スクリプト
 *
 * scripts/sw.template.js の __BUILD_ID__ と __PRECACHE_CHUNKS__ を置き換えて出力する。
 *
 * - 引数なし（predev / prebuild）: public/sw.js を出力する。ビルド前でチャンクはまだ分からないので空
 * - --out（postbuild）: next build の出力（out/_next/static/chunks/）にある全 JS チャンクを、
 *   インストール時にプリキャッシュする一覧として out/sw.js に埋め込む
 *   （デプロイ直後にオフラインになっても、PDF Worker や動的 import される PowerPoint 生成・ZIP 書き出しを使えるようにするため）
 */

import { readdirSync, readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const templatePath = resolve(__dirname, "sw.template.js");
const packageJsonPath = resolve(__dirname, "../package.json");
const outDir = resolve(__dirname, "../out");
const isPostBuild = process.argv.includes("--out");

/**
 * out/ の全 JS チャンク（/_next/ からの絶対パス）を集める
 *
 * 動的 import のチャンク（pptxgenjs・jszip 等）は複数機能で共有されやすく、
 * 出力内容から機能ごとに見分けると取りこぼしや Turbopack の出力形式変更に弱くなるため、まとめて対象にする。
 * 見つからなければビルドを失敗させて気付けるようにする
 */
function findPrecacheChunks() {
  const chunksDir = resolve(outDir, "_next/static/chunks");
  const chunks = readdirSync(chunksDir)
    .filter((file) => file.endsWith(".js"))
    .map((file) => `/_next/static/chunks/${file}`);

  if (chunks.length === 0) {
    throw new Error(
      "JS チャンクが out/_next/static/chunks/ に見つかりません（Next.js / Turbopack の出力形式が変わった可能性があります）"
    );
  }
  return chunks.sort();
}

// ビルドごとに一意な識別子（バージョン + ビルド日時）。
// CACHE_NAME が変わることで、デプロイ後に旧ビルドのキャッシュが削除される
const { version } = JSON.parse(readFileSync(packageJsonPath, "utf8"));
const buildTime = new Date().toISOString().replace(/[-:.]/g, "");
const buildId = `${version}-${buildTime}`;

const template = readFileSync(templatePath, "utf8");
for (const placeholder of ["__BUILD_ID__", "__PRECACHE_CHUNKS__"]) {
  if (!template.includes(placeholder)) {
    throw new Error(`sw.template.js に ${placeholder} が見つかりません`);
  }
}

const precacheChunks = isPostBuild ? findPrecacheChunks() : [];
const outputPath = isPostBuild
  ? resolve(outDir, "sw.js")
  : resolve(__dirname, "../public/sw.js");

const header =
  "// このファイルは scripts/generate-sw.mjs が自動生成します。編集は scripts/sw.template.js へ。\n";
writeFileSync(
  outputPath,
  header +
    template
      .replaceAll("__BUILD_ID__", buildId)
      .replaceAll("__PRECACHE_CHUNKS__", JSON.stringify(precacheChunks))
);

console.log(
  `✅ Service Worker generated: ${outputPath} (cache: rehab-grid-${buildId}, precached chunks: ${String(precacheChunks.length)})`
);
