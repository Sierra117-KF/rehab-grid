/**
 * Oxlint 設定（全パッケージ共通）
 *
 * 設定はこの 1 ファイルに集約する。パッケージごとの違いは `overrides` の `files`
 * （リポジトリルートからの相対パス）で表す。型情報を使うルールは、各ファイルに最も近い
 * tsconfig.json を Oxlint が自動で見つけて評価する。
 *
 * AI エージェントを含む全員に規約を守らせるためのものなので、警告も失敗として扱う。
 */
import { defineConfig } from "oxlint";

const TS_FILES = "**/*.{ts,tsx}";

const TEST_FILES = [
  "**/*.test.{ts,tsx}",
  "**/*.spec.{ts,tsx}",
  "**/tests/**/*.{ts,tsx}",
];

/** 外部へ通信できる API。製品の前提（外部送信ゼロ）を守るために使用を禁止する */
const NETWORK_MESSAGE =
  "外部への通信は禁止です（完全クライアントサイド動作が製品の前提）。同梱ファイルの読み込みに限り、oxlint.config.ts の例外に追加できます。";
const NETWORK_CONSTRUCTORS = [
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
  "WebTransport",
  "RTCPeerConnection",
];
const NETWORK_GLOBALS = NETWORK_CONSTRUCTORS.map((name) => ({
  name,
  message: NETWORK_MESSAGE,
}));

/** パッケージのバレルからの import を禁止する設定を作る */
const restrictBarrels = (...names: string[]) =>
  [
    "error",
    {
      paths: names.map((name) => ({
        name,
        message: `バレルを読むとエディタのストアが初期化されます。${name}/... の個別パスを使ってください。`,
      })),
    },
  ] as const;

