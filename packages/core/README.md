# @rehab-grid/core

アプリケーション共通のコアロジック、ユーティリティ、型定義を提供するパッケージです。

## 概要

このパッケージは以下の責務を担います：

| 責務 | 説明 |
|-----|------|
| **データ永続化** | Dexie を用いた IndexedDB 管理（プロジェクト・画像保存） |
| **状態管理** | Zustand によるグローバルストア（エディタ・モーダル） |
| **検証・サニタイズ** | Zod スキーマ + DOMPurify による安全性確保 |
| **マルチメディア処理** | 画像圧縮、PDF 生成（Web Worker）、PowerPoint（`.pptx`）生成、ZIP 操作 |
| **定数・テンプレート管理** | 14 個の自主トレテンプレートと 140 以上のメッセージ定数 |

---

## エクスポート一覧

### メインエクスポート

```typescript
import {
  // データベース
  db,
  saveProject,
  loadProject,
  createNewProject,
  saveImage,
  getImage,
  deleteImage,

  // ストア
  useEditorStore,
  useModalStore,

  // スキーマ
  projectFileSchema,
  sanitizeText,

  // 定数
  APP_NAME,
  APP_VERSION,
  MESSAGES,
  SAMPLE_IMAGES,

  // テンプレート
  TEMPLATES,

  // プラットフォーム
  Platform,

  // ユーティリティ
  cn,
  debounce,
  downloadBlob,
  exportToJSON,
  exportToZip,
  importProject,
  processAndSaveImage,
} from "@rehab-grid/core";
```

### サブパスエクスポート

```typescript
// フック（個別インポート推奨）
import { useCanvasImages } from "@rehab-grid/core/hooks/useCanvasImages";
import { useImageUpload } from "@rehab-grid/core/hooks/useImageUpload";
import { usePasteImage } from "@rehab-grid/core/hooks/usePasteImage";
import { usePdfWorker } from "@rehab-grid/core/hooks/usePdfWorker";

// スキーマ
import { projectFileSchema } from "@rehab-grid/core/lib/schemas";

// 型定義
import type { EditorItem, ProjectFile } from "@rehab-grid/core/types";
```

---

## ディレクトリ構成

```
packages/core/
├── src/
│   ├── index.ts            # バレルエクスポート
│   ├── hooks/              # カスタムフック（11個）
│   │   ├── useCanvasImages.ts
│   │   ├── useCreateCardsFromFiles.ts
│   │   ├── useEditorShortcuts.ts
│   │   ├── useHasEditorHistory.ts
│   │   ├── useImageUpload.ts
│   │   ├── useIsUnmountedRef.ts
│   │   ├── useMediaQuery.ts
│   │   ├── useObjectUrls.ts
│   │   ├── usePasteImage.ts
│   │   ├── usePdfWorker.ts
│   │   └── usePreventFileDropNavigation.ts
│   ├── lib/
│   │   ├── backup/         # 一括バックアップの書き出し・解析（archive）と復元（restore）
│   │   ├── changelog/      # 更新履歴エントリ
│   │   ├── constants/      # 定数定義（16モジュール）
│   │   ├── db/             # IndexedDB（Dexie）
│   │   ├── pdf/            # PDF ドキュメント要素の組み立て（layout/metrics はメインスレッド共用）
│   │   ├── pptx/           # PowerPoint（.pptx）スライドの組み立て（pptxgenjs は動的 import）
│   │   ├── schemas/        # Zod スキーマ
│   │   ├── store/          # Zustand ストア
│   │   ├── templates/      # テンプレートメタデータ
│   │   ├── libraryItems.ts # 指導箋・マイテンプレート・マイ運動のカードの列挙
│   │   ├── platform.ts     # プラットフォーム検出
│   │   ├── settings.ts     # プロジェクト設定のデフォルト値補完
│   │   └── utils.ts        # cn() 関数
│   ├── types/              # 型定義（11モジュール）
│   ├── utils/              # ユーティリティ関数（22モジュール）
│   └── workers/            # Web Worker
│       └── pdf.worker.ts
├── tests/                  # テストファイル
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## hooks/ - カスタムフック

### フック一覧

| フック名 | 用途 | 主な戻り値 |
|---------|------|-----------|
| `useCanvasImages` | IndexedDB + サンプル画像の URL 統合（`{ sampleThumbnails }` オプション対応） | `Map<string, string>` (id → URL) |
| `useCreateCardsFromFiles` | 複数画像ファイルの取り込み＋カード一括追加（再入防止・stale 検知付き） | `{ createCardsFromFiles, isUploading }` |
| `useEditorShortcuts` | Undo / Redo のキーボードショートカット（Ctrl/Cmd+Z 等） | `void` |
| `useHasEditorHistory` | LocalStorage からエディタ使用履歴を判定 | `boolean` |
| `useImageUpload` | ファイル選択による画像アップロード | `{ openFilePicker, isUploading }` |
| `useIsUnmountedRef` | 画面を離れたかどうかの判定（非同期処理の中断用） | `RefObject<boolean>` |
| `useMediaQuery` | メディアクエリ監視 | `boolean` |
| `useObjectUrls` | Blob → Object URL 変換・メモリ管理 | `Map<string, string>` |
| `usePasteImage` | クリップボード貼り付け（Ctrl+V）の監視。取り込む画像ファイルを `onPaste` に渡す（保存は呼び出し側） | `void` |
| `usePdfWorker` | Web Worker による非同期 PDF 生成 | `{ generatePdf, state, blob }` |
| `usePreventFileDropNavigation` | 未処理領域へのファイルドロップによるページ遷移を防止 | `void` |

### 使用例

```typescript
// 画像ライブラリ用 URL Map 取得
const { imageUrlMap, isLoading } = useCanvasImages(imageIds);

