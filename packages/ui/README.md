# @rehab-grid/ui

共通UIコンポーネントパッケージです。Web版・Desktop版で共有されるUI要素を提供します。

## 概要

このパッケージは以下を提供します：

- **エディタUI**: 自主トレーニング指導箋エディタのコアコンポーネント
- **レイアウトUI**: ヘッダー、フッター、モーダル等の共通レイアウト
- **shadcn/uiラッパー**: プロジェクト固有のカスタマイズを施したUIコンポーネント

## ディレクトリ構成

```
packages/ui/
├── src/
│   ├── index.ts                    # バレルエクスポート
│   ├── components/
│   │   ├── editor/                 # エディタUI
│   │   │   ├── Canvas/             # D&Dグリッド
│   │   │   │   ├── index.tsx
│   │   │   │   ├── AutoFitText.tsx
│   │   │   │   ├── BoldMarkupText.tsx   # 文中の **太字** の表示
│   │   │   │   ├── CardDosages.tsx      # カードの部品（縦型・スライドで共用）
│   │   │   │   ├── CardImage.tsx
│   │   │   │   ├── CardPrecautions.tsx
│   │   │   │   ├── CardTitle.tsx
│   │   │   │   ├── InlineEditInput.tsx
│   │   │   │   ├── PageEstimateBadge.tsx
│   │   │   │   ├── SheetSummary.tsx
│   │   │   │   ├── SlideCardBody.tsx    # スライドの横長カードの中身
│   │   │   │   ├── SortableCard.tsx     # 外側（ドラッグ・選択・画像ドロップ・操作ボタン）
│   │   │   │   ├── VerticalCardBody.tsx # 1〜4列の縦型カードの中身
│   │   │   │   ├── cardTextScale.ts     # 文字サイズの倍率を em に変換
│   │   │   │   └── cardTypes.ts         # 中身の部品の共通 props
│   │   │   ├── EditorHeader/       # ヘッダーメニュー群
│   │   │   │   ├── index.tsx
│   │   │   │   ├── ExportMenu.tsx
│   │   │   │   ├── ImportConfirmDialog.tsx
│   │   │   │   ├── MobileEditorMenu.tsx
│   │   │   │   ├── OutputMenu.tsx
│   │   │   │   └── ProjectInfo.tsx
│   │   │   ├── EmptyState/         # 空のキャンバスの入口UI
│   │   │   │   ├── index.tsx
│   │   │   │   ├── PhotoStartSection.tsx
│   │   │   │   └── TemplateStartSection.tsx
│   │   │   ├── ImageLibraryPanel/  # 画像ライブラリ
│   │   │   │   ├── index.tsx
│   │   │   │   ├── BulkDeleteControls.tsx
│   │   │   │   ├── CategoryFilter.tsx
│   │   │   │   ├── ImageDeleteButton.tsx
│   │   │   │   ├── ImageDropzone.tsx
│   │   │   │   ├── ImageListRow.tsx
│   │   │   │   ├── ImageSearchInput.tsx
│   │   │   │   ├── ImageViewModeToggle.tsx
│   │   │   │   ├── MobileImageButtons.tsx
│   │   │   │   ├── ThumbnailCard.tsx
│   │   │   │   ├── ThumbnailGrid.tsx
│   │   │   │   ├── UsedInOtherProjectsWarning.tsx
│   │   │   │   └── useImageLibraryViewMode.ts
│   │   │   ├── TwoPanelModal/      # 取り込み画像 2 枚の左右 2 分割モーダル
│   │   │   │   ├── index.tsx
│   │   │   │   └── TwoPanelImagePicker.tsx
│   │   │   ├── applyTemplate.ts    # テンプレート適用＋トースト通知の共通処理
│   │   │   ├── BackupExportDialog.tsx
│   │   │   ├── BackupRestoreDialog.tsx
│   │   │   ├── DesignSettingsDialog.tsx
│   │   │   ├── DesignSettingsForm.tsx
│   │   │   ├── DosageLabelSettings.tsx
│   │   │   ├── EditLockOverlay.tsx
│   │   │   ├── EditorSidePanel.tsx
│   │   │   ├── ExerciseCardLibraryModal.tsx
│   │   │   ├── getViewPosition.ts  # プレビュー Canvas 上のポインター正規化座標取得
│   │   │   ├── GridLayoutSelector.tsx
│   │   │   ├── ImageEditModal.tsx
│   │   │   ├── OptionButtonGroup.tsx
│   │   │   ├── PdfPreviewModal.tsx
│   │   │   ├── PrecautionSnippetDialog.tsx
│   │   │   ├── ProjectListModal.tsx
│   │   │   ├── PropertyPanel.tsx
│   │   │   ├── SettingsSelect.tsx
│   │   │   ├── SettingsSwitch.tsx
│   │   │   ├── SheetSettings.tsx
│   │   │   ├── StorageFailureBanner.tsx
│   │   │   ├── TabList.tsx
│   │   │   ├── TemplatePreviewImage.tsx
│   │   │   ├── TemplateSelectModal.tsx
│   │   │   ├── ThemeColorHexInput.tsx
│   │   │   ├── ThemeColorSelector.tsx
│   │   │   └── UserTemplateThumbnail.tsx
│   │   ├── layout/                 # レイアウトUI
│   │   │   ├── AppErrorScreen.tsx
│   │   │   ├── DisclaimerModalProvider.tsx
│   │   │   ├── FAQ.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── MobileDropdownMenu.tsx
│   │   │   ├── MobileFloatingHeader.tsx
│   │   │   ├── MobileSidebar.tsx
│   │   │   ├── RecentUpdates.tsx
│   │   │   ├── ScrollAnimationSection.tsx
│   │   │   ├── SecurityDisclaimerModal.tsx
│   │   │   └── useDisclaimerOnEditor.ts # エディタを開いたときの免責モーダル表示（Web・Desktop 共用）
│   │   ├── ui/                     # shadcn/ui（直接編集禁止）
│   │   │   ├── alert-dialog.tsx
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── checkbox.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── hover-card.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── select.tsx
│   │   │   └── textarea.tsx
│   │   └── wrapped/                # shadcn/uiラッパー
│   │       ├── AlertDialog.tsx
│   │       ├── Button.tsx
│   │       ├── Dialog.tsx
│   │       ├── DropdownMenu.tsx
│   │       ├── ExternalLink.tsx
│   │       ├── Input.tsx
│   │       ├── Label.tsx
│   │       ├── Textarea.tsx
│   │       └── Toaster.tsx
│   └── styles/
│       └── globals.css             # Tailwind CSS v4 グローバルスタイル
├── tests/                          # テストファイル
│   └── components/
│       ├── editor/                 # エディタコンポーネントテスト（20ファイル）
│       ├── layout/                 # レイアウトコンポーネントテスト（11ファイル）
│       └── wrapped/                # ラッパーコンポーネントテスト（1ファイル）
├── package.json
├── tsconfig.json
├── eslint.config.mjs
└── vitest.config.ts
```