export default defineConfig({
  plugins: [
    "eslint",
    "typescript",
    "unicorn",
    "oxc",
    "react",
    "nextjs",
    "import",
    "jsx-a11y",
    "promise",
  ],
  jsPlugins: [
    "eslint-plugin-simple-import-sort",
    "./packages/config/oxlint/local-rules.js",
    // jsdoc は内蔵プラグインの予約名。require-jsdoc などが内蔵にないため別名で読み込む
    { name: "jsdoc-js", specifier: "eslint-plugin-jsdoc" },
  ],
  options: {
    typeAware: true,
    denyWarnings: true,
    reportUnusedDisableDirectives: "error",
  },
  env: { browser: true, node: true, es2024: true },
  settings: { react: { version: "19.2" } },
  ignorePatterns: [
    "**/.next/**",
    "**/out/**",
    "**/dist/**",
    "**/build/**",
    "**/coverage/**",
    "**/public/**",
    "**/scripts/**",
    "**/src-tauri/**",
    "**/next-env.d.ts",
    "**/next.config.*",
    "**/vitest.config.*",
    "**/postcss.config.*",
  ],

  categories: { correctness: "error", suspicious: "error" },

  rules: {
    // ------------------------------------------------------
    // カテゴリで有効になるうち、このプロジェクトに合わないもの
    // ------------------------------------------------------
    "import/no-named-as-default": "off", // Dexie のように同名の名前付きエクスポートがあるだけで誤検出する
    "import/no-unassigned-import": "off", // CSS とテストの setup は副作用のための import
    "jsx-a11y/control-has-associated-label": "off", // htmlFor と id で結んだラベルを認識できない
    "jsx-a11y/prefer-tag-over-role": "off", // role が正しければよく、タグの置き換えまでは求めない
    "no-underscore-dangle": "off", // 未使用の引数・変数は _ で始める規約
    "promise/always-return": "off", // 値を返さない then() は意図的なもの
    "promise/no-callback-in-promise": "off",
    "react/exhaustive-effect-dependencies": "off", // 再計測のきっかけとして依存に加える書き方を認める
    "react/iframe-missing-sandbox": "off", // sandbox を付けるとブラウザ内蔵の PDF ビューアが動かない
    "react/react-in-jsx-scope": "off", // 新しい JSX 変換では不要
    "typescript/consistent-return": "off", // tsconfig の noImplicitReturns で検査する
    "typescript/no-unsafe-type-assertion": "off", // 既存の該当が 100 件以上あるため見送り
    "unicorn/consistent-function-scoping": "off",
    "unicorn/no-array-reverse": "off", // 代わりの toReversed / toSorted は target（ES2022）にない
    "unicorn/no-array-sort": "off",
    "unicorn/prefer-add-event-listener": "off",
    "unicorn/require-post-message-target-origin": "off", // Worker の postMessage を誤検出する

    // ------------------------------------------------------
    // 製品の制約
    // ------------------------------------------------------
    "no-restricted-globals": [
      "error",
      { name: "fetch", message: NETWORK_MESSAGE },
      ...NETWORK_GLOBALS,
    ],
    "no-restricted-properties": [
      "error",
      // window / globalThis / self など、どのオブジェクトから参照しても禁止する
      ...["fetch", "sendBeacon", ...NETWORK_CONSTRUCTORS].map((property) => ({
        property,
        message: NETWORK_MESSAGE,
      })),
    ],
    "local/no-disable-directive": "error",
    "local/no-use-effect": "error",
    "local/naming-convention": "error",

    // ------------------------------------------------------
    // 堅牢性
    // ------------------------------------------------------
    eqeqeq: ["error", "always", { null: "ignore" }],
    "no-array-constructor": "error",
    "no-case-declarations": "error",
    "no-console": "error",
    "no-empty": "error",
    "no-empty-function": "error",
    "no-fallthrough": "error",
    "no-irregular-whitespace": [
      "error",
      {
        skipStrings: true,
        skipComments: false,
        skipRegExps: true,
        skipTemplates: true,
      },
    ],
    "no-new-func": "error",
    "no-param-reassign": "error",
    "no-proto": "error",
    "no-prototype-builtins": "error",
    "no-regex-spaces": "error",
    "no-unreachable-loop": "error",
    "no-unused-vars": [
      "error",
      {
        vars: "all",
        varsIgnorePattern: "^_",
        args: "after-used",
        argsIgnorePattern: "^_",
        caughtErrors: "all",
        caughtErrorsIgnorePattern: "^_",
      },
    ],
    "no-var": "error",
    "prefer-const": "error",
    "prefer-destructuring": [
      "error",
      { array: false, object: true },
      { enforceForRenamedProperties: false },
    ],
    "prefer-rest-params": "error",
    "prefer-spread": "error",

    // ------------------------------------------------------
    // TypeScript（typescript-eslint の strict / stylistic 相当）
    // ------------------------------------------------------
    "typescript/adjacent-overload-signatures": "error",
    "typescript/array-type": "error",
    "typescript/ban-ts-comment": [
      "error",
      {
        "ts-expect-error": "allow-with-description",
        "ts-ignore": true,
        "ts-nocheck": true,
        "ts-check": false,
        minimumDescriptionLength: 10,
      },
    ],
    "typescript/ban-tslint-comment": "error",
    "typescript/class-literal-property-style": "error",
    "typescript/consistent-generic-constructors": "error",
    "typescript/consistent-indexed-object-style": "error",
    "typescript/consistent-type-assertions": [
      "error",
      { assertionStyle: "as", objectLiteralTypeAssertions: "never" },
    ],
    "typescript/consistent-type-definitions": ["error", "type"],
    "typescript/consistent-type-imports": [
      "error",
      { prefer: "type-imports", fixStyle: "inline-type-imports" },
    ],
    "typescript/dot-notation": "error",
    "typescript/method-signature-style": ["error", "property"],
    "typescript/no-confusing-void-expression": [
      "error",
      { ignoreArrowShorthand: true },
    ],
    "typescript/no-deprecated": "error",
    "typescript/no-dynamic-delete": "error",
    "typescript/no-empty-object-type": "error",
    "typescript/no-explicit-any": "error",
    "typescript/no-floating-promises": [
      "error",
      { ignoreVoid: true, ignoreIIFE: false },
    ],
    "typescript/no-inferrable-types": "error",
    "typescript/no-invalid-void-type": "error",
    "typescript/no-misused-promises": [
      "error",
      {
        checksConditionals: true,
        checksVoidReturn: {
          // 非同期のイベントハンドラとコールバックは許可する
          attributes: false,
          arguments: false,
          properties: true,
          returns: true,
          variables: true,
        },
      },
    ],
    "typescript/no-mixed-enums": "error",
    "typescript/no-namespace": "error",
    "typescript/no-non-null-assertion": "error",
    "typescript/no-require-imports": "error",
    "typescript/no-unnecessary-condition": [
      "error",
      { allowConstantLoopConditions: true },
    ],
    "typescript/no-unsafe-argument": "error",
    "typescript/no-unsafe-assignment": "error",
    "typescript/no-unsafe-call": "error",
    "typescript/no-unsafe-function-type": "error",
    "typescript/no-unsafe-member-access": "error",
    "typescript/no-unsafe-return": "error",
    "typescript/non-nullable-type-assertion-style": "error",
    "typescript/only-throw-error": "error",
    "typescript/prefer-find": "error",
    "typescript/prefer-for-of": "error",
    "typescript/prefer-function-type": "error",
    "typescript/prefer-includes": "error",
    "typescript/prefer-literal-enum-member": "error",
    "typescript/prefer-nullish-coalescing": [
      "error",
      { ignorePrimitives: { string: true, number: true, boolean: true } },
    ],
    "typescript/prefer-optional-chain": "error",
    "typescript/prefer-promise-reject-errors": "error",
    "typescript/prefer-reduce-type-parameter": "error",
    "typescript/prefer-regexp-exec": "error",
    "typescript/prefer-return-this-type": "error",
    "typescript/prefer-string-starts-ends-with": "error",
    "typescript/promise-function-async": "error",
    "typescript/related-getter-setter-pairs": "error",
    "typescript/require-await": "error",
    "typescript/restrict-plus-operands": [
      "error",
      {
        allowAny: false,
        allowBoolean: false,
        allowNullish: false,
        allowNumberAndString: false,
        allowRegExp: false,
      },
    ],
    "typescript/restrict-template-expressions": [
      "error",
      {
        allowNumber: true,
        allowBoolean: false,
        allowAny: false,
        allowNullish: false,
        allowRegExp: false,
      },
    ],
    "typescript/return-await": ["error", "error-handling-correctness-only"],
    // 文字列・数値の暗黙の真偽判定も禁止する。`count && <X />` が 0 を描画する事故も防ぐ
    "typescript/strict-boolean-expressions": [
      "error",
      {
        allowString: false,
        allowNumber: false,
        allowNullableObject: true,
        allowNullableBoolean: true,
        allowNullableString: false,
        allowNullableNumber: false,
        allowAny: false,
      },
    ],
    "typescript/switch-exhaustiveness-check": "error",
    "typescript/unified-signatures": "error",
    "typescript/use-unknown-in-catch-callback-variable": "error",

    // ------------------------------------------------------
    // import
    // ------------------------------------------------------
    "import/extensions": [
      "error",
      "ignorePackages",
      { js: "never", jsx: "never", ts: "never", tsx: "never" },
    ],
    "import/no-cycle": "error",
    "import/no-default-export": "error",
    "import/no-duplicates": "error",
    "simple-import-sort/exports": "error",
    "simple-import-sort/imports": "error",

    // ------------------------------------------------------
    // アクセシビリティ（基本のルールは correctness で有効）
    // ------------------------------------------------------
    "jsx-a11y/label-has-associated-control": ["error", { depth: 4 }],

    // ------------------------------------------------------
    // React / Next.js
    // ------------------------------------------------------
    "nextjs/no-css-tags": "error",
    "nextjs/no-html-link-for-pages": "error",
    "nextjs/no-img-element": "error",
    "nextjs/no-sync-scripts": "error",
    "react/button-has-type": "error",
    "react/display-name": "error",
    "react/exhaustive-deps": "error",
    "react/jsx-boolean-value": ["error", "never"],
    "react/jsx-curly-brace-presence": [
      "error",
      { props: "never", children: "never" },
    ],
    "react/jsx-key": [
      "error",
      {
        checkFragmentShorthand: true,
        checkKeyMustBeforeSpread: true,
        warnOnDuplicates: true,
      },
    ],
    "react/jsx-no-target-blank": ["error", { enforceDynamicLinks: "always" }],
    "react/jsx-no-useless-fragment": ["error", { allowExpressions: true }],
    "react/no-array-index-key": "error",
    "react/no-danger": "error",
    "react/no-unescaped-entities": "error",
    "react/rules-of-hooks": "error",
    "react/self-closing-comp": "error",
    // React Compiler の規則（メモ化が壊れる書き方・レンダー中の副作用を検出する）
    "react/error-boundaries": "error",
    "react/immutability": "error",
    "react/incompatible-library": "error",
    "react/preserve-manual-memoization": "error",
    "react/purity": "error",
    "react/refs": "error",
    "react/set-state-in-effect": "error",
    "react/set-state-in-render": "error",
    "react/static-components": "error",
    "react/use-memo": "error",
  },

  overrides: [
    // ------------------------------------------------------
    // JSDoc（TypeScript のソースだけ）
    // ------------------------------------------------------
    {
      files: [TS_FILES],
      rules: {
        "jsdoc-js/check-syntax": "error",
        "jsdoc-js/check-tag-names": [
          "error",
          {
            typed: true,
            definedTags: ["remarks", "example", "see", "public", "internal"],
          },
        ],
        "jsdoc-js/no-types": "error",
        "jsdoc-js/require-jsdoc": [
          "error",
          {
            publicOnly: false,
            require: {
              FunctionDeclaration: true,
              ClassDeclaration: true,
              MethodDefinition: false,
              ArrowFunctionExpression: false,
            },
            contexts: [
              "TSInterfaceDeclaration",
              "TSTypeAliasDeclaration",
              "ExportNamedDeclaration > FunctionDeclaration",
              // export した定数の JSDoc は親の ExportNamedDeclaration に付く
              "ExportNamedDeclaration:has(VariableDeclaration)",
            ],
          },
        ],
      },
    },

    // ------------------------------------------------------
    // バレル import の禁止（パッケージごと）
    // ------------------------------------------------------
    {
      files: ["apps/*/src/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-imports": restrictBarrels(
          "@rehab-grid/core",
          "@rehab-grid/ui",
          "@rehab-grid/pages"
        ),
      },
    },
    {
      files: ["packages/pages/src/**/*.{ts,tsx}"],
      // TrainingPage はエディタ本体、index.ts はバレル定義なので対象外
      excludeFiles: [
        "packages/pages/src/training/**",
        "packages/pages/src/index.ts",
      ],
      rules: {
        "no-restricted-imports": restrictBarrels(
          "@rehab-grid/core",
          "@rehab-grid/ui"
        ),
      },
    },
    {
      files: ["packages/ui/src/**/*.{ts,tsx}"],
      rules: { "no-restricted-imports": restrictBarrels("@rehab-grid/core") },
    },

    // ------------------------------------------------------
    // 例外: 同梱ファイル（サンプル画像・公式テンプレート）の読み込み
    // ------------------------------------------------------
    {
      files: [
        "packages/core/src/utils/image.ts",
        "packages/core/src/utils/imageEdit.ts",
        "packages/core/src/utils/template.ts",
      ],
      rules: { "no-restricted-globals": ["error", ...NETWORK_GLOBALS] },
    },

    // ------------------------------------------------------
    // 例外: Object URL のキャッシュは、解放の管理のため effect 内で書き換える
    // ------------------------------------------------------
    {
      files: ["packages/core/src/hooks/useObjectUrls.ts"],
      rules: {
        "react/immutability": "off",
        "react/set-state-in-effect": "off",
      },
    },

    // ------------------------------------------------------
    // 例外（要改善）: マウスでしか選択できない要素
    // キーボード操作の設計が決まったら、対応したファイルから外す。新しいファイルは足さない
    // ------------------------------------------------------
    {
      files: [
        "packages/ui/src/components/editor/Canvas/SortableCard.tsx",
        "packages/ui/src/components/editor/Canvas/index.tsx",
        "packages/ui/src/components/editor/ImageLibraryPanel/ImageListRow.tsx",
        "packages/ui/src/components/editor/ImageLibraryPanel/ThumbnailCard.tsx",
      ],
      rules: {
        "jsx-a11y/click-events-have-key-events": "off",
        "jsx-a11y/no-noninteractive-element-interactions": "off",
        "jsx-a11y/no-static-element-interactions": "off",
      },
    },

    // ------------------------------------------------------
    // 例外: Next.js の特殊ファイル
    // ------------------------------------------------------
    {
      files: [
        "apps/*/src/app/**/{page,layout,loading,error,global-error,not-found,template,default,route,manifest}.{ts,tsx}",
      ],
      rules: {
        "import/no-default-export": "off",
        "jsdoc-js/require-jsdoc": "off",
      },
    },

    // ------------------------------------------------------
    // 例外: ツールの設定（デフォルトエクスポートが必要）
    // ------------------------------------------------------
    {
      files: ["oxlint.config.ts", "packages/config/**/*.js"],
      rules: { "import/no-default-export": "off" },
    },
    {
      // 型注釈のない JavaScript では any を前提にする
      files: ["**/*.js"],
      rules: {
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-return": "off",
        "typescript/restrict-template-expressions": "off",
        "typescript/strict-boolean-expressions": "off",
      },
    },

    // ------------------------------------------------------
    // テスト
    // ------------------------------------------------------
    {
      files: TEST_FILES,
      plugins: ["vitest"],
      jsPlugins: ["eslint-plugin-testing-library"],
      rules: {
        "import/no-default-export": "off",
        "jsdoc-js/require-jsdoc": "off",
        "local/no-use-effect": "off",
        "no-console": "off",
        "no-empty-function": "off",
        "no-restricted-globals": "off",
        "no-restricted-properties": "off",
        "typescript/no-explicit-any": "off",
        "typescript/no-non-null-assertion": "off",
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-return": "off",
        "typescript/strict-boolean-expressions": "off",
        "typescript/unbound-method": "off",
        "vitest/no-conditional-expect": "off", // 検証用ヘルパーの中の分岐を誤検出する
        "vitest/require-mock-type-parameters": "off",
        "vitest/require-to-throw-message": "off",

        "vitest/consistent-test-it": [
          "error",
          { fn: "test", withinDescribe: "it" },
        ],
        "vitest/expect-expect": "error",
        "vitest/no-commented-out-tests": "error",
        "vitest/no-disabled-tests": "error",
        "vitest/no-focused-tests": "error",
        "vitest/no-identical-title": "error",
        "vitest/no-import-node-test": "error",
        "vitest/no-interpolation-in-snapshots": "error",
        "vitest/no-mocks-import": "error",
        "vitest/no-standalone-expect": "error",
        "vitest/no-unneeded-async-expect-function": "error",
        "vitest/prefer-called-exactly-once-with": "error",
        "vitest/prefer-to-be": "error",
        "vitest/prefer-to-be-falsy": "error",
        "vitest/prefer-to-be-truthy": "error",
        "vitest/prefer-to-have-length": "error",
        "vitest/require-local-test-context-for-concurrent-snapshots": "error",
        "vitest/valid-describe-callback": "error",
        "vitest/valid-expect": "error",
        "vitest/valid-expect-in-promise": "error",
        "vitest/valid-title": "error",

        "testing-library/await-async-events": [
          "error",
          { eventModule: "userEvent" },
        ],
        "testing-library/await-async-queries": "error",
        "testing-library/await-async-utils": "error",
        "testing-library/no-await-sync-events": [
          "error",
          { eventModules: ["fire-event"] },
        ],
        "testing-library/no-await-sync-queries": "error",
        "testing-library/no-container": "error",
        "testing-library/no-debugging-utils": "error",
        "testing-library/no-dom-import": ["error", "react"],
        "testing-library/no-global-regexp-flag-in-query": "error",
        "testing-library/no-manual-cleanup": "error",
        "testing-library/no-node-access": "error",
        "testing-library/no-promise-in-fire-event": "error",
        "testing-library/no-render-in-lifecycle": "error",
        "testing-library/no-unnecessary-act": "error",
        "testing-library/no-wait-for-multiple-assertions": "error",
        "testing-library/no-wait-for-side-effects": "error",
        "testing-library/no-wait-for-snapshot": "error",
        "testing-library/prefer-find-by": "error",
        "testing-library/prefer-presence-queries": "error",
        "testing-library/prefer-query-by-disappearance": "error",
        "testing-library/prefer-screen-queries": "error",
        "testing-library/render-result-naming-convention": "error",
      },
    },
    {
      // Browser Mode では page オブジェクトを使うため screen を強制しない
      files: ["**/*.browser.test.{ts,tsx}"],
      rules: { "testing-library/prefer-screen-queries": "off" },
    },
  ],
});
