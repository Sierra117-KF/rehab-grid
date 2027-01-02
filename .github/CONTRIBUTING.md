# .github ディレクトリ

このディレクトリには、リハぐりプロジェクトの GitHub 運用に必要な設定ファイルが含まれています。

## ディレクトリ構造

```
.github/
├── CONTRIBUTING.md            # このファイル
├── dependabot.yml             # 依存関係自動更新設定
├── PULL_REQUEST_TEMPLATE.md   # PR テンプレート
├── ISSUE_TEMPLATE/            # Issue テンプレート
│   ├── config.yml             # Issue テンプレート設定
│   ├── bug_report.md          # バグ報告（日本語）
│   ├── bug_report_en.md       # バグ報告（英語）
│   ├── feature_request.md     # 機能要望（日本語）
│   └── feature_request_en.md  # 機能要望（英語）
└── workflows/                 # GitHub Actions ワークフロー
    ├── ci.yml                 # CI パイプライン
    └── release-desktop.yml    # Desktop版リリース
```

---

## Issue テンプレート

Issue作成時に選択可能なテンプレートを提供しています。

### テンプレート一覧

| ファイル                 | 名前            | 説明                         |
| ------------------------ | --------------- | ---------------------------- |
| `bug_report.md`          | バグ報告        | 不具合報告用（日本語）       |
| `bug_report_en.md`       | Bug Report      | 不具合報告用（英語）         |
| `feature_request.md`     | 機能要望        | 新機能リクエスト用（日本語） |
| `feature_request_en.md`  | Feature Request | 新機能リクエスト用（英語）   |

### config.yml

```yaml
blank_issues_enabled: true # テンプレートなしの空Issue作成を許可
contact_links: [] # 外部リンク（未設定）
```

---

## Pull Request テンプレート

`PULL_REQUEST_TEMPLATE.md` は PR 作成時に自動で適用されます。

### テンプレート内容

- **概要**: 変更内容の説明
- **関連Issue**: 関連するIssueへのリンク
- **変更の種類**: バグ修正、新機能、リファクタリング等
- **テスト**: テスト方法・確認事項
- **チェックリスト**: lint, type-check, test の確認
- **スクリーンショット**: UI変更時の添付

---

## CI/CD ワークフロー

### ワークフロー一覧

| ファイル               | 名前            | トリガー                      | 説明                                      |
| ---------------------- | --------------- | ----------------------------- | ----------------------------------------- |
| `ci.yml`               | CI              | main・`phase/**` への push/PR | リント、型チェック、監査、テスト、ビルド、Lighthouse |
| `release-desktop.yml`  | Release Desktop | `v*` タグ push                | Desktop版インストーラーのビルドとリリース |

---

### CI (`workflows/ci.yml`)

#### 概要

main・`phase/**` ブランチへのプルリクエストと直接 push のときに、コード品質・テスト・ビルド・Lighthouse の検査を行います。

#### 構成

検査は 1 つのジョブ（`Verify`）にまとめています。ジョブを分けると、依存のインストールなどの準備をジョブの数だけ繰り返すことになるためです。

