"""Book-style PDF for Cryptography: Unlocked, Volume 1 (review and publishing draft).

Layout follows a published reference book: cover, title page, copyright page, contents with
section headings and page numbers, roman-numbered front matter, arabic-numbered chapters and
back matter, running heads, page numbers, and a back-of-book index with page references.

Usage (project interpreter):
  content-factory\\.venv\\Scripts\\python.exe -I export_vol1_book.py
Output: ../../export/Cryptography-Unlocked_Vol1_The-Foundations_book.pdf
"""
import sys, re, io, html, json, os
from pathlib import Path
from bs4 import BeautifulSoup

HERE = Path(__file__).resolve().parent
VOL = HERE.parents[1]
DEV_EXPORT = VOL.parent / "Cryptography" / "_authoring" / "export"
sys.path.insert(0, str(DEV_EXPORT))
import export_book1 as ex  # shared Chrome/Edge printing helpers and print CSS

BOOK = VOL / "book1"
OUT = VOL / "export"
WORK = OUT / "_book_work"
COVER_IMG = VOL / "Specification and details" / "resources" / "image_2115895505_3.jpg"
MM = 2.83465
MARGIN_MM = 16
OUTFILE = OUT / ("Cryptography-Unlocked_Vol1_The-Foundations_printable.pdf" if os.environ.get("VOL1_COMPACT") == "1" else "Cryptography-Unlocked_Vol1_The-Foundations_book_v4.pdf")

SERIES = "Cryptography: Unlocked"
VOLUME = "Volume 1"
VOL_NAME = "The Foundations"
SUBTITLE = "From Secret Codes to Digital Trust"
TAGLINE = "From First Principles to the Future of Digital Security"
AUTHORS = ["Vivek Kumar Singh", "Mayank Raj Jaiswal", "Chanchal Goyal"]
READER = "Beginner · General readers"
SERIES_LABEL = "Cryptography Series"
TOPIC_STRIP = "CONCEPTS  |  MATHEMATICS  |  APPLICATIONS  |  SECURITY  |  OUTLOOK"
RUNNING_HEAD = "Cryptography: Unlocked · Volume 1"

FRONT_SRC = ["preface", "how-to-use"]                         # roman numbered
BODY_SRC = [f"ch{n:02d}" for n in range(1, 16)]               # arabic, chapters
BACK_SRC = ["glossary", "references", "answers", "closing"]   # arabic, back matter
BACK_LABEL = {"glossary": "Glossary", "references": "References and further reading",
              "answers": "Answers, hints and solutions", "closing": "Closing: what comes next"}
FRONT_LABEL = {"preface": "Preface and introduction", "how-to-use": "How to use this book"}

