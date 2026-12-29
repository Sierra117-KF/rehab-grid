// @vitest-environment node
import {
  DEFAULT_ITEM_TITLE,
  getSampleExercisePreset,
  LABELS,
  PAST_TEMPLATE_EXERCISE_VARIANTS,
  TEMPLATE_EXERCISE_VARIANTS,
} from "@rehab-grid/core/lib/constants";
import {
  type EditorItem,
  type SampleExercisePreset,
} from "@rehab-grid/core/types";
import { parseBoldMarkup } from "@rehab-grid/core/utils/boldMarkup";
import {
  buildItemUpdatesFromPreset,
  getSamplePresetForLabel,
  isItemMatchingPreset,
  isItemUnchangedFromPreset,
  isItemUnedited,
  resolveImageAssignment,
} from "@rehab-grid/core/utils/samplePreset";
import { describe, expect, it } from "vitest";

type PresetTargetItem = Pick<
  EditorItem,
  "title" | "description" | "dosages" | "precautions"
>;

function createTargetItem(
  overrides: Partial<PresetTargetItem> = {}
): PresetTargetItem {
  return {
    title: DEFAULT_ITEM_TITLE,
    description: "",
    ...overrides,
  };
}

function createSamplePreset(
  overrides: Partial<SampleExercisePreset> = {}
): SampleExercisePreset {
  return {
    imageId: "sample_standing_05",
    title: "スクワット",
    description: "足を肩幅に開き、お尻を後ろへ引くようにゆっくり膝を曲げます。",
    dosages: {
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    },
    precautions: ["痛みが出たら中止", "膝がつま先より前に出すぎないよう注意"],
    ...overrides,
  };
}

describe("isItemUnedited", () => {
  describe("未編集と判定されるケース", () => {
    it("デフォルトタイトル・空説明・用量なし・注意点なしの場合は true を返す", () => {
      const item = createTargetItem();

      expect(isItemUnedited(item)).toBeTruthy();
    });

    it("空タイトル・空白のみの説明・空白のみの用量と注意点の場合は true を返す", () => {
      const item = createTargetItem({
        title: "   ",
        description: " \n\t ",
        dosages: { reps: " ", sets: "", frequency: "\t" },
        precautions: [
          { id: "p1", value: "" },
          { id: "p2", value: "   " },
        ],
      });

      expect(isItemUnedited(item)).toBeTruthy();
    });

    it("デフォルトタイトルの前後に空白がある場合も true を返す", () => {
      const item = createTargetItem({
        title: `  ${DEFAULT_ITEM_TITLE}  `,
        precautions: [],
      });

      expect(isItemUnedited(item)).toBeTruthy();
    });
  });

  describe("編集済みと判定されるケース", () => {
    it("タイトルが編集されている場合は false を返す", () => {
      const item = createTargetItem({ title: "スクワット" });

      expect(isItemUnedited(item)).toBeFalsy();
    });

    it("説明文が入力されている場合は false を返す", () => {
      const item = createTargetItem({ description: "ゆっくり行います。" });

      expect(isItemUnedited(item)).toBeFalsy();
    });

    it.each([
      { field: "reps", dosages: { reps: "10", sets: "", frequency: "" } },
      { field: "sets", dosages: { reps: "", sets: "2", frequency: "" } },
      {
        field: "frequency",
        dosages: { reps: "", sets: "", frequency: "1日2回" },
      },
    ])(
      "dosages.$field のみ入力されている場合は false を返す",
      ({ dosages }) => {
        const item = createTargetItem({ dosages });

        expect(isItemUnedited(item)).toBeFalsy();
      }
    );

    it("precautions に1件でも非空白の入力がある場合は false を返す", () => {
      const item = createTargetItem({
        precautions: [
          { id: "p1", value: "   " },
          { id: "p2", value: "痛みが出たら中止" },
        ],
      });

      expect(isItemUnedited(item)).toBeFalsy();
    });
  });
});

