# -*- coding: utf-8 -*-
"""Validator for volume2/book2: tag balance, duplicate ids, internal links and fragments,
blueprint order, footer, nav, QR count. Read-only."""
import os, re, sys
from html.parser import HTMLParser
from collections import Counter

ROOT = "C:/Vivek/Personal/Serenya/Project/CMS/gocms/content/BookSeries/Book_ Cryptography - Unlocked/volume2"
B2 = ROOT + "/book2"
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr", "param"}
BLUEPRINT = ["hook", "eli10", "concept", "visual", "math", "real", "security", "think", "practical", "summary", "check", "reading"]


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []
        self.ids = []
        self.links = []  # (attr, value, line)
        self.sections = []  # section ids with bp class
        self.bpsteps = []
        self.text = []
        self.in_footer = False
        self.footer_text = ""
        self.navs = 0
        self.qr = 0
        self.todo = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        line = self.getpos()[0]
        if "id" in a and a["id"] is not None:
            self.ids.append(a["id"])
        for k in ("href", "src"):
            if k in a and a[k] is not None:
                self.links.append((k, a[k], line))
        if tag == "section" and a.get("class", "") and "bp " in (a.get("class") or "") + " ":
            self.sections.append(a.get("id"))
        if tag == "span" and "bp-step" in (a.get("class") or ""):
            self.bpsteps.append(True)
        if tag == "div" and "footer" in (a.get("class") or "").split():
            self.in_footer = True
        if tag == "nav" and "chapter-nav" in (a.get("class") or ""):
            self.navs += 1
        if tag == "div" and "qr-box" in (a.get("class") or "").split():
            self.qr += 1
        if tag not in VOID:
            self.stack.append((tag, line))

    def handle_endtag(self, tag):
        line = self.getpos()[0]
        if tag in VOID:
            return
        if not self.stack:
            self.errors.append(f"line {line}: stray end tag </{tag}>")
            return
        t, l = self.stack.pop()
        if t != tag:
            self.errors.append(f"line {line}: </{tag}> closes <{t}> opened at line {l}")
            # try to recover by popping until match
            while self.stack and self.stack[-1][0] != tag:
                self.stack.pop()
            if self.stack:
                self.stack.pop()
        if tag == "div" and self.in_footer:
            self.in_footer = False

    def handle_data(self, data):
        if self.in_footer:
            self.footer_text += data
        if "TODO" in data:
            self.todo += data.count("TODO")

    def handle_comment(self, data):
        if "TODO" in data:
            self.todo += data.count("TODO")


def check_file(path, all_ids):
    rel = os.path.relpath(path, ROOT).replace("\\", "/")
    src = open(path, encoding="utf-8").read()
    p = P()
    p.feed(src)
    p.close()
    problems = []
    if p.stack:
        problems.append(f"unclosed tags: {p.stack[:5]}")
    problems += p.errors
    dup = [k for k, v in Counter(p.ids).items() if v > 1]
    if dup:
        problems.append(f"duplicate ids: {dup}")
    is_fragment = "_parts" in path.replace("\\", "/")
    if not is_fragment and ("Volume 2" not in p.footer_text or "Manuscript draft v0 (framework)" not in p.footer_text):
        problems.append(f"footer wrong: {p.footer_text!r}")
    if "2026" in src:
        problems.append("contains a year 2026 (author-invented date?)")
    if not is_fragment and p.navs < 1 and os.path.basename(path) not in ("index.html",):
        problems.append("no chapter-nav")
    if os.path.basename(path).startswith("ch"):
        if p.sections != ["hook", "eli10", "concept", "visual", "math", "real", "security", "think", "practical", "summary", "check", "reading"]:
            problems.append(f"blueprint order wrong: {p.sections}")
        if len(p.bpsteps) != 12:
            problems.append(f"bp-step count {len(p.bpsteps)} != 12")
        if p.qr < 2:
            problems.append(f"QR boxes {p.qr} < 2")
        if "class=\"prereq\"" not in src and 'class="prereq"' not in src:
            problems.append("missing prereq strip")
    # links
    ext = 0
    for attr, val, line in p.links:
        if val.startswith(("http://", "https://", "mailto:", "data:")):
            ext += 1
            continue
        if val.startswith("#"):
            target_file, frag = path, val[1:]
        else:
            vpath, _, frag = val.partition("#")
            vpath = vpath.split("?")[0]
            if vpath == "":
                target_file = path
            else:
                target_file = os.path.normpath(os.path.join(os.path.dirname(path), vpath))
                if not os.path.exists(target_file):
                    problems.append(f"line {line}: {attr}={val!r} -> missing file")
                    continue
        if frag:
            if target_file not in all_ids:
                all_ids[target_file] = set(get_ids(target_file))
            if frag not in all_ids[target_file]:
                problems.append(f"line {line}: {attr}={val!r} -> missing fragment #{frag}")
    return rel, problems, ext, p.todo


_cache = {}


def get_ids(f):
    if f not in _cache:
        pp = P()
        pp.feed(open(f, encoding="utf-8").read())
        pp.close()
        _cache[f] = pp.ids
    return _cache[f]


def main():
    files = []
    for dp, dn, fn in os.walk(B2):
        for f in fn:
            if f.endswith(".html"):
                files.append(os.path.join(dp, f).replace("\\", "/"))
    files.sort()
    all_ids = {}
    total_problems = 0
    total_ext = 0
    total_todo = 0
    for f in files:
        rel, probs, ext, todo = check_file(f, all_ids)
        total_ext += ext
        total_todo += todo
        status = "OK" if not probs else "PROBLEMS"
        print(f"{status:9} {rel}  (todo={todo}, external_links={ext})")
        for pr in probs:
            print("          -", pr)
        total_problems += len(probs)
    print()
    print(f"files: {len(files)}  problems: {total_problems}  external links (not fetched): {total_ext}  TODO markers: {total_todo}")
    # assets referenced by css/js exist
    for name in ["book.css", "unlocked.css", "book.js", "widgets.js"]:
        if not os.path.exists(ROOT + "/assets/" + name):
            print("MISSING asset", name)
            total_problems += 1
    return 1 if total_problems else 0


if __name__ == "__main__":
    sys.exit(main())
