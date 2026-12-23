import path from "node:path";
import { fileURLToPath } from "node:url";

import { nextAppConfig } from "@rehab-grid/config/eslint/next";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default [
  ...nextAppConfig.map((config) => {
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
            {
              name: "@rehab-grid/pages",
              message:
                "バレルを読むとエディタのストアが初期化されます。@rehab-grid/pages/privacy などの個別パスを使ってください。",
            },
          ],
        },
      ],
    },
  },
];
