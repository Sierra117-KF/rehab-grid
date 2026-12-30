# スクリプトディレクトリ

本ディレクトリには、リハぐり（Rehab-Grid）プロジェクトの開発・ビルド時に使用するユーティリティスクリプトが含まれています。

## 概要

このディレクトリのスクリプトは、以下の7つの目的で使用されます：

1. **フォント最適化**: PDF出力機能で使用する日本語フォント（Noto Sans JP）のサブセット化
2. **テンプレート画像マッピング**: テンプレート内の重複画像をサンプル画像への参照に置き換えるためのマッピング生成
3. **PWAアイコン生成**: ロゴ画像から各種サイズのPWAアイコンを自動生成
4. **OGP画像変換**: SNS共有用のOGP画像を最適なサイズ・形式に変換
5. **サンプル画像サムネイル生成**: 画像ライブラリの一覧用に、サンプル画像の軽量サムネイルを生成
6. **テンプレートの仕上がりサムネイル生成**: テンプレート選択画面に表示する公式テンプレートの仕上がりサムネイルを撮影・生成
7. **共有アセットのコピー**: `packages/assets/` の共有アセットを、各アプリの `public/` にコピー（開発・ビルド時に自動実行）

## ディレクトリ構造

```
scripts/
├── README.md                           # 本ファイル
├── generate_chars.mjs                  # 文字リスト生成（Node.js）
├── chars.txt                           # 生成された文字リスト（基本フォント）
├── chars-ext.txt                       # 生成された文字リスト（PDF 専用の追加フォント）
├── subset-fonts.py                     # フォントサブセット化（Python）
├── create-template-image-mapping.mjs   # テンプレート画像マッピング生成
├── generate-pwa-icons.mjs              # PWAアイコン生成
├── convert-ogp-image.mjs               # OGP画像変換
├── generate-sample-thumbnails.mjs      # サンプル画像の一覧用サムネイル生成
├── generate-template-previews.mjs      # 公式テンプレートの仕上がりサムネイル生成
├── copy-assets.mjs                     # 共有アセットを各アプリの public/ にコピー
└── output/
    └── template-image-mapping.json     # 生成されたマッピングファイル
```

---

## スクリプト一覧

### 1. `generate_chars.mjs`

**目的**: フォントに収録する文字セットを生成し、`chars.txt`（基本フォント）と `chars-ext.txt`（PDF 専用の追加フォント）を作成します。

**`chars.txt` の文字セット**（画面にも使い、最初の表示で先読みするため小さく保つ）:

- ASCII文字（U+0020-007E）
- ひらがな（U+3041-309F）
- カタカナ（U+30A0-30FF）
- 半角カタカナ（U+FF65-FF9F）
- 記号・句読点
- JIS第一水準漢字（約3,000文字）
- 医療・リハビリ関連の専門用語（例: 膝、腰、肩、屈、伸、歩行など）

**`chars-ext.txt` の文字セット**（`chars.txt` にない文字だけ）:

- JIS第二水準漢字（膀、胱、跛、橈、棘など）
- IBM拡張文字（髙、﨑など）・NEC特殊文字（㈱など）
- JIS の記号・罫線（元の Noto Sans JP に字形がない「≒」を除く）

**使用方法**:

```bash
node scripts/generate_chars.mjs
```

**出力**: `scripts/chars.txt` と `scripts/chars-ext.txt` が生成されます。

**注意事項**:

- Node.js の `TextDecoder` が EUC-JP エンコーディングをサポートしている必要があります
- 通常の Node.js 環境（full-icu または最新版）では問題なく動作します

---

### 2. `subset-fonts.py`

**目的**: Noto Sans JP フォントをサブセット化し、WOFF形式で出力します。

**処理内容**:

1. `chars.txt` / `chars-ext.txt` に含まれる文字のみを、それぞれ抽出
2. 不要なフォントテーブル（GPOS、GSUB、MATH等）を削除
3. ヒンティング情報を削除
4. WOFF形式（Zlib圧縮）で出力

**前提条件**:

- Python 3.6 以上
- 必要なPythonパッケージのインストール