| 順番 | 検査                                          | コマンド                                              |
| ---- | --------------------------------------------- | ----------------------------------------------------- |
| 1    | Oxlint によるコード品質・規約のチェック       | `pnpm lint`                                           |
| 2    | TypeScript の型チェック（ソース・テスト両方） | `pnpm type-check`・`pnpm type-check:test`             |
| 3    | npm と Cargo のパッケージのセキュリティ監査   | `pnpm audit --prod --audit-level=high`・`cargo audit` |
| 4    | jsdom 環境でのユニットテスト                  | `pnpm test:jsdom`                                     |
| 5    | Playwright を使用したブラウザテスト           | `pnpm test:browser`                                   |
| 6    | プロダクションビルドの検証                    | `pnpm build`                                          |
| 7    | [Lighthouse](#lighthouse) による計測          | `treosh/lighthouse-ci-action`                         |

1〜3 は、どれかが失敗しても残りを実行します。4 以降は、それまでがすべて成功したときだけ実行します。

#### 実行条件

- `main`・`phase/**` ブランチへの PR
- `main`・`phase/**` ブランチへの直接 push
- 手動実行（workflow_dispatch）

PR のマージによる push では、ジョブを省きます（`skipped` と表示されます）。PR で同じ検査が済んでいるためです。

> **Note**: PR の検査は、その PR に最後に push した時点の `main` と合わせた内容で行われます。複数の PR を続けてマージしたときは、組み合わせた結果は検査されません。Actions の画面の「Run workflow」か `gh workflow run ci.yml --ref main` で、`main` を手動で検査してください。

---

### Release Desktop (`workflows/release-desktop.yml`)

#### 概要

バージョンタグ（`v*`）をpushすると、Windows用のDesktopアプリケーションをビルドし、GitHub Releasesにドラフトとしてアップロードします。

#### 生成される成果物

| 形式        | ファイル                         | 用途                           |
| ----------- | -------------------------------- | ------------------------------ |
| NSIS (.exe) | `rehab-grid_x.x.x_x64-setup.exe` | 一般ユーザー向けインストーラー |

#### リリース手順・リリースノートの定型フォーマット

バージョン更新対象ファイル一覧、注釈付きタグの作成・ビルド監視、GitHub Releases の説明文テンプレート、公開後のトップページリンク更新までの標準手順は [docs/release-guide.md](../docs/release-guide.md) にまとめています。

1. リリース準備 PR で各パッケージ・Tauri 設定・`APP_VERSION`・`CHANGELOG.md`・アプリ内更新履歴を次バージョンへ更新
2. `main` へマージ後、注釈付きタグ（`vX.Y.Z`）を push して `Release Desktop` ワークフローを起動
3. 自動生成されたドラフト Release（「`リハぐり vX.Y.Z`」）の説明文を定型テンプレートに沿って編集し、Latest として公開
4. 公開後に `apps/web/src/app/page.tsx` の Windows 版ダウンロードリンクを新バージョンへ更新

#### 必要なシークレット

| シークレット   | 説明                  | 設定方法                     |
| -------------- | --------------------- | ---------------------------- |
| `GITHUB_TOKEN` | GitHub API アクセス用 | 自動で提供される（設定不要） |

#### ビルド環境

- **OS**: Windows Server (windows-latest)
- **Node.js**: v22
- **pnpm**: v10
- **Rust**: stable

#### キャッシュ

ビルド時間短縮のため、以下をキャッシュしています：

- pnpm パッケージキャッシュ（`pnpm-lock.yaml` ベース）
- Cargo レジストリ・依存関係（`Cargo.lock` ベース）
- Tauri ビルドターゲット（増分ビルド用）

---

### Lighthouse

#### 概要

CI の最後のステップで、Web版のパフォーマンス、アクセシビリティ、ベストプラクティス、SEOを自動チェックします。

#### 計測対象

- トップページ（`/index.html`）
- エディタ画面（`/training.html`。カードのない最初の表示）
- 更新履歴・利用規約・プライバシーポリシー（`/changelog.html`・`/terms.html`・`/privacy.html`）

> **Note**: ダイアログの中や、カードを置いた後の画面は計測されません。これらの画面を変えたときは、ブラウザの開発者ツールなどで確認してください。

#### 判定

| カテゴリ       | 閾値 | 下回ったとき | 説明                                 |
| -------------- | ---- | ------------ | ------------------------------------ |
| Performance    | 80%  | 警告         | ページ読み込み・インタラクション速度 |
| Accessibility  | 90%  | 失敗         | アクセシビリティ対応度               |
| Best Practices | 90%  | 警告         | Web開発のベストプラクティス準拠度    |
| SEO            | 90%  | 警告         | 検索エンジン最適化                   |

カテゴリの点数は多くの検査の平均で、違反が1つあっても閾値を超えることがあります。そのため、次の検査は点数とは別に、違反が1件でもあれば失敗にします。

- 文字のコントラスト比（`color-contrast`）と、文中のリンクの見分けやすさ（`link-in-text-block`）
- ボタン・リンク・入力欄の名前（`button-name`・`link-name`・`label`・`select-name`・`aria-input-field-name`・`aria-toggle-field-name`）
- 画像の代替テキスト（`image-alt`）

#### レポートの確認

1. GitHub Actions の実行結果ページを開く
2. 「Artifacts」セクションから `lighthouse-results` をダウンロード
3. HTML レポートをブラウザで開いて詳細を確認

#### 設定ファイル

Lighthouse CI の設定は `apps/web/lighthouserc.json` で管理しています。

---

## ローカルでの動作確認

### CI相当のチェック

```bash
# リント
pnpm lint

# 型チェック
pnpm type-check
pnpm type-check:test

# テスト
pnpm test:jsdom
pnpm test:browser

# ビルド
pnpm build
```

### Desktop版ビルド

```bash
# 開発モード
pnpm dev:desktop

# プロダクションビルド（インストーラー生成）
pnpm build:desktop
```

### Lighthouse ローカル実行

```bash
# Web版をビルド
pnpm --filter @rehab-grid/web build

# Lighthouse CLI でチェック（要: lighthouse をグローバルインストール）
npx lighthouse http://localhost:3000/training --view
```

---

## トラブルシューティング

### CI が失敗する

| エラー              | 原因                         | 解決策                                                 |
| ------------------- | ---------------------------- | ------------------------------------------------------ |
| `pnpm install` 失敗 | lockfile の不整合            | `pnpm install` をローカルで実行し、lockfile をコミット |
| 型エラー            | TypeScript の型定義が不足    | `pnpm type-check` でローカル確認後、修正               |
| テスト失敗          | テストコードまたは実装のバグ | `pnpm test` でローカル確認後、修正                     |

### Desktop版ビルドが失敗する

| エラー                     | 原因                     | 解決策                                               |
| -------------------------- | ------------------------ | ---------------------------------------------------- |
| Rust コンパイルエラー      | 依存関係の問題           | `Cargo.lock` を更新してコミット                      |
| フロントエンドビルドエラー | Next.js ビルドの問題     | `pnpm --filter @rehab-grid/web build` でローカル確認 |
| タイムアウト               | 初回ビルドに時間がかかる | 2回目以降はキャッシュで高速化される                  |

### Lighthouse スコアが低い

| カテゴリ      | よくある原因         | 改善策                       |
| ------------- | -------------------- | ---------------------------- |
| Performance   | 画像サイズが大きい   | WebP形式で圧縮、遅延読み込み |
| Accessibility | 文字色が薄い         | `globals.css` の色の変数を使う（グレーの背景に置く小さいオレンジの文字は `text-primary-strong`） |
| Accessibility | 操作部品に名前がない | `aria-label` か `<label>` を付ける |

---

## 参考リンク

- [Tauri公式ドキュメント](https://v2.tauri.app/)
- [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci)
- [Dependabot options reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference)
- [Dependabot pnpm workspace catalogs サポート](https://github.blog/changelog/2025-02-04-dependabot-now-supports-pnpm-workspace-catalogs-ga/)