describe("isItemMatchingPreset", () => {
  it("注意点IDが異なっていても全テキスト・用量・注意点文言が一致すれば true を返す", () => {
    const preset = createSamplePreset();
    const item = createTargetItem({
      title: preset.title,
      description: preset.description,
      dosages: { ...preset.dosages },
      precautions: [
        { id: "custom-id-1", value: preset.precautions[0] ?? "" },
        { id: "custom-id-2", value: preset.precautions[1] ?? "" },
      ],
    });

    expect(isItemMatchingPreset(item, preset)).toBeTruthy();
  });

  it("buildItemUpdatesFromPreset で生成した内容と一致する", () => {
    const preset = createSamplePreset();
    const updates = buildItemUpdatesFromPreset(preset);

    expect(isItemMatchingPreset(updates, preset)).toBeTruthy();
  });

  it("プリセットの注意点が空配列のとき、カードの注意点が未設定または空配列なら true を返す", () => {
    const preset = createSamplePreset({ precautions: [] });
    const itemWithoutPrecautions = createTargetItem({
      title: preset.title,
      description: preset.description,
      dosages: { ...preset.dosages },
    });
    const itemWithEmptyPrecautions = createTargetItem({
      title: preset.title,
      description: preset.description,
      dosages: { ...preset.dosages },
      precautions: [],
    });

    expect(isItemMatchingPreset(itemWithoutPrecautions, preset)).toBeTruthy();
    expect(isItemMatchingPreset(itemWithEmptyPrecautions, preset)).toBeTruthy();
  });

  it("タイトルが1文字でも異なる場合は false を返す", () => {
    const preset = createSamplePreset();
    const item = {
      ...buildItemUpdatesFromPreset(preset),
      title: "スクワット運動",
    };

    expect(isItemMatchingPreset(item, preset)).toBeFalsy();
  });

  it("説明文が異なる場合は false を返す", () => {
    const preset = createSamplePreset();
    const item = {
      ...buildItemUpdatesFromPreset(preset),
      description: `${preset.description}。`,
    };

    expect(isItemMatchingPreset(item, preset)).toBeFalsy();
  });

  it("dosages が未設定の場合は false を返す", () => {
    const preset = createSamplePreset();
    const updates = buildItemUpdatesFromPreset(preset);
    const item: PresetTargetItem = {
      title: updates.title,
      description: updates.description,
      precautions: updates.precautions,
    };

    expect(isItemMatchingPreset(item, preset)).toBeFalsy();
  });

  it.each([
    { field: "reps", override: { reps: "15" } },
    { field: "sets", override: { sets: "3" } },
    { field: "frequency", override: { frequency: "1日3回" } },
  ])("dosages.$field が異なる場合は false を返す", ({ override }) => {
    const preset = createSamplePreset();
    const updates = buildItemUpdatesFromPreset(preset);
    const item: PresetTargetItem = {
      ...updates,
      dosages: { ...updates.dosages, ...override },
    };

    expect(isItemMatchingPreset(item, preset)).toBeFalsy();
  });

  it("注意点の件数が異なる場合は false を返す", () => {
    const preset = createSamplePreset();
    const updates = buildItemUpdatesFromPreset(preset);
    const fewerItem: PresetTargetItem = {
      ...updates,
      precautions: updates.precautions.slice(0, 1),
    };
    const moreItem: PresetTargetItem = {
      ...updates,
      precautions: [
        ...updates.precautions,
        { id: "extra", value: "呼吸を止めない" },
      ],
    };

    expect(isItemMatchingPreset(fewerItem, preset)).toBeFalsy();
    expect(isItemMatchingPreset(moreItem, preset)).toBeFalsy();
  });

  it("注意点の文言や順序が異なる場合は false を返す", () => {
    const preset = createSamplePreset();
    const updates = buildItemUpdatesFromPreset(preset);
    const changedTextItem: PresetTargetItem = {
      ...updates,
      precautions: [
        { id: "p1", value: "痛みが出たらすぐに中止" },
        { id: "p2", value: preset.precautions[1] ?? "" },
      ],
    };
    const swappedOrderItem: PresetTargetItem = {
      ...updates,
      precautions: [
        { id: "p1", value: preset.precautions[1] ?? "" },
        { id: "p2", value: preset.precautions[0] ?? "" },
      ],
    };

    expect(isItemMatchingPreset(changedTextItem, preset)).toBeFalsy();
    expect(isItemMatchingPreset(swappedOrderItem, preset)).toBeFalsy();
  });
});

