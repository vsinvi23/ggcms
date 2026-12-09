"""Browser reading edition of Cryptography: Unlocked, Volume 1, built from the same sources and data as the printable PDF.

Run the printable build first (VOL1_COMPACT=1 export_vol1_book.py); it writes the contents and index data used here,
so page references match the PDF. Output: ../../export/Cryptography-Unlocked_Vol1_The-Foundations_printable_reading.html
"""
import sys, re, json, html
from pathlib import Path
from bs4 import BeautifulSoup

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import os
os.environ["VOL1_COMPACT"] = "1"
import export_vol1_book as vb  # shared CSS, cover and copyright builders

VOL = vb.VOL
BOOK = vb.BOOK
OUT = VOL / "export" / "Cryptography-Unlocked_Vol1_The-Foundations_printable_reading.html"
DATA = VOL / "export" / "_book_work" / "book_data.json"
FRONT = ["preface", "how-to-use"]
BODY = [f"ch{n:02d}" for n in range(1, 16)]
BACK = ["glossary", "references", "answers", "closing"]
DROP = ["script", "style", ".layer-toggles", ".step-nav", ".lc-filter", ".journey", ".chapter-nav", ".tab-buttons",
        ".copy-btn", ".footer", ".toc-toggle", ".svg-tip", ".progress", "[data-widget]", "nav", "header", "aside"]
LIGHT_CSS = """
:root:root{--bg:#fff;--surface:#fff;--surface-2:#f4f1ea;--ink:#111;--ink-2:#333;--ink-3:#555;--line:#d9d3c4;color-scheme:light}
html,body{background:#e9e6df !important;color:#111 !important}
main{background:#fff;max-width:190mm;margin:0 auto;padding:18mm 16mm !important;box-shadow:0 2px 14px rgba(0,0,0,.12)}
.sec-page{background:#fff;max-width:190mm;margin:14px auto;padding:10mm 16mm;box-shadow:0 2px 14px rgba(0,0,0,.12);box-sizing:border-box}
.sec-page .cover,.sec-page .tp{margin:0 auto}
.reading-toc a{color:inherit;text-decoration:none}
.reading-toc td.pg{white-space:nowrap;width:18mm;text-align:right}
.reading-toc a:hover{text-decoration:underline}
.idx-note{font:9pt Arial,sans-serif;color:#555;margin:0 0 4mm}
.tab-panel{display:block !important}
.quiz .explain{display:none !important}
.pg-src{break-before:page}
"""


def clean_main(soup):
    main = soup.select_one("main") or soup.body
    for sel in DROP:
        for el in main.select(sel):
            el.decompose()
    for d in main.select("details"):
        d["open"] = ""
    for b in main.select("button.opt, button.btn"):
        b.name = "span"
    return main


def heading_list(main):
    out = []
    for h in main.select("h2, h3"):
        t = h.get_text(" ", strip=True)
        if t and len(t) < 120 and "Check your understanding" not in t:
            out.append(h)
    return out


def main():
    data = json.loads(DATA.read_text(encoding="utf8"))
    css = "".join([
        (BOOK / "assets" / "book.css").read_text(encoding="utf8"),
        (BOOK / "assets" / "unlocked.css").read_text(encoding="utf8"),
        vb.BASE_CSS, vb.VISIBILITY_CSS, vb.BOOK_PRINT_CSS, vb.COMPACT_CSS, vb.TOC_CSS, vb.TP_CSS, vb.INDEX_CSS,
        LIGHT_CSS,
    ])
    parts, heads_by_cid, ids = [], {}, {}
    # front cover, title page, copyright
    parts.append(f"<section class='sec-page cover-sec' id='top'>{vb.cover_html()}</section>")
    parts.append(f"<section class='sec-page'>{vb.copyright_html()}</section>")
    # sections in book order
    for cid in FRONT + BODY + BACK:
        src = BOOK / f"{cid}.html"
        if not src.exists():
            continue
        soup = BeautifulSoup(src.read_text(encoding="utf8"), "html.parser")
        m = clean_main(soup)
        hs = heading_list(m)
        heads_by_cid[cid] = []
        for k, h in enumerate(hs):
            hid = f"{cid}-h{k+1}"
            h["id"] = hid
            heads_by_cid[cid].append((h.name, hid))
        inner = "".join(str(c) for c in m.contents)
        parts.append(f"<section class='pg-src' id='{cid}'>{inner}</section>")
    # contents with links (page numbers as in the printable PDF)
    toc_rows = []
    chap_index = {}
    seq_by_cid = {c: list(v) for c, v in heads_by_cid.items()}
    cur_cid = None
    for e in data["toc"]:
        label, kind, pg = e["label"], e["kind"], e["page"]
        m = re.match(r"Chapter (\d+):", label)
        target = None
        if m:
            cur_cid = f"ch{int(m.group(1)):02d}"; target = cur_cid
            chap_index[cur_cid] = 0
            cls = "ch"
        elif label in ("Preface and introduction",):
            target = "preface"; cls = "part"
        elif label == "How to use this book":
            target = "how-to-use"; cls = "part"
        elif label.startswith("Glossary"):
            target = "glossary"; cls = "ch"
        elif label.startswith("References"):
            target = "references"; cls = "ch"
        elif label.startswith("Answers"):
            target = "answers"; cls = "ch"
        elif label.startswith("Closing"):
            target = "closing"; cls = "ch"
        elif label == "Index":
            target = "index"; cls = "ch"
        elif kind in ("sec", "sub") and cur_cid:
            i = chap_index.get(cur_cid, 0)
            lst = seq_by_cid.get(cur_cid, [])
            if i < len(lst):
                target = lst[i][1]
                chap_index[cur_cid] = i + 1
            cls = "sec" if kind == "sec" else "sub"
        else:
            cls = "part"
        if target is None:
            cls = "part"
            toc_rows.append(f"<tr class='{cls}'><td>{html.escape(label)}</td><td class='pg'>{html.escape(str(pg or ''))}</td></tr>")
        else:
            toc_rows.append(f"<tr class='{cls}'><td><a href='#{target}'>{html.escape(label)}</a></td><td class='pg'>{html.escape(str(pg or ''))}</td></tr>")
    toc_html = ("<section class='sec-page reading-toc' id='contents'><div class='tocwrap'><h2>Contents</h2>"
                "<p class='idx-note'>Page numbers refer to the printable PDF edition.</p>"
                f"<table>{''.join(toc_rows)}</table></div></section>")
    parts.insert(2, toc_html)
    # index (page numbers as in the printable PDF)
    items = []
    for term, pages, is_head in data["index"]:
        cls = "t hd" if is_head else "t"
        items.append(f"<div class='e'><span class='{cls}'>{html.escape(term)}</span> <span class='p'>{html.escape(pages)}</span></div>")
    parts.append("<section class='sec-page' id='index'><div class='idx'><h1>Index</h1>"
                 "<p class='idx-note'>Page numbers refer to the printable PDF edition.</p>"
                 f"<div class='cols'>{''.join(items)}</div></div></section>")
    doc = ("<!doctype html><html lang='en'><head><meta charset='utf-8'>"
           "<meta name='viewport' content='width=device-width,initial-scale=1'>"
           "<meta name='color-scheme' content='light'>"
           "<title>Cryptography: Unlocked, Volume 1: The Foundations</title>"
           f"<style>{css}</style></head><body><main>{''.join(parts)}</main></body></html>")
    OUT.write_text(doc, encoding="utf8")
    print("written", OUT, round(OUT.stat().st_size / 1e6, 2), "MB")


if __name__ == "__main__":
    main()
