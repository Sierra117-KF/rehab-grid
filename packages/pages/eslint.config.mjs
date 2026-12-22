import path from "node:path";
import { fileURLToPath } from "node:url";

import baseConfig from "@rehab-grid/config/eslint";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default [
  ...baseConfig.map((config) => {
    if (!config.languageOptions?.parserOptions) {
      return config;
    }
    return {
      ...config,
      languageOptions: {
        ...config.languageOptions,
        parserOptions: {
          ...config.languageOptions.parserOptions,
          tsconfigRootDir: __dirname,
        },
      },
    };
  }),
  {
    name: "no-editor-barrel",
    files: ["src/**/*.{ts,tsx}"],
    // TrainingPage はエディタ本体、index.ts はバレル定義なので対象外
    ignores: ["src/training/**", "src/index.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@rehab-grid/core",
              message:
                "バレルを読むとエディタのストアが初期化されます。@rehab-grid/core/lib/... などの個別パスを使ってください。",
            },
            {
              name: "@rehab-grid/ui",
              message:
                "バレルを読むとエディタのストアが初期化されます。@rehab-grid/ui/components/... の個別パスを使ってください。",
            },
          ],
        },
      ],
    },
  },
];
