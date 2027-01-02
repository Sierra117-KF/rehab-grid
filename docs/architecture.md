# アーキテクチャ・仕様リファレンス

CLAUDE.md / AGENTS.md に常駐させるほどではないが、実装判断で参照する情報をまとめる。

---

## ディレクトリ構成

```
rehab-grid/
├── apps/
│   ├── desktop/            # Windows版（Tauri）。src-tauri/ に Rust バックエンド
│   └── web/                # Web版（PWA対応）
├── packages/
│   ├── assets/             # 共有アセット（fonts / icons / images / templates）
│   ├── config/             # oxlint の自作ルール、typescript・postcss の共有設定
│   ├── core/               # hooks, lib（DB/Store/Schemas/Constants）, types, utils, workers
│   ├── pages/              # 共有ページ（training / privacy / terms / changelog）
│   └── ui/                 # components（editor / layout / pdf / ui / wrapped）, styles
├── docs/
├── oxlint.config.ts        # リンターの設定（全パッケージ共通）
└── scripts/                # フォントサブセット生成等
```

各アプリ・パッケージのテストは `tests/` に配置する。

## 共有設定パッケージ（`@rehab-grid/config`）

- `@rehab-grid/config/typescript`: strict + `noUncheckedIndexedAccess` など
- `@rehab-grid/config/postcss`: Tailwind CSS v4 統合

各パッケージは `extends` / `import` で継承する。

## リンター（Oxlint）

設定はルートの `oxlint.config.ts` 1 ファイルに集約し、パッケージごとの違いは `overrides` の `files`（ルートからの相対パス）で表す。型情報を使うルールは、各ファイルに最も近い `tsconfig.json` で評価される。警告も失敗として扱う。

規約のうち、次のものはルールで強制している。

| 規約 | ルール |
| --- | --- |
| 外部へ通信しない | `no-restricted-globals` / `no-restricted-properties`（同梱ファイルを読む 3 ファイルだけ `fetch` を許可） |
| バレルから import しない。相対パスでパッケージの境界を越えない | `no-restricted-imports` |
| `useEffect` は、コンポーネントの外で定義したカスタムフック（`use*`）の中だけ | `local/no-use-effect` |
| 命名規則 | `local/naming-convention` |
| コメントでルールを無効化しない | `local/no-disable-directive` |
| 型アサーションで型を狭めない（テストは対象外） | `typescript/no-unsafe-type-assertion` |
| `alert` / `confirm` / `prompt` を使わない | `no-alert` |
| export に JSDoc を付ける | `jsdoc-js/require-jsdoc` |

`local/*` は Oxlint に内蔵されていないルールで、`packages/config/oxlint/local-rules.js` に置く。`local/no-disable-directive` だけは、報告ではなく例外を投げてファイルの検査を失敗させる（報告は、無効化コメント自体で消せてしまうため）。

## 共有アセットの自動コピー

`packages/assets/` に置いたファイルは、ビルド時のスクリプトで各アプリの公開ディレクトリへコピーされる。コピー先は git 管理外で、ビルドごとにクリーンアップされる。アプリ側の `public/` に直接アセットを追加しても消えるので、必ず `packages/assets/` に置く。

## モノレポでの型解決の落とし穴

pnpm モノレポでは、パッケージ境界を越えた間接依存の型を TypeScript が解決できないことがある（例: `apps/web` のテストから `packages/core` が依存する `jszip` の型が見つからない）。

対処は優先順位順に:

1. **使用するパッケージの `package.json` に依存を明示追加する**（推奨）。pnpm ワークスペースでは同バージョンがホイスティングされるため実質的な重複は起きず、Turbopack / Next.js 16 で確実に動く。
2. テスト環境限定なら `tsconfig.test.json` の `paths` にワークスペースパッケージをマッピングする（例: `"@rehab-grid/core/*": ["../../packages/core/src/*"]`）。

**禁止**: `tsconfig.json` の `paths` で `node_modules` 内のパッケージにマッピングしないこと。Turbopack が `paths` をモジュール解決に使うため、ChunkLoadError やバージョン不整合を引き起こす。

```jsonc
// NG
"lucide-react": ["../../packages/ui/node_modules/lucide-react"]
```

## セキュリティ・プライバシー要件

外部 API への送信を一切行わない。これは「外部へ送信する処理を持たない」という設計とコードで守るもので、CSP は万一に備えた多層防御の一つと位置づける。CSP は以下を維持する。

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

