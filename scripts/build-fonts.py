"""Cuts the game's two fonts into small web files:
    uv run --with fonttools --with brotli python scripts/build-fonts.py

The whole Korean font is 8 MB. Every character the game itself writes goes into one small file; the
rest of the font (names and messages players type) is cut into slices that a browser downloads only
when a character from one appears. Nothing breaks if new game text is added without running this
again: its characters just come from a slice. The .ttf files stay as the source and for the videos.
Writes assets/fonts/*.woff2 and fonts.css.
"""
import glob
import os
from fontTools import subset
from fontTools.ttLib import TTFont

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SOURCES = ["index.html", "coop.html", *sorted(glob.glob("*.js") + glob.glob("src/**/*.js", recursive=True))]
text = {ord(ch) for name in SOURCES for ch in open(name, encoding="utf-8").read()}
latin = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100))

def common(code):
    """The 2,350 everyday syllables (KS X 1001) come first, so rare ones never travel with them."""
    try:
        return 0xB0 <= chr(code).encode("euc_kr")[0] <= 0xC8
    except UnicodeEncodeError:
        return False

def ranges(codes):
    out, codes = [], sorted(codes)
    for code in codes:
        if out and out[-1][1] == code - 1:
            out[-1][1] = code
        else:
            out.append([code, code])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)

def cut(source, codes, target):
    options = subset.Options(flavor="woff2", layout_features=["*"], notdef_outline=True)
    font = subset.load_font(source, options)
    tool = subset.Subsetter(options)
    tool.populate(unicodes=codes)
    tool.subset(font)
    subset.save_font(font, target, options)
    return os.path.getsize(target)

def face(family, target, codes=None):
    limit = f" unicode-range: {ranges(codes)};" if codes else ""
    return f'@font-face {{ font-family: "{family}"; src: url("{target}") format("woff2"); font-display: swap;{limit} }}\n'

for old in glob.glob("assets/fonts/*.woff2"):
    os.remove(old)
css = "/* Written by scripts/build-fonts.py. */\n"
bungee = "assets/fonts/Bungee-Regular.ttf"
cut(bungee, set(TTFont(bungee).getBestCmap()), "assets/fonts/bungee.woff2")
css += face("Bungee", "assets/fonts/bungee.woff2")

gowun = "assets/fonts/GowunBatang-Regular.ttf"
have = set(TTFont(gowun).getBestCmap())
core = have & (text | latin)
rest = sorted(have - core, key=lambda code: (not common(code), code))
everyday = [code for code in rest if common(code)]
rare = [code for code in rest if not common(code)]
slices = [everyday[i:i + 240] for i in range(0, len(everyday), 240)] + [rare[i:i + 900] for i in range(0, len(rare), 900)]
sizes = [cut(gowun, core, "assets/fonts/gowun-game.woff2")]
css += face("Gowun Batang", "assets/fonts/gowun-game.woff2", core)
for n, codes in enumerate(slices, 1):
    target = f"assets/fonts/gowun-{n:02}.woff2"
    sizes.append(cut(gowun, codes, target))
    css += face("Gowun Batang", target, codes)
assert core.union(*slices) == have, "every character of the font is in one of the files"
open("fonts.css", "w", encoding="utf-8").write(css)
print(f"game text {len(core)} characters {sizes[0] // 1024} KB, {len(slices)} slices {min(sizes[1:]) // 1024}-{max(sizes[1:]) // 1024} KB, all {sum(sizes) // 1024} KB")