BASE_CSS = """@page{size:A4;margin:0}
html,body{margin:0;padding:0;font-family:Georgia,'Times New Roman',serif;color:#1a1a1a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;box-sizing:border-box;overflow:hidden;page-break-after:always;position:relative}
"""
COVER_CSS = BASE_CSS + """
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
.reader{display:inline-block;border:1.5px solid #c8901a;color:#8a5e08;font:700 10pt Arial,sans-serif;letter-spacing:.08em;padding:2.5mm 6mm;border-radius:99px}
.foot{text-align:center;font:9pt Arial,sans-serif;color:#777;margin:0}
.copy{padding:150mm 26mm 0;font:10pt/1.6 Georgia,serif;color:#333}
.copy p{margin:0 0 3mm}
.copy .small{font:9pt Arial,sans-serif;color:#555}
.toc{padding:24mm 24mm 0}
.toc h2{font:800 22pt Arial,sans-serif;color:#0b1a33;margin:0 0 8mm}
.toc .part td{font:700 10.5pt Arial,sans-serif;color:#8a5e08;padding-top:4mm;border-bottom:0;letter-spacing:.04em}
.toc .ch td{font:700 10.5pt Arial,sans-serif;color:#0b1a33;padding-top:3mm;border-bottom:0}
.toc .sec td{font:10pt Arial,sans-serif;color:#333;padding-left:9mm;border-bottom:1px dotted #ccc}
.toc td{padding:1.1mm 1mm}
.toc table{width:100%;border-collapse:collapse}
.toc td.pg{text-align:right;width:14mm;color:#555}
"""
TP_CSS = """
.tp{position:relative;background:radial-gradient(circle at 72% 22%,#1f3d73 0%,#13294f 42%,#0b1a33 100%);color:#fff;padding:28mm 22mm 20mm;box-sizing:border-box;height:297mm;display:flex;flex-direction:column;justify-content:space-between;text-align:center}
.tp-badge{position:absolute;right:16mm;top:0;background:linear-gradient(180deg,#f3c968,#e8b23a);color:#0b1a33;padding:6mm 5mm 4mm;width:24mm;text-align:center;border-radius:0 0 2mm 2mm;box-sizing:border-box}
.tp-vol{display:block;font:800 9pt Arial,sans-serif;letter-spacing:.12em}
.tp-num{display:block;font:900 30pt Arial,sans-serif;line-height:1}
.tp-series{font:600 10.5pt Arial,sans-serif;letter-spacing:.32em;text-transform:uppercase;color:#cfd8ea;margin:6mm 0 0}
.tp-h1{font:800 46pt/1.05 Arial,sans-serif;color:#fff;margin:10mm 0 6mm}
.tp-h1 .gold{color:#f3c968}
.tp-h1 .dash{color:#f3c968}
.tp-pill{display:inline-block;font:800 22pt Arial,sans-serif;letter-spacing:.14em;color:#0b1a33;background:linear-gradient(90deg,#f3c968,#e8b23a);padding:2.5mm 12mm;border-radius:99px;margin:0 auto}
.tp-tag{font:italic 15pt Georgia,serif;color:#dfe6f5;margin:10mm 0 3mm}
.tp-sub{font:600 12.5pt Arial,sans-serif;color:#f3c968;margin:0}
.tp-authors{font:600 12.5pt Arial,sans-serif;color:#fff;margin:14mm 0 6mm}
.tp-authors div{margin:1.5mm 0}
.tp-reader{display:inline-block;border:1.5px solid #f3c968;color:#f3c968;font:700 10pt Arial,sans-serif;letter-spacing:.08em;padding:2.5mm 7mm;border-radius:99px}
.tp-strip{font:700 9.5pt Arial,sans-serif;letter-spacing:.2em;color:#f3c968;border-top:1px solid rgba(243,201,104,.45);padding-top:4mm;margin-top:10mm}
.tp-ph{font:9pt Arial,sans-serif;color:#9fb0cc;margin:0}
"""
TOC_CSS = """
.tocwrap{padding:0;box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a}
.tocwrap h2{font:800 22pt Arial,sans-serif;color:#0b1a33;margin:0 0 6mm}
.tocwrap table{width:100%;border-collapse:collapse}
.tocwrap td{padding:0.9mm 1mm;vertical-align:top}
.tocwrap td.pg{text-align:right;width:14mm;color:#444}
.tocwrap .part td{font:700 10.5pt Arial,sans-serif;color:#8a5e08;padding-top:4mm;border-bottom:0;letter-spacing:.04em}
.tocwrap .ch td{font:700 10pt Arial,sans-serif;color:#0b1a33;padding-top:2.6mm;border-bottom:0}
.tocwrap .sec td{font:9.5pt Arial,sans-serif;color:#222;padding-left:8mm;border-bottom:0}
.tocwrap .sub td{font:9pt Arial,sans-serif;color:#555;padding-left:16mm;border-bottom:0}
"""
COVER_CSS += TOC_CSS
TOC_PAGE_CSS = BASE_CSS + "@page{size:A4;margin:26mm 22mm 26mm 22mm}" + TOC_CSS
COVER_CSS += TP_CSS


INDEX_CSS = BASE_CSS + "@page{size:A4;margin:26mm 20mm 26mm 20mm}" + """
.idx{padding:0;font:9pt/1.35 Arial,sans-serif;color:#1a1a1a}
.idx h1{font:800 20pt Arial,sans-serif;color:#0b1a33;margin:0 0 6mm}
.idx .cols{column-count:2;column-gap:8mm}
.idx .e{break-inside:avoid;margin:0 0 1.6mm}
.idx .t{font-weight:700}
.idx .p{color:#333}
.idx .hd{font-style:italic;color:#333}
"""


