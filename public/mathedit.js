// ===== the maths editor, used by the calculator, the graph and the workspace calculator =====
// you type maths the normal way and it builds the real thing as you go:
//   /  (or :) makes a fraction, what you just typed goes on top     ^  a power, and you can write ANYTHING up there:
//   fractions, roots, brackets, other powers, as long as you like   _  a small index (log₂ 8)
//   sqrt, root and abs as words make the boxes, ( makes brackets that grow with what's inside them
// arrows move in and out of everything, up / down hop between the top and bottom of a fraction, and a space at the
// end of a power, root or fraction steps back out of it, so "x^2 + 1" types the way it reads.
// MX also reads what you wrote and works it out: parse() turns it into a little tree, compile() into a function
const MX = (() => {
  const isLetter = (v) => /^[a-zA-Z]$/.test(v);
  const isDigit = (v) => /^[0-9.]$/.test(v);
  const FNS = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'ln', 'log', 'exp',
    'floor', 'ceil', 'round', 'sign', 'min', 'max', 'mod', 'gcd', 'lcm', 'nCr', 'nPr', 'ans'];
  const BOXES = { sqrt: 'sqrt', root: 'nroot', abs: 'abs' };
  const SYMS = { pi: 'π', theta: 'θ', tau: 'τ', inf: '∞' };
  const NAMES = new Set([...FNS, ...Object.keys(BOXES), ...Object.keys(SYMS)]);
  const BY_LEN = [...NAMES].sort((a, b) => b.length - a.length);
  const TRIG = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot']);
  // what a typed key becomes. : is division the way it's written at school here
  const NORM = { '*': '·', '-': '−', '×': '·', '–': '−', '—': '−', '÷': '/', ':': '/' };
  // where a fraction's top stops when / grabs what's in front of it
  const STOP = new Set(['+', '−', '±', '·', '=', '<', '>', '≤', '≥', ',']);
  const CMP = new Set(['=', '<', '>', '≤', '≥']);
  const CONST = new Set(['π', 'τ', '∞', 'e']);

  // ---- the tree: a row is a list of things, boxes (fraction, power, root, brackets...) hold rows of their own ----
  function row(items = [], owner = null) {
    const r = { t: 'row', items: [], owner };
    put(r, 0, items);
    return r;
  }
  function put(r, i, nodes) {
    nodes.forEach((n) => (n.parent = r));
    r.items.splice(i, 0, ...nodes);
  }
  const cut = (r, i, n) => r.items.splice(i, n);
  function box(t, rows) {
    const n = { t, rows: [] };
    rows.forEach((items) => n.rows.push(row(items, n)));
    return n;
  }
  const C = (v) => ({ t: 'c', v });
  const F = (v) => ({ t: 'f', v });
  const frac = (a = [], b = []) => box('frac', [a, b]);
  const pow = (a = []) => box('pow', [a]);
  const sub = (a = []) => box('sub', [a]);
  const sqrt = (a = []) => box('sqrt', [a]);
  const nroot = (k = [], a = []) => box('nroot', [k, a]);
  const par = (a = []) => box('par', [a]);
  const abs = (a = []) => box('abs', [a]);
  const emptyBox = (n) => n.rows && n.rows.every((r) => !r.items.length);

  // saved form: plain JSON, strings for characters
  const ser = (r) => r.items.map((n) => (n.t === 'c' ? n.v : n.t === 'f' ? { f: n.v } : { t: n.t, r: n.rows.map(ser) }));
  const de = (arr) => (Array.isArray(arr) ? arr : []).map((x) => (typeof x === 'string' ? C(x) : x.f ? F(x.f) : box(x.t, (x.r || []).map(de))));

  // plain text form, for copy / paste: (1)/(2), x^(2), sqrt(x), root(3)(x), abs(x)
  function text(r) {
    const one = (rr) => rr.items.length === 1 && rr.items[0].t === 'c';
    return r.items.map((n) => {
      switch (n.t) {
        case 'c': return { '·': '*', '−': '-', '×': '*', 'π': 'pi', 'θ': 'theta', 'τ': 'tau', '∞': 'inf' }[n.v] || n.v;
        case 'f': return `${n.v} `;
        case 'frac': return `(${text(n.rows[0])})/(${text(n.rows[1])})`;
        case 'pow': return one(n.rows[0]) ? `^${text(n.rows[0])}` : `^(${text(n.rows[0])})`;
        case 'sub': return one(n.rows[0]) ? `_${text(n.rows[0])}` : `_(${text(n.rows[0])})`;
        case 'sqrt': return `sqrt(${text(n.rows[0])})`;
        case 'nroot': return `root(${text(n.rows[0])})(${text(n.rows[1])})`;
        case 'par': return `(${text(n.rows[0])})`;
        case 'abs': return `abs(${text(n.rows[0])})`;
        default: return '';
      }
    }).join('').replace(/ +$/, '');
  }

  // the start of what / takes as the top of the fraction: back to the last + − = , or a function name
  function operandStart(items, end) {
    let k = end;
    while (k > 0) {
      const n = items[k - 1];
      if ((n.t === 'c' && STOP.has(n.v)) || n.t === 'f') break;
      k--;
    }
    return k;
  }

  // reads plain text back into the tree (pasting, or text from somewhere else)
  function fromText(src) {
    const s = String(src).replace(/\*\*/g, '^').replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/\+\/-|\+-/g, '±').replace(/[\r\n\t]/g, ' ');
    let i = 0;
    const norm = (ch) => NORM[ch] || ch;
    function arg() {
      while (s[i] === ' ') i++;
      const ch = s[i];
      if (ch === undefined) return [];
      if (ch === '(') { i++; return group(')'); }
      if (ch === '{') { i++; return group('}'); }
      if (isDigit(ch)) {
        let j = i;
        while (j < s.length && isDigit(s[j])) j++;
        const out = [...s.slice(i, j)].map(C);
        i = j;
        return out;
      }
      if (ch === '-' || ch === '−') { i++; return [C('−'), ...arg()]; }
      i++;
      return [C(norm(ch))];
    }
    // 2^3^2 is 2^(3^2): a power right after a power goes up into it
    function powArg() {
      const b = arg();
      while (s[i] === ' ') i++;
      if (s[i] === '^') { i++; b.push(pow(powArg())); }
      return b;
    }
    function group(close) {
      const out = [];
      while (i < s.length) {
        const ch = s[i];
        if (ch === close) { i++; return out; }
        if (ch === ' ' || ch === ')' || ch === ']' || ch === '}') { i++; continue; }
        if (ch === '(' || ch === '[') { i++; out.push(par(group(ch === '(' ? ')' : ']'))); continue; }
        if (ch === '{') { i++; out.push(...group('}')); continue; }
        if (ch === '|') { i++; out.push(abs(group('|'))); continue; }
        if (ch === '_') { i++; out.push(sub(arg())); continue; }
        if (ch === '^') { i++; out.push(pow(powArg())); continue; }
        if (ch === '/' || ch === ':' || ch === '÷') {
          i++;
          const den = arg();
          const st = operandStart(out, out.length);
          let num = out.splice(st);
          if (num.length === 1 && num[0].t === 'par') num = num[0].rows[0].items.slice();
          out.push(frac(num, den));
          continue;
        }
        if (isLetter(ch)) {
          let j = i;
          while (j < s.length && isLetter(s[j])) j++;
          const run = s.slice(i, j);
          const name = BY_LEN.find((nm) => run.startsWith(nm));
          if (!name) { out.push(C(ch)); i++; continue; }
          i += name.length;
          if (name === 'sqrt') out.push(sqrt(arg()));
          else if (name === 'root') { const k = arg(); out.push(nroot(k, arg())); }
          else if (name === 'abs') out.push(abs(arg()));
          else if (SYMS[name]) out.push(C(SYMS[name]));
          else out.push(F(name));
          continue;
        }
        out.push(C(norm(ch)));
        i++;
      }
      return out;
    }
    return group(null);
  }

  // ---- drawing ----
  const span = (cls, txt) => {
    const e = document.createElement('span');
    e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  // brackets and root signs are svgs stretched to whatever they hold. they sit absolutely inside a span, otherwise the
  // svg's own shape (tall and thin) would decide how tall the line gets
  const tpl = document.createElement('template');
  const svg = (cls, view, d) => {
    tpl.innerHTML = `<span class="${cls}"><svg viewBox="${view}" preserveAspectRatio="none"><path d="${d}"/></svg></span>`;
    return tpl.content.firstChild;
  };
  function charCls(n, prev) {
    const v = n.v;
    if (isDigit(v) || v === 'π' || v === 'τ' || v === '∞') return 'mn';
    if (isLetter(v) || v === 'θ') return 'mv';
    if (v === '−' || v === '+' || v === '±') return !prev || (prev.t === 'c' && STOP.has(prev.v)) || prev.t === 'f' ? 'mo mu' : 'mo';
    if (v === ',') return 'mpu';
    if (STOP.has(v) || v === '×') return 'mo';
    return 'mn';
  }
  function draw(r, cx) {
    const el = span(r.items.length ? 'mr' : 'mr mempty');
    el._row = r;
    r._el = el;
    const here = cx.cur && cx.cur.r === r;
    const sel = cx.sel && cx.sel.r === r ? cx.sel : null;
    r.items.forEach((n, i) => {
      if (here && cx.cur.i === i) el.appendChild(span('mcur'));
      const e = drawNode(n, r.items[i - 1], cx);
      if (sel && i >= sel.a && i < sel.b) e.classList.add('msel');
      el.appendChild(e);
    });
    if (here && cx.cur.i === r.items.length) el.appendChild(span('mcur'));
    return el;
  }
  function drawNode(n, prev, cx) {
    let e;
    const sub2 = (rr, cls) => { const x = draw(rr, cx); x.classList.add(cls); return x; };
    switch (n.t) {
      case 'c': e = span(charCls(n, prev), n.v); break;
      case 'f': e = span('mf', n.v); break;
      case 'frac': e = span('mfrac'); e.append(sub2(n.rows[0], 'num'), sub2(n.rows[1], 'den')); break;
      case 'pow': e = span('msup'); e.append(draw(n.rows[0], cx)); break;
      case 'sub': e = span('msub'); e.append(draw(n.rows[0], cx)); break;
      case 'sqrt': case 'nroot':
        e = span('msqrt');
        if (n.t === 'nroot') e.append(sub2(n.rows[0], 'idx'));
        e.append(svg('rad', '0 0 20 100', 'M1 62 L6 54 L11 97 L19 1'), sub2(n.rows[n.rows.length - 1], 'body'));
        break;
      case 'par': e = span('mpar'); e.append(svg('lp', '0 0 10 100', 'M8 1 Q0 50 8 99'), draw(n.rows[0], cx), svg('rp', '0 0 10 100', 'M2 1 Q10 50 2 99')); break;
      case 'abs': e = span('mabs'); e.append(span('bar'), draw(n.rows[0], cx), span('bar')); break;
      default: e = span('mn', '?');
    }
    e._node = n;
    n._el = e;
    return e;
  }
  // a tall power (a fraction in it, big brackets) gets lifted until it sits above the middle of what it's on,
  // and a power on something tall (a fraction, big brackets) goes up to its top, like on paper
  // how much bigger it looks on screen than its own size (the workspace board can be zoomed)
  const zoomOf = (el) => (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1) || 1;
  function fix(root) {
    const k = zoomOf(root);
    for (const s of [...root.querySelectorAll('.msup')].reverse()) {
      s.style.verticalAlign = '';
      let p = s.previousElementSibling;
      while (p && p.classList.contains('mcur')) p = p.previousElementSibling;
      if (!p) continue;
      const box = (s.firstElementChild || s).getBoundingClientRect(), pr = p.getBoundingClientRect();
      let up = box.bottom - (pr.top + pr.height * 0.6);
      if (/\bm(frac|par|sqrt|abs)\b/.test(p.className)) up = Math.max(up, box.top - pr.top + 1);
      if (up > 0.5) s.style.verticalAlign = `${(parseFloat(getComputedStyle(s).verticalAlign) || 0) + up / k}px`;
    }
  }
  // draws saved maths that you can't edit (the calculator's tape). nodes in the saved form
  function render(arr, cls = '') {
    const host = span(`mx static ${cls}`);
    const el = draw(row(de(arr)), {});
    el.classList.add('mroot');
    host.append(el);
    requestAnimationFrame(() => host.isConnected && fix(el));
    return host;
  }

  // ---- the editor ----
  class Field {
    constructor(host, o = {}) {
      this.o = o;
      this.host = host;
      host.classList.add('mx', 'live');
      this.view = span('mxv');
      this.ta = document.createElement('textarea');
      this.ta.className = 'mxin';
      this.ta.spellcheck = false;
      this.ta.rows = 1;
      for (const a of ['autocomplete', 'autocorrect', 'autocapitalize']) this.ta.setAttribute(a, 'off');
      host.replaceChildren(this.view, this.ta);
      this.root = row();
      this.cur = { r: this.root, i: 0 };
      this.anchor = null;
      this.undos = [];
      this.redos = [];
      this.focused = false;
      host.addEventListener('mousedown', (e) => this.down(e));
      this.ta.addEventListener('focus', () => { this.focused = true; host.classList.add('focus'); this.render(); this.o.onFocus?.(this); });
      this.ta.addEventListener('blur', () => { this.focused = false; host.classList.remove('focus'); this.anchor = null; this.render(); this.o.onBlur?.(this); });
      this.ta.addEventListener('keydown', (e) => this.key(e));
      this.ta.addEventListener('input', (e) => { if (!e.isComposing) this.flush(); });
      this.ta.addEventListener('compositionend', () => this.flush());
      this.ta.addEventListener('copy', (e) => this.copy(e, false));
      this.ta.addEventListener('cut', (e) => this.copy(e, true));
      this.ta.addEventListener('paste', (e) => { e.preventDefault(); this.paste(e.clipboardData.getData('text/plain')); });
      this.render();
    }

    // ---- outside use ----
    get value() { return ser(this.root); }
    set value(arr) { this.root = row(de(arr)); this.cur = { r: this.root, i: this.root.items.length }; this.anchor = null; this.render(); }
    get items() { return this.root.items; }
    get text() { return text(this.root); }
    set text(s) { this.value = ser(row(fromText(s))); }
    isEmpty() { return !this.root.items.length; }
    focus() { this.ta.focus({ preventScroll: true }); }
    blur() { this.ta.blur(); }
    clear() { if (this.isEmpty()) return; this.save(); this.root = row(); this.cur = { r: this.root, i: 0 }; this.anchor = null; this.changed(); }
    insert(arr) { this.save(); this.takeSel(); const ns = de(arr); put(this.cur.r, this.cur.i, ns); this.cur.i += ns.length; this.changed(); }
    paste(t) { if (!t) return; this.save(); this.takeSel(); const ns = fromText(t); put(this.cur.r, this.cur.i, ns); this.cur.i += ns.length; this.changed(); }
    // the keypad buttons
    cmd(c) {
      switch (c) {
        case 'left': return this.move(-1);
        case 'right': return this.move(1);
        case 'back': return this.back();
        case 'clear': return this.clear();
        case 'frac': return this.type('/');
        case 'pow': return this.type('^');
        case 'sq': this.type('^'); this.type('2'); this.exit(1); return this.render();
        case 'exp': this.type('e'); return this.type('^');
        case 'ans': return this.insert([{ f: 'ans' }]);
        case 'sqrt': case 'nroot': case 'abs': {
          this.save();
          const got = this.takeSel() || [];
          const b = c === 'sqrt' ? sqrt(got) : c === 'nroot' ? nroot([], got) : abs(got);
          put(this.cur.r, this.cur.i, [b]);
          this.cur = got.length && c !== 'nroot' ? { r: this.cur.r, i: this.cur.i + 1 } : { r: b.rows[0], i: 0 };
          return this.changed();
        }
        default:
          if (FNS.includes(c)) {
            this.save();
            const got = this.takeSel() || [];
            const p = par(got);
            put(this.cur.r, this.cur.i, [F(c), p]);
            this.cur = got.length ? { r: this.cur.r, i: this.cur.i + 2 } : { r: p.rows[0], i: 0 };
            return this.changed();
          }
          for (const ch of c) this.type(ch);
      }
    }

    // ---- undo ----
    path() {
      const p = [];
      let r = this.cur.r;
      while (r.owner) { const n = r.owner; p.unshift([n.parent.items.indexOf(n), n.rows.indexOf(r)]); r = n.parent; }
      return { p, i: this.cur.i };
    }
    goPath({ p, i }) {
      try {
        let r = this.root;
        for (const [k, s] of p) r = r.items[k].rows[s];
        this.cur = { r, i: Math.min(i, r.items.length) };
      } catch { this.cur = { r: this.root, i: this.root.items.length }; }
    }
    snap() { return { s: ser(this.root), p: this.path() }; }
    save() { this.undos.push(this.snap()); if (this.undos.length > 200) this.undos.shift(); this.redos = []; }
    load(sn) { this.root = row(de(sn.s)); this.goPath(sn.p); this.anchor = null; }
    undo() { const sn = this.undos.pop(); if (!sn) return; this.redos.push(this.snap()); this.load(sn); this.changed(); }
    redo() { const sn = this.redos.pop(); if (!sn) return; this.undos.push(this.snap()); this.load(sn); this.changed(); }
    changed() { this.render(); this.o.onChange?.(this); }

    // ---- selection (always inside one row) ----
    sel() {
      if (!this.anchor || this.anchor.r !== this.cur.r || this.anchor.i === this.cur.i) return null;
      return { r: this.cur.r, a: Math.min(this.anchor.i, this.cur.i), b: Math.max(this.anchor.i, this.cur.i) };
    }
    takeSel() {
      const s = this.sel();
      this.anchor = null;
      if (!s) return null;
      const out = cut(s.r, s.a, s.b - s.a);
      this.cur = { r: s.r, i: s.a };
      return out;
    }
    selText() { const s = this.sel(); return text(s ? { items: s.r.items.slice(s.a, s.b) } : this.root); }
    copy(e, cutting) {
      e.preventDefault();
      e.clipboardData.setData('text/plain', this.selText());
      if (cutting && this.sel()) { this.save(); this.takeSel(); this.changed(); }
    }
    extend(d) {
      if (!this.anchor) this.anchor = { ...this.cur };
      const { r, i } = this.cur;
      const j = Math.max(0, Math.min(r.items.length, i + d));
      if (j === i && r.owner && this.anchor.r === r) {
        // at the edge of a box: grow the selection to the whole box
        const own = r.owner, pr = own.parent, pi = pr.items.indexOf(own);
        this.anchor = { r: pr, i: d > 0 ? pi : pi + 1 };
        this.cur = { r: pr, i: d > 0 ? pi + 1 : pi };
      } else this.cur = { r, i: j };
      this.render();
    }

    // ---- keys ----
    key(e) {
      if (e.isComposing) return;
      // AltGr is Ctrl+Alt on Windows, and that's how you type ^ | { } on a Bosnian keyboard, so it isn't a shortcut
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); }
        else if (k === 'y') { e.preventDefault(); this.redo(); }
        else if (k === 'a') { e.preventDefault(); this.anchor = { r: this.root, i: 0 }; this.cur = { r: this.root, i: this.root.items.length }; this.render(); }
        else if (k === 'c' || k === 'x') {
          // the hidden box needs something selected for copy to happen at all
          this.ta.value = this.selText() || ' ';
          this.ta.select();
          setTimeout(() => (this.ta.value = ''), 0);
        }
        return;
      }
      switch (e.key) {
        case 'ArrowLeft': case 'ArrowRight': e.preventDefault(); return this.move(e.key === 'ArrowRight' ? 1 : -1, e.shiftKey);
        case 'ArrowUp': case 'ArrowDown': e.preventDefault(); return this.vert(e.key === 'ArrowDown' ? 1 : -1);
        case 'Home': case 'End': e.preventDefault(); return this.edge(e.key === 'End', e.shiftKey);
        case 'Backspace': e.preventDefault(); return this.back();
        case 'Delete': e.preventDefault(); return this.del();
        case 'Enter': e.preventDefault(); return this.o.onEnter?.(this, e);
      }
      // the numpad's decimal key types a comma on a Bosnian keyboard
      if (e.code === 'NumpadDecimal') { e.preventDefault(); this.type('.'); }
    }
    flush() {
      const v = this.ta.value;
      this.ta.value = '';
      for (const ch of v) this.type(ch);
    }

    type(ch) {
      ch = NORM[ch] || ch;
      // +/- written out the long way: the / after the + made an empty fraction, the − now turns all of it into ±
      const pm = this.pmWait;
      this.pmWait = null;
      if (pm && ch === '−' && this.cur.r === pm.rows[0] && emptyBox(pm) && pm.parent) {
        const pr = pm.parent, fi = pr.items.indexOf(pm);
        if (fi > 0 && pr.items[fi - 1].t === 'c' && pr.items[fi - 1].v === '+') {
          this.save();
          cut(pr, fi - 1, 2);
          put(pr, fi - 1, [C('±')]);
          this.cur = { r: pr, i: fi };
          return this.changed();
        }
      }
      if (ch === ' ') return this.space();
      if (/[\r\n\t]/.test(ch)) return;
      // a small index only holds letters and digits: anything else (k_1, k_2 =) steps out of it first
      if (this.cur.r.owner?.t === 'sub' && this.cur.i === this.cur.r.items.length && !this.anchor && !/^[a-zA-Z0-9]$/.test(ch)) this.exit(1);
      this.save();
      const got = this.takeSel();
      const { r } = this.cur;
      let { i } = this.cur;
      const go = (rr, ii) => { this.cur = { r: rr, i: ii }; };
      if (ch === '/') {
        let num = got;
        if (!num) {
          const s = operandStart(r.items, i);
          num = cut(r, s, i - s);
          i = s;
          if (num.length === 1 && num[0].t === 'par') num = num[0].rows[0].items.slice();
        }
        const f = frac(num, []);
        put(r, i, [f]);
        go(f.rows[num.length ? 1 : 0], 0);
        // a / right after a + might be the start of +/-
        if (!got && !num.length && i > 0 && r.items[i - 1].t === 'c' && r.items[i - 1].v === '+') this.pmWait = f;
      } else if (ch === '^' || ch === '_') {
        if (got) { put(r, i, got); i += got.length; }
        const n = (ch === '^' ? pow : sub)([]);
        put(r, i, [n]);
        go(n.rows[0], 0);
      } else if (ch === '(' || ch === '[' || ch === '{') {
        // brackets take in everything after the cursor until you type the ) where they should end
        const inside = got || cut(r, i, r.items.length - i);
        const p = par(inside);
        put(r, i, [p]);
        if (got) go(r, i + 1); else go(p.rows[0], 0);
      } else if (ch === ')' || ch === ']' || ch === '}') {
        if (got) { put(r, i, got); i += got.length; }
        const own = r.owner;
        if (own && own.t === 'par') {
          const rest = cut(r, i, r.items.length - i);
          const pr = own.parent, pi = pr.items.indexOf(own);
          put(pr, pi + 1, rest);
          go(pr, pi + 1);
        } else {
          // no open bracket here, so everything before the cursor gets wrapped
          put(r, 0, [par(cut(r, 0, i))]);
          go(r, 1);
        }
      } else if (ch === '|') {
        const own = r.owner;
        if (!got && own && own.t === 'abs' && i === r.items.length) { const pr = own.parent; go(pr, pr.items.indexOf(own) + 1); }
        else { const a = abs(got || []); put(r, i, [a]); if (got) go(r, i + 1); else go(a.rows[0], 0); }
      } else {
        put(r, i, [C(ch)]);
        go(r, i + 1);
        const prev = i > 0 && r.items[i - 1].t === 'c' ? r.items[i - 1].v : null;
        // two keys that make one sign: <= is ≤, >= is ≥, +- is ±
        const pair = { '<=': '≤', '>=': '≥', '+−': '±' }[`${prev}${ch}`];
        if (isLetter(ch)) this.words();
        else if (pair) {
          cut(r, i - 1, 2);
          put(r, i - 1, [C(pair)]);
          go(r, i);
        }
      }
      this.changed();
    }
    // letters that spell a function or a word turn into it: sin, ln, sqrt, pi...
    words() {
      const { r, i } = this.cur;
      let k = i, s = '';
      while (k > 0 && r.items[k - 1].t === 'c' && isLetter(r.items[k - 1].v)) s = r.items[--k].v + s;
      const tries = [];
      if (k > 0 && r.items[k - 1].t === 'f') tries.push([k - 1, r.items[k - 1].v + s]); // sin + h = sinh
      for (let j = 0; j <= s.length - 2; j++) tries.push([k + j, s.slice(j)]);
      for (const [at, w] of tries) {
        if (!NAMES.has(w)) continue;
        cut(r, at, i - at);
        if (BOXES[w]) {
          const b = w === 'sqrt' ? sqrt() : w === 'root' ? nroot() : abs();
          put(r, at, [b]);
          this.cur = { r: b.rows[0], i: 0 };
        } else {
          put(r, at, [SYMS[w] ? C(SYMS[w]) : F(w)]);
          this.cur = { r, i: at + 1 };
        }
        return true;
      }
      return false;
    }
    // space at the end of a power, root or the bottom of a fraction steps out of it. anywhere else it does nothing
    space() {
      const { r, i } = this.cur, own = r.owner;
      if (!own || this.anchor || i < r.items.length) return;
      const k = own.rows.indexOf(r);
      if (own.t === 'nroot' && k === 0) this.cur = { r: own.rows[1], i: 0 };
      else if (['pow', 'sub', 'sqrt', 'nroot'].includes(own.t) || (own.t === 'frac' && k === 1)) this.exit(1);
      else return;
      this.render();
    }

    // ---- moving ----
    move(d, shift) {
      this.pmWait = null;
      if (shift) return this.extend(d);
      const s = this.sel();
      if (s) { this.anchor = null; this.cur = { r: s.r, i: d < 0 ? s.a : s.b }; return this.render(); }
      this.anchor = null;
      const { r, i } = this.cur;
      if (d > 0) {
        if (i < r.items.length) {
          const n = r.items[i];
          this.cur = n.rows ? { r: n.rows[0], i: 0 } : { r, i: i + 1 };
        } else this.exit(1);
      } else if (i > 0) {
        const n = r.items[i - 1];
        if (n.rows) { const rr = n.rows[n.rows.length - 1]; this.cur = { r: rr, i: rr.items.length }; }
        else this.cur = { r, i: i - 1 };
      } else this.exit(-1);
      this.render();
    }
    exit(d) {
      const { r } = this.cur, own = r.owner;
      if (!own) return;
      const k = own.rows.indexOf(r);
      if (own.t === 'nroot' && d > 0 && k === 0) { this.cur = { r: own.rows[1], i: 0 }; return; }
      if (own.t === 'nroot' && d < 0 && k === 1) { this.cur = { r: own.rows[0], i: own.rows[0].items.length }; return; }
      const pr = own.parent, pi = pr.items.indexOf(own);
      this.cur = { r: pr, i: d > 0 ? pi + 1 : pi };
    }
    edge(end, shift) {
      this.pmWait = null;
      if (shift) {
        if (!this.anchor) this.anchor = { ...this.cur };
        if (this.anchor.r === this.cur.r) this.cur = { r: this.cur.r, i: end ? this.cur.r.items.length : 0 };
      } else {
        this.anchor = null;
        this.cur = { r: this.root, i: end ? this.root.items.length : 0 };
      }
      this.render();
    }
    caretX() { return this.view.querySelector('.mcur')?.getBoundingClientRect().left ?? 0; }
    nearest(r, x) {
      const it = r.items;
      if (!it.length || !it[0]._el) return 0;
      let best = 0, bd = Infinity;
      for (let i = 0; i <= it.length; i++) {
        const bx = i < it.length ? it[i]._el.getBoundingClientRect().left : it[it.length - 1]._el.getBoundingClientRect().right;
        if (Math.abs(bx - x) < bd) { bd = Math.abs(bx - x); best = i; }
      }
      return best;
    }
    vert(d) {
      this.pmWait = null;
      this.anchor = null;
      const x = this.caretX();
      let r = this.cur.r;
      while (r.owner) {
        const own = r.owner, k = own.rows.indexOf(r);
        if (own.t === 'frac' && k === (d < 0 ? 1 : 0)) { const to = own.rows[d < 0 ? 0 : 1]; this.cur = { r: to, i: this.nearest(to, x) }; return this.render(); }
        if ((own.t === 'pow' && d > 0) || (own.t === 'sub' && d < 0)) { const pr = own.parent; this.cur = { r: pr, i: pr.items.indexOf(own) + 1 }; return this.render(); }
        if (own.t === 'nroot' && k === 0 && d > 0) { this.cur = { r: own.rows[1], i: 0 }; return this.render(); }
        r = own.parent;
      }
      // nothing above or below: up goes into a power right next to the cursor, down into a small index
      const { r: cr, i } = this.cur;
      const want = d < 0 ? 'pow' : 'sub';
      for (const [n, atEnd] of [[cr.items[i - 1], true], [cr.items[i], false]]) {
        if (n && n.t === want) { const rr = n.rows[0]; this.cur = { r: rr, i: atEnd ? rr.items.length : 0 }; return this.render(); }
      }
      (d < 0 ? this.o.onUpOut : this.o.onDownOut)?.(this);
    }

    // ---- deleting ----
    unwrap(own, from, atEnd) {
      const pr = own.parent, pi = pr.items.indexOf(own);
      cut(pr, pi, 1);
      const items = [];
      let at = 0;
      for (const rr of own.rows) {
        if (rr === from) at = items.length + (atEnd ? rr.items.length : 0);
        items.push(...rr.items);
      }
      put(pr, pi, items);
      this.cur = { r: pr, i: pi + at };
    }
    back() {
      this.pmWait = null;
      if (this.sel()) { this.save(); this.takeSel(); return this.changed(); }
      this.anchor = null;
      const { r, i } = this.cur;
      if (i > 0) {
        const n = r.items[i - 1];
        if (n.rows && !emptyBox(n)) {
          // step into the box from the right instead of deleting all of it at once
          const rr = n.rows[n.rows.length - 1];
          this.cur = { r: rr, i: rr.items.length };
          return this.render();
        }
        this.save();
        cut(r, i - 1, 1);
        this.cur.i = i - 1;
        if (n.t === 'f') {
          // sinh -> sin -> si: a function loses one letter at a time
          const w = [...n.v.slice(0, -1)].map(C);
          put(r, i - 1, w);
          this.cur.i = i - 1 + w.length;
          if (w.length) this.words();
        }
      } else if (r.owner) {
        // at the start of a box: the box goes, what was inside it stays
        this.save();
        this.unwrap(r.owner, r, false);
      } else {
        if (!r.items.length) this.o.onBackspaceEmpty?.(this);
        return;
      }
      this.changed();
    }
    del() {
      this.pmWait = null;
      if (this.sel()) { this.save(); this.takeSel(); return this.changed(); }
      const { r, i } = this.cur;
      if (i < r.items.length) {
        const n = r.items[i];
        if (n.rows && !emptyBox(n)) { this.cur = { r: n.rows[0], i: 0 }; return this.render(); }
        this.save();
        cut(r, i, 1);
      } else if (r.owner) {
        this.save();
        this.unwrap(r.owner, r, true);
      } else return;
      this.changed();
    }

    // ---- mouse ----
    hit(x, t) {
      let el = t;
      while (el && el !== this.host && !el._row && !el._node) el = el.parentElement;
      if (!el || el === this.host || !this.host.contains(el)) return { r: this.root, i: this.nearest(this.root, x) };
      if (el._row) return { r: el._row, i: this.nearest(el._row, x) };
      const n = el._node, r = n.parent, i = r.items.indexOf(n), b = el.getBoundingClientRect();
      return { r, i: x > b.left + b.width / 2 ? i + 1 : i };
    }
    down(e) {
      if (e.button !== 0) return;
      e.preventDefault();
      if (!this.focused) this.focus();
      const p = this.hit(e.clientX, e.target);
      this.cur = p;
      this.anchor = null;
      this.render();
      const from = p;
      const move = (ev) => this.dragTo(from, this.hit(ev.clientX, document.elementFromPoint(ev.clientX, ev.clientY)));
      const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up);
    }
    // dragging across boxes selects whole boxes in the row they share
    dragTo(A, q) {
      const ups = (r) => { const out = []; while (r) { out.push(r); r = r.owner ? r.owner.parent : null; } return out; };
      const uq = ups(q.r);
      const common = ups(A.r).find((r) => uq.includes(r));
      const lift = (p) => {
        if (p.r === common) return { i: p.i, lifted: false };
        let r = p.r, n;
        while (r !== common) { n = r.owner; r = n.parent; }
        return { i: common.items.indexOf(n), lifted: true };
      };
      const a = lift(A), b = lift(q);
      let ai, bi;
      if (b.i > a.i || (b.i === a.i && b.lifted)) { ai = a.i; bi = b.lifted ? b.i + 1 : b.i; }
      else { ai = a.lifted ? a.i + 1 : a.i; bi = b.i; }
      if (!a.lifted && !b.lifted && ai === bi) { this.anchor = null; this.cur = q; }
      else { this.anchor = { r: common, i: ai }; this.cur = { r: common, i: bi }; }
      this.render();
    }

    render() {
      const el = draw(this.root, { cur: this.focused ? this.cur : null, sel: this.focused ? this.sel() : null });
      el.classList.add('mroot');
      if (this.o.placeholder) el.dataset.ph = this.o.placeholder;
      this.view.replaceChildren(el);
      if (!this.host.isConnected) return;
      fix(el);
      // keep the cursor in sight on long lines, and the hidden box next to it (for typing with dead keys)
      const c = el.querySelector('.mcur');
      if (!c) return;
      const cr = c.getBoundingClientRect(), hr = this.host.getBoundingClientRect(), k = zoomOf(this.host);
      if (cr.right > hr.right - 10) this.host.scrollLeft += (cr.right - hr.right + 30) / k;
      else if (cr.left < hr.left + 10) this.host.scrollLeft -= (hr.left - cr.left + 30) / k;
      const c2 = c.getBoundingClientRect();
      this.ta.style.left = `${(c2.left - hr.left) / k + this.host.scrollLeft}px`;
      this.ta.style.top = `${(c2.top - hr.top) / k}px`;
    }
  }

  // ---- reading the maths ----
  class MathError extends Error {}
  const err = (m) => new MathError(m);
  const ATOM = new Set(['num', 'id', 'fn', 'frac', 'sqrt', 'nroot', 'abs', 'par']);
  function tokens(items) {
    const out = [];
    for (let i = 0; i < items.length; i++) {
      const n = items[i];
      if (n.t === 'c') {
        if (isDigit(n.v)) {
          let s = n.v;
          while (i + 1 < items.length && items[i + 1].t === 'c' && isDigit(items[i + 1].v)) s += items[++i].v;
          if (s === '.' || s.split('.').length > 2) throw err(`${s} isn't a number.`);
          out.push({ k: 'num', v: parseFloat(s) });
        } else if (isLetter(n.v) || CONST.has(n.v) || n.v === 'θ') out.push({ k: 'id', v: n.v });
        else out.push({ k: 'op', v: n.v });
      } else if (n.t === 'f') out.push({ k: 'fn', v: n.v });
      else out.push({ k: n.t, n });
    }
    return out;
  }
  class Parser {
    constructor(items, ctx) { this.t = tokens(items); this.i = 0; this.ctx = ctx || {}; }
    peek() { return this.t[this.i]; }
    op(v) { const t = this.t[this.i]; return t && t.k === 'op' && t.v === v; }
    end() {
      if (this.i >= this.t.length) return;
      const t = this.peek();
      throw err(t.k === 'op' ? `“${t.v}” is in a strange place.` : 'Something here doesn’t fit together.');
    }
    sub(r, what) {
      if (!r.items.length) throw err(`${what} is empty.`);
      const p = new Parser(r.items, this.ctx);
      const a = p.expr();
      p.end();
      return a;
    }
    args(r) {
      if (!r.items.length) return [];
      const p = new Parser(r.items, this.ctx);
      const out = [p.expr()];
      while (p.op(',')) { p.i++; out.push(p.expr()); }
      p.end();
      return out;
    }
    expr() {
      let a = this.term();
      for (;;) {
        if (this.op('+')) { this.i++; a = { k: '+', a, b: this.term() }; }
        else if (this.op('−')) { this.i++; a = { k: '-', a, b: this.term() }; }
        else if (this.op('±')) { this.i++; a = { k: 'pm', a, b: this.term() }; }
        else return a;
      }
    }
    term() {
      let a = this.unary();
      for (;;) {
        const t = this.peek();
        if (!t) return a;
        if (t.k === 'op' && (t.v === '·' || t.v === '×')) { this.i++; a = { k: '*', a, b: this.unary() }; }
        else if (ATOM.has(t.k)) a = { k: '*', a, b: this.post() }; // 2x, x(x+1), 3 sin x
        else return a;
      }
    }
    unary() {
      if (this.op('−')) { this.i++; return { k: 'neg', a: this.unary() }; }
      if (this.op('+')) { this.i++; return this.unary(); }
      if (this.op('±')) { this.i++; return { k: 'pm', a: { k: 'n', v: 0 }, b: this.unary() }; }
      return this.post();
    }
    post() {
      let a = this.atom();
      for (;;) {
        const t = this.peek();
        if (t?.k === 'pow') { this.i++; a = { k: '^', a, b: this.sub(t.n.rows[0], 'A power') }; }
        else if (t?.k === 'op' && t.v === '!') { this.i++; a = { k: 'call', f: 'fact', args: [a] }; }
        else if (t?.k === 'op' && t.v === '%') { this.i++; a = { k: '/', a, b: { k: 'n', v: 100 } }; }
        else return a;
      }
    }
    atom() {
      const t = this.t[this.i++];
      if (!t) throw err('Something is missing at the end.');
      switch (t.k) {
        case 'num': return { k: 'n', v: t.v };
        case 'id': {
          let name = t.v;
          if (this.peek()?.k === 'sub') name += `_${text(this.t[this.i++].n.rows[0])}`;
          if (this.ctx.fns?.has(name) && this.peek()?.k === 'par') return { k: 'ucall', f: name, args: this.args(this.t[this.i++].n.rows[0]) };
          return { k: 'v', v: name };
        }
        case 'fn': return this.call(t.v);
        case 'frac': return { k: '/', a: this.sub(t.n.rows[0], 'The top of a fraction'), b: this.sub(t.n.rows[1], 'The bottom of a fraction') };
        case 'sqrt': return { k: 'call', f: 'sqrt', args: [this.sub(t.n.rows[0], 'A root')] };
        case 'nroot': return { k: 'call', f: 'nroot', args: [this.sub(t.n.rows[1], 'A root'), this.sub(t.n.rows[0], 'The small number on a root')] };
        case 'abs': return { k: 'call', f: 'abs', args: [this.sub(t.n.rows[0], 'An absolute value')] };
        case 'par': {
          const a = this.args(t.n.rows[0]);
          if (!a.length) throw err('There are empty brackets.');
          return a.length === 1 ? a[0] : { k: 'tuple', items: a };
        }
        case 'pow': throw err('A power needs something in front of it.');
        case 'sub': throw err('A small index needs something in front of it.');
        default: throw err(`“${t.v}” is in a strange place.`);
      }
    }
    call(f) {
      if (f === 'ans') return { k: 'v', v: 'ans' };
      let base = null, power = null;
      if (this.peek()?.k === 'sub') base = this.sub(this.t[this.i++].n.rows[0], 'The base of the log');
      if (this.peek()?.k === 'pow') power = this.sub(this.t[this.i++].n.rows[0], 'A power');
      const t = this.peek();
      let args;
      if (t?.k === 'par') { this.i++; args = this.args(t.n.rows[0]); }
      else {
        // no brackets: the function takes what comes after it, up to the next + or −. sin 2x = sin(2x)
        if (!t || !(ATOM.has(t.k) || (t.k === 'op' && t.v === '−'))) throw err(`${f} needs something after it.`);
        let a = this.unary();
        while (this.peek() && ATOM.has(this.peek().k) && this.peek().k !== 'fn') a = { k: '*', a, b: this.post() };
        args = [a];
      }
      if (!args.length) throw err(`${f} has nothing in its brackets.`);
      let node = { k: 'call', f, args };
      if (base) {
        if (f !== 'log') throw err('Only log can have a small number after it.');
        node = { k: 'call', f: 'logb', args: [args[0], base] };
      }
      if (power) {
        // sin⁻¹ x is arcsin x
        if (TRIG.has(f) && power.k === 'neg' && power.a.k === 'n' && power.a.v === 1) node = { k: 'call', f: `arc${f}`, args };
        else node = { k: '^', a: node, b: power };
      }
      return node;
    }
  }
  function parse(items, ctx) {
    if (!items.length) throw err('There is nothing to work out.');
    const p = new Parser(items, ctx);
    const a = p.expr();
    p.end();
    return a;
  }

  // ---- working it out ----
  const D2R = Math.PI / 180;
  const tiny = (v) => (Math.abs(v) < 1e-15 ? 0 : v);
  // degrees come out exact where they should: sin 180° is 0, not 0.000000000000000122
  function sinDeg(d) {
    const r = ((d % 360) + 360) % 360;
    const ex = { 0: 0, 30: 0.5, 90: 1, 150: 0.5, 180: 0, 210: -0.5, 270: -1, 330: -0.5 };
    return r in ex ? ex[r] : Math.sin(d * D2R);
  }
  const cosDeg = (d) => sinDeg(d + 90);
  function tanDeg(d) {
    const r = ((d % 180) + 180) % 180;
    if (r === 90) return NaN;
    return ({ 0: 0, 45: 1, 135: -1 })[r] ?? Math.tan(d * D2R);
  }
  function gamma(z) {
    if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    z -= 1;
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    let x = c[0];
    for (let i = 1; i < 9; i++) x += c[i] / (z + i);
    const t = z + 7.5;
    return Math.sqrt(2 * Math.PI) * t ** (z + 0.5) * Math.exp(-t) * x;
  }
  function fact(n) {
    if (Number.isInteger(n)) {
      if (n < 0) return NaN;
      if (n > 170) return Infinity;
      let r = 1;
      for (let i = 2; i <= n; i++) r *= i;
      return r;
    }
    return gamma(n + 1);
  }
  function toFrac(v, maxDen = 1000) {
    if (!Number.isFinite(v) || Number.isInteger(v)) return null;
    const a0 = Math.abs(v);
    let h1 = 1, h0 = 0, k1 = 0, k0 = 1, x = a0;
    for (let i = 0; i < 32; i++) {
      const a = Math.floor(x);
      [h1, h0] = [a * h1 + h0, h1];
      [k1, k0] = [a * k1 + k0, k1];
      if (k1 > maxDen) return null;
      if (Math.abs(h1 / k1 - a0) <= 1e-11 * Math.max(1, a0)) return { n: Math.sign(v) * h1, d: k1 };
      x = 1 / (x - a);
      if (!Number.isFinite(x)) return null;
    }
    return null;
  }
  // a negative number to a fraction power with an odd bottom (cube root of −8) still has a real answer
  function powr(a, b) {
    if (a >= 0 || Number.isInteger(b)) return a ** b;
    const f = toFrac(b, 99);
    if (f && f.d % 2 === 1) return (f.n % 2 === 0 ? 1 : -1) * (-a) ** b;
    return NaN;
  }
  const gcd2 = (a, b) => { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) [a, b] = [b, a % b]; return a; };
  function choose(n, r) {
    if (r < 0 || r > n) return 0;
    let v = 1;
    for (let i = 1; i <= r; i++) v = (v * (n - r + i)) / i;
    return Number.isInteger(n) && Number.isInteger(r) ? Math.round(v) : v;
  }
  function impl(f, deg) {
    const inv = (g) => (deg ? (x) => g(x) / D2R : g);
    const T = {
      sin: [1, deg ? sinDeg : (x) => tiny(Math.sin(x))],
      cos: [1, deg ? cosDeg : (x) => tiny(Math.cos(x))],
      tan: [1, deg ? tanDeg : (x) => tiny(Math.tan(x))],
      sec: [1, (x) => 1 / (deg ? cosDeg(x) : tiny(Math.cos(x)))],
      csc: [1, (x) => 1 / (deg ? sinDeg(x) : tiny(Math.sin(x)))],
      cot: [1, (x) => 1 / (deg ? tanDeg(x) : tiny(Math.tan(x)))],
      arcsin: [1, inv(Math.asin)], arccos: [1, inv(Math.acos)], arctan: [1, inv(Math.atan)],
      arcsec: [1, inv((x) => Math.acos(1 / x))], arccsc: [1, inv((x) => Math.asin(1 / x))], arccot: [1, inv((x) => Math.atan(1 / x))],
      sinh: [1, Math.sinh], cosh: [1, Math.cosh], tanh: [1, Math.tanh],
      ln: [1, Math.log], log: [1, Math.log10], logb: [2, (x, b) => Math.log(x) / Math.log(b)], exp: [1, Math.exp],
      sqrt: [1, Math.sqrt],
      nroot: [2, (x, n) => (x < 0 && Number.isInteger(n) && n % 2 !== 0 ? -((-x) ** (1 / n)) : x ** (1 / n))],
      abs: [1, Math.abs], floor: [1, Math.floor], ceil: [1, Math.ceil], round: [1, Math.round], sign: [1, Math.sign],
      min: [-1, Math.min], max: [-1, Math.max], mod: [2, (a, b) => ((a % b) + b) % b],
      gcd: [-1, (...v) => v.reduce(gcd2)], lcm: [-1, (...v) => v.reduce((a, b) => Math.abs(Math.round(a) * Math.round(b)) / gcd2(a, b))],
      nCr: [2, choose], nPr: [2, (n, r) => choose(n, r) * fact(r)], fact: [1, fact],
    };
    const x = T[f];
    return x ? { n: x[0], f: x[1] } : null;
  }
  // turns a parsed tree into a function of e = { x, y, v: variables, a: arguments of a function you made }
  // o: { deg, params: names of the arguments, fns: Map of your functions { n, run(args, e) } }
  function compile(ast, o = {}) {
    const c = (a) => compile(a, o);
    switch (ast.k) {
      case 'n': { const v = ast.v; return () => v; }
      case 'v': {
        const name = ast.v;
        const pi = o.params ? o.params.indexOf(name) : -1;
        if (pi >= 0) return (e) => e.a[pi];
        if (name === 'π') return () => Math.PI;
        if (name === 'τ') return () => 2 * Math.PI;
        if (name === '∞') return () => Infinity;
        if (name === 'e') return () => Math.E;
        if (name === 'x') return (e) => e.x;
        if (name === 'y') return (e) => e.y;
        return (e) => e.v[name];
      }
      case 'neg': { const a = c(ast.a); return (e) => -a(e); }
      case '+': { const a = c(ast.a), b = c(ast.b); return (e) => a(e) + b(e); }
      case '-': { const a = c(ast.a), b = c(ast.b); return (e) => a(e) - b(e); }
      case '*': { const a = c(ast.a), b = c(ast.b); return (e) => a(e) * b(e); }
      case '/': { const a = c(ast.a), b = c(ast.b); return (e) => a(e) / b(e); }
      case '^': {
        const a = c(ast.a), b = c(ast.b);
        if (ast.b.k === 'n' && ast.b.v === 2) return (e) => { const v = a(e); return v * v; };
        return (e) => powr(a(e), b(e));
      }
      case 'call': {
        const f = ast.f === 'log' && ast.args.length === 2 ? 'logb' : ast.f;
        const fn = impl(f, o.deg);
        if (!fn) throw err(`I don't know ${f}.`);
        if (fn.n > 0 && ast.args.length !== fn.n) throw err(`${f} takes ${fn.n === 1 ? 'one number' : `${fn.n} numbers`}.`);
        const args = ast.args.map(c);
        if (args.length === 1) { const [a] = args, g = fn.f; return (e) => g(a(e)); }
        if (args.length === 2) { const [a, b] = args, g = fn.f; return (e) => g(a(e), b(e)); }
        return (e) => fn.f(...args.map((g) => g(e)));
      }
      case 'ucall': {
        const f = o.fns?.get(ast.f);
        if (!f) throw err(`${ast.f} isn't a function.`);
        if (ast.args.length !== f.n) throw err(`${ast.f} takes ${f.n === 1 ? 'one number' : `${f.n} numbers`}.`);
        const args = ast.args.map(c);
        return (e) => f.run(args.map((g) => g(e)), e);
      }
      case 'tuple': throw err('A pair of numbers can only be a point on the graph.');
      case 'pm': throw err('± works in a line that gets worked out or drawn, not inside a kept number or a function.');
      default: throw err('Something here doesn’t make sense.');
    }
  }
  // ± means two answers: every ± in the tree becomes once a + and once a −. (−b ± √d) / 2a gives [+, −]
  function expand(ast, limit = 16) {
    const variants = (n) => {
      if (!n || typeof n !== 'object') return [n];
      if (n.k === 'pm') {
        const A = variants(n.a), B = variants(n.b), r = [];
        for (const k of ['+', '-']) for (const a of A) for (const b of B) r.push({ k, a, b });
        return r;
      }
      let res = [{ ...n }];
      for (const key of ['a', 'b']) {
        if (!n[key]) continue;
        const vs = variants(n[key]);
        res = res.flatMap((r) => vs.map((v) => ({ ...r, [key]: v })));
      }
      for (const key of ['args', 'items']) {
        if (!n[key]) continue;
        let lists = [[]];
        for (const x of n[key]) { const vs = variants(x); lists = lists.flatMap((l) => vs.map((v) => [...l, v])); }
        res = res.flatMap((r) => lists.map((l) => ({ ...r, [key]: l })));
      }
      return res;
    };
    const all = variants(ast);
    if (all.length > limit) throw err('Too many ± in one line.');
    return all;
  }
  // the letters a tree uses that have to come from somewhere
  function free(ast, out = new Set()) {
    if (!ast) return out;
    if (ast.k === 'v' && !CONST.has(ast.v)) out.add(ast.v);
    if (ast.a) free(ast.a, out);
    if (ast.b) free(ast.b, out);
    (ast.args || ast.items || []).forEach((a) => free(a, out));
    return out;
  }
  function calls(ast, out = new Set()) {
    if (!ast) return out;
    if (ast.k === 'ucall') out.add(ast.f);
    if (ast.a) calls(ast.a, out);
    if (ast.b) calls(ast.b, out);
    (ast.args || ast.items || []).forEach((a) => calls(a, out));
    return out;
  }
  // a line split at = < > ≤ ≥
  function split(items) {
    const parts = [[]], ops = [];
    for (const n of items) {
      if (n.t === 'c' && CMP.has(n.v)) { ops.push(n.v); parts.push([]); } else parts[parts.length - 1].push(n);
    }
    return { parts, ops };
  }
  // f(x) or g(a, b) on the left of an = makes a function
  function fnHead(items) {
    if (items.length !== 2 || items[0].t !== 'c' || !isLetter(items[0].v) || items[1].t !== 'par') return null;
    const inner = items[1].rows[0].items, params = [];
    if (!inner.length || inner.length % 2 === 0) return null;
    for (let i = 0; i < inner.length; i++) {
      const n = inner[i];
      if (i % 2 === 0) { if (n.t !== 'c' || !isLetter(n.v)) return null; params.push(n.v); }
      else if (n.t !== 'c' || n.v !== ',') return null;
    }
    return { name: items[0].v, params };
  }
  // a or a₁ on the left of an = makes a variable
  function varHead(items) {
    if (items.length === 1 && items[0].t === 'c' && isLetter(items[0].v)) return items[0].v;
    if (items.length === 2 && items[0].t === 'c' && isLetter(items[0].v) && items[1].t === 'sub') return `${items[0].v}_${text(items[1].rows[0])}`;
    return null;
  }

  // ---- numbers out ----
  function fmt(v, sig = 12) {
    if (Number.isNaN(v)) return 'undefined';
    if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
    if (v === 0) return '0';
    const r = +v.toPrecision(sig);
    const a = Math.abs(r);
    if (a >= 1e12 || a < 1e-6) {
      const [m, ex] = r.toExponential(sig - 1).split('e');
      return `${+m}×10^${+ex}`.replace(/-/g, '−');
    }
    return String(r).replace(/-/g, '−');
  }
  // a number in the saved tree form, so 1.5×10²⁰ shows with a real power
  function numNodes(v, sig) {
    const s = fmt(v, sig);
    if (s === 'undefined') return [{ f: 'undefined' }];
    const m = s.match(/^(.*)×10\^(.*)$/);
    if (m) return [...m[1], '×', '1', '0', { t: 'pow', r: [[...m[2]]] }];
    return [...s];
  }

  // every real answer of f(t) = 0 it can find between −10⁸ and 10⁸
  function solve(f) {
    const xs = [];
    for (let i = -4000; i <= 4000; i++) xs.push(i / 40);
    for (let p = 2; p <= 8; p += 0.01) xs.push(10 ** p, -(10 ** p));
    xs.sort((a, b) => a - b);
    const val = (t) => { try { const v = f(t); return Number.isFinite(v) ? v : NaN; } catch { return NaN; } };
    const ys = xs.map(val);
    const roots = [];
    const bisect = (a, b, fa) => {
      for (let k = 0; k < 80; k++) {
        const m = (a + b) / 2, fm = val(m);
        if (fm === 0 || !Number.isFinite(fm)) return m;
        if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m;
      }
      return (a + b) / 2;
    };
    for (let i = 0; i < xs.length; i++) {
      const y = ys[i];
      if (y === 0) { roots.push(xs[i]); continue; }
      if (i === 0 || !Number.isFinite(y) || !Number.isFinite(ys[i - 1]) || ys[i - 1] === 0) continue;
      if (Math.sign(y) !== Math.sign(ys[i - 1])) {
        const r = bisect(xs[i - 1], xs[i], ys[i - 1]);
        // a jump across zero (1/x) isn't an answer
        if (Math.abs(val(r)) < 1e-6 * Math.max(1, Math.abs(ys[i]), Math.abs(ys[i - 1]))) roots.push(r);
      }
    }
    // answers where it only touches zero (x² = 0): a dip in |f| that reaches 0
    for (let i = 1; i < xs.length - 1; i++) {
      const [a, b, c] = [ys[i - 1], ys[i], ys[i + 1]];
      if (!(Math.abs(b) < Math.abs(a) && Math.abs(b) <= Math.abs(c)) || Math.sign(a) !== Math.sign(c) || Math.sign(a) !== Math.sign(b)) continue;
      let lo = xs[i - 1], hi = xs[i + 1];
      for (let k = 0; k < 100; k++) {
        const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        if (Math.abs(val(m1)) < Math.abs(val(m2))) hi = m2; else lo = m1;
      }
      const m = (lo + hi) / 2;
      if (Math.abs(val(m)) < 1e-9) roots.push(m);
    }
    roots.sort((a, b) => a - b);
    const out = [];
    for (const r of roots) {
      const s = +r.toPrecision(12);
      const t = Math.abs(s - Math.round(s)) < 1e-9 ? Math.round(s) : s;
      if (!out.length || Math.abs(out[out.length - 1] - t) > 1e-7 * Math.max(1, Math.abs(t))) out.push(Object.is(t, -0) ? 0 : t);
    }
    return out;
  }

  return { Field, render, fix, ser, de, text, fromText, parse, compile, expand, free, calls, split, fnHead, varHead, fmt, numNodes, toFrac, solve, MathError, err, isLetter };
})();