- Desktop 版のみ `connect-src 'self' ipc: http://ipc.localhost tauri:;` を追加（`frame-ancestors` は Web 版の `_headers` のみ）
- **CSP が防ぐもの**: fetch / XHR / WebSocket の送信先を自サイトに限定（`connect-src`）、外部 CDN 等からのスクリプト・フォント・画像の読み込みを禁止（`script-src` / `font-src` / `img-src`）、フォームの送信先を限定（`form-action`）、他サイトへの埋め込みを禁止（`frame-ancestors`）
- **CSP が防がないもの**: Next.js の静的出力でハイドレーション用のインラインスクリプトが要るため `'unsafe-inline'` を許可しており、スクリプトの注入は CSP では止まらない。注入への防御は React のエスケープと、取り込み時の Zod 検証・DOMPurify サニタイズが担う。外部向けの文書で「CSP で遮断」と書かない
- `'unsafe-inline'` の除去（nonce／hash 化）は、Next.js が静的出力で正式対応したら再検討する
- フォントは `public/fonts/` にローカル配置（CDN 不使用）
- XSS 等 OWASP Top 10 を意識する

## パフォーマンス目標

- 画像 20 枚程度で D&D・文字入力がカクつかない
- エクスポート JSON は 5〜10MB 以内
- PDF 生成は Web Worker でメインスレッドをブロックしない

## 機能仕様

### 画像管理

キャンバスへの直接ドラッグ＆ドロップ / ファイル選択（複数枚・モバイルはカメラ撮影対応） / 画像ライブラリのドロップゾーン / クリップボード貼り付け（Ctrl+V）。取り込み時にメインスレッドで自動圧縮（長辺 1200px / WebP 推奨、外部 CDN 不使用）し、IndexedDB に **Blob** として保存する。

- キャンバスへ画像ファイルをドロップ、または空のキャンバスの「写真から始める」から複数枚を選ぶと、`useCreateCardsFromFiles` 経由で取り込みとカード作成（`addNewItemsWithImages`、1 件の履歴）をまとめて行う。カード上限（10 枚）を超えた分も画像ライブラリには保存し、トーストで案内する
- ドロップ対象外の領域へファイルを落としたときのブラウザ遷移は `usePreventFileDropNavigation` で防止する
- 画像ライブラリは「取り込み画像（新しい順）→ サンプル画像」の順に表示し、サムネイル表示と運動名の一覧表示を切り替えられる。編集したサンプル画像などをサンプル画像と取り違えないよう、取り込み画像のサムネイルには「取込」のラベルを常に付ける
- 取り込み画像カード・画像なしカードの `PropertyPanel` から「2分割で並べる」（`TwoPanelModal`）を開き、取り込み画像 2 枚の左右 2 分割（1200×720 の 5:3 合成・コマごとのドラッグ位置調整と拡大・左右入替・画像なしカードからの新規作成可）を非破壊で新しい取り込み画像として保存できる

### 編集・レイアウト

空のキャンバスでは `EditorEmptyState`（`Canvas` の `emptyState` スロット）から「写真から始める」「おすすめテンプレート（6 件）」「すべて見る」「白紙から始める」を選べる。テンプレート選択（14 種の公式テンプレート・マイテンプレート）、グリッド 1〜4 列とスライド（A4 横・1 ページ 1 運動）の切替、カード型編集（D&D で並べ替え）、マイ運動からのカード追加、スニペット（定型文・マイ定型文）挿入。

- 公式テンプレートは事前に Playwright で実際のキャンバスを撮影した仕上がりサムネイル（`packages/assets/templates/*/preview.webp`、生成は `scripts/generate-template-previews.mjs`）を `TemplatePreviewImage` で表示する（読み込み失敗時はアイコンへフォールバック）。マイテンプレートは先頭 4 枚の画像を 2×2 で並べた `UserTemplateThumbnail` を表示する
- テンプレート選択モーダルの開閉状態は `useModalStore` で管理し、適用処理は `applyTemplate` に共通化している
- Web 版のトップページからも、代表のテンプレートを「新しい指導箋」として開ける（`openTemplateInEditor`）。免責事項の同意が要るときは、開く処理を `useModalStore` の `afterConsent` に預け、同意後に実行する（モーダルを閉じたら捨てる）
  - `useEditorStore` は読み込まれた時点で前回の指導箋を DB から開くため、`isLoaded` を待ってからテンプレートを開く。待たないと、後から前回の指導箋で上書きされうる