# --------------------------------------------------------------- rendering
VISIBILITY_CSS = """
html,body{font-family:Georgia,'Times New Roman',serif !important;font-size:11pt !important;line-height:1.55 !important;color:#111 !important;background:#fff !important;text-shadow:none !important}
p,li,dd,dt,td,th,figcaption{font-family:Georgia,'Times New Roman',serif !important}
h1,h2,h3,h4,h5,.topbar,.toc-title,.tab-buttons,.quiz .q,.callout .ct,.level,.tag,.lc,.pill,.flashcard .front,.flashcard .back,.bt,.ct,.kicker,.ch-label,.epigraph{font-family:Arial,Helvetica,sans-serif !important}
h1{font-size:24pt !important;color:#0b1a33 !important}
h2{font-size:17pt !important;color:#0b1a33 !important;border-top:1.5px solid #c8901a !important}
h3{font-size:13.5pt !important;color:#0b1a33 !important}
code,pre,kbd,samp{font-family:Consolas,'Courier New',monospace !important;font-size:9.5pt !important}
figcaption,.fig-discussion{font-size:9.5pt !important;color:#333 !important}
table{font-size:10pt !important}
.callout,.plain,.analogy,.expert,.mistake,.takeaways{color:#111 !important}
"""


COMPACT = os.environ.get("VOL1_COMPACT") == "1"
COMPACT_CSS = """
@page{size:A4;margin:22mm 18mm 22mm 18mm}
html,body,main{font-size:9.6pt !important;line-height:1.3 !important}
p{margin:0 0 .45em !important}
h2{font-size:14pt !important;margin-top:.9em !important}
h3{font-size:11.5pt !important}
figure.fig svg{max-width:80% !important;margin:0 auto;display:block}
figure.fig{margin:.5rem 0 !important;padding:.5rem !important}
.chapter-opener{padding:.9rem 1rem !important;margin-bottom:.8rem !important}
.chapter-opener h1{font-size:19pt !important;margin:.1rem 0 .2rem !important}
.bp-head{margin-bottom:.2rem !important}
h2{margin:.7em 0 .35em !important;padding-top:.25em !important}
h3{margin:.9em 0 .3em !important}
figcaption,.fig-discussion{font-size:8.5pt !important}
table{font-size:8.6pt !important}
pre,code{font-size:8pt !important}
.quiz{padding:.45rem .6rem !important}
.quiz .opts{gap:.15rem !important}
.quiz button.opt{padding:.2rem .45rem !important;font-size:8.6pt !important}
.flashcards{grid-template-columns:repeat(3,1fr) !important;gap:.3rem !important}
.flashcard{height:auto !important}
.flashcard .front,.flashcard .back{position:static !important;transform:none !important;backface-visibility:visible !important;display:block !important;padding:.3rem !important;font-size:8.4pt !important}
.flashcard .fc-inner{transform:none !important;display:grid !important;gap:.2rem}
.callout,.plain,.analogy,.expert,.mistake,.takeaways,.think,.practical,.realworld,.secpersp,.history,.interview,.research,.summary,.mathcorner{padding:.5rem .7rem !important;margin:.7rem 0 !important}
.bp{margin:1rem 0 .6rem !important}
.teaser{margin:.4rem 0 !important;padding:.35rem .55rem !important;font-size:9pt !important}
.fig-discussion{margin:.2rem 0 .5rem !important}
"""
BOOK_PRINT_CSS = """
@page{size:A4;margin:26mm 22mm 26mm 22mm}
html,body,main{background:#fff !important;color:#111 !important}
*{text-shadow:none !important;box-shadow:none !important}
/* dark hero blocks become light print blocks with dark text */
.chapter-opener,.hero,.bp-hook{background:#f5f1e6 !important;border:1px solid #c8901a !important}
.chapter-opener *,.hero *,.bp-hook *{color:#111 !important}
.chapter-opener .ch-label,.chapter-opener .part-tag,.hero .kicker{color:#8a5e08 !important}
.chapter-opener .part-tag{background:#f3c968 !important;color:#0b1a33 !important;padding:1mm 3mm !important}
.chapter-opener .opener-meta span{background:#fff !important;border:1px solid #c8901a !important;color:#333 !important}
.chapter-opener svg.opener-art{display:none !important}
/* keep whole blocks together: never split a box, figure, table row or code listing across pages */
figure.fig,.quiz,.quiz-set .quiz,.flashcards,.flashcard,.cadr,.callout,.scene,.plain,.analogy,.expert,.mistake,
.takeaways,.interview,.research,.practical,.history,.realworld,.secpersp,.think,.case,.qr,.prereq,.summary,
.eli10,.mathcorner,.dialogue .line,.puzzles li,.tabs,.chapter-opener,table,tr,pre,blockquote,ul.checklist li,.teaser,
.approval,.reveal,details.reveal,details.optional-code,.realworld,.card,.grid > *
{break-inside:avoid !important;page-break-inside:avoid !important}
h1,h2,h3,h4,h5,.bp-head{break-after:avoid !important;page-break-after:avoid !important}
figure.fig figcaption,.fig-discussion{break-inside:avoid !important}
.bp{break-inside:auto !important}
.bp-hook,.bp-head,.callout,.eli10,.mathcorner,.dialogue .line{break-inside:avoid !important;page-break-inside:avoid !important}
thead{display:table-header-group !important}
p,li,dd{orphans:3;widows:3}
/* answers are printed once, in the answer section; hide the on-page answer reveal in print */
.quiz .explain{display:none !important}
details{display:block}
.tab-panel{display:block !important}
.footer{display:none !important}
"""


