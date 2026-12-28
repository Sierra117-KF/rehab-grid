# @rehab-grid/web

リハぐり Web版 - PWA対応の自主トレーニング指導箋作成アプリケーション

## 概要

`apps/web` は、リハビリテーションセラピスト向け自主トレーニング指導箋作成ツール「リハぐり」のWeb版実装です。Next.js 16 の静的エクスポート機能を使用し、Cloudflare Pages でホスティングされる完全クライアントサイドアプリケーションです。

### 主な特徴

- **PWA対応**: Service Worker によるオフライン動作、ホーム画面への追加
- **完全ローカル動作**: サーバー通信なし、IndexedDB でデータ永続化
- **静的エクスポート**: CDN配信による高速読み込み

### Desktop版との主な違い

| 項目               | Web版                    | Desktop版                                          |
| ------------------ | ------------------------ | -------------------------------------------------- |
| エントリーポイント | `/` = ランディングページ | `/` = エディタ直接表示                             |
| ヘッダー           | 共有EditorHeader         | Desktop専用ヘッダー（アプリ名非表示）+ 情報フッター |
| 起動時モーダル     | なし                     | セキュリティ免責モーダル表示                       |
| 外部リンク         | ブラウザ新規タブ         | OS既定ブラウザ（`tauri-plugin-opener` 許可リスト） |
| CSP                | 標準CSP                  | `ipc:`, `tauri:` スキーム追加                      |
| ホスティング       | Cloudflare Pages         | ローカルインストール（Tauri）                      |
| オフライン動作     | PWA（Service Worker）    | 完全ネイティブ                                     |

## ディレクトリ構造

```
apps/web/
├── public/                         # 静的アセット
│   ├── _headers                    # Cloudflare Pages用ヘッダー（セキュリティ、sw.js の no-cache）
│   ├── sw.js                       # Service Worker（自動生成・Git管理外）
│   ├── fonts/                      # 日本語フォント（自動コピー）
│   ├── icons/                      # PWA/ロゴアイコン
│   ├── images/
│   │   ├── og-image.png            # OGP画像（SNS共有用）
│   │   ├── top-page/               # トップページの画像（指導箋の見本・運動）
│   │   └── samples/                # サンプル運動画像（自動コピー）
│   └── templates/                  # テンプレートJSON（自動コピー）
│
├── src/app/                        # Next.js App Router
│   ├── layout.tsx                  # ルートレイアウト（PWA設定、CSP、フォントの先読み）
│   ├── page.tsx                    # トップページ（アプリ紹介）
│   ├── manifest.ts                 # PWAマニフェスト
│   ├── error.tsx                   # 画面を表示できなかったときの案内
│   ├── not-found.tsx               # 404エラーページ
│   ├── (editor)/                   # エディタページグループ
│   │   ├── layout.tsx
│   │   └── training/page.tsx       # /training - エディタ本体
│   └── (info)/                     # 情報ページグループ
│       ├── layout.tsx
│       ├── changelog/page.tsx      # /changelog - 更新履歴
│       ├── privacy/page.tsx        # /privacy - プライバシーポリシー
│       └── terms/page.tsx          # /terms - 利用規約
│
├── src/components/
│   ├── ServiceWorkerUpdater.tsx    # Service Worker の登録と更新通知（Web 版専用）
│   └── top/                        # トップページの部品（page.tsx は並べるだけ）
│
├── tests/                          # 統合テスト（ブラウザモード）
│   ├── setup.browser.ts            # テストセットアップ
│   ├── mocks/browser-common.ts     # 共通モック・ヘルパー
│   └── integration/                # 統合テストファイル
│
├── scripts/
│   ├── generate-sw.mjs             # sw.js 生成スクリプト（CACHE_NAME にビルドID、ビルド後は全 JS チャンクを埋め込む）
│   └── sw.template.js              # Service Worker の原本
│
├── package.json
├── next.config.ts                  # Next.js設定（静的エクスポート）
├── tsconfig.json                   # TypeScript設定
├── tsconfig.test.json              # テスト用TypeScript設定
├── vitest.config.ts                # Vitest設定（ブラウザモード）
├── eslint.config.mjs               # ESLint設定
└── postcss.config.mjs              # PostCSS設定
```

