/**
 * 公式テンプレートに固有の運動の文章と、以前の文章
 *
 * カードが、利用者が手を加えていない状態かを判定するために使う
 */

import { type SampleExercisePreset } from "@rehab-grid/core/types";

/**
 * 公式テンプレートのカードのうち、同じサンプル画像の標準テキストと違うものの一覧
 *
 * @remarks
 * 公式テンプレートには、対象者に合わせて用量や説明を変えたカードがある。
 * 標準テキストとだけ比べると、これらを「利用者が編集したカード」と取り違えるため、別に持つ。
 * 内容と並び順がテンプレート（packages/assets/templates）と一致することは、テストで検証する
 */
export const TEMPLATE_EXERCISE_VARIANTS: readonly SampleExercisePreset[] = [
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
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_lying_11",
    title: "寝返り練習",
    description:
      "胸の前で両手を組み、両膝を立てて**体全体を横向きへ**ゆっくり倒します。",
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
  {
    imageId: "sample_sitting_13",
    title: "座って膝伸ばし",
    description:
      "椅子に座って背筋を伸ばし、片方の**膝をまっすぐ伸ばして止め**、ゆっくり下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "伸ばした位置で**3秒キープ**",
      "**後ろへ仰け反らない**",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_sitting_04",
    title: "麻痺側の手挙げ練習",
    description:
      "**良い方の手で麻痺側の手首や手を支えながら**、ゆっくり前方へ持ち上げて下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "肩に痛みが出たら**中止**",
      "**痛くない範囲**で動かす",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_sitting_08",
    title: "テーブルタオル拭き",
    description:
      "机の上にタオルを置いて麻痺側の手を乗せ、**前後に滑らせて**机を拭くように動かします。",
    dosages: {
      reps: "20",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**良い方の手を添えて**支えてもよい",
      "**痛くない範囲**で動かす",
      "**最初は小さく**、徐々に大きく",
    ],
  },
  {
    imageId: "sample_lying_12",
    title: "両手伸ばし（仰向け）",
    description:
      "仰向けで胸の前に両手を組み、**肘を伸ばしながら**両手を**天井方向へ**突き出します。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**痛くない範囲**で動かす",
      "伸ばした位置で**5秒キープ**",
      "肩に痛みが出たら**中止**",
    ],
  },
  {
    imageId: "sample_sitting_09",
    title: "棒体操（両手挙げ）",
    description:
      "棒や杖を両手で握り、**良い方の手で引き上げるように**両腕をゆっくり持ち上げます。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**背筋をまっすぐ**にする",
      "**痛くない範囲**で動かす",
      "**肩をすくめない**ようにする",
    ],
  },
  {
    imageId: "sample_sitting_08",
    title: "テーブルタオル拭き",
    description:
      "机の上にタオルを置いて麻痺側の手を乗せ、**肘を伸ばしながら**前後・左右へ滑らせます。",
    dosages: {
      reps: "20",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**最初は小さく**、徐々に大きく",
      "**痛くない範囲**で動かす",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_sitting_19",
    title: "深呼吸（バンザイ呼吸）",
    description:
      "椅子に座って背筋を伸ばし、**鼻から大きく息を吸いながら**両腕を上げ、**口からゆっくり吐きながら**下ろします。",
    dosages: {
      reps: "5",
      sets: "1",
      frequency: "毎食前",
    },
    precautions: [
      "ゆっくり**大きく呼吸**する",
      "**肩に力を入れすぎない**",
      "めまいがしたら**休む**",
    ],
  },
  {
    imageId: "sample_sitting_17",
    title: "肩すくめ運動",
    description:
      "両肩を**耳に近づけるように**ぎゅっとすくめ、**息を吐きながら**ストンと力を抜いて下ろします。",
    dosages: {
      reps: "10",
      sets: "1",
      frequency: "毎食前",
    },
    precautions: [
      "下ろすときに**しっかり脱力**する",
      "**痛くない範囲**で動かす",
      "**背筋をまっすぐ**にする",
    ],
  },
  {
    imageId: "sample_lying_01",
    title: "お尻上げ体操",
    description:
      "仰向けで両膝を立て、**お腹とお尻に力を入れながら**腰をゆっくり持ち上げて下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "朝・晩",
    },
    precautions: [
      "**お腹に力を入れる**",
      "**腰を反らさない**",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_lying_07",
    title: "上体起こし",
    description:
      "両膝を立てて手を太ももに当て、**おへそを見るように**頭と肩をゆっくり持ち上げます。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "**息を止めずに**、ゆっくり呼吸する",
      "**顎をしっかり引く**",
      "めまいがしたら**休む**",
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
      frequency: "朝・晩",
    },
    precautions: [
      "伸ばしきった位置で**3秒キープ**",
      "**後ろへ仰け反らない**",
      "片方が終われば**反対側も**行う",
    ],
  },
  {
    imageId: "sample_standing_06",
    title: "かかと上げ体操",
    description:
      "テーブルに手を添えて立ち、両足の**かかとを高く持ち上げて**背伸びし、ゆっくり下ろします。",
    dosages: {
      reps: "15",
      sets: "3",
      frequency: "朝・昼・晩",
    },
    precautions: [
      "**反動をつけずに**、ゆっくり動かす",
      "体が**前に倒れない**ようにする",
      "こむら返りが起きそうになったら**中止**",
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
      "**痛気持ちいい範囲**で止める",
    ],
  },
  {
    imageId: "sample_sitting_28",
    title: "胸開きストレッチ",
    description:
      "椅子に座って両手を後ろへ引き、**肩甲骨を寄せながら**胸の前を大きく開いて伸ばします。",
    dosages: {
      reps: "1回20秒",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "**腰を反らしすぎない**",
      "**顎を軽く引いて**正面を向く",
      "ゆっくり**深い呼吸**を続ける",
    ],
  },
  {
    imageId: "sample_sitting_02",
    title: "太もも裏ストレッチ",
    description:
      "椅子に浅く座って片方の膝を伸ばし、**背筋を保ったまま**上体を前に傾けて**太もも裏**を伸ばします。",
    dosages: {
      reps: "1回30秒",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "腰を丸めず、**股関節から前に倒す**",
      "伸ばす方の**膝はまっすぐ保つ**",
      "**反動をつけずに**ゆっくり伸ばす",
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
      frequency: "朝・晩",
    },
    precautions: [
      "後ろ足の**かかとは床につけ**、膝を伸ばす",
      "体は**まっすぐ起こしておく**",
      "**反動をつけずに**ゆっくり伸ばす",
    ],
  },
  {
    imageId: "sample_lying_13",
    title: "足首の曲げ伸ばし",
    description:
      "仰向けになり、両足のつま先を**大きく上げ下ろし**します。**血栓やむくみの予防**になります。",
    dosages: {
      reps: "20",
      sets: "3",
      frequency: "1日5回",
    },
    precautions: [
      "**反動をつけずに**、ゆっくり大きく動かす",
      "違和感があれば**中止**",
    ],
  },
  {
    imageId: "sample_lying_21",
    title: "クアドセッティング",
    description:
      "膝の下に丸めたタオルを入れ、**膝の裏でタオルを真下へ**ぎゅっと押しつぶします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "力を入れたまま**5秒キープ**",
      "**太ももの前**に力が入るのを確認する",
      "**息を止めずに**呼吸する",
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
      frequency: "1日3回",
    },
    precautions: [
      "**膝が曲がらない**ように保つ",
      "荷重や動きは**主治医の制限を守る**",
      "**痛くない範囲**で動かす",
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
      "股関節術後は**主治医の制限角度を守る**",
      "つま先が外へ倒れないよう**天井に向ける**",
      "**痛くない範囲**で動かす",
    ],
  },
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
      "荷重や動きは**主治医の制限を守る**",
      "**腰を反らさない**",
      "**痛くない範囲**で動かす",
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
      "股関節術後は**主治医の制限角度を守る**",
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
      frequency: "1日3回",
    },
    precautions: [
      "腰を丸めず、**おへそを前に突き出す**イメージ",
      "伸ばす方の**膝はまっすぐ保つ**",
      "**反動をつけず**、気持ちよい強さで伸ばす",
    ],
  },
  {
    imageId: "sample_lying_23",
    title: "両膝抱えストレッチ",
    description:
      "仰向けで両膝を両手で抱え、**息を吐きながら**ゆっくり胸の方へ引き寄せて**腰の後ろ**を伸ばします。",
    dosages: {
      reps: "1回20秒",
      sets: "3",
      frequency: "朝・晩",
    },
    precautions: [
      "**息を止めずに**、ゆっくり呼吸する",
      "腰や脚にしびれが強まる場合は**中止**",
      "**反動をつけずに**気持ちよく伸ばす",
    ],
  },
  {
    imageId: "sample_lying_01",
    title: "お尻上げ（ブリッジ）",
    description:
      "仰向けで両膝を立て、**お腹に力を入れたまま**お尻をゆっくり持ち上げて下ろします。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "**腰を反らしすぎない**（肩から膝が一直線まで）",
      "**お腹とお尻**に力を入れる",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_sitting_09",
    title: "棒体操（肩挙げ）",
    description:
      "棒やタオルを両手で持ち、**良い方の手の力も借りながら**両腕を前〜上へゆっくり持ち上げます。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日3回",
    },
    precautions: [
      "**背筋をまっすぐ**にする",
      "**痛くない範囲**で動かす",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_sitting_18",
    title: "肩回し体操",
    description:
      "椅子に座って両手を肩に添え、**肘で円を描くように**前回し・後ろ回しをゆっくり行います。",
    dosages: {
      reps: "10",
      sets: "前後各2",
      frequency: "1日2回",
    },
    precautions: [
      "**肩甲骨を動かすイメージ**で回す",
      "痛みがある時期は**小さく動かす**",
      "**無理をしない**",
    ],
  },
  {
    imageId: "sample_sitting_17",
    title: "肩すくめリラックス",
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
];

