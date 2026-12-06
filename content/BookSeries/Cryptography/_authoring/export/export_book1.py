"""Export Book 1 (HTML manuscript) to a printable PDF and an editable DOCX.

Usage (run with the project python, NOT from inside the content folders):
    python export_book1.py [--only ch01,ch02] [--out DIR]

Needs: playwright (+ system Chrome/Edge), beautifulsoup4, python-docx, pypdf.
"""
import argparse, os, re, sys, subprocess, html
from pathlib import Path
from bs4 import BeautifulSoup, NavigableString, Tag

ROOT = Path(__file__).resolve().parents[2]          # .../Cryptography
BOOK = ROOT / "book1"
ORDER = [f"ch{n:02d}" for n in range(1, 15)] + ["appendix-a", "appendix-b", "appendix-c"]
TITLE = "Cryptography for Modern Developers"
SERIES = "Cryptography in Practice · Book 1 of 5"

PRINT_CSS = """
@page { size: A4; margin: 16mm 14mm 18mm 14mm; }
html,body{background:#fff!important;color:#111!important;font-size:11pt}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.topbar,.toc,.progress,.layer-toggles,.step-nav,.copy-btn,.lc-filter,.chapter-nav,.tab-buttons,.toc-toggle,.journey,.svg-tip{display:none!important}
.layout{display:block!important;max-width:none!important}
main{padding:0!important;max-width:none!important}
h1,h2,h3,h4{break-after:avoid}
h2{break-before:auto}
figure.fig,.quiz,.cadr,.callout,.scene,.plain,.analogy,.expert,.mistake,.takeaways,.dialogue .line,pre,table,.flashcard{break-inside:avoid}
pre{white-space:pre-wrap!important;word-break:break-word;font-size:8.2pt!important;overflow:visible!important}
figure.fig svg{max-width:100%;height:auto}
.table-wrap{overflow:visible!important}
table{font-size:9pt}
details.chapter .ch-body{display:block}
.tab-panel{display:block!important;border-top:1px dashed #bbb;padding:.4rem .2rem}
.tabs{border:1px solid #ddd}
.tab-panel::before{content:attr(data-name);display:block;font:700 8pt sans-serif;color:#555;text-transform:uppercase;letter-spacing:.06em;margin-bottom:.3rem}
.quiz .explain{display:block!important}
.quiz button.opt{border:1px solid #bbb;background:#fff;color:#111}
.quiz button.opt.right{background:#dff3e6!important;border-color:#137a43!important;font-weight:700}
.flashcards{grid-template-columns:repeat(2,1fr)!important}
.flashcard{height:auto!important;perspective:none!important}
.flashcard .fc-inner{transform:none!important;height:auto!important;display:grid;gap:.3rem;transform-style:flat!important}
.flashcard .front,.flashcard .back{position:static!important;transform:none!important;backface-visibility:visible!important;display:block!important;text-align:left;height:auto!important}
*{text-shadow:none!important}
.chapter-opener{break-inside:avoid}
.chapter-opener svg.opener-art{opacity:.2}
"""

PREP_JS = """
() => {
  document.querySelectorAll('details').forEach(d => d.open = true);
  document.querySelectorAll('.tabs').forEach(t => {
    const names = Array.from(t.querySelectorAll(':scope > .tab-buttons > button')).map(b => b.textContent.trim());
    t.querySelectorAll(':scope > .tab-panel').forEach((p, i) => { p.dataset.name = names[i] || ''; p.classList.add('on'); });
  });
  document.querySelectorAll('.quiz').forEach(q => {
    q.classList.add('answered');
    const a = q.dataset.answer; const r = q.querySelector('button.opt[data-opt="' + a + '"]'); if (r) r.classList.add('right');
  });
  document.querySelectorAll('ul.checklist li').forEach(li => li.classList.remove('done'));
}
"""


def launch(p):
    for ch in ("chrome", "msedge"):
        try:
            return p.chromium.launch(channel=ch)
        except Exception:
            continue
    return p.chromium.launch()


