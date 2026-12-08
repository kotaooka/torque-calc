import math, pathlib, sys
from PIL import Image, ImageDraw, ImageFont

# ---- ツールごとに変えるところ ----
OUT = "og.png"
NAME = ["締付けトルク", "計算機"]
SUBTITLE = ["ねじと強度区分から、", "推奨トルクと軸力の範囲を求める"]
CHIPS = [["VDI 2230", "ISO 898-1", "JIS B 1083"], ["推奨トルク / 軸力", "トルク表"]]
FIG_W = 400
LAB = {"F": "軸力", "M": "トルク", "lo": "μ 最小", "hi": "μ 最大"}
EN = "--en" in sys.argv
if EN:
    sys.argv.remove("--en")
    OUT = "og-en.png"
    NAME = ["Bolt Tightening", "Torque", "Calculator"]
    SUBTITLE = ["Recommended torque and clamp force", "range from thread and property class"]
    CHIPS = [["VDI 2230", "ISO 898-1", "JIS B 1083"], ["Torque / Clamp force", "Torque table"]]
    LAB = {"F": "Clamp force", "M": "Torque", "lo": "μ min", "hi": "μ max"}


def figure(d, font):
    # 横軸はトルク、縦軸は軸力。摩擦の最小（急な線）と最大（緩い線）の間が軸力の帯。トルクの範囲で切った部分が軸力の範囲
    base, top = 360, 40
    s_hi, s_lo = 300 / FIG_W, 170 / FIG_W
    t1, t2 = 200, 270
    d.polygon([(0, base * K), (FIG_W * K, (base - s_hi * FIG_W) * K), (FIG_W * K, (base - s_lo * FIG_W) * K)], fill=(255, 255, 255, 30))
    d.polygon([(t1 * K, (base - s_hi * t1) * K), (t2 * K, (base - s_hi * t2) * K), (t2 * K, (base - s_lo * t2) * K), (t1 * K, (base - s_lo * t1) * K)], fill=(255, 255, 255, 80))
    for s in (s_hi, s_lo):
        d.line([(0, base * K), (FIG_W * K, (base - s * FIG_W) * K)], fill=(225, 235, 246), width=4 * K)
    for x in (t1, t2):
        for y in range(top + 16, base, 12):
            d.line([(x * K, y * K), (x * K, min(y + 6, base) * K)], fill=(255, 255, 255, 150), width=2 * K)
    d.line([(0, base * K), (FIG_W * K, base * K)], fill=(255, 255, 255, 90), width=2 * K)
    d.line([(0, top * K), (0, base * K)], fill=(255, 255, 255, 90), width=2 * K)
    lf = font("Regular", 20)
    d.text((14 * K, top * K), LAB["F"], font=lf, fill=SOFT, anchor="lt")
    d.text((FIG_W * K, (base + 16) * K), LAB["M"], font=lf, fill=SOFT, anchor="rt")
    d.text(((FIG_W - 4) * K, (base - s_hi * FIG_W - 14) * K), LAB["lo"], font=lf, fill=SOFT, anchor="rb")
    d.text(((FIG_W - 4) * K, (base - s_lo * FIG_W + (36 if EN else 14)) * K), LAB["hi"], font=lf, fill=SOFT, anchor="rt")


# ---- ここから下は QC Workbench の og 画像で共通（qc-workbench-new-tool の references/images.md） ----
REPO = pathlib.Path(__file__).resolve().parent.parent
FONT_DIRS = [pathlib.Path(sys.argv[1])] if len(sys.argv) > 1 else [pathlib.Path("C:/Windows/Fonts"), pathlib.Path.home() / ".fonts"]
FONT_FILES = {"Regular": ["BIZUDPGothic-Regular.ttf", "BIZ-UDGothicR.ttc"], "Bold": ["BIZUDPGothic-Bold.ttf", "BIZ-UDGothicB.ttc"]}
TOP, BOTTOM = (29, 92, 150), (26, 83, 136)
SOFT = (222, 232, 244)
K = 2
MARGIN, GAP = 72, 48


def font(weight, size):
    for d in FONT_DIRS:
        for name in FONT_FILES[weight]:
            path = d / name
            if not path.exists():
                continue
            for index in range(4):
                try:
                    f = ImageFont.truetype(str(path), size * K, index=index)
                except OSError:
                    break
                if f.getname()[0] == "BIZ UDPGothic":
                    return f
    sys.exit(f"BIZ UDPGothic（{weight}）が見つからない。フォントのフォルダを引数で指定する")


def main():
    W, H = 1200 * K, 630 * K
    im = Image.new("RGB", (W, H))
    g = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        g.line([(0, y), (W, y)], fill=tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3)))

    left = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(left)
    d.text((0, 0), "QC Workbench", font=font("Regular", 28), fill=SOFT)
    y = 44
    for line in NAME:
        d.text((-2 * K, y * K), line, font=font("Bold", 66), fill=(255, 255, 255))
        y += 80
    y += 16
    for line in SUBTITLE:
        d.text((0, y * K), line, font=font("Regular", 27), fill=SOFT)
        y += 42
    y += 26
    pf = font("Regular", 22)
    for row in CHIPS:
        x = 0
        for name in row:
            w = d.textlength(name, font=pf) + 40 * K
            d.rounded_rectangle([x, y * K, x + w, (y + 46) * K], radius=23 * K, fill=(255, 255, 255, 28), outline=(255, 255, 255, 110), width=2 * K)
            d.text((x + 20 * K, (y + 9) * K), name, font=pf, fill=(255, 255, 255))
            x += w + 12 * K
        y += 56

    right = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    figure(ImageDraw.Draw(right), font)

    lb, rb = left.getbbox(), right.getbbox()
    M = MARGIN * K
    lx, ly = M - lb[0], (H - (lb[3] - lb[1])) // 2 - lb[1]
    rx, ry = W - M - rb[2], (H - (rb[3] - rb[1])) // 2 - rb[1]
    assert lb[2] + lx + GAP * K <= rb[0] + rx, "左の文字と右の図が近すぎる"
    assert ly + lb[1] >= M // 2, "上下の余白が狭すぎる"
    im.paste(left, (lx, ly), left)
    im.paste(right, (rx, ry), right)
    im.resize((1200, 630), Image.LANCZOS).save(REPO / OUT, optimize=True)
    print(f"{OUT} を書き出した")


if __name__ == "__main__":
    main()