## 技術スタック

| カテゴリ       | 技術                | バージョン |
| -------------- | ------------------- | ---------- |
| フレームワーク | Next.js             | 16.4.6     |
| UI             | React               | 19.2.7     |
| 言語           | TypeScript          | 6.0.x      |
| スタイル       | Tailwind CSS        | 4.3.x      |
| アイコン       | lucide-react        | 0.563.0    |
| テスト         | Vitest + Playwright | 5.1.x      |

### 内部パッケージ依存

```
@rehab-grid/web
    ↓
@rehab-grid/pages → @rehab-grid/ui → @rehab-grid/core
```

## 開発コマンド

```bash
# 開発サーバー起動（アセット自動コピー付き）
pnpm dev

# Turbopack使用の高速開発サーバー
pnpm dev:fast

# 本番ビルド（静的エクスポート）
pnpm build

# ビルド結果のプレビュー
pnpm preview

# リント
pnpm lint

# 型チェック
pnpm type-check

# テスト実行
pnpm test

# アセット手動コピー
pnpm copy-assets
```

## URL構造

| パス         | 説明                                   |
| ------------ | -------------------------------------- |
| `/`          | トップページ（アプリ紹介・導線）       |
| `/training`  | 自主トレーニング指導箋エディタ         |
| `/privacy`   | プライバシーポリシー                   |
| `/terms`     | 利用規約                               |
| `/changelog` | 更新履歴                               |
| `/*`         | 404ページ（5秒後トップへリダイレクト） |

## ページ構成

### トップページ (`/`)

アプリケーションの紹介ページ。以下のセクションで構成：

1. **ヒーロー**（`HeroSection` / `LayoutPreview`）: 見出しと作成ボタン、1〜4列・スライドを切り替えられる見本
2. **テンプレートの棚**（`TemplateShelf`）: 代表の6本。押すと、免責事項の同意を経て新しい指導箋として編集画面で開く
3. **指導箋ができるまで**（`StepsSection`）: 選ぶ → 書き込む → 印刷する
4. **データは端末から出ない**（`LocalDataSection`）
5. **よくある質問・更新履歴**（`FAQ` / `RecentUpdates`）と **Windows版の案内**（`WindowsDownload`、PC専用）
6. **最後の作成ボタン**（`ClosingCta`）

見本（`public/images/top-page/`）は、実際の PDF 出力や編集画面を画像にしたもの。PDF のレイアウト・カードの編集パネル・標準テキストを変えたら作り直し、ページ数（`LayoutPreview` の `SAMPLE_SHEETS`）も見直す。

### エディタページ (`/training`)

自主トレーニング指導箋を作成するメインエディタ。`@rehab-grid/pages` の `TrainingPage` コンポーネントを使用。

### 情報ページ (`/privacy`, `/terms`, `/changelog`)

共通レイアウト（Header + Footer）で表示。コンテンツは `@rehab-grid/pages` から提供。

## テスト

### テスト環境

- **実行環境**: Playwright + Chromium（実ブラウザ）
- **フレームワーク**: Vitest
- **ファイル命名**: `*.browser.test.{ts,tsx}`

### テストファイル一覧

| ファイル                                | テスト対象               |
| --------------------------------------- | ------------------------ |
| `db.browser.test.ts`                    | IndexedDB操作            |
| `delete-project.browser.test.tsx`       | プロジェクト削除         |
| `design-settings.browser.test.tsx`      | デザイン設定（レイアウト・色等） |
| `dnd.browser.test.tsx`                  | ドラッグ&ドロップ        |
| `export-zip.browser.test.ts`            | ZIPエクスポート          |
| `image-edit.browser.test.ts`            | 画像編集（反転・回転等） |
| `image-library.browser.test.tsx`        | 画像ライブラリ操作・検索 |
| `import-project.browser.test.tsx`       | インポート機能           |
| `open-template.browser.test.ts`         | トップページからテンプレートを開く処理 |
| `paste-image.browser.test.tsx`          | 画像ペースト             |
| `output-export.browser.test.tsx`        | PDF・PowerPoint出力      |
| `template-select.browser.test.tsx`      | テンプレート選択         |
| `top-page.browser.test.tsx`             | トップページの操作       |
| `training-page-mobile.browser.test.tsx` | モバイルビュー           |
| `training-page.browser.test.tsx`        | エディタメインフロー     |