def render_source(br, cid):
    """Print one source page with no browser header or footer (book furniture is added later)."""
    WORK.mkdir(parents=True, exist_ok=True)
    ctx = br.new_context(viewport={"width": 1000, "height": 1400}, device_scale_factor=1, color_scheme="light")
    page = ctx.new_page()
    page.goto((BOOK / f"{cid}.html").as_uri(), wait_until="load")
    page.wait_for_timeout(600)
    page.evaluate(ex.PREP_JS)
    page.emulate_media(media="print")
    page.add_style_tag(content=ex.PRINT_CSS)
    # best-visibility print type: serif body at 11pt with open leading, sans headings, dark text on white
    page.add_style_tag(content=VISIBILITY_CSS)
    page.add_style_tag(content=BOOK_PRINT_CSS)
    if COMPACT:
        page.add_style_tag(content=COMPACT_CSS)
    page.wait_for_timeout(200)
    pdf = WORK / f"{cid}.pdf"
    page.pdf(path=str(pdf), format="A4", print_background=True, prefer_css_page_size=True, display_header_footer=False)
    ctx.close()
    return pdf


def html_to_pdf(br, body_html, css, out_path):
    ctx = br.new_context(); page = ctx.new_page()
    page.set_content(f"<html><head><meta charset='utf-8'><style>{css}</style></head><body>{body_html}</body></html>", wait_until="load")
    page.wait_for_timeout(300)
    page.pdf(path=str(out_path), format="A4", print_background=True, prefer_css_page_size=True, display_header_footer=False)
    ctx.close()
    return out_path


# --------------------------------------------------------------- structure
def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def page_texts(pdf_path):
    from pypdf import PdfReader
    return [(p.extract_text() or "") for p in PdfReader(str(pdf_path)).pages]


def chapter_title(cid):
    soup = BeautifulSoup((BOOK / f"{cid}.html").read_text(encoding="utf8"), "html.parser")
    h1 = soup.select_one("main h1")
    return (h1.get_text(" ", strip=True) if h1 else cid), soup


def headings_of(soup):
    """(level, text) for every section (h2) and sub-section (h3) of a chapter."""
    out = []
    for h in soup.select("main h2, main h3"):
        t = h.get_text(" ", strip=True)
        if t and len(t) < 120 and "Check your understanding" not in t:
            out.append((2 if h.name == "h2" else 3, t))
    return out


def find_heading_pages(texts, headings, start_index):
    """Return a page index (within texts) for each heading, searched in reading order."""
    pages, cur = [], start_index
    normed = [norm(t) for t in texts]
    for h in headings:
        key = norm(h)
        found = None
        for i in range(cur, len(texts)):
            if key and key in normed[i]:
                found = i; break
        if found is None:
            found = cur
        else:
            cur = found
        pages.append(found)
    return pages


def roman(n):
    vals = [(10, "x"), (9, "ix"), (5, "v"), (4, "iv"), (1, "i")]
    out = ""
    for v, s in vals:
        while n >= v:
            out += s; n -= v
    return out


# --------------------------------------------------------------- front and back
def toc_rows(entries, pagefmt):
    rows = []
    for e in entries:
        kind, label, pg = e["kind"], e["label"], pagefmt(e["page"])
        cls = {"part": "part", "ch": "ch", "sec": "sec", "sub": "sub"}.get(kind, "ch")
        rows.append(f"<tr class='{cls}'><td>{html.escape(label)}</td><td class='pg'>{pg}</td></tr>")
    return "".join(rows)