// ファイル選択ダイアログ
const { openFilePicker, isUploading } = useImageUpload({
  onSuccess: (id) => console.log("Saved:", id),
  onError: (err) => console.error(err),
});

// クリップボード貼り付け監視
usePasteImage({
  onPaste: (file) => void createCardsFromFiles([file]),
  enabled: !isHeldElsewhere,
});

// PDF 生成
const { generatePdf, state, blob } = usePdfWorker();
await generatePdf(projectData);
```

---

## lib/ - コアロジック

### db/ - IndexedDB 管理

Dexie を使用した IndexedDB ラッパー。5 つのテーブルを管理します（`userTemplates` 以下の 3 つは version 2 で追加。version 1 の宣言も残しているため、旧 DB はデータ移行なしで更新される）。

| テーブル | 用途 | 主キー |
|---------|------|--------|
| `projects` | プロジェクトデータ（複数保存。旧バージョンのデータは ID `"current"` のまま 1 件目として扱う） | `id` |
| `images` | 画像 Blob（全プロジェクト共通のライブラリ） | `id` |
| `userTemplates` | マイテンプレート（名前付きの `ProjectFile`） | `id` |
| `exerciseCards` | マイ運動（カード 1 枚の `EditorItem`） | `id` |
| `customSnippets` | マイ定型文（注意点の文言） | `id` |

```typescript
import {
  db,
  saveProject,
  loadProject,
  listProjects,
  duplicateProject,
  collectReferencedImageIds,
  createNewProject,
  saveImage,
  getImage,
  getImages,
  deleteImage,
  deleteProject,
} from "@rehab-grid/core";

// プロジェクト操作（ID を指定する）
await saveProject(projectId, projectData);
const project = await loadProject(projectId);
const summaries = await listProjects(); // 更新日時の新しい順（タイトル・カード枚数・レイアウト）
const copyId = await duplicateProject(projectId); // タイトルに「のコピー」を付けて別 ID で保存
await deleteProject(projectId);
const newProject = createNewProject("新しい指導箋");

// 他のプロジェクト・マイテンプレート・マイ運動が参照している画像 ID（画像削除時の警告に使う）
const usedElsewhere = await collectReferencedImageIds(currentProjectId);

// マイライブラリ（保存時は projectFileSchema / editorItemSchema で検証。一覧は新しい順、定型文は登録順）
const templateId = await saveUserTemplate("膝の自主トレ", projectData);
const templates = await listUserTemplates();
await deleteUserTemplate(templateId);
const cardId = await saveExerciseCard(item); // order は 0 にそろえて保存
const cards = await listExerciseCards();
await deleteExerciseCard(cardId);
const snippet = await addCustomSnippet("息を止めない"); // 重複チェックは呼び出し側
const snippets = await listCustomSnippets();
await deleteCustomSnippet(snippet.id);

// 呼び出し（utils/template）: ID を振り直した ImportResult を返す
const result = await loadUserTemplate(templateId);
const copy = cloneItemWithNewIds(item);

