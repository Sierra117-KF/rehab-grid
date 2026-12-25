---
name: generate-sample-image
description: >-
  リハぐり（Rehab-Grid）の自主トレーニング用サンプル画像を、既存 42 枚と同一モデル・同一テイストで生成し、
  品質検証・WebP 変換・マニフェスト登録・サムネイル再生成まで一貫して行うワークフロー。
  ユーザーがサンプル画像の追加、新規生成、差し替え、再生成を依頼したときに使用する。
---

# サンプル画像生成・組み込みワークフロー

リハぐりの既存サンプル画像（`packages/assets/images/samples/`）と完全に統一された 2 パネル分割の自主トレ指導画像を生成し、検証・組み込みまでを行う手順。

## 1. 基準アセット（参照画像）

生成プロンプトには **必ず以下の 2 種類の参照画像** を渡す。

1. **モデル基準（必須）**: `docs/image-gen-prompts/model.webp`
   - 30 代前半の優しい日本人女性、黒髪低めポニーテール、水色のフィット感ある半袖ラグラン T シャツ、黒フルレングスレギンス、素足。
2. **姿勢・小道具・照明・画角の基準（カテゴリ別に選択）**:
   - **座位（椅子）**: `packages/assets/images/samples/sitting_01_hip-fexion.webp`（ミディアムブラウンの木製ダイニングチェア・ベージュ布座面・左向き斜め前 3/4 アングル）
   - **座位（机使用）**: `packages/assets/images/samples/sitting_08_towel-wipes.webp`
   - **座位（上半身・顔/口腔/呼吸）**: `packages/assets/images/samples/sitting_05-brugger-exercise.webp` または `sitting_10_lip-exercise.webp`
   - **臥位（仰向け・真横）**: `packages/assets/images/samples/lying_01_hip-up.webp` / `lying_06_knee-extension.webp`（ベッド・ヨガマットなし、純白床に直接臥位）
   - **臥位（仰向け・斜め前）**: `packages/assets/images/samples/lying_02_SLR.webp`
   - **臥位（側臥位・腹臥位・四つ這い）**: `packages/assets/images/samples/lying_04_hip-abduction.webp` / `lying_15_cat-exercise.webp`
   - **立位（テーブル支持・標準）**: `packages/assets/images/samples/standing_06_calf-raise.webp` / `standing_01_stand-up-table.webp`（**立位で手を添えて支持する種目は、転倒リスクの高い椅子の背もたれではなく必ず木製テーブルを使用すること**）
   - **立位（無支持・アングル参考）**: `packages/assets/images/samples/standing_05_squat.webp` / `standing_04_stand-up-chair.webp`（起立着座や 3/4 アングル・落ち着いた表情の参考）
   - **立位（壁使用）**: `packages/assets/images/samples/standing_09_wall-push-up.webp` / `standing_10_wall-slide.webp`

基本仕様の原本は `docs/image-gen-prompts/Instructions.md` および `docs/image-gen-prompts/model.md` を参照すること。

## 2. 画像生成（Gemini API スクリプト経由：標準）

Antigravity の画像生成サブエージェントには 5 時間枠および週次クォータ上限があるため、標準手段として **Gemini API 直接呼び出しスクリプト（`gemini-nano-banana-2.1`）** を使用する。

### 事前前提（セキュリティ厳守）
- API キーはリポジトリ内に置かず、**Windows のユーザー環境変数 `GEMINI_API_KEY`** に設定する（設定後は Antigravity を再起動して反映）。
- API キーをチャット欄・コマンドライン引数・リポジトリ内ファイルへ絶対に記載しないこと。
- スクリプトは `process.env.GEMINI_API_KEY` を読み取り、`x-goog-api-key` HTTP ヘッダーで送信する。

### 実行コマンド
長文英語プロンプトの PowerShell エスケープ崩れを防ぐため、プロンプトは一時ファイル（Artifact の `scratch/` 等）へ UTF-8 で保存して `--prompt-file` で渡すこと。生成画像の仮保存先も同様にリポジトリ外の `scratch/` 等を使用する。

```bash
node .agents/skills/generate-sample-image/scripts/generate-sample-api.mjs \
  --output "<出力パス（例: <artifactDir>/scratch/lying_21_v1.png）>" \
  --ref "docs/image-gen-prompts/model.webp" \
  --ref "packages/assets/images/samples/<カテゴリ基準画像>.webp" \
  --prompt-file "<プロンプトテキストファイルパス>" \
  --model gemini-nano-banana-2.1 \
  --aspect 16:9 \
  --size 1K
```