describe("isItemUnchangedFromPreset", () => {
  const preset = createSamplePreset({
    description: "**足を肩幅に開き**、ゆっくり膝を曲げます。",
    precautions: ["痛みが出たら**中止**", "**息を止めずに**行う"],
  });
  const updates = buildItemUpdatesFromPreset(preset);
  /** 太字の記号がなかった頃のプリセットを読み込んだカード */
  const plainItem: PresetTargetItem = {
    ...updates,
    description: "足を肩幅に開き、ゆっくり膝を曲げます。",
    precautions: [
      { id: "p1", value: "痛みが出たら中止" },
      { id: "p2", value: "息を止めずに行う" },
    ],
  };

  it("今のプリセットのままなら true を返す", () => {
    expect(isItemUnchangedFromPreset(updates, preset)).toBeTruthy();
  });

  it("太字の記号がなかった頃のプリセットのままでも true を返す", () => {
    expect(isItemMatchingPreset(plainItem, preset)).toBeFalsy();
    expect(isItemUnchangedFromPreset(plainItem, preset)).toBeTruthy();
  });

  it("利用者が自分で太字を付けたカードや、文章を変えたカードでは false を返す", () => {
    const boldEditedItem = {
      ...plainItem,
      description: "足を肩幅に開き、**ゆっくり**膝を曲げます。",
    };
    const textEditedItem = { ...plainItem, description: "膝を曲げます。" };

    expect(isItemUnchangedFromPreset(boldEditedItem, preset)).toBeFalsy();
    expect(isItemUnchangedFromPreset(textEditedItem, preset)).toBeFalsy();
  });
});

