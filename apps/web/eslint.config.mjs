import path from "node:path";
import { fileURLToPath } from "node:url";

import { nextAppConfig } from "@rehab-grid/config/eslint/next";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default nextAppConfig.map((config) => {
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
});
