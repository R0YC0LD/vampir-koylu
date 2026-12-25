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
        ilk.wait_for_timeout(2400)
        cek(ilk, "02-kapi")
        for g_, y_ in ((360, 600), (768, 1024), (1280, 800)):
            ilk.set_viewport_size({"width": g_, "height": y_})
            cek(ilk, f"02-kapi-{g_}-{y_}")
        ilk.set_viewport_size(boy["viewport"])
        ilk.click("text=Nasıl oynanır")
        ilk.wait_for_timeout(260)
        cek(ilk, "02b-gecis")
        ilk.wait_for_selector(".nasil")
        ilk.wait_for_timeout(700)
        ilk.screenshot(path=str(CIKTI / f"{N}-02c-nasil.png"), full_page=True)
        ilk.go_back()
        ilk.click("text=Ses ve titreşim")
        ilk.click("[role=switch][aria-label='Titreşim']")
        ilk.wait_for_selector("[role=switch][aria-label='Titreşim'][aria-checked=false]")
        cek(ilk, "02d-ayarlar")
        ilk.click("text=Geri")
        ilk.fill(".kod", "zzzzz")
        ilk.click("button[type=submit]")
        ilk.wait_for_selector("#uyari:not([hidden])")
        ilk.click("text=Yeni oda aç")
        kod = ilk.text_content(".odakodu")
        s = [ilk] + [ac(f"?kisi={i}#{kod}") for i in range(2, N + 1)]
        for x in s[1:]:
            x.wait_for_selector(".lobi")
        ilk.wait_for_function(f"document.querySelectorAll('.kisiler li').length === {N}")
        cek(ilk, "03-lobi")
        cek(s[1], "04-lobi-katilan")
        ilk.click("summary:has-text('Roller')")
        if N >= 8:
            for ad in ("Avcı", "Deli", "Muhtar"):
                ilk.click(f"[role=switch][aria-label='{ad}']")
                ilk.wait_for_selector(f"[role=switch][aria-label='{ad}'][aria-checked=true]")
        ilk.wait_for_selector(".denge", timeout=20000)
        ilk.screenshot(path=str(CIKTI / f"{N}-03b-roller.png"), full_page=True)
        ilk.click("summary:has-text('Roller')")
        ilk.click("summary:has-text('Süreler')")
        ilk.select_option("select[aria-label='Oylama']", label="50 saniye")
        s[1].click("summary:has-text('Süreler')")
        s[1].wait_for_function("[...document.querySelectorAll('.kurallar dd')].some(x => x.textContent === '50 saniye')", timeout=8000)
        assert s[1].locator("select[aria-label='Oylama']").count() == 0
        ilk.screenshot(path=str(CIKTI / f"{N}-03c-kurallar.png"), full_page=True)
        for g_, y_ in ((768, 1024), (1280, 800)):
            ilk.set_viewport_size({"width": g_, "height": y_})
            cek(ilk, f"03d-lobi-{g_}")
        ilk.set_viewport_size(boy["viewport"])
        ilk.click("text=Oyunu başlat")
        for x in s:
            x.wait_for_selector(".rol")
        ilk.wait_for_timeout(1000)
        cek(ilk, "05-rol-kapali")
        rol = {}
        for x in s:
            k = x.locator(".bohca").bounding_box()
            x.mouse.move(k["x"] + 50, k["y"] + 50)
            x.mouse.down()
            rol[x] = x.locator(".bohca .acik strong").inner_text()
        vampir = [x for x in s if rol[x] == "Vampirsin"]
        bul = lambda ad: next((x for x in s if rol[x] == ad), None)
        hekim, falci, avci, deli, muhtar = map(bul, ("Hekimsin", "Falcısın", "Avcısın", "Delisin", "Muhtarsın"))
        sade = [x for x in s if rol[x] == "Köylüsün"]
        koylu = [x for x in s if x not in vampir + [hekim, falci]]
        assert hekim and falci and (N < 8 or (avci and deli and muhtar)), rol.values()
        assert len(vampir) == (N // 3 if N >= 8 else 1), rol.values()
        for x, ad in ((hekim, "hekim"), (falci, "falci"), (avci, "avci"), (deli, "deli"), (muhtar, "muhtar")):
            if x:
                cek(x, f"06b-rol-{ad}")
        cek(vampir[0], "06-rol-vampir")
        cek(sade[0], "07-rol-koylu")
        for x in s:
            x.mouse.up()
        assert not ilk.locator(".bohca .acik").is_visible()
        for x in s:
            x.wait_for_selector(".aksam", timeout=30000)
        cek(ilk, "08-aksam")
        for x in s:
            x.wait_for_selector(".gece", timeout=15000)
        kendi_adi = "async () => { const d = await (await import('/js/sunucu.js')).cagir('durum', {p_kod: localStorage.oda}); return d.oyuncular.find(o => o.id === d.ben.id).ad }"
        hedef = sade[1].evaluate(kendi_adi)
        kendi = vampir[0].evaluate(kendi_adi)
        for tur in (1, 2, 3):
            for x in s:
                x.wait_for_function(f"document.querySelector('.gece .ust')?.textContent.includes('Tur {tur}/3')", timeout=25000)
            for x, ad in [(v, hedef) for v in vampir] + [(hekim, kendi), (falci, kendi)]:
                x.locator(".kart", has=x.get_by_text(ad, exact=True)).click()
            for x in koylu:
                a, isl, b = x.text_content(".islem").split()
                sonuc = {"+": int(a) + int(b), "−": int(a) - int(b)}[isl]
                x.locator(".kart", has=x.locator(".no", has_text=str(sonuc)).filter(has_text=str(sonuc))).first.click()
            if tur == 2:
                cek(vampir[0], "09-gece-vampir")
                cek(koylu[0], "10-gece-koylu")
                cek(hekim, "10b-gece-hekim")
                cek(falci, "10c-gece-falci")
        for x in s:
            x.wait_for_selector(".haber", timeout=25000)
        ilk.wait_for_timeout(1600)
        cek(ilk, "11-sabah")
        assert hedef in ilk.text_content(".haber h1"), (hedef, ilk.text_content(".haber h1"))
        for x in s:
            x.wait_for_selector(".tartisma", timeout=20000)
        sag = [x for x in s if x.locator(".tartisma .bohca").count()]
        assert len(sag) == N - 1
        cek(sag[0], "12-tartisma")
        olu = next(x for x in s if x not in sag)
        olu.locator(".aday", has=olu.get_by_text(kendi, exact=True)).click()
        olu.wait_for_selector(".aday[aria-pressed=true]")
        cek(olu, "13-tartisma-elenen")
        falci.locator(".bohca").scroll_into_view_if_needed()
        k = falci.locator(".bohca").bounding_box()
        falci.mouse.move(k["x"] + 50, k["y"] + 20)
        falci.mouse.down()
        notu = falci.locator(".bohca .acik").inner_text()
        assert f"{kendi}: vampir" in notu, (kendi, notu, falci.evaluate("async () => (await (await import('/js/sunucu.js')).cagir('durum', {p_kod: localStorage.oda})).ben"))
        cek(falci, "12b-falci-notu")
        falci.mouse.up()
        for x in sag[: (N - 1) // 2 + 1]:
            x.click("text=Oylamaya geç")
        for x in s:
            x.wait_for_selector(".oylama", timeout=10000)
        for i, x in enumerate(sag):
            if x is vampir[0]:
                x.click("text=Boş oy")
                continue
            x.locator(".aday", has=x.get_by_text(kendi, exact=True)).click()
            if i == 0 or (i == 1 and sag[0] is vampir[0]):
                cek(x, "14-oylama")
            x.click("text=Oyumu ver")
            if i == 0 or (i == 1 and sag[0] is vampir[0]):
                x.wait_for_selector(".muhur")
                x.wait_for_timeout(700)
                cek(x, "14b-oylama-verildi")
        for x in s:
            x.wait_for_selector(".haber", timeout=10000)
        ilk.wait_for_timeout(900 + min(N * 260, 3600) + 1100)
        cek(ilk, "15-sonuc")
        assert "Rolü: Vampir" in ilk.text_content(".haber")
        if len(vampir) == 1:
            ilk.wait_for_selector(".bitti", timeout=20000)
            ilk.wait_for_timeout(2600)
            cek(ilk, "16-bitti")
            ilk.wait_for_timeout(3500)
            ilk.screenshot(path=str(CIKTI / f"{N}-16b-bitti-tam.png"), full_page=True)
            assert "Vampirlerin hedefi: " + hedef in ilk.text_content(".defter")
            assert olu.locator(".puanlar .benim strong").inner_text() == "4"
            ilk.click("text=Aynı kişilerle yeniden")
            ilk.wait_for_selector(".lobi")
            assert "puan" in ilk.text_content(".kisiler")
            cek(ilk, "17-lobi-puanli")
            olu.wait_for_selector(".lobi")
            olu.click("text=Odadan çık")
            olu.click("text=Karnem")
            olu.wait_for_selector(".lakaplar")
            olu.wait_for_timeout(700)
            olu.screenshot(path=str(CIKTI / f"{N}-18-karne.png"), full_page=True)
        else:
            ilk.wait_for_selector(".aksam", timeout=20000)
        t.close()
    print("tamam", N, "oyuncu,", len(vampir), "vampir")
finally:
    sunucu.kill()
    print("hatalar:", sorted(set(hatalar)))
