// ===== the graph (study mode) =====
// every line on the left is one thing to draw, written with the same maths editor as the calculator:
//   y = x^2, or just x^2          a curve            x = y^2            a curve on its side
//   x^2 + y^2 = 25                any equation       y > x, x^2 + y^2 < 9   a shaded area
//   (2, 3)                        a point            a = 2              a number with a slider, use a anywhere
//   f(x) = sin x                  your own function, drawn and usable in other lines
// drag to move around, wheel to zoom, hover a curve to read it. click a curve (or its line) and its roots, highest
// and lowest points and where it crosses other curves show up as little circles
const G = {
  ready: false, list: [], nextId: 1, focus: null, deg: false, view: { cx: 0, cy: 0, s: 40 },
  cv: null, ctx: null, W: 0, H: 0, dpr: 1, dirty: false, hover: null, drag: null,
  vars: {}, fns: new Map(), samples: new Map(), pois: [],
};
// ---- one set of colours for the graph's lines, the notes and the strings on the board. a few follow the screen
// colour: the first one is always the screen's own, the second the other portal's. one that would look the same as the
// screen's (pink on the pink screen, violet on the purple one) turns amber there ----
const PALETTE = [
  { k: 'amber', name: { amber: 'AMBER', blue: 'LIGHT BLUE', pink: 'HOT PINK', purple: 'MAGENTA', sakura: 'BLOSSOM' }, hex: { amber: '#ffc93c', blue: '#9ad4ff', pink: '#ff8cc0', purple: '#f590ff', sakura: '#ffc4dc' } },
  { k: 'blue', name: { amber: 'BLUE', blue: 'ORANGE', pink: 'BLUE', purple: 'BLUE', sakura: 'BLUE' }, hex: { amber: '#40a0ff', blue: '#ffa020', pink: '#40a0ff', purple: '#40a0ff', sakura: '#40a0ff' } },
  { k: 'red', name: 'RED', hex: '#ff5a3c' },
  { k: 'green', name: 'GREEN', hex: '#6be675' },
  { k: 'violet', name: { amber: 'VIOLET', blue: 'VIOLET', pink: 'VIOLET', purple: 'AMBER', sakura: 'VIOLET' }, hex: { amber: '#d78cff', blue: '#d78cff', pink: '#d78cff', purple: '#ffc93c', sakura: '#d78cff' } },
  { k: 'cream', name: { amber: 'CREAM', blue: 'ICE', pink: 'BLUSH', purple: 'LILAC', sakura: 'PETAL' }, hex: { amber: '#e9dcc0', blue: '#d6e8f7', pink: '#f7dce8', purple: '#f0dcf7', sakura: '#f6dde8' } },
  { k: 'pink', name: { amber: 'PINK', blue: 'PINK', pink: 'AMBER', purple: 'PINK', sakura: 'AMBER' }, hex: { amber: '#ff8fb8', blue: '#ff8fb8', pink: '#ffc93c', purple: '#ff8fb8', sakura: '#ffc93c' } },
  { k: 'teal', name: 'TEAL', hex: '#3fe0d0' },
];
// a colour is its number in the palette, or its name (k)
const palIdx = (c) => (typeof c === 'number' ? ((c % 8) + 8) % 8 : Math.max(0, PALETTE.findIndex((p) => p.k === c)));
const palTheme = (v) => (typeof v === 'object' ? v[themeOf()] : v);
const palHex = (c) => palTheme(PALETTE[palIdx(c)].hex);
const palName = (c) => palTheme(PALETTE[palIdx(c)].name);
const palDots = (on) => PALETTE.map((p, i) => `<button type="button" class="pdot ${i === on ? 'on' : ''}" data-pc="${i}" style="--pc:${palHex(i)}" title="${palName(i)}"></button>`).join('');
// a menu with the colours as dots at the top (and the usual rows under them, if there are any)
function palMenu(x, y, title, on, pick, items = []) {
  const m = openMenu(x, y, title, items.length ? ['-', ...items] : []);
  const row = document.createElement('div');
  row.className = 'pdots';
  row.innerHTML = palDots(on);
  m.insertBefore(row, m.querySelector('.sep') || null);
  row.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pc]');
    if (!b) return;
    closeMenus();
    pick(+b.dataset.pc);
  });
  // it got taller: still inside the window
  const r = m.getBoundingClientRect();
  m.style.top = `${Math.max(4, Math.min(r.top, innerHeight - r.height - 6))}px`;
  return m;
}
const gColor = (c) => palHex(c);
const gAlpha = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const gX = (px) => G.view.cx + (px - G.W / 2) / G.view.s;
const gY = (py) => G.view.cy - (py - G.H / 2) / G.view.s;
const gPX = (x) => G.W / 2 + (x - G.view.cx) * G.view.s;
const gPY = (y) => G.H / 2 - (y - G.view.cy) * G.view.s;
const gVal = (f, e) => { try { const v = f(e); return typeof v === 'number' ? v : NaN; } catch { return NaN; } };
const gNum = (v) => MX.fmt(Math.abs(v) < 1e-12 ? 0 : v, 6);