// 画像操作
await saveImage("img_001", blob, "exercise.webp");
const imageRecord = await getImage("img_001");
const imageMap = await getImages(["img_001", "img_002"]); // Map<string, ImageRecord>
await deleteImage("img_001");
```

### store/ - Zustand ストア

#### useEditorStore

エディタの状態管理。アイテム、メタデータ、レイアウト設定と編集履歴（Undo / Redo）を管理します。

```typescript
const {
  // 状態
  projectId, // 編集中のプロジェクト ID（オートセーブの保存先。予約時点の ID へ保存する）
  isSwitchingProject, // 切り替え・作成・複製・削除・インポートの処理中か
  isSaveFailed, // 今の指導箋の自動保存に失敗し、まだ保存できていないか
  isLoadFailed, // 起動時に保存済みの指導箋を読み込めなかったか
  items,
  meta,
  settings, // ResolvedProjectSettings（layoutType, themeColor, printColorMode, textScale, pageOrientation, showCardNumbers, dosageLabels, header, checkTable）
  past, // Undo で戻れる状態（最大 HISTORY_LIMIT 件、永続化しない）
  future, // Redo で進める状態

  // アクション（変更系は履歴に記録される）
  addNewItem, // addNewItem({ title?, imageSource?, description?, dosages?, precautions? }) 1 件の履歴で追加し選択（上限時は null）
  addNewItemsWithImages, // 画像 ID 配列からカードをまとめて末尾に追加（1 件の履歴。{ addedCount, skippedCount } を返す）
  addItem, // 保存したカード（マイ運動）の ID を振り直して末尾に追加し選択（上限時は null）
  updateItem, // updateItem(id, updates, { mergeKey? }) 同じキーの連続入力は 1 件にまとまる
  deleteItem,
  duplicateItem, // 元カードの直後に複製を挿入して選択（上限時は null）
  applyDosagesToAll, // 全カードの用量を上書き（変わった枚数を返す）
  appendPrecautionsToAll, // 全カードに注意点を追記（{ updatedCount, skippedCount }）
  reorderItems,
  updateSettings, // updateSettings(partialSettings, { mergeKey? }) デザイン・印刷スタイル・PDFヘッダー・チェック表の更新
  setProjectTitle,
  undo,
  redo,
  initializeFromDB, // 編集中の ID のままデータを読み込む（履歴はクリア）
  openProject, // openProject(id, data) 指定 ID として開き、次回起動時に開く ID を localStorage に記録
  switchProject, // 保留中のオートセーブを元のプロジェクトへ保存し終えてから切り替える
  createProject, // 新しい空のプロジェクトを開く（編集した時点で保存される）
  duplicateProject, // 複製して保存（開いているプロジェクトは変えない）
  openImportResult, // openImportResult(result, "new" | "overwrite") インポート・テンプレート適用
  deleteProject, // deleteProject(id?) 編集中を消すと残りの最新（なければ新規）を開く
} = useEditorStore();

// 履歴の有無はセレクタで購読する
const canUndo = useEditorStore((state) => state.past.length > 0);
```

#### useModalStore

複数のコンポーネントから開くモーダルの状態管理。セキュリティ免責モーダルは、同意した文面のバージョンと時刻を LocalStorage に残し、前回の同意から 30 日（`SECURITY_DISCLAIMER_EXPIRY_MS`）を過ぎたときと、`SECURITY_DISCLAIMER_VERSION` が変わったときに再表示する。

```typescript
const {
  isSecurityDisclaimerOpen,
  openSecurityDisclaimer,
  closeSecurityDisclaimer,
  checkDisclaimerRequired,
  tryNavigateToEditor, // (router, openEditor?) — 同意が要ればモーダルを開き、不要なら openEditor（省略時は /training へ遷移）を実行
  afterConsent, // 同意後に実行する処理（モーダルを閉じたら捨てる）
  isDesignSettingsOpen, // デザイン設定ダイアログ（モバイルのみ。デスクトップは useEditorStore の rightPanelTab）
  designSettingsSection, // 開いたときに表示するセクション（"sheet" = ヘッダー・チェック表）
  setDesignSettingsOpen, // (open, section?) — モバイルのキャンバスの要約からは setDesignSettingsOpen(true, "sheet")
  isExerciseCardLibraryOpen, // マイ運動モーダル（左サイドバー・モバイルメニューから開く）
  setExerciseCardLibraryOpen,
  isTemplateSelectOpen, // テンプレート選択モーダル（ヘッダー・空のキャンバスの「すべて見る」から開く）
  setTemplateSelectOpen,
} = useModalStore();
```

### schemas/ - Zod スキーマ

インポート時のバリデーションと XSS 対策を提供。

```typescript
import {
  projectFileSchema,
  projectMetaSchema,
  projectSettingsSchema,
  editorItemSchema,
  layoutTypeSchema,
  dosagesSchema,
  precautionSchema,
  sanitizeText,
} from "@rehab-grid/core/lib/schemas";

// インポートデータのバリデーション
const result = projectFileSchema.safeParse(importedData);
if (result.success) {
  const validProject = result.data;
}