**依存パッケージのインストール**:

```bash
pip install fonttools brotli
```

**使用方法**:

```bash
# Windows
py scripts/subset-fonts.py
```

**入力ファイル（Git管理外）**:

- `packages/assets/fonts/originals/NotoSansJP-Regular.ttf`
- `packages/assets/fonts/originals/NotoSansJP-Bold.ttf`

**出力ファイル（Git管理対象）**:

- `packages/assets/fonts/NotoSansJP-Regular.woff`
- `packages/assets/fonts/NotoSansJP-Bold.woff`
- `packages/assets/fonts/NotoSansJP-Ext-Regular.woff`
- `packages/assets/fonts/NotoSansJP-Ext-Bold.woff`

**目標サイズ**: 基本フォントは 500-700KB、追加フォントは 700-900KB（1ファイルあたり）

**注意事項**:

- `@react-pdf/renderer` が WOFF2 形式をサポートしていないため、WOFF形式で出力します
- 元フォントファイルは `packages/assets/fonts/originals/` ディレクトリに配置してください
- このディレクトリは `.gitignore` に含まれているため、リポジトリには含まれません

---

### 3. `create-template-image-mapping.mjs`

**目的**: テンプレート内の画像とサンプル画像の対応関係をファイルサイズに基づいて特定し、JSONマッピングファイルを生成します。

**処理内容**:

1. `packages/assets/images/samples/` 内のサンプル画像をスキャンし、ファイルサイズでインデックス化
2. 各テンプレート（`packages/assets/templates/*/images/`）の画像をスキャン
3. ファイルサイズの一致によりサンプル画像との対応関係を特定
4. マッピング結果をJSONで出力

**使用方法**:

```bash
node scripts/create-template-image-mapping.mjs
```

**入力**:

- `packages/assets/images/samples/*.webp` - サンプル画像群
- `packages/assets/templates/*/images/*.webp` - 各テンプレートの画像

**出力**:

- `scripts/output/template-image-mapping.json` - マッピングファイル

**出力例**:

```json
{
  "low-back-pain": {
    "images/img_001.webp": "sample_lying_09",
    "images/img_002.webp": "sample_lying_03"
  }
}
```

**用途**:

- テンプレート内の重複画像を削除し、サンプル画像への参照に置き換えることで、アプリケーションのバンドルサイズを削減できます

---

### 4. `generate-pwa-icons.mjs`

**目的**: ロゴ画像から各種サイズのPWAアイコンを自動生成します。

**生成されるファイル**:

| ファイル名             | サイズ  | 用途                              |
| ---------------------- | ------- | --------------------------------- |
| `icon-192x192.png`     | 192×192 | Android用                         |
| `icon-512x512.png`     | 512×512 | Android用、スプラッシュスクリーン |
| `apple-touch-icon.png` | 180×180 | iOS用                             |

**前提条件**:

- Node.js
- `sharp` パッケージ（画像処理ライブラリ）

**依存パッケージのインストール**:

```bash
pnpm add -D sharp
```

**使用方法**:

```bash
node scripts/generate-pwa-icons.mjs
```

**入力**:

- `packages/assets/icons/logo.png` - ソースロゴ画像

**出力**:

- `packages/assets/icons/icon-192x192.png`
- `packages/assets/icons/icon-512x512.png`
- `packages/assets/icons/apple-touch-icon.png`

---

### 5. `convert-ogp-image.mjs`

**目的**: 正方形の画像を1200×630pxのOGP推奨サイズにクロップし、PNG形式に変換します（X や note などの SNS で確実に表示するため PNG を採用）。

**処理内容**:

1. 元画像のアスペクト比を計算
2. OGP推奨サイズ（1200×630）に合わせて中央クロップ
3. PNG形式（`compressionLevel: 9`）で出力

**前提条件**:

- Node.js
- `sharp` パッケージ（画像処理ライブラリ）

**使用方法**:

```bash
node scripts/convert-ogp-image.mjs <入力ファイル> [出力ファイル]

# 例
node scripts/convert-ogp-image.mjs ogp_source.png apps/web/public/images/og-image.png
```

