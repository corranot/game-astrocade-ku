# Usage: python3 sheet.py <out dir> : joins the shots of one audit into sheet.jpg (half size) for review
import sys, os
from PIL import Image
d = sys.argv[1]; fs = sorted(f for f in os.listdir(d) if f[:2].isdigit() and f.endswith('.jpg'))
ims = [Image.open(os.path.join(d, f)) for f in fs]; w, h = ims[0].size
s = Image.new('RGB', (w * len(ims), h)); [s.paste(im, (i * w, 0)) for i, im in enumerate(ims)]
s.resize((w * len(ims) // 2, h // 2)).save(os.path.join(d, 'sheet.jpg'), quality=80)
