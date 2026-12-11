from qcw_og import EN, K, SOFT, render

OUT = "og.png"
NAME = ["締付けトルク", "計算機"]
SUBTITLE = ["ねじと強度区分から、", "推奨トルクと軸力の範囲を求める"]
CHIPS = [["VDI 2230", "ISO 898-1", "JIS B 1083"], ["推奨トルク / 軸力", "トルク表"]]
FIG_W = 400
LAB = {"F": "軸力", "M": "トルク", "lo": "μ 最小", "hi": "μ 最大"}
if EN:
    OUT = "og-en.png"
    NAME = ["Bolt Tightening", "Torque", "Calculator"]
    SUBTITLE = ["Recommended torque and clamp force", "range from thread and property class"]
    CHIPS = [["VDI 2230", "ISO 898-1", "JIS B 1083"], ["Torque / Clamp force", "Torque table"]]
    LAB = {"F": "Clamp force", "M": "Torque", "lo": "μ min", "hi": "μ max"}


def figure(d, font):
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


render(OUT, NAME, SUBTITLE, CHIPS, figure)
