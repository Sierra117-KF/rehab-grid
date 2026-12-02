/**
 * Gemini API 経由で Rehab-Grid のサンプル画像を生成するヘルパースクリプト
 *
 * 特徴:
 * - API キーは環境変数 GEMINI_API_KEY からのみ取得（CLI 引数・ファイル読み込み非対応）
 * - 認証は x-goog-api-key HTTP ヘッダーで送信（URL クエリに含めない）
 * - エラーログにも API キー文字列を出力しない
 * - 思考プロセス（thought: true）の中間画像を除外し、最終出力画像のみを保存
 *
 * 使用方法:
 *   node .agents/skills/generate-sample-image/scripts/generate-sample-api.mjs \
 *     --output <outputPath> \
 *     --ref <modelRefPath> --ref <categoryRefPath> \
 *     --prompt-file <promptFilePath> \
 *     [--model gemini-nano-banana-2.1] \
 *     [--aspect 16:9] \
 *     [--size 1K] \
 *     [--thinking minimal|medium|high]
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { parseArgs } from "node:util";

/** Gemini API ベース URL */
const API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

/** デフォルトの画像生成モデル ID */
const DEFAULT_MODEL = "gemini-nano-banana-2.1";

/** デフォルトのアスペクト比 */
const DEFAULT_ASPECT_RATIO = "16:9";

/** デフォルトの出力解像度バケット（16:9 で 1376x768px 相当） */
const DEFAULT_IMAGE_SIZE = "1K";

/** 有効な解像度バケット（大文字 K が必須） */
const VALID_IMAGE_SIZES = new Set(["1K", "2K", "4K"]);

/** 有効な思考レベル */
const VALID_THINKING_LEVELS = new Set(["MINIMAL", "MEDIUM", "HIGH"]);

/** リクエストタイムアウト（3 分） */
const REQUEST_TIMEOUT_MS = 180_000;

/** 入力参照画像の拡張子 → MIME タイプ対応表 */
const INPUT_MIME_BY_EXT = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".heic": "image/heic",
  ".heif": "image/heif",
};

/** 出力画像の MIME タイプ → 拡張子対応表 */
const OUTPUT_EXT_BY_MIME = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

/**
 * 使い方を標準エラー出力に表示する
 */
function printUsage() {
  console.error(
    [
      "使用方法:",
      "  node generate-sample-api.mjs --output <path> (--prompt <text> | --prompt-file <path>) [--ref <imagePath> ...]",
      "",
      "オプション:",
      `  --model <id>         モデル ID（既定: ${DEFAULT_MODEL}）`,
      `  --aspect <ratio>     アスペクト比（既定: ${DEFAULT_ASPECT_RATIO}）`,
      `  --size <1K|2K|4K>    解像度バケット（既定: ${DEFAULT_IMAGE_SIZE}）`,
      "  --thinking <level>   思考レベル（minimal / medium / high、未指定時はモデル既定）",
      "  --ref <path>         参照画像パス（複数回指定可）",
      "  --prompt <text>      生成プロンプト文字列",
      "  --prompt-file <path> 生成プロンプトを記述した UTF-8 テキストファイル",
      "  --output <path>      出力先ファイルパス",
      "",
      "環境変数:",
      "  GEMINI_API_KEY       Google AI Studio / Gemini API キー（必須）",
    ].join("\n")
  );
}

/**
 * 参照画像を読み込み、Gemini API の inlineData パーツへ変換する
 */
async function loadReferenceImagePart(refPath) {
  const absPath = resolve(refPath);
  const ext = extname(absPath).toLowerCase();
  const mimeType = INPUT_MIME_BY_EXT[ext];

  if (!mimeType) {
    throw new Error(
      `未対応の参照画像形式です: ${absPath}（対応形式: ${Object.keys(INPUT_MIME_BY_EXT).join(", ")}）`
    );
  }

  const bytes = await readFile(absPath);
  return {
    inlineData: {
      mimeType,
      data: bytes.toString("base64"),
    },
  };
}

/**
 * 出力ファイルパスの拡張子をレスポンスの実 MIME タイプと整合させる
 */
function resolveActualOutputPath(requestedPath, mimeType) {
  const absPath = resolve(requestedPath);
  const expectedExt = OUTPUT_EXT_BY_MIME[mimeType];
  if (!expectedExt) {
    return absPath;
  }

  const currentExt = extname(absPath).toLowerCase();
  if (!currentExt) {
    return `${absPath}${expectedExt}`;
  }
  if (
    currentExt === expectedExt ||
    (currentExt === ".jpeg" && expectedExt === ".jpg")
  ) {
    return absPath;
  }

  // 拡張子と実バイナリ形式が食い違う場合はビューア互換のため実形式の拡張子へ揃える
  return `${absPath.slice(0, -currentExt.length)}${expectedExt}`;
}

/**
 * メイン処理
 */
