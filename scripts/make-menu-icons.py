"""为右键皮肤菜单生成小尺寸缩略图。

壳图本身是 380x379 的透明 PNG；按桌宠实际布局把木鱼合成进去，
再缩到 64x64，供 Electron 原生菜单在高 DPI 下使用。
"""

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SKIN_DIR = ROOT / "src" / "renderer" / "assets" / "skins"
FISH = ROOT / "src" / "renderer" / "assets" / "muyu.png"
OUT_DIR = ROOT / "src" / "renderer" / "assets" / "menu"
SIZE = 64

# 与 index.html 中 .case / .fish 的布局比例一致：
# 壳宽 188px，木鱼宽 102px、相对壳顶 48px。
FISH_W = 102
FISH_TOP = 48


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    fish = Image.open(FISH).convert("RGBA")

    for case_path in sorted(SKIN_DIR.glob("*.png")):
        case = Image.open(case_path).convert("RGBA")
        canvas = case.copy()

        fish_h = round(fish.height * FISH_W / fish.width)
        fish_resized = fish.resize((FISH_W, fish_h), Image.Resampling.LANCZOS)
        x = (case.width - FISH_W) // 2
        y = round(FISH_TOP * case.width / 380)
        canvas.alpha_composite(fish_resized, (x, y))

        thumb = canvas.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
        thumb.save(OUT_DIR / case_path.name, optimize=True)

    print(f"generated {len(list(OUT_DIR.glob('*.png')))} menu icons -> {OUT_DIR}")


if __name__ == "__main__":
    main()
