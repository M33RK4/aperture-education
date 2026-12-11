// ===== the calculator (study mode) =====
// a tape like an old adding machine: everything you worked out stays on it. click a line to write it again, click an
// answer to use it, ↑ / ↓ in the box goes through what you wrote before. besides sums it also:
//   a = 5          keeps a number in a letter for later        f(x) = x² + 1   makes your own function, f(3) uses it
//   2x + 3 = 11    solves for the letter that has no value    3 > 2           says TRUE or FALSE
const CALC = { vars: {}, fns: {}, deg: false, ready: false };

function calcLoad() {
  if (CALC.ready) return;
  CALC.ready = true;
  CALC.vars = { ...(profile.calcVars || {}) };
  CALC.fns = { ...(profile.calcFns || {}) };
  CALC.deg = !!profile.calcDeg;
}
function calcSaveVars() {
  saveProfile({ calcVars: { ...CALC.vars }, calcFns: { ...CALC.fns } });
  document.dispatchEvent(new CustomEvent('calcvars'));
}
// your functions, ready to use
function calcFnMap() {
  const map = new Map();
  for (const [name, d] of Object.entries(CALC.fns)) map.set(name, { n: d.params.length, params: d.params, src: d.body, run: () => NaN });
  for (const f of map.values()) {
    try {
      const body = MX.compile(MX.parse(MX.de(f.src), { fns: new Set(map.keys()) }), { deg: CALC.deg, params: f.params, fns: map });
      f.run = (a, e) => body({ x: e.x, y: e.y, v: e.v, a });
    } catch {}
  }
  return map;
}
const nameNodes = (name) => (name.includes('_') ? [name[0], { t: 'sub', r: [[...name.slice(2)]] }] : [name]);

// works out one line. dry = only looking (the live answer while you type), nothing gets kept
function calcRun(items, ans, dry = false) {
  calcLoad();
  const { parts, ops } = MX.split(items);
  const fns = calcFnMap();
  const ctx = { fns: new Set(fns.keys()) };
  const vars = { ...CALC.vars, ans };
  const env = (a = []) => ({ x: NaN, y: NaN, v: vars, a });
  const run = (ast, o = {}) => MX.compile(ast, { deg: CALC.deg, fns, ...o });
  const missing = (ast, also = []) => [...MX.free(ast)].find((v) => !(v in vars) && !also.includes(v));
  const noValue = (v) => MX.err(v === 'x' || v === 'y'
    ? `There's an ${v} in there. Add = and something, and I'll solve for ${v}.`
    : `${v} has no value yet. Give it one first, like ${v} = 5`);

  if (!ops.length) {
    const ast = MX.parse(parts[0], ctx);
    const miss = missing(ast);
    if (miss) throw noValue(miss);
    // ± gives more than one answer
    const vs = MX.expand(ast).map((a) => run(a)(env()));
    return vs.length > 1 ? { k: 'multi', vs } : { k: 'val', v: vs[0] };
  }
  if (ops.length > 1) throw MX.err('Only one = or < per line.');
  const [L, R] = parts, op = ops[0];
  if (!L.length || !R.length) throw MX.err(`There's nothing on one side of the ${op}.`);
  if (op === '=') {
    // f(x) = ...: a function of your own
    const head = MX.fnHead(L);
    if (head && !['x', 'y', 'e'].includes(head.name)) {
      const body = MX.parse(R, { fns: new Set([...fns.keys(), head.name]) });
      if (MX.calls(body).has(head.name)) throw MX.err(`${head.name} can't use itself.`);
      const miss = missing(body, head.params);
      if (miss) throw noValue(miss);
      run(body, { params: head.params });
      if (!dry) {
        CALC.fns[head.name] = { params: head.params, body: MX.ser({ items: R }) };
        delete CALC.vars[head.name];
        calcSaveVars();
      }
      return { k: 'fn', name: head.name, params: head.params };
    }
    // a = something it can work out: keep it in a. (x and y stay free for solving)
    const name = MX.varHead(L);
    if (name && !['x', 'y', 'e'].includes(name)) {
      const ast = MX.parse(R, ctx);
      if (!missing(ast)) {
        const v = run(ast)(env());
        if (!dry) {
          CALC.vars[name] = v;
          delete CALC.fns[name];
          calcSaveVars();
        }
        return { k: 'set', name, v };
      }
    }
  }
  // an equation or a comparison
  const la = MX.parse(L, ctx), ra = MX.parse(R, ctx);
  const unknown = [...new Set([...MX.free(la), ...MX.free(ra)])].filter((v) => !(v in vars));
  const ls = MX.expand(la), rs = MX.expand(ra);
  if (!unknown.length) {
    if (ls.length * rs.length > 1) throw MX.err('A ± can\'t be TRUE or FALSE, it\'s two different numbers.');
    const a = run(la)(env()), b = run(ra)(env());
    const eq = Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));
    const ok = { '=': eq, '<': a < b && !eq, '>': a > b && !eq, '≤': a < b || eq, '≥': a > b || eq }[op];
    return { k: 'bool', ok };
  }
  if (unknown.length > 1) throw MX.err(`Too many unknowns (${unknown.join(', ')}). Give all but one of them a value first.`);
  if (op !== '=') throw MX.err('I can only solve it with an =, not with < or >.');
  const v = unknown[0];
  // with a ± every way of reading it gets solved, and the answers go together (x = ±3 is 3 and −3)
  const roots = [];
  for (const l of ls) {
    for (const r of rs) {
      const fl = run(l, { params: [v] }), fr = run(r, { params: [v] });
      roots.push(...MX.solve((t) => { const e = env([t]); return fl(e) - fr(e); }));
    }
  }
  roots.sort((a, b) => a - b);
  return { k: 'solve', name: v, roots: roots.filter((x, i) => !i || Math.abs(x - roots[i - 1]) > 1e-9 * Math.max(1, Math.abs(x))) };
}

