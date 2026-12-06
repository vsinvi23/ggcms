/* Cryptography in Practice — shared interactive behaviours (no dependencies) */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const store = {
    get(k, d) { try { const v = localStorage.getItem("cip:" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("cip:" + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------- theme ---------- */
  const savedTheme = store.get("theme", null);
  if (savedTheme) document.documentElement.setAttribute("data-theme", savedTheme);
  function bindTheme() {
    const b = $("#theme-btn"); if (!b) return;
    const label = () => {
      const t = document.documentElement.getAttribute("data-theme") ||
        (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      b.textContent = t === "dark" ? "☀ Light" : "☾ Dark";
    };
    label();
    b.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") ||
        (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next); store.set("theme", next); label();
    });
  }

  /* ---------- auto TOC + scrollspy ---------- */
  function buildToc() {
    const toc = $("#toc-list"); if (!toc) return;
    const heads = $$("main h2[id], main h3[id].toc");
    heads.forEach(h => {
      const li = document.createElement("li"); const a = document.createElement("a");
      a.href = "#" + h.id; a.textContent = h.dataset.toc || h.textContent;
      if (h.tagName === "H3") a.className = "lvl3";
      li.appendChild(a); toc.appendChild(li);
      a.addEventListener("click", () => document.body.classList.remove("toc-open"));
    });
    const links = $$("a", toc);
    const spy = () => {
      let cur = null; const y = window.scrollY + 110;
      heads.forEach(h => { if (h.offsetTop <= y) cur = h.id; });
      links.forEach(l => l.classList.toggle("current", l.getAttribute("href") === "#" + cur));
    };
    window.addEventListener("scroll", spy, { passive: true }); spy();
    const tt = $("#toc-toggle"); if (tt) tt.addEventListener("click", () => document.body.classList.toggle("toc-open"));
  }

  /* ---------- reading progress ---------- */
  function progress() {
    const bar = $(".progress"); if (!bar) return;
    const f = () => { const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); bar.style.width = (p * 100).toFixed(2) + "%"; };
    window.addEventListener("scroll", f, { passive: true }); f();
  }

  /* ---------- copy buttons on code ---------- */
  function copyButtons() {
    $$("pre").forEach(pre => {
      if (pre.querySelector(".copy-btn")) return;
      const b = document.createElement("button"); b.className = "copy-btn"; b.type = "button"; b.textContent = "Copy";
      b.addEventListener("click", () => {
        const code = pre.querySelector("code") || pre;
        const txt = code.innerText;
        const done = () => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1200); };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, () => {}); else done();
      });
      pre.appendChild(b);
    });
  }

  /* ---------- tabs & steppers ---------- */
  function tabs() {
    $$(".tabs").forEach(t => {
      const btns = $$(":scope > .tab-buttons > button", t);
      const panels = $$(":scope > .tab-panel", t);
      const stepper = t.classList.contains("stepper");
      let idx = 0;
      const show = i => {
        idx = i;
        btns.forEach((b, j) => { b.classList.toggle("on", j === i); if (stepper) b.classList.toggle("done", j < i); });
        panels.forEach((p, j) => p.classList.toggle("on", j === i));
        if (nav) { nav.prev.disabled = i === 0; nav.next.disabled = i === btns.length - 1; }
      };
      let nav = null;
      if (stepper) {
        const wrap = document.createElement("div"); wrap.className = "step-nav";
        const prev = document.createElement("button"); prev.type = "button"; prev.textContent = "← Previous stage";
        const next = document.createElement("button"); next.type = "button"; next.textContent = "Next stage →";
        prev.addEventListener("click", () => show(Math.max(0, idx - 1)));
        next.addEventListener("click", () => show(Math.min(btns.length - 1, idx + 1)));
        wrap.append(prev, next); t.appendChild(wrap); nav = { prev, next };
      }
      btns.forEach((b, i) => b.addEventListener("click", () => show(i)));
      show(0);
    });
  }

  /* ---------- quizzes ---------- */
  function quizzes() {
    $$(".quiz").forEach(q => {
      const ans = q.dataset.answer;
      $$("button.opt", q).forEach(b => b.addEventListener("click", () => {
        if (q.classList.contains("answered")) return;
        q.classList.add("answered");
        const ok = b.dataset.opt === ans;
        b.classList.add(ok ? "right" : "wrong");
        if (!ok) { const r = $(`button.opt[data-opt="${ans}"]`, q); if (r) r.classList.add("right"); }
        q.dataset.result = ok ? "right" : "wrong";
        updateScores();
      }));
    });
    $$(".quiz-set").forEach(s => {
      const sc = document.createElement("div"); sc.className = "quiz-score"; s.appendChild(sc);
      const reset = document.createElement("button"); reset.className = "icon-btn"; reset.type = "button"; reset.textContent = "Reset quiz";
      reset.addEventListener("click", () => {
        $$(".quiz", s).forEach(q => { q.classList.remove("answered"); delete q.dataset.result; $$("button.opt", q).forEach(b => b.classList.remove("right", "wrong")); });
        updateScores();
      });
      s.appendChild(reset);
    });
    updateScores();
  }
  function updateScores() {
    $$(".quiz-set").forEach(s => {
      const qs = $$(".quiz", s); const done = qs.filter(q => q.dataset.result); const right = qs.filter(q => q.dataset.result === "right");
      const el = $(".quiz-score", s); if (el) el.textContent = `Score: ${right.length} / ${qs.length}` + (done.length < qs.length ? ` · ${qs.length - done.length} unanswered` : " · complete");
    });
  }

  /* ---------- flashcards ---------- */
  function flashcards() {
    $$(".flashcard").forEach(c => {
      if (!c.querySelector(".fc-inner")) {
        const inner = document.createElement("div"); inner.className = "fc-inner";
        while (c.firstChild) inner.appendChild(c.firstChild); c.appendChild(inner);
      }
      // keep each face a single flow-text item so inline <code> never becomes its own flex column
      $$(".front, .back", c).forEach(f => {
        const kids = Array.from(f.childNodes).filter(n => !(n.nodeType === 3 && !n.textContent.trim()));
        if (kids.length === 1 && kids[0].nodeType === 1 && /^(SPAN|P|DIV)$/.test(kids[0].tagName)) return;
        const sp = document.createElement("span"); sp.className = "fc-text";
        while (f.firstChild) sp.appendChild(f.firstChild);
        f.appendChild(sp);
      });
      c.setAttribute("tabindex", "0"); c.setAttribute("role", "button");
      c.setAttribute("aria-pressed", "false");
      const flip = () => { c.classList.toggle("flipped"); c.setAttribute("aria-pressed", c.classList.contains("flipped") ? "true" : "false"); };
      c.addEventListener("click", flip);
      c.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
    });
  }

  /* ---------- persistent checklists ---------- */
  function checklists() {
    $$("ul.checklist[data-key]").forEach(ul => {
      const key = "chk:" + ul.dataset.key; const state = store.get(key, {});
      $$("label", ul).forEach(l => { // wrap label text in one span so layout is robust
        if (Array.from(l.children).some(k => k.tagName === "SPAN" && !k.querySelector("input"))) return;
        const rest = Array.from(l.childNodes).filter(n => !(n.nodeType === 1 && n.tagName === "INPUT"));
        if (!rest.length) return;
        const sp = document.createElement("span"); rest.forEach(n => sp.appendChild(n)); l.appendChild(sp);
      });
      const boxes = $$("input[type=checkbox]", ul);
      let meter = ul.previousElementSibling && ul.previousElementSibling.classList.contains("checklist-meter") ? ul.previousElementSibling : null;
      if (!meter) { meter = document.createElement("div"); meter.className = "checklist-meter"; ul.parentNode.insertBefore(meter, ul); }
      const render = () => {
        const n = boxes.filter(b => b.checked).length;
        meter.innerHTML = `Progress ${n}/${boxes.length} <span class="m"><i style="width:${(100 * n / Math.max(1, boxes.length)).toFixed(0)}%"></i></span>`;
        boxes.forEach(b => b.closest("li").classList.toggle("done", b.checked));
      };
      boxes.forEach((b, i) => {
        b.checked = !!state[i];
        b.addEventListener("change", () => { state[i] = b.checked; store.set(key, state); render(); });
      });
      render();
    });
  }

  /* ---------- page allocation tables ---------- */
  function allocTables() {
    $$("table.alloc").forEach(t => {
      const rows = $$("tbody tr", t).filter(r => !r.classList.contains("total"));
      const vals = rows.map(r => parseFloat((r.querySelector("td.pp") || {}).textContent) || 0);
      const max = Math.max(1, ...vals); const sum = vals.reduce((a, b) => a + b, 0);
      const hr = t.querySelector("thead tr"); if (hr && !hr.querySelector(".barh")) { const th = document.createElement("th"); th.className = "barh"; th.textContent = "Share"; hr.appendChild(th); }
      rows.forEach((r, i) => { const td = document.createElement("td"); td.className = "bar"; td.innerHTML = `<div class="barfill" style="width:${(100 * vals[i] / max).toFixed(1)}%" title="${(100 * vals[i] / sum).toFixed(1)}% of book"></div>`; r.appendChild(td); });
      const cols = hr ? hr.children.length : 3;
      const tr = document.createElement("tr"); tr.className = "total";
      const ppIndex = rows[0] ? Array.from(rows[0].children).findIndex(c => c.classList.contains("pp")) : 1;
      for (let i = 0; i < cols; i++) { const td = document.createElement("td"); if (i === 0) td.textContent = "Total"; if (i === ppIndex) td.textContent = sum + " pp"; tr.appendChild(td); }
      t.querySelector("tbody").appendChild(tr);
    });
  }

  /* ---------- lifecycle filter for chapters ---------- */
  function lcFilter() {
    $$(".lc-filter").forEach(f => {
      const scope = f.dataset.scope ? $(f.dataset.scope) : document;
      const btns = $$("button", f);
      const apply = stage => {
        btns.forEach(b => b.classList.toggle("on", b.dataset.lc === stage));
        $$("details.chapter[data-lc]", scope).forEach(ch => {
          const show = stage === "all" || ch.dataset.lc.split(/\s+/).includes(stage);
          ch.classList.toggle("hidden", !show);
        });
      };
      btns.forEach(b => b.addEventListener("click", () => apply(b.dataset.lc)));
      apply("all");
    });
    const expand = $$("[data-expand-all]");
    expand.forEach(b => b.addEventListener("click", () => {
      const scope = $(b.dataset.expandAll) || document; const all = $$("details.chapter:not(.hidden)", scope);
      const open = all.some(d => !d.open); all.forEach(d => (d.open = open)); b.textContent = open ? "Collapse all" : "Expand all";
    }));
  }

  /* ---------- SVG diagram layers + tooltips ---------- */
  function diagramLayers() {
    $$(".layer-toggles[data-target]").forEach(g => {
      const svg = document.getElementById(g.dataset.target); if (!svg) return;
      const exclusive = g.hasAttribute("data-exclusive") && g.getAttribute("data-exclusive") !== "false";
      const btns = $$("button[data-layer]", g);
      const layersOf = b => $$(`.layer[data-layer="${b.dataset.layer}"]`, svg);
      const set = (b, on) => {
        b.classList.toggle("on", on);
        if (exclusive) b.setAttribute("aria-checked", on ? "true" : "false"); else b.setAttribute("aria-pressed", on ? "true" : "false");
        layersOf(b).forEach(l => l.classList.toggle("off", !on));
      };
      btns.forEach(b => { b.type = "button"; set(b, b.dataset.off === undefined); });
      if (exclusive) {
        g.setAttribute("role", "radiogroup");
        const first = btns.find(b => b.classList.contains("on")) || btns[0];
        btns.forEach(b => { b.setAttribute("role", "radio"); set(b, b === first); });
        btns.forEach(b => b.addEventListener("click", () => btns.forEach(o => set(o, o === b))));
      } else {
        btns.forEach(b => b.addEventListener("click", () => set(b, !b.classList.contains("on"))));
      }
    });
    tooltips();
  }

  /* accessible tooltips: hover (mouse), focus (keyboard), tap (touch) */
  function tooltips() {
    const items = $$("[data-tip]"); if (!items.length) return;
    let tip = null, cur = null;
    const ensure = () => {
      if (!tip) { tip = document.createElement("div"); tip.className = "svg-tip"; tip.id = "svg-tip"; tip.setAttribute("role", "tooltip"); document.body.appendChild(tip); }
      return tip;
    };
    const place = (x, y) => {
      const t = ensure(); const w = t.offsetWidth || 280, h = t.offsetHeight || 40;
      t.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x)) + "px";
      t.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, y)) + "px";
    };
    const show = (el, x, y) => {
      const t = ensure(); cur = el; t.textContent = el.dataset.tip; t.classList.add("show");
      el.setAttribute("aria-describedby", "svg-tip");
      if (x === undefined) {
        const r = el.getBoundingClientRect(); x = r.left + r.width / 2 - 140; y = r.bottom + 8;
        if (y + (t.offsetHeight || 60) > window.innerHeight) y = r.top - (t.offsetHeight || 40) - 8;
      }
      place(x, y);
    };
    const hide = () => { if (tip) tip.classList.remove("show"); if (cur) cur.removeAttribute("aria-describedby"); cur = null; };
    items.forEach(el => {
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
      if (!el.hasAttribute("aria-label") && el.namespaceURI === "http://www.w3.org/2000/svg") el.setAttribute("aria-label", el.dataset.tip);
      let ptype = "mouse";
      el.addEventListener("pointerdown", e => { ptype = e.pointerType || "mouse"; });
      el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") show(el, e.clientX + 14, e.clientY + 14); });
      el.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && cur === el) place(e.clientX + 14, e.clientY + 14); });
      el.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && document.activeElement !== el) hide(); });
      el.addEventListener("focus", () => { if (ptype === "mouse") show(el); });
      el.addEventListener("blur", hide);
      el.addEventListener("click", e => { if (ptype !== "mouse") { e.stopPropagation(); if (cur === el) hide(); else show(el); } });
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (cur === el) hide(); else show(el); }
      });
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });
    document.addEventListener("click", e => { if (cur && !(e.target.closest && e.target.closest("[data-tip]"))) hide(); });
    window.addEventListener("scroll", () => { if (cur && document.activeElement !== cur) hide(); }, { passive: true });
  }

  /* ---------- wide SVGs scroll sideways on phones instead of shrinking ---------- */
  function svgScroll() {
    const wraps = [];
    $$("figure.fig > svg").forEach(svg => {
      const w = document.createElement("div"); w.className = "svg-scroll";
      svg.parentNode.insertBefore(w, svg); w.appendChild(svg); wraps.push(w);
      const hint = document.createElement("div"); hint.className = "svg-hint"; hint.textContent = "Swipe sideways to see the whole diagram; tap labels for details.";
      w.after(hint);
    });
    if (!wraps.length) return;
    const check = () => wraps.forEach(w => {
      const sc = w.scrollWidth > w.clientWidth + 2;
      if (sc) { w.setAttribute("data-scrollable", ""); w.tabIndex = 0; } else { w.removeAttribute("data-scrollable"); w.removeAttribute("tabindex"); }
    });
    check(); window.addEventListener("resize", check);
  }

  /* ---------- journey bar: highlight the level of the section in view ---------- */
  function journey() {
    const bars = $$(".journey"); if (!bars.length) return;
    const badges = $$("main .level.l1, main .level.l2, main .level.l3, main .level.l4");
    if (!badges.length) return; // nothing to track: leave the static bar alone
    const lvl = b => +(b.className.match(/\bl([1-4])\b/) || [0, 1])[1];
    bars.forEach(bar => {
      bar.setAttribute("data-live", "");
      $$("span", bar).forEach((seg, i) => {
        seg.setAttribute("role", "button"); seg.tabIndex = 0;
        const go = () => { const t = badges.find(b => lvl(b) === i + 1); if (t) t.scrollIntoView({ behavior: "smooth", block: "center" }); };
        seg.addEventListener("click", go);
        seg.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      });
    });
    let ticking = false;
    const update = () => {
      ticking = false;
      let cur = 1; // before the first badge we are in the opening level
      badges.forEach(b => { if (b.getBoundingClientRect().top <= 140) cur = lvl(b); });
      bars.forEach(bar => $$("span", bar).forEach((seg, i) => {
        seg.classList.toggle("on", i < cur); seg.classList.toggle("current", i === cur - 1);
        if (i === cur - 1) seg.setAttribute("aria-current", "true"); else seg.removeAttribute("aria-current");
      }));
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update); update();
  }

  /* ---------- chapter-nav label polish ---------- */
  function chapterNav() {
    $$(".chapter-nav a").forEach(a => {
      const sm = $("small", a); if (!sm) return;
      const t = sm.textContent.replace(/[\u2190\u2192]/g, "").trim();
      if (/^previous$/i.test(t)) sm.textContent = "\u2190 Previous";
      else if (/^next$/i.test(t)) sm.textContent = "Next \u2192";
    });
  }

  /* ---------- simple interactive widgets ---------- */
  // <div class="widget" data-widget="avalanche"></div> : flips one input bit and shows SHA-256 change
  async function sha256Hex(s) {
    if (!(window.crypto && crypto.subtle)) return null;
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  function widgets() {
    $$('[data-widget="avalanche"]').forEach(w => {
      w.innerHTML = `<div class="card"><label class="small"><b>Input A</b> <input class="wa" style="width:100%;font:500 .9rem var(--font-mono);padding:.4rem;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink)" value="transfer 100 to acct 4471"></label>
      <label class="small"><b>Input B</b> <input class="wb" style="width:100%;font:500 .9rem var(--font-mono);padding:.4rem;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink)" value="transfer 900 to acct 4471"></label>
      <pre class="out" style="white-space:pre-wrap;word-break:break-all"></pre><div class="small muted bits"></div></div>`;
      const a = $(".wa", w), b = $(".wb", w), out = $(".out", w), bits = $(".bits", w);
      const run = async () => {
        const [ha, hb] = await Promise.all([sha256Hex(a.value), sha256Hex(b.value)]);
        if (!ha) { out.textContent = "Web Crypto unavailable in this context (open over https or localhost)."; return; }
        let diff = 0; for (let i = 0; i < 64; i += 2) { let x = parseInt(ha.substr(i, 2), 16) ^ parseInt(hb.substr(i, 2), 16); while (x) { diff += x & 1; x >>= 1; } }
        out.textContent = "SHA-256(A) = " + ha + "\nSHA-256(B) = " + hb;
        bits.textContent = `${diff} of 256 output bits differ (${(100 * diff / 256).toFixed(1)}%). A good hash flips ~50% for any input change.`;
      };
      a.addEventListener("input", run); b.addEventListener("input", run); run();
    });
    // <div data-widget="mosca"></div> : Mosca inequality x + y > z
    $$('[data-widget="mosca"]').forEach(w => {
      w.innerHTML = `<div class="card"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin:0">
        <label class="small"><b>x</b> — years data must stay confidential: <output class="ox">10</output><input type="range" min="1" max="30" value="10" class="x" style="width:100%"></label>
        <label class="small"><b>y</b> — years to migrate: <output class="oy">7</output><input type="range" min="1" max="15" value="7" class="y" style="width:100%"></label>
        <label class="small"><b>z</b> — years until a CRQC (your estimate): <output class="oz">12</output><input type="range" min="3" max="30" value="12" class="z" style="width:100%"></label></div>
        <p class="verdict" style="font-family:var(--font-ui);font-weight:700;margin:.8rem 0 0"></p></div>`;
      const x = $(".x", w), y = $(".y", w), z = $(".z", w), v = $(".verdict", w);
      const run = () => {
        $(".ox", w).textContent = x.value; $(".oy", w).textContent = y.value; $(".oz", w).textContent = z.value;
        const s = +x.value + +y.value, ok = s <= +z.value;
        v.style.color = ok ? "var(--ok)" : "var(--bad)";
        v.textContent = ok ? `x + y = ${s} ≤ z = ${z.value}: within margin — but keep monitoring estimates.` : `x + y = ${s} > z = ${z.value}: data recorded today is exposed. Start migration now (harvest-now-decrypt-later risk).`;
      };
      [x, y, z].forEach(i => i.addEventListener("input", run)); run();
    });
    // <div data-widget="nonce-reuse"></div> : XOR of two ciphertexts under same keystream equals XOR of plaintexts
    $$('[data-widget="nonce-reuse"]').forEach(w => {
      w.innerHTML = `<div class="card"><p class="small">Two messages encrypted with the <b>same key and nonce</b> in a stream mode (CTR / GCM). The attacker sees only C1 and C2.</p>
      <label class="small"><b>P1</b> <input class="p1" maxlength="32" style="width:100%;font:500 .9rem var(--font-mono);padding:.4rem;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink)" value="PAY ALICE 00100 EUR"></label>
      <label class="small"><b>P2</b> <input class="p2" maxlength="32" style="width:100%;font:500 .9rem var(--font-mono);padding:.4rem;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink)" value="PAY BOB   09999 EUR"></label>
      <pre class="o" style="white-space:pre-wrap;word-break:break-all"></pre></div>`;
      const ks = Array.from({ length: 32 }, (_, i) => (i * 73 + 41) & 255); // fixed demo keystream
      const hex = a => a.map(b => b.toString(16).padStart(2, "0")).join("");
      const run = () => {
        const p1 = Array.from(new TextEncoder().encode($(".p1", w).value)), p2 = Array.from(new TextEncoder().encode($(".p2", w).value));
        const n = Math.min(p1.length, p2.length);
        const c1 = p1.map((b, i) => b ^ ks[i]), c2 = p2.map((b, i) => b ^ ks[i]);
        const x = c1.slice(0, n).map((b, i) => b ^ c2[i]);
        const p1known = p1.slice(0, n); const recovered = x.map((b, i) => b ^ p1known[i]);
        $(".o", w).textContent = `C1        = ${hex(c1)}\nC2        = ${hex(c2)}\nC1 ⊕ C2   = ${hex(x)}   (keystream cancelled — equals P1 ⊕ P2)\nIf attacker knows P1 → P2 = ${new TextDecoder().decode(new Uint8Array(recovered))}`;
      };
      $$("input", w).forEach(i => i.addEventListener("input", run)); run();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindTheme(); buildToc(); progress(); copyButtons(); tabs(); quizzes(); flashcards(); checklists(); allocTables(); lcFilter(); diagramLayers(); svgScroll(); journey(); chapterNav(); widgets();
    if (window.hljs) $$("pre code").forEach(c => window.hljs.highlightElement(c));
  });
})();