def render_chapter(browser, cid, outdir):
    """Return (pdf_path, [png paths for figures in document order])."""
    ctx = browser.new_context(viewport={"width": 1000, "height": 1400}, device_scale_factor=2, color_scheme="light")
    page = ctx.new_page()
    page.goto((BOOK / f"{cid}.html").as_uri(), wait_until="load")
    page.wait_for_timeout(700)
    page.evaluate(PREP_JS)
    figdir = outdir / "figs"; figdir.mkdir(parents=True, exist_ok=True)
    pngs = []
    figs = page.locator("figure.fig")
    for i in range(figs.count()):
        pth = figdir / f"{cid}-{i+1:02d}.png"
        try:
            figs.nth(i).screenshot(path=str(pth))
            pngs.append(pth)
        except Exception as e:
            print(f"  ! figure {i+1} of {cid}: {e}")
            pngs.append(None)
    page.emulate_media(media="print")
    page.add_style_tag(content=PRINT_CSS)
    page.wait_for_timeout(300)
    pdf = outdir / f"{cid}.pdf"
    page.pdf(path=str(pdf), format="A4", print_background=True, prefer_css_page_size=True,
             display_header_footer=True,
             header_template="<div></div>",
             footer_template="<div style=\"font:8px sans-serif;color:#777;width:100%;text-align:center\">"
                             f"{SERIES} &nbsp;·&nbsp; <span class='pageNumber'></span></div>")
    ctx.close()
    return pdf, pngs


# ---------------------------------------------------------------- PDF
def build_pdf(browser, chapter_pdfs, titles, outfile, outdir):
    from pypdf import PdfReader, PdfWriter
    counts = [len(PdfReader(str(p)).pages) for p in chapter_pdfs]

    def front(toc_rows):
        rows = "".join(f"<tr><td>{html.escape(n)}</td><td>{html.escape(t)}</td><td style='text-align:right'>{pg}</td></tr>" for n, t, pg in toc_rows)
        return f"""<html><head><meta charset=utf-8><style>
        @page{{size:A4;margin:0}} body{{margin:0;font-family:Georgia,serif;color:#1d2330}}
        .cover{{height:297mm;box-sizing:border-box;padding:40mm 24mm;color:#fff;background:linear-gradient(135deg,#1b4332,#57a639 60%,#ffb703);-webkit-print-color-adjust:exact;print-color-adjust:exact;page-break-after:always}}
        .cover small{{font:700 11pt sans-serif;letter-spacing:.2em;text-transform:uppercase;opacity:.9}}
        .cover h1{{font:800 40pt/1.1 sans-serif;margin:14mm 0 8mm}} .cover p{{font-size:14pt;max-width:130mm;line-height:1.5}}
        .cover .by{{position:absolute;bottom:30mm;font:600 11pt sans-serif}}
        .toc{{padding:24mm;height:297mm;box-sizing:border-box}} .toc h2{{font:800 22pt sans-serif;margin:0 0 10mm}}
        table{{width:100%;border-collapse:collapse;font:11pt sans-serif}} td{{padding:2.2mm 1mm;border-bottom:1px solid #ddd}} td:first-child{{width:28mm;font-weight:700;color:#57a639}}
        .note{{margin-top:12mm;font:9pt sans-serif;color:#666}}</style></head><body>
        <div class=cover><small>{html.escape(SERIES)}</small><h1>{html.escape(TITLE)}</h1>
        <p>A story-driven guide that takes a developer from a first cipher to leading a cryptographic code review. Set inside NexaSphere, a fictional connected-commerce company.</p>
        <div class=by>Manuscript draft v1 · printable edition</div></div>
        <div class=toc><h2>Contents</h2><table>{rows}</table>
        <p class=note>NexaSphere and all characters are fictional. Code listings marked "educational" are not for production use.</p></div></body></html>"""

    # front matter is 2 pages; chapters start on page 3
    start, rows = 3, []
    for (num, title), c in zip(titles, counts):
        rows.append((num, title, start)); start += c
    ctx = browser.new_context(); page = ctx.new_page()
    page.set_content(front(rows), wait_until="load")
    fm = outdir / "front.pdf"
    page.pdf(path=str(fm), format="A4", print_background=True, prefer_css_page_size=True)
    ctx.close()
    w = PdfWriter()
    for p in [fm] + chapter_pdfs:
        for pg in PdfReader(str(p)).pages:
            w.add_page(pg)
    for (num, title, pg) in rows:
        w.add_outline_item(f"{num} · {title}", pg - 1)
    w.add_metadata({"/Title": TITLE, "/Author": "The Author", "/Subject": SERIES})
    with open(outfile, "wb") as f:
        w.write(f)
    return sum(counts) + len(PdfReader(str(fm)).pages)