// ---- the lines on the left ----
// the colours new lines get, in order (GRAPH COLOURS): a new line takes the first one no other line has yet
const gOrder = () => (Array.isArray(profile.graphCols) && profile.graphCols.length === 8 ? profile.graphCols : [0, 1, 2, 3, 4, 5, 6, 7]);
function gAdd(data = {}, at = G.list.length, focus = true) {
  const used = G.list.map((x) => x.c), order = gOrder();
  const c = data.c ?? order.find((k) => !used.includes(k)) ?? order[G.list.length % 8];
  const it = { id: G.nextId++, c, off: !!data.off, sl: data.sl || null, info: { k: 'empty' } };
  const el = document.createElement('div');
  el.className = 'gexp';
  el.innerHTML = '<button class="gsw" title="Click to show or hide this one, right-click for its colour"></button><div class="gfield"></div><button class="gx" title="Remove">✕</button><div class="gmsg"></div>';
  it.el = el;
  it.field = new MX.Field(el.querySelector('.gfield'), {
    onChange: gChanged,
    onEnter: () => gAdd({}, G.list.indexOf(it) + 1),
    onUpOut: () => G.list[G.list.indexOf(it) - 1]?.field.focus(),
    onDownOut: () => G.list[G.list.indexOf(it) + 1]?.field.focus(),
    onBackspaceEmpty: () => {
      if (G.list.length < 2) return;
      const i = G.list.indexOf(it);
      gRemove(it);
      G.list[Math.max(0, i - 1)]?.field.focus();
    },
    onFocus: () => { G.focus = it.id; gDraw(); },
  });
  if (data.v) it.field.value = data.v;
  el.querySelector('.gsw').addEventListener('click', () => { it.off = !it.off; gChanged(); });
  // right-click a line (or its dot) for its colour
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    gLineMenu(it, e.clientX, e.clientY);
  });
  el.querySelector('.gx').addEventListener('click', () => gRemove(it));
  el.querySelector('.gmsg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-need]');
    if (b) gAdd({ v: [...nameNodes(b.dataset.need), '=', '1'] }, G.list.indexOf(it) + 1, false);
  });
  const box = $('#gExprs');
  box.insertBefore(el, box.children[at] || null);
  G.list.splice(at, 0, it);
  it.field.render();
  if (focus) it.field.focus();
  gChanged();
  return it;
}
function gLineMenu(it, x, y) {
  palMenu(x, y, 'LINE COLOUR', it.c, (i) => { it.c = i; gChanged(); }, [
    { label: it.off ? 'SHOW IT' : 'HIDE IT', act: () => { it.off = !it.off; gChanged(); } },
    { label: 'DEFAULT COLOURS...', act: gColoursDlg },
    { label: 'REMOVE THIS LINE', act: () => gRemove(it) },
  ]);
}
// which colours new lines get: a row of the palette for the 1st line, the 2nd, ...
function gColoursDlg() {
  $('.dlg.pop')?.remove();
  const order = [...gOrder()];
  const nth = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'];
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop gcoldlg" id="gColDlg"><div class="dlgbox"><div class="t">APERTURE EDUCATION // GRAPH COLOURS</div><div class="b">
    <div class="note">A new line gets the first colour on this list that no other line has yet. To give one line a colour of its own, right-click it (or its dot).</div>
    <div class="gcrows">${nth.map((n, r) => `<div class="gcrow" data-r="${r}"><span class="gcn">${n} LINE</span><span class="gcd">${palDots(order[r])}</span></div>`).join('')}</div>
    <div class="act"><button type="button" class="cmd" id="gColReset">[ BACK TO THE USUAL ]</button><button type="button" class="cmd" id="gColAll" title="Every line gets the colour of its place on this list">[ RECOLOUR THE LINES ]</button><button type="button" class="cmd hot" id="gColOk">[ DONE ]</button></div>
  </div></div></div>`);
  const dlg = $('#gColDlg');
  const draw = () => $$('.gcrow', dlg).forEach((row) => $$('.pdot', row).forEach((d) => d.classList.toggle('on', +d.dataset.pc === order[+row.dataset.r])));
  const save = () => saveProfile({ graphCols: [...order] });
  dlg.addEventListener('click', (e) => {
    const d = e.target.closest('.pdot');
    if (!d) return;
    order[+d.closest('.gcrow').dataset.r] = +d.dataset.pc;
    draw();
    save();
  });
  $('#gColReset', dlg).addEventListener('click', () => { order.splice(0, 8, 0, 1, 2, 3, 4, 5, 6, 7); draw(); save(); });
  $('#gColAll', dlg).addEventListener('click', () => {
    G.list.forEach((it, i) => (it.c = order[i % 8]));
    gChanged();
    toast('> EVERY LINE HAS THE COLOUR OF ITS PLACE NOW.');
  });
  $('#gColOk', dlg).addEventListener('click', () => dlg.remove());
}
function gRemove(it) {
  it.el.remove();
  G.list.splice(G.list.indexOf(it), 1);
  if (G.focus === it.id) G.focus = null;
  if (!G.list.length) gAdd();
  gChanged();
}

// what a line is. throws a MathError with something readable when it can't be drawn
function gClassify(items, ctx) {
  if (!items.length) return { k: 'empty' };
  const { parts, ops } = MX.split(items);
  const P = (x) => MX.parse(x, ctx);
  const only = (p, v) => p.length === 1 && p[0].t === 'c' && p[0].v === v;
  const has = (ast, v) => MX.free(ast).has(v);
  if (!ops.length) {
    const ast = P(parts[0]);
    if (ast.k === 'tuple') {
      if (ast.items.length !== 2) throw MX.err('A point needs two numbers: (x, y).');
      return { k: 'pt', ast };
    }
    if (has(ast, 'y')) throw MX.err('There’s a y in here. Write it as an equation, like y = … or x² + y² = 4.');
    return { k: has(ast, 'x') ? 'y' : 'val', ast };
  }
  if (ops.length > 1) throw MX.err('Only one = or < per line.');
  const [L, R] = parts, op = ops[0];
  if (!L.length || !R.length) throw MX.err(`One side of the ${op} is empty.`);
  if (op === '=') {
    const h = MX.fnHead(L);
    if (h && ctx.fns.has(h.name)) {
      const ast = P(R);
      if (MX.calls(ast).has(h.name)) throw MX.err(`${h.name} can't use itself.`);
      return { k: 'fn', name: h.name, params: h.params, ast };
    }
    const name = MX.varHead(L);
    if (name && name !== 'x' && name !== 'y') {
      if (name === 'e') throw MX.err('e is already 2.718…, pick another letter.');
      const ast = P(R);
      if (!has(ast, 'x') && !has(ast, 'y')) {
        // a plain number gets a slider
        const txt = R.every((n) => n.t === 'c') ? MX.text({ items: R }) : '';
        return { k: 'var', name, ast, num: /^-?(\d+\.?\d*|\.\d+)$/.test(txt) ? parseFloat(txt) : null };
      }
    }
    for (const [a, b] of [[L, R], [R, L]]) {
      if (only(a, 'y')) { const ast = P(b); if (!has(ast, 'y')) return { k: 'y', ast }; }
      if (only(a, 'x')) { const ast = P(b); if (!has(ast, 'x')) return { k: 'x', ast }; }
    }
    return { k: 'imp', ast: { k: '-', a: P(L), b: P(R) } };
  }
  const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
  for (const [a, b, o] of [[L, R, op], [R, L, flip[op]]]) {
    if (only(a, 'y')) { const ast = P(b); if (!has(ast, 'y')) return { k: 'yin', ast, op: o }; }
    if (only(a, 'x')) { const ast = P(b); if (!has(ast, 'x')) return { k: 'xin', ast, op: o }; }
  }
  return { k: 'impin', ast: { k: '-', a: P(L), b: P(R) }, op };
}
const gMsgOf = (e) => (e instanceof MX.MathError ? e.message : 'Something in here doesn’t work.');

