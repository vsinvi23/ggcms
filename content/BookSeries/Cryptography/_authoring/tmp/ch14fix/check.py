import sys, re, pathlib
from html.parser import HTMLParser
p = pathlib.Path(sys.argv[1])
raw = p.read_bytes()
if b"\r\n" not in raw:
    raw = raw.replace(b"\n", b"\r\n")
    p.write_bytes(raw)
s = raw.decode("utf-8")
VOID = {"meta","link","br","hr","img","input","source","area","base","col","embed","param","track","wbr"}
SVGVOID = {"path","rect","circle","polygon","line","ellipse","polyline","stop","use"}
class P(HTMLParser):
    def __init__(s2):
        super().__init__(); s2.st=[]; s2.err=[]; s2.ids=[]
    def handle_starttag(s2,t,a):
        for k,v in a:
            if k=="id": s2.ids.append(v)
        if t in VOID: return
        s2.st.append((t,s2.getpos()))
    def handle_startendtag(s2,t,a):
        for k,v in a:
            if k=="id": s2.ids.append(v)
    def handle_endtag(s2,t):
        if t in VOID: return
        if s2.st and s2.st[-1][0]==t: s2.st.pop()
        else: s2.err.append((t,s2.getpos(),s2.st[-1] if s2.st else None))
x=P(); x.feed(s)
print("unclosed", x.st[:5]); print("errors", x.err[:5])
dup={i for i in x.ids if x.ids.count(i)>1}; print("dup ids", dup)
svgs=re.findall(r"<svg.*?</svg>", s, re.S)
print("hex in svg", sum(len(re.findall(r"#[0-9a-fA-F]{3,6}\b", v)) for v in svgs))
banned=["delve","dive into","let's dive","fast-paced","it's important to note","it's worth noting","in conclusion","navigating the landscape","realm","tapestry","unlock the power","game-changer","robust","seamless","leverage","embark","a testament to","crucial role","pivotal role","ever-evolving","whether you're","buckle up","fear not","floor, not a ceiling"]
low=s.lower(); print("banned", [b for b in banned if b in low])
print("figures", len(re.findall(r'<figure class="fig', s)), "svgs", len(svgs))
print("first-person I", len(re.findall(r"\bI (?:have|would|tripped|will|review|reach)\b", s)))
text=re.sub(r"<pre.*?</pre>|<svg.*?</svg>|<[^>]+>"," ",s,flags=re.S)
print("words", len(text.split()), "emdash", text.count("—"))