def toc_html(entries, pagefmt):
    return f"<div class='tocwrap'><h2>Contents</h2><table>{toc_rows(entries, pagefmt)}</table></div>"


def cover_data_uri():
    import base64
    return "data:image/jpeg;base64," + base64.b64encode(COVER_IMG.read_bytes()).decode("ascii")


def cover_html():
    """Page 1: the specification's cover art. Page 2: title page styled to match that cover."""
    authors = "".join(f"<div>{html.escape(a)}</div>" for a in AUTHORS)
    title_page = (
        "<div class='page tp'>"
        f"<div class='tp-badge'><span class='tp-vol'>VOL.</span><span class='tp-num'>1</span></div>"
        f"<p class='tp-series'>{html.escape(SERIES_LABEL)}</p>"
        f"<h1 class='tp-h1'>Cryptography <span class='dash'>–</span> <span class='gold'>Unlocked</span></h1>"
        f"<div class='tp-pill'>{html.escape(VOL_NAME)}</div>"
        f"<p class='tp-tag'>{html.escape(TAGLINE)}</p>"
        f"<p class='tp-sub'>{html.escape(SUBTITLE)}</p>"
        f"<div class='tp-authors'>{authors}</div>"
        f"<div><span class='tp-reader'>{html.escape(READER)}</span></div>"
        f"<div class='tp-strip'>{html.escape(TOPIC_STRIP)}</div>"
        "<p class='tp-ph'>[Edition, date and publisher: to be confirmed]</p>"
        "</div>")
    cover = f"<div class='page cover'><img src='{cover_data_uri()}' alt='Cryptography – Unlocked, Volume 1: Foundations'></div>"
    return cover + title_page


def copyright_html():
    return ("<div class='page copy'>"
            f"<p><b>{html.escape(SERIES)}, {html.escape(VOLUME)}: {html.escape(VOL_NAME)}</b></p>"
            f"<p>{html.escape(', '.join(AUTHORS))}</p>"
            "<p>[Edition and date: to be confirmed]</p>"
            "<p>© [Year] [Rights holder: to be confirmed]. All rights reserved. No part of this book may be reproduced, stored or transmitted in any form without the permission of the rights holder, except for brief quotation in reviews.</p>"
            "<p class='small'>Publisher: [to be assigned]</p>"
            "<p class='small'>ISBN: [to be assigned]</p>"
            "<p class='small'>Cataloguing data: [to be assigned]</p>"
            "<p class='small'>NexaSphere and the people in the stories are fictional. Historical events, standards and named sources are cited in the references.</p>"
            "</div>")


if COMPACT:
    INDEX_CSS += ".idx{font:7.6pt/1.2 Arial,sans-serif} .idx .cols{column-count:3;column-gap:5mm} .idx .e{margin:0 0 .5mm}"


def index_html(entries):
    items = []
    for term, pages, is_heading in entries:
        cls = "t hd" if is_heading else "t"
        items.append(f"<div class='e'><span class='{cls}'>{html.escape(term)}</span> <span class='p'>{html.escape(pages)}</span></div>")
    return f"<div class='idx'><h1>Index</h1><div class='cols'>{''.join(items)}</div></div>"


def page_ranges(nums):
    nums = sorted(set(nums))
    out, i = [], 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1:
            j += 1
        out.append(str(nums[i]) if i == j else (f"{nums[i]}–{nums[j]}" if j - i >= 2 else ", ".join(str(x) for x in nums[i:j + 1])))
        i = j + 1
    return ", ".join(out)


def build_index(body_texts, first_arabic, terms):
    """body_texts: list of (arabic_number, text). Return [(term, page_string)] for terms that occur."""
    entries = []
    normed = [(n, " " + norm(t) + " ") for n, t in body_texts]
    for term in terms:
        k = norm(term)
        if len(k) < 3:
            continue
        pat = " " + k + " "
        hits = [n for n, t in normed if pat in t]
        if hits:
            entries.append((term, page_ranges(hits)))
    entries.sort(key=lambda x: norm(x[0]))
    return entries


def glossary_terms():
    soup = BeautifulSoup((BOOK / "glossary.html").read_text(encoding="utf8"), "html.parser")
    terms = []
    for dt in soup.select("dt"):
        t = dt.get_text(" ", strip=True)
        if t and len(t) < 60:
            terms.append(t)
    return terms