### テスト実行

```bash
# 単発実行
pnpm test

# ルートからフィルター実行
pnpm --filter @rehab-grid/web test
```

## ビルドとデプロイ

### ビルドフロー

```
pnpm build
  ├─ prebuild: アセット自動コピー + Service Worker 生成
  │   ├─ packages/assets/ → public/
  │   └─ scripts/sw.template.js → public/sw.js
  ├─ next build
  │   └─ out/ に静的ファイル生成
  └─ postbuild: Service Worker を再生成
      └─ scripts/sw.template.js → out/sw.js（out/_next/static/chunks/ の全 JS をプリキャッシュ一覧に埋め込む）
```

### デプロイ先

- **Cloudflare Pages**: `out/` ディレクトリをデプロイ
- **セキュリティヘッダー**: `public/_headers` で設定

## セキュリティ設定

### Content Security Policy (CSP)

```
default-src 'self';
img-src 'self' blob: data:;
style-src 'self' 'unsafe-inline';
script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval';
font-src 'self';
connect-src 'self';
worker-src 'self' blob:;
frame-src 'self' blob:;
object-src 'none';
base-uri 'self';
frame-ancestors 'none';
form-action 'self';
```

`public/_headers`（HTTP ヘッダー）と `src/app/layout.tsx`（`<meta>` フォールバック）で同じ内容を設定しています。`frame-ancestors` は `<meta>` では無効なため `_headers` のみです。

### その他セキュリティヘッダー

- `X-Frame-Options: DENY` - クリックジャッキング対策
- `X-Content-Type-Options: nosniff` - MIME型嗅ぎ対策
- `Strict-Transport-Security` - HTTPS強制（1年）
- `Permissions-Policy` - 不要なブラウザ機能を無効化

## PWA対応

### マニフェスト設定

- **起動URL**: `/training`（エディタ直接起動）
- **表示モード**: `standalone`
- **テーマカラー**: `#f97316`（オレンジ）

### Service Worker

- **対象**: 同一オリジンの GET リクエストのみ（それ以外はブラウザに任せる）
- **キャッシュ戦略**: `/_next/static/`（ハッシュ付き・不変）と `/images/samples/`・`/fonts/`・`/templates/`（大きく、ビルド間でほぼ変わらない）はキャッシュ優先、それ以外はネットワーク優先
- **キャッシュ更新**: `CACHE_NAME` にビルドID（バージョン + ビルド日時）を含め、activate 時に旧ビルドのキャッシュを削除（キャッシュ優先のアセットもデプロイごとに 1 回取り直す）
- **オフライン対応**: 静的ページ・画面と PDF 用のフォント・全 JS チャンクをインストール時にプリキャッシュ（デプロイ直後にオフラインでも PDF・PowerPoint の生成や ZIP 書き出しができる）。サンプル画像・テンプレートは一度表示したものだけキャッシュされる
- **JS チャンクのプリキャッシュ**: ファイル名がビルドごとに変わるため、`postbuild`（`generate-sw.mjs --out`）が `out/_next/static/chunks/` の `.js` をすべて集めて `out/sw.js` に埋め込む（開発サーバー用の `public/sw.js` では空）。PDF Worker や動的 import のチャンク（`pptxgenjs`・`jszip`）は複数機能で共有されやすく、機能ごとに見分けると取りこぼすため、まとめて対象にしている。1 件も見つからなければビルドを失敗させる。PDF Worker はスクリプト URL のハッシュから起動設定を読むため、キャッシュから返すときは URL を持たないレスポンスに作り直している
- **HTTP キャッシュとの関係**: Cloudflare Pages は `Cache-Control` 未指定でも 4 時間のキャッシュを付ける。SW はハッシュの付かないファイル（HTML・`/fonts/`・`/templates/`・`/images/samples/` など）をネットワークから取るとき `cache: "no-cache"` で再検証し、旧版を新しい `CACHE_NAME` に閉じ込めないようにしている（変わっていなければ 304 で済む）。`/_next/static/` はハッシュ付きなので HTTP キャッシュをそのまま使う。`/sw.js` は `_headers` で `no-cache`、登録時も `updateViaCache: "none"`
- **更新の流れ**: 初回はインストール後そのまま有効。デプロイ後の新しい SW は `waiting` で待機し、`src/components/ServiceWorkerUpdater.tsx` が「新しいバージョンがあります」トーストを出す。「更新する」で保留中のオートセーブを保存 → `SKIP_WAITING` を送信 → `controllerchange` で再読み込み。「あとで」で閉じても、次にページを開いたときに再び通知する。タブに戻ったとき（`visibilitychange`）にも更新を確認する
- **登録**: `ServiceWorkerUpdater` がページの読み込み完了後に `/sw.js` を登録する（初回表示の通信と競合させない）
- **編集場所**: `scripts/sw.template.js`（`public/sw.js` は `generate-sw.mjs` が生成）
- **データ永続化**: IndexedDB（Service Workerとは独立）

