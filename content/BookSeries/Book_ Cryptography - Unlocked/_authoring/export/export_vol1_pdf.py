"""Export Cryptography: Unlocked, Volume 1 to a printable, publishable PDF.

Reuses the renderer from the developer-book exporter (Cryptography/_authoring/export/export_book1.py):
headless Chrome/Edge prints each page to PDF, figures are captured as images, interactive parts are
expanded for print, and a front cover, contents page and bookmarks are added.

Usage:  python -I export_vol1_pdf.py
Output: ../../export/Cryptography-Unlocked_Vol1_The-Foundations_print.pdf (folder "export" next to _authoring)
"""
import sys, re, html
from pathlib import Path

HERE = Path(__file__).resolve().parent
VOL = HERE.parents[1]                     # .../Book_ Cryptography - Unlocked
DEV_EXPORT = VOL.parent / "Cryptography" / "_authoring" / "export"
sys.path.insert(0, str(DEV_EXPORT))
import export_book1 as ex                 # shared renderer

BOOK = VOL / "book1"
OUT = VOL / "export"
ORDER = ["index", "preface", "how-to-use"] + [f"ch{n:02d}" for n in range(1, 16)] + ["glossary", "references", "answers", "closing"]
TITLE = "Cryptography: Unlocked"
SERIES = "Cryptography: Unlocked · Volume 1 · The Foundations"
ex.BOOK = BOOK
ex.TITLE = TITLE
ex.SERIES = SERIES

FRONT = {"index": ("Front", "Contents of Volume 1"), "preface": ("Front", "Preface and introduction"),
         "how-to-use": ("Front", "How to use this book"), "glossary": ("Back", "Glossary and key terminology"),
         "references": ("Back", "References and further reading"), "answers": ("Back", "Answers, hints and solutions"),
         "closing": ("Back", "Index and closing section")}


def title_of(cid):
    if cid in FRONT:
        return FRONT[cid]
    soup = ex.BeautifulSoup((BOOK / f"{cid}.html").read_text(encoding="utf8"), "html.parser")
    h1 = soup.select_one("main h1")
    lab = soup.select_one(".chapter-opener .ch-label")
    m = re.search(r"(Chapter\s+\d+|Part\s+[IVX]+)", lab.get_text(" ", strip=True) if lab else "")
    num = f"Chapter {cid[2:].lstrip('0')}" if cid.startswith("ch") else cid
    return num, (h1.get_text(" ", strip=True) if h1 else cid)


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
        pages = ex.build_pdf(br, pdfs, titles, out, work)
        br.close()
    print(f"done: {len(cids)} pages of source, PDF pages={pages}, output {out}")


if __name__ == "__main__":
    main()
