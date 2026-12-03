# PROTOTYPE - NOT FOR PRODUCTION
# Glare and contrast check for Sunset Carnival screenshots (plan.md art budget): near-white glare (luma > 240) must stay
# under 4% of every gameplay frame, and the revived park must be at least +60 mean luma brighter than the derelict one.
# Usage: python3 glare_check.py <derelict.png> <revived.png> [more gameplay shots...]
import sys
from PIL import Image

def stats(path):
    im = Image.open(path).convert('L')
    px = list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata())
    return sum(px) / len(px), 100.0 * sum(1 for v in px if v > 240) / len(px)

derelict, revived, *rest = sys.argv[1:]
fails = 0
md, gd = stats(derelict); mr, gr = stats(revived)
print(f'derelict mean {md:.1f} glare {gd:.2f}%  |  revived mean {mr:.1f} glare {gr:.2f}%  |  dLum {mr - md:+.1f}')
if mr - md < 60: print('FAIL dLum below +60'); fails += 1
for p in [derelict, revived, *rest]:
    m, g = stats(p)
    if g >= 4.0: print(f'FAIL glare {g:.2f}% in {p}'); fails += 1
    else: print(f'ok   glare {g:.2f}% mean {m:.1f}  {p.split("/")[-1]}')
print('glare check: ' + ('all ok' if not fails else f'{fails} failed'))
sys.exit(1 if fails else 0)