---

## エクスポート一覧

### package.json exports

| エクスポートパス | ファイル | 用途 |
|-----------------|---------|------|
| `@rehab-grid/ui` | `src/index.ts` | メインエクスポート |
| `@rehab-grid/ui/styles/globals.css` | `src/styles/globals.css` | グローバルスタイル |
| `@rehab-grid/ui/components/*` | `src/components/*` | 個別コンポーネント |

### 使用例

```typescript
// メインエクスポートからインポート（推奨）
import { Canvas, EditorHeader, Button, Dialog } from "@rehab-grid/ui";

// グローバルスタイルのインポート（レイアウトで使用）
import "@rehab-grid/ui/styles/globals.css";

// 個別コンポーネントのインポート（必要な場合のみ）
import { Button } from "@rehab-grid/ui/components/wrapped/Button";
```

---

## コンポーネント詳細

### エディタコンポーネント（editor/）

自主トレーニング指導箋エディタのコア機能を提供します。

| コンポーネント | 説明 | サブコンポーネント |
|--------------|------|------------------|
| `Canvas` | @dnd-kit統合ドラッグ&ドロップグリッド（インライン編集・A4収容ガイド・用量自動縮小・画像ファイル直接ドロップ・`emptyState`スロット対応） | `AutoFitText`, `BoldMarkupText`, `CardDosages`, `CardImage`, `CardPrecautions`, `CardTitle`, `InlineEditInput`, `PageEstimateBadge`, `SheetSummary`, `SlideCardBody`, `SortableCard`, `VerticalCardBody` |
| `EditorEmptyState` | 空のキャンバスの入口（「写真から始める」「おすすめテンプレートから始める」「白紙から始める」） | `PhotoStartSection`, `TemplateStartSection` |
| `EditorHeader` | エクスポート/インポート/出力（PDF・PowerPoint）メニュー | `ExportMenu`, `ImportConfirmDialog`, `OutputMenu`, `ProjectInfo`, `MobileEditorMenu` |
| `ImageLibraryPanel` | 画像アップロード・管理・検索・表示切替（サムネイル/一覧）・一括削除（取り込み画像を先頭に表示、他の指導箋で使われている画像は削除確認で警告） | `BulkDeleteControls`, `CategoryFilter`, `ImageDeleteButton`, `ImageDropzone`, `ImageListRow`, `ImageSearchInput`, `ImageViewModeToggle`, `ThumbnailCard`, `ThumbnailGrid`, `MobileImageButtons`, `UsedInOtherProjectsWarning` |
| `DesignSettingsDialog` | デザイン設定のダイアログ（モバイル用）。開閉と初期セクションは `useModalStore` | `DesignSettingsForm` |
| `DesignSettingsForm` | デザイン設定の本文。右パネルのタブとダイアログで共用する（レイアウト（1〜4列・スライド）・文字の大きさ・テーマカラー・カード番号・白黒印刷・ヘッダーと実施チェック表。用紙の向き・用量ラベル・カラーコードは「詳細設定」に折りたたむ） | `GridLayoutSelector`, `ThemeColorSelector`, `OptionButtonGroup`, `SettingsSwitch`, `SettingsSelect`, `SheetSettings`, `DosageLabelSettings`, `ThemeColorHexInput` |
| `EditorSidePanel` | 右パネル（デスクトップ）。「カードの編集」「デザイン設定」のタブを切り替える。開いていない側も外さずに隠す | `TabList` |
| `ImageEditModal` | カード画像の編集（左右反転・90°回転・5:3 トリミング・矢印/直線/丸/四角の注釈） | - |
| `PdfPreviewModal` | PDFプレビュー表示 | - |
| `ExerciseCardLibraryModal` | マイ運動（保存したカードの一覧・検索・追加・削除） | - |
| `PrecautionSnippetDialog` | 注意点スニペット挿入（先頭の「マイ定型文」は登録・削除できる） | - |
| `ProjectListModal` | マイ指導箋（保存した指導箋の一覧・タイトル検索・切り替え・新規作成・複製・削除） | - |
| `PropertyPanel` | 選択カードの編集パネル | - |
| `StorageFailureBanner` | 自動保存・起動時の読み込みの失敗を知らせる帯（失敗している間だけ出る） | - |
| `TemplateSelectModal` | 公式テンプレート（仕上がりサムネイル付き2列グリッド）／マイテンプレート（2×2サムネイル）のタブで選択（新しい指導箋で開く／上書きを選択）。開閉は `useModalStore`、適用は `applyTemplate` を使用 | `TabList`, `TemplatePreviewImage`, `UserTemplateThumbnail` |
| `TwoPanelModal` | 取り込み画像 2 枚の左右 2 分割合成モーダル（コマごとのドラッグ位置合わせ・拡大・左右入替・インライン画像ピッカー） | `TwoPanelImagePicker` |

