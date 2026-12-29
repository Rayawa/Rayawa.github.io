"""Generate the full site fonts and the smaller home and translation subsets."""
import argparse
import re
from html.parser import HTMLParser
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "static/vendor/chinese-fonts"
CHINESE = re.compile(r"[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff01-\uff60]")
PUNCTUATION = set("，。？！《》〈〉（）【】、；：～％")
HOME_TITLES = {"home-overview-title", "home-chapter-title", "pillar-name", "home-bridge-heading"}
POSTER_TITLES = {"pillar-num", "pillar-name", "home-bridge-num", "home-bridge-heading", "home-bridge-sub"}


class Text(HTMLParser):
    def __init__(self, home=False):
        super().__init__()
        self.home = home
        self.body = set()
        self.display = set()
        self.heading = None
        self.poster = set()
        self.poster_tag = None
        self.thanks = False

    def handle_starttag(self, tag, attrs):
        classes = set(dict(attrs).get("class", "").split())
        if classes & POSTER_TITLES:
            self.poster_tag = tag
        # Match the serif selectors in home.css and portfolio.css. Only the
        # credits page uses that typeface for its level-two headings.
        title = tag == "h1" or (self.thanks and tag == "h2")
        if (self.home and classes & HOME_TITLES) or (not self.home and (
            title or classes & {"piano-section-label", "books-column-header"}
        )):
            self.heading = tag
        for key, value in attrs:
            if key in ("alt", "placeholder", "title", "aria-label") or key.startswith("data-"):
                self.body.update(CHINESE.findall(value or ""))

    def handle_endtag(self, tag):
        if tag == self.heading:
            self.heading = None
        if tag == self.poster_tag:
            self.poster_tag = None

    def handle_data(self, data):
        chars = CHINESE.findall(data)
        self.body.update(chars)
        if self.heading:
            self.display.update(chars)
        if self.poster_tag:
            self.poster.update(CHINESE.sub("", data.strip()))

    def include(self, path):
        self.body.update(CHINESE.findall(path.read_text(encoding="utf-8")))


def collect():
    site, home, labels = Text(), Text(home=True), Text()
    for pattern in ("*.html", "life/*.html", "projects/*.html"):
        for page in ROOT.glob(pattern):
            site.thanks = page.name == "thanks.html"
            site.feed(page.read_text(encoding="utf-8"))
    viewer = ROOT / "static/resources/astrapluscar/room.html"
    site.feed(viewer.read_text(encoding="utf-8").split("</head>", 1)[0])
    for script in (ROOT / "static/js").glob("*.js"):
        site.include(script)
    site.include(ROOT / "static/resources/openharmony/README.md")

    # Translated pages still show names, occasional CJK titles and the language picker.
    for language in ("en", "fr"):
        for page in (ROOT / language).rglob("*.html"):
            # The handbook includes a full Chinese article in each locale.
            # Its stylesheet uses the same body font as the Chinese edition.
            if page.name != "Hi3861-readme.html":
                labels.feed(page.read_text(encoding="utf-8").split("</head>", 1)[1])
    home.feed((ROOT / "index.html").read_text(encoding="utf-8").split("</head>", 1)[1])
    for script in ("common.js", "index.js", "home.js", "work.js"):
        home.include(ROOT / "static/js" / script)

    return [
        ("text-sc.woff2", site.body | labels.body | PUNCTUATION, None),
        ("display-sc.woff2", site.display | PUNCTUATION, 600),
        ("home-text-sc.woff2", home.body | PUNCTUATION, None),
        ("home-display-sc.woff2", home.display, 600),
        ("labels-sc.woff2", labels.body, None),
        ("chapter-latin.woff2", home.poster | labels.poster, None),
    ]


def build(src, chars, path, weight):
    font = TTFont(src, recalcTimestamp=False)
    options = subset.Options()
    options.hinting = False
    options.layout_features = ["kern", "locl", "ccmp", "palt", "halt"]
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14, 16, 17, 25, 256]
    tool = subset.Subsetter(options)
    tool.populate(text="".join(sorted(chars)))
    tool.subset(font)
    if "wdth" in {axis.axisTag for axis in font["fvar"].axes}:
        instantiateVariableFont(font, {"wdth": 100}, inplace=True)
    if weight:
        instantiateVariableFont(font, {"wght": weight}, inplace=True)
    font.flavor = "woff2"
    font.save(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    run = parser.add_mutually_exclusive_group(required=True)
    run.add_argument("source", type=Path, nargs="?", help="folder containing the Noto Sans SC and Serif SC variable TTFs")
    run.add_argument("--poster", type=Path, help="rebuild the chapter numerals and Latin titles from Archivo[wdth,wght].ttf")
    run.add_argument("--check", action="store_true", help="only verify coverage of the checked-in subsets")
    args = parser.parse_args()
    failures = []
    for name, codes, weight in collect():
        file = DEST / name
        if name == "chapter-latin.woff2":
            file = DEST.parent / "archivo" / name
            if args.poster:
                build(args.poster, codes, file, weight)
        elif args.source:
            source = "NotoSerifSC.ttf" if weight else "NotoSansSC.ttf"
            build(args.source / source, codes, file, weight)
        if not file.exists():
            failures.append(f"Missing {name}")
            continue
        with TTFont(file) as font:
            missing = codes.difference(map(chr, font.getBestCmap()))
        print(name, len(codes), "characters", file.stat().st_size, "bytes", flush=True)
        if missing:
            failures.append(f"{name} missing {''.join(sorted(missing))}")
    if failures:
        raise SystemExit("\n".join(failures))
