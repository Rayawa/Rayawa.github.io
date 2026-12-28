"""Create the local Noto SC fonts for the site. Run from the repository root."""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

src = Path(sys.argv[1])
dest = Path("static/vendor/chinese-fonts")
dest.mkdir(parents=True, exist_ok=True)
body = set()
display = set()
chinese = re.compile(r"[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff01-\uff60]")

class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.heading = None

    def handle_starttag(self, tag, attrs):
        classes = set(dict(attrs).get("class", "").split())
        if tag in ("title", "h1", "h2", "h3", "h4", "summary") or classes.intersection(
            {"piano-section-label", "books-column-header", "pillar-name"}
        ):
            self.heading = tag
        for name, value in attrs:
            if name in ('alt','placeholder','title','aria-label','data-caption','data-close','data-open','data-pause','data-play'):
                self.handle_data(value or "")

    def handle_endtag(self, tag):
        if tag == self.heading:
            self.heading = None

    def handle_data(self, data):
        chars = chinese.findall(data)
        body.update(chars)
        if self.heading:
            display.update(chars)

for pattern in ('*.html', 'life/*.html', 'projects/*.html'):
    for page in Path('.').glob(pattern):
        Text().feed(page.read_text())
viewer = Path("static/resources/astrapluscar/room.html")
Text().feed(viewer.read_text().split("</head>", 1)[0])
for js in list(Path('static/js').glob('*.js'))+[Path('static/resources/openharmony/README.md')]:
    body.update(chinese.findall(js.read_text()))
body.update(chinese.findall("，。？！《》〈〉（）【】、；：～％"))
display.update(chinese.findall("，。？！《》〈〉（）【】、；：～％"))

def build(name, chars, file, weight=None):
    font = TTFont(src / (name + ".ttf"), recalcTimestamp=False)
    options = subset.Options()
    options.hinting=False
    options.layout_features=['kern','locl','ccmp','palt','halt']
    options.name_IDs=[0,1,2,3,4,5,6,13,14,16,17,25,256]
    sub=subset.Subsetter(options)
    sub.populate(text="".join(sorted(chars)))
    sub.subset(font)
    if weight:
        font = instantiateVariableFont(font, {"wght": weight}, inplace=True)
    font.flavor="woff2"
    font.save(dest/file)
    missing=chars.difference(map(chr,font.getBestCmap()))
    print(file,len(chars),'glyphs', (dest/file).stat().st_size, "bytes", "missing", ''.join(sorted(missing)))

build("NotoSerifSC",display,"display-sc.woff2",600)
build("NotoSansSC",body,"text-sc.woff2")