- サンプル画像を配置すると、`SAMPLE_EXERCISE_PRESETS`（全 82 枚）から標準の運動名・説明・用量・注意点を自動入力する。空きキャンバスへのドロップや未編集カード（前のサンプル画像の標準テキスト、または公式テンプレートの文章のままのカードを含む。公式テンプレートの文章は `TEMPLATE_EXERCISE_VARIANTS`、両者の以前の文章は `PAST_TEMPLATE_EXERCISE_VARIANTS` と照合する。デスクトップ D&D・モバイル選択）では 1 件の履歴で自動反映し、編集済みカードでは既存テキストを保護して画像のみ差し替え、トーストのアクションボタンから任意で適用できる（stale ガード付き）。`PropertyPanel` の画像セクションからも「標準の運動名・説明を読み込む」ボタンでいつでも再読み込みでき、「元に戻す」付きトーストで復元できる
  - 標準テキストの回数は、既定のラベル「回数」を前提に数字だけで書いている。回数欄のラベル（`settings.dosageLabels.reps`）を変えた指導箋では、「10 秒数」と読み違えないよう「10回」と単位を付けて入れる（`getSamplePresetForLabel`）
- 文字サイズは指導箋全体の設定 `settings.textScale`（小 / 中 / 大。値は `"standard"` / `"large"` / `"xlarge"`）だけで決め、「デザイン設定 → 文字の大きさ」で選ぶ。カードごとの設定は持たない
  - 新しい指導箋は「中」で作る（`createNewProject`）。値のないデータは、保存済みの指導箋の見た目を変えないよう「小」で補う（`resolveProjectSettings`）。公式テンプレートのうち 2 列の 10 件は、ページ数を増やさないよう値を持たせず「小」のままにしている
  - 2〜4 列は設定ごとのサイズの組（`FONT_SIZES` / `FONT_SIZES_LARGE` / `FONT_SIZES_XLARGE`）を使う。「大」のタイトル・用量は「中」と同じ
  - 1 列・スライド・`.pptx` は専用の基準サイズを持ち、説明・注意点（見出しを含む）だけに倍率 `TEXT_SCALE_RATIOS`（1 / 1.25 / 1.5）を掛ける
- `PropertyPanel` には選択中のカードの内容だけを置き、指導箋全体の設定は `DesignSettingsForm` に置く。使う頻度の低い設定（用紙の向き・用量ラベル・カラーコード）は「詳細設定」に折りたたむ
  - デスクトップは右パネル（`EditorSidePanel`）の「カードの編集」「デザイン設定」のタブで切り替え、キャンバスを見ながら変えられる。モバイルは `MobileSidebar` と `DesignSettingsDialog` で別々に開く
  - 開いているタブは `useEditorStore` の `rightPanelTab`。カードを選ぶ・追加する・複製すると「カードの編集」、選択を外すと「デザイン設定」になる（空のキャンバスでは「カードの編集」）。選択と同じ `set()` で決め、`useEffect` で同期しない。履歴・保存には含めず、Undo / Redo でも変えない
- 説明・注意点の文中では、`**` で囲んだ部分だけを太字にできる（`utils/boldMarkup.ts`。タイトル・用量は対象外）。入力欄の「B」ボタンは選択範囲を囲み、太字の部分を選んでいれば外す
  - 改行をまたぐもの・中身が空のもの・閉じていないものは、記号をそのまま文字として出す
  - 記号も文字数（説明 200 字・注意点 50 字）に数え、保存データには記号付きの文字列のまま持つ。マイ運動・マイ定型文の一覧では記号を外して見せる

### 保存・復元

IndexedDB へオートセーブ（最後の変更から 2 秒後）。指導箋は複数保存でき、「マイ指導箋」一覧から切り替え・新規作成・複製・削除・タイトル検索ができる。

