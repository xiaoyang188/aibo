#!/usr/bin/env python3
"""Build full-bleed 1920x600 hero banners: photo bg + Chinese copy, edge-to-edge."""
from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "apps/web/public/assets/mock"
W, H = 1920, 600

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\simhei.ttf",
]
FONT_PATH = next((p for p in FONT_CANDIDATES if os.path.exists(p)), None)


def load_font(size: int) -> ImageFont.ImageFont:
    if not FONT_PATH:
        return ImageFont.load_default()
    try:
        return ImageFont.truetype(FONT_PATH, size, index=0)
    except Exception:
        return ImageFont.load_default()


def cover_resize(im: Image.Image, tw: int, th: int) -> Image.Image:
    im = im.convert("RGB")
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale + 0.5), int(im.height * scale + 0.5)
    im = im.resize((nw, nh), Image.LANCZOS)
    left = max(0, (nw - tw) // 2)
    top = max(0, (nh - th) // 2)
    return im.crop((left, top, left + tw, top + th))


def crop_near_white(im: Image.Image, thr: int = 248) -> Image.Image:
    im = im.convert("RGB")
    px = im.load()
    w, h = im.size

    def row_white(y: int) -> bool:
        step = max(1, w // 100)
        return all(
            px[x, y][0] > thr and px[x, y][1] > thr and px[x, y][2] > thr
            for x in range(0, w, step)
        )

    def col_white(x: int) -> bool:
        step = max(1, h // 100)
        return all(
            px[x, y][0] > thr and px[x, y][1] > thr and px[x, y][2] > thr
            for y in range(0, h, step)
        )

    top = 0
    while top < h - 10 and row_white(top):
        top += 1
    bottom = h - 1
    while bottom > top + 10 and row_white(bottom):
        bottom -= 1
    left = 0
    while left < w - 10 and col_white(left):
        left += 1
    right = w - 1
    while right > left + 10 and col_white(right):
        right -= 1
    return im.crop((left, top, right + 1, bottom + 1))


def make_from_photo(bg: Path, title: str, lines: list[str], out: Path) -> None:
    canvas = cover_resize(Image.open(bg), W, H).convert("RGBA")
    # left readable wash
    wash = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(wash)
    span = int(W * 0.58)
    for x in range(span):
        a = int(200 * (1 - x / span) ** 1.1)
        d.line([(x, 0), (x, H)], fill=(255, 255, 255, a))
    canvas = Image.alpha_composite(canvas, wash)
    draw = ImageDraw.Draw(canvas)

    f_label = load_font(28)
    f_title = load_font(66)
    f_body = load_font(28)
    f_btn = load_font(26)
    f_tip = load_font(18)

    x0, y0 = 160, 150
    draw.text((x0, y0), "企业IT租赁服务", font=f_label, fill=(90, 90, 90, 255))
    draw.text((x0, y0 + 46), title, font=f_title, fill=(20, 20, 20, 255))
    yy = y0 + 132
    for line in lines:
        draw.text((x0, yy), line, font=f_body, fill=(80, 80, 80, 255))
        yy += 40

    btn_y = yy + 26
    bw, bh = 168, 50
    btn = "咨询详情"
    tw, _ = draw.textsize(btn, font=f_btn)
    draw.rectangle((x0, btn_y, x0 + bw, btn_y + bh), fill=(255, 103, 0, 255))
    draw.text((x0 + (bw - tw) // 2, btn_y + 11), btn, font=f_btn, fill=(255, 255, 255, 255))
    draw.text(
        (x0, btn_y + bh + 14),
        "温馨提示：仅面向合法企业租赁",
        font=f_tip,
        fill=(140, 140, 140, 255),
    )

    canvas.convert("RGB").save(out, quality=93, optimize=True)
    print("photo", out.name, out.stat().st_size)


def make_from_ai(ai: Path, out: Path) -> None:
    """Crop letterbox from AI banner then force 1920x600 cover."""
    cropped = crop_near_white(Image.open(ai))
    final = cover_resize(cropped, W, H)
    final.save(out, quality=93, optimize=True)
    print("ai", out.name, cropped.size, "->", final.size, out.stat().st_size)


def main() -> None:
    print("font:", FONT_PATH)
    DEST.mkdir(parents=True, exist_ok=True)

    # Prefer full-bleed photo compositions (always edge-to-edge)
    slides = [
        (
            DEST / "hero-fill-01.jpg",
            "免押金租赁·即租即用",
            ["笔记本、显示器、打印机按需租用", "全程运维，降低企业固定资产投入"],
            DEST / "hero-banner-01.png",
        ),
        (
            DEST / "hero-fill-02.jpg",
            "笔记本免押租赁",
            ["商务本、轻薄本按需配置", "一台起租，随用随换"],
            DEST / "hero-banner-02.png",
        ),
        (
            DEST / "hero-fill-03.jpg",
            "打印机免押租赁",
            ["复合机、标签机按印量结算", "含耗材配送上门维护"],
            DEST / "hero-banner-03.png",
        ),
        (
            DEST / "hero-fill-04.jpg",
            "台式机整机租赁",
            ["主机+显示器一站配置", "灵活租期，降低固定资产"],
            DEST / "hero-banner-04.png",
        ),
    ]

    for bg, title, lines, out in slides:
        if not bg.exists():
            raise SystemExit(f"missing {bg}")
        make_from_photo(bg, title, lines, out)

    # Also export AI crops as optional extras
    for i, name in enumerate(["hero-wide-01.png", "hero-wide-02.png", "hero-wide-03.png"], start=1):
        src = DEST / name
        if src.exists():
            make_from_ai(src, DEST / f"hero-ai-crop-0{i}.jpg")

    print("done")


if __name__ == "__main__":
    main()
