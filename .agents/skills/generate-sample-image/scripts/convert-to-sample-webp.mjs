/**
 * 生成されたサンプル画像を Rehab-Grid 規格の WebP に変換して配置するヘルパースクリプト
 *
 * 仕様（packages/assets/README.md 準拠）:
 * - 長辺 1200px 以下（アスペクト比維持・拡大なし）
 * - WebP 形式、ファイルサイズ 50KB 以下を目標に品質を自動調整
 *
 * 使用方法:
 *   node .agents/skills/generate-sample-image/scripts/convert-to-sample-webp.mjs <inputPath> <outputPath>
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import sharp from "sharp";

/** 長辺の最大ピクセル数 */
const MAX_LONG_SIDE = 1200;

/** 推奨ファイルサイズ上限（50KB） */
const TARGET_MAX_BYTES = 50 * 1024;

/** 試行する WebP 品質の段階（高い品質から順に 50KB 以下になるまで試す） */
const QUALITY_STEPS = [82, 75, 68, 60];

async function convertToSampleWebp() {
  const [, , inputArg, outputArg] = process.argv;
  if (!inputArg || !outputArg) {
    console.error(
      "使用方法: node convert-to-sample-webp.mjs <inputPath> <outputPath>"
    );
    process.exit(1);
  }

  const inputPath = resolve(inputArg);
  const outputPath = resolve(outputArg);

  await mkdir(dirname(outputPath), { recursive: true });

  const resized = sharp(inputPath).resize(MAX_LONG_SIDE, MAX_LONG_SIDE, {
    fit: "inside",
    withoutEnlargement: true,
  });

  let selectedBuffer = null;
  let selectedQuality = QUALITY_STEPS[QUALITY_STEPS.length - 1];

  for (const quality of QUALITY_STEPS) {
    const buffer = await resized
      .clone()
      .webp({ quality, effort: 6 })
      .toBuffer();

    selectedBuffer = buffer;
    selectedQuality = quality;

    if (buffer.length <= TARGET_MAX_BYTES) {
      break;
    }
  }

  await writeFile(outputPath, selectedBuffer);
  const meta = await sharp(selectedBuffer).metadata();
  const sizeKb = (selectedBuffer.length / 1024).toFixed(1);
  const warning =
    selectedBuffer.length > TARGET_MAX_BYTES ? " ⚠️ 50KB超過" : "";

  console.log(
    `✅ 変換完了: ${outputPath} (${meta.width}x${meta.height}, quality=${selectedQuality}, ${sizeKb}KB)${warning}`
  );
}

convertToSampleWebp().catch((err) => {
  console.error("❌ 変換エラー:", err.message);
  process.exit(1);
});