**入力**:

- 任意のPNG/JPEG/WebP画像（正方形推奨）

**出力**:

- 1200×630pxのPNG画像（OGP推奨サイズ）

**用途**:

- noteやX、Facebookなどでリンク共有時にサムネイル画像として表示される
- `apps/web/src/app/layout.tsx` のOGPメタデータで参照

---

### 6. `generate-sample-thumbnails.mjs`

**目的**: 画像ライブラリの一覧（約 64px のセル）に印刷用の元画像をそのまま読み込まないよう、サンプル画像の軽量サムネイルを生成します。

**処理内容**:

1. `packages/assets/images/samples/thumbs/` を削除して作り直す（削除・改名したサンプルのサムネイルを残さない）
2. `packages/assets/images/samples/*.webp` を長辺 240px（拡大はしない）に縮小
3. WebP（品質 70）で、元画像と同じファイル名で書き出す

**前提条件**:

- Node.js
- `sharp` パッケージ（ルートの devDependencies）

**使用方法**:

```bash
node scripts/generate-sample-thumbnails.mjs
```

**入力**:

- `packages/assets/images/samples/*.webp`

**出力（Git管理対象）**:

- `packages/assets/images/samples/thumbs/*.webp`（82 枚で合計 約 179KB。元画像は合計 約 1.85MB）

**注意事項**:

- 生成物はリポジトリにコミットします（ビルドや CI で `sharp` のネイティブバイナリを不要にするため）
- サンプル画像を追加・差し替えたら必ず再実行してください。全サンプル画像にサムネイルがあることは `packages/core/tests/lib/constants/sampleImages.test.ts` で確認しています
- 一覧以外（ホバー拡大・カード・PDF・ZIP）は元画像を使います

---

### 7. `generate-template-previews.mjs`

**目的**: テンプレート選択の画面に出す「仕上がりのサムネイル」を、公式テンプレートごとに生成します。実際のキャンバスを撮影するので、フォントも含めて画面と同じ見た目になります。

**処理内容**:

1. `packages/assets/templates/*/project.json` からテンプレートの一覧（フォルダー名と `meta.title`）を読む
2. テンプレートごとに新しいブラウザーコンテキスト（IndexedDB が空・同意ダイアログなし）で `/training` を 1440×1000 で開く
3. ヘッダーの「テンプレート」→ モーダル内のテンプレートを押して適用する
4. フォントと撮影範囲にかかるカード画像の読み込みを待ち、カードのグリッドの上端から 4:3 の範囲を撮影する
5. 幅 480px・WebP（品質 70）にして `preview.webp` として書き出す

**前提条件**:

- Node.js 22.18 以降（同意ダイアログの定数を `packages/core` の TypeScript から直接読み込むため）
- 開発サーバー（`pnpm dev:web`）が起動していること
- `playwright`（Chromium）と `sharp`（ルートの devDependencies）

**使用方法**:

```bash
node scripts/generate-template-previews.mjs
# 開発サーバーが別のポートのとき
node scripts/generate-template-previews.mjs --base-url http://localhost:3001
```

**入力**:

- `packages/assets/templates/*/project.json`

**出力（Git管理対象）**:

- `packages/assets/templates/*/preview.webp`（14 枚で合計 約 146KB。1 枚 30KB 以下が目安）

**注意事項**:

- 生成物はリポジトリにコミットします（ビルドや CI で Playwright を不要にするため）
- テンプレートを追加・変更したら必ず再実行してください。全テンプレートにサムネイルがあることは `packages/core/tests/lib/templates/index.test.ts` で確認しています
- 書き出し先は `packages/assets/` だけです。起動中の開発サーバーに反映するには `pnpm --filter @rehab-grid/web copy-assets` を実行するか、開発サーバーを再起動してください
- 開発サーバーの Service Worker が古いチャンクを返して画面がおかしいときは、ブラウザー側で Service Worker の登録を解除してから再実行してください

---

### 8. `copy-assets.mjs`

