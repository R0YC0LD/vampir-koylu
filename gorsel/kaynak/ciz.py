"""Yazma kalıbı görsellerini çizer: köy sahnesinin katmanları, kenar suyu, bohça, simge, rol portreleri."""
import math
import random
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

CIKTI = Path(__file__).resolve().parent.parent
G, Y = 1080, 1240
ISIKLI = []


def yaprak(x, y, boy, en, aci, dolgu, damar=None):
    d = f"M0 0C{en} {-boy*.3} {en*.8} {-boy*.8} 0 {-boy}C{-en*.8} {-boy*.8} {-en} {-boy*.3} 0 0Z"
    s = f'<g transform="translate({x:.1f} {y:.1f}) rotate({aci:.1f})"><path d="{d}" fill="{dolgu}"/>'
    if damar:
        s += f'<path d="M0 {-boy*.08}V{-boy*.86}" stroke="{damar}" stroke-width="{max(1.6, en*.16):.1f}"/>'
    return s + "</g>"


def cicek(x, y, b, ana, vurgu, bez):
    s = f'<path d="M{x} {y}q{b*.16} {b*.6} 0 {b*1.15}" stroke="{ana}" stroke-width="{b*.09:.1f}" fill="none"/>'
    s += yaprak(x + b*.05, y + b*.85, b*.55, b*.16, 58, ana) + yaprak(x + b*.05, y + b, b*.55, b*.16, -58, ana)
    s += "".join(yaprak(x, y, b*.5, b*.2, a, vurgu) for a in (-72, -36, 0, 36, 72))
    return s + f'<circle cx="{x}" cy="{y}" r="{b*.13:.1f}" fill="{bez}" stroke="{ana}" stroke-width="{b*.07:.1f}"/>'


def kavak(x, y, boy, ana, bez):
    en = boy * .13
    s = f'<path d="M{x} {y+20}V{y-boy*.3}" stroke="{ana}" stroke-width="9"/>' + yaprak(x, y - boy*.1, boy*.9, en, 0, ana)
    for i in range(7):
        t = y - boy*(.2 + i*.095)
        w = en * .5 * math.sin(math.pi * (.2 + i*.095))
        s += f'<path d="M{x-w} {t-10}L{x} {t}L{x+w} {t-10}" stroke="{bez}" stroke-width="3.4" fill="none"/>'
    return s