function gAnalyze() {
  const deg = G.deg;
  // which letters are functions: they need to be known before anything gets read
  const names = new Set();
  for (const it of G.list) {
    const { parts, ops } = MX.split(it.field.items);
    const h = ops.length === 1 && ops[0] === '=' ? MX.fnHead(parts[0]) : null;
    if (h && !['x', 'y', 'e'].includes(h.name)) names.add(h.name);
  }
  const ctx = { fns: names };
  for (const it of G.list) {
    try { it.info = gClassify(it.field.items, ctx); } catch (e) { it.info = { k: 'err', msg: gMsgOf(e) }; }
  }
  // the same name made twice
  const seen = new Map();
  for (const it of G.list) {
    const n = it.info.k === 'fn' || it.info.k === 'var' ? it.info.name : null;
    if (!n) continue;
    if (seen.has(n)) { for (const x of [seen.get(n), it]) x.info = { k: 'err', msg: `${n} is made twice.` }; } else seen.set(n, it);
  }
  // functions
  const fns = new Map();
  for (const it of G.list) if (it.info.k === 'fn') fns.set(it.info.name, { n: it.info.params.length, run: () => NaN, it });
  for (const [name, f] of fns) {
    try {
      const body = MX.compile(f.it.info.ast, { deg, params: f.it.info.params, fns });
      f.run = (a, e) => body({ x: e.x, y: e.y, v: e.v, a });
    } catch (e) { f.it.info = { k: 'err', msg: gMsgOf(e) }; fns.delete(name); }
  }
  // variables, which can use each other, so keep going round until nothing new works out
  const vars = {};
  let left = G.list.filter((it) => it.info.k === 'var');
  for (let pass = 0; pass < 12 && left.length; pass++) {
    const before = left.length;
    left = left.filter((it) => {
      if ([...MX.free(it.info.ast)].some((v) => !(v in vars))) return true;
      try {
        vars[it.info.name] = it.info.val = MX.compile(it.info.ast, { deg, fns })({ x: NaN, y: NaN, v: vars, a: [] });
      } catch (e) { it.info = { k: 'err', msg: gMsgOf(e) }; }
      return false;
    });
    if (left.length === before) break;
  }
  const mine = new Set(G.list.filter((it) => it.info.k === 'var').map((it) => it.info.name));
  for (const it of left) {
    const miss = [...MX.free(it.info.ast)].find((v) => !(v in vars));
    it.info = { k: 'err', msg: miss === 'x' || miss === 'y' || mine.has(miss) ? `${it.info.name} goes round in a circle.` : `${miss} isn't defined.`, need: mine.has(miss) ? null : miss };
  }
  // what gets drawn, now that the variables are known
  for (const it of G.list) {
    const inf = it.info;
    if (['empty', 'err', 'var'].includes(inf.k)) continue;
    const ok = new Set([...Object.keys(vars), ...(inf.params || []), 'x', 'y']);
    const miss = [...MX.free(inf.ast)].find((v) => !ok.has(v));
    if (miss) { it.info = { k: 'err', msg: `${miss} isn't defined.`, need: miss }; continue; }
    try {
      // a ± draws both ways: y = ±√x is the top and the bottom half
      const ways = MX.expand(inf.ast);
      if (inf.k === 'pt') { inf.pts = ways.map((t) => t.items.map((a) => MX.compile(a, { deg, fns }))); inf.fs = inf.pts[0]; }
      else { const all = ways.map((a) => MX.compile(a, { deg, fns, params: inf.params })); inf.f = all[0]; inf.more = all.slice(1); }
      if (inf.k === 'val') { inf.vals = [inf.f, ...inf.more].map((f) => gVal(f, { x: NaN, y: NaN, v: vars, a: [] })); inf.val = inf.vals[0]; }
    } catch (e) { it.info = { k: 'err', msg: gMsgOf(e) }; }
  }
  G.vars = vars;
  G.fns = fns;
}

