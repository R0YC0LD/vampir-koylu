"""Ayrı telefon ekranlarında tam bir el oynatır, her fazın görüntüsünü alır."""
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

KOK = Path(__file__).resolve().parent
CIKTI = KOK / "cikti"
CIKTI.mkdir(exist_ok=True)
N = int(sys.argv[1]) if len(sys.argv) > 1 else 10
PORT = 5200 + N
ADRES = f"http://localhost:{PORT}/"

sunucu = subprocess.Popen(["node", str(KOK / "yerel.mjs")], stdout=subprocess.PIPE,
                          env={**os.environ, "PORT": str(PORT), "HIZLI": "1"})
hatalar = []
try:
    for _ in range(60):
        try:
            urllib.request.urlopen(ADRES)
            break
        except OSError:
            time.sleep(.25)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge")
        boy = {"viewport": {"width": 360, "height": 740}, "device_scale_factor": 1, "has_touch": True, "is_mobile": True, "locale": "tr-TR"}

        def ac(yol):
            s = t.new_context(**boy).new_page()
            s.on("pageerror", lambda h: hatalar.append(str(h)))
            s.on("console", lambda m: hatalar.append(m.text) if m.type == "error" else None)
            s.goto(ADRES + yol)
            return s

        def cek(s, ad):
            tasma = s.evaluate("document.documentElement.scrollWidth - innerWidth")
            if tasma > 0:
                hatalar.append(f"{ad}: {tasma}px yatay taşma")
            s.screenshot(path=str(CIKTI / f"{N}-{ad}.png"))

        g = ac("")
        g.wait_for_selector(".google")
        cek(g, "01-giris")
        ilk = ac("?kisi=1")
        ilk.wait_for_selector(".kod")
        cek(ilk, "02-kapi")
        ilk.fill(".kod", "zzzzz")
        ilk.click("text=Odaya katıl")
        ilk.wait_for_selector("#uyari:not([hidden])")
        ilk.click("text=Yeni oda aç")
        kod = ilk.text_content(".odakodu")
        s = [ilk] + [ac(f"?kisi={i}#{kod}") for i in range(2, N + 1)]
        for x in s[1:]:
            x.wait_for_selector(".lobi")
        ilk.wait_for_function(f"document.querySelectorAll('.kisiler li').length === {N}")
        cek(ilk, "03-lobi")
        cek(s[1], "04-lobi-katilan")
        ilk.click("text=Oyunu başlat")
        for x in s:
            x.wait_for_selector(".rol")
        cek(ilk, "05-rol-kapali")
        rol = {}
        for x in s:
            k = x.locator(".bohca").bounding_box()
            x.mouse.move(k["x"] + 50, k["y"] + 50)
            x.mouse.down()
            rol[x] = x.locator(".bohca .acik strong").inner_text()
        vampir = [x for x in s if rol[x] == "Vampirsin"]
        koylu = [x for x in s if rol[x] == "Köylüsün"]
        assert len(vampir) == 1 + max(N - 3, 0) // 6, rol.values()
        cek(vampir[0], "06-rol-vampir")
        cek(koylu[0], "07-rol-koylu")
        for x in s:
            x.mouse.up()
        assert not ilk.locator(".bohca .acik").is_visible()
        for x in s:
            x.wait_for_selector(".aksam", timeout=30000)
        cek(ilk, "08-aksam")
        for x in s:
            x.wait_for_selector(".gece", timeout=15000)
        kurban = koylu[1].evaluate("new URLSearchParams(location.search).get('kisi')")
        adlar = koylu[2].evaluate("[...document.querySelectorAll('.kart')].map(k => k.querySelector('.ad').textContent)")
        for tur in (1, 2, 3):
            for x in s:
                x.wait_for_function(f"document.querySelector('.gece .ust')?.textContent.includes('Tur {tur}/3')", timeout=25000)
            if tur == 1:
                hedef = vampir[0].evaluate("""ortak => [...document.querySelectorAll('.kart .ad')].map(a => a.textContent)[0]""")
                if len(vampir) > 1:
                    ortaklar = vampir[0].evaluate("async () => (await (await import('/js/sunucu.js')).cagir('durum', {p_kod: localStorage.oda})).ben.ortaklar.map(i => Number(i.slice(-3)))")
                    tum = vampir[0].evaluate("async () => (await (await import('/js/sunucu.js')).cagir('durum', {p_kod: localStorage.oda})).oyuncular")
                    yasak = {o["ad"] for o in tum if int(o["id"][-3:]) in ortaklar}
                    hedef = next(a for a in vampir[0].locator(".kart .ad").all_text_contents() if a not in yasak)
            for x in vampir:
                x.locator(".kart", has=x.get_by_text(hedef, exact=True)).click()
            for x in koylu:
                a, isl, b = x.text_content(".islem").split()
                sonuc = int(a) + int(b) if isl == "+" else int(a) - int(b)
                x.locator(".kart", has=x.locator(".no", has_text=str(sonuc)).filter(has_text=str(sonuc))).first.click()
            if tur == 2:
                cek(vampir[0], "09-gece-vampir")
                cek(koylu[0], "10-gece-koylu")
        for x in s:
            x.wait_for_selector(".haber", timeout=25000)
        cek(ilk, "11-sabah")
        assert hedef in ilk.text_content(".haber h1"), (hedef, ilk.text_content(".haber h1"))
        for x in s:
            x.wait_for_selector(".tartisma", timeout=20000)
        sag = [x for x in s if x.locator(".tartisma .bohca").count()]
        assert len(sag) == N - 1
        cek(sag[0], "12-tartisma")
        olu = next(x for x in s if x not in sag)
        cek(olu, "13-tartisma-elenen")
        for x in sag[: (N - 1) // 2 + 1]:
            x.click("text=Oylamaya geç")
        for x in s:
            x.wait_for_selector(".oylama", timeout=10000)
        kendi = vampir[0].evaluate("async () => { const d = await (await import('/js/sunucu.js')).cagir('durum', {p_kod: localStorage.oda}); return d.oyuncular.find(o => o.id === d.ben.id).ad }")
        for i, x in enumerate(sag):
            if x is vampir[0]:
                x.click("text=Boş oy")
                continue
            x.locator(".aday", has=x.get_by_text(kendi, exact=True)).click()
            if i == 0 or (i == 1 and sag[0] is vampir[0]):
                cek(x, "14-oylama")
            x.click("text=Oyumu ver")
        for x in s:
            x.wait_for_selector(".haber", timeout=10000)
        cek(ilk, "15-sonuc")
        assert "Vampirdi" in ilk.text_content(".haber")
        if len(vampir) == 1:
            ilk.wait_for_selector(".bitti", timeout=20000)
            cek(ilk, "16-bitti")
            ilk.click("text=Aynı kişilerle yeniden")
            ilk.wait_for_selector(".lobi")
        else:
            ilk.wait_for_selector(".aksam", timeout=20000)
        t.close()
    print("tamam", N, "oyuncu,", len(vampir), "vampir")
finally:
    sunucu.kill()
    print("hatalar:", sorted(set(hatalar)))
