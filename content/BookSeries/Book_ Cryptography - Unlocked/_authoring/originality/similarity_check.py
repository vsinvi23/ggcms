"""Local originality check: finds runs of N identical words between book pages and reference sources."""
import sys, re, json, html
from pathlib import Path
from collections import defaultdict
sys.stdout.reconfigure(encoding="utf-8")
N = 10
ROOT = Path("C:/Vivek/Personal/Serenya/Project/CMS/gocms/content")
BOOKS = {
  "unlocked_vol1": sorted((ROOT/"BookSeries/Book_ Cryptography - Unlocked/book1").glob("*.html")),
  "developer_book1": sorted((ROOT/"BookSeries/Cryptography/book1").glob("*.html")),
}
def words(s):
    return re.findall(r"[a-z0-9]+", s.lower())
def html_text(p):
    from bs4 import BeautifulSoup
    s = BeautifulSoup(Path(p).read_text(encoding="utf8", errors="ignore"), "html.parser")
    for t in s(["script", "style", "svg"]): t.decompose()
    return s.get_text(" ")
def pdf_text(p):
    from pypdf import PdfReader
    return "\n".join((pg.extract_text() or "") for pg in PdfReader(str(p)).pages)
def txt(p):
    return Path(p).read_text(encoding="utf8", errors="ignore")
SOURCES = {
  "Bulletproof TLS and PKI (reference book, copyrighted)": ("pdf", ROOT/"BookSeries/Book_ Cryptography - Unlocked/ref books/bulletproof-tls-and-pki-2nbsped-9781907117091_compress.pdf"),
  "CISSP Chapter 6 practice (copyrighted exam bank)": ("txt", ROOT/"BookSeries/Book_ Cryptography - Unlocked/_authoring/refs-extract/cissp-ch6-cryptography.txt"),
  "CISSP all-in-one excerpt (copyrighted textbook)": ("txt", ROOT/"BookSeries/Book_ Cryptography - Unlocked/_authoring/refs-extract/cissp-allinone-cryptography-excerpt.txt"),
  "Internal training deck (restricted)": ("txt", ROOT/"BookSeries/Book_ Cryptography - Unlocked/_authoring/refs-extract/RESTRICTED-internal-do-not-publish/mobile-crypto-intro.txt"),
  "Internal baselines (restricted)": ("txt", ROOT/"BookSeries/Book_ Cryptography - Unlocked/_authoring/refs-extract/RESTRICTED-internal-do-not-publish/baseline-crypto-general.txt"),
  "Author notes: Cryptography Unlocked draft": ("docx", ROOT/"courseDoc/Cryptography_Unlocked.docx"),
  "Author notes: developer bible request": ("docx", ROOT/"courseDoc/Developer-centric cryptography bible request.docx"),
}
def load(kind, p):
    if kind == "pdf": return pdf_text(p)
    if kind == "docx":
        import zipfile
        x = zipfile.ZipFile(p).read("word/document.xml").decode("utf8")
        return html.unescape(re.sub(r"<[^>]+>", " ", x))
    return txt(p)
src_index = {}
for name, (kind, p) in SOURCES.items():
    if not Path(p).exists():
        print("missing source:", name); continue
    w = words(load(kind, p))
    for i in range(len(w) - N + 1):
        src_index.setdefault(tuple(w[i:i+N]), name)
print("source shingles indexed:", len(src_index))
results = defaultdict(list)
for book, files in BOOKS.items():
    for f in files:
        w = words(html_text(f))
        hits = []
        i = 0
        while i <= len(w) - N:
            key = tuple(w[i:i+N])
            if key in src_index:
                j = i + N
                while j < len(w) and j - i < 400:
                    k2 = tuple(w[j-N+1:j+1])
                    if k2 in src_index: j += 1
                    else: break
                hits.append({"start_word": i, "length": j - i, "source": src_index[key], "text": " ".join(w[i:min(j, i+30)])})
                i = j
            else:
                i += 1
        if hits: results[f"{book}/{f.name}"] = hits
report = {k: {"runs": len(v), "longest_words": max(h["length"] for h in v), "sources": sorted({h["source"] for h in v}), "examples": v[:4]} for k, v in results.items()}
out = Path(__file__).parent / "similarity_report.json"
out.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf8")
for k, v in sorted(report.items(), key=lambda x: -x[1]["longest_words"]):
    print(f"{k}: runs={v['runs']} longest={v['longest_words']} words; sources={', '.join(v['sources'])}")
print("files with any match:", len(report), "of", sum(len(f) for f in BOOKS.values()))