// the message under a line: what's wrong, its value, or its slider
function gMsg(it) {
  const m = it.el.querySelector('.gmsg'), inf = it.info;
  it.el.classList.toggle('bad', inf.k === 'err');
  if (inf.k === 'var' && inf.num != null) {
    if (!it.sl || inf.num < it.sl.min || inf.num > it.sl.max) {
      const r = Math.abs(inf.num) <= 10 ? 10 : 10 ** Math.ceil(Math.log10(Math.abs(inf.num) * 1.0001));
      it.sl = { min: -r, max: r };
    }
    if (!it.slider) {
      m.innerHTML = '<div class="gsl"><span class="lo"></span><div class="track"><div class="fill"></div><div class="knob"></div></div><span class="hi"></span></div>';
      it.slider = makeSlider(m.querySelector('.track'), (t, done) => gSlide(it, t, done));
    }
    m.querySelector('.lo').textContent = MX.fmt(it.sl.min);
    m.querySelector('.hi').textContent = MX.fmt(it.sl.max);
    it.slider.set(clamp((inf.num - it.sl.min) / (it.sl.max - it.sl.min), 0, 1));
    return;
  }
  it.slider = null;
  if (inf.k === 'err') {
    const need = inf.need && /^[a-zA-Z](_.+)?$/.test(inf.need) && !['x', 'y', 'e'].includes(inf.need) ? inf.need : null;
    m.innerHTML = `<span class="gerr">${esc(inf.msg)}</span>${need ? ` <button class="cmd gneed" data-need="${esc(need)}">[ + SLIDER FOR ${esc(need)} ]</button>` : ''}`;
  } else if (inf.k === 'val' || inf.k === 'var') m.replaceChildren(MX.render(['=', ...(inf.vals || [inf.val]).flatMap((v, i) => [...(i ? [','] : []), ...MX.numNodes(v, 10)])]));
  else m.replaceChildren();
}
function gSlide(it, t, done) {
  const { min, max } = it.sl;
  const step = 10 ** Math.floor(Math.log10((max - min) / 200));
  const dec = Math.max(0, -Math.round(Math.log10(step)));
  const v = +(Math.round((min + t * (max - min)) / step) * step).toFixed(dec);
  it.field.value = [...nameNodes(it.info.name), '=', ...MX.numNodes(v)];
  gChanged();
  if (done) it.field.render();
}

function gSave() {
  saveProfile({ graph: { exprs: G.list.map((it) => ({ v: it.field.value, c: it.c, off: it.off || undefined, sl: it.sl || undefined })), view: { ...G.view }, deg: G.deg, listW: G.listW, fold: G.fold || undefined } });
}

// ---- the line between the list and the graph ----
const G_LIST_MIN = 200;
function gListLayout() {
  $('.gwrap').classList.toggle('fold', G.fold);
  $('.glist').style.width = `${G.listW}px`;
  $('#gFold').textContent = G.fold ? '►' : '◄';
  $('#gFold').title = G.fold ? 'Show the lines again' : 'Fold the list away';
  $('#gSplit').title = G.fold ? '' : 'Drag to make the list wider or narrower // double-click to fold it away';
}
function gFoldList(fold) {
  G.fold = fold;
  gListLayout();
  gSave();
}
function gSplitInit() {
  const split = $('#gSplit'), wrap = $('.gwrap');
  $('#gFold').addEventListener('mousedown', (e) => e.stopPropagation());
  $('#gFold').addEventListener('click', () => gFoldList(!G.fold));
  split.addEventListener('dblclick', (e) => { if (!e.target.closest('#gFold')) gFoldList(!G.fold); });
  split.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || G.fold) return;
    e.preventDefault();
    const left = wrap.getBoundingClientRect().left;
    split.classList.add('drag');
    document.body.classList.add('gsizing');
    const move = (ev) => {
      const w = ev.clientX - left, max = wrap.clientWidth - 160;
      // pulled almost all the way to the left: it folds away (the tab brings it back)
      $('.gwrap').classList.toggle('fold', w < G_LIST_MIN * 0.5);
      G.listW = Math.round(clamp(w, G_LIST_MIN, Math.max(G_LIST_MIN, max)));
      $('.glist').style.width = `${G.listW}px`;
    };
    const up = (ev) => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      split.classList.remove('drag');
      document.body.classList.remove('gsizing');
      G.fold = ev.clientX - left < G_LIST_MIN * 0.5;
      // folding it by dragging keeps the width it had before, for when it comes back
      if (G.fold) G.listW = Math.max(G.listW, G.listW0);
      gListLayout();
      gSave();
    };
    G.listW0 = G.listW;
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  });
}
function gChanged() {
  gAnalyze();
  G.list.forEach(gMsg);
  for (const it of G.list) {
    const sw = it.el.querySelector('.gsw'), col = gColor(it.c);
    const drawable = ['y', 'x', 'imp', 'yin', 'xin', 'impin', 'pt', 'fn'].includes(it.info.k);
    sw.style.borderColor = col;
    sw.style.background = it.off || !drawable ? 'transparent' : col;
    sw.classList.toggle('none', !drawable);
  }
  gSave();
  gDraw();
}