async function generateSampleImage() {
  const { values } = parseArgs({
    options: {
      output: { type: "string", short: "o" },
      prompt: { type: "string", short: "p" },
      "prompt-file": { type: "string", short: "f" },
      ref: { type: "string", short: "r", multiple: true },
      model: { type: "string", short: "m", default: DEFAULT_MODEL },
      aspect: { type: "string", short: "a", default: DEFAULT_ASPECT_RATIO },
      size: { type: "string", short: "s", default: DEFAULT_IMAGE_SIZE },
      thinking: { type: "string", short: "t" },
      help: { type: "boolean", short: "h", default: false },
    },
    strict: true,
  });

  if (values.help) {
    printUsage();
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "環境変数 GEMINI_API_KEY が設定されていません。Windows のユーザー環境変数に設定してから実行してください。"
    );
  }

  if (!values.output) {
    printUsage();
    throw new Error("--output の指定が必要です。");
  }

  if (values.prompt && values["prompt-file"]) {
    throw new Error("--prompt と --prompt-file は同時に指定できません。");
  }

  let promptText = values.prompt?.trim() ?? "";
  if (values["prompt-file"]) {
    const promptFilePath = resolve(values["prompt-file"]);
    promptText = (await readFile(promptFilePath, "utf8")).trim();
  }
  if (!promptText) {
    printUsage();
    throw new Error("--prompt または --prompt-file でプロンプトを指定してください。");
  }

  const imageSize = values.size.toUpperCase();
  if (!VALID_IMAGE_SIZES.has(imageSize)) {
    throw new Error(
      `--size が不正です: ${values.size}（指定可能: ${[...VALID_IMAGE_SIZES].join(", ")}）`
    );
  }

  let thinkingLevel;
  if (values.thinking) {
    const normalized = values.thinking.toUpperCase();
    if (!VALID_THINKING_LEVELS.has(normalized)) {
      throw new Error(
        `--thinking が不正です: ${values.thinking}（指定可能: minimal, medium, high）`
      );
    }
    thinkingLevel = normalized;
  }

  const refPaths = values.ref ?? [];
  const refParts = await Promise.all(refPaths.map(loadReferenceImagePart));

  const generationConfig = {
    responseModalities: ["TEXT", "IMAGE"],
    imageConfig: {
      aspectRatio: values.aspect,
      imageSize,
    },
    ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
  };

  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: promptText }, ...refParts],
      },
    ],
    generationConfig,
  };

  const endpoint = `${API_BASE_URL}/${encodeURIComponent(values.model)}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const responseText = await response.text();
  let responseJson = null;
  try {
    responseJson = JSON.parse(responseText);
  } catch {
    // 非 JSON 応答の場合はステータスコードと本文先頭のみ扱う
  }

  if (!response.ok) {
    const apiMessage =
      responseJson?.error?.message ||
      responseText.slice(0, 300) ||
      "不明なエラー";
    throw new Error(
      `Gemini API エラー (HTTP ${response.status}): ${apiMessage}`
    );
  }

  const candidate = responseJson?.candidates?.[0];
  const parts = candidate?.content?.parts ?? [];

  // 思考プロセス（thought: true）の中間画像を除外し、最終出力の画像・テキストを抽出
  let finalImage = null;
  const textNotes = [];
  for (const part of parts) {
    if (part.thought === true) {
      continue;
    }
    const inline = part.inlineData ?? part.inline_data;
    if (inline?.data) {
      finalImage = {
        mimeType: inline.mimeType ?? inline.mime_type ?? "image/png",
        data: inline.data,
      };
    } else if (typeof part.text === "string" && part.text.trim()) {
      textNotes.push(part.text.trim());
    }
  }

  if (!finalImage) {
    const blockReason = responseJson?.promptFeedback?.blockReason;
    const finishReason = candidate?.finishReason;
    const details = [
      blockReason ? `blockReason=${blockReason}` : null,
      finishReason ? `finishReason=${finishReason}` : null,
      textNotes.length > 0 ? `modelText=${textNotes.join(" / ")}` : null,
    ]
      .filter(Boolean)
      .join(", ");
    throw new Error(
      `レスポンスに画像データが含まれていません${details ? ` (${details})` : ""}`
    );
  }

  const actualOutputPath = resolveActualOutputPath(
    values.output,
    finalImage.mimeType
  );
  await mkdir(dirname(actualOutputPath), { recursive: true });

  const imageBuffer = Buffer.from(finalImage.data, "base64");
  await writeFile(actualOutputPath, imageBuffer);

  const sizeKb = (imageBuffer.length / 1024).toFixed(1);
  console.log(
    `✅ 生成完了: ${actualOutputPath} (model=${values.model}, mime=${finalImage.mimeType}, ${sizeKb}KB)`
  );

  if (responseJson?.usageMetadata) {
    const { promptTokenCount, candidatesTokenCount, totalTokenCount } =
      responseJson.usageMetadata;
    console.log(
      `ℹ️ トークン使用量: prompt=${promptTokenCount ?? "-"}, candidates=${candidatesTokenCount ?? "-"}, total=${totalTokenCount ?? "-"}`
    );
  }

  if (textNotes.length > 0) {
    console.log(`📝 モデル補足: ${textNotes.join(" / ")}`);
  }
}

generateSampleImage().catch((err) => {
  console.error("❌ 生成エラー:", err.message);
  process.exit(1);
});
