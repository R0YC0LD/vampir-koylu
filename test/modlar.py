"""Bir oyun modunu baştan sona rasgele seçimlerle oynatır. Kullanım: modlar.py <mod adı> <kişi>"""
import os
import random
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

KOK = Path(__file__).resolve().parent
AD, N = sys.argv[1], int(sys.argv[2])
PORT = 5300 + sum(map(ord, AD)) % 90
ADRES = f"http://localhost:{PORT}/"
CIKTI = KOK / "cikti"
CIKTI.mkdir(exist_ok=True)
sunucu = subprocess.Popen(["node", str(KOK / "yerel.mjs")], stdout=subprocess.DEVNULL, env={**os.environ, "PORT": str(PORT), "HIZLI": "1"})
hatalar, gorulen = set(), []
SEC = """() => {
  const l = (s) => [...document.querySelectorAll(s)], r = (d) => d[Math.floor(Math.random() * d.length)];
  if (document.querySelector('.gece')) { if (!document.querySelector('.kart[aria-pressed=true]')) r(l('.kart'))?.click(); }
  else if (document.querySelector('.tartisma')) l('.dip button').find((b) => /Oylamaya/.test(b.textContent) && !b.disabled)?.click();
  else if (document.querySelector('.oylama .ikili')) {
    if (document.querySelector('.aday[aria-pressed=true]')) l('.ikili button').find((b) => /Oyumu/.test(b.textContent) && !b.disabled)?.click();
    else l('.aday')[0]?.click();
  }
  return [document.querySelector('#ekran > section')?.className, document.querySelector('.olay strong')?.textContent,
          document.documentElement.scrollWidth - innerWidth];
}"""
try:
    for _ in range(60):
        try:
            urllib.request.urlopen(ADRES)
            break
        except OSError:
            time.sleep(.25)
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge")

        def ac(yol):
            s = t.new_context(viewport={"width": 360, "height": 740}, is_mobile=True, has_touch=True, locale="tr-TR").new_page()
            s.on("pageerror", lambda h: hatalar.add(str(h)))
            s.on("console", lambda m: hatalar.add(m.text) if m.type == "error" else None)
            s.goto(ADRES + yol)
            return s

        cek = lambda s, ad, tam=False: s.screenshot(path=str(CIKTI / f"mod-{AD.replace(' ', '-')}-{ad}.png"), full_page=tam)
        ilk = ac("?kisi=1")
        ilk.click("text=Yeni oda aç")
        kod = ilk.text_content(".odakodu")
        s = [ilk] + [ac(f"?kisi={i}#{kod}") for i in range(2, N + 1)]
        ilk.wait_for_function(f"document.querySelectorAll('.kisiler li').length === {N}")
        ilk.click("summary:has-text('Oyun modu')")
        ilk.click(f".mod:has-text('{AD}')")
        ilk.wait_for_selector(f".secili:text-is('{AD}')")
        ilk.wait_for_selector(".denge", timeout=20000)
        cek(ilk, "lobi", True)
        ilk.click("text=Oyunu başlat")
        for x in s:
            x.wait_for_selector(".rol")
        roller = [x.locator(".bohca .acik").evaluate("(e) => [...e.children].map((c) => c.textContent).filter(Boolean).join(' | ')") for x in s]
        ilk.wait_for_timeout(1000)
        for ad in sorted({r.split(" | ")[0] for r in roller}):
            x = s[next(i for i, r in enumerate(roller) if r.startswith(ad))]
            k = x.locator(".rol .bohca").bounding_box() if x.locator(".rol .bohca").count() else None
            if k:
                x.mouse.move(k["x"] + 50, k["y"] + 50)
                x.mouse.down()
                cek(x, "rol-" + ad)
                x.mouse.up()
        print("\n".join(roller))
        bas = time.time()
        while time.time() - bas < 420:
            haller = [x.evaluate(SEC) for x in s]
            faz, olay, _ = haller[0]
            hatalar.update(f"{f}: {k}px taşma" for f, _, k in haller if k > 0)
            if not gorulen or gorulen[-1] != (faz, olay):
                gorulen.append((faz, olay))
                if olay or (faz or "").startswith("haber"):
                    ilk.wait_for_timeout(1500)
                    cek(ilk, f"{len(gorulen):02d}-{faz.split()[-1]}")
            if faz == "bitti":
                break
            time.sleep(.4)
        assert gorulen[-1][0] == "bitti", gorulen
        ilk.wait_for_timeout(5000)
        cek(ilk, "bitti", True)
        print(AD, "bitti:", ilk.text_content(".final h1"), "| olaylar:", [o for _, o in gorulen if o])
        print(ilk.locator(".defter").inner_text())
        t.close()
finally:
    sunucu.kill()
    print("hatalar:", sorted(hatalar))