// ---- drawing ----
function gDraw() {
  if (G.dirty) return;
  G.dirty = true;
  requestAnimationFrame(gPaint);
}
function gResize() {
  const r = $('#gBox').getBoundingClientRect();
  if (!r.width || !r.height) return;
  G.W = r.width;
  G.H = r.height;
  G.dpr = window.devicePixelRatio || 1;
  G.cv.width = Math.round(G.W * G.dpr);
  G.cv.height = Math.round(G.H * G.dpr);
  gDraw();
}
function gTick(v, step) {
  if (Math.abs(v) < step * 1e-6) return '0';
  const dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  if (Math.abs(v) >= 1e6 || dec > 6) return v.toExponential(Math.max(0, Math.round(Math.log10(Math.abs(v) / step)))).replace('e+', 'e').replace(/-/g, '−');
  return v.toFixed(dec).replace(/-/g, '−');
}
function gGrid(ctx) {
  const { W, H } = G, s = G.view.s;
  const raw = 90 / s, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  const mult = m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10;
  const step = mult * p, minor = step / (mult === 2 ? 4 : 5);
  const lines = (st) => {
    ctx.beginPath();
    for (let k = Math.ceil(gX(0) / st); k <= Math.floor(gX(W) / st); k++) { const x = Math.round(gPX(k * st)) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let k = Math.ceil(gY(H) / st); k <= Math.floor(gY(0) / st); k++) { const y = Math.round(gPY(k * st)) + 0.5; ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
  };
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba('rgb', 0.06);
  lines(minor);
  ctx.strokeStyle = rgba('rgb', 0.15);
  lines(step);
  const ax = Math.round(gPX(0)) + 0.5, ay = Math.round(gPY(0)) + 0.5;
  ctx.strokeStyle = rgba('rgb', 0.65);
  ctx.beginPath();
  if (ax > 0 && ax < W) { ctx.moveTo(ax, 0); ctx.lineTo(ax, H); }
  if (ay > 0 && ay < H) { ctx.moveTo(0, ay); ctx.lineTo(W, ay); }
  ctx.stroke();
  // numbers along the axes. when an axis is off screen they stick to the edge
  ctx.font = '11px Consolas, "Lucida Console", monospace';
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.deep;
  ctx.fillStyle = rgba('rgb', 0.85);
  const ly = clamp(ay + 5, 4, H - 16), lx = clamp(ax - 6, 34, W - 4);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let k = Math.ceil(gX(0) / step); k <= Math.floor(gX(W) / step); k++) {
    if (k === 0) continue;
    const t = gTick(k * step, step), x = gPX(k * step);
    ctx.strokeText(t, x, ly);
    ctx.fillText(t, x, ly);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let k = Math.ceil(gY(H) / step); k <= Math.floor(gY(0) / step); k++) {
    if (k === 0) continue;
    const t = gTick(k * step, step), y = gPY(k * step);
    ctx.strokeText(t, lx, y);
    ctx.fillText(t, lx, y);
  }
  if (ax > 0 && ax < W && ay > 0 && ay < H) { ctx.textBaseline = 'top'; ctx.strokeText('0', ax - 5, ay + 5); ctx.fillText('0', ax - 5, ay + 5); }
}
// a big jump between two samples: a real gap (tan at π/2, 1/x at 0) or just a steep bit? null when it's only steep,
// otherwise the two sides of the gap, squeezed right up to it (gap: a spot in between that has no value at all)
function gBreak(ev, ua, va, ub, vb, toP) {
  for (let k = 0; k < 40; k++) {
    const um = (ua + ub) / 2, vm = ev(um);
    if (um === ua || um === ub) break;
    if (!Number.isFinite(vm)) return { ua, va, ub, vb, gap: um };
    if (Math.abs(vm - va) > Math.abs(vb - vm)) { ub = um; vb = vm; } else { ua = um; va = vm; }
    if (Math.abs(toP(va) - toP(vb)) < 2) return null;
  }
  return { ua, va, ub, vb };
}
// where a curve stops, between a spot that has a value (a) and one that doesn't (b): the edge of where it's defined,
// like ln at 0 or √x at 0. the samples are a pixel apart, so without this the line ends up to a pixel short of the
// edge, which for ln can be miles off the bottom of the screen. returns the last point that still has a value, and
// when the curve is heading off to infinity there (ln yes, √x no) it gets carried on past the edge of the screen
function gEdge(ev, a, va, b, toP) {
  const a0 = a, v0 = va;
  for (let k = 0; k < 80; k++) {
    const m = a + (b - a) / 2;
    if (m === a || m === b) break;
    const vm = ev(m);
    if (Number.isFinite(vm)) { a = m; va = vm; } else b = m;
  }
  let q = toP(va);
  // closing in on the edge, a thousand times closer each step: a curve that keeps moving as much or more each time
  // (ln: the same amount, 1/x: more) never arrives anywhere. one that settles down (√x) ends right here
  const d = a0 - a, v1 = ev(a + d / 1024), v2 = ev(a + d / 1048576);
  if (Number.isFinite(v1) && Number.isFinite(v2)) {
    const s1 = toP(v1) - toP(v0), s2 = toP(v2) - toP(v1);
    if (Math.sign(s1) === Math.sign(s2) && Math.abs(s2) >= 0.95 * Math.abs(s1) && Math.abs(s2) > 0.5) q = s2 > 0 ? 1e5 : -1e5;
  }
  return { u: a, q: clamp(q, -1e5, 1e5) };
}
// y = f(x), one sample per pixel. swap: x = g(y), the same thing on its side. returns the samples
function gCurve(f, swap, dash) {
  const ctx = G.ctx, env = { x: 0, y: 0, v: G.vars, a: [0] };
  const N = swap ? G.H : G.W, far = (swap ? G.W : G.H) * 0.5;
  const toU = swap ? gY : gX, toP = swap ? gPX : gPY, toQ = swap ? gPY : gPX;
  const ev = (u) => { env.x = env.y = env.a[0] = u; return gVal(f, env); };
  const P = (v) => clamp(toP(v), -1e5, 1e5);
  // a point at u along the curve, q across it (both in pixels)
  const to = (u, q, start) => {
    const c = toQ(u);
    if (swap) { if (start) ctx.moveTo(q, c); else ctx.lineTo(q, c); } else if (start) ctx.moveTo(c, q); else ctx.lineTo(c, q);
  };
  const pts = new Float64Array(N + 3);
  ctx.setLineDash(dash ? [7, 5] : []);
  ctx.beginPath();
  let pen = false, pu = NaN, pv = NaN;
  for (let p = -1; p <= N + 1; p++) {
    const u = toU(p), v = ev(u);
    pts[p + 1] = v;
    if (!Number.isFinite(v)) {
      // it stops here: run it right up to the edge first
      if (pen) { const e = gEdge(ev, pu, pv, u, toP); to(e.u, e.q, false); }
      pen = false;
      pu = u;
      pv = v;
      continue;
    }
    if (pen && Math.abs(toP(v) - toP(pv)) > far) {
      // a gap like 1/x at 0 or tan at π/2: each side goes all the way up to it, then the pen lifts
      const br = gBreak(ev, pu, pv, u, v, toP);
      if (br?.gap != null) {
        const e1 = gEdge(ev, br.ua, br.va, br.gap, toP), e2 = gEdge(ev, br.ub, br.vb, br.gap, toP);
        to(e1.u, e1.q, false);
        to(e2.u, e2.q, true);
      } else if (br) {
        to(br.ua, P(br.va), false);
        to(br.ub, P(br.vb), true);
      }
    } else if (!pen && p > -1) {
      // it starts again after a stretch with no values: from the very edge of it
      const e = gEdge(ev, u, v, pu, toP);
      to(e.u, e.q, true);
      pen = true;
    }
    to(u, P(v), !pen);
    pen = true;
    pu = u;
    pv = v;
  }
  ctx.stroke();
  ctx.setLineDash([]);
  return pts;
}
// shading for y > f(x) and friends, from the curve to the edge of the screen
function gShade(pts, op, col, swap) {
  const ctx = G.ctx, N = swap ? G.H : G.W, toP = swap ? gPX : gPY;
  const big = op === '>' || op === '≥';
  const edge = swap ? (big ? G.W + 5 : -5) : (big ? -5 : G.H + 5);
  ctx.fillStyle = gAlpha(col, 0.16);
  let open = false;
  const close = (p) => { if (swap) ctx.lineTo(edge, p); else ctx.lineTo(p, edge); ctx.closePath(); ctx.fill(); open = false; };
  for (let p = -1; p <= N + 1; p++) {
    const v = pts[p + 1];
    if (!Number.isFinite(v)) { if (open) close(p - 1); continue; }
    const q = clamp(toP(v), -1e5, 1e5);
    if (!open) {
      ctx.beginPath();
      if (swap) { ctx.moveTo(edge, p); ctx.lineTo(q, p); } else { ctx.moveTo(p, edge); ctx.lineTo(p, q); }
      open = true;
    } else if (swap) ctx.lineTo(q, p); else ctx.lineTo(p, q);
  }
  if (open) close(N + 1);
}
// any equation in x and y: the sign of left − right on a grid, and a line where it changes (marching squares)
function gImplicit(f, op, col, cell) {
  const ctx = G.ctx, env = { x: 0, y: 0, v: G.vars, a: [] };
  const nx = Math.ceil(G.W / cell) + 1, ny = Math.ceil(G.H / cell) + 1;
  const vals = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    env.y = gY(j * cell);
    for (let i = 0; i < nx; i++) { env.x = gX(i * cell); vals[j * nx + i] = gVal(f, env); }
  }
  const ev = (px, py) => { env.x = gX(px); env.y = gY(py); return gVal(f, env); };
  if (op) {
    const want = op === '<' || op === '≤' ? (v) => v < 0 : (v) => v > 0;
    ctx.fillStyle = gAlpha(col, 0.16);
    for (let j = 0; j < ny - 1; j++) {
      let run = -1;
      for (let i = 0; i <= nx - 1; i++) {
        const inside = i < nx - 1 && want(ev((i + 0.5) * cell, (j + 0.5) * cell));
        if (inside && run < 0) run = i;
        if (!inside && run >= 0) { ctx.fillRect(run * cell, j * cell, (i - run) * cell, cell); run = -1; }
      }
    }
  }
  ctx.setLineDash(op === '<' || op === '>' ? [7, 5] : []);
  ctx.beginPath();
  const pos = (v) => v > 0;
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const c = [vals[j * nx + i], vals[j * nx + i + 1], vals[(j + 1) * nx + i + 1], vals[(j + 1) * nx + i]];
      if (c.some((v) => !Number.isFinite(v))) continue;
      const s = c.map(pos);
      if (s.every((b) => b === s[0])) continue;
      const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a * cell, b * cell]);
      const cross = [];
      for (let e = 0; e < 4; e++) {
        const a = e, b = (e + 1) % 4;
        if (s[a] === s[b]) { cross.push(null); continue; }
        const t = c[a] / (c[a] - c[b]);
        const px = P[a][0] + (P[b][0] - P[a][0]) * t, py = P[a][1] + (P[b][1] - P[a][1]) * t;
        // a sign change across a gap (like 1/x) isn't a line
        const fm = ev(px, py);
        cross.push(Number.isFinite(fm) && Math.abs(fm) <= Math.max(Math.abs(c[a]), Math.abs(c[b])) ? [px, py] : null);
      }
      const seg = (a, b) => { if (cross[a] && cross[b]) { ctx.moveTo(cross[a][0], cross[a][1]); ctx.lineTo(cross[b][0], cross[b][1]); } };
      const hits = cross.map((x, k) => (x ? k : -1)).filter((k) => k >= 0);
      if (hits.length === 2) seg(hits[0], hits[1]);
      else if (hits.length === 4) {
        // a saddle: cut off the two corners that don't match the middle
        const mid = pos(ev((i + 0.5) * cell, (j + 0.5) * cell));
        if (mid === s[0]) { seg(0, 1); seg(2, 3); } else { seg(3, 0); seg(1, 2); }
      }
    }
  }
  ctx.stroke();
  ctx.setLineDash([]);
}
function gLabel(ctx, txt, x, y, col) {
  ctx.font = '12px Consolas, "Lucida Console", monospace';
  const w = ctx.measureText(txt).width + 12, h = 20;
  let bx = x + 10, by = y - h - 8;
  if (bx + w > G.W - 4) bx = x - w - 10;
  if (by < 4) by = y + 10;
  ctx.fillStyle = C.panel;
  ctx.strokeStyle = col;
  ctx.lineWidth = 1;
  ctx.fillRect(bx, by, w, h);
  ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, h - 1);
  ctx.fillStyle = col;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, bx + 6, by + h / 2 + 1);
}
// roots, highest / lowest points, where it crosses y and the other curves, for the curve you picked
function gFindPois(it) {
  const pts = G.samples.get(it.id);
  if (!pts) return [];
  const f = it.info.f, env = { x: 0, y: 0, v: G.vars, a: [0] };
  const ev = (x) => { env.x = env.a[0] = x; return gVal(f, env); };
  const out = [];
  const bisect = (g, a, b) => {
    let ga = g(a);
    for (let k = 0; k < 60; k++) {
      const m = (a + b) / 2, gm = g(m);
      if (gm === 0) return m;
      if (Math.sign(gm) === Math.sign(ga)) { a = m; ga = gm; } else b = m;
    }
    return (a + b) / 2;
  };
  const xs = (k) => gX(k - 1);
  for (let k = 1; k < pts.length - 1; k++) {
    const a = pts[k - 1], b = pts[k], c = pts[k + 1];
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    if (b === 0) out.push({ x: xs(k), y: 0, t: 'ROOT' });
    else if (a !== 0 && Math.sign(a) !== Math.sign(b)) {
      const x = bisect(ev, xs(k - 1), xs(k));
      if (Math.abs(ev(x)) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))) out.push({ x, y: 0, t: 'ROOT' });
    }
    if (Number.isFinite(c) && ((b > a && b > c) || (b < a && b < c))) {
      const hi = b > a;
      let lo = xs(k - 1), up = xs(k + 1);
      for (let n = 0; n < 60; n++) {
        const m1 = lo + (up - lo) / 3, m2 = up - (up - lo) / 3;
        if ((ev(m1) > ev(m2)) === hi) up = m2; else lo = m1;
      }
      const x = (lo + up) / 2, y = ev(x);
      if (Number.isFinite(y) && Math.abs(gPY(y) - gPY(b)) < 40) out.push({ x, y, t: hi ? 'HIGHEST POINT' : 'LOWEST POINT' });
    }
  }
  if (gX(0) < 0 && gX(G.W) > 0) { const y = ev(0); if (Number.isFinite(y)) out.push({ x: 0, y, t: 'CROSSES Y' }); }
  for (const o of G.list) {
    if (o === it || o.off || !G.samples.has(o.id)) continue;
    const q = G.samples.get(o.id), g = o.info.f, e2 = { x: 0, y: 0, v: G.vars, a: [0] };
    const diff = (x) => { e2.x = e2.a[0] = x; return ev(x) - gVal(g, e2); };
    for (let k = 1; k < pts.length; k++) {
      const d0 = pts[k - 1] - q[k - 1], d1 = pts[k] - q[k];
      if (!Number.isFinite(d0) || !Number.isFinite(d1) || Math.sign(d0) === Math.sign(d1)) continue;
      const x = bisect(diff, xs(k - 1), xs(k));
      if (Math.abs(diff(x)) < 1e-6 * Math.max(1, Math.abs(d0), Math.abs(d1))) out.push({ x, y: ev(x), t: 'CROSSING' });
    }
  }
  return out.slice(0, 80);
}
function gPaint() {
  G.dirty = false;
  const { ctx, W, H } = G;
  if (!ctx || !W || !H || view !== 'graph') return;
  ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  gGrid(ctx);
  G.samples.clear();
  const imps = G.list.filter((it) => !it.off && (it.info.k === 'imp' || it.info.k === 'impin')).length;
  const cell = imps > 2 ? 6 : 4;
  ctx.lineJoin = 'round';
  for (const it of G.list) {
    const inf = it.info;
    if (it.off || !(inf.f || inf.fs)) continue;
    const col = gColor(it.c);
    ctx.strokeStyle = col;
    ctx.lineWidth = it.id === G.focus ? 2.6 : 2;
    ctx.shadowColor = col;
    ctx.shadowBlur = 4;
    const ways = inf.f ? [inf.f, ...(inf.more || [])] : [];
    if (inf.k === 'y' || (inf.k === 'fn' && inf.params.length === 1)) ways.forEach((f, k) => { const pts = gCurve(f, false); if (!k) G.samples.set(it.id, pts); });
    else if (inf.k === 'x') ways.forEach((f) => gCurve(f, true));
    else if (inf.k === 'yin' || inf.k === 'xin') {
      const swap = inf.k === 'xin';
      ctx.shadowBlur = 0;
      ways.forEach((f) => gShade(gCurve(f, swap, inf.op === '<' || inf.op === '>'), inf.op, col, swap));
    } else if (inf.k === 'imp' || inf.k === 'impin') { ctx.shadowBlur = 0; ways.forEach((f) => gImplicit(f, inf.k === 'impin' ? inf.op : null, col, cell)); }
    else if (inf.k === 'pt') for (const pfs of inf.pts) {
      const e = { x: NaN, y: NaN, v: G.vars, a: [] };
      const [x, y] = pfs.map((f) => gVal(f, e));
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(gPX(x), gPY(y), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.font = '12px Consolas, "Lucida Console", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`(${gNum(x)}, ${gNum(y)})`, gPX(x) + 8, gPY(y) - 6);
    }
  }
  ctx.shadowBlur = 0;
  // the picked curve's special points
  const focused = G.list.find((it) => it.id === G.focus && !it.off && G.samples.has(it.id));
  G.pois = focused ? gFindPois(focused) : [];
  if (focused) {
    const col = gColor(focused.c);
    ctx.lineWidth = 2;
    for (const p of G.pois) {
      ctx.fillStyle = C.deep;
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(gPX(p.x), gPY(p.y), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  // hovering: a special point first, otherwise the closest curve under the pointer
  const h = G.hover;
  if (!h || G.drag) return;
  const near = G.pois.map((p) => ({ p, d: Math.hypot(gPX(p.x) - h.x, gPY(p.y) - h.y) })).filter((o) => o.d < 9).sort((a, b) => a.d - b.d)[0];
  if (near) {
    const col = gColor(focused.c);
    gLabel(ctx, `${near.p.t}  (${gNum(near.p.x)}, ${gNum(near.p.y)})`, gPX(near.p.x), gPY(near.p.y), col);
    return;
  }
  let best = null;
  for (const it of G.list) {
    const inf = it.info;
    if (it.off || !inf.f || !['y', 'fn', 'x', 'yin', 'xin'].includes(inf.k) || (inf.k === 'fn' && inf.params.length !== 1)) continue;
    const swap = inf.k === 'x' || inf.k === 'xin';
    const e = { x: 0, y: 0, v: G.vars, a: [0] };
    const u = swap ? gY(h.y) : gX(h.x);
    e.x = e.y = e.a[0] = u;
    for (const f of [inf.f, ...(inf.more || [])]) {
      const v = gVal(f, e);
      if (!Number.isFinite(v)) continue;
      const d = swap ? Math.abs(gPX(v) - h.x) : Math.abs(gPY(v) - h.y);
      if (d < 14 && (!best || d < best.d)) best = { d, x: swap ? v : u, y: swap ? u : v, col: gColor(it.c) };
    }
  }
  if (best) {
    const px = gPX(best.x), py = gPY(best.y);
    ctx.fillStyle = best.col;
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
    gLabel(ctx, `(${gNum(best.x)}, ${gNum(best.y)})`, px, py, best.col);
  }
}

// ---- moving around ----
function gZoom(px, py, k) {
  const x = gX(px), y = gY(py);
  G.view.s = clamp(G.view.s * k, 1e-4, 1e7);
  G.view.cx = x - (px - G.W / 2) / G.view.s;
  G.view.cy = y + (py - G.H / 2) / G.view.s;
  gSave();
  gDraw();
}
// clicking (not dragging) picks the curve under the pointer, so its special points show
function gPick(px, py) {
  let best = null;
  for (const it of G.list) {
    if (it.off || !G.samples.has(it.id)) continue;
    const v = G.samples.get(it.id)[Math.round(px) + 1];
    if (!Number.isFinite(v)) continue;
    const d = Math.abs(gPY(v) - py);
    if (d < 12 && (!best || d < best.d)) best = { d, it };
  }
  G.focus = best ? best.it.id : null;
  gDraw();
}
function initGraph() {
  if (G.ready) return;
  G.ready = true;
  G.cv = $('#gCanvas');
  G.ctx = G.cv.getContext('2d');
  const saved = profile.graph || {};
  G.view = { cx: 0, cy: 0, s: 40, ...(saved.view || {}) };
  G.deg = !!saved.deg;
  G.listW = saved.listW || 320;
  G.fold = !!saved.fold;
  gListLayout();
  gSplitInit();
  for (const d of saved.exprs?.length ? saved.exprs : [{}]) gAdd(d, G.list.length, false);
  new ResizeObserver(gResize).observe($('#gBox'));
  const pos = (e) => { const r = G.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  G.cv.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const p = pos(e);
    G.drag = { x: p.x, y: p.y, cx: G.view.cx, cy: G.view.cy, moved: false };
    const move = (ev) => {
      const q = pos(ev);
      if (Math.abs(q.x - G.drag.x) + Math.abs(q.y - G.drag.y) > 3) G.drag.moved = true;
      if (!G.drag.moved) return;
      G.cv.classList.add('grab');
      G.view.cx = G.drag.cx - (q.x - G.drag.x) / G.view.s;
      G.view.cy = G.drag.cy + (q.y - G.drag.y) / G.view.s;
      gDraw();
    };
    const up = (ev) => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      G.cv.classList.remove('grab');
      const moved = G.drag.moved;
      G.drag = null;
      if (moved) gSave(); else { const q = pos(ev); gPick(q.x, q.y); }
      gDraw();
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  });
  G.cv.addEventListener('mousemove', (e) => { G.hover = pos(e); gDraw(); });
  G.cv.addEventListener('mouseleave', () => { G.hover = null; gDraw(); });
  G.cv.addEventListener('wheel', (e) => { e.preventDefault(); const p = pos(e); gZoom(p.x, p.y, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  G.cv.addEventListener('dblclick', (e) => { const p = pos(e); gZoom(p.x, p.y, 2); });
  $('#gZoomIn').addEventListener('click', () => gZoom(G.W / 2, G.H / 2, 1.6));
  $('#gZoomOut').addEventListener('click', () => gZoom(G.W / 2, G.H / 2, 1 / 1.6));
  $('#gCols').addEventListener('click', gColoursDlg);
  $('#gHome').addEventListener('click', () => { G.view = { cx: 0, cy: 0, s: 40 }; gSave(); gDraw(); });
  $('#gAdd').addEventListener('click', () => gAdd());
  $('#gClear').addEventListener('click', async () => {
    if (!(await ask({ title: 'CLEAR GRAPH', text: 'Remove every line from the graph?', ok: '[ CLEAR ]' }))) return;
    [...G.list].forEach((it) => it.el.remove());
    G.list = [];
    G.focus = null;
    gAdd();
  });
  const angles = () => $$('#gAngle [data-deg]').forEach((b) => b.classList.toggle('on', (b.dataset.deg === '1') === G.deg));
  angles();
  $$('#gAngle [data-deg]').forEach((b) => b.addEventListener('click', () => { G.deg = b.dataset.deg === '1'; angles(); gChanged(); }));
}
document.addEventListener('view', (e) => {
  if (e.detail !== 'graph') return;
  initGraph();
  // the lines were drawn while hidden, so their powers get lifted again now they can be measured
  G.list.forEach((it) => it.field.render());
  gResize();
  gDraw();
});
document.addEventListener('theme', () => { if (G.ready) { gChanged(); } });
