"""Ekran görüntülerini yan yana dizer: python test/kolaj.py cikti.png a.png b.png ..."""
import sys
from PIL import Image

resimler = [Image.open(f).convert("RGB") for f in sys.argv[2:]]
g = Image.new("RGB", (sum(r.width + 10 for r in resimler), max(r.height for r in resimler)), "#fff")
x = 0
for r in resimler:
    g.paste(r, (x, 0))
    x += r.width + 10
g.save(sys.argv[1])
