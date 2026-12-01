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

## 2. 画像生成（`image-generator` サブエージェント呼び出し）

### プロンプトに含める必須項目
- **構成**: 16:9 横長、左右 2 パネル分割、単一のシームレス純白背景（`#FFFFFF`）
  - 左パネル＝開始姿勢（Start Position）
  - 右パネル＝終了姿勢（Finish Position）
- **参照画像の絶対パス**: 上記「モデル基準」と「カテゴリ別基準」の 2 枚（必要に応じて小道具基準を追加）
- **左右パネル間の絶対不変条件（重要）**:
  - **非運動部位の完全固定**: 動かさない脚（特に対側の立てた膝の角度・足の位置）、腕、体幹、頭の位置は左右パネルで完全に一致させること。
  - **小道具の一貫性と現実的なサイズ**: 椅子（脚 4 本の整合性）、タオル、クッション、棒、テーブル、壁などの形状・色・サイズ・位置を左右で変えないこと。タオル等は純白背景に溶けないよう「淡いベージュ」または「ライトグレー」とし、現実的なサイズ（例：薄めに丸めたフェイスタオル直径 6〜8cm）を明記すること。
- **表情・小道具の臨床ルール（厳守）**:
  - **表情**: `model.webp` 正面のような歯を見せた大きな笑顔に引っ張られないよう、既存サンプル（`standing_06_calf-raise.webp` / `standing_04_stand-up-chair.webp` 等）と揃えた **口を閉じた落ち着いた穏やかな表情**（calm, natural, closed-mouth expression）を明示すること。
  - **立位支持物**: 立位で手を添えてバランスを保つ種目では、転倒リスクを避けるため **椅子の背もたれではなく必ず木製テーブル**（`standing_06_calf-raise.webp` 基準）を使うこと。もも上げなど前方へ脚を上げる種目では、脚がぶつからないよう体の**真横**にテーブルを配置すること。
- **禁止事項（厳守）**:
  - テキスト、ラベル、矢印、区切り線、枠線、アイコン、透かしを一切描かない。
  - 臥位ではベッドやヨガマットを敷かず、既存臥位サンプル同様に純白のスタジオ床に直接寝る。
- **指示の末尾**: 「Generate the image ONCE and immediately reply with the saved file path.」と明記し、サブエージェントの無限リトライ・停止を防ぐ。

### 並列実行とハング対策
- 複数種目を生成する場合は、安定性のため **同時並列 2〜4 種目程度** に区切る。
- `image-generator` が生成完了後に返答せず止まるケースに備え、必要に応じて `schedule` のワンショットタイマー（90〜120 秒、`TimerCondition` 指定）を併用する。応答がない場合は `manage_subagents` で状態確認・停止し、Artifact ディレクトリ内の出力画像を確認する。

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

### Step 2: マニフェスト登録
`packages/core/src/lib/constants/sampleImages.ts` の `SAMPLE_IMAGES` 配列（該当カテゴリ末尾）にエントリを追加する。

```ts
{
  id: "sample_{position}_{order}",
  fileName: "{position}_{order}_{日本語表示名}",
  path: "/images/samples/{position}_{order}_{slug}.webp",
},
```

### Step 3: 一覧用サムネイル一括生成
```bash
node scripts/generate-sample-thumbnails.mjs
```

### Step 4: 検証テスト実行
```bash
pnpm --filter @rehab-grid/core test -- sampleImages
pnpm --filter @rehab-grid/core type-check
pnpm lint
```

すべてパスしたら完了。