#### Canvas

D&Dによるカード並び替えを実現するメインキャンバスコンポーネント。

```typescript
import { Canvas } from "@rehab-grid/ui";

<Canvas
  items={editorItems}
  layoutType="grid2"
  onItemSelect={handleSelect}
  onReorder={handleReorder}
/>
```

#### EditorHeader

エディタ上部のツールバー。プロジェクト管理、エクスポート、PDF・PowerPoint 出力機能を提供。右上の「ダウンロード」（`OutputMenu`）から PDF プレビュー／PDF ダウンロード／PowerPoint ダウンロードを選ぶ。

```typescript
import { EditorHeader } from "@rehab-grid/ui";

<EditorHeader
  onTemplateSelect={handleTemplate}
  onGridChange={handleGridChange}
/>
```

#### ImageLibraryPanel

画像のアップロード、サンプル画像の選択、一括削除を管理。

```typescript
import { ImageLibraryPanel } from "@rehab-grid/ui";

<ImageLibraryPanel
  onImageSelect={handleImageSelect}
  onImageUpload={handleUpload}
/>
```

---

### レイアウトコンポーネント（layout/）

アプリケーション全体で使用される共通レイアウト要素。

| コンポーネント | 説明 |
|--------------|------|
| `Header` | ナビゲーションヘッダー |
| `Footer` | フッター（リンク、コピーライト） |
| `FAQ` | FAQアコーディオンセクション |
| `AppErrorScreen` | 描画中の例外で画面を表示できなかったときの案内（各アプリの `error.tsx` から使う） |
| `DisclaimerModalProvider` | 免責モーダル表示制御プロバイダー |
| `SecurityDisclaimerModal` | セキュリティ免責事項モーダル |
| `MobileSidebar` | モバイル用サイドバーナビゲーション |
| `MobileFloatingHeader` | モバイル用浮遊ヘッダー |
| `MobileDropdownMenu` | モバイル用ドロップダウンメニュー |
| `RecentUpdates` | 最近の更新情報表示 |
| `ScrollAnimationSection` | スクロールアニメーション付きセクション |