// XSS 対策（DOMPurify 使用）
const safeText = sanitizeText(userInput);
```

### constants/ - 定数定義

| モジュール | 主な定数 |
|-----------|---------|
| `app.ts` | `APP_NAME`, `APP_VERSION`, `AUTOSAVE_DELAY`, `LEGACY_PROJECT_ID`, `ACTIVE_PROJECT_ID_STORAGE_KEY` |
| `changelog.ts` | 更新履歴のカテゴリ表示設定・ラベル |
| `editor.ts` | `DEFAULT_PROJECT_TITLE`, `MAX_ITEM_COUNT`, `LAYOUT_OPTIONS`, `THEME_COLOR_PRESETS`, `TEXT_SCALE_OPTIONS`, `DOSAGE_LABEL_SUGGESTIONS` |
| `exerciseCards.ts` | マイ運動ライブラリ関連のラベル・メッセージ |
| `externalLinks.ts` | `GITHUB_REPO_URL`, `GITHUB_ISSUES_URL`, `GITHUB_LICENSE_URL`, `FEEDBACK_FORM_URL`, `ALLOWED_EXTERNAL_URLS` |
| `image.ts` | `MAX_FILE_SIZE`, `IMAGE_ACCEPT_TYPES`, `MAX_IMPORT_ZIP_SIZE`, 画像編集（注釈色・線幅・ズーム上限・刻み）、2分割画像の保存名 |
| `messages.ts` | UI メッセージ（140 以上） |
| `modal.ts` | `SECURITY_DISCLAIMER_VERSION`（免責モーダルの文面のバージョン）, `SECURITY_DISCLAIMER_EXPIRY_MS`（同意の有効期限。30 日）, `SECURITY_DISCLAIMER_VERSION_KEY`, `SECURITY_DISCLAIMER_TIMESTAMP_KEY` |
| `pdf.ts` | `PDF_PAGE_SIZE`, `PDF_MARGINS`, `PDF_FONT_FAMILY`, `PDF_COLORS` |
| `pptx.ts` | `PPTX_FONT_FAMILY`（游ゴシック）, `PPTX_LANG`, `PPTX_SLIDE_SIZE_A4_LANDSCAPE`, `PPTX_RIGHT_COLUMN_SCALES`, `PPTX_MIME_TYPE`, `PPTX_SLIDE_BACKGROUND_COLORS` |
| `precautions.ts` | `PRECAUTION_SNIPPETS`, `PRECAUTION_SNIPPET_CATEGORIES` |
| `sampleImages.ts` | `SAMPLE_IMAGES`, `getSampleImagePath()`, `getSampleThumbnailPath()`（一覧用サムネイル）, `isSampleImage()` |
| `samplePresets.ts` | `SAMPLE_EXERCISE_PRESETS`, `getSampleExercisePreset()`（全 82 枚の標準運動名・説明・用量・注意点） |
| `shared.ts` | `LAYOUT_COLUMNS`, `FONT_SIZES`, `LABELS`, `TEXT_LIMITS` |
| `template.ts` | テンプレート読み込みパス・UI ラベル |
| `templateVariants.ts` | `TEMPLATE_EXERCISE_VARIANTS`, `PAST_TEMPLATE_EXERCISE_VARIANTS`（以前の文章。標準テキストも含む）, `getTemplateExerciseVariants()`（カードに入る文章のうち、今の標準テキストと違うもの。未編集かの判定に使う） |

```typescript
import {
  APP_NAME,
  MESSAGES,
  SAMPLE_IMAGES,
  isSampleImage,
} from "@rehab-grid/core";

console.log(APP_NAME); // "リハぐり"
console.log(MESSAGES.EXPORT_SUCCESS); // "エクスポートが完了しました"
console.log(isSampleImage("sample_standing_01")); // true
```

### templates/ - テンプレート管理

14 個のプリセットテンプレートのメタデータ、空のキャンバスに表示するおすすめテンプレート ID 一覧（`FEATURED_TEMPLATE_IDS`、6 件）、仕上がりサムネイルのパス取得関数（`getTemplatePreviewPath`）を管理。

```typescript
import { TEMPLATES } from "@rehab-grid/core";

