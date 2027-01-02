# @rehab-grid/config

モノレポ全体で共有する設定ファイルを管理するパッケージです。

## 概要

このパッケージは以下の設定を一元管理し、各パッケージから継承して使用します：

- **Oxlint**: 内蔵されていない自作ルール（設定本体はルートの `oxlint.config.ts`）
- **TypeScript**: 型チェック設定
- **PostCSS**: Tailwind CSS v4 統合

## エクスポート一覧

| エクスポートパス                | ファイル                     | 用途               |
| ------------------------------- | ---------------------------- | ------------------ |
| `@rehab-grid/config/typescript` | `typescript/base.json`       | TypeScript基本設定 |
| `@rehab-grid/config/postcss`    | `postcss/postcss.config.mjs` | PostCSS設定        |

---

## Oxlint

リンターの設定は、リポジトリルートの `oxlint.config.ts` 1 ファイルに集約しています。パッケージごとの設定ファイルはありません。

### 設計思想

- **バグの予防を優先する**: 型の抜け穴、非同期処理のエラーの見落とし、React の再レンダーの問題など、不具合につながる書き方を検出する
- **規約の強制**: 外部通信・バレル import・`useEffect`・命名規則・JSDoc など、文書だけの決まりをルールにする
- **警告も失敗にする**: `denyWarnings` により、重大度に関係なくすべて直す
- **意味のあるルールだけを置く**: TypeScript が検査すること、このリポジトリにない書き方、見た目だけの好みはルールにしない。`correctness` / `suspicious` カテゴリのルールは書かなくても有効なので、オプションを変えるか無効にするときだけ書く
- **テストの緩和は最小限にする**: モックと `expect` の都合で必要なものだけを外す

### 自作ルール（`oxlint/local-rules.js`）

| ルール                       | 内容                                                             |
| ---------------------------- | ---------------------------------------------------------------- |
| `local/naming-convention`    | 型は PascalCase、変数とメンバーは camelCase / PascalCase / UPPER_CASE など |
| `local/no-disable-directive` | `oxlint-disable` / `eslint-disable` のコメントを禁止する         |
| `local/no-use-effect`        | `useEffect` 系の呼び出しを、コンポーネントの外で定義したカスタムフック（`use*`）の中に限る |

### ESLint 用プラグイン

Oxlint に内蔵されていないルールのため、次のプラグインを Oxlint の `jsPlugins` で動かしています（Oxlint 側ではアルファ版の機能）。設定ファイルから解決されるので、ルートの `package.json` に置きます。

- `eslint-plugin-jsdoc`（`require-jsdoc` など。内蔵の `jsdoc` と名前が重なるため `jsdoc-js` として読み込む）
- `eslint-plugin-simple-import-sort`
- `eslint-plugin-testing-library`

`eslint` 本体はこれらの peer dependency として入るだけで、直接は使いません。

---

## TypeScript設定

### base.json