- **エンドポイント**: `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-2.1:generateContent`
- **解像度（`--size`）**: 既定は `1K`（16:9 で約 1376×768px）。最終成果物は長辺 1200px 以下の WebP のため `1K` で十分かつ最小コスト。必要に応じて `2K` / `4K`（大文字 `K` 必須）を指定可能。
- **思考レベル（`--thinking`）**: 省略時はモデル既定。複雑な姿勢や厳密な左右一致が必要な場合は `--thinking medium` または `--thinking high` を指定可能（思考途中の `thought: true` 画像はスクリプト側で自動除外される）。
- **サンドボックス実行ルール**: API 通信を行う生成コマンド単体のみ `BypassSandbox: true` で実行し、後続の WebP 変換・サムネイル生成・テストは通常のサンドボックス内で実行する。
- **並列実行**: 複数種目を生成する場合は、安定性および API レート制限配慮のため **同時並列 2〜4 種目程度** に区切る。

### プロンプトに含める必須項目
- **構成**: 16:9 横長、左右 2 パネル分割、単一のシームレス純白背景（`#FFFFFF`）
  - 左パネル＝開始姿勢（Start Position）
  - 右パネル＝終了姿勢（Finish Position）
- **参照画像の対応関係**: `--ref` で渡した 1 枚目がモデル基準（`first attached image`）、2 枚目が姿勢・小道具・照明・画角のカテゴリ基準（`second attached image`）であることをプロンプト内で明示する。
- **左右パネル間の絶対不変条件（重要）**:
  - **非運動部位の完全固定**: 動かさない脚（特に対側の立てた膝の角度・足の位置）、腕、体幹、頭の位置は左右パネルで完全に一致させること。
  - **小道具の一貫性と現実的なサイズ**: 椅子（脚 4 本の整合性）、タオル、クッション、棒、テーブル、壁などの形状・色・サイズ・位置を左右で変えないこと。タオル等は純白背景に溶けないよう「淡いベージュ」または「ライトグレー」とし、現実的なサイズ（例：薄めに丸めたフェイスタオル直径 6〜8cm）を明記すること。
- **表情・小道具の臨床ルール（厳守）**:
  - **表情**: `model.webp` 正面のような歯を見せた大きな笑顔に引っ張られないよう、既存サンプル（`standing_06_calf-raise.webp` / `standing_04_stand-up-chair.webp` 等）と揃えた **口を閉じた落ち着いた穏やかな表情**（calm, natural, closed-mouth expression）を明示すること。
  - **立位支持物**: 立位で手を添えてバランスを保つ種目では、転倒リスクを避けるため **椅子の背もたれではなく必ず木製テーブル**（`standing_06_calf-raise.webp` 基準）を使うこと。もも上げなど前方へ脚を上げる種目では、脚がぶつからないよう体の**真横**にテーブルを配置すること。
- **禁止事項（厳守）**:
  - テキスト、ラベル、矢印、区切り線、枠線、アイコン、透かしを一切描かない。
  - 臥位ではベッドやヨガマットを敷かず、既存臥位サンプル同様に純白のスタジオ床に直接寝る。

> **補足（フォールバック：`image-generator` サブエージェントを使う場合）**
> `GEMINI_API_KEY` を利用できない少数生成時のみ `image-generator` サブエージェントを使用してよい。その場合は指示末尾に「Generate the image ONCE and immediately reply with the saved file path.」を明記し、必要に応じて `schedule` タイマー（90〜120 秒）でハングを検知する。なお 5 時間枠に加えて週次上限があるため大量生成には使わないこと。

## 3. エージェントによる厳格な目視検証ゲート

生成された画像は **必ず `read_file` で直接目視確認** し、以下の **7 項目すべて** を満たすまでユーザーへ OK 報告しないこと。

