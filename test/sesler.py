"""Her sesi çevrimdışı işler, tepe ve ortalama düzeyini yazar, dinlemek için cikti/ses-*.wav bırakır."""
import base64
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

KOK = Path(__file__).resolve().parent
sunucu = subprocess.Popen(["node", str(KOK / "yerel.mjs")], stdout=subprocess.PIPE, env={**os.environ, "PORT": "5190"})
SAHTE = """window.AudioContext = function () {
  const o = new OfflineAudioContext(2, 44100 * window.SURE, 44100);
  Object.defineProperty(o, 'state', { get: () => 'running' });
  return (window.o = o);
};"""
ISLE = """async (kod) => {
  const ses = await import('/js/ses.js?' + kod);
  ses.uyandir();
  // Ana ses 0'dan açılır, ölçüm açıldıktan sonra başlar.
  Object.defineProperty(o, 'currentTime', { get: () => 0.5 });
  eval(kod);
  const t = await o.startRendering();
  const v = t.getChannelData(0);
  let tepe = 0, kare = 0, kotu = 0;
  const pcm = new Int16Array(v.length);
  v.forEach((x, i) => { if (!Number.isFinite(x)) kotu++; tepe = Math.max(tepe, Math.abs(x)); kare += x * x; pcm[i] = Math.max(-1, Math.min(1, x)) * 32767; });
  let ikili = ''; const b = new Uint8Array(pcm.buffer);
  for (let i = 0; i < b.length; i += 8192) ikili += String.fromCharCode(...b.subarray(i, i + 8192));
  return [tepe, Math.sqrt(kare / v.length), kotu, btoa(ikili)];
}"""
try:
    for _ in range(60):
        try:
            urllib.request.urlopen("http://localhost:5190/")
            break
        except OSError:
            time.sleep(.25)
    import wave
    with sync_playwright() as p:
        t = p.chromium.launch(channel="msedge")
        bozuk = []
        for ad, kod, sure in (("dokun", "ses.dokun()", 1), ("kumas", "ses.kumas()", 2), ("muhur", "ses.muhur()", 2), ("tahta", "ses.tahta()", 1),
                              ("gece", "ses.geceCagrisi()", 4), ("can", "ses.can()", 4), ("huzur", "ses.huzur()", 5), ("kalp", "ses.kalp()", 2),
                              ("koy", "ses.ezgi('koy')", 6), ("vampir", "ses.ezgi('vampir')", 6), ("deli", "ses.ezgi('deli')", 5),
                              ("ortam-gece", "ses.ortamiAyarla('gece')", 6)):
            s = t.new_page()
            s.add_init_script(f"window.SURE = {sure};" + SAHTE)
            s.goto("http://localhost:5190/gizlilik.html")
            tepe, ort, kotu, ham = s.evaluate(ISLE, kod)
            print(f"{ad:12} tepe {tepe:.3f}  ortalama {ort:.4f}")
            if kotu or not 0.01 < tepe < 1:
                bozuk.append(ad)
            with wave.open(str(KOK / "cikti" / f"ses-{ad}.wav"), "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100); w.writeframes(base64.b64decode(ham))
            s.close()
        s = t.new_page(viewport={"width": 360, "height": 740})
        s.goto("http://localhost:5190/?kisi=3")
        s.wait_for_selector(".menu")
        s.evaluate("async () => (await import('/js/sahne.js')).sacil('vampir')")
        s.wait_for_timeout(2300)
        s.screenshot(path=str(KOK / "cikti" / "yarasalar.png"))
        s.click("text=Nasıl oynanır"); s.wait_for_selector(".nasil"); s.wait_for_timeout(700)
        s.reload(); s.wait_for_selector(".menu")
        s.goto("http://localhost:5190/?error=access_denied"); s.wait_for_selector(".giris")
        assert "Giriş tamamlanmadı" in s.text_content("#uyari") and "error" not in s.url
        t.close()
    print("bozuk:", bozuk)
    sys.exit(bool(bozuk))
finally:
    sunucu.kill()