すべてのパッケージが継承する基本設定です。

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "strict": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "noUncheckedSideEffectImports": true,
    "noImplicitOverride": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "jsx": "react-jsx"
  }
}
```

### 主要オプション解説

| オプション                 | 値        | 説明                                         |
| -------------------------- | --------- | -------------------------------------------- |
| `strict`                   | `true`    | 厳格モード有効（strictNullChecks等含む）     |
| `noUncheckedIndexedAccess` | `true`    | 配列/オブジェクトアクセスで`undefined`を考慮 |
| `erasableSyntaxOnly`       | `true`    | `enum` など、型を消すだけでは動かない構文を禁止 |
| `verbatimModuleSyntax`     | `true`    | type importの明示的記述を強制                |
| `moduleResolution`         | `bundler` | バンドラー向け解決方式                       |
| `noEmit`                   | `true`    | 型チェックのみ（Next.jsがトランスパイル）    |

### 各パッケージでの使用方法

```json
// packages/*/tsconfig.json
{
  "extends": "@rehab-grid/config/typescript",
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

---

## PostCSS設定

### postcss.config.mjs

Tailwind CSS v4用のシンプルな設定です。

```javascript
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

### 各パッケージでの使用方法

```javascript
// apps/*/postcss.config.mjs
export { default } from "@rehab-grid/config/postcss";
```

---

## Vitest設定（参考）

Vitestの設定は**ルートおよび各パッケージで個別管理**しています（このパッケージには含まれません）。

### ルート設定（vitest.config.ts）

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      "packages/core/vitest.config.ts",
      "packages/ui/vitest.config.ts",
      "apps/web/vitest.config.ts",
      "apps/desktop/vitest.config.ts",
    ],
  },
});
```

### テスト環境

| パッケージ      | 環境                 | 用途                                           |
| --------------- | -------------------- | ---------------------------------------------- |
| `packages/core` | jsdom                | ユーティリティ、フック、ストアのユニットテスト |
| `packages/ui`   | jsdom                | UIコンポーネントのユニットテスト               |
| `apps/desktop`  | jsdom                | Desktop専用コンポーネントのユニットテスト      |
| `apps/web`      | playwright (browser) | 統合テスト、E2Eテスト                          |

### 実行コマンド

```bash
pnpm test              # 全テスト（単発実行）
pnpm test:jsdom        # jsdom環境のみ（core + ui + desktop）
pnpm test:browser      # ブラウザ環境のみ（web）
pnpm test:watch        # ウォッチモード
pnpm test:coverage     # カバレッジ付き
```

---

## 依存関係管理方針

- リンターと、その `jsPlugins` は、ルートの `package.json` で管理する
- TypeScript は、`tsc` を実行する各パッケージの `devDependencies` にも同じバージョンを置く
- `oxlint-tsgolint` のバージョンは TypeScript のバージョンに対応する（`7.1.2000` は TypeScript 7.1.2 用）。TypeScript を上げるときは一緒に上げる

---

## 設定の変更・拡張

### ルールの追加・変更

1. ルートの `oxlint.config.ts` を編集する（内蔵ルールの一覧は `pnpm exec oxlint --rules`）
2. `pnpm lint` で全パッケージを確認する
3. 違反を書いた一時ファイルで、ルールが実際に検出することを確かめる（0 件だけでは、検査されていない場合と区別できない）
4. 特定のパッケージだけに掛ける場合は、`overrides` の `files` をルートからの相対パスで指定する

---

## トラブルシューティング

### Oxlint が動作しない

```bash
# 依存関係の再インストール（型情報を使うルールには oxlint-tsgolint が必要）
pnpm install
```

`oxlint.config.ts` の読み込みには Node.js 22.18 以上が必要です。

### 型エラーが出る

各パッケージの`tsconfig.json`が正しく`@rehab-grid/config/typescript`を継承しているか確認：

```json
{
  "extends": "@rehab-grid/config/typescript"
}
```

### turboキャッシュが古い

```bash
# turboキャッシュのクリア
pnpm turbo clean
```

### 他パッケージの依存モジュールの型が見つからない

モノレポでは、あるパッケージ（例: `apps/web`）のテストファイルが、別パッケージ（例: `packages/core`）の依存モジュールを直接インポートすると、TypeScriptが型を解決できない場合があります。

**症状例:**

```
error TS2307: Cannot find module 'jszip' or its corresponding type declarations.
```

この場合、`jszip`は`packages/core`の`dependencies`に定義されていますが、`apps/web`からは型が見えません。

**原因:**

- pnpmのモノレポでは、各パッケージは独自の`node_modules`を持つ
- TypeScriptはパッケージ境界を超えた間接的な依存関係の型を自動解決しない
- これは依存関係の配置の問題ではなく、**TypeScriptの型解決の問題**

**解決策（優先順位順、詳細: `docs/architecture.md`）:**

1. **使用するパッケージの `package.json` に依存を明示追加する（推奨）**
   - テストのみで使用する場合は `devDependencies` に追加する（例: `apps/web/package.json` の `jszip`）
   - pnpm ワークスペースでは同バージョンがホイスティングされるため実質的な重複は起きず、Turbopack / Next.js 16 でも確実に動作する
2. **テスト環境限定でワークスペースパッケージを `tsconfig.test.json` にマッピングする**
   - `@rehab-grid/core/*` のような内部パッケージ参照に限り `tsconfig.test.json` の `paths` を使用する

```json
{
  "compilerOptions": {
    "paths": {
      "@rehab-grid/core": ["../../packages/core/src"],
      "@rehab-grid/core/*": ["../../packages/core/src/*"]
    }
  }
}
```

**禁止事項:**

- ❌ `tsconfig.json` / `tsconfig.test.json` の `paths` で他パッケージの `node_modules` 内モジュール（例: `"jszip": ["../../packages/core/node_modules/jszip"]`）に直接マッピングしないこと。Turbopack が `paths` をモジュール解決に使うため、ChunkLoadError やバージョン不整合の原因になる
- ✅ 外部パッケージの型が必要な場合は該当パッケージの `package.json`（`dependencies` または `devDependencies`）に明示的に追加する

---

## ファイル構成

```
packages/config/
├── oxlint/
│   └── local-rules.js    # Oxlint の自作ルール
├── typescript/
│   └── base.json         # TypeScript基本設定
├── postcss/
│   └── postcss.config.mjs # PostCSS設定
├── package.json          # パッケージ定義・依存関係
└── README.md             # このファイル
```

---

## 変更履歴

### 2027-01-02

- Oxlint のルールを見直し、バグの予防に効くルールを追加して、重複したルールと見た目だけのルールを削除

### 2027-01-01

- ESLint を Oxlint に置き換え、設定をルートの`oxlint.config.ts`に集約
- TypeScript を 7 に更新し、`noImplicitOverride`・`erasableSyntaxOnly`などを有効化

### 2026-01-25

- ESLint依存関係を各パッケージからこのパッケージに集約
- React/React Hooksプラグインを`base.mjs`に統合
- テスト環境に`@typescript-eslint/no-unsafe-argument`, `no-unsafe-return`を追加
- トラブルシューティングに「他パッケージの依存モジュールの型が見つからない」を追加