// how a result looks: main is maths in the saved form, side the same number as a fraction, text is plain words
function calcShow(res) {
  switch (res.k) {
    case 'val': {
      const out = { main: ['=', ...MX.numNodes(res.v)] };
      const f = MX.toFrac(res.v);
      if (f && f.d > 1) out.side = [...(f.n < 0 ? ['−'] : []), { t: 'frac', r: [[...String(Math.abs(f.n))], [...String(f.d)]] }];
      return out;
    }
    case 'multi': {
      const main = ['='];
      res.vs.forEach((x, i) => main.push(...(i ? [','] : []), ...MX.numNodes(x, res.vs.length > 2 ? 8 : 12)));
      return { main };
    }
    case 'set': return { main: [...nameNodes(res.name), '=', ...MX.numNodes(res.v)], text: 'KEPT', cls: 'kept' };
    case 'fn': return { main: [res.name, { t: 'par', r: [[...res.params.join(',')]] }], text: 'IS READY TO USE', cls: 'kept' };
    case 'bool': return { text: res.ok ? 'TRUE' : 'FALSE', cls: res.ok ? 'yes' : 'no' };
    case 'solve': {
      if (!res.roots.length) return { text: 'NO REAL SOLUTION', cls: 'no' };
      // lots of answers (sin x = 0.5 has endless ones): the ones nearest 0
      const r = res.roots.length > 6 ? [...res.roots].sort((a, b) => Math.abs(a) - Math.abs(b)).slice(0, 6).sort((a, b) => a - b) : res.roots;
      const main = [...nameNodes(res.name), '='];
      r.forEach((x, i) => main.push(...(i ? [','] : []), ...MX.numNodes(x, r.length > 2 ? 8 : 12)));
      return res.roots.length > 6 ? { main, text: `+ ${res.roots.length - 6} MORE` } : { main };
    }
    default: return { text: '?' };
  }
}
function calcOut(o) {
  const w = document.createElement('span');
  w.className = 'cout';
  if (!o) return w;
  if (o.main) w.append(MX.render(o.main));
  if (o.side) w.append(MX.render(o.side, 'mside'));
  if (o.text) {
    const t = document.createElement('span');
    t.className = `ctext ${o.cls || ''}`;
    t.textContent = o.text;
    w.append(t);
  }
  return w;
}

