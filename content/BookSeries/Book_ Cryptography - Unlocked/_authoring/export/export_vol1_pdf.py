"""Export Cryptography: Unlocked, Volume 1 to a printable, publishable PDF.

Front matter follows the series specification (Specification and details/Series_Name_Tagline.html and Cover_Design.html):
  page 1  cover art from the specification (resources/image_2115895505_3.jpg)
  page 2  title page: series name, volume number and name, subtitle, tagline, authors, reader level
  page 3  contents
Then every book page in reading order, rendered by the shared renderer in
Cryptography/_authoring/export/export_book1.py, with bookmarks for each section.

Usage:  python -I export_vol1_pdf.py
Output: ../../export/Cryptography-Unlocked_Vol1_The-Foundations_print.pdf
"""
import sys, re, html
from pathlib import Path

HERE = Path(__file__).resolve().parent
VOL = HERE.parents[1]                     # .../Book_ Cryptography - Unlocked
DEV_EXPORT = VOL.parent / "Cryptography" / "_authoring" / "export"
sys.path.insert(0, str(DEV_EXPORT))
import export_book1 as ex                 # shared renderer (Chrome/Edge print, figure capture)

BOOK = VOL / "book1"
OUT = VOL / "export"
COVER_IMG = VOL / "Specification and details" / "resources" / "image_2115895505_3.jpg"
ORDER = ["index", "preface", "how-to-use"] + [f"ch{n:02d}" for n in range(1, 16)] + ["glossary", "references", "answers", "closing"]

# Title-page wording taken from the specification
SERIES = "Cryptography: Unlocked"
VOLUME = "Volume 1"
VOL_NAME = "The Foundations"
SUBTITLE = "From Secret Codes to Digital Trust"
TAGLINE = "From First Principles to the Future of Digital Security"
AUTHORS = ["Vivek Kumar Singh", "Mayank Raj Jaiswal", "Chanchal Goyal"]
READER = "Beginner · General readers"
FRONT_PAGES = 3

ex.BOOK = BOOK
ex.TITLE = SERIES
ex.SERIES = f"{SERIES} · {VOLUME} · {VOL_NAME}"

FRONT_LABEL = {"index": "Contents of Volume 1", "preface": "Preface and introduction", "how-to-use": "How to use this book",
               "glossary": "Glossary and key terminology", "references": "References and further reading",
               "answers": "Answers, hints and solutions", "closing": "Index and closing section"}

COVER_CSS = """@page{size:A4;margin:0}
html,body{margin:0;padding:0;font-family:Georgia,'Times New Roman',serif;color:#1a1a1a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;box-sizing:border-box;overflow:hidden;page-break-after:always;position:relative}
.cover img{width:210mm;height:297mm;object-fit:cover;display:block}
.title{background:#fbf8f0;padding:30mm 24mm 22mm;display:flex;flex-direction:column;justify-content:space-between}
.series{font:600 11pt Arial,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#4a4a4a;text-align:center;margin:0}
.rule{width:28mm;height:2px;background:#c8901a;margin:8mm auto}
.name{font:800 40pt/1.05 Arial,sans-serif;color:#0b1a33;text-align:center;margin:0}
.volume{font:800 13pt Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#8a5e08;text-align:center;margin:12mm 0 3mm}
.volname{font:700 26pt Arial,sans-serif;color:#0b1a33;text-align:center;margin:0}
.subtitle{font:italic 16pt Georgia,serif;color:#333;text-align:center;margin:6mm 0 0}
.tagline{font:400 11pt Arial,sans-serif;color:#555;text-align:center;margin:3mm 0 0}
.authors{text-align:center;font:600 13pt Arial,sans-serif;color:#0b1a33;margin:0}
.authors div{margin:2mm 0}
.reader{display:inline-block;border:1.5px solid #c8901a;color:#8a5e08;font:700 10pt Arial,sans-serif;letter-spacing:.08em;padding:2.5mm 6mm;border-radius:99px;margin:0 auto}
.foot{text-align:center;font:9pt Arial,sans-serif;color:#777;margin:0}
.toc{padding:24mm 24mm}
.toc h2{font:800 22pt Arial,sans-serif;color:#0b1a33;margin:0 0 10mm}
table{width:100%;border-collapse:collapse;font:11pt Arial,sans-serif}
td{padding:2.2mm 1mm;border-bottom:1px solid #ddd;vertical-align:top}
td:first-child{width:30mm;font-weight:700;color:#8a5e08}
td:last-child{text-align:right;width:14mm;color:#555}
"""