/**
 * 公式テンプレートと標準テキストの、以前の文章の一覧
 *
 * @remarks
 * 当時の文章が入った保存済みのカードも、手を加えていないと判定できるように残す。
 * - v1.11.0 までの「全身のストレッチ」（用量のラベルを「秒数」にして、値を数字だけで書いていた）
 * - v1.7.0〜v1.10.1 のテンプレート（秒数を「30秒」の形で書いていた、など。太字の記号がなかった頃の文章）
 * - v1.9.0〜v1.10.1 の標準テキスト（同上。上のテンプレートの文章と同じものは除く）
 * - v1.12.0 までの標準テキストとテンプレート（画像と食い違っていた説明・注意点を直す前の文章）
 */
export const PAST_TEMPLATE_EXERCISE_VARIANTS: readonly SampleExercisePreset[] = [
  {
    imageId: "sample_lying_23",
    title: "両膝抱えストレッチ",
    description:
      "仰向けで両膝を両手で抱え、**息を吐きながら**ゆっくり胸の方へ引き寄せて**腰の後ろ**を伸ばします。",
    dosages: {
      reps: "20",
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
    imageId: "sample_lying_27",
    title: "お尻ストレッチ",
    description:
      "仰向けで片足首を反対の太ももに乗せて膝を立て、**お尻の外側**を気持ちよく伸ばします。",
    dosages: {
      reps: "20",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "ゆっくり**呼吸**しながら伸ばす",
      "股関節や膝に痛みが出たら**中止**",
      "**痛気持ちいい範囲**で止める",
    ],
  },
  {
    imageId: "sample_sitting_28",
    title: "胸開きストレッチ",
    description:
      "椅子に座って両手を後ろへ引き、**肩甲骨を寄せながら**胸の前を大きく開いて伸ばします。",
    dosages: {
      reps: "20",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "**腰を反らしすぎない**",
      "**顎を軽く引いて**正面を向く",
      "ゆっくり**深い呼吸**を続ける",
    ],
  },
  {
    imageId: "sample_sitting_02",
    title: "太もも裏ストレッチ",
    description:
      "椅子に浅く座って片方の膝を伸ばし、**背筋を保ったまま**上体を前に傾けて**太もも裏**を伸ばします。",
    dosages: {
      reps: "30",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "腰を丸めず、**股関節から前に倒す**",
      "伸ばす方の**膝はまっすぐ保つ**",
      "**反動をつけずに**ゆっくり伸ばす",
    ],
  },
  {
    imageId: "sample_standing_23",
    title: "太もも前ストレッチ",
    description:
      "テーブルに片手を添えて立ち、反対の手で足首を持って**かかとをお尻へ近づけ**太もも前を伸ばします。",
    dosages: {
      reps: "20",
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
      reps: "30",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "後ろ足の**かかとは床につけ**、膝を伸ばす",
      "体は**まっすぐ起こしておく**",
      "**反動をつけずに**ゆっくり伸ばす",
    ],
  },
  // v1.7.0〜v1.10.1
  {
    imageId: "sample_standing_11",
    title: "片脚立ち（支持あり）",
    description:
      "テーブルに手を添えてまっすぐ立ち、床から少しだけ片足を浮かせてバランスを保ちます。",
    dosages: {
      reps: "30秒",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "必ず安定したテーブルに手を添えて行う",
      "姿勢が傾かないよう背筋を伸ばす",
      "ふらついたらすぐに足をつく",
    ],
  },
  {
    imageId: "sample_sitting_13",
    title: "座って膝伸ばし",
    description:
      "椅子に座って背筋を伸ばし、片方の膝をまっすぐ伸ばして3秒止め、ゆっくり下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "朝・晩",
    },
    precautions: [
      "伸ばしきった位置で3秒キープ",
      "後ろへ仰け反らない",
      "片方が終われば反対側も行う",
    ],
  },
  {
    imageId: "sample_sitting_02",
    title: "太もも裏ストレッチ",
    description:
      "椅子に浅く座って片方の膝を伸ばし、背筋を伸ばしたまま上体を前に傾けて太もも裏を伸ばします。",
    dosages: {
      reps: "30秒",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "腰を丸めず、股関節から前に倒す",
      "反動をつけずに気持ちよく伸ばす",
      "痛みが出たら無理をしない",
    ],
  },
  {
    imageId: "sample_standing_24",
    title: "壁もたれスクワット",
    description:
      "壁に背中ともも裏側をもたれかけ、足を少し前に出して、壁を滑り下りるように浅く膝を曲げ伸ばしします。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: [
      "膝を深く曲げすぎない（痛くない角度まで）",
      "膝が内側に入らないようにする",
      "滑りにくい床・靴で行う",
    ],
  },
  {
    imageId: "sample_lying_23",
    title: "両膝抱えストレッチ",
    description:
      "仰向けで両膝を両手で抱え、息を吐きながらゆっくり胸の方へ引き寄せて腰の後ろを伸ばします。",
    dosages: {
      reps: "20秒",
      sets: "3",
      frequency: "朝・晩",
    },
    precautions: [
      "息を止めずに、ゆっくり呼吸する",
      "腰や脚にしびれが強まる場合は中止",
      "反動をつけずに気持ちよく伸ばす",
    ],
  },
  {
    imageId: "sample_lying_27",
    title: "お尻ストレッチ",
    description:
      "仰向けで片足首を反対の太ももに乗せて膝を立て、お尻の外側を気持ちよく伸ばします。",
    dosages: {
      reps: "20秒",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "ゆっくり呼吸しながら伸ばす",
      "股関節や膝に痛みが出たら中止",
      "伸ばす強さは痛気持ちいい範囲で",
    ],
  },
  {
    imageId: "sample_sitting_02",
    title: "太もも裏ストレッチ",
    description:
      "椅子に浅く座って片方の膝を伸ばし、背筋を伸ばしたまま上体を前に傾けて太もも裏を伸ばします。",
    dosages: {
      reps: "30秒",
      sets: "左右各2",
      frequency: "1日3回",
    },
    precautions: [
      "腰を丸めず、おへそを前に突き出すイメージ",
      "伸ばす方の膝はまっすぐ保つ",
      "反動をつけず、気持ちよい強さで伸ばす",
    ],
  },
  {
    imageId: "sample_standing_07",
    title: "ふくらはぎストレッチ",
    description:
      "テーブルに両手を添えて足を前後に開き、後ろ足のかかとをつけたまま体重を前にかけます。",
    dosages: {
      reps: "30秒",
      sets: "左右各2",
      frequency: "1日3回",
    },
    precautions: [
      "後ろ足のかかとは床につけ、膝を伸ばす",
      "体はまっすぐ起こしておく",
      "反動をつけずにゆっくり伸ばす",
    ],
  },
  {
    imageId: "sample_sitting_15",
    title: "首の横伸ばし",
    description:
      "椅子に座って背筋を伸ばし、耳を肩に近づけるように首を左右へゆっくり倒して首筋を伸ばします。",
    dosages: {
      reps: "20秒",
      sets: "左右各2",
      frequency: "1日数回",
    },
    precautions: [
      "反対側の肩が上がらないようにする",
      "痛くない範囲で気持ちよく伸ばす",
      "ゆっくり呼吸する",
    ],
  },
  {
    imageId: "sample_sitting_28",
    title: "胸開きストレッチ",
    description:
      "椅子に座って両手を後ろへ引き、肩甲骨を寄せながら胸を大きく開いて呼吸します。",
    dosages: {
      reps: "20秒",
      sets: "2",
      frequency: "1日数回",
    },
    precautions: [
      "腰を反らしすぎない",
      "顎を軽く引いて正面を向く",
      "ゆっくり深い呼吸を続ける",
    ],
  },
  // v1.9.0〜v1.10.1 の標準テキスト
  {
    imageId: "sample_lying_23",
    title: "両膝抱えストレッチ",
    description:
      "仰向けで両膝を両手で抱え、息を吐きながらゆっくり胸の方へ引き寄せて腰の後ろを伸ばします。",
    dosages: {
      reps: "20秒",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "息を止めずに、ゆっくり呼吸する",
      "反動をつけずに気持ちよく伸ばす",
      "痛みやしびれが出たら中止",
    ],
  },
  {
    imageId: "sample_sitting_23",
    title: "座って体ひねり",
    description:
      "椅子に座って背筋を伸ばし、背もたれに手を添えて息を吐きながら上体をゆっくり後ろへひねります。",
    dosages: {
      reps: "20秒",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "お尻が椅子から浮かないようにする",
      "息を止めずに、ゆっくり呼吸する",
      "痛みやしびれが出たら中止",
    ],
  },
  {
    imageId: "sample_standing_23",
    title: "太もも前ストレッチ",
    description:
      "テーブルに片手を添えて立ち、反対の手で足首を持ってかかとをお尻へ近づけ太もも前を伸ばします。",
    dosages: {
      reps: "20秒",
      sets: "左右各2",
      frequency: "朝・晩",
    },
    precautions: [
      "腰が反らないようお腹に力を入れる",
      "必ず安定したテーブルに手を添える",
      "膝に痛みが出たら中止",
    ],
  },
  {
    imageId: "sample_standing_17",
    title: "つぎ足立ち（支持あり）",
    description:
      "横のテーブルに片手を添えて立ち、足を前後に一直線に並べてまっすぐバランスを保ちます。",
    dosages: {
      reps: "20秒",
      sets: "左右各2",
      frequency: "1日2回",
    },
    precautions: [
      "必ず安定したテーブルに手を添える",
      "目線は正面に向けて姿勢を保つ",
      "ふらついたらすぐに足を広げる",
    ],
  },
  // v1.12.0 まで（画像と食い違っていた説明・注意点を直す前の文章）
  {
    imageId: "sample_lying_02",
    title: "足上げ運動（SLR）",
    description:
      "反対側の膝を立て、運動する脚は**膝を伸ばしたまま床から30〜45°**持ち上げてゆっくり下ろします。",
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
    imageId: "sample_lying_08",
    title: "お腹の引き締め",
    description:
      "仰向けで両膝を立て、**息を吐きながら**腰と床の隙間を埋めるように**お腹を薄く引き締めます**。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "朝・晩",
    },
    precautions: [
      "力を入れたまま**5秒キープ**",
      "**呼吸は止めず**浅く続ける",
      "**肩や首に力を入れない**",
    ],
  },
  {
    imageId: "sample_lying_19",
    title: "四つ這い足上げ",
    description:
      "四つ這いになり、**背筋をまっすぐ保ったまま**片脚を後ろへ水平に持ち上げてゆっくり戻します。",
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
    imageId: "sample_sitting_24",
    title: "骨盤の前後傾（椅子）",
    description:
      "椅子に座って両手を骨盤に当て、**骨盤を後ろへ倒して腰を丸め**、次に元のまっすぐな姿勢へ戻します。",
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
      "椅子に浅く座り、**お辞儀をするように**上体をゆっくり前へ傾けて戻します。",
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
      "**顔より高く上げすぎない**",
      "**反動をつけずに**、ゆっくり動かす",
      "**痛くない範囲**で動かす",
    ],
  },
  {
    imageId: "sample_sitting_09",
    title: "棒体操",
    description:
      "椅子に座って棒やタオルを両手で持ち、**肘を伸ばしたまま**頭の上へゆっくり持ち上げます。",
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
    imageId: "sample_sitting_26",
    title: "手指のグーパー運動",
    description:
      "胸の前で指をしっかり握って**「グー」**にし、次に指を大きく開いて**「パー」**にします。",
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
  {
    imageId: "sample_standing_05",
    title: "スクワット",
    description:
      "テーブルに両手を添え、足を肩幅に開いて立ち、**お尻を後ろに引くように**ゆっくり膝を曲げ伸ばしします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日2回",
    },
    precautions: [
      "**膝がつま先より前に出すぎない**よう注意",
      "**息を止めずに**、ゆっくり呼吸する",
      "膝に痛みが出たら**浅めに行う**",
    ],
  },
  {
    imageId: "sample_sitting_04",
    title: "麻痺側の手挙げ練習",
    description:
      "**良い方の手で麻痺側の手首や手を支えながら**、ゆっくり前方へ持ち上げて下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**顔より高く上げすぎない**",
      "**痛くない範囲**で動かす",
      "**反動をつけずに**、ゆっくり動かす",
    ],
  },
  {
    imageId: "sample_lying_02",
    title: "足上げ運動（SLR）",
    description:
      "反対側の膝を立て、運動する脚は**膝を伸ばしたまま45°ほど**持ち上げてゆっくり下ろします。",
    dosages: {
      reps: "10",
      sets: "3",
      frequency: "1日3回",
    },
    precautions: [
      "**膝が曲がらない**ように保つ",
      "**反動をつけずに**、ゆっくり動かす",
      "**痛くない範囲**で動かす",
    ],
  },
];

/**
 * サンプル画像のカードに入る文章のうち、今の標準テキストと違うものを取得する（公式テンプレートの文章と、以前の文章）
 *
 * @param imageId - サンプル画像ID
 * @returns 文章の一覧（同じ画像に複数の文章があれば複数。なければ空）
 */
export function getTemplateExerciseVariants(
  imageId: string,
): SampleExercisePreset[] {
  return [
    ...TEMPLATE_EXERCISE_VARIANTS,
    ...PAST_TEMPLATE_EXERCISE_VARIANTS,
  ].filter((variant) => variant.imageId === imageId);
}