#### FAQ

FAQ_ITEMS定数と組み合わせて使用：

```typescript
import { FAQ, FAQ_ITEMS } from "@rehab-grid/ui";

<FAQ items={FAQ_ITEMS} />
```

#### SecurityDisclaimerModal

初回起動時またはセッション開始時に表示される免責モーダル：

```typescript
import { DisclaimerModalProvider, SecurityDisclaimerModal } from "@rehab-grid/ui";

<DisclaimerModalProvider>
  <App />
  <SecurityDisclaimerModal />
</DisclaimerModalProvider>
```

---

### PDF・PowerPoint 出力について

PDF の描画はこのパッケージには含まれません。ドキュメント要素の組み立ては `@rehab-grid/core` の `lib/pdf/`（`buildPdfDocument`）、生成は `pdf.worker.ts`（Web Worker）で行い、UI からは `usePdfWorker` フック経由で呼び出します。

PowerPoint（`.pptx`）も同様に `@rehab-grid/core` 側で生成します。UI は `preparePptxGenerationData`（`utils/pptx`）→ `generatePptx`（`lib/pptx`）→ `downloadBlob` の順に呼ぶだけです（`pptxgenjs` は `generatePptx` 内で動的 import され、このパッケージからは直接参照しません）。

---

### shadcn/ui（ui/）

> **重要**: このディレクトリ内のファイルは**直接編集禁止**です。
> shadcn/uiのアップデート時に上書きされることを前提としています。

| コンポーネント | 説明 |
|--------------|------|
| `alert-dialog` | アラートダイアログ |
| `button` | ボタン |
| `card` | カード |
| `checkbox` | チェックボックス |
| `dialog` | ダイアログ |
| `dropdown-menu` | ドロップダウンメニュー |
| `hover-card` | ホバーカード |
| `input` | 入力フィールド |
| `label` | ラベル |
| `select` | セレクト |
| `textarea` | テキストエリア |

---

### ラッパーコンポーネント（wrapped/）

shadcn/uiをベースに、プロジェクト固有のカスタマイズを施したコンポーネント。

| コンポーネント | ベース | カスタマイズ内容 |
|--------------|-------|----------------|
| `AlertDialog` | alert-dialog | プロジェクト固有スタイル |
| `Button` | button | アイコン統合、ローディング状態 |
| `Dialog` | dialog | アクセシビリティ強化 |
| `DropdownMenu` | dropdown-menu | プロジェクト固有スタイル |
| `ExternalLink` | - | 外部リンク（target="_blank"、セキュリティ属性） |
| `Input` | input | バリデーションスタイル |
| `Label` | label | 必須マーク対応 |
| `Textarea` | textarea | 自動リサイズ対応 |
| `Toaster` | sonner | 通知トースト |

```typescript
// アプリケーションコードでは wrapped/ のコンポーネントを使用
import { Button, Dialog, Input } from "@rehab-grid/ui";

// ❌ ui/ から直接インポートしない
// import { Button } from "@rehab-grid/ui/components/ui/button";
```

---

## 外部依存ライブラリ

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| `@dnd-kit/core` | 6.3.1 | ドラッグ&ドロップ基盤 |
| `@dnd-kit/sortable` | 10.0.0 | ソート機能 |
| `@dnd-kit/utilities` | 3.2.2 | D&Dユーティリティ |
| `@radix-ui/react-*` | 各種 | shadcn/ui基盤（8パッケージ） |
| `class-variance-authority` | 0.7.1 | CVAスタイリング |
| `clsx` | 2.1.1 | クラス名結合 |
| `dexie-react-hooks` | 4.4.0 | IndexedDB データのリアクティブ購読 |
| `lucide-react` | 0.563.0 | アイコン |
| `nanoid` | 6.0.2 | 一意 ID 生成 |
| `sonner` | 2.0.7 | トースト通知 |
| `tailwind-merge` | 3.7.3 | Tailwindクラスマージ |

### Radix UIパッケージ一覧

