/**
 * jsdom に AnimationEvent を定義するセットアップ
 *
 * react-dom は読み込み時に一度だけ `"AnimationEvent" in window` を確かめ、
 * 無ければ空の div の style が持つベンダープレフィックス付きプロパティから
 * 購読するイベント名を決める。jsdom 28 以降は `WebkitAnimation` を持つため
 * `webkitAnimationEnd` を購読してしまい、`fireEvent.animationEnd` が届かない。
 * 実際のブラウザと同じく AnimationEvent を用意して `animationend` を購読させる。
 *
 * react-dom より先に評価される必要があるため、setupFiles の先頭に置き、
 * 他のモジュールを import しない。
 */

/** AnimationEvent の最小実装（jsdom には存在しない） */
class AnimationEventPolyfill extends Event {
  readonly animationName: string;
  readonly elapsedTime: number;
  readonly pseudoElement: string;

  constructor(type: string, init: AnimationEventInit = {}) {
    super(type, init);
    this.animationName = init.animationName ?? "";
    this.elapsedTime = init.elapsedTime ?? 0;
    this.pseudoElement = init.pseudoElement ?? "";
  }
}

if (!("AnimationEvent" in window)) {
  Object.defineProperty(window, "AnimationEvent", {
    value: AnimationEventPolyfill,
    configurable: true,
    writable: true,
  });
}
