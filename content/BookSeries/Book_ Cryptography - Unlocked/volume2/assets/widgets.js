/* Cryptography: Unlocked — Volume 1 interactive widgets (no dependencies).
   Usage: <div data-widget="NAME"></div>. Names:
   caesar | frequency | keyspace | clock | binary | entropy | sorter (with data-items JSON) | xor-bits
   (book.js also provides: avalanche, nonce-reuse, mosca) */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shift = (t, k) => t.replace(/[a-z]/gi, ch => {
    const up = ch === ch.toUpperCase(); const i = A.indexOf(ch.toUpperCase());
    const c = A[((i + k) % 26 + 26) % 26]; return up ? c : c.toLowerCase();
  });

  function caesar(w) {
    w.classList.add("wdg");
    w.innerHTML = `<div class="wdg-title">Caesar cipher wheel</div>
      <div class="row"><label>Message<input type="text" class="m" value="${esc(w.dataset.text || "MEET ME AT THE OLD BANYAN TREE")}"></label>
      <label>Shift (the key): <b class="kv">3</b><input type="range" class="k" min="0" max="25" value="${+w.dataset.shift || 3}"></label></div>
      <div class="alpha a1"></div><div class="alpha a2"></div>
      <div class="out o"></div>
      <div class="row" style="margin-top:.5rem"><button type="button" class="btn dec">Decrypt instead</button><button type="button" class="btn brute">Try all 25 keys (brute force)</button></div>
      <div class="out bf" style="display:none;max-height:260px;overflow:auto"></div>
      <div class="note">Every letter moves the same number of places. With only 25 possible keys, an attacker can simply try them all.</div>`;
    const m = $(".m", w), k = $(".k", w), o = $(".o", w), bf = $(".bf", w); let dir = 1;
    const run = () => {
      const key = +k.value; $(".kv", w).textContent = key;
      $(".a1", w).innerHTML = A.split("").map(c => `<span>${c}</span>`).join("");
      $(".a2", w).innerHTML = A.split("").map(c => `<span class="c">${shift(c, key)}</span>`).join("");
      o.textContent = (dir > 0 ? "Ciphertext: " : "Plaintext: ") + shift(m.value, dir * key);
    };
    $(".dec", w).addEventListener("click", e => { dir = -dir; e.target.textContent = dir > 0 ? "Decrypt instead" : "Encrypt instead"; run(); });
    $(".brute", w).addEventListener("click", () => {
      const ct = shift(m.value, key()); bf.style.display = "block";
      bf.textContent = Array.from({ length: 26 }, (_, i) => `key ${String(i).padStart(2, " ")}: ${shift(ct, -i)}`).join("\n");
    });
    const key = () => +k.value;
    [m, k].forEach(i => i.addEventListener("input", run)); run();
  }

  const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.77, 4.0, 2.4, 6.7, 7.5, 1.9, 0.095, 6.0, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2.0, 0.074];
  function frequency(w) {
    w.classList.add("wdg");
    const sample = w.dataset.text || "WKH TXLFN EURZQ IRA MXPSV RYHU WKH ODCB GRJ. FUBSWRJUDSKB LV WKH DUW RI NHHSLQJ VHFUHWV, DQG HYHUB VHFUHW OHDYHV D IRRWSULQW LQ WKH OHWWHUV LW XVHV.";
    w.innerHTML = `<div class="wdg-title">Frequency analysis: crack a cipher by counting letters</div>
      <label>Ciphertext (paste your own)<textarea class="t" rows="3">${esc(sample)}</textarea></label>
      <div class="freq f"></div><div class="freq-l">${A.split("").map(c => `<span>${c}</span>`).join("")}</div>
      <div class="note">Gold bars: letter counts in the ciphertext. In ordinary English, E, T and A are the most common letters.</div>
      <div class="out g"></div>`;
    const t = $(".t", w);
    const run = () => {
      const s = t.value.toUpperCase().replace(/[^A-Z]/g, ""); const c = new Array(26).fill(0);
      for (const ch of s) c[A.indexOf(ch)]++;
      const max = Math.max(1, ...c);
      $(".f", w).innerHTML = c.map((n, i) => `<div style="height:${(100 * n / max).toFixed(0)}%" title="${A[i]}: ${n}"></div>`).join("");
      // best Caesar guess by chi-squared against English
      let best = 0, bestScore = Infinity;
      for (let k = 0; k < 26; k++) {
        let chi = 0; for (let i = 0; i < 26; i++) { const exp = EN[i] / 100 * s.length; const obs = c[(i + k) % 26]; chi += exp ? (obs - exp) ** 2 / exp : 0; }
        if (chi < bestScore) { bestScore = chi; best = k; }
      }
      const top = c.map((n, i) => [n, A[i]]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]).join(", ");
      $(".g", w).textContent = s.length < 20 ? "Type a longer ciphertext; frequency analysis needs enough letters to see the pattern."
        : `Most common letters: ${top}\nIf this is a Caesar cipher, the best-fitting shift is ${best}:\n${shift(t.value, -best)}`;
    };
    t.addEventListener("input", run); run();
  }

  function fmtTime(log10sec) {
    const units = [["seconds", 0], ["minutes", Math.log10(60)], ["hours", Math.log10(3600)], ["days", Math.log10(86400)], ["years", Math.log10(31557600)]];
    let u = units[0];
    for (const x of units) if (log10sec >= x[1]) u = x;
    const v = log10sec - u[1];
    if (u[0] === "years" && v > 6) {
      const ageUniverse = Math.log10(1.38e10);
      return `about 10^${v.toFixed(0)} years` + (v > ageUniverse ? ` (the universe is about 1.4 × 10^10 years old)` : "");
    }
    return `about ${Number((10 ** v).toPrecision(3)).toLocaleString()} ${u[0]}`;
  }
  function keyspace(w) {
    w.classList.add("wdg");
    w.innerHTML = `<div class="wdg-title">How long would it take to try every key?</div>
      <div class="row"><label>Key length: <b class="bv">56</b> bits<input type="range" class="b" min="4" max="256" value="${+w.dataset.bits || 56}"></label>
      <label>Attacker speed<select class="r">
        <option value="3">a person with a notebook (1,000 guesses/s)</option>
        <option value="9" selected>a fast computer (1 billion guesses/s)</option>
        <option value="12">a large cluster (1 trillion guesses/s)</option>
        <option value="18">an imaginary super-attacker (10^18 guesses/s)</option></select></label></div>
      <div class="out o"></div><div class="bar"><i class="bi"></i></div>
      <div class="note">Each extra bit doubles the number of possible keys. On average an attacker finds the key after searching half of them. This assumes the key was chosen at random and the algorithm has no shortcut.</div>`;
    const b = $(".b", w), r = $(".r", w), o = $(".o", w);
    const run = () => {
      const n = +b.value; $(".bv", w).textContent = n;
      const log10keys = n * Math.log10(2), log10avg = (n - 1) * Math.log10(2), log10sec = log10avg - +r.value;
      o.textContent = `Possible keys: 2^${n} ≈ 10^${log10keys.toFixed(1)}\nAverage time to find the key: ${log10sec < 0 ? "less than a second" : fmtTime(log10sec)}`;
      $(".bi", w).style.width = Math.min(100, Math.max(2, (log10sec + 3) / 60 * 100)).toFixed(1) + "%";
    };
    [b, r].forEach(i => i.addEventListener("input", run)); run();
  }

  function clock(w) {
    w.classList.add("wdg");
    w.innerHTML = `<div class="wdg-title">Clock arithmetic (modular arithmetic)</div>
      <div class="row"><label>Start at<input type="text" class="s" value="9"></label><label>Add<input type="text" class="a" value="5"></label>
      <label>Clock size (modulus)<input type="text" class="n" value="12"></label></div>
      <svg class="clockface" viewBox="-110 -110 220 220" aria-label="clock"></svg>
      <div class="out o"></div>`;
    const s = $(".s", w), a = $(".a", w), n = $(".n", w), o = $(".o", w), svg = $("svg", w);
    const run = () => {
      const N = Math.max(2, Math.min(60, parseInt(n.value) || 12)), S = parseInt(s.value) || 0, D = parseInt(a.value) || 0;
      const r = ((S + D) % N + N) % N;
      let h = `<circle r="100" class="d-box"/>`;
      for (let i = 0; i < N; i++) {
        const ang = (i / N) * 2 * Math.PI - Math.PI / 2, x = 82 * Math.cos(ang), y = 82 * Math.sin(ang);
        const on = i === r, st = i === ((S % N) + N) % N;
        h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${N > 24 ? 5 : 10}" class="${on ? "i-sun" : st ? "i-sky" : "i-paper"}" stroke="currentColor" stroke-width="0.6"/>`;
        if (N <= 24) h += `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" class="i-text sm">${i}</text>`;
      }
      const ang = (r / N) * 2 * Math.PI - Math.PI / 2;
      h += `<line x1="0" y1="0" x2="${(60 * Math.cos(ang)).toFixed(1)}" y2="${(60 * Math.sin(ang)).toFixed(1)}" class="i-line"/><circle r="4" class="i-ink"/>`;
      svg.innerHTML = h;
      o.textContent = `${S} + ${D} = ${S + D} in ordinary arithmetic\n${S} + ${D} ≡ ${r} (mod ${N}) on a clock with ${N} positions`;
    };
    [s, a, n].forEach(i => i.addEventListener("input", run)); run();
  }

  function binary(w) {
    w.classList.add("wdg");
    w.innerHTML = `<div class="wdg-title">Text → numbers → bits</div>
      <label>Type a word<input type="text" class="t" maxlength="16" value="${esc(w.dataset.text || "Hi")}"></label>
      <div class="out o"></div><div class="note">Computers store each character as a number, and each number as a pattern of 0s and 1s (bits). Encryption works on these bits.</div>`;
    const t = $(".t", w), o = $(".o", w);
    const run = () => {
      const bytes = Array.from(new TextEncoder().encode(t.value));
      o.textContent = bytes.length ? bytes.map(b => `${String.fromCharCode(b).padEnd(2)} → ${String(b).padStart(3)} → ${b.toString(2).padStart(8, "0")}`).join("\n") + `\n\n${bytes.length * 8} bits in total` : "(empty)";
    };
    t.addEventListener("input", run); run();
  }

  function entropy(w) {
    w.classList.add("wdg");
    w.innerHTML = `<div class="wdg-title">Entropy of a randomly chosen secret</div>
      <div class="row"><label>Choose from<select class="set">
        <option value="10">digits 0–9 (10 symbols), like a PIN</option>
        <option value="26">lowercase letters (26)</option>
        <option value="62" selected>letters + digits (62)</option>
        <option value="94">all keyboard characters (94)</option>
        <option value="7776">whole words from a 7,776-word list (diceware)</option></select></label>
      <label>Length (symbols): <b class="lv">8</b><input type="range" class="len" min="1" max="24" value="8"></label></div>
      <div class="out o"></div><div class="bar"><i class="bi"></i></div>
      <div class="note">This number is only true if every symbol is picked <b>at random</b>. A password that humans choose ("Summer2024!") has far less entropy than its length suggests, because attackers guess common patterns first.</div>`;
    const set = $(".set", w), len = $(".len", w), o = $(".o", w);
    const run = () => {
      const N = +set.value, L = +len.value; $(".lv", w).textContent = L;
      const bits = L * Math.log2(N);
      o.textContent = `${N}^${L} possible secrets\nEntropy = ${L} × log₂(${N}) ≈ ${bits.toFixed(1)} bits`;
      $(".bi", w).style.width = Math.min(100, bits / 128 * 100).toFixed(1) + "%";
    };
    [set, len].forEach(i => i.addEventListener("input", run)); run();
  }

  // <div data-widget="sorter" data-title="Encryption or hashing?" data-cats='["Encryption","Hashing"]'
  //      data-items='[["Reading your WhatsApp message on Bob's phone","Encryption","why..."], ...]'></div>
  function sorter(w) {
    w.classList.add("wdg", "sorter");
    let cats = [], items = [];
    try { cats = JSON.parse(w.dataset.cats || "[]"); items = JSON.parse(w.dataset.items || "[]"); } catch (e) { w.textContent = "Sorter data could not be read."; return; }
    w.innerHTML = `<div class="wdg-title">${esc(w.dataset.title || "Sort these")}</div>
      <p class="small">Pick a scenario, then choose its category.</p>
      <div class="items"></div><div class="row cats"></div><div class="out o">Choose a scenario above.</div><div class="note sc"></div>`;
    const box = $(".items", w), cb = $(".cats", w), o = $(".o", w); let cur = -1, right = 0, done = 0;
    items.forEach((it, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = it[0]; b.addEventListener("click", () => { cur = i; $$("button", box).forEach(x => x.style.outline = ""); b.style.outline = "2px solid var(--vol)"; o.textContent = it[0]; }); box.appendChild(b); });
    cats.forEach(c => { const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = c; b.addEventListener("click", () => {
      if (cur < 0) return; const it = items[cur], ib = $$("button", box)[cur]; if (ib.classList.contains("right") || ib.classList.contains("wrong")) return;
      const ok = c === it[1]; ib.classList.add(ok ? "right" : "wrong"); done++; if (ok) right++;
      o.textContent = (ok ? "Correct. " : `Not quite: this is ${it[1]}. `) + (it[2] || "");
      $(".sc", w).textContent = `Score: ${right} / ${done} of ${items.length}`; }); cb.appendChild(b); });
  }

  function xorBits(w) {
    w.classList.add("wdg");
    w.innerHTML = `<div class="wdg-title">XOR: the switch that undoes itself</div>
      <div class="row"><label>Message bits<input type="text" class="m" value="10110010"></label><label>Key bits<input type="text" class="k" value="01101100"></label></div>
      <div class="out o"></div><div class="note">XOR flips a message bit wherever the key has a 1. Doing it again with the same key flips it back. Volume 2 shows how real ciphers build on this.</div>`;
    const m = $(".m", w), k = $(".k", w), o = $(".o", w);
    const run = () => {
      const a = m.value.replace(/[^01]/g, ""), b = k.value.replace(/[^01]/g, ""), n = Math.min(a.length, b.length);
      const x = Array.from({ length: n }, (_, i) => a[i] ^ b[i]).join(""), back = Array.from({ length: n }, (_, i) => x[i] ^ b[i]).join("");
      o.textContent = `message      ${a.slice(0, n)}\nkey          ${b.slice(0, n)}\nmessage⊕key  ${x}   ← ciphertext\nciphertext⊕key ${back} ← message again`;
    };
    [m, k].forEach(i => i.addEventListener("input", run)); run();
  }

  const REG = { caesar, frequency, keyspace, clock, binary, entropy, sorter, "xor-bits": xorBits };
  document.addEventListener("DOMContentLoaded", () => {
    $$("[data-widget]").forEach(w => { const f = REG[w.dataset.widget]; if (f && !w.dataset.ready) { w.dataset.ready = "1"; try { f(w); } catch (e) { w.textContent = "This interactive demo could not start: " + e.message; } } });
  });
})();
