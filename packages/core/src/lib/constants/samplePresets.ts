/**
 * サンプル画像に紐づく標準運動プリセット（スマート運動辞書）
 *
 * サンプル画像をキャンバスへ配置した際の標準的な運動名・説明・用量・注意点を管理する
 */

import { type SampleExercisePreset } from "@rehab-grid/core/types";

/**
 * 全サンプル画像に対応する標準運動プリセット一覧
 *
 * @remarks
 * - 並び順は `SAMPLE_IMAGES` と完全一致させる（網羅性テストで検証）
 * - 説明と注意点の要点は `**` で囲んで太字にする。公式テンプレートと同じ文章なら、太字の位置も揃える（テストで検証）
 * - ストレッチ・バランス保持系は既定ラベル（回数）で読んでも意味が通るよう、`reps` を「1回30秒」の形で書く
 */
export const SAMPLE_EXERCISE_PRESETS: readonly SampleExercisePreset[] = [
  // ==========================================================================
  // 臥位（lying: 30 枚）
  // ==========================================================================

  // 臥位 - 下肢（股関節・殿部）
  {
    imageId: "sample_lying_01",
    title: "お尻上げ（ブリッジ）",
    description:
      "両膝を立てて仰向けになり、**お尻をゆっくり持ち上げて**下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**お腹に力を入れる**",
      "**腰を反らさない**",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_lying_02",
    title: "足上げ運動（SLR）",
    description:
      "反対側の膝を立て、運動する脚は**膝を伸ばしたまま45°まで**持ち上げてゆっくり下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "**膝が曲がらない**ように保つ",
      "**反動をつけずに**、ゆっくり動かす",
      "片方が終われば**反対側も**行う",
    ],
  },
  {
    imageId: "sample_lying_03",
    title: "片膝倒し運動",
    description:
      "片方の膝を立てて両手を腰骨に当て、**骨盤が動かないように**膝を外側へゆっくり倒して戻します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "**腰や骨盤が一緒に動かない**ようにする",
      "**お腹に力を入れて**呼吸を続ける",
      "片方が終われば**反対側も**行う",
    ],
  },
  {
    imageId: "sample_lying_04",
    title: "仰向け横足開き",
    description:
      "仰向けで両手を腰に当て、脚を**ベッドに軽く擦るように**外側へ開いてゆっくり戻します。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**腰が動かない**よう、手で押さえる",
      "つま先が外へ倒れないよう**天井に向ける**",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_lying_05",
    title: "片膝抱え足伸ばし",
    description:
      "仰向けで片膝を両手で抱え、**反対側の脚を床に沿って**まっすぐ伸ばして戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**腰が床から浮かない**ようにする",
      "**息を止めずに**、ゆっくり呼吸する",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_lying_25",
    title: "クラムシェル（貝開き）",
    description:
      "横向きで両膝を軽く曲げ、**両足首をつけたまま**上の膝を貝のようにゆっくり開いて閉じます。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**骨盤が後ろへ倒れない**ようにする",
      "**お尻の横**を意識して動かす",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_lying_26",
    title: "横向き足上げ（中殿筋）",
    description:
      "横向きに寝て両脚をまっすぐ伸ばし、**上側の脚を天井方向へ**ゆっくり持ち上げて下ろします。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "体が**前後に倒れない**ようにする",
      "つま先は**正面に向けたまま**行う",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_lying_30",
    title: "膝挟み運動",
    description:
      "仰向けで両膝を立ててクッションを挟み、**両膝を内側へ寄せて**クッションをぎゅっと潰します。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "力を入れたまま**5秒キープ**",
      "**息を止めずに**、ゆっくり呼吸する",
      "**腰が浮かない**ようにする",
    ],
  },
  {
    imageId: "sample_lying_27",
    title: "お尻ストレッチ",
    description:
      "仰向けで片足首を反対の太ももに乗せて膝を立て、**お尻の外側**を気持ちよく伸ばします。",
    dosages: {
      reps: "1回20秒",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "ゆっくり**呼吸**しながら伸ばす",
      "股関節や膝に痛みが出たら**中止**",
      "伸ばす強さは**痛気持ちいい範囲**で",
    ],
  },

  // 臥位 - 下肢（膝関節）
  {
    imageId: "sample_lying_21",
    title: "クアドセッティング",
    description:
      "仰向けで膝の下に丸めたタオルを入れ、**膝の裏でタオルを床へ**ぎゅっと押しつぶします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "力を入れたまま**5秒キープ**",
      "**太ももの前**に力が入るのを確認する",
      "膝に強い痛みが出たら**中止**",
    ],
  },
  {
    imageId: "sample_lying_22",
    title: "かかと滑り運動",
    description:
      "仰向けで**かかとをベッドにつけたまま**滑らせ、膝をゆっくり曲げ伸ばしします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**痛くない範囲**で動かす",
      "**最初は小さく**、徐々に大きく",
      "股関節術後は**主治医の制限角度を守る**",
    ],
  },
  {
    imageId: "sample_lying_06",
    title: "太もも抱え膝伸ばし",
    description:
      "運動する脚の太もも裏を両手で抱え、**膝を天井方向へ**ゆっくり伸ばして曲げます。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**痛くない範囲**で動かす",
      "膝を曲げるときは**足の重みを利用する**",
      "**最初は小さく**、徐々に大きく",
    ],
  },

  // 臥位 - 下肢（足関節・足指）
  {
    imageId: "sample_lying_13",
    title: "つま先の上下運動",
    description: "仰向けになり、両足の**つま先をゆっくり上げ下ろし**します。",
    dosages: {
      reps: "20",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**反動をつけずに**、ゆっくり動かす",
      "**最初は小さく**、徐々に大きく",
      "こむら返りや違和感があれば**中止**",
    ],
  },
  {
    imageId: "sample_lying_14",
    title: "足指じゃんけん",
    description:
      "両足の指をぎゅっと曲げて**「グー」**の形にし、次に指を大きく広げて**「パー」**の形にします。",
    dosages: {
      reps: "20",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**最初は小さく**、徐々に大きく",
      "こむら返りが起きそうになったら**中止**",
    ],
  },

  // 臥位 - 体幹・基本動作（仰向け・側臥位）
  {
    imageId: "sample_lying_07",
    title: "上体起こし",
    description:
      "両膝を立てて手を太ももに当て、**おへそを見るように**頭と肩をゆっくり持ち上げます。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "**息を止めずに**、ゆっくり呼吸する",
      "**顎をしっかり引く**",
      "めまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_lying_08",
    title: "お腹の引き締め",
    description:
      "仰向けで両膝を立て、**お腹を引き締めたまま**両脚を直角に持ち上げて保ち、ゆっくり下ろします。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "脚を上げたまま**5秒キープ**",
      "**呼吸は止めず**浅く続ける",
      "腰が反る・痛むときは**中止**",
    ],
  },
  {
    imageId: "sample_lying_09",
    title: "お腹の引き締め運動",
    description:
      "仰向けで両脚を直角に持ち上げ、**お腹全体に力を入れたまま**両腕を頭側へゆっくり動かします。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "腰が反って隙間ができないよう**腹筋に力を入れる**",
      "**息を止めず**、ゆっくり呼吸を続ける",
      "**顎を少し引く**",
    ],
  },
  {
    imageId: "sample_lying_10",
    title: "腰の左右ひねり",
    description:
      "両膝を立てたまま揃えて、**腰をひねるように**両膝を左右へゆっくり倒します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日3回",
    },
    precautions: [
      "**お腹に力を入れる**",
      "**痛くない範囲**で動かす",
      "**最初は小さく**、徐々に大きく",
    ],
  },
  {
    imageId: "sample_lying_23",
    title: "両膝抱えストレッチ",
    description:
      "仰向けで両膝を両手で抱え、**息を吐きながら**ゆっくり胸の方へ引き寄せて**腰の後ろ**を伸ばします。",
    dosages: {
      reps: "1回20秒",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "**息を止めずに**、ゆっくり呼吸する",
      "**反動をつけずに**気持ちよく伸ばす",
      "痛みやしびれが出たら**中止**",
    ],
  },
  {
    imageId: "sample_lying_28",
    title: "胸郭開き（オープンブック）",
    description:
      "横向きで両膝を曲げ、上側の腕を**息を吐きながら**反対側へ大きく開いて**胸を広げます**。",
    dosages: {
      reps: "5",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**両膝が床から離れない**ように保つ",
      "**目線で開く方の手を追う**",
      "痛みが出たら**無理をしない**",
    ],
  },
  {
    imageId: "sample_lying_11",
    title: "寝返り練習",
    description:
      "胸の前で両腕を交差し、膝を曲げながら**体全体を横向きへ**ゆっくり倒します。",
    dosages: {
      reps: "5",
      sets: "1",
      frequency: "1日3回",
    },
    precautions: [
      "麻痺側の手は**必ず胸かお腹の前**に置く",
      "難しいときは**ベッド柵を持つ**",
      "転落しそうなときは**中止して人を呼ぶ**",
    ],
  },

  // 臥位 - 体幹・全身（四つ這い）
  {
    imageId: "sample_lying_15",
    title: "キャットエクササイズ",
    description:
      "四つ這いになり、**息を吐きながら**おへそを覗き込むように**背中を大きく丸めて**戻します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "戻すときに**腰を反らしすぎない**",
      "**呼吸に合わせて**ゆっくり動かす",
      "手首や膝が痛いときは**タオルを敷く**",
    ],
  },
  {
    imageId: "sample_lying_16",
    title: "四つ這い前後ゆらし",
    description:
      "四つ這い姿勢になり、**背筋をまっすぐ保ったまま**お尻を後ろへ引いて前後にゆっくり動かします。",
    dosages: {
      reps: "15",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "背中が丸まらないよう**背筋をまっすぐ保つ**",
      "股関節が硬い場合は**膝を少し広げる**",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_lying_17",
    title: "四つ這い片手伸ばし",
    description:
      "四つ這いになり、**背筋をまっすぐ保ったまま**片腕を前方へ水平にゆっくり伸ばして戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**腰が反ったり体が傾いたりしない**",
      "**お腹に力を入れて**姿勢を保つ",
      "手首や膝が痛いときは**タオルを敷く**",
    ],
  },
  {
    imageId: "sample_lying_18",
    title: "四つ這い足伸ばし（床）",
    description:
      "四つ這いになり、**つま先を床につけたまま**片脚を後ろへまっすぐ伸ばしてゆっくり戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "腰が反らないよう**お腹に力を入れる**",
      "**骨盤が左右に傾かない**ようにする",
      "手首や膝が痛いときは**タオルを敷く**",
    ],
  },
  {
    imageId: "sample_lying_19",
    title: "四つ這い足上げ",
    description:
      "四つ這いになり、**背筋をまっすぐ保ったまま**片脚を後ろへ伸ばして持ち上げ、ゆっくり戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "脚を高く上げすぎて**腰を反らさない**",
      "骨盤が傾かないよう**お腹に力を入れる**",
      "手首や膝が痛いときは**タオルを敷く**",
    ],
  },
  {
    imageId: "sample_lying_20",
    title: "四つ這い手足伸ばし",
    description:
      "四つ這いになり、右手と左脚のように**対角線の手足を同時に**まっすぐ伸ばしてゆっくり戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "腰が反らないよう**お腹に力を入れる**",
      "目線は床に向けて**首をまっすぐ保つ**",
      "ふらつくときは**手か脚だけ**から始める",
    ],
  },

  // 臥位 - 上肢・肩
  {
    imageId: "sample_lying_12",
    title: "両手伸ばし体操",
    description:
      "胸の前で両手を組み、**良い方の手で支えながら**両手を**天井に向かって**伸ばします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**痛くない範囲**で動かす",
      "伸ばした位置で**3〜5秒キープ**",
      "肩に痛みが出たら**中止**",
    ],
  },
  {
    imageId: "sample_lying_24",
    title: "仰向けバンザイ",
    description:
      "仰向けで両膝を立て、**息を吐きながら**両腕を頭の上方向へゆっくり持ち上げて下ろします。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日3回",
    },
    precautions: [
      "痛いときは**良い方の手で手首を支えて**行う",
      "**腰が反らない**ようにする",
      "**痛くない範囲**で動かす",
    ],
  },

  // 臥位 - 呼吸
  {
    imageId: "sample_lying_29",
    title: "腹式呼吸（仰向け）",
    description:
      "仰向けで両膝を立て、胸とお腹に手を当てます。**鼻から吸ってお腹を膨らませ**、**口からゆっくり吐きます**。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "**吸う時間の2倍**ほどかけて長く吐く",
      "**胸の手があまり動かない**ようにする",
      "めまいや息苦しさが出たら**休む**",
    ],
  },

  // ==========================================================================
  // 座位（sitting: 28 枚）
  // ==========================================================================

  // 座位 - 下肢
  {
    imageId: "sample_sitting_01",
    title: "座ってもも上げ",
    description:
      "椅子に座って背筋を伸ばし、片方ずつ**膝を高く持ち上げて**ゆっくり下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**反動をつけずに**、ゆっくり動かす",
      "体が**後ろへ倒れない**ようにする",
      "**お腹に力を入れる**",
    ],
  },
  {
    imageId: "sample_sitting_13",
    title: "座って膝伸ばし",
    description:
      "椅子に座って背筋を伸ばし、片方の**膝をまっすぐ伸ばして止め**、ゆっくり下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "伸ばした位置で**3〜5秒キープ**",
      "**後ろへ仰け反らない**",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_sitting_02",
    title: "太もも裏ストレッチ",
    description:
      "椅子に浅く座って片方の膝を伸ばし、**背筋を伸ばしたまま**上体を前に傾けて**太もも裏**を伸ばします。",
    dosages: {
      reps: "1回30秒",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "腰を丸めず、**股関節から前に倒す**",
      "**反動をつけずに**気持ちよく伸ばす",
      "痛みが出たら**無理をしない**",
    ],
  },
  {
    imageId: "sample_sitting_25",
    title: "座ってかかと上げ",
    description:
      "椅子に座って両手を太ももに乗せ、**両足のかかとをしっかり高く**持ち上げてゆっくり下ろします。",
    dosages: {
      reps: "20",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "**背筋を伸ばして**行う",
      "**反動をつけずに**、ゆっくり動かす",
      "こむら返りが起きそうになったら**中止**",
    ],
  },
  {
    imageId: "sample_sitting_03",
    title: "座ってつま先上げ",
    description:
      "椅子に座って両手を膝に乗せ、かかととつま先を交互に大きく持ち上げます。特に**つま先をしっかり上げます**。",
    dosages: {
      reps: "20",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**後ろへ仰け反らない**",
      "**最初は小さく**、徐々に大きく",
      "こむら返りが起きそうになったら**中止**",
    ],
  },

  // 座位 - 体幹・姿勢
  {
    imageId: "sample_sitting_24",
    title: "骨盤の前後傾（椅子）",
    description:
      "椅子に座って両手を太ももに置き、**骨盤を後ろへ倒して腰を丸め**、次に元のまっすぐな姿勢へ戻します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "**腰を強く反らしすぎない**",
      "肩が上下に動かないよう**骨盤だけ動かす**",
      "**座り仕事の合間**にも効果的",
    ],
  },
  {
    imageId: "sample_sitting_21",
    title: "座って前かがみ練習",
    description:
      "椅子に浅く座って両手を組み、**腕を前へ伸ばしながら**上体をゆっくり前へ傾けて戻します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日3回",
    },
    precautions: [
      "**両足をしっかり床につける**",
      "**前へ倒れ込まない**よう注意する",
      "めまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_sitting_22",
    title: "体側伸ばし（胸郭ストレッチ）",
    description:
      "椅子に座って片腕を上げ、**息を吐きながら**反対側へ体を傾けて**わき腹と肋骨の間**を伸ばします。",
    dosages: {
      reps: "5",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**お尻が椅子から浮かない**ようにする",
      "**息を止めずに**、ゆっくり呼吸する",
      "**痛くない範囲**で気持ちよく伸ばす",
    ],
  },
  {
    imageId: "sample_sitting_23",
    title: "座って体ひねり",
    description:
      "椅子に座って背筋を伸ばし、背もたれに手を添えて**息を吐きながら**上体をゆっくり後ろへひねります。",
    dosages: {
      reps: "1回20秒",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "**お尻が椅子から浮かない**ようにする",
      "**息を止めずに**、ゆっくり呼吸する",
      "痛みやしびれが出たら**中止**",
    ],
  },
  {
    imageId: "sample_sitting_28",
    title: "胸開きストレッチ",
    description:
      "椅子に座って両手を後ろへ引き、**肩甲骨を寄せながら**胸を大きく開いて呼吸します。",
    dosages: {
      reps: "1回20秒",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "**腰を反らしすぎない**",
      "**顎を軽く引いて**正面を向く",
      "ゆっくり**深い呼吸**を続ける",
    ],
  },
  {
    imageId: "sample_sitting_05",
    title: "ブリュガー体操",
    description:
      "椅子に座って**脇を締め**、手のひらを上に向けて息を吸いながら**両手を外へ開き胸を張ります**。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "**脇を締めたまま**行う",
      "腰を反らさず、**背筋をまっすぐ**保つ",
      "**デスクワークの合間**におすすめ",
    ],
  },

  // 座位 - 上肢（腕・手首・手指）
  {
    imageId: "sample_sitting_04",
    title: "麻痺側の手挙げ練習",
    description:
      "椅子に座り、**良い方の手で支えながら**麻痺側の手をゆっくり持ち上げて下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "肩に痛みが出たら**中止**",
      "**反動をつけずに**、ゆっくり動かす",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_sitting_08",
    title: "テーブルタオル拭き",
    description:
      "机の上にタオルを置いて手を乗せ、**体を前に傾けながら**腕を遠くへ滑らせて戻します。",
    dosages: {
      reps: "15",
      sets: "2",
      frequency: "1日3回",
    },
    precautions: [
      "**肩をすくめずに**力を抜いて滑らせる",
      "**最初は小さく**、徐々に大きく",
      "痛みが出たら**中止**",
    ],
  },
  {
    imageId: "sample_sitting_09",
    title: "棒体操",
    description:
      "椅子に座って棒やタオルを両手で持ち、**肘を伸ばしながら**頭の上へゆっくり持ち上げます。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "朝・晩",
    },
    precautions: [
      "**背筋をまっすぐ**にする",
      "**痛くない範囲**で動かす",
      "めまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_sitting_27",
    title: "手首の曲げ伸ばし",
    description:
      "机の上に前腕を乗せ、手首を**手の甲側・手のひら側へ**ゆっくり曲げ伸ばしします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "難しいときは**良い方の手で支えて**動かす",
      "**痛くない範囲**で動かす",
      "ゆっくり**呼吸**する",
    ],
  },
  {
    imageId: "sample_sitting_26",
    title: "手指のグーパー運動",
    description:
      "両肘を曲げて手を上げ、指をしっかり握って**「グー」**にし、次に指を大きく開いて**「パー」**にします。",
    dosages: {
      reps: "20",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**力を入れすぎず**、ゆっくり開閉する",
      "指が開きにくいときは**反対の手で助ける**",
      "**無理をしない**",
    ],
  },

  // 座位 - 首・肩
  {
    imageId: "sample_sitting_14",
    title: "首の前後運動",
    description:
      "ゆっくり下を向いて**顎を胸に近づけ**、次に**無理のない範囲で**上を見上げます。",
    dosages: {
      reps: "5",
      sets: "1",
      frequency: "毎食前",
    },
    precautions: [
      "痛みやしびれが出たら**中止**",
      "**勢いをつけず**、ゆっくり動かす",
      "めまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_sitting_15",
    title: "首の横伸ばし",
    description:
      "椅子に座って背筋を伸ばし、**耳を肩に近づけるように**首を左右へゆっくり倒して**首筋**を伸ばします。",
    dosages: {
      reps: "1回20秒",
      sets: "左右各2",
      frequency: "1日数回",
    },
    precautions: [
      "**反対側の肩が上がらない**ようにする",
      "**痛くない範囲**で気持ちよく伸ばす",
      "ゆっくり**呼吸**する",
    ],
  },
  {
    imageId: "sample_sitting_16",
    title: "首の左右ひねり",
    description:
      "椅子に座って背筋を伸ばし、**肩が一緒に動かないように**左右へゆっくり振り向いて戻します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "**勢いをつけず**、ゆっくり動かす",
      "痛みやしびれが出たら**中止**",
      "めまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_sitting_17",
    title: "肩すくめ運動",
    description:
      "**息を吸いながら**両肩をぎゅっとすくめ、**息を吐きながら**ストンと力を抜いて肩を落とします。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "息を吐くときに**しっかり脱力**する",
      "**呼吸のリズム**に合わせて行う",
      "**背筋をまっすぐ**にする",
    ],
  },
  {
    imageId: "sample_sitting_18",
    title: "肩回し体操",
    description:
      "両手を肩に軽く添え、**肘で大きな円を描くように**前回し・後ろ回しをゆっくり行います。",
    dosages: {
      reps: "10",
      sets: "前後各2",
      frequency: "1日数回",
    },
    precautions: [
      "**肩甲骨が大きく動く**のを意識する",
      "**反動をつけずに**、ゆっくり大きく回す",
      "痛みが出たら**中止**",
    ],
  },
  {
    imageId: "sample_sitting_06",
    title: "肩甲骨の前後運動",
    description:
      "両手を前に突き出して**背中を伸ばし**、次に肘を曲げながら後ろへ引いて**肩甲骨を寄せます**。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "**肩甲骨が大きく動く**のを意識する",
      "**肘が下に下がらない**よう注意する",
      "**顎を引いて**背筋を伸ばす",
    ],
  },
  {
    imageId: "sample_sitting_07",
    title: "肩甲骨の開閉運動",
    description:
      "椅子に座って頭の後ろで手を組み、肘を前に閉じた状態から**左右へ大きく開いて胸を張ります**。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "**肩甲骨を寄せる**イメージで開く",
      "腰を反らさず、**背筋をまっすぐ**保つ",
      "**痛くない範囲**で動かす",
    ],
  },

  // 座位 - 呼吸・口腔
  {
    imageId: "sample_sitting_19",
    title: "深呼吸（バンザイ呼吸）",
    description:
      "椅子に座り、**鼻から大きく息を吸いながら**両腕を頭の上へ上げ、**口からゆっくり吐きながら**下ろします。",
    dosages: {
      reps: "5",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "腕を上げるときに**肩をすくめない**",
      "**痛くない範囲**で動かす",
      "息切れやめまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_sitting_20",
    title: "口すぼめ呼吸",
    description:
      "**鼻から静かに息を吸い**、ろうそくの火を揺らすように**口をすぼめて細く長く**息を吐き出します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "強く吹きすぎず、**やさしく長く吐く**",
      "**肩の力を抜いて**リラックスする",
      "**息切れを感じたとき**にも活用する",
    ],
  },
  {
    imageId: "sample_sitting_10",
    title: "唇の体操（う・い）",
    description:
      "口を小さくすぼめて**「う」**の形にし、次に口角を横に大きく引いて**「い」**の形にします。",
    dosages: {
      reps: "10",
      sets: "1",
      frequency: "毎食前",
    },
    precautions: [
      "**鏡を見ながら**大きく動かす",
      "**呼吸を止めない**ようにする",
    ],
  },
  {
    imageId: "sample_sitting_11",
    title: "舌の体操1（突き出し）",
    description:
      "口を大きく開け、舌を**「べー」と前方・下方向へ**大きく突き出して戻します。",
    dosages: {
      reps: "10",
      sets: "1",
      frequency: "毎食前",
    },
    precautions: ["**鏡を見ながら**しっかり突き出す", "疲れたら少し**休む**"],
  },
  {
    imageId: "sample_sitting_12",
    title: "舌の体操2（左右・上下）",
    description:
      "口の端をなめるように舌を**左右へ大きく**動かし、次に**上唇へ届かせるように**上へ動かします。",
    dosages: {
      reps: "10",
      sets: "1",
      frequency: "毎食前",
    },
    precautions: ["**鏡を見ながら**ゆっくり大きく動かす", "**無理をしない**"],
  },

  // ==========================================================================
  // 立位（standing: 24 枚）
  // ==========================================================================

  // 立位 - 起立訓練
  {
    imageId: "sample_standing_01",
    title: "立ち上がり練習",
    description:
      "テーブルに両手を添えて椅子からゆっくり立ち上がり、**お尻を後ろに引きながら**ゆっくり座ります。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "朝・昼・晩",
    },
    precautions: [
      "**ドスンと座らず**、ゆっくり座る",
      "立ちくらみやめまいがしたら**休む**",
      "**安定したテーブル**を使う",
    ],
  },
  {
    imageId: "sample_standing_02",
    title: "立ち上がり（右手すり）",
    description:
      "ベッドに浅く座り、右手で手すりを持って**上体を前に傾けながら**立ち上がり、ゆっくり座ります。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**ドスンと座らず**、ゆっくり座る",
      "手すりを強く引きすぎず**脚の力を使う**",
      "立ちくらみやめまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_standing_03",
    title: "立ち上がり（左手すり）",
    description:
      "ベッドに浅く座り、左手で手すりを持って**上体を前に傾けながら**立ち上がり、ゆっくり座ります。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**ドスンと座らず**、ゆっくり座る",
      "手すりを強く引きすぎず**脚の力を使う**",
      "立ちくらみやめまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_standing_04",
    title: "椅子からの立ち上がり",
    description:
      "椅子に浅く座って足を少し引き、**お辞儀をするように**上体を前に傾けて立ち上がりゆっくり座ります。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "**ドスンと座らず**、ゆっくり座る",
      "**膝が内側に入らない**ようにする",
      "ふらつくときは**机などに手を添える**",
    ],
  },

  // 立位 - 下肢（総合筋力）
  {
    imageId: "sample_standing_05",
    title: "スクワット",
    description:
      "椅子の前に足を肩幅に開いて立ち、**お尻を後ろに引くように**ゆっくり膝を曲げ伸ばしします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "**膝がつま先より前に出すぎない**よう注意",
      "ふらつくときは**机などに手を添える**",
      "膝に痛みが出たら**浅めに行う**",
    ],
  },
  {
    imageId: "sample_standing_24",
    title: "壁もたれスクワット",
    description:
      "壁に背中とお尻をもたれかけ、足を少し前に出して、壁を滑り下りるように**浅く膝を曲げ伸ばし**します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "**膝を深く曲げすぎない**（痛くない角度まで）",
      "**膝が内側に入らない**ようにする",
      "**滑りにくい床・靴**で行う",
    ],
  },
  {
    imageId: "sample_standing_21",
    title: "浅めランジ（支持あり）",
    description:
      "横のテーブルに片手を添えて立ち、片脚を一歩前に踏み出して**両膝を浅く曲げ**、元へ戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**前膝がつま先より前に出すぎない**",
      "**上体をまっすぐ起こしたまま**行う",
      "膝に痛みが出たら**浅めに行う**",
    ],
  },
  {
    imageId: "sample_standing_08",
    title: "お尻引き運動",
    description:
      "テーブルに両手を添えて立ち、**背筋をまっすぐ保ったまま**お尻を後ろへ引いて前かがみになります。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "腰を丸めず、**お尻を後ろへ突き出す**",
      "**膝が前に出すぎない**ようにする",
      "**デスクワークの合間**にも効果的",
    ],
  },

  // 立位 - 下肢（股関節・膝・足関節）
  {
    imageId: "sample_standing_12",
    title: "立位もも上げ",
    description:
      "横のテーブルに片手を添えて立ち、**太ももが床と平行に近づくように**片脚ずつ交互に持ち上げます。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "体が**後ろへ仰け反らない**ようにする",
      "支える脚の**膝がふらつかない**よう注意",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_standing_13",
    title: "横足上げ（中殿筋）",
    description:
      "横のテーブルに片手を添えて立ち、**膝を伸ばしたまま**片脚を**真横へ**ゆっくり開いて戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "体が**横に傾かない**よう背筋を伸ばす",
      "つま先は**正面に向けたまま**行う",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_standing_14",
    title: "後ろ足上げ（大殿筋）",
    description:
      "テーブルに両手を添えて立ち、**膝を伸ばしたまま**片脚を後ろへゆっくり引き上げて戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**腰が反ったり前かがみにならない**",
      "**お尻の筋肉**を意識して動かす",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_standing_15",
    title: "立位膝曲げ（もも裏）",
    description:
      "テーブルに両手を添えて立ち、**かかとをお尻へ近づけるように**片膝をゆっくり曲げて戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "太ももが前に出ないよう**垂直に保つ**",
      "**腰が反らない**ようにする",
      "こむら返りが起きそうになったら**中止**",
    ],
  },
  {
    imageId: "sample_standing_06",
    title: "かかと上げ（カーフレイズ）",
    description:
      "テーブルに手を添えて立ち、両足の**かかとを高く持ち上げて**背伸びし、ゆっくり下ろします。",
    dosages: {
      reps: "15",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "**反動をつけずに**、ゆっくり動かす",
      "体が**前に倒れない**ようにする",
      "こむら返りが起きそうになったら**中止**",
    ],
  },
  {
    imageId: "sample_standing_16",
    title: "つま先上げ（つまずき予防）",
    description:
      "テーブルに手を添えて立ち、**かかとを床につけたまま**両足の**つま先をしっかり持ち上げて**下ろします。",
    dosages: {
      reps: "15",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "**お尻が後ろへ突き出ない**ようにする",
      "後ろへ倒れないよう**テーブルを支えにする**",
      "**すねの前側を意識**して動かす",
    ],
  },

  // 立位 - 下肢（ストレッチ）
  {
    imageId: "sample_standing_23",
    title: "太もも前ストレッチ",
    description:
      "テーブルに片手を添えて立ち、反対の手で足首を持って**かかとをお尻へ近づけ**太もも前を伸ばします。",
    dosages: {
      reps: "1回20秒",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "腰が反らないよう**お腹に力を入れる**",
      "**必ず安定したテーブル**に手を添える",
      "膝に痛みが出たら**中止**",
    ],
  },
  {
    imageId: "sample_standing_07",
    title: "ふくらはぎストレッチ",
    description:
      "テーブルに両手を添えて足を前後に開き、**後ろ足のかかとをつけたまま**体重を前にかけます。",
    dosages: {
      reps: "1回30秒",
      sets: "左右各2",
      frequency: "1日3回",
    },
    precautions: [
      "後ろ足の**かかとは床につけ**、膝を伸ばす",
      "体は**まっすぐ起こしておく**",
      "**反動をつけずに**ゆっくり伸ばす",
    ],
  },

  // 立位 - バランス・ステップ
  {
    imageId: "sample_standing_11",
    title: "片脚立ち（支持あり）",
    description:
      "テーブルに手を添えてまっすぐ立ち、**床から少しだけ**片足を浮かせてバランスを保ちます。",
    dosages: {
      reps: "1回30秒",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**必ず安定したテーブル**に手を添えて行う",
      "姿勢が傾かないよう**背筋を伸ばす**",
      "ふらついたら**すぐに足をつく**",
    ],
  },
  {
    imageId: "sample_standing_17",
    title: "つぎ足立ち（支持あり）",
    description:
      "横のテーブルに片手を添えて立ち、**足を前後に一直線に並べて**まっすぐバランスを保ちます。",
    dosages: {
      reps: "1回20秒",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "**必ず安定したテーブル**に手を添える",
      "**目線は正面**に向けて姿勢を保つ",
      "ふらついたら**すぐに足を広げる**",
    ],
  },
  {
    imageId: "sample_standing_18",
    title: "左右の体重移動",
    description:
      "横のテーブルに片手を添えて足を広めに開き、**上体をまっすぐ保ったまま**左右へ体重を移します。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "**上体が横に傾かない**よう姿勢を保つ",
      "**足の裏全体**でしっかり体重を支える",
      "**ふらつかない範囲**でゆっくり動かす",
    ],
  },
  {
    imageId: "sample_standing_19",
    title: "前後ステップ（支持あり）",
    description:
      "横のテーブルに片手を添えて立ち、片脚を一歩前へ踏み出して**体重を乗せ**、元へ戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "背筋を伸ばし、**目線は正面**を向く",
      "**かかとから**静かに足を着く",
      "**ふらつかない歩幅**から始める",
    ],
  },
  {
    imageId: "sample_standing_20",
    title: "横ステップ（支持あり）",
    description:
      "横のテーブルに片手を添えて立ち、**片脚を真横へ**一歩踏み出して体重を乗せ、元へ戻します。",
    dosages: {
      reps: "10",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "つま先は**正面に向けたまま**踏み出す",
      "**上体が横に傾かない**ようにする",
      "**周囲に障害物がないか**確認する",
    ],
  },

  // 立位 - 上肢・肩
  {
    imageId: "sample_standing_09",
    title: "壁を使った腕立て伏せ",
    description:
      "壁から一歩離れて立ち、肩幅に両手をついて、**体を一直線に保ったまま**肘を曲げ伸ばしします。",
    dosages: {
      reps: "15",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "**背筋はまっすぐ**に保つ",
      "ゆっくり**呼吸**しながら行う",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_standing_10",
    title: "壁スライド体操",
    description:
      "壁に向かって立ち、**両手を壁に当てたまま**指先をゆっくり上へ滑らせて下ろします。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "**肩がすくまない**ように意識する",
      "**腰を反らさない**",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_standing_22",
    title: "振り子運動",
    description:
      "良い方の手をテーブルについて前かがみになり、**痛い方の腕の力を抜いて**体の揺れで前後に小さく振ります。",
    dosages: {
      reps: "20",
      sets: "2",
      frequency: "1日3回",
    },
    precautions: [
      "腕の力ではなく**体の体重移動**で揺らす",
      "**肩の力をしっかり抜く**",
      "**痛くない範囲**で小さく動かす",
    ],
  },
] as const;

/**
 * サンプル画像ID→標準運動プリセットのインデックス
 *
 * @remarks
 * `getSampleExercisePreset` の O(1) 参照に使用する
 */
const SAMPLE_PRESET_BY_ID: ReadonlyMap<string, SampleExercisePreset> = new Map(
  SAMPLE_EXERCISE_PRESETS.map((preset) => [preset.imageId, preset]),
);

/**
 * サンプル画像IDから標準運動プリセットを取得する
 *
 * @param imageId - 画像ID
 * @returns 対応する標準運動プリセット。未登録または取り込み画像IDの場合は undefined
 */
export function getSampleExercisePreset(
  imageId: string,
): SampleExercisePreset | undefined {
  return SAMPLE_PRESET_BY_ID.get(imageId);
}