# ---------------------------------------------------------------- DOCX
def build_docx(cids, pngmap, outfile):
    from docx import Document
    from docx.shared import Pt, Inches, RGBColor
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml.ns import qn
    from docx.oxml import OxmlElement

    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Inches(8.27), Inches(11.69)
    for a in ("left_margin", "right_margin"): setattr(sec, a, Inches(0.9))
    sec.top_margin = sec.bottom_margin = Inches(0.9)
    st = doc.styles["Normal"]; st.font.name = "Cambria"; st.font.size = Pt(10.5)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Cambria")
    st.paragraph_format.space_after = Pt(6); st.paragraph_format.line_spacing = 1.15
    for name, size, col in (("Heading 1", 24, "1B4332"), ("Heading 2", 16, "2B6CB0"), ("Heading 3", 13, "6B3FA0"), ("Heading 4", 11, "555555")):
        h = doc.styles[name]; h.font.name = "Calibri"; h.font.size = Pt(size); h.font.bold = True
        h.font.color.rgb = RGBColor.from_string(col)
        h.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")

    def shade(cell, hexcol):
        tcPr = cell._tc.get_or_add_tcPr(); s = OxmlElement("w:shd")
        s.set(qn("w:val"), "clear"); s.set(qn("w:color"), "auto"); s.set(qn("w:fill"), hexcol); tcPr.append(s)

    def para_shade(p, hexcol):
        pPr = p._p.get_or_add_pPr(); s = OxmlElement("w:shd")
        s.set(qn("w:val"), "clear"); s.set(qn("w:color"), "auto"); s.set(qn("w:fill"), hexcol); pPr.append(s)

    def runs(p, node, bold=False, ital=False, mono=False):
        for ch in node.children:
            if isinstance(ch, NavigableString):
                t = re.sub(r"\s+", " ", str(ch))
                if t:
                    r = p.add_run(t); r.bold = bold; r.italic = ital
                    if mono: r.font.name = "Consolas"; r.font.size = Pt(9.5)
            elif isinstance(ch, Tag):
                n = ch.name
                if n in ("script", "style", "svg", "button"): continue
                if n == "br": p.add_run().add_break(); continue
                if n == "span" and "lc" in (ch.get("class") or []): runs(p, ch, True, ital, mono); continue
                runs(p, ch, bold or n in ("b", "strong"), ital or n in ("i", "em"), mono or n in ("code", "kbd", "samp"))

    def text_para(node, style=None, italic=False, shade_hex=None, size=None):
        p = doc.add_paragraph(style=style)
        runs(p, node, ital=italic)
        if shade_hex: para_shade(p, shade_hex)
        if size:
            for r in p.runs: r.font.size = Pt(size)
        return p

    def code_block(node):
        txt = node.get_text().rstrip("\n")
        for line in txt.split("\n"):
            p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(0); p.paragraph_format.line_spacing = 1.0
            r = p.add_run(line if line else " "); r.font.name = "Consolas"; r.font.size = Pt(8.3)
            r._r.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "Consolas")
            para_shade(p, "F1F3F7")
        doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def box(label, node, fill):
        t = doc.add_table(rows=1, cols=1); t.style = "Table Grid"; c = t.rows[0].cells[0]; shade(c, fill)
        p = c.paragraphs[0]; r = p.add_run(label.upper() + "  "); r.bold = True; r.font.size = Pt(8.5)
        first = True
        for ch in node.children:
            if isinstance(ch, Tag) and ch.name in ("span",) and ("ct" in (ch.get("class") or []) or "bt" in (ch.get("class") or [])):
                continue
            if isinstance(ch, Tag) and ch.name == "p":
                q = p if first else c.add_paragraph(); first = False
                runs(q, ch)
            elif isinstance(ch, Tag) and ch.name in ("ul", "ol"):
                for li in ch.find_all("li", recursive=False):
                    q = c.add_paragraph(); q.add_run("•  "); runs(q, li); first = False
            elif isinstance(ch, Tag) and ch.name == "pre":
                for line in ch.get_text().rstrip("\n").split("\n"):
                    q = c.add_paragraph(); rr = q.add_run(line or " "); rr.font.name = "Consolas"; rr.font.size = Pt(8)
                first = False
            elif isinstance(ch, NavigableString) and ch.strip():
                runs(p, ch.parent) if False else p.add_run(re.sub(r"\s+", " ", str(ch)))
        doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def html_table(tnode):
        rows = tnode.find_all("tr")
        if not rows: return
        ncol = max(len(r.find_all(["td", "th"])) for r in rows)
        t = doc.add_table(rows=len(rows), cols=ncol); t.style = "Table Grid"
        for i, r in enumerate(rows):
            for j, c in enumerate(r.find_all(["td", "th"])):
                cell = t.cell(i, j); p = cell.paragraphs[0]
                runs(p, c, bold=(c.name == "th"))
                for rr in p.runs: rr.font.size = Pt(8.5)
                if c.name == "th": shade(cell, "E8EDF5")
        doc.add_paragraph().paragraph_format.space_after = Pt(2)

    CALL = {"plain": ("In plain words", "E6F7F1"), "analogy": ("Analogy", "FFF4D6"), "expert": ("Expert corner", "F0E9FB"),
            "mistake": ("Common mistake", "FFE9E3"), "takeaways": ("What to remember", "E7F3FB")}
    SKIP_CLS = {"layer-toggles", "step-nav", "copy-btn", "tab-buttons", "chapter-nav", "journey", "toc", "topbar", "progress", "lc-filter", "toc-toggle"}
    figidx = {"i": 0}

    def walk(node, cid):
        for ch in node.children:
            if isinstance(ch, NavigableString): continue
            if not isinstance(ch, Tag): continue
            cls = set(ch.get("class") or []); n = ch.name
            if n in ("script", "style", "svg", "button", "nav", "header", "aside") or cls & SKIP_CLS: continue
            if n in ("h1", "h2", "h3", "h4"):
                lvl = {"h1": 1, "h2": 2, "h3": 3, "h4": 4}[n]
                h = doc.add_heading(level=lvl); runs(h, ch); continue
            if "chapter-opener" in cls:
                lab = ch.select_one(".ch-label"); ep = ch.select_one(".epigraph"); h1 = ch.find("h1")
                if lab: p = doc.add_paragraph(); r = p.add_run(lab.get_text(" ", strip=True).upper()); r.bold = True; r.font.size = Pt(9); r.font.color.rgb = RGBColor(0x57, 0xA6, 0x39)
                if h1: doc.add_heading(h1.get_text(" ", strip=True), level=1)
                if ep: p = text_para(ep, italic=True); p.paragraph_format.left_indent = Inches(0.3)
                continue
            if n == "figure":
                figidx["i"] += 1
                png = pngmap.get(cid, [])
                png = png[figidx["i"] - 1] if figidx["i"] - 1 < len(png) else None
                if png and Path(png).exists():
                    doc.add_picture(str(png), width=Inches(6.2)); doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
                cap = ch.find("figcaption")
                if cap:
                    p = text_para(cap, italic=True, size=9); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                continue
            if n == "p": text_para(ch); continue
            if n in ("ul", "ol"):
                is_chk = "checklist" in cls
                for k, li in enumerate(ch.find_all("li", recursive=False), 1):
                    p = doc.add_paragraph(style="List Bullet" if (n == "ul" and not is_chk) else ("List Number" if n == "ol" else None))
                    if is_chk: p.add_run("☐  ")
                    runs(p, li)
                continue
            if n == "pre":
                code_block(ch); continue
            if n == "table": html_table(ch); continue
            if n == "blockquote": text_para(ch, italic=True); continue
            if cls & set(CALL):
                key = next(iter(cls & set(CALL))); box(CALL[key][0], ch, CALL[key][1]); continue
            if "callout" in cls:
                ct = ch.select_one(".ct"); label = ct.get_text(strip=True) if ct else "Note"
                fill = "FFF1DB" if ("edu" in cls or "warn" in cls) else "E2F3E8" if ("prod" in cls or "ok" in cls) else "FBE5E3" if "danger" in cls else "E3ECFC"
                box(label, ch, fill); continue
            if "cadr" in cls:
                head = ch.select_one(".cadr-head")
                t = doc.add_table(rows=0, cols=2); t.style = "Table Grid"
                if head:
                    r = t.add_row(); m = r.cells[0].merge(r.cells[1]); shade(m, "DFF3F2")
                    pp = m.paragraphs[0]; rr = pp.add_run(head.get_text(" · ", strip=True)); rr.bold = True
                dl = ch.find("dl")
                if dl:
                    for dt, dd in zip(dl.find_all("dt"), dl.find_all("dd")):
                        r = t.add_row(); shade(r.cells[0], "F0EEE8")
                        a = r.cells[0].paragraphs[0].add_run(dt.get_text(strip=True)); a.bold = True; a.font.size = Pt(8.5)
                        runs(r.cells[1].paragraphs[0], dd)
                        for rr in r.cells[1].paragraphs[0].runs: rr.font.size = Pt(9)
                doc.add_paragraph().paragraph_format.space_after = Pt(2); continue
            if "scene" in cls:
                place = ch.get("data-place")
                if place:
                    p = doc.add_paragraph(); r = p.add_run(place.upper()); r.bold = True; r.font.size = Pt(8.5); r.font.color.rgb = RGBColor(0xE6, 0x39, 0x73)
                walk(ch, cid); continue
            if "dialogue" in cls:
                for line in ch.select(".line"):
                    nm = line.select_one(".name"); say = line.select_one(".say")
                    if not say: continue
                    p = doc.add_paragraph(); p.paragraph_format.left_indent = Inches(0.25)
                    if nm: r = p.add_run(nm.get_text(strip=True) + ": "); r.bold = True
                    for sub in say.children:
                        if isinstance(sub, Tag) and "name" in (sub.get("class") or []): continue
                        if isinstance(sub, Tag): runs(p, sub)
                        else: p.add_run(re.sub(r"\s+", " ", str(sub)))
                continue
            if "tabs" in cls:
                names = [b.get_text(strip=True) for b in ch.select(":scope > .tab-buttons > button")]
                for i, panel in enumerate(ch.select(":scope > .tab-panel")):
                    if i < len(names): p = doc.add_paragraph(); r = p.add_run(names[i]); r.bold = True; r.font.size = Pt(9.5); r.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)
                    walk(panel, cid)
                continue
            if "quiz" in cls:
                q = ch.select_one(".q"); ans = ch.get("data-answer")
                if q: p = doc.add_paragraph(); r = p.add_run("Q. "); r.bold = True; runs(p, q, bold=True)
                for o in ch.select("button.opt"):
                    p = doc.add_paragraph(); p.paragraph_format.left_indent = Inches(0.3)
                    mark = "✔ " if o.get("data-opt") == ans else "   "
                    r = p.add_run(f"{mark}{o.get('data-opt','').upper()}. "); r.bold = (o.get("data-opt") == ans)
                    p.add_run(o.get_text(" ", strip=True))
                ex = ch.select_one(".explain")
                if ex: p = text_para(ex, italic=True, size=9.5); p.paragraph_format.left_indent = Inches(0.3)
                continue
            if "flashcards" in cls:
                cards = ch.select(".flashcard")
                if cards:
                    t = doc.add_table(rows=0, cols=2); t.style = "Table Grid"
                    for c in cards:
                        f = c.select_one(".front"); b = c.select_one(".back"); r = t.add_row()
                        shade(r.cells[0], "E7F3FB"); a = r.cells[0].paragraphs[0].add_run(f.get_text(" ", strip=True) if f else ""); a.bold = True; a.font.size = Pt(9)
                        bb = r.cells[1].paragraphs[0].add_run(b.get_text(" ", strip=True) if b else ""); bb.font.size = Pt(9)
                    doc.add_paragraph().paragraph_format.space_after = Pt(2)
                continue
            if ch.get("data-widget"):
                p = text_para(BeautifulSoup("<i>[Interactive widget in the online edition]</i>", "html.parser"), italic=True, size=9); continue
            if n in ("details", "div", "section", "main", "article", "dl", "dd", "dt", "li", "span", "label"):
                if n == "details":
                    s = ch.find("summary")
                    if s: p = doc.add_paragraph(); r = p.add_run(s.get_text(" ", strip=True)); r.bold = True
                walk(ch, cid)

    # title page
    t = doc.add_paragraph(); t.paragraph_format.space_before = Pt(160)
    r = t.add_run(SERIES.upper()); r.bold = True; r.font.size = Pt(11); r.font.color.rgb = RGBColor(0x57, 0xA6, 0x39)
    h = doc.add_paragraph(); r = h.add_run(TITLE); r.bold = True; r.font.size = Pt(34); r.font.name = "Calibri"; r.font.color.rgb = RGBColor(0x1B, 0x43, 0x32)
    s = doc.add_paragraph(); r = s.add_run("A story-driven guide from a first cipher to leading a cryptographic code review. Set inside NexaSphere, a fictional connected-commerce company."); r.italic = True; r.font.size = Pt(13)
    doc.add_paragraph("Manuscript draft v1").runs[0].font.size = Pt(10)
    doc.add_page_break()
    # TOC field (Word updates on open: right-click > Update field)
    doc.add_heading("Contents", level=1)
    p = doc.add_paragraph(); run = p.add_run()
    for kind, txt in (("begin", None), ("instr", 'TOC \\o "1-2" \\h \\z \\u'), ("separate", None), ("text", "Right-click here and choose Update Field to build the table of contents."), ("end", None)):
        if kind == "instr":
            e = OxmlElement("w:instrText"); e.set(qn("xml:space"), "preserve"); e.text = txt; run._r.append(e)
        elif kind == "text":
            e = OxmlElement("w:t"); e.text = txt; run._r.append(e)
        else:
            e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), kind); run._r.append(e)
    doc.add_page_break()

    for cid in cids:
        soup = BeautifulSoup((BOOK / f"{cid}.html").read_text(encoding="utf8"), "html.parser")
        main = soup.find("main")
        if not main: continue
        figidx["i"] = 0
        walk(main, cid)
        doc.add_page_break()

    # page numbers in footer
    fp = sec.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.add_run(SERIES + "  ·  ").font.size = Pt(8)
    rr = fp.add_run(); rr.font.size = Pt(8)
    for kind in ("begin", "instr", "end"):
        if kind == "instr":
            e = OxmlElement("w:instrText"); e.set(qn("xml:space"), "preserve"); e.text = "PAGE"
        else:
            e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), kind)
        rr._r.append(e)
    doc.save(str(outfile))