// TEMPLATES の構造
type TemplateMetadata = {
  id: string;          // "low-back-pain"
  name: string;        // "腰痛体操（丸腰タイプ）"
  description: string; // "腰が丸まりやすい方（屈曲型）向けの自主トレ"
  cardCount: number;   // 6
  path: string;        // "low-back-pain"
};
```

| テンプレート ID | 名前 | カード数 |
|----------------|------|---------|
| `in-bed-for-stroke` | 【脳卒中】ベッド上の自主トレ | 6 |
| `seated-in-a-chair-for-stroke` | 【脳卒中】座位の自主トレ | 6 |
| `upper-extremity-for-stroke` | 【脳卒中】上肢の自主トレ | 6 |
| `swallowing` | 嚥下体操 | 6 |
| `full-body-workout` | 全身の自主トレ | 6 |
| `full-body-stretching` | 全身のストレッチ | 6 |
| `fall-prevention-locomo` | 転倒予防・ロコトレ自主トレ | 6 |
| `after-lower-limb-orthopedic-surgery` | 下肢の整形外科術後の自主トレ | 8 |
| `knee-osteoarthritis` | 変形性膝関節症の自主トレ | 6 |
| `low-back-pain` | 腰痛体操（丸腰タイプ） | 6 |
| `low-back-pain-lordosis` | 腰痛体操（反り腰・狭窄症向け） | 6 |
| `shoulder-stiffness` | 肩こり体操 | 6 |
| `frozen-shoulder` | 五十肩・肩関節の自主トレ | 6 |
| `respiratory-rehab` | 呼吸リハビリ・息切れ予防体操 | 6 |

---

## utils/ - ユーティリティ関数

| ファイル | 主な関数 | 用途 |
|---------|---------|------|
| `boldMarkup.ts` | `parseBoldMarkup()`, `toBoldSegments()`, `toggleBoldMarkup()` | 説明・注意点の `**太字**` 記法（記号外し・太字の範囲での分割・選択範囲の切り替え） |
| `color.ts` | `mixWithWhite()` | HEX 色と白の合成色生成 |
| `date.ts` | `getDateString()`, `formatJapaneseDate()` | ローカル日付の文字列整形 |
| `debounce.ts` | `debounce()`（`flush()` / `cancel()` 付き） | 関数呼び出しの遅延実行。保留中の実行の確定・破棄 |
| `defaultIfEmpty.ts` | `defaultIfEmpty()` | 空文字のときの既定値への置き換え |
| `download.ts` | `downloadBlob()`, `downloadJSON()` | ファイルダウンロード |
| `editor.ts` | `reorderEditorItems()`, `getDosageBadgeLayout()` | エディタ並び替え・バッジレイアウト計算 |
| `editorTarget.ts` | `isNativeInputTarget()`, `isDialogOpen()` | キー操作・貼り付けを入力欄やダイアログに任せるかの判定 |
| `export.ts` | `exportToJSON()`, `exportToZIP()`, `importProject()` | プロジェクトのエクスポート・インポート |
| `exportImages.ts` | `collectExportImageBlobs()`, `countCardsWithMissingImage()` | PDF・PowerPoint 出力で使う画像 Blob の収集（IndexedDB・サンプル画像）と、画像が欠けたカードの枚数の確認 |
| `externalLink.ts` | `isAllowedExternalUrl()` | 外部リンク検証 |
| `image.ts` | `processAndSaveImage()`, `isValidImageBlob()`, `partitionImageIds()` | 画像処理・検証 |
| `imageEdit.ts` | `loadImageEditSource()`, `applyOrientation()`, `drawEditedImage()`, `createEditedImageBlob()`, `encodeEditedCanvas()`, `saveEditedImage()` | 画像編集（反転・回転・トリミング・注釈）。座標計算は純粋関数で、トリミング枠の縦横比は引数で変えられる（既定は 5:3） |
| `objectKeys.ts` | `objectKeys()` | 型を保ったままのキーの取り出し |
| `pdf.ts` | `calculatePdfCardWidth()`, `truncateToLines()`, `preparePdfGenerationData()` | PDF レイアウト計算・生成データ準備 |
| `pptx.ts` | `preparePptxGenerationData()`, `generatePptxFilename()` | PowerPoint 生成データ準備（画像を JPEG/PNG と寸法に変換）・ファイル名 |
| `project.ts` | `applyImportResult()` | インポート／テンプレート結果を指定 ID で IndexedDB に保存（ストアへの反映は `openImportResult`） |
| `samplePreset.ts` | `isItemUnedited()`, `isItemMatchingPreset()`, `isItemUnchangedFromPreset()`, `buildItemUpdatesFromPreset()`, `getSamplePresetForLabel()`, `resolveImageAssignment()` | サンプル運動プリセットの未編集判定・一致判定・読み込んだままかの判定（太字のない旧版も含む）・更新オブジェクト生成・用量ラベルに合わせた標準テキストの取得・カードに画像を設定するときの反映内容の判定 |
| `search.ts` | `normalizeSearchText()`, `matchesSearchQuery()` | 表記揺れを吸収したキーワード検索 |
| `storage.ts` | `requestPersistentStorage()`, `readLocalStorage()`, `writeLocalStorage()` | ストレージ永続化の要求・例外を出さない localStorage 読み書き |
| `template.ts` | `loadTemplate()` | テンプレート読み込み |
| `twoPanelImage.ts` | `hitTestTwoPanel()`, `createTwoPanelSlot()`, `getTwoPanelImageName()`, `drawTwoPanelImage()`, `createTwoPanelImageBlob()`, `saveTwoPanelImage()` | 取り込み画像 2 枚の左右 2 分割（5:3 合成・非破壊保存）。座標計算・命名は純粋関数 |

### 使用例

```typescript
import {
  exportToJSON,
  exportToZip,
  importProject,
  processAndSaveImage,
  debounce,
} from "@rehab-grid/core";

// JSON エクスポート（軽量、画像なし）
const jsonBlob = await exportToJSON(projectData);

// ZIP エクスポート（完全バックアップ、画像含む）
const zipBlob = await exportToZip(projectData, imageMap);

// インポート（JSON または ZIP）
const result = await importProject(file);
if (result.success) {
  const { project, images } = result.data;
}

// 画像処理（圧縮 + IndexedDB 保存）
const imageId = await processAndSaveImage(file, {
  maxSizeMB: 1,
  maxWidthOrHeight: 1200,
});