- `projects` テーブルに 1 指導箋 1 レコード（新規は `nanoid`、旧バージョンのデータは ID `"current"` のまま 1 件目として扱う）。`images` テーブルは全指導箋で共有するライブラリ
- 編集中の指導箋の ID はストアの `projectId`。最後に開いた ID を localStorage（`rehab-grid-active-project-id`）に記録し、起動時は「記録した ID → 更新日時が最新 → 新規作成」の順に開く
- オートセーブの保存先は保存を予約した時点の ID。切り替え・新規作成・インポート（新規）の前に保留中の保存を確定（`flush`）し、編集中の指導箋を削除するときは破棄（`cancel`）する
- 画面を離れるときは、2 秒を待たずに保存する。画面が隠れたとき（`visibilitychange`）は保存だけ行い、閉じる・再読み込みのとき（`beforeunload`）は未保存の編集がある間だけブラウザの確認も出して、保存の時間を作る
- Desktop 版のウィンドウは `beforeunload` の確認を出さず、保存も待たずに閉じる。そのため `DesktopSaveOnClose` が Tauri の `onCloseRequested` で保存を待ってから閉じる（権限 `core:window:allow-destroy`）。初めて保存に失敗したときは閉じるのをやめ、すでに失敗の帯が出ていれば閉じる
  - ルートレイアウトに置き、全ページで動かす。編集の直後にほかのページへ移ってから閉じても保存を待つためと、Tauri がページを読み込み直しても前の登録を残し、登録がある間は閉じる操作を JS に任せるため（応答するページがないと、ウィンドウを閉じられなくなる）
  - フッター（`DesktopNavFooter`）のページ移動は `<Link>` で行い、ストアと保留中の保存を残す。`<a>` で読み込み直すと、未保存の間はブラウザの確認が出る
- オートセーブと起動時の読み込みに失敗したときは、ストアの `isSaveFailed` / `isLoadFailed` を立て、画面の端の帯（`StorageFailureBanner`。デスクトップは上、モバイルは下）で知らせ続ける。保存に成功するか、別の指導箋を開くと消える
- DB 全体を読めないときは、`useLiveQuery` が描画中に例外を投げるため、上の帯ではなく各アプリの `app/error.tsx`（`AppErrorScreen`）で案内する。エディタのヘッダーは Web 版では `(editor)/layout.tsx` にあり、同じ階層の `error.tsx` では受け止められないので、`app/` の直下に置く。免責モーダルはルートレイアウトに置くと案内画面にかぶさるため、各ページ・レイアウトに置く
- 別のタブが編集中の指導箋は削除できず、1 件でもあれば全置換の復元もできない（消したあとに、相手のオートセーブで復活するのを防ぐ）
- 取り込み画像を削除するとき、他の指導箋・マイテンプレート・マイ運動が参照していれば確認ダイアログで警告する。指導箋を削除しても取り込み画像は残す
- 2 件目以降の指導箋を作るとき `navigator.storage.persist()` を要求する（外部通信なし）

### マイライブラリ（マイテンプレート・マイ運動・マイ定型文）

Dexie の version 2 で `userTemplates`（`ProjectFile` を名前付きで保存）・`exerciseCards`（カード 1 枚）・`customSnippets`（注意点の定型文）のテーブルを追加した（version 1 の宣言は残す。テーブル追加のみなのでデータ移行なし）。

- 保存時はインポートと同じ Zod スキーマ（`projectFileSchema` / `editorItemSchema`）を通す。取り込み画像は画像ライブラリの ID で参照し、画像は複製しない
- 呼び出し時はカード・注意点の ID を `cloneItemWithNewIds` で振り直す（公式テンプレートの適用・カードの複製と共通）。マイテンプレートはインポートと同じ `openImportResult` で開き、タイトルはテンプレート名になる。マイ運動の追加は 1 件の履歴
- マイ定型文は定型文ダイアログの先頭カテゴリ「マイ定型文」に表示する。定型文の内容を React の key・選択状態のキーに使うため、組み込み・登録済みと同じ文言は登録しない

エクスポートは 2 形式:

- **軽量 JSON**（`.json`）: テキストのみ
- **完全バックアップ**（`.zip`）: JSON + 画像

インポート時は Zod バリデーション + DOMPurify サニタイズを必ず通す。インポート・テンプレート適用は、編集中の指導箋にカードがあれば「新しい指導箋で開く」（既定）か「現在の指導箋に上書き」を選ばせる。

### PDF 出力

`@react-pdf/renderer` でクライアントサイド生成。A4 サイズ、Noto Sans JP 埋め込み。キャンバス UI のレイアウト・PDF プレビュー・PDF 出力の 3 者が一致すること。生成は Web Worker で行う。

スライド（`layoutType: "slide"`）は用紙の向きの設定に関わらず A4 横で、カード 1 枚ごとに 1 ページを作り、全ページにヘッダーを出す。カードの大きさは固定値で、説明・注意点の行数は PDF とキャンバスで共通の関数（`getSlideTextLines`）で決める。1 週間のチェック表はヘッダー付きの別ページに出す。

1〜4 列の説明・注意点の行数は次のように決め、描画・ページ数の見積もり・キャンバスで同じ結果を使う。