// a line kept by an older calculator was only text ("5÷2") with no answer saved. it gets read again and worked out,
// a line that can't be read at all is dropped
function oldLine(h) {
  if (!h || typeof h !== 'object') return null;
  if (typeof h.e === 'string') {
    try { h = { e: MX.ser({ items: MX.fromText(h.e) }) }; } catch { return null; }
  }
  if (!Array.isArray(h.e)) return null;
  if (!h.out) {
    try {
      const res = calcRun(MX.de(h.e), 0, true);
      h.out = calcShow(res);
      const v = calcAnswer(res);
      h.v = v == null ? null : String(v);
    } catch { h.out = { text: '?' }; h.v = null; }
  }
  return h;
}
// the number a result leaves behind for ANS
const calcAnswer = (res) => (res.k === 'val' || res.k === 'set' ? res.v : res.k === 'multi' ? res.vs[0] : res.k === 'solve' && res.roots.length === 1 ? res.roots[0] : null);

// one calculator: a tape and a line to type in. key = where its tape is kept in the profile
function makeCalc(host, { key }) {
  calcLoad();
  host.classList.add('calc');
  host.innerHTML = '<div class="ctape"></div><div class="cline"><span class="cgt">&gt;</span><div class="cfield"></div></div><div class="cmsg"></div>';
  const tape = host.querySelector('.ctape'), msg = host.querySelector('.cmsg');
  const hist = (Array.isArray(profile[key]) ? profile[key].slice(-150) : []).map(oldLine).filter(Boolean);
  let recall = -1, draft = null;
  const lastAns = () => {
    for (let i = hist.length - 1; i >= 0; i--) if (hist[i].v != null) return parseFloat(hist[i].v);
    return 0;
  };
  const field = new MX.Field(host.querySelector('.cfield'), {
    placeholder: 'type maths here, Enter works it out',
    onChange: () => { recall = -1; preview(); },
    onEnter: () => commit(),
    onUpOut: () => walk(-1),
    onDownOut: () => walk(1),
  });

  function preview() {
    msg.className = 'cmsg';
    msg.replaceChildren();
    if (field.isEmpty()) return;
    try {
      const out = calcShow(calcRun(field.items, lastAns(), true));
      msg.classList.add('live');
      msg.replaceChildren(calcOut(out));
    } catch {} // errors only show when you press Enter
  }
  function commit() {
    if (field.isEmpty()) return;
    try {
      const res = calcRun(field.items, lastAns(), false);
      const v = calcAnswer(res);
      hist.push({ e: field.value, out: calcShow(res), v: v == null ? null : String(v) });
      if (hist.length > 150) hist.shift();
      saveProfile({ [key]: hist.slice() });
      field.value = [];
      recall = -1;
      preview();
      draw();
    } catch (e) {
      msg.className = 'cmsg bad';
      msg.textContent = `> ${e instanceof MX.MathError ? e.message : e instanceof RangeError ? 'That goes round in circles forever.' : `That broke: ${e.message}`}`;
    }
  }
  // ↑ / ↓ go through what you wrote before, like a terminal
  function walk(d) {
    if (!hist.length) return;
    if (recall === -1) {
      if (d > 0) return;
      draft = field.value;
      recall = hist.length;
    }
    recall = Math.max(0, Math.min(hist.length, recall + d));
    field.value = recall === hist.length ? draft : hist[recall].e;
    if (recall === hist.length) recall = -1;
    preview();
  }
  function draw() {
    if (!hist.length) {
      tape.innerHTML = `<div class="cempty">Nothing worked out yet.<br><br>
        <b>/</b> or <b>:</b> fraction &nbsp; <b>^</b> power (write as much as you like in it) &nbsp; <b>sqrt</b> root &nbsp; <b>( )</b> brackets<br>
        <b>→</b> or <b>space</b> at the end of a power steps out of it &nbsp; <b>↑ ↓</b> top and bottom of a fraction<br>
        <b>a = 5</b> keeps a number &nbsp; <b>f(x) = x^2 + 1</b> makes a function &nbsp; <b>2x + 3 = 11</b> solves for x</div>`;
      return;
    }
    tape.replaceChildren(...hist.map((h, i) => {
      const d = document.createElement('div');
      d.className = 'centry';
      d.dataset.i = i;
      const q = document.createElement('div');
      q.className = 'cq';
      q.title = 'Click to write this again';
      q.append(MX.render(h.e));
      const a = document.createElement('div');
      a.className = `ca${h.v != null ? ' use' : ''}`;
      if (h.v != null) a.title = 'Click to use this answer';
      a.append(calcOut(h.out));
      const x = document.createElement('button');
      x.className = 'cdel';
      x.title = 'Remove this line';
      x.textContent = '✕';
      d.append(x, q, a);
      return d;
    }));
    tape.scrollTop = tape.scrollHeight;
  }
  const useAnswer = (h) => { field.insert(MX.numNodes(parseFloat(h.v))); field.focus(); };
  const removeLine = (i) => { hist.splice(i, 1); saveProfile({ [key]: hist.slice() }); draw(); };
  async function clearAll() {
    if (!hist.length) return;
    if (!(await ask({ title: 'CLEAR HISTORY', text: `Clear this calculator's history (${plural(hist.length, 'line')})? Kept numbers and functions stay.`, ok: '[ CLEAR ]' }))) return;
    hist.length = 0;
    saveProfile({ [key]: [] });
    draw();
  }
  tape.addEventListener('mousedown', (e) => { if (e.target.closest('.centry')) e.preventDefault(); });
  tape.addEventListener('click', (e) => {
    const en = e.target.closest('.centry');
    if (!en) return field.focus();
    const h = hist[+en.dataset.i];
    if (e.target.closest('.cdel')) return removeLine(+en.dataset.i);
    if (e.target.closest('.ca.use')) return useAnswer(h);
    field.value = h.e;
    field.focus();
    preview();
  });
  tape.addEventListener('contextmenu', (e) => {
    const en = e.target.closest('.centry');
    if (!en) return;
    e.preventDefault();
    const i = +en.dataset.i, h = hist[i];
    openMenu(e.clientX, e.clientY, 'THIS LINE', [
      { label: 'WRITE IT AGAIN', act: () => { field.value = h.e; field.focus(); preview(); } },
      ...(h.v != null ? [{ label: 'USE THE ANSWER', act: () => useAnswer(h) },
        { label: 'COPY THE ANSWER', act: () => navigator.clipboard.writeText(MX.fmt(parseFloat(h.v)).replace(/−/g, '-')) }] : []),
      { label: 'COPY AS TEXT', act: () => navigator.clipboard.writeText(MX.text({ items: MX.de(h.e) })) },
      '-',
      { label: 'REMOVE THIS LINE', act: () => removeLine(i) },
      { label: 'CLEAR ALL HISTORY', act: clearAll },
    ]);
  });
  draw();
  return {
    field,
    run: commit,
    focus: () => field.focus(),
    clear: clearAll,
    redraw: draw,
  };
}