// デバウンス（保存先 ID は予約した時点の値を引数で渡す）
const debouncedSave = debounce(saveProject, 1000);
debouncedSave(projectId, projectData);
await debouncedSave.flush(); // 保留中の保存を今すぐ実行して完了を待つ
debouncedSave.cancel(); // 保留中の保存を捨てる
```

---

## types/ - 型定義

### 主要な型

```typescript
import type {
  // エディタ関連
  EditorItem,
  Dosages,
  Precaution,
  BlobRecord,
  UnifiedImageRecord,

  // プロジェクト関連
  ProjectFile,
  ProjectMeta,
  ProjectSettings,
  ProjectRecord,
  ImageRecord,
  ImportResult,

  // PDF 関連
  PdfGenerationData,
  PdfGenerationState,
  PdfWorkerRequest,
  PdfWorkerResponse,

  // PowerPoint 関連
  PptxGenerationData,
  PptxGenerationOptions,
  PptxImageAsset,
  PptxRect,
  PptxSlideSizeSpec,

  // その他
  ChangelogEntry,
  ModalState,
  NavLink,
  SampleExercisePreset,
  TemplateMetadata,
} from "@rehab-grid/core/types";
```

### 型定義の詳細

#### EditorItem

```typescript
type EditorItem = {
  id: string;
  order: number;
  title: string;
  imageSource: string;
  description: string;
  dosages?: Dosages;
  precautions: Precaution[];
};

type Dosages = {
  reps?: string;      // "10回"
  sets?: string;      // "3セット"
  frequency?: string; // "1日3回"
};

type Precaution = {
  id: string;
  value: string;
};
```

#### ProjectFile

```typescript
type ProjectFile = {
  meta: ProjectMeta;
  settings: ProjectSettings;
  items: EditorItem[];
};

type ProjectMeta = {
  version: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  projectType: "training";
};

type ProjectSettings = {
  layoutType: LayoutType;
  themeColor: string;
  printColorMode?: PrintColorMode;       // "color" | "monochrome"
  textScale?: TextScale;                 // "standard" | "large" | "xlarge"
  pageOrientation?: PageOrientation;     // "auto" | "portrait" | "landscape"
  showCardNumbers?: boolean;
  dosageLabels?: Partial<DosageLabels>;  // { reps, sets, frequency }
  header?: Partial<SheetHeaderSettings>; // 氏名欄・日付欄
  checkTable?: CheckTableType;           // "none" | "weekly" | "monthly"
};

// ストアと PDF 生成では resolveProjectSettings() でデフォルト値を補った ResolvedProjectSettings を使用
type LayoutType = "grid1" | "grid2" | "grid3" | "grid4" | "slide"; // slide: A4 横 1 ページに横長カード 1 枚
```

---

## workers/ - Web Worker

### pdf.worker.ts

`@react-pdf/renderer` を使用して PDF をメインスレッドをブロックせずに生成。Worker 自体はフォント登録（`registerFonts`。基本フォントと PDF 専用の追加フォント）・印刷できない文字の検出・メッセージ処理・Blob 化だけを担い、ドキュメント要素の組み立ては `lib/pdf/` の `buildPdfDocument` に任せる。

```
lib/pdf/
├── index.ts      # buildPdfDocument を export
├── hyphenation.ts # splitPdfWord（折り返し位置の設定。日本語は 1 文字ずつ、行末にハイフンを付けない）
├── normalizeText.ts # normalizePdfData（描く前に、化ける原因になる見えない文字を取り除く）
├── unprintableChars.ts # collectUnprintableChars（組み立てた要素から、フォントに字形のない文字を集める）
├── document.ts   # buildPdfDocument（設定の不正値は resolveProjectSettings で補う。カードは列数ごとの行 View（wrap={false}）にまとめる。スライドはカード 1 枚ごとに Page を作る）
├── card.ts       # createCard（画像・タイトル・説明・用量・注意点。用量の区切り線はテーマカラー）、createSlideCard（スライドの横長カード。左に画像と用量、右に説明と注意点）
├── header.ts     # createHeader（タイトル・日付欄・氏名欄。1ページ目のみ。スライドは全ページ）
├── footer.ts     # createFooter（2ページ以上のときのページ番号。fixed で全ページに描画）
├── checkTable.ts # 自主トレ実施チェック表（1週間はカードの後ろ（スライドはヘッダー付きの別ページ）、1か月は A4 横の別ページ）
├── colors.ts     # getPdfCardColors（カードの配色。PowerPoint 出力と共用のため react-pdf に依存しない）
├── metrics.ts    # 画像サイズ・フォントサイズ・文字幅による折り返しと切り詰め・スライドのカード寸法と説明／注意点の行数（getPdfSlideCardSize / getPdfSlideColumns / getSlideTextLines）の計算
├── layout.ts     # estimatePdfLayout（A4 ページ収容の見積もり：ページ数と各ページの先頭のカード。スライドは 1 カード 1 ページ）
└── styles.ts     # StyleSheet 定義
```

`lib/pdf` は `@react-pdf/renderer` に依存するため、ルートの `index.ts` からは export していない（`@rehab-grid/core/lib/pdf` で読み込む）。ただし `layout.ts`（と `metrics.ts`）は依存しないため、エディタのメインスレッドから `@rehab-grid/core/lib/pdf/layout`（スライドの寸法・行数は `@rehab-grid/core/lib/pdf/metrics`）で直接読み込む。見積もりと実際の PDF の一致は `tests/lib/pdf/layout.render.test.ts`（実際のフォントで react-pdf のレイアウトを計算する）で確かめている。

```typescript
// Worker へのメッセージ
type PdfWorkerRequest = {
  type: "generate";
  data: PdfGenerationData;
};

