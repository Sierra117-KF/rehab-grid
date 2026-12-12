// @vitest-environment node
/**
 * lib/constants/editor.ts のテスト
 */

import {
  ANIMATION_STAGGER_DELAY,
  getAnimationStaggerDelay,
  MAX_ANIMATION_STAGGER_INDEX,
} from "@rehab-grid/core/lib/constants";
import { describe, expect, it } from "vitest";

describe("getAnimationStaggerDelay", () => {
  it("上限インデックス以下ではインデックスに応じた遅延秒数を返す", () => {
    expect(getAnimationStaggerDelay(0)).toBe(0);
    expect(getAnimationStaggerDelay(1)).toBeCloseTo(ANIMATION_STAGGER_DELAY);
    expect(getAnimationStaggerDelay(MAX_ANIMATION_STAGGER_INDEX)).toBeCloseTo(
      MAX_ANIMATION_STAGGER_INDEX * ANIMATION_STAGGER_DELAY
    );
  });

  it("上限インデックスを超えた場合は最大遅延で頭打ちになる", () => {
    const maxDelay = MAX_ANIMATION_STAGGER_INDEX * ANIMATION_STAGGER_DELAY;

    expect(
      getAnimationStaggerDelay(MAX_ANIMATION_STAGGER_INDEX + 1)
    ).toBeCloseTo(maxDelay);
    expect(getAnimationStaggerDelay(81)).toBeCloseTo(maxDelay);
  });
});
