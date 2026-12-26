/**
 * 共有アセット（packages/assets）を、実行したアプリの public/ にコピーする
 *
 * apps/web・apps/desktop の predev / prebuild / copy-assets から、アプリのディレクトリで実行する。
 */

import { cpSync, rmSync, mkdirSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const assetsDir = resolve(__dirname, "../packages/assets");
const appDir = process.cwd();
const publicDir = resolve(appDir, "public");

// コピー先を消してから書き直すため、アプリ以外のディレクトリでは実行しない
if (!existsSync(resolve(appDir, "next.config.ts"))) {
  console.error(
    `❌ next.config.ts がないため中止しました（アプリのディレクトリで実行してください）: ${appDir}`
  );
  process.exit(1);
}

/**
 * ディレクトリを削除してから再作成する（クリーンコピー用）
 * @param {string} dir - 対象ディレクトリパス
 */
const cleanDir = (dir) => {
  if (existsSync(dir)) {
    rmSync(dir, { recursive: true, force: true });
  }
  mkdirSync(dir, { recursive: true });
};

/**
 * ディレクトリが存在しない場合に作成する
 * @param {string} dir - 作成するディレクトリパス
 */
const ensureDir = (dir) => {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
};

// コピー先をクリーンアップ（古いファイルが残らないようにする）
cleanDir(`${publicDir}/fonts`);
cleanDir(`${publicDir}/images/samples`);
cleanDir(`${publicDir}/templates`);
ensureDir(`${publicDir}/icons`);

// アセットコピー
cpSync(`${assetsDir}/fonts`, `${publicDir}/fonts`, { recursive: true });
cpSync(`${assetsDir}/images/samples`, `${publicDir}/images/samples`, {
  recursive: true,
});
cpSync(`${assetsDir}/templates`, `${publicDir}/templates`, { recursive: true });
cpSync(`${assetsDir}/icons/logo.png`, `${publicDir}/icons/logo.png`);

console.log("✅ Shared assets copied successfully");
