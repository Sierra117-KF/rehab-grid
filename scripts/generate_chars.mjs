import fs from "fs";
import path from "path";

/**
 * フォントサブセット用の文字リストを生成する
 *
 * - chars.txt: 基本フォント（画面と PDF。最初の表示で先読みするので小さく保つ）
 * - chars-ext.txt: 追加フォント（PDF 専用。基本フォントにない JIS 第2水準漢字・拡張漢字・記号）
 */
console.log("Generating chars.txt / chars-ext.txt...");

/**
 * 2 バイト文字を先頭バイト・後続バイトの範囲で総当たりし、文字の配列にする
 */
function decodeRange(encoding, [leadFrom, leadTo], [trailFrom, trailTo]) {
  const decoder = new TextDecoder(encoding);
  const chars = [];
  for (let lead = leadFrom; lead <= leadTo; lead++) {
    for (let trail = trailFrom; trail <= trailTo; trail++) {
      const decoded = Array.from(decoder.decode(new Uint8Array([lead, trail])));
      // 割り当てのないコードは U+FFFD を含む結果になる
      if (decoded.length === 1 && decoded[0] !== "\uFFFD") chars.push(decoded[0]);
    }
  }
  return chars;
}

// 1. ASCII (U+0020-007E)
const ascii = [];
for (let i = 0x20; i <= 0x7e; i++) ascii.push(String.fromCharCode(i));

// 2. Hiragana (U+3041-309F)
const hiragana = [];
for (let i = 0x3041; i <= 0x309f; i++) {
  // U+3097・U+3098 は文字が割り当てられていない
  if (i !== 0x3097 && i !== 0x3098) hiragana.push(String.fromCharCode(i));
}

// 3. Katakana (U+30A0-30FF)
const katakana = [];
for (let i = 0x30a0; i <= 0x30ff; i++) katakana.push(String.fromCharCode(i));

// 4. Half-width Katakana (U+FF65-FF9F)
const halfKana = [];
for (let i = 0xff65; i <= 0xff9f; i++) halfKana.push(String.fromCharCode(i));

// 5. Symbols & Full-width Alphanumerics
const symbolStr = [
  // 基本句読点・括弧・全角数字・全角英字
  "。、・「」『』【】（）〈〉《》〔〕［］｛｝！？…‥―—–‐−～〜　",
  "％＆＊＋－／＝＠：；＜＞＼＾＿｀｜￥￠￡",
  "０１２３４５６７８９",
  "ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺ",
  "ａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ",
  // 繰り返し記号・引用符
  "々〆〇“”‘’′″〝〞",
  // 図形・チェック表・箇条書き（○・●・•・※・✓ 等）
  "○●◎△▲▽▼□■◇◆★☆•※〒♪✓",
  // 数学・角度・単位・矢印（×・°・℃・±・→ 等）
  "×÷±≠≡≦≧∞∴∵♂♀°℃℉‰№㎜㎝㎞㎎㎏㎖ℓ㎡㏄",
  "→←↑↓↔↕⇐⇒⇔",
  // 丸数字・ローマ数字・ギリシャ文字
  "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳",
  "ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅰⅱⅲⅳⅴⅵⅶⅷⅸⅹ",
  "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψω",
].join("");
const symbols = Array.from(symbolStr);

// 6. JIS Level 1 Kanji (EUC-JP Rows 16-47)
// EUC-JP の各バイトは 0xA0 + 区・点（点は 1〜94）
const EUC_CELLS = [0xa1, 0xfe];
const jisL1 = decodeRange("euc-jp", [0xa0 + 16, 0xa0 + 47], EUC_CELLS);

// 7. Medical Terms (from provided list + JIS L2 rehab/medical/common kanji)
const medicalRaw = `
膝、腰、肩、股、腕、脚、筋、骨、頸、頚、胸、腹、臀、踵、趾、肘、腱、靭、靱、椎、髄、胛、拇、踝、脛、腓、鼠、蹊、腋、窩、頰
屈、伸、旋、挙、転、倒、仰、臥、俯、坐、端、蹲、踞、匍、匐、跪、躓、弛
歩、階、段、差、棒、杖、輪、椅、器、絨、毯
吸、呼、腹、胸、式、嚥、咀、嚼、咳、嗽、痰、喀、喘、嘔
疼、痛、麻、痺、拘、縮、萎、浮、腫、攣、痙、顫、褥、瘡、眩、暈、彎、瘢、瘻、膿、疽、瘍、窄、掻、痒、倦、鬱
筋、力、持、久、協、調、均、衡、徘、徊、捏、撥
療、法、士、患、担、当、禁、忌、注、休、憩、止、継、続、反、復、箋、籠、剝、塡、嗅、哺
`;

const medicalChars = Array.from(medicalRaw).filter((c) => {
  // Filter out punctuation and whitespace
  return (
    c !== "、" &&
    c !== "\n" &&
    c !== "\r" &&
    c !== " " &&
    c !== "\t" &&
    c !== "　"
  );
});

// Combine all in priority order
const allChars = [
  ...ascii,
  ...hiragana,
  ...katakana,
  ...halfKana,
  ...symbols,
  ...jisL1,
  ...medicalChars,
];

// Deduplicate (Set preserves insertion order)
const baseChars = new Set(allChars);

// 追加フォント: 文字を手で足さず、文字集合ごと収録する（手で足す方式では欠落を繰り返すため）
const SJIS_TRAILS = [0x40, 0xfc];
// 元の Noto Sans JP に字形がない文字（PDF では印刷できない文字として警告される）
const NO_GLYPH_CHARS = "≒";
const extChars = new Set(
  [
    ...decodeRange("euc-jp", [0xa0 + 48, 0xa0 + 84], EUC_CELLS), // JIS 第2水準漢字
    ...decodeRange("shift_jis", [0xfa, 0xfc], SJIS_TRAILS), // IBM 拡張文字（髙・﨑 など）
    ...decodeRange("shift_jis", [0x87, 0x87], SJIS_TRAILS), // NEC 特殊文字（㈱・㍉ など）
    ...decodeRange("euc-jp", [0xa0 + 1, 0xa0 + 8], EUC_CELLS), // JIS 記号・罫線など
  ].filter((char) => !baseChars.has(char) && !NO_GLYPH_CHARS.includes(char))
);

for (const [fileName, chars] of [
  ["chars.txt", baseChars],
  ["chars-ext.txt", extChars],
]) {
  const outputPath = path.join(process.cwd(), "scripts", fileName);
  fs.writeFileSync(outputPath, Array.from(chars).join(""), "utf8");
  console.log(`${fileName}: ${chars.size} unique characters -> ${outputPath}`);
}