def build_front(titles_rows):
    cover_uri = COVER_IMG.as_uri()
    cover = f"<div class='page cover'><img src='{cover_uri}' alt='Cryptography: Unlocked, Volume 1: The Foundations'></div>"
    title = f"""<div class='page title'>
      <p class='series'>{html.escape(SERIES)}</p>
      <div><div class='rule'></div></div>
      <div>
        <p class='volume'>{html.escape(VOLUME)}</p>
        <p class='volname'>{html.escape(VOL_NAME)}</p>
        <p class='subtitle'>{html.escape(SUBTITLE)}</p>
        <p class='tagline'>{html.escape(TAGLINE)}</p>
      </div>
      <div class='authors'>{''.join(f'<div>{html.escape(a)}</div>' for a in AUTHORS)}</div>
      <div style='text-align:center'><span class='reader'>{html.escape(READER)}</span></div>
      <p class='foot'>First edition · Manuscript for review</p>
    </div>"""
    rows = "".join(f"<tr><td>{html.escape(n)}</td><td>{html.escape(t)}</td><td>{pg}</td></tr>" for n, t, pg in titles_rows)
    toc = f"<div class='page toc'><h2>Contents</h2><table>{rows}</table></div>"
    return f"<html><head><meta charset='utf-8'><style>{COVER_CSS}</style></head><body>{cover}{title}{toc}</body></html>"


def title_of(cid):
    if cid in FRONT_LABEL:
        return "Front" if cid in ("index", "preface", "how-to-use") else "Back", FRONT_LABEL[cid]
    soup = ex.BeautifulSoup((BOOK / f"{cid}.html").read_text(encoding="utf8"), "html.parser")
    h1 = soup.select_one("main h1")
    num = f"Chapter {int(cid[2:])}" if cid.startswith("ch") else cid
    return num, (h1.get_text(" ", strip=True) if h1 else cid)


def build_book(br, chapter_pdfs, titles, outfile, workdir):
    from pypdf import PdfReader, PdfWriter
    counts = [len(PdfReader(str(p)).pages) for p in chapter_pdfs]
    rows, start = [], FRONT_PAGES + 1
    for (num, title), c in zip(titles, counts):
        rows.append((num, title, start)); start += c
    ctx = br.new_context(); page = ctx.new_page()
    page.goto(COVER_IMG.as_uri())  # ensure file access works for the image
    page.set_content(build_front(rows), wait_until="load")
    page.wait_for_timeout(400)
    front_pdf = workdir / "front.pdf"
    page.pdf(path=str(front_pdf), format="A4", print_background=True, prefer_css_page_size=True)
    ctx.close()
    w = PdfWriter()
    for p in [front_pdf] + chapter_pdfs:
        for pg in PdfReader(str(p)).pages:
            w.add_page(pg)
    for (num, title, pg) in rows:
        w.add_outline_item(title=f"{num} · {title}", pagenum=pg - 1)
    w.add_metadata({"/Title": f"{SERIES}, {VOLUME}: {VOL_NAME}", "/Author": ", ".join(AUTHORS), "/Subject": SUBTITLE})
    with open(outfile, "wb") as f:
        w.write(f)
    return sum(counts) + len(PdfReader(str(front_pdf)).pages)


def main():
    cids = [c for c in ORDER if (BOOK / f"{c}.html").exists()]
    missing = [c for c in ORDER if c not in cids]
    if missing:
        print("WARNING: not yet written, skipped:", ", ".join(missing))
    OUT.mkdir(parents=True, exist_ok=True)
    work = OUT / "_work"; work.mkdir(parents=True, exist_ok=True)
    from playwright.sync_api import sync_playwright
    pdfs, titles = [], []
    with sync_playwright() as p:
        br = ex.launch(p)
        for cid in cids:
            print("rendering", cid, flush=True)
            pdf, _pngs = ex.render_chapter(br, cid, work)
            pdfs.append(pdf); titles.append(title_of(cid))
        out = OUT / "Cryptography-Unlocked_Vol1_The-Foundations_print.pdf"
        pages = build_book(br, pdfs, titles, out, work)
        br.close()
    print(f"done: {len(cids)} source pages, PDF pages={pages}, output {out}")


if __name__ == "__main__":
    main()