## 共有アセットの自動コピー

ルートの `scripts/copy-assets.mjs`（Desktop 版と共用）により、ビルド・開発時に以下のアセットが自動コピーされます：

| コピー元                          | コピー先                 |
| --------------------------------- | ------------------------ |
| `packages/assets/fonts/`          | `public/fonts/`          |
| `packages/assets/images/samples/` | `public/images/samples/`（一覧用サムネイル `thumbs/` を含む） |
| `packages/assets/templates/`      | `public/templates/`      |
| `packages/assets/icons/logo.png`  | `public/icons/logo.png`  |

これらのファイルは `.gitignore` で管理外とし、ビルドごとにクリーンコピーされます。

## OGPメタデータ

SNS（note、X、Facebookなど）でリンク共有時にサムネイル画像とメタ情報が表示されるよう、OGP（Open Graph Protocol）メタデータを設定しています。

### 設定内容

- **OGP画像**: `public/images/og-image.png`（1200×630px、PNG形式）
- **Twitter Card**: `summary_large_image`（大きな画像カード）

### OGP画像の更新

新しいOGP画像を作成する場合は、`scripts/convert-ogp-image.mjs` を使用して1200×630pxのPNGにリサイズ・変換できます：

```bash
node scripts/convert-ogp-image.mjs 元画像.png apps/web/public/images/og-image.png
```

### 確認方法

デプロイ後、以下のツールでOGPが正しく設定されているか確認できます：

- [OGP確認ツール（ラッコツールズ）](https://rakko.tools/tools/9/)
- [Twitter Card Validator](https://cards-dev.twitter.com/validator)

## 設定ファイル

### next.config.ts

```typescript
const nextConfig: NextConfig = {
  output: "export", // 静的エクスポート
  images: { unoptimized: true },
  reactStrictMode: true,
  transpilePackages: [
    "@rehab-grid/core",
    "@rehab-grid/ui",
    "@rehab-grid/pages",
  ],
};
```

### vitest.config.ts

```typescript
test: {
  name: "web-browser",
  globals: true,
  browser: {
    enabled: true,
    provider: playwright({ launchOptions: { headless: true } }),
    instances: [{ browser: "chromium" }],
  },
  include: ["tests/**/*.browser.test.{ts,tsx}"],
}
```

## 関連ドキュメント

- [packages/core](../../packages/core/) - コアロジック
- [packages/ui](../../packages/ui/) - UIコンポーネント
- [packages/pages](../../packages/pages/) - 共有ページコンポーネント
- [apps/desktop](../desktop/) - Desktop版（Tauri）