// ---- the buttons. a = what it does (Field.cmd), b = what's written on it ----
const KEYS_FULL = [
  ['sq', 'x<sup>2</sup>'], ['pow', 'x<sup>y</sup>'], ['sqrt', '√x'], ['nroot', '<sup>n</sup>√x'], ['frac', '<sup>a</sup>⁄<sub>b</sub>'], ['abs', '|x|'],
  ['sin', 'sin'], ['cos', 'cos'], ['tan', 'tan'], ['ln', 'ln'], ['log', 'log'], ['exp', 'e<sup>x</sup>'],
  ['arcsin', 'sin<sup>−1</sup>'], ['arccos', 'cos<sup>−1</sup>'], ['arctan', 'tan<sup>−1</sup>'], ['!', 'n!'], ['π', 'π'], ['±', '±'],
  ['7', '7'], ['8', '8'], ['9', '9'], ['(', '('], [')', ')'], ['back', '⌫'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['*', '×'], ['/', '÷'], ['clear', 'AC'],
  ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+'], ['-', '−'], ['ans', 'ANS'],
  ['0', '0'], ['.', '.'], ['x', 'x'], ['=', '='], ['left', '◄'], ['right', '►'],
];
function keyClass(c) {
  if (/^[0-9.]$/.test(c)) return 'kn';
  if (['+', '-', '±', '*', '/', '=', '(', ')'].includes(c)) return 'ko';
  if (['back', 'clear', 'left', 'right', 'ans'].includes(c)) return 'ka';
  return 'kf';
}
function makeKeypad(host, getField, onEnter, keys = KEYS_FULL) {
  host.classList.add('keypad');
  host.innerHTML = keys.map(([c, l]) => `<button class="key ${keyClass(c)}" data-k="${esc(c)}"><span>${l}</span></button>`).join('')
    + (onEnter ? '<button class="key kenter" data-k="enter">[ ENTER ]</button>' : '');
  // pressing a button doesn't take the cursor out of the maths box
  host.addEventListener('mousedown', (e) => { if (e.target.closest('.key')) e.preventDefault(); });
  host.addEventListener('click', (e) => {
    const b = e.target.closest('.key');
    if (!b) return;
    const f = getField();
    if (b.dataset.k === 'enter') return onEnter?.();
    f.cmd(b.dataset.k);
    f.focus();
  });
}

// ---- the calculator screen ----
let calcMain = null;
function drawCalcVars() {
  const box = $('#calcVars');
  if (!box) return;
  const vars = Object.entries(CALC.vars), fns = Object.entries(CALC.fns);
  if (!vars.length && !fns.length) {
    box.innerHTML = '<div class="ch">KEPT</div><div class="cvnone">Nothing kept. Type a = 5 to keep a number in a letter.</div>';
    return;
  }
  box.innerHTML = '<div class="ch">KEPT<button class="cmd" id="calcForget" title="Forget every kept number and function">[ FORGET ALL ]</button></div><div class="cvlist"></div>';
  const list = box.querySelector('.cvlist');
  for (const [n, v] of vars) list.append(MX.render([...nameNodes(n), '=', ...MX.numNodes(v, 8)]));
  for (const [n, d] of fns) list.append(MX.render([n, { t: 'par', r: [[...d.params.join(',')]] }, '=', ...d.body]));
  $('#calcForget').addEventListener('click', async () => {
    if (!(await ask({ title: 'FORGET', text: 'Forget every kept number and function?', ok: '[ FORGET ]' }))) return;
    CALC.vars = {};
    CALC.fns = {};
    calcSaveVars();
  });
}
function calcAngles() {
  $$('#calcAngle [data-deg]').forEach((b) => b.classList.toggle('on', (b.dataset.deg === '1') === CALC.deg));
}
function initCalcView() {
  if (calcMain) return;
  calcMain = makeCalc($('#calcMain'), { key: 'calcHist' });
  makeKeypad($('#calcKeys'), () => calcMain.field, () => calcMain.run());
  drawCalcVars();
  calcAngles();
  $$('#calcAngle [data-deg]').forEach((b) => b.addEventListener('click', () => {
    CALC.deg = b.dataset.deg === '1';
    saveProfile({ calcDeg: CALC.deg });
    calcAngles();
    calcMain.field.focus();
    calcMain.field.o.onChange();
  }));
  $('#calcClear').addEventListener('click', () => calcMain.clear());
}
document.addEventListener('calcvars', drawCalcVars);
document.addEventListener('view', (e) => {
  if (e.detail !== 'calc') return;
  initCalcView();
  setTimeout(() => calcMain.focus(), 30);
});
