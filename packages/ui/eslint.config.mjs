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
    name: "no-core-barrel",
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
          ],
        },
      ],
    },
  },
];