# --------------------------------------------------------------- main build
def main():
    from playwright.sync_api import sync_playwright
    from pypdf import PdfReader, PdfWriter
    from reportlab.pdfgen import canvas as rl_canvas
    from reportlab.lib.pagesizes import A4

    OUT.mkdir(parents=True, exist_ok=True); WORK.mkdir(parents=True, exist_ok=True)
    sources = FRONT_SRC + BODY_SRC + BACK_SRC
    sources = [c for c in sources if (BOOK / f"{c}.html").exists()]
    print("sources:", sources, flush=True)

    with sync_playwright() as p:
        br = ex.launch(p)
        pdfs = {}
        for cid in sources:
            print("printing", cid, flush=True)
            pdfs[cid] = render_source(br, cid)
        pages = {cid: page_texts(pdfs[cid]) for cid in sources}

        # structure: entries for the contents, and where each chapter starts
        def label_of(cid):
            if cid in FRONT_LABEL: return FRONT_LABEL[cid]
            if cid in BACK_LABEL: return BACK_LABEL[cid]
            t, _ = chapter_title(cid); n = int(cid[2:]); return f"Chapter {n}: {t}"

        entries = []
        body_seq = []  # (cid, pdf page index within source) for running heads and arabic numbering
        for cid in BODY_SRC + BACK_SRC:
            if cid not in pages: continue
            title, soup = chapter_title(cid)
            heads = headings_of(soup) if cid in BODY_SRC else []
            entries.append({"kind": "ch", "label": label_of(cid), "cid": cid, "heads": heads})

        # page numbers are assigned after the front matter is sized (two passes)
        def assign(toc_pages):
            """Return (ordered_pages, entries_with_numbers). Each page = dict(cid, idx, kind, number)."""
            seq = []
            # cover, title, copyright: unnumbered
            for c in ["cover", "title", "copyright"]:
                seq.append({"kind": c, "cid": None, "idx": 0, "number": None})
            for i in range(toc_pages):
                seq.append({"kind": "toc", "cid": None, "idx": i, "number": ("r", 1 + i)})
            roman_next = 1 + toc_pages
            for cid in FRONT_SRC:
                if cid not in pages: continue
                for i in range(len(pages[cid])):
                    seq.append({"kind": "front", "cid": cid, "idx": i, "number": ("r", roman_next)}); roman_next += 1
            arabic = 1
            for cid in BODY_SRC + BACK_SRC:
                if cid not in pages: continue
                for i in range(len(pages[cid])):
                    seq.append({"kind": "body", "cid": cid, "idx": i, "number": ("a", arabic)}); arabic += 1
            return seq, arabic

        # first pass: count toc pages with a provisional contents layout
        provisional = [{"kind": "part", "label": "Preface", "page": 0}]
        toc_guess = 3
        seq, next_arabic = assign(toc_guess)
        # resolve chapter start pages and heading pages in arabic numbering
        def arabic_of(cid, idx):
            for pg in seq:
                if pg["kind"] == "body" and pg["cid"] == cid and pg["idx"] == idx:
                    return pg["number"][1]
            return 0

        def roman_of(cid, idx):
            for pg in seq:
                if pg["kind"] == "front" and pg["cid"] == cid and pg["idx"] == idx:
                    return pg["number"][1]
            return 0

        def build_entries(seq):
            ents = [{"kind": "part", "label": "Front matter", "page": None}]
            for cid in FRONT_SRC:
                if cid in pages:
                    ents.append({"kind": "part", "label": FRONT_LABEL[cid], "page": ("r", roman_of(cid, 0))})
            ents.append({"kind": "part", "label": "Chapters", "page": None})
            for cid in BODY_SRC:
                if cid not in pages: continue
                title, soup = chapter_title(cid)
                start_idx = 0
                ch_page = arabic_of(cid, 0)
                ents.append({"kind": "ch", "label": f"Chapter {int(cid[2:])}: {title}", "page": ("a", ch_page)})
                heads = headings_of(soup)
                hp = find_heading_pages(pages[cid], [h for _, h in heads], 0)
                for (lvl, h), hi in zip(heads, hp):
                    ents.append({"kind": "sec" if lvl == 2 else "sub", "label": h, "page": ("a", arabic_of(cid, hi))})
            ents.append({"kind": "part", "label": "Back matter", "page": None})
            for cid in BACK_SRC:
                if cid in pages:
                    ents.append({"kind": "ch", "label": BACK_LABEL[cid], "page": ("a", arabic_of(cid, 0))})
            return ents

        def fmt(pg):
            if pg is None: return ""
            kind, n = pg
            return roman(n) if kind == "r" else str(n)

        def heading_index(seq):
            """Unique section and sub-section titles with page numbers (template headings repeated across chapters are left out)."""
            from collections import Counter
            collected = []
            for cid in BODY_SRC:
                if cid not in pages: continue
                _, soup = chapter_title(cid)
                heads = headings_of(soup)
                hp = find_heading_pages(pages[cid], [h for _, h in heads], 0)
                for (lvl, h), hi in zip(heads, hp):
                    collected.append((cid, h, arabic_of(cid, hi)))
            counts = Counter(norm(h) for _, h, _ in collected)
            out = []
            for cid, h, pg_no in collected:
                if counts[norm(h)] >= 3: continue
                out.append((f"{h} (Ch. {int(cid[2:])})", page_ranges([pg_no]), True))
            return out

        # pass 1: size the contents with provisional numbers
        ents = build_entries(seq)
        probe = html_to_pdf(br, toc_html(ents + [{"kind": "ch", "label": "Index", "page": ("a", next_arabic)}], fmt),
                            TOC_PAGE_CSS, WORK / "toc_probe.pdf")
        toc_pages = len(PdfReader(str(probe)).pages)
        # pass 2: final numbering for contents, body and index
        seq, next_arabic = assign(toc_pages)
        ents = build_entries(seq)
        body_texts = [(pg["number"][1], pages[pg["cid"]][pg["idx"]])
                      for pg in seq if pg["kind"] == "body" and pg["cid"] in BODY_SRC]
        term_hits = [(term, pages_s, False) for term, pages_s in build_index(body_texts, 1, glossary_terms())]
        idx_entries = sorted(term_hits + heading_index(seq), key=lambda x: norm(x[0]))
        idx_pdf = html_to_pdf(br, index_html(idx_entries), INDEX_CSS, WORK / "index.pdf")
        (WORK / "book_data.json").write_text(json.dumps({"toc": [{"kind": e["kind"], "label": e["label"], "page": fmt(e["page"])} for e in ents], "index": idx_entries}, ensure_ascii=False), encoding="utf8")
        n_index = len(PdfReader(str(idx_pdf)).pages)
        idx_start = next_arabic
        ents.append({"kind": "ch", "label": "Index", "page": ("a", idx_start)})
        toc_pdf = html_to_pdf(br, toc_html(ents, fmt), TOC_PAGE_CSS, WORK / "toc.pdf")
        assert len(PdfReader(str(toc_pdf)).pages) == toc_pages, "contents length changed"
        # cover, title and copyright
        front_cover = html_to_pdf(br, cover_html(), COVER_CSS, WORK / "cover.pdf")
        copy_pdf = html_to_pdf(br, copyright_html(), COVER_CSS, WORK / "copyright.pdf")
        br.close()

    # ---- assemble the body in order
    # page order: cover(1) title(1) copyright(1) toc, front, body, back, index
    cover_pages = PdfReader(str(front_cover)).pages
    cover_pages = [cover_pages[0], PdfReader(str(front_cover)).pages[1]] if len(cover_pages) > 1 else cover_pages
    ordered = []
    ordered_meta = []
    tpages = PdfReader(str(toc_pdf)).pages
    for i, pgobj in enumerate(list(cover_pages)):
        ordered.append(pgobj); ordered_meta.append({"kind": "cover" if i == 0 else "title", "number": None})
    ordered.append(PdfReader(str(copy_pdf)).pages[0]); ordered_meta.append({"kind": "copyright", "number": None})
    for i, pgobj in enumerate(tpages):
        ordered.append(pgobj); ordered_meta.append({"kind": "toc", "number": ("r", 1 + i)})

    src_readers = {cid: PdfReader(str(pdfs[cid])).pages for cid in pdfs}
    running = {"body": {}}
    for pg in seq:
        if pg["kind"] in ("cover", "title", "copyright", "toc"): continue
        if pg["kind"] == "front":
            ordered.append(src_readers[pg["cid"]][pg["idx"]])
        elif pg["kind"] == "body":
            ordered.append(src_readers[pg["cid"]][pg["idx"]])
        ordered_meta.append(pg)
    # index pages
    for pgobj in PdfReader(str(idx_pdf)).pages:
        ordered.append(pgobj)
        ordered_meta.append({"kind": "index", "number": ("a", idx_start + len(ordered_meta) - 0)})
    # reassign index numbers properly
    start_index_positions = [i for i, m in enumerate(ordered_meta) if m["kind"] == "index"]
    for k, pos in enumerate(start_index_positions):
        ordered_meta[pos]["number"] = ("a", idx_start + k)

    # ---- running heads and page numbers
    chapter_title_for = {}
    for cid in BODY_SRC:
        if cid in pages:
            chapter_title_for[cid] = chapter_title(cid)[0]
    for cid in BACK_SRC:
        chapter_title_for[cid] = BACK_LABEL.get(cid, cid)

    def overlay_for(meta, w, h):
        buf = io.BytesIO()
        c = rl_canvas.Canvas(buf, pagesize=(w, h))
        # thin page frame, inset from the edges, so the margins read as deliberate
        c.setStrokeColorRGB(0.72, 0.66, 0.5); c.setLineWidth(0.5)
        c.rect(10 * MM, 10 * MM, w - 20 * MM, h - 20 * MM, stroke=1, fill=0)
        c.setStrokeColorRGB(0.8, 0.8, 0.8); c.setLineWidth(0.3)
        c.line(16 * MM, h - 19 * MM, w - 16 * MM, h - 19 * MM)      # rule under the running head
        c.line(16 * MM, 19 * MM, w - 16 * MM, 19 * MM)              # rule above the page number
        if meta["number"] is not None:
            kind, n = meta["number"]
            label = roman(n) if kind == "r" else str(n)
            c.setFont("Helvetica", 9); c.setFillColorRGB(0.35, 0.35, 0.35)
            c.drawCentredString(w / 2, 13 * MM, label)
            if meta["kind"] == "index":
                c.setFont("Helvetica", 8.5); c.setFillColorRGB(0.25, 0.25, 0.25)
                c.drawString(16 * MM, h - 16 * MM, RUNNING_HEAD)
                c.drawRightString(w - 16 * MM, h - 16 * MM, "Index")
            if kind == "a" and meta["kind"] in ("body",) and not meta.get("opener", False):
                c.setFont("Helvetica", 8.5); c.setFillColorRGB(0.25, 0.25, 0.25)
                if n % 2 == 0:
                    c.drawString(16 * MM, h - 16 * MM, RUNNING_HEAD)
                else:
                    c.drawRightString(w - 16 * MM, h - 16 * MM, chapter_title_for.get(meta["cid"], "")[:80])
        c.showPage(); c.save(); buf.seek(0)
        return PdfReader(buf).pages[0]

    # mark chapter openers (first page of each source) so the running head is skipped there
    first_seen = set()
    for m in ordered_meta:
        if m["kind"] == "body":
            key = m["cid"]
            m["opener"] = key not in first_seen
            first_seen.add(key)

    writer = PdfWriter()
    for pgobj, meta in zip(ordered, ordered_meta):
        w = float(pgobj.mediabox.width); h = float(pgobj.mediabox.height)
        writer.add_page(pgobj)                      # attach first, then stamp
        if meta["kind"] in ("cover", "title", "copyright"):
            continue
        if meta.get("number") is not None or meta["kind"] == "index":
            writer.pages[-1].merge_page(overlay_for(meta, w, h))

    # bookmarks
    pos = 0
    chapter_first_page = {}
    for i, meta in enumerate(ordered_meta):
        if meta["kind"] == "body" and meta["cid"] not in chapter_first_page:
            chapter_first_page[meta["cid"]] = i
    for cid, i in chapter_first_page.items():
        writer.add_outline_item(f"{'Chapter ' + str(int(cid[2:])) if cid.startswith('ch') else BACK_LABEL.get(cid, cid)}", i)
    writer.add_outline_item("Contents", 3)
    writer.add_outline_item("Index", len(ordered) - n_index)
    writer.add_metadata({"/Title": f"{SERIES}, {VOLUME}: {VOL_NAME}", "/Author": ", ".join(AUTHORS), "/Subject": SUBTITLE})
    with open(OUTFILE, "wb") as f:
        writer.write(f)
    print(f"done: {len(writer.pages)} pages, index entries {len(idx_entries)}, output {OUTFILE}", flush=True)


if __name__ == "__main__":
    main()