describe("buildItemUpdatesFromPreset", () => {
  it("全フィールドを正しく構築し、呼び出しごとに一意な注意点IDを採番する", () => {
    const preset = createSamplePreset();

    const first = buildItemUpdatesFromPreset(preset);
    const second = buildItemUpdatesFromPreset(preset);

    expect(first.title).toBe(preset.title);
    expect(first.description).toBe(preset.description);
    expect(first.dosages).toEqual(preset.dosages);
    expect(first.precautions.map((p) => p.value)).toEqual(preset.precautions);

    const allIds = [
      ...first.precautions.map((p) => p.id),
      ...second.precautions.map((p) => p.id),
    ];
    expect(allIds.every((id) => id.length > 0)).toBeTruthy();
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it("返された dosages を変更しても元の preset.dosages を汚染しない", () => {
    const preset = createSamplePreset();
    const updates = buildItemUpdatesFromPreset(preset);

    updates.dosages.reps = "99";
    updates.dosages.sets = "9";
    updates.dosages.frequency = "毎週";

    expect(preset.dosages).toEqual({
      reps: "10",
      sets: "2",
      frequency: "1日2回",
    });
  });
});

describe("getSamplePresetForLabel", () => {
  /** 回数が数字だけの標準テキスト（「10」） */
  const COUNT_IMAGE_ID = "sample_lying_01";
  /** 秒数で書いた標準テキスト（「1回20秒」） */
  const SECONDS_IMAGE_ID = "sample_lying_23";

  it("既定のラベル「回数」では、標準テキストをそのまま返す", () => {
    expect(getSamplePresetForLabel(COUNT_IMAGE_ID, LABELS.reps)).toBe(
      getSampleExercisePreset(COUNT_IMAGE_ID)
    );
  });

  it("既定以外のラベルでは、数字だけの回数に単位を付け、ほかの内容は変えない", () => {
    const preset = getSampleExercisePreset(COUNT_IMAGE_ID);

    expect(preset?.dosages.reps).toBe("10");
    expect(getSamplePresetForLabel(COUNT_IMAGE_ID, "秒数")).toEqual({
      ...preset,
      dosages: { ...preset?.dosages, reps: "10回" },
    });
  });

  it("単位のある値は、既定以外のラベルでも変えない", () => {
    const preset = getSampleExercisePreset(SECONDS_IMAGE_ID);

    expect(preset?.dosages.reps).toMatch(/秒$/);
    expect(getSamplePresetForLabel(SECONDS_IMAGE_ID, "秒数")).toEqual(preset);
  });

  it("取り込み画像では undefined を返す", () => {
    expect(getSamplePresetForLabel("imported-image", "秒数")).toBeUndefined();
  });
});

describe("resolveImageAssignment", () => {
  const CURRENT_IMAGE_ID = "sample_lying_01";
  const NEXT_IMAGE_ID = "sample_lying_02";

  /** 実在するサンプル画像の標準テキストを取得する */
  function getPreset(imageId: string): SampleExercisePreset {
    const preset = getSampleExercisePreset(imageId);
    if (preset === undefined) throw new Error(`プリセットがない: ${imageId}`);
    return preset;
  }

  /** 太字の記号がなかった頃（v1.10.3 以前）の標準テキストを読み込んだ内容を作る */
  function buildPlainPresetFields(preset: SampleExercisePreset) {
    return {
      ...buildItemUpdatesFromPreset(preset),
      description: parseBoldMarkup(preset.description).text,
      precautions: preset.precautions.map((value, index) => ({
        id: `p${index}`,
        value: parseBoldMarkup(value).text,
      })),
    };
  }

  const currentPreset = getPreset(CURRENT_IMAGE_ID);
  const nextPreset = getPreset(NEXT_IMAGE_ID);

  /** 注意点の ID は採番のたびに変わるため、文言だけを比べる */
  const nextImageAndPreset = {
    imageSource: NEXT_IMAGE_ID,
    title: nextPreset.title,
    description: nextPreset.description,
    dosages: nextPreset.dosages,
    precautions: nextPreset.precautions.map((value) => ({
      id: expect.any(String) as string,
      value,
    })),
  };

  const uneditedItem = { ...createTargetItem(), imageSource: "" };
  const editedItem = {
    ...createTargetItem({ title: "自分で書いた運動" }),
    imageSource: CURRENT_IMAGE_ID,
  };
  const currentPresetItem = {
    ...buildItemUpdatesFromPreset(currentPreset),
    imageSource: CURRENT_IMAGE_ID,
  };

  it.each([
    { label: "未編集", item: uneditedItem },
    { label: "編集済み", item: editedItem },
  ])(
    "標準テキストがない取り込み画像では、$labelのカードでも画像だけを反映する",
    ({ item }) => {
      expect(
        resolveImageAssignment(item, "imported-image", LABELS.reps)
      ).toEqual({
        updates: { imageSource: "imported-image" },
        shouldOfferPreset: false,
      });
    }
  );

  it.each([
    { label: "編集済み", item: editedItem },
    { label: "標準テキストのまま", item: currentPresetItem },
  ])(
    "同じサンプル画像を設定し直しても、$labelのカードには何もしない",
    ({ item }) => {
      expect(
        resolveImageAssignment(item, CURRENT_IMAGE_ID, LABELS.reps)
      ).toEqual({
        updates: undefined,
        shouldOfferPreset: false,
      });
    }
  );

  it.each([
    { label: "未編集", item: uneditedItem },
    {
      label: "未編集で同じサンプル画像が入った",
      item: { ...uneditedItem, imageSource: NEXT_IMAGE_ID },
    },
    {
      label: "前のサンプル画像の標準テキストのままの",
      item: currentPresetItem,
    },
  ])("$labelカードには、画像と標準テキストを反映する", ({ item }) => {
    expect(resolveImageAssignment(item, NEXT_IMAGE_ID, LABELS.reps)).toEqual({
      updates: nextImageAndPreset,
      shouldOfferPreset: false,
    });
  });

  it("前のサンプル画像の旧版（太字の記号なし）の標準テキストのままのカードにも、画像と標準テキストを反映する", () => {
    const item = {
      ...buildPlainPresetFields(currentPreset),
      imageSource: CURRENT_IMAGE_ID,
    };

    // 旧版の文章が今の標準テキストと違うこと（このケースの前提）
    expect(isItemMatchingPreset(item, currentPreset)).toBeFalsy();
    expect(resolveImageAssignment(item, NEXT_IMAGE_ID, LABELS.reps)).toEqual({
      updates: nextImageAndPreset,
      shouldOfferPreset: false,
    });
  });

  describe("標準テキストと文章が違う、公式テンプレートのカード（以前の文章も含む）", () => {
    const variants = [
      ...TEMPLATE_EXERCISE_VARIANTS,
      ...PAST_TEMPLATE_EXERCISE_VARIANTS,
    ].map((variant) => [variant.title, variant.imageId, variant] as const);
    /** カードの画像とは別のサンプル画像 */
    const getOtherImageId = (imageId: string) =>
      imageId === NEXT_IMAGE_ID ? CURRENT_IMAGE_ID : NEXT_IMAGE_ID;

    it.each(variants)(
      "%s（%s）のままなら、画像と標準テキストを反映する（太字の記号がない旧版も含む）",
      (_title, imageSource, variant) => {
        const imageId = getOtherImageId(imageSource);

        for (const fields of [
          buildItemUpdatesFromPreset(variant),
          buildPlainPresetFields(variant),
        ]) {
          const result = resolveImageAssignment(
            { ...fields, imageSource },
            imageId,
            LABELS.reps
          );

          expect(result.updates).toMatchObject({
            imageSource: imageId,
            title: getPreset(imageId).title,
            description: getPreset(imageId).description,
            dosages: getPreset(imageId).dosages,
          });
          expect(result.shouldOfferPreset).toBeFalsy();
        }
      }
    );

    it.each(variants)(
      "%s（%s）の用量だけでも変えていれば、文章を上書きしない",
      (_title, imageSource, variant) => {
        const imageId = getOtherImageId(imageSource);
        const item = {
          ...buildItemUpdatesFromPreset(variant),
          dosages: { ...variant.dosages, reps: "99" },
          imageSource,
        };

        expect(resolveImageAssignment(item, imageId, LABELS.reps)).toEqual({
          updates: { imageSource: imageId },
          shouldOfferPreset: true,
        });
      }
    );
  });

  describe("回数欄のラベルを「秒数」に変えた指導箋", () => {
    /** 回数を「10回」の形にした標準テキスト */
    const getPresetWithUnit = (imageId: string) => {
      const preset = getPreset(imageId);
      return {
        ...preset,
        dosages: { ...preset.dosages, reps: `${preset.dosages.reps}回` },
      };
    };
    const itemWithUnit = {
      ...buildItemUpdatesFromPreset(getPresetWithUnit(CURRENT_IMAGE_ID)),
      imageSource: CURRENT_IMAGE_ID,
    };

    it.each([
      { label: "未編集", item: uneditedItem },
      {
        label: "ラベルを変える前に標準テキストを入れた",
        item: currentPresetItem,
      },
      { label: "ラベルを変えた後に標準テキストを入れた", item: itemWithUnit },
      // 差し替え先と同じ画像のカードは、差し替えにならないため除く
      ...PAST_TEMPLATE_EXERCISE_VARIANTS.filter(
        ({ imageId }) => imageId !== NEXT_IMAGE_ID
      ).map((variant) => ({
        label: `以前の公式テンプレートの「${variant.title}」の`,
        item: {
          ...buildItemUpdatesFromPreset(variant),
          imageSource: variant.imageId,
        },
      })),
    ])(
      "$labelカードには、回数を秒数と読み違えないよう単位を付けて反映する",
      ({ item }) => {
        expect(resolveImageAssignment(item, NEXT_IMAGE_ID, "秒数")).toEqual({
          updates: {
            ...nextImageAndPreset,
            dosages: getPresetWithUnit(NEXT_IMAGE_ID).dosages,
          },
          shouldOfferPreset: false,
        });
      }
    );

    it("既定のラベルの指導箋で「10回」と書いたカードは、編集済みとして文章を守る", () => {
      expect(
        resolveImageAssignment(itemWithUnit, NEXT_IMAGE_ID, LABELS.reps)
      ).toEqual({
        updates: { imageSource: NEXT_IMAGE_ID },
        shouldOfferPreset: true,
      });
    });
  });

  it("編集済みのカードは文章を上書きせず、標準テキストの適用を案内する", () => {
    expect(
      resolveImageAssignment(editedItem, NEXT_IMAGE_ID, LABELS.reps)
    ).toEqual({
      updates: { imageSource: NEXT_IMAGE_ID },
      shouldOfferPreset: true,
    });
  });

  it("内容が新しい標準テキストの旧版（太字の記号なし）と同じなら、違うとみなして案内する", () => {
    const item = {
      ...buildPlainPresetFields(nextPreset),
      imageSource: "imported-image",
    };

    expect(resolveImageAssignment(item, NEXT_IMAGE_ID, LABELS.reps)).toEqual({
      updates: { imageSource: NEXT_IMAGE_ID },
      shouldOfferPreset: true,
    });
  });

  it("編集済みでも内容が新しい標準テキストと同じなら、案内しない", () => {
    const item = {
      ...buildItemUpdatesFromPreset(nextPreset),
      imageSource: "imported-image",
    };

    expect(resolveImageAssignment(item, NEXT_IMAGE_ID, LABELS.reps)).toEqual({
      updates: { imageSource: NEXT_IMAGE_ID },
      shouldOfferPreset: false,
    });
  });
});
