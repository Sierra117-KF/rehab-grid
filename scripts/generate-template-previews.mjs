/**
 * 公式テンプレートの仕上がりサムネイル生成スクリプト
 *
 * 起動中の開発サーバーを Playwright（Chromium）で開き、テンプレートを 1 件ずつ適用して
 * キャンバスのカードのグリッドを撮影します。上端から 4:3 の範囲を幅 PREVIEW_WIDTH px の WebP にし、
 * packages/assets/templates/<path>/preview.webp に書き出します。
 * テンプレート選択の画面はこの画像を仕上がりのサムネイルとして表示します。
 *
 * 生成物はリポジトリにコミットします（ビルドや CI で Playwright を不要にするため）。
 * テンプレートを追加・変更したら再実行してください。
 *
 * 前提:
 *   開発サーバー（pnpm dev:web）が起動していること
 *
 * 使用方法:
 *   node scripts/generate-template-previews.mjs [--base-url http://localhost:3000]
 *
 * 生成後、起動中の開発サーバーへ反映するには
 *   pnpm --filter @rehab-grid/web copy-assets
 * を実行するか、開発サーバーを再起動してください。
 */

import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { chromium } from "playwright";
import sharp from "sharp";

/** 書き出す画像の幅（px）。2 列のモーダルで 1 枚 約 330px 幅を高解像度画面でも粗く見せない大きさ */
const PREVIEW_WIDTH = 480;

/** WebP の品質 */
const WEBP_QUALITY = 70;

/** 撮影するときのビューポート（デスクトップ表示） */
const VIEWPORT = { width: 1440, height: 1000 };

/** 同意ダイアログを出さないための localStorage のキー（`SECURITY_DISCLAIMER_VERSION_KEY`） */
const DISCLAIMER_VERSION_KEY = "rehabgrid_disclaimer_version";

/** 同意済みとして保存する文面のバージョン（`SECURITY_DISCLAIMER_VERSION`） */
const DISCLAIMER_VERSION = "1";

/** 同意した時刻を入れる localStorage のキー（`SECURITY_DISCLAIMER_TIMESTAMP_KEY`） */
const DISCLAIMER_TIMESTAMP_KEY = "rehabgrid_disclaimer_timestamp";

/** ヘッダーのテンプレートボタンのラベル（`TEMPLATE_BUTTON_LABEL`） */
const TEMPLATE_BUTTON_LABEL = "テンプレート";

const TEMPLATES_DIR = resolve(import.meta.dirname, "../packages/assets/templates");

const { values: args } = parseArgs({
  options: { "base-url": { type: "string", default: "http://localhost:3000" } },
});
const BASE_URL = args["base-url"];

/**
 * テンプレートの一覧（フォルダー名と表示名）を読む
 *
 * @remarks
 * 表示名は project.json の meta.title。`TEMPLATES` の name と一致することは
 * packages/core のテスト（lib/templates）で保証している
 */
async function listTemplates() {
  const entries = await readdir(TEMPLATES_DIR, { withFileTypes: true });
  const templates = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const json = JSON.parse(
      await readFile(join(TEMPLATES_DIR, entry.name, "project.json"), "utf8")
    );
    templates.push({ path: entry.name, name: json.meta.title });
  }
  return templates.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * グリッドの上端から 4:3 の撮影範囲（clip）を計算する
 */
async function getGridClip(grid) {
  const box = await grid.boundingBox();
  if (box === null) throw new Error("キャンバスのグリッドが見つかりません");
  return {
    x: box.x,
    y: box.y,
    width: box.width,
    height: Math.min(box.height, Math.round((box.width * 3) / 4)),
  };
}

/**
 * テンプレートを 1 件適用し、キャンバスを撮影して PNG のバッファを返す
 */
async function captureTemplate(browser, template) {
  // テンプレートごとに新しいコンテキストにする（IndexedDB が空になり、確認画面なしで適用される）
  const context = await browser.newContext({ viewport: VIEWPORT });
  try {
    await context.addInitScript(
      ([versionKey, version, timestampKey]) => {
        localStorage.setItem(versionKey, version);
        localStorage.setItem(timestampKey, Date.now().toString());
      },
      [DISCLAIMER_VERSION_KEY, DISCLAIMER_VERSION, DISCLAIMER_TIMESTAMP_KEY]
    );

    const page = await context.newPage();
    await page.goto(`${BASE_URL}/training`);

    await page
      .getByRole("button", { name: TEMPLATE_BUTTON_LABEL, exact: true })
      .click();

    // 空のキャンバスにも同じ名前のボタンが並ぶため、必ずモーダルの中から選ぶ
    const dialog = page.locator('[role="dialog"]');
    await dialog
      .locator("button", {
        has: page.getByRole("heading", { name: template.name, exact: true }),
      })
      .click();
    await dialog.waitFor({ state: "detached" });

    const grid = page.locator('[data-testid="canvas-grid"]');
    await grid.waitFor({ state: "visible" });

    // カードのホバー表示（複製ボタンなど）が写らないよう、マウスを画面の隅へ逃がす
    await page.mouse.move(0, 0);

    // フォントと、撮影範囲にかかるカードの画像が読み込まれるまで待つ
    // （カードの画像は遅延読み込みのため、画面外の画像は読み込まれない）
    await page.evaluate(() => document.fonts.ready);
    const estimatedClip = await getGridClip(grid);
    await page.waitForFunction((bottom) => {
      const images = [
        ...document.querySelectorAll('[data-testid="canvas-grid"] img'),
      ].filter((img) => img.getBoundingClientRect().top < bottom);
      return (
        images.length > 0 &&
        images.every((img) => img.complete && img.naturalWidth > 0)
      );
    }, estimatedClip.y + estimatedClip.height);

    // 画像読み込み後にレイアウトが動いた場合もずれないよう、撮影直前に座標を取り直す
    const clip = await getGridClip(grid);
    return await page.screenshot({ animations: "disabled", clip });
  } finally {
    await context.close();
  }
}

async function generateTemplatePreviews() {
  const templates = await listTemplates();
  const browser = await chromium.launch();
  let total = 0;

  try {
    for (const template of templates) {
      const png = await captureTemplate(browser, template);
      const output = join(TEMPLATES_DIR, template.path, "preview.webp");

      await sharp(png)
        .resize({ width: PREVIEW_WIDTH, withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY, effort: 6 })
        .toFile(output);

      const size = (await stat(output)).size;
      total += size;
      console.log(`${template.path}: ${(size / 1024).toFixed(1)}KB`);
    }
  } finally {
    await browser.close();
  }

  console.log(
    `\n✅ ${String(templates.length)} 枚を生成: 合計 ${(total / 1024).toFixed(1)}KB`
  );
}

generateTemplatePreviews().catch((err) => {
  console.error("❌ エラー:", err.message);
  process.exit(1);
});