| # | 検証項目 | 合否基準 |
| :-: | :--- | :--- |
| 1 | **モデル一貫性・表情** | 顔・黒髪低めポニーテール・水色ラグラン T シャツ・黒レギンス・素足が `model.webp` と一致し、歯を見せた過度な笑顔でない落ち着いた表情である |
| 2 | **背景・禁止要素** | 純白 `#FFFFFF` 背景・均一スタジオ照明。テキスト・矢印・区切り線・枠線・アイコン・透かしゼロ |
| 3 | **非運動部位の完全一致** | 対側脚の膝角度・足位置、腕、体幹、頭の位置が左右パネル間で変化していない |
| 4 | **小道具の一貫性・適正サイズ・安全性** | テーブル・椅子（脚 4 本）・タオル・棒等のサイズ・形状・位置が左右で一致し現実的な大きさ。立位支持は椅子背もたれではなく木製テーブルを使用 |
| 5 | **解剖学的正確性** | 関節角度・手指/足指の本数と左右の向き（親指と小指の位置）・奥の脚の自然な見え方に破綻がない |
| 6 | **臨床的フォームの明確さ** | 左（開始）→ 右（終了）の動きの違いが患者に一目で伝わり、不自然な代償動作（腰の丸まり等）がない |
| 7 | **構図・スケール感** | 既存の同カテゴリサンプルと人物サイズ・余白バランスが調和している |

### 不合格時の対応
- 問題点を具体的に言語化し（例：「右パネルの対側膝の角度が左より鋭角」「膝下タオルが太すぎる」）、修正指示を明確にして再生成する。
- **部分修正（編集リトライ）の活用**: 構図やモデル再現は良好で一部のみ NG（例：右パネルの対側膝角度・小道具サイズ・表情だけ直したい）の場合は、ゼロから作り直す代わりに **直前の生成画像を 3 枚目の `--ref` として渡し**、「3 枚目の画像をベースに、NG 箇所だけを修正し、それ以外は完全に維持する」編集プロンプトで再生成すると成功率が高い。
- **左右パネル合成を使う場合の制限**: 別生成の左パネル・右パネルを組み合わせるのは、上記 **#3（非運動部位の完全一致）と #4（小道具サイズ・位置の完全一致）** を満たす場合のみ許可する。1 箇所でも不一致があれば合成ではなく再生成する。
- 2〜3 回リトライしても解決しない場合は、候補画像と残課題を正直にユーザーへ共有して判断を仰ぐ。

## 4. ユーザー承認後のリポジトリ組み込み手順

ユーザーから採用 OK が出た画像のみ、以下を実行してリポジトリへ組み込む。

### Step 1: WebP 変換＆配置
ヘルパースクリプトを実行し、長辺 1200px 以下・ファイルサイズ 50KB 以下の WebP に変換して `packages/assets/images/samples/` へ配置する。

```bash
node .agents/skills/generate-sample-image/scripts/convert-to-sample-webp.mjs "<生成画像パス>" "packages/assets/images/samples/{position}_{order:2桁}_{slug}.webp"
```

- 命名規則: `{position}_{order:2桁}_{slug}.webp`
  - `position`: `lying` / `sitting` / `standing`
  - `order`: 各カテゴリの連番 2 桁（例: `21`, `13`, `11`）
  - `slug`: 英小文字とハイフン（例: `knee-extension`, `single-leg-stance`）

### Step 2: マニフェスト・標準プリセット登録
1. `packages/core/src/lib/constants/sampleImages.ts` の `SAMPLE_IMAGES` 配列（該当カテゴリ末尾）にエントリを追加する。

```ts
{
  id: "sample_{position}_{order}",
  fileName: "{position}_{order}_{日本語表示名}",
  path: "/images/samples/{position}_{order}_{slug}.webp",
},
```

2. `packages/core/src/lib/constants/samplePresets.ts` の `SAMPLE_EXERCISE_PRESETS` 配列にも、**`SAMPLE_IMAGES` と同じ位置**（並び順を完全一致させること）へ標準運動プリセットを追加する。

```ts
{
  imageId: "sample_{position}_{order}",
  title: "運動名（14文字以内）",
  description: "患者向けの**平易な手順説明**（25〜50文字の敬体）", // 要点を ** で囲んで太字にする（記号は文字数に含めない）
  dosages: { reps: "10", sets: "2", frequency: "1日2回" }, // 秒数保持系は "20秒" のように単位付き
  precautions: ["**注意点1**（22文字以内）", "**注意点2**（22文字以内）"], // 2〜3件。同じく要点を太字にする
},
```

### Step 3: 一覧用サムネイル一括生成
```bash
node scripts/generate-sample-thumbnails.mjs
```

### Step 4: 検証テスト実行
```bash
pnpm test --project=core sampleImages samplePresets
pnpm --filter @rehab-grid/core type-check
pnpm lint
```

すべてパスしたら完了。
