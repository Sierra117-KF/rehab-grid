// @vitest-environment node
import { DEFAULT_ITEM_TITLE } from "@rehab-grid/core/lib/constants";
import {
  type EditorItem,
  type SampleExercisePreset,
} from "@rehab-grid/core/types";
import {
  buildItemUpdatesFromPreset,
  isItemMatchingPreset,
  isItemUnchangedFromPreset,
  isItemUnedited,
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
