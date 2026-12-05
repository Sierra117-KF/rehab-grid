/**
 * @rehab-grid/config - Next.js アプリ用 ESLint 設定
 *
 * base.mjs に eslint-config-next（core-web-vitals / typescript）と
 * Next.js 専用ルールを足したもの。apps/web・apps/desktop から使用する。
 * packages/* には掛けないため、base.mjs とは別のエントリにしている。
 *
 * `files` でアプリ配下に絞る方式は取らない。`files` は各パッケージの
 * eslint.config.mjs からの相対パスで評価されるため、`apps/**` のような
 * リポジトリルート基準のパターンはアプリ側の設定から見て一致しない。
 *
 * 使用例:
 * ```js
 * // apps/web/eslint.config.mjs
 * import { nextAppConfig } from "@rehab-grid/config/eslint/next";
 *
 * export default nextAppConfig.map((config) => ...); // tsconfigRootDir の上書きは base と同じ
 * ```
 */
import { defineConfig } from "eslint/config";
import nextConfig from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

import baseConfig from "./base.mjs";

/**
 * Next.js アプリ用の ESLint フラット設定
 *
 * eslint-config-next を base より前に置き、重なる設定（`settings.react.version`、
 * パーサー、TypeScript のルールの重大度など）は base 側を優先させる。
 * eslint-config-next は eslint-plugin-react / eslint-plugin-import を
 * その場で書き換えて同じ実体を返すため、base が登録するプラグインと衝突しない。
 */
export const nextAppConfig = defineConfig(
  ...nextConfig,
  ...nextTs,
  ...baseConfig,

  // ========================================================
  // Next.js専用ルール（core-web-vitals の warn を error に引き上げ）
  // ========================================================
  {
    name: "nextjs-app-rules",
    rules: {
      "@next/next/no-html-link-for-pages": "error",
      "@next/next/no-img-element": "error",
      "@next/next/no-sync-scripts": "error",
      "@next/next/no-css-tags": "error",
    },
  },
);
