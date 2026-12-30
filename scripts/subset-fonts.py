#!/usr/bin/env python3
"""
Noto Sans JP フォントサブセット化スクリプト

使用方法:
  pip install fonttools brotli zopfli
  python scripts/subset-fonts.py

依存パッケージ:
  - fonttools: フォント操作ライブラリ
  - brotli: WOFF2圧縮（必須）
  - zopfli: WOFF圧縮最適化（オプション）
"""

import subprocess
import sys
from pathlib import Path


def subset_font(input_path: Path, output_path: Path, chars_file: Path, flavor: str = "woff2"):
    """
    フォントをサブセット化

    文字リストに含まれる文字のみを抽出してフォントサイズを削減する。
    
    Args:
        input_path: 入力フォントファイルのパス
        output_path: 出力フォントファイルのパス
        chars_file: 文字リストファイルのパス
        flavor: 出力形式 ("woff2", "woff", または None でTTF)
    """
    cmd = [
        sys.executable, "-m", "fontTools.subset",
        str(input_path),
        f"--text-file={chars_file}",  # 文字リストファイル
        f"--output-file={output_path}",
        "--layout-features=",   # レイアウト機能を全て削除（PDFでは不要）
        "--name-IDs=0,1,2,4,6",  # 必要最小限のフォント名のみ
        "--no-hinting",         # ヒンティング削除（サイズ削減）
        "--desubroutinize",     # サブルーチン展開（互換性向上）
        # 不要テーブルを積極的に削除
        "--drop-tables+=DSIG,GPOS,GDEF,GSUB,MATH,COLR,CPAL,SVG,MVAR,STAT,BASE",
        # 追加の最適化オプション
        "--notdef-outline",     # .notdefグリフのアウトラインを保持（互換性）
        "--recommended-glyphs", # .notdef, space, CR, NULLを含む
        "--ignore-missing-glyphs",  # 欠落グリフを無視（文字リストの文字が収録されたかは fonts.test.ts で確認）
        "--no-prune-unicode-ranges",  # unicodeRangesを維持（ブラウザ互換性）
    ]
    
    # WOFF2/WOFF形式で出力（大幅なサイズ削減）
    if flavor:
        cmd.append(f"--flavor={flavor}")

    print(f"  実行: {' '.join(cmd[:4])}...")
    result = subprocess.run(cmd, capture_output=True, text=True)

    if result.returncode != 0:
        print(f"  エラー: {result.stderr}")
        return False

    return True


def main():
    script_dir = Path(__file__).parent
    project_root = script_dir.parent
    fonts_dir = project_root / "packages" / "assets" / "fonts"
    originals_dir = fonts_dir / "originals"

    # 文字リストごとの出力（接尾辞・1ファイルあたりの目標サイズ KB）
    # chars.txt は画面にも使い最初の表示で先読みするため小さく保つ。chars-ext.txt は PDF 専用
    subsets = [
        (script_dir / "chars.txt", "", 500, 700),
        (script_dir / "chars-ext.txt", "-Ext", 700, 900),
    ]

    # 文字リストファイルの確認
    for chars_file, *_ in subsets:
        if not chars_file.exists():
            print(f"エラー: {chars_file} が存在しません")
            print("node scripts/generate_chars.mjs を実行してください")
            sys.exit(1)

    # 元フォントディレクトリの確認
    if not originals_dir.exists():
        print(f"エラー: {originals_dir} が存在しません")
        print("元フォントファイルを packages/assets/fonts/originals/ に配置してください")
        sys.exit(1)

    print("=" * 50)
    print("Noto Sans JP フォントサブセット化")
    print("=" * 50)
    print(f"出力形式: WOFF (Zlib圧縮)")

    all_success = True

    for chars_file, suffix, target_min, target_max in subsets:
        char_count = len(set(chars_file.read_text(encoding="utf-8")))
        print(f"\n文字リスト: {chars_file}（{char_count} 文字）")

        for weight in ("Regular", "Bold"):
            input_path = originals_dir / f"NotoSansJP-{weight}.ttf"
            output_path = fonts_dir / f"NotoSansJP{suffix}-{weight}.woff"

            if not input_path.exists():
                print(f"スキップ: {input_path} が見つかりません")
                continue

            print(f"\n処理中: {output_path.name}")
            input_size = input_path.stat().st_size / 1024 / 1024
            print(f"  入力サイズ: {input_size:.2f} MB")

            if not subset_font(input_path, output_path, chars_file, flavor="woff"):
                print(f"  失敗: {output_path.name} のサブセット化に失敗しました")
                sys.exit(1)

            output_size = output_path.stat().st_size / 1024
            print(f"  出力サイズ: {output_size:.2f} KB")

            if output_size > target_max:
                print(f"  ⚠️  警告: 目標サイズ（{target_max}KB）を超えています")
                all_success = False
            elif output_size < target_min:
                print(f"  ⚠️  注意: 目標サイズ（{target_min}KB）未満です（文字が不足している可能性）")
            else:
                print(f"  ✅ 目標範囲内 ({target_min}-{target_max}KB)")

    print("\n" + "=" * 50)
    if all_success:
        print("✅ 完了! 全てのフォントが目標サイズ内です")
    else:
        print("⚠️  完了（警告あり）")
        print("\n文字を削ると PDF で文字化けします。chars.txt を増やしたいときは、")
        print("PDF 専用の chars-ext.txt に入れられないかを先に検討してください")
    print("=" * 50)


if __name__ == "__main__":
    main()