**目的**: `packages/assets/` の共有アセット（フォント・サンプル画像・テンプレート・ロゴ）を、アプリの `public/` にコピーします。

**使用方法**:

`apps/web` と `apps/desktop` の `predev` / `prebuild` で自動実行されます。手動で実行する場合は次のとおりです。

```bash
pnpm --filter @rehab-grid/web copy-assets
pnpm --filter @rehab-grid/desktop copy-assets
```

**注意事項**:

- コピー先は、実行したディレクトリの `public/` です。`fonts/`・`images/samples/`・`templates/` は**消してから書き直します**
- 実行したディレクトリに `next.config.ts` がなければ、何も消さずにエラーで終了します
- ビルドのキャッシュに変更が反映されるよう、`turbo.json` の `globalDependencies` に登録しています

---

### 9. `chars.txt` / `chars-ext.txt`

**目的**: フォントサブセット化に使用する文字リストファイルです。

**生成方法**:

- `generate_chars.mjs` を実行すると自動生成されます
- 手動で編集することも可能です（文字を追加・削除）

**文字数の目安**:

- `chars.txt` は約3,600文字、`chars-ext.txt` は約3,900文字（重複除去後）
- 文字数を減らすとフォントサイズが小さくなりますが、PDF で文字化けする文字が増えます

**カスタマイズ**:

- 画面でも Noto Sans JP で表示したい文字は、`generate_chars.mjs` の `medicalRaw` 変数に追加してください（`chars-ext.txt` からは自動で除かれます）
- PDF に印刷できればよい文字は、`generate_chars.mjs` の `extChars` に追加してください

---

## ワークフロー

### フォントサブセット化（初回セットアップ）

1. **元フォントファイルの配置**

   ```bash
   # packages/assets/fonts/originals/ ディレクトリを作成
   mkdir -p packages/assets/fonts/originals

   # Noto Sans JP フォントファイルを配置
   # - NotoSansJP-Regular.ttf
   # - NotoSansJP-Bold.ttf
   ```

2. **Pythonパッケージのインストール**

   ```bash
   pip install fonttools brotli
   ```

3. **文字リストの生成**

   ```bash
   node scripts/generate_chars.mjs
   ```

4. **フォントのサブセット化**
   ```bash
   py scripts/subset-fonts.py
   ```

### 文字セットの更新が必要な場合

1. `generate_chars.mjs` を編集（医療用語の追加など）
2. `node scripts/generate_chars.mjs` を実行して `chars.txt` / `chars-ext.txt` を再生成
3. `py scripts/subset-fonts.py` を実行してフォントを再生成

### PWAアイコンの更新

1. `packages/assets/icons/logo.png` を新しいロゴに置き換え
2. `node scripts/generate-pwa-icons.mjs` を実行

### サンプル画像の追加・差し替え

1. `packages/assets/images/samples/` に画像を配置し、`SAMPLE_IMAGES`（`packages/core/src/lib/constants/sampleImages.ts`）を更新
2. `node scripts/generate-sample-thumbnails.mjs` を実行し、`thumbs/` の生成物もコミット

### 標準テキストの変更

1. `SAMPLE_EXERCISE_PRESETS`（`packages/core/src/lib/constants/samplePresets.ts`）を更新
2. 変更前の文章を `PAST_TEMPLATE_EXERCISE_VARIANTS`（`packages/core/src/lib/constants/templateVariants.ts`）に移す（保存済みのカードを「編集済み」と取り違えないため。画像 ID の誤り・重複・文字数の超過は `packages/core/tests/lib/constants/samplePresets.test.ts` で検出）

### テンプレート画像マッピングの更新

テンプレートやサンプル画像を追加・変更した場合：

```bash
node scripts/create-template-image-mapping.mjs
```

### テンプレートの追加・変更