- まず、説明は `getPdfCardDescriptionText`（最大 4 行の概算）、注意点は 1 件 3 行で切り詰める
- さらに `getPdfCardTextLimits` で、カードが 1 ページ目に収まる行数まで減らして「…」で切る（1 ページより高いカードは react-pdf に縦へ押し縮められ、行が次の項目に重なるため）。行数の配分（注意点を 3 → 2 → 1 行と減らして説明を 3 行確保し、足りなければ説明を減らす）は `allocatePdfCardTextLines` をスライドと共用する。2 列を横向きにした「大」で最大入力に近いカードだけは、1 行ずつに減らしても 1 ページ目に入らず、次のページから始まる（行は重ならない）
- 太字は半角文字の幅が広いため、行数の見積もりに `getPdfHalfWidthRatio` の比率を使う（全角は太字でも 1em）
- 文中の `**太字**` は、最大文字数で切る → 記号を外して太字の範囲を覚える（`parsePdfDescription` / `parsePdfPrecaution`）→ 見積もり・切り詰め・改行の挿入 → 範囲を合わせ直す（`toBoldSegments`）の順に処理する。一部でも太字を含む文章は、全体を太字の幅で見積もる

CJK ハイフネーション問題は [react-pdf-renderer-hyphenation.md](./react-pdf-renderer-hyphenation.md) を参照。

### PowerPoint 出力

ヘッダー右上の「ダウンロード」メニュー（PDFプレビュー / PDFダウンロード / PowerPointダウンロード）から、編集できる `.pptx` を出力する。`pptxgenjs` を `@rehab-grid/core` の `lib/pptx/` 内で動的 import して生成し（Worker は使わない）、`downloadBlob` で保存する。外部通信はなく、画像は data URL で埋め込む。

- レイアウト設定（`grid1`〜`grid4`・`slide`）に関わらず、PDF のスライド形式と同じページ構成（A4 横 297×210mm・1 スライド 1 運動・末尾にチェック表・2 枚以上でページ番号）で出す。寸法は `getPdfSlideCardSize` / `getPdfSlideColumns` を PDF と共有する
- PDF との違いは「PowerPoint で編集しやすいこと」を優先した結果: 説明・注意点は切り詰めず、収まらないときだけ文字を段階縮小（`PPTX_RIGHT_COLUMN_SCALES`）。文字の大きさが「中」「大」のときは、選んだ倍率から 1.25 → 1 → 0.9 → 0.8 → 0.72 の順に倍率の上限を下げる（下限は選んだサイズによらず基準サイズの 0.72 倍）ため、長文では選んだサイズより小さくなることがある。ヘッダーはスライドマスターではなく各スライドの通常オブジェクト。チェック表はネイティブ表
- 文中の `**太字**` は、同じ段落の中で太字の run に分ける。PptxGenJS は段落の設定を run ごとに出力するため、1 つの段落のすべての run に同じ値（`paraSpaceBefore` など）を付ける
- フォントは游ゴシック（`Yu Gothic`）を指定し、全テキストに `lang="ja-JP"` を付ける（禁則処理のため）。行間は pt 固定（`lineSpacing`）。テーマフォントも游ゴシックにし、PowerPoint で追加したテキストボックスも揃える
- 画像は JPEG / PNG に変換して埋め込む（WebP 非対応の PowerPoint 2016/2019 のため）。縦横比は `fitImageRect` で自前計算する
- Web 版の Service Worker はビルド出力の全 JS チャンクをプリキャッシュするため、デプロイ直後のオフラインでも PowerPoint を生成できる

## URL 構造

| パス         | Web版                        | Desktop版           |
| ------------ | ---------------------------- | ------------------- |
| `/`          | トップページ（アプリ紹介）   | エディタ（直接表示）|
| `/training`  | エディタ                     | —                   |
| `/privacy`   | プライバシーポリシー         | 同左                |
| `/terms`     | 利用規約                     | 同左                |
| `/changelog` | 更新履歴                     | 同左                |
| `/*`         | 404（5秒後にトップへ）       | —                   |

Desktop 版の UI 差異:

- ランディングページなし（起動時に即エディタ）
- 専用ヘッダー（`apps/desktop/src/components/DesktopEditorHeader.tsx`）に情報ページへのリンクを配置
- 起動時、未同意ならセキュリティ免責モーダルを自動表示（判定は Web 版と同じ。同意した文面のバージョンと時刻を localStorage に残し、前回の同意から 30 日を過ぎたときと、`SECURITY_DISCLAIMER_VERSION` を上げたときに再表示）。データの保存とバックアップの説明は Desktop 版専用の文面