def title_of(cid):
    soup = BeautifulSoup((BOOK / f"{cid}.html").read_text(encoding="utf8"), "html.parser")
    h1 = soup.select_one("main h1")
    lab = soup.select_one(".chapter-opener .ch-label")
    m = re.search(r"(Chapter\s+\d+|Appendix\s+[A-C])", lab.get_text(" ", strip=True) if lab else "")
    num = m.group(1) if m else cid
    return num, (h1.get_text(" ", strip=True) if h1 else cid)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--only"); ap.add_argument("--out", default=str(ROOT / "export"))
    a = ap.parse_args()
    cids = a.only.split(",") if a.only else [c for c in ORDER if (BOOK / f"{c}.html").exists()]
    out = Path(a.out); work = out / "_work"; work.mkdir(parents=True, exist_ok=True)
    try:
        import pypdf  # noqa
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "pypdf"], check=True)
    from playwright.sync_api import sync_playwright
    pdfs, pngmap, titles = [], {}, []
    with sync_playwright() as p:
        br = launch(p)
        for cid in cids:
            print("rendering", cid, flush=True)
            pdf, pngs = render_chapter(br, cid, work)
            pdfs.append(pdf); pngmap[cid] = pngs; titles.append(title_of(cid))
        pages = build_pdf(br, pdfs, titles, out / "Cryptography-for-Modern-Developers_Book1.pdf", work)
        br.close()
    build_docx(cids, pngmap, out / "Cryptography-for-Modern-Developers_Book1.docx")
    print(f"done: {len(cids)} files, PDF pages={pages}, output in {out}")


if __name__ == "__main__":
    main()