1. `packages/assets/templates/<path>/project.json` を配置し、`TEMPLATES`（`packages/core/src/lib/templates/index.ts`）を更新
2. 開発サーバーを起動して `node scripts/generate-template-previews.mjs` を実行し、`preview.webp` もコミット
3. サンプル画像の標準テキストと違う文章のカードがあれば、`TEMPLATE_EXERCISE_VARIANTS`（`packages/core/src/lib/constants/templateVariants.ts`）に反映（過不足は `packages/core/tests/lib/constants/samplePresets.test.ts` で検出）
4. 既存のカードの文章を変えたときは、変更前の文章を `PAST_TEMPLATE_EXERCISE_VARIANTS`（同じファイル）に移す（保存済みのカードを「編集済み」と取り違えないため。画像 ID の誤り・重複・文字数の超過は、3 と同じテストで検出）
5. 用量のラベル（`settings.dosageLabels`）は変えず、秒数は「1回30秒」の形で書く（標準テキストが既定のラベルを前提にしているため）

---

## トラブルシューティング

### `subset-fonts.py` でエラーが発生する場合

**エラー: `chars.txt` が存在しません**

- `generate_chars.mjs` を実行して `chars.txt` を生成してください

**エラー: 元フォントファイルが見つかりません**

- `packages/assets/fonts/originals/` ディレクトリに Noto Sans JP の TTF ファイルを配置してください
- ファイル名は正確に `NotoSansJP-Regular.ttf` と `NotoSansJP-Bold.ttf` である必要があります

**エラー: `fonttools` が見つかりません**

- `pip install fonttools brotli` を実行してパッケージをインストールしてください

**`fonts.test.ts` の「文字リストの文字がすべて収録されている」が失敗する**

- 元の Noto Sans JP に字形がない文字は、エラーにならずに収録から漏れます。`generate_chars.mjs` の `NO_GLYPH_CHARS` に加えて、文字リストを作り直してください

### フォントサイズが目標範囲外の場合

**基本フォントのサイズが大きすぎる（700KB以上）**:

- PDF に印刷できればよい文字は、`chars-ext.txt`（追加フォント）に移してください。文字を削ると PDF で文字化けします

**サイズが小さすぎる（基本 500KB未満・追加 700KB未満）**:

- 文字が不足している可能性があります
- `chars.txt` の内容を確認し、必要な文字が含まれているか確認してください

### `generate_chars.mjs` でエラーが発生する場合

**エラー: TextDecoder/EUC-JP error**

- Node.js のバージョンを確認してください（推奨: Node.js 22以上）
- `full-icu` パッケージをインストールするか、最新の Node.js を使用してください

### `generate-pwa-icons.mjs` でエラーが発生する場合

**エラー: ソースファイルが見つかりません**

- `packages/assets/icons/logo.png` が存在することを確認してください

**エラー: sharp関連のエラー**

- `pnpm add -D sharp` で sharp パッケージをインストールしてください
- Node.js のバージョンが sharp の要件を満たしていることを確認してください

### `create-template-image-mapping.mjs` で警告が出る場合

**警告: マッチするサンプル画像が見つかりません**

- 該当するテンプレート画像に対応するサンプル画像が存在しない可能性があります
- サンプル画像を追加するか、テンプレート画像が正しいか確認してください

**警告: サイズが重複しています**

- 異なる画像が同じファイルサイズを持っているため、マッピングが一意に特定できません
- 画像を再圧縮するか、マッピングを手動で確認してください

---

## 関連ファイル

- `packages/assets/fonts/originals/` - 元フォントファイル（Git管理外）
- `packages/assets/fonts/` - サブセット化されたフォントファイル（Git管理対象）
- `packages/assets/icons/` - PWAアイコン（Git管理対象）
- `packages/assets/images/samples/` - サンプル画像（Git管理対象）
- `packages/assets/templates/` - テンプレート定義とその画像
- `.gitignore` - `originals/` ディレクトリが除外されています

---

## 参考情報

- [fonttools ドキュメント](https://fonttools.readthedocs.io/)
- [Noto Sans JP ダウンロード](https://fonts.google.com/noto/specimen/Noto+Sans+JP)
- [WOFF 形式の仕様](https://www.w3.org/TR/WOFF/)
- [sharp ドキュメント](https://sharp.pixelplumbing.com/)
- [PWA アイコン要件](https://web.dev/articles/add-manifest)