// Worker からのレスポンス
type PdfWorkerResponse =
  | { type: "progress"; progress: number }
  | { type: "success"; blob: Blob }
  | { type: "error"; message: string };
```

フック経由で使用:

```typescript
const { state, generatePdf, cancel } = usePdfWorker();

// preparePdfGenerationData で画像を data URL に変換してから渡す
const data = await preparePdfGenerationData(items, meta, settings);
const blob = data ? await generatePdf(data) : null;

// state: { isGenerating, progress, error }
```

---

## lib/pptx/ - PowerPoint 出力

`pptxgenjs` で編集できる `.pptx` をメインスレッドで生成する（10 枚＋画像でも軽量なため Worker は使わない）。`pptxgenjs` は `generatePptx` の中で動的 import し、初期表示のバンドルに含めない。レイアウト設定に関わらず PDF のスライド形式（A4 横・1 スライド 1 運動）と同じページ構成で出力する。

```
lib/pptx/
├── index.ts      # generatePptx を export
├── document.ts   # generatePptx（スライドサイズ定義・テーマフォント・全スライドとページ番号の組み立て・Blob 化）
├── layout.ts     # PptxGenJS 非依存の純粋関数（ptToInches / toPptxHex / fitImageRect / computePptxSlideGeometry / computePptxRightColumnLayout）
├── card.ts       # 運動カードスライド（外枠・番号バッジ・画像・用量・説明・注意点ボックス）
├── header.ts     # ヘッダー（左寄せタイトル・右寄せの日付欄／氏名欄・下線）
├── checkTable.ts # 実施チェック表（ネイティブ表。1 か月表はセル余白を最小化）
└── text.ts       # 全テキスト共通の書式（游ゴシック・lang="ja-JP"）
```

- 寸法は `lib/pdf/metrics.ts` の `getPdfSlideCardSize(contentSize?)` / `getPdfSlideColumns(cardSize?)` を共有する（スライドサイズは `PptxGenerationOptions.slideSize` で差し替え可能。既定は A4 横）
- 説明・注意点は切り詰めず、右の列に収まらないときだけ `PPTX_RIGHT_COLUMN_SCALES`（1.0〜0.72）で文字を縮小する
- 実ファイルの構造は `tests/lib/pptx/document.test.ts` で JSZip 展開して検証している

```typescript
import { generatePptx } from "@rehab-grid/core/lib/pptx";
import { downloadBlob } from "@rehab-grid/core/utils/download";
import { generatePptxFilename, preparePptxGenerationData } from "@rehab-grid/core/utils/pptx";