```
@radix-ui/react-alert-dialog
@radix-ui/react-checkbox
@radix-ui/react-dialog
@radix-ui/react-dropdown-menu
@radix-ui/react-hover-card
@radix-ui/react-label
@radix-ui/react-select
@radix-ui/react-slot
```

---

## テスト構成

### 環境

- **テストランナー**: Vitest
- **環境**: jsdom
- **テストファイル数**: 30

### テストファイル配置

```
tests/
└── components/
    ├── editor/          # 20ファイル
    │   ├── applyTemplate.test.ts
    │   ├── BackupDialogs.test.tsx
    │   ├── Canvas.test.tsx
    │   ├── DesignSettingsDialog.test.tsx
    │   ├── DesignSettingsForm.test.tsx
    │   ├── EditLockOverlay.test.tsx
    │   ├── EditorEmptyState.test.tsx
    │   ├── EditorHeader.test.tsx
    │   ├── EditorSidePanel.test.tsx
    │   ├── ExerciseCardLibraryModal.test.tsx
    │   ├── ImageEditModal.test.tsx
    │   ├── ImageLibraryPanel.test.tsx
    │   ├── MobileEditorMenu.test.tsx
    │   ├── PdfPreviewModal.test.tsx
    │   ├── PrecautionSnippetDialog.test.tsx
    │   ├── ProjectListModal.test.tsx
    │   ├── PropertyPanel.test.tsx
    │   ├── StorageFailureBanner.test.tsx
    │   ├── TemplateSelectModal.test.tsx
    │   └── TwoPanelModal.test.tsx
    ├── layout/          # 11ファイル
    │   ├── AppErrorScreen.test.tsx
    │   ├── DisclaimerModalProvider.test.tsx
    │   ├── FAQ.test.tsx
    │   ├── Footer.test.tsx
    │   ├── Header.test.tsx
    │   ├── MobileDropdownMenu.test.tsx
    │   ├── MobileFloatingHeader.test.tsx
    │   ├── MobileSidebar.test.tsx
    │   ├── RecentUpdates.test.tsx
    │   ├── ScrollAnimationSection.test.tsx
    │   └── SecurityDisclaimerModal.test.tsx
    └── wrapped/         # 1ファイル
        └── ExternalLink.test.tsx
```

### テスト実行コマンド

```bash
# このパッケージのテストのみ実行（ルートから実行。末尾にファイル名を足すと絞り込める）
pnpm test --project=ui

# ウォッチモード
pnpm test:watch --project=ui

# カバレッジ付き
pnpm test --project=ui --coverage
```

---

## 開発ガイドライン

### 新規コンポーネント追加

1. **カテゴリを決定**
   - エディタ機能 → `editor/`
   - 共通レイアウト → `layout/`
   - shadcn/uiカスタマイズ → `wrapped/`

2. **コンポーネントを作成**

   ```typescript
   // src/components/editor/NewComponent.tsx

   /**
    * 新しいコンポーネントの説明
    */
   export function NewComponent(props: NewComponentProps) {
     // ...
   }
   ```

3. **バレルエクスポートに追加**

   ```typescript
   // src/index.ts
   export { NewComponent } from "./components/editor/NewComponent";
   ```

4. **テストを作成**

   ```typescript
   // tests/components/editor/NewComponent.test.tsx
   import { render, screen } from "@testing-library/react";
   import { NewComponent } from "@/components/editor/NewComponent";

   describe("NewComponent", () => {
     it("renders correctly", () => {
       // ...
     });
   });
   ```

### shadcn/ui コンポーネント追加

1. **shadcn/ui CLIでコンポーネントを追加**

   ```bash
   # プロジェクトルートから実行
   npx shadcn@latest add accordion
   ```

2. **生成されたファイルを `ui/` に配置**

3. **必要に応じて `wrapped/` にラッパーを作成**

4. **`index.ts` にエクスポートを追加**

### shadcn/ui 更新時の注意

- `ui/` ディレクトリは上書き前提
- カスタマイズは必ず `wrapped/` で行う
- 直接 `ui/` を編集した場合、更新時に消失する

---

## 関連ファイル

| ファイルパス | 説明 |
|-------------|------|
| `packages/core/src/hooks/` | UIで使用するカスタムフック |
| `packages/core/src/lib/store/` | Zustandストア定義 |
| `packages/core/src/types/` | 型定義 |
| `packages/pages/src/training/` | TrainingPageでのUI統合 |
| `apps/*/src/app/layout.tsx` | グローバルスタイルのインポート |