def ev(x, y, g, yk, ana, vurgu, bez, isik=()):
    """Taş zemin kat, cumbalı ahşap üst kat, kiremit çatı."""
    a = yk * .42
    ust = y - a
    c = g * .07
    s = f'<path d="M{x} {y+60}V{ust}H{x+g}V{y+60}Z" fill="{ana}"/>'
    r = random.Random(int(x * 7 + y))
    for sat in range(int(a // 17)):
        kx = x + 9 + (sat % 2) * 12
        while kx < x + g - 22:
            if not (x + g*.38 < kx + 9 < x + g*.68):
                s += f'<path d="M{kx:.0f} {y-6-sat*17:.0f}h{r.randint(11, 17)}" stroke="{bez}" stroke-width="3" stroke-linecap="round"/>'
            kx += 27
    kg = g * .2
    s += f'<path d="M{x+g*.42} {y+60}V{y-a*.55}a{kg/2} {kg/2} 0 0 1 {kg} 0V{y+60}Z" fill="{bez}"/>'
    s += f'<path d="M{x+g*.42+7} {y+60}V{y-a*.55}a{kg/2-7} {kg/2-7} 0 0 1 {kg-14} 0V{y+60}Z" fill="{vurgu}"/>'
    t = y - yk
    s += f'<rect x="{x-c}" y="{t}" width="{g+2*c}" height="{ust-t}" fill="{bez}"/>'
    s += f'<rect x="{x-c+3}" y="{t+3}" width="{g+2*c-6}" height="{ust-t-6}" fill="none" stroke="{ana}" stroke-width="6"/>'
    n = 3 if g > 130 else 2
    for i in range(n):
        ara = (g + 2*c) / n
        px = x - c + ara*(i + .5)
        pw, ph = ara*.46, (ust - t)*.6
        py = t + (ust - t)*.2
        s += f'<rect x="{px-pw/2:.1f}" y="{py:.1f}" width="{pw:.1f}" height="{ph:.1f}" fill="{vurgu if i in isik else ana}"/>'
        s += f'<path d="M{px:.1f} {py+3:.1f}v{ph-6:.1f}M{px-pw/2+3:.1f} {py+ph*.45:.1f}h{pw-6:.1f}" stroke="{bez}" stroke-width="3"/>'
        if i in isik:
            ISIKLI.append([round(px - pw/2 + 3), round(py + 3), round(pw - 6), round(ph - 6)])
        if i:
            s += f'<path d="M{px-ara/2:.1f} {t+4}V{ust-4}" stroke="{ana}" stroke-width="4"/>'
    s += f'<path d="M{x-c} {ust}l{c} 16M{x+g+c} {ust}l{-c} 16" stroke="{ana}" stroke-width="6"/>'
    h = yk * .3
    s += f'<path d="M{x-c-16} {t+2}L{x+g*.24} {t-h}H{x+g*.76}L{x+g+c+16} {t+2}Z" fill="{vurgu}"/>'
    for i in range(1, 4):
        o = i / 4
        sol, sag = x + g*.24 - (g*.24 + c + 16)*o, x + g*.76 + (g*.24 + c + 16)*o
        s += f'<path d="M{sol+9:.1f} {t-h+h*o:.1f}H{sag-9:.1f}" stroke="{bez}" stroke-width="3" stroke-dasharray="15 7"/>'
    s += f'<rect x="{x+g*.62}" y="{t-h-24}" width="17" height="30" fill="{ana}"/>'
    return s


def yarasa(x, y, b, renk):
    return (f'<path transform="translate({x} {y}) scale({b/100})" fill="{renk}" d="M0-12C4-22 7-25 9-31L15-22'
            'C36-44 68-46 100-28C84-22 78-10 78 4C66-6 54-4 47 8C38-2 24 0 16 12L0 32L-16 12C-24 0-38-2-47 8'
            'C-54-4-66-6-78 4C-78-10-84-22-100-28C-68-46-36-44-15-22L-9-31C-7-25-4-22 0-12Z"/>')


def tepe(noktalar, dolgu):
    d = f"M{noktalar[0][0]} {noktalar[0][1]}"
    for (x0, y0), (x1, y1) in zip(noktalar, noktalar[1:]):
        o = (x0 + x1) / 2
        d += f"C{o} {y0} {o} {y1} {x1} {y1}"
    return f'<path d="{d}V{Y+40}H-40Z" fill="{dolgu}"/>'


def yukseklik(noktalar, x):
    for (x0, y0), (x1, y1) in zip(noktalar, noktalar[1:]):
        if x0 <= x <= x1:
            t = (x - x0) / (x1 - x0)
            return y0 + (y1 - y0) * (3*t*t - 2*t*t*t)
    return noktalar[-1][1]


def katman(icerik, bez=None):
    zemin = f'<rect width="{G}" height="{Y}" fill="{bez}"/>' if bez else ""
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{G}" height="{Y}" viewBox="0 0 {G} {Y}" fill="none">
<filter id="k" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="4"/>
<feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G" result="m"/>
<feTurbulence type="fractalNoise" baseFrequency=".9 .5" numOctaves="2" seed="9"/>
<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 .86" result="n"/><feComposite in="m" in2="n" operator="out"/></filter>
{zemin}<g filter="url(#k)">{icerik}</g></svg>'''


AY = (770, 300, 150)


def gok(bez, ana, vurgu):
    a = []
    for sat in range(8):
        for sut in range(8):
            x, y = 50 + sut*160 + (sat % 2)*80, 50 + sat*92
            if math.hypot(x-AY[0], y-AY[1]) < 235 or math.hypot(x-340, y-300) < 170:
                continue
            a.append(cicek(x, y, 30, ana, vurgu, bez))
    return katman("".join(a), bez)


def ay(bez, ana, vurgu):
    v = [f'<circle cx="{AY[0]}" cy="{AY[1]}" r="{AY[2]}" fill="{vurgu}"/>']
    for i in range(24):
        v.append(yaprak(AY[0] + math.sin(i*math.pi/12)*166, AY[1] - math.cos(i*math.pi/12)*166, 34, 9, i*15, ana))
    for k, (yy, w) in enumerate([(-84, 80), (-44, 168), (0, 210), (44, 180), (86, 96)]):
        v.append(f'<path d="M{AY[0]-w/2+(k%2)*22} {AY[1]+yy}q{w/4} -16 {w/2} 0t{w/2} 0" stroke="{bez}" stroke-width="5" fill="none" stroke-dasharray="60 12"/>')
    return katman("".join(v))


def koy(bez, ana, vurgu):
    a = []
    arka = [(-40, 760), (240, 650), (520, 745), (820, 640), (1120, 730)]
    a.append(tepe(arka, ana))
    for sat in range(5):
        for i in range(29):
            x = i*40 + (sat % 2)*20 - 10
            a.append(yaprak(x, yukseklik(arka, max(-39, min(1119, x))) + 48 + sat*34, 20, 5, (-1)**i*24, bez))
    for x, b in [(60, 250), (112, 200), (985, 270), (1040, 215), (530, 180)]:
        a.append(kavak(x, yukseklik(arka, x) + 30, b, ana, bez))

    orta = [(-40, 905), (300, 860), (640, 925), (1120, 850)]
    a.append(tepe(orta, bez))
    mx = 460
    a.append(f'<path d="M{mx-15} 905V560h-9v-15h9V430L{mx} 368L{mx+15} 430V545h9v15h-9V905Z" fill="{ana}"/>')
    a.append(f'<path d="M{mx-9} 575h18M{mx-9} 640h18M{mx-9} 705h18M{mx-9} 770h18" stroke="{bez}" stroke-width="4"/>')
    for x, y, g, yk, isik in [(150, 880, 128, 172, ()), (300, 878, 122, 150, (1,)), (705, 912, 150, 184, (0,)), (880, 880, 134, 164, ())]:
        a.append(ev(x, y, g, yk, ana, vurgu, bez, isik))

    on = [(-40, 1010), (260, 1060), (600, 985), (860, 1040), (1120, 985)]
    a.append(tepe(on, ana))
    for x, b in [(545, 235), (605, 178)]:
        a.append(kavak(x, yukseklik(on, x) + 25, b, ana, bez))
    for x, g, yk, isik in [(40, 196, 236, (1,)), (330, 158, 204, ()), (738, 214, 250, (2,))]:
        a.append(ev(x, yukseklik(on, x + g/2) + 12, g, yk, ana, vurgu, bez, isik))
    for sat in range(4):
        for i in range(24):
            x = i*48 + (sat % 2)*24
            y = 1112 + sat*40
            a.append(yaprak(x, y, 26, 7, 28, bez) + yaprak(x, y, 26, 7, -28, vurgu if (i + sat) % 3 == 0 else bez))
    return katman("".join(a))


def kenarsuyu(ana, vurgu, bez):
    s = f'<path d="M0 5H120M0 75H120" stroke="{ana}" stroke-width="4"/>'
    s += f'<path d="M0 40C20 12 40 12 60 40S100 68 120 40" stroke="{ana}" stroke-width="4" fill="none"/>'
    s += "".join(yaprak(30, 56, 26, 9, x, vurgu) for x in (-40, 0, 40)) + "".join(yaprak(90, 24, 26, 9, x, vurgu) for x in (140, 180, 220))
    s += yaprak(56, 34, 20, 6, 20, ana) + yaprak(4, 46, 20, 6, 160, ana) + yaprak(116, 46, 20, 6, 200, ana)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" width="120" height="80" fill="none">{s}</svg>'


def bohca(ana, vurgu, bez):
    s = f'<path d="M22 118C22 78 54 58 80 58S138 78 138 118C138 142 118 150 80 150S22 142 22 118Z" fill="{ana}"/>'
    s += f'<path d="M80 62C52 46 40 28 28 12C52 16 72 34 80 56C88 34 108 16 132 12C120 28 108 46 80 62Z" fill="{ana}"/>'
    s += f'<path d="M62 50Q80 70 98 50L102 68Q80 82 58 68Z" fill="{vurgu}"/>'
    for x, y in [(50, 98), (80, 92), (110, 98), (64, 122), (96, 122), (38, 126), (122, 126)]:
        s += "".join(yaprak(x, y, 10, 4, t, bez) for t in (0, 72, 144, 216, 288))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" fill="none">{s}</svg>'


def simge(bez, ana, vurgu):
    s = "".join(yaprak(256 + math.sin(i*math.pi/8)*150, 256 - math.cos(i*math.pi/8)*150, 60, 17, i*22.5, ana) for i in range(16))
    s += f'<circle cx="256" cy="256" r="136" fill="{vurgu}"/>' + yarasa(256, 262, 112, bez)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" fill="none"><rect width="512" height="512" fill="{bez}"/>{s}</svg>'


GUNDUZ = ("#D9DED2", "#26302B", "#8C2F55")
GECE = ("#1B211F", "#3A433F", "#555D55")


def main():
    (CIKTI / "kenarsuyu.svg").write_text(kenarsuyu("#26302B", "#8C2F55", "#D9DED2"), encoding="utf8")
    (CIKTI / "bohca-gunduz.svg").write_text(bohca(*GUNDUZ[1:], GUNDUZ[0]), encoding="utf8")
    (CIKTI / "bohca-gece.svg").write_text(bohca("#6F776E", "#858B80", "#262D2A"), encoding="utf8")
    rozet = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">{yarasa(48, 48, 46, "#fff")}</svg>'
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge")
        s = t.new_page()

        def bas(kaynak, ad, g, y, saydam=False):
            s.set_viewport_size({"width": g, "height": y})
            s.set_content(f"<style>*{{margin:0}}svg{{display:block;width:{g}px;height:{y}px}}</style>{kaynak}")
            s.screenshot(path=str(CIKTI / ad), omit_background=saydam)

        for ad, renk in (("gunduz", GUNDUZ), ("gece", GECE)):
            ISIKLI.clear()
            bas(gok(*renk), f"gok-{ad}.png", G, Y)
            bas(ay(*renk), f"ay-{ad}.png", G, Y, True)
            bas(koy(*renk), f"koy-{ad}.png", G, Y, True)
        for b in (192, 512):
            bas(simge(*GUNDUZ), f"simge-{b}.png", b, b)
        bas(rozet, "rozet.png", 96, 96, True)
        t.close()
    from PIL import Image
    for ad in ("gunduz", "gece"):
        for k in ("gok", "ay", "koy"):
            r = Image.open(CIKTI / f"{k}-{ad}.png")
            if k == "ay":
                r = r.crop((560, 90, 980, 510))
            r.save(CIKTI / f"{k}-{ad}.webp", quality=70, alpha_quality=45, method=6)
            (CIKTI / f"{k}-{ad}.png").unlink()
    portreler()
    simgeler()
    motifler()
    print("ışıklı pencereler:", ISIKLI)


def portreler():
    """roller-asil.png altı portrelik tek tabakadır. Kumaş dokusu atılır, üç renk oyunun paletine çekilir."""
    from PIL import Image
    t = Image.open(Path(__file__).parent / "roller-asil.png").convert("RGB")
    g, y = t.size
    sutun, satir = (0, .319, .661, 1), (0, .503, 1)
    for i, ad in enumerate(("vampir", "koylu", "hekim", "falci", "avci", "deli")):
        sx, sy = i % 3, i // 3
        portre(ad, t.crop((int(sutun[sx]*g), int(satir[sy]*y), int(sutun[sx+1]*g), int(satir[sy+1]*y))))
    t = Image.open(Path(__file__).parent / "yeni-roller-asil.png").convert("RGB")
    for i, ad in enumerate(("usak", "cilingir", "pehlivan", "gulyabani", "hasim", "sevda")):
        # Hasmın karesine yandaki sevdalının yazması taşıyor.
        portre(ad, t.crop((i % 3 * 512, i // 3 * 512, i % 3 * 512 + (478 if ad == "hasim" else 512), i // 3 * 512 + 512)))
    portre("muhtar", Image.open(Path(__file__).parent / "muhtar-asil.png").convert("RGB").resize((512, 512), Image.LANCZOS))


def paylar(k):
    """Her pikselde bez, ceviz ve kökboyanın payı."""
    import numpy as np
    from PIL import ImageFilter
    p = np.asarray(k.filter(ImageFilter.GaussianBlur(1.2))).astype(float)
    renk = np.array([[int(c[j:j+2], 16) for j in (1, 3, 5)] for c in ("#D0CDBE", "#26302B", "#7D2F49")], float)
    uzak = np.stack([((p - c)**2).sum(-1) for c in renk], -1)
    pay = np.exp(-(uzak - uzak.min(-1, keepdims=True)) / 900)
    return pay / pay.sum(-1, keepdims=True)


def motifler():
    """motifler-asil.png 4x3 olay, hüküm ve lakap motifleri. Bezi saydam, iki tonda basılır."""
    import numpy as np
    from PIL import Image, ImageOps
    t = Image.open(Path(__file__).parent / "motifler-asil.png").convert("RGB")
    g, y, k = t.width // 4, t.height // 3, 240
    for ton, (ana, vurgu) in (("gunduz", GUNDUZ[1:]), ("gece", ("#6F776E", "#858B80"))):
        tabaka = Image.new("RGBA", (4 * k, 3 * k))
        # Gece ekranlarında yalnızca beş olay motifi geçer.
        for i in range(12 if ton == "gunduz" else 5):
            sx, sy = i % 4, i // 4
            # Çınarın yaprakları testinin hücresine taşıyor.
            sol, sag = -28 * (i == 11), -28 * (i == 10)
            pay = paylar(t.crop((sx * g + sol, sy * y, sx * g + g + sag, sy * y + y)))
            murekkep = pay[..., 1:] / np.maximum(pay[..., 1:].sum(-1, keepdims=True), 1e-6)
            renk = np.array([[int(c[j:j+2], 16) for j in (1, 3, 5)] for c in (ana, vurgu)], float)
            alfa = (1 - pay[..., :1]) * 255
            r = Image.fromarray(np.concatenate([murekkep @ renk, alfa], -1).round().astype("uint8"), "RGBA")
            kutu = r.getchannel("A").point(lambda v: 255 if v > 90 else 0).getbbox()
            r = ImageOps.contain(r.crop(kutu), (k - 12, k - 12), Image.LANCZOS)
            tabaka.paste(r, (sx * k + (k - r.width) // 2, sy * k + (k - r.height) // 2))
        tabaka.save(CIKTI / f"motifler-{ton}.webp", quality=60, alpha_quality=60, method=6)


def portre(ad, k):
    import numpy as np
    from PIL import Image
    pay = paylar(k)
    for ton, palet in (("gunduz", GUNDUZ), ("gece", ("#262D2A", "#6F776E", "#858B80"))):
        hedef = np.array([[int(c[j:j+2], 16) for j in (1, 3, 5)] for c in palet], float)
        r = Image.fromarray((pay @ hedef).round().astype("uint8"))
        b = max(r.size)
        kare = Image.new("RGB", (b, b), palet[0])
        kare.paste(r, ((b - r.width) // 2, b - r.height))
        kare.resize((320, 320), Image.LANCZOS).save(CIKTI / f"rol-{ad}-{ton}.webp", quality=80, method=6)


def simgeler():
    """simgeler-asil.png 4x3 siyah baskıdır. Koyuluk saydamlığa çevrilir, rengi CSS verir."""
    from PIL import Image, ImageOps
    t = ImageOps.invert(Image.open(Path(__file__).parent / "simgeler-asil.png").convert("L"))
    t = t.point(lambda v: max(0, min(255, (v - 70) * 2)))
    g, y, k = t.width / 4, t.height / 3, 128
    tabaka = Image.new("L", (4 * k, 3 * k))
    for i in range(12):
        sx, sy = i % 4, i // 4
        s = t.crop((round(sx * g), round(sy * y), round((sx + 1) * g), round((sy + 1) * y)))
        s = ImageOps.contain(s.crop(s.getbbox()), (k - 8, k - 8), Image.LANCZOS)
        tabaka.paste(s, (sx * k + (k - s.width) // 2, sy * k + (k - s.height) // 2))
    r = Image.new("RGBA", tabaka.size, "#000")
    r.putalpha(tabaka)
    r.save(CIKTI / "simgeler.webp", lossless=True, method=6)


if __name__ == "__main__":
    sys.exit(main())