const data = await preparePptxGenerationData(items, meta, settings);
if (data) downloadBlob(await generatePptx(data), generatePptxFilename(meta.title));
```

---

## 外部依存ライブラリ

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| zustand | 5.1.1 | グローバル状態管理 |
| dexie | 4.4.7 | IndexedDB ラッパー |
| dexie-react-hooks | 4.4.0 | Dexie の React フック |
| zod | 4.6.7 | スキーマバリデーション |
| @react-pdf/renderer | 4.9.2 | PDF 生成 |
| @tauri-apps/api | 2.13.0 | Tauri ランタイム検出・連携 |
| @tauri-apps/plugin-opener | 2.7.3 | 外部リンクを OS の既定ブラウザで開く（Desktop 版。動的 import） |
| browser-image-compression | 2.0.2 | 画像圧縮 |
| jszip | 3.10.2 | ZIP 生成・展開 |
| pptxgenjs | 4.0.1 | PowerPoint（.pptx）生成（動的 import） |
| dompurify | 3.5.2 | XSS 対策 |
| nanoid | 6.0.2 | 一意 ID 生成 |
| lucide-react | 1.96.0 | アイコン |
| tailwind-merge | 3.7.3 | Tailwind クラス結合 |
| clsx | 2.1.1 | 条件付きクラス結合 |

---

## テスト構成

### テストファイル構造

```
tests/
├── hooks/
│   ├── useCanvasImages.test.ts
│   ├── useCreateCardsFromFiles.test.ts
│   ├── useEditorShortcuts.test.ts
│   ├── useImageUpload.test.ts
│   ├── useMediaQuery.test.ts
│   ├── useObjectUrls.test.ts
│   ├── usePasteImage.test.ts
│   ├── usePdfWorker.test.ts
│   └── usePreventFileDropNavigation.test.ts
├── lib/
│   ├── backup/
│   │   └── index.test.ts
│   ├── changelog/
│   │   └── index.test.ts
│   ├── constants/
│   │   ├── sampleImages.test.ts
│   │   └── samplePresets.test.ts
│   ├── db/
│   │   └── index.test.ts
│   ├── pdf/
│   │   ├── card.test.ts
│   │   ├── checkTable.test.ts
│   │   ├── document.test.ts
│   │   ├── header.test.ts
│   │   ├── layout.render.test.ts
│   │   ├── layout.test.ts
│   │   ├── metrics.test.ts
│   │   └── pdfTestUtils.ts
│   ├── pptx/
│   │   ├── document.test.ts  # 実 .pptx を JSZip で展開して XML を検証
│   │   └── layout.test.ts
│   ├── schemas/
│   │   ├── project.test.ts
│   │   └── sanitize.test.ts
│   ├── store/
│   │   ├── useEditorStore.init.test.ts  # 起動時の読み込み（モジュールを読み直すため別ファイル）
│   │   ├── useEditorStore.test.ts
│   │   └── useModalStore.test.ts
│   ├── templates/
│   │   └── index.test.ts
│   ├── platform.test.ts
│   └── settings.test.ts
├── utils/
│   ├── boldMarkup.test.ts
│   ├── color.test.ts
│   ├── date.test.ts
│   ├── debounce.test.ts
│   ├── defaultIfEmpty.test.ts
│   ├── download.test.ts
│   ├── editor.test.ts
│   ├── export.test.ts
│   ├── exportImages.test.ts
│   ├── image.test.ts
│   ├── imageEdit.test.ts
│   ├── objectKeys.test.ts
│   ├── pdf.test.ts
│   ├── pptx.test.ts
│   ├── project.test.ts
│   ├── samplePreset.test.ts
│   ├── search.test.ts
│   ├── storage.test.ts
│   ├── template.test.ts
│   └── twoPanelImage.test.ts
└── workers/
    └── pdf.worker.test.ts
```

### テスト実行

```bash
# このパッケージのテストのみ（ルートから実行。末尾にファイル名を足すと絞り込める）
pnpm test --project=core

# ウォッチモード
pnpm test:watch --project=core

# カバレッジ
pnpm test --project=core --coverage
```

---

## 新規モジュール追加時の手順

### カスタムフックの追加

1. `src/hooks/useXxx.ts` にフックを実装
2. `src/index.ts` にエクスポートを追加（必要に応じて）
3. `tests/hooks/useXxx.test.tsx` にテストを追加
4. JSDoc コメントを記述

```typescript
// src/hooks/useNewHook.ts
/**
 * 新しいフックの説明
 * @param options - オプション
 * @returns 戻り値の説明
 */
export function useNewHook(options: NewHookOptions): NewHookReturn {
  // 実装
}
```

### ユーティリティ関数の追加

1. `src/utils/xxx.ts` に関数を実装
2. `src/index.ts` にエクスポートを追加
3. `tests/utils/xxx.test.ts` にテストを追加

### 型定義の追加

1. 既存ファイルに追加、または `src/types/xxx.ts` に新規作成
2. 既存ファイルへの追加なら `src/types/index.ts` の編集は不要。新しいファイルを作った場合のみ `src/types/index.ts` に `export type * from "./xxx";` を 1 行追加

### 定数の追加

1. `src/lib/constants/` 内の適切なファイルに追加
2. 既存ファイルへの追加なら `src/lib/constants/index.ts` の編集は不要。新しいファイルを作った場合のみ `src/lib/constants/index.ts` に `export * from "./xxx";` を 1 行追加

---

## 関連ファイル

| ファイルパス | 説明 |
|-------------|------|
| `packages/README.md` | パッケージ一覧と依存関係図 |
| `packages/assets/README.md` | アセット管理ガイド |
| `packages/config/README.md` | 設定パッケージガイド |
| `packages/ui/` | UI コンポーネント（このパッケージに依存） |
| `packages/pages/` | ページコンポーネント（このパッケージに依存） |

---

## 注意事項

1. **useEffect 禁止**: アプリケーションロジックでの `useEffect` は原則禁止。代わりに `useLiveQuery`、Zustand Actions、イベントハンドラを使用

2. **型安全性**: `noUncheckedIndexedAccess` が有効なため、配列・オブジェクトアクセス時は `undefined` を考慮

3. **XSS 対策**: ユーザー入力は必ず `sanitizeText()` でサニタイズ

4. **画像処理**: `processAndSaveImage()` は自動的に圧縮（長辺 1200px、WebP 推奨）を行う
