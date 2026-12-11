// ===== the workspace: a board for notes, pictures and strings between them =====
// the board goes on forever: drag an empty spot (or hold the wheel button) to move around, scroll to zoom.
// everything stays where you leave it, also after closing the app. drag things by their top bar, resize them from the
// bottom right corner, double-click an empty spot for a new note there.
// notes hold text and maths: Ctrl+M (or + MATH on the note) starts a line of maths with the same editor as the
// calculator, Enter goes back to text. select text for bold, italic, crossed out and bigger or smaller letters.
// pictures come from the Pictures folder (+ PICTURE). point near any side of a note or picture for its pin and drag it
// onto another one to tie them together with a string, click a string to change its colour or cut it. notes and
// strings take their colours from the same palette as the graph (PALETTE, in graph.js)
const WS = { ready: false, z: 10, notes: new Map(), temp: null, lastString: 'red', picDir: '' };
function wsData() {
  const d = profile.ws || (profile.ws = {});
  d.notes ||= [];
  d.links ||= [];
  d.view ||= { x: 0, y: 0, s: 1 };
  // how strings look: straight or hanging loose, and whether the pins they're tied to show
  d.opt ||= {};
  // the board used to have its own calculator window, now there's just the CALCULATOR tab
  delete d.calc;
  for (const n of d.notes) {
    if (n.k === 'img') continue;
    // notes from before maths was possible were one piece of text
    if (!n.b) { n.b = [{ t: 'text', v: n.t || '' }]; delete n.t; }
    // a note used to be one of four colours (c), now it's any from the palette (col)
    if (n.col == null) { n.col = [0, 1, 2, 5][n.c || 0] ?? 0; delete n.c; }
  }
  for (const l of d.links) if (l.c === 'white') l.c = 'cream';
  return d;
}
// a string's colour (they used to have a red of their own: that's the palette's red now)
const wsStrCol = (c) => palHex(PALETTE.some((p) => p.k === c) ? c : 'red');
const wsStraight = (l) => l?.st ?? !!wsData().opt.straight;
const wsSave = () => saveProfile({ ws: wsData() });
const wsBoard = () => $('#wsBoard');
const wsWorld = () => $('#wsWorld');
function wsDrag(move, up) {
  const m = (ev) => move(ev);
  const u = (ev) => { document.removeEventListener('mousemove', m); document.removeEventListener('mouseup', u); up?.(ev); };
  document.addEventListener('mousemove', m);
  document.addEventListener('mouseup', u);
}

// ---- moving around and zooming ----
function wsApplyView() {
  const v = wsData().view, b = wsBoard();
  wsWorld().style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.s})`;
  b.style.backgroundSize = `${22 * v.s}px ${22 * v.s}px`;
  b.style.backgroundPosition = `${v.x}px ${v.y}px`;
  $('#wsZoomPct').textContent = `${Math.round(v.s * 100)}%`;
  wsFmtUpdate();
}
function wsToWorld(cx, cy) {
  const r = wsBoard().getBoundingClientRect(), v = wsData().view;
  return { x: (cx - r.left - v.x) / v.s, y: (cy - r.top - v.y) / v.s };
}
function wsZoomAt(cx, cy, k) {
  const v = wsData().view, r = wsBoard().getBoundingClientRect();
  const p = wsToWorld(cx, cy);
  v.s = clamp(v.s * k, 0.25, 2.5);
  v.x = cx - r.left - p.x * v.s;
  v.y = cy - r.top - p.y * v.s;
  wsApplyView();
  wsSave();
}
const wsZoomMid = (k) => { const r = wsBoard().getBoundingClientRect(); wsZoomAt(r.left + r.width / 2, r.top + r.height / 2, k); };
// everything in sight at once
function wsShowAll() {
  const d = wsData(), r = wsBoard().getBoundingClientRect();
  const items = d.notes;
  if (!items.length) d.view = { x: 0, y: 0, s: 1 };
  else {
    const x0 = Math.min(...items.map((i) => i.x)), y0 = Math.min(...items.map((i) => i.y));
    const x1 = Math.max(...items.map((i) => i.x + i.w)), y1 = Math.max(...items.map((i) => i.y + i.h));
    const s = clamp(Math.min((r.width - 60) / (x1 - x0), (r.height - 60) / (y1 - y0 + 20), 1), 0.25, 1);
    d.view = { s, x: (r.width - (x1 - x0) * s) / 2 - x0 * s, y: (r.height - (y1 - y0) * s) / 2 - y0 * s + 8 };
  }
  wsApplyView();
  wsSave();
}
// the middle of what you're looking at, on the board
function wsMiddle() {
  const r = wsBoard().getBoundingClientRect();
  return wsToWorld(r.left + r.width / 2, r.top + r.height / 2);
}

// ---- moving and resizing a note or a picture ----
function wsPlace(el, item) {
  el.style.left = `${item.x}px`;
  el.style.top = `${item.y}px`;
  el.style.width = `${item.w}px`;
  el.style.height = `${item.h}px`;
  el.style.zIndex = item.z || ++WS.z;
  WS.z = Math.max(WS.z, item.z || 0);
}
function wsMovable(el, item, min) {
  el.addEventListener('mousedown', () => { el.style.zIndex = item.z = ++WS.z; });
  // by the bar, or anywhere on a picture. the name in the bar is part of the handle too: a click puts the cursor in
  // it to type, dragging from it moves the note (unless you're typing in it already, then dragging selects text)
  el.querySelectorAll('.wbar, .wpic').forEach((h) => h.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || e.target.closest('button, .wpin')) return;
    const name = e.target.closest('.wname');
    if (name && document.activeElement === name) return;
    if (!name) e.preventDefault();
    const p0 = wsToWorld(e.clientX, e.clientY), x0 = item.x, y0 = item.y;
    let moving = !name;
    if (moving) el.classList.add('moving');
    wsDrag((ev) => {
      if (!moving) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return;
        moving = true;
        name.blur();
        window.getSelection()?.removeAllRanges();
        el.classList.add('moving');
      }
      const p = wsToWorld(ev.clientX, ev.clientY);
      item.x = Math.round(x0 + p.x - p0.x);
      item.y = Math.round(y0 + p.y - p0.y);
      el.style.left = `${item.x}px`;
      el.style.top = `${item.y}px`;
      wsDrawLinks();
    }, () => { if (!moving) return; el.classList.remove('moving'); wsSave(); });
  }));
  el.querySelector('.wres').addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const p0 = wsToWorld(e.clientX, e.clientY), w0 = item.w, h0 = item.h;
    wsDrag((ev) => {
      const p = wsToWorld(ev.clientX, ev.clientY);
      if (item.k === 'img' && item.ar) {
        // a picture keeps its shape: it follows whichever way the corner went further
        const w = Math.max(w0 + p.x - p0.x, (h0 + p.y - p0.y - WS_PIC_BAR) * item.ar + 2);
        wsPicSize(item, Math.max(min[0], Math.round(w)));
      } else {
        item.w = Math.max(min[0], Math.round(w0 + p.x - p0.x));
        item.h = Math.max(min[1], Math.round(h0 + p.y - p0.y));
      }
      el.style.width = `${item.w}px`;
      el.style.height = `${item.h}px`;
      wsDrawLinks();
    }, () => wsSave());
  });
}

// ---- notes: a list of text and maths lines ----
// the text can be bold, italic, crossed out and bigger or smaller (data-fs: times the note's normal size). it's kept as
// v (the plain text) and, once anything in it is styled, h (the text with its styles)
const WS_SIZES = [0.7, 0.85, 1, 1.2, 1.45, 1.75, 2.1, 2.5, 3];
const WS_TAGS = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', S: 's', STRIKE: 's', DEL: 's', BR: 'br', DIV: 'div', SPAN: 'span' };
// only those styles stay (pasted or dropped pages bring all sorts)
function wsClean(html) {
  const box = document.createElement('div');
  box.innerHTML = html;
  const walk = (el) => {
    for (const c of [...el.childNodes]) {
      if (c.nodeType === 3) continue;
      if (c.nodeType !== 1) { c.remove(); continue; }
      walk(c);
      const tag = WS_TAGS[c.tagName], fs = +c.dataset?.fs;
      if (!tag || (tag === 'span' && !WS_SIZES.includes(fs))) { c.replaceWith(...c.childNodes); continue; }
      const n = document.createElement(tag);
      if (tag === 'span') n.dataset.fs = fs;
      n.append(...c.childNodes);
      c.replaceWith(n);
    }
  };
  walk(box);
  return box.innerHTML;
}
// the text without its styles (a line break is a new line)
function wsPlain(node) {
  let out = '';
  const walk = (n) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) out += c.data;
      else if (c.nodeName === 'BR') out += '\n';
      else if (c.nodeType === 1) { if (c.nodeName === 'DIV' && out && !out.endsWith('\n')) out += '\n'; walk(c); }
    }
  };
  walk(node);
  return out;
}
const wsTextHtml = (data) => (data.h ? wsClean(data.h) : esc(data.v || '').replace(/\n/g, '<br>'));
function wsTextData(ed) {
  const h = wsClean(ed.innerHTML);
  return /<(b|i|s|span)\b/.test(h) ? { t: 'text', v: wsPlain(ed), h } : { t: 'text', v: wsPlain(ed) };
}
function wsSync(N) {
  N.n.b = N.blocks.map((b) => (b.t === 'math' ? { t: 'math', v: b.field.value } : wsTextData(b.el)));
  wsSave();
}
// the cursor at the very start or the very end of a piece of text (nothing but maybe the last empty line after it)
function wsCaretAt(ed, where) {
  const s = getSelection();
  if (!s.rangeCount || !s.isCollapsed || !ed.contains(s.anchorNode)) return false;
  const c = s.getRangeAt(0), r = document.createRange();
  r.selectNodeContents(ed);
  if (where === 'start') r.setEnd(c.startContainer, c.startOffset);
  else r.setStart(c.endContainer, c.endOffset);
  const f = r.cloneContents();
  return !f.textContent && f.querySelectorAll('br').length <= (where === 'start' ? 0 : 1);
}
function wsCaret(ed, where) {
  ed.focus();
  const r = document.createRange();
  r.selectNodeContents(ed);
  r.collapse(where === 'start');
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
}
const wsSelIn = (ed) => { const s = getSelection(); return s.rangeCount && !s.isCollapsed && ed.contains(s.anchorNode) && ed.contains(s.focusNode); };
// bold, italic, crossed out: on the selected text (or what's typed next)
function wsStyle(N, ed, cmd) {
  document.execCommand('styleWithCSS', false, false);
  document.execCommand(cmd);
  wsSync(N);
  wsFmtUpdate();
}
// the selected text one size bigger (dir 1) or smaller (-1), all of it the same size as where it starts
function wsResize(N, ed, dir) {
  const s = getSelection();
  if (!wsSelIn(ed)) return;
  // the first selected letter's size
  const sel = s.getRangeAt(0), w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
  let first = null;
  for (let t = w.nextNode(); t && !first; t = w.nextNode()) {
    if (!sel.intersectsNode(t) || !t.data.trim() || (t === sel.startContainer && sel.startOffset >= t.data.length) || (t === sel.endContainer && sel.endOffset === 0)) continue;
    first = t;
  }
  const sized = first?.parentElement.closest('[data-fs]');
  const cur = sized && ed.contains(sized) ? +sized.dataset.fs : 1;
  const next = dir > 0 ? WS_SIZES.find((v) => v > cur + 1e-6) : WS_SIZES.findLast((v) => v < cur - 1e-6);
  if (!next) return;
  document.execCommand('styleWithCSS', false, false);
  document.execCommand('fontSize', false, '7');
  const made = [];
  for (const f of ed.querySelectorAll('font[size="7"]')) {
    const sp = document.createElement('span');
    sp.dataset.fs = next;
    sp.append(...f.childNodes);
    sp.querySelectorAll('[data-fs]').forEach((x) => x.replaceWith(...x.childNodes));
    f.replaceWith(sp);
    made.push(sp);
  }
  // the same letters stay selected, so they can go another size (after the tidying up, which can take away what
  // they were in)
  const texts = [];
  for (const sp of made) for (let w = document.createTreeWalker(sp, NodeFilter.SHOW_TEXT), t = w.nextNode(); t; t = w.nextNode()) texts.push(t);
  wsTidy(ed);
  if (texts.length) {
    const r = document.createRange();
    r.setStart(texts[0], 0);
    r.setEnd(texts.at(-1), texts.at(-1).length);
    s.removeAllRanges();
    s.addRange(r);
  }
  ed.normalize();
  wsSync(N);
  wsFmtUpdate();
}
// sizes that don't show any more go: a sized part with no letters of its own (only other sized parts in it), or
// the normal size with nothing bigger or smaller around it
function wsTidy(ed) {
  const own = (n) => (n.nodeType === 3 ? n.data.length > 0 : n.nodeName === 'BR' || (n.nodeType === 1 && !n.dataset.fs && [...n.childNodes].some(own)));
  for (const sp of ed.querySelectorAll('span[data-fs]')) {
    const outer = sp.parentElement.closest('[data-fs]');
    if (![...sp.childNodes].some(own) || (+sp.dataset.fs === 1 && !(outer && ed.contains(outer)))) sp.replaceWith(...sp.childNodes);
  }
}
// the little bar over selected text: B, I, S, smaller, bigger
function wsFmtNote() {
  const s = getSelection();
  if (!s.rangeCount || s.isCollapsed || view !== 'ws') return null;
  const ed = (s.anchorNode?.nodeType === 1 ? s.anchorNode : s.anchorNode?.parentElement)?.closest('.wtext');
  if (!ed || !ed.contains(s.focusNode)) return null;
  const N = WS.notes.get(+ed.closest('.wnote')?.dataset.id);
  return N ? { N, ed } : null;
}
function wsFmtUpdate() {
  const bar = $('#wsFmt');
  if (!bar) return;
  const at = wsFmtNote();
  bar.hidden = !at;
  if (!at) return;
  for (const f of ['bold', 'italic', 'strikeThrough']) bar.querySelector(`[data-f="${f}"]`).classList.toggle('on', document.queryCommandState(f));
  const r = getSelection().getRangeAt(0).getBoundingClientRect(), b = wsBoard().getBoundingClientRect();
  const w = bar.offsetWidth, h = bar.offsetHeight, top = r.top - b.top - h - 8;
  bar.style.left = `${clamp(r.left + r.width / 2 - w / 2 - b.left, 4, Math.max(4, b.width - w - 4))}px`;
  bar.style.top = `${top < 4 ? r.bottom - b.top + 8 : top}px`;
}
document.addEventListener('selectionchange', wsFmtUpdate);
// a formula that works out shows the answer at the end, dimmed: a sum its value, an equation with one unknown
// what the unknown is (k² + 2k + 1 = 0 shows k = −1)
function wsMathValue(blk) {
  const out = blk.el.querySelector('.wmv');
  out.textContent = '';
  const items = blk.field.items;
  if (!items.length || items.every((n) => n.t === 'c' && /[0-9.−]/.test(n.v))) return;
  const { parts, ops } = MX.split(items);
  try {
    const res = calcRun(items, 0, true);
    if (res.k === 'val') out.textContent = `= ${MX.fmt(res.v, 8)}`;
    else if (res.k === 'multi') out.textContent = `= ${res.vs.map((v) => MX.fmt(v, 8)).join(', ')}`;
    // x = 5 already says what it says
    else if (res.k === 'solve' && !(ops.length === 1 && MX.varHead(parts[0]))) {
      const name = res.name.replace(/_(.*)$/, '₍$1₎');
      out.textContent = res.roots.length ? `→ ${name} = ${res.roots.slice(0, 4).map((v) => MX.fmt(v, 8)).join(', ')}${res.roots.length > 4 ? ' …' : ''}` : '→ no real solution';
    }
  } catch {}
}
function wsFocus(N, i, where) {
  const blk = N.blocks[i];
  if (!blk) return false;
  if (blk.t === 'math') {
    blk.field.focus();
    blk.field.cur = { r: blk.field.root, i: where === 'start' ? 0 : blk.field.root.items.length };
    blk.field.anchor = null;
    blk.field.render();
  } else wsCaret(blk.el, where);
  return true;
}
function wsBlock(N, data, at) {
  const blk = { t: data.t };
  if (data.t === 'math') {
    blk.el = document.createElement('div');
    blk.el.className = 'wmb';
    blk.el.innerHTML = '<div class="wmf"></div><span class="wmv"></span>';
    blk.field = new MX.Field(blk.el.querySelector('.wmf'), {
      onChange: () => { wsMathValue(blk); wsSync(N); },
      onEnter: () => wsAfterMath(N, blk),
      onUpOut: () => wsFocus(N, N.blocks.indexOf(blk) - 1, 'end'),
      onDownOut: () => wsFocus(N, N.blocks.indexOf(blk) + 1, 'start'),
      onBackspaceEmpty: () => wsDropMath(N, blk),
      onFocus: () => { N.last = { blk }; },
    });
    if (data.v) blk.field.value = data.v;
  } else {
    const ed = document.createElement('div');
    ed.className = 'wtext';
    ed.contentEditable = 'true';
    ed.spellcheck = false;
    ed.innerHTML = wsTextHtml(data);
    blk.el = ed;
    ed.addEventListener('input', () => {
      // +/- in plain text becomes ± too
      const s = getSelection();
      const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        if (!t.data.includes('+/-')) continue;
        const caret = s.focusNode === t ? s.focusOffset : -1;
        const gone = caret >= 0 ? (t.data.slice(0, caret).match(/\+\/-/g) || []).length * 2 : 0;
        t.data = t.data.replace(/\+\/-/g, '±');
        if (caret >= 0) s.collapse(t, caret - gone);
      }
      // nothing left but the browser's empty line: really empty, so the hint shows
      if (!ed.textContent && ed.querySelectorAll('br').length <= 1) ed.innerHTML = '';
      wsSync(N);
    });
    ed.addEventListener('keydown', (e) => wsTextKey(N, blk, e));
    // pasted text comes in plain, in the note's own style
    ed.addEventListener('paste', (e) => {
      e.preventDefault();
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    });
    ed.addEventListener('drop', (e) => {
      const t = e.dataTransfer?.getData('text/plain');
      if (!t) return;
      e.preventDefault();
      const r = document.caretRangeFromPoint(e.clientX, e.clientY);
      if (r) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      document.execCommand('insertText', false, t);
    });
    ed.addEventListener('focus', () => { N.last = { blk }; });
    ed.addEventListener('blur', () => {
      const s = getSelection();
      N.last = { blk, range: s.rangeCount && ed.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null };
    });
  }
  N.body.insertBefore(blk.el, N.blocks[at]?.el || null);
  N.blocks.splice(at, 0, blk);
  wsPlaceholder(N);
  if (blk.t === 'math') requestAnimationFrame(() => { blk.field.render(); wsMathValue(blk); });
  return blk;
}
function wsPlaceholder(N) {
  N.blocks.forEach((b, i) => { if (b.t === 'text') b.el.dataset.ph = N.blocks.length === 1 && i === 0 ? 'Write something... Ctrl+M (or + MATH) for maths' : ''; });
}
function wsRemoveBlock(N, blk) {
  blk.el.remove();
  N.blocks.splice(N.blocks.indexOf(blk), 1);
  if (!N.blocks.length) wsBlock(N, { t: 'text', v: '' }, 0);
  wsPlaceholder(N);
}
// a line of maths where the cursor is: the text gets split around it
function wsInsertMath(N) {
  const last = N.last;
  let at = N.blocks.length;
  if (last && N.blocks.includes(last.blk)) {
    const blk = last.blk, i = N.blocks.indexOf(blk);
    at = i + 1;
    if (blk.t === 'text') {
      const ed = blk.el, s = getSelection();
      let r = document.activeElement === ed && s.rangeCount ? s.getRangeAt(0) : last.range;
      if (!r || !ed.contains(r.endContainer)) { r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); }
      // everything after the cursor (with its styles) goes into a new piece of text after the maths
      const tail = document.createRange();
      tail.selectNodeContents(ed);
      tail.setStart(r.endContainer, r.endOffset);
      const box = document.createElement('div');
      box.append(tail.extractContents());
      // the line break right where it got split goes: the maths is a line of its own
      if (box.firstChild?.nodeName === 'BR') box.firstChild.remove();
      if (ed.lastChild?.nodeName === 'BR') ed.lastChild.remove();
      if (wsPlain(box).trim()) wsBlock(N, { t: 'text', h: box.innerHTML }, i + 1);
      // nothing before the cursor: the maths takes the empty line's place
      if (!wsPlain(ed).trim()) { ed.remove(); N.blocks.splice(i, 1); at = i; }
    }
  }
  const m = wsBlock(N, { t: 'math' }, at);
  // always a line of text after the maths to carry on in
  if (!N.blocks[at + 1]) wsBlock(N, { t: 'text', v: '' }, at + 1);
  wsSync(N);
  m.field.focus();
}
function wsAfterMath(N, blk) {
  const i = N.blocks.indexOf(blk), next = N.blocks[i + 1];
  if (next && next.t === 'text') return wsFocus(N, i + 1, 'start');
  wsBlock(N, { t: 'text', v: '' }, i + 1);
  wsSync(N);
  requestAnimationFrame(() => wsFocus(N, i + 1, 'start'));
}
// backspace in an empty maths line takes it away. two pieces of text that end up next to each other become one
function wsDropMath(N, blk) {
  const i = N.blocks.indexOf(blk);
  wsRemoveBlock(N, blk);
  const prev = N.blocks[i - 1], next = N.blocks[i];
  if (prev?.t === 'text' && next?.t === 'text') {
    // the cursor goes where the two meet
    const join = document.createTextNode('');
    if (wsPlain(prev.el) && wsPlain(next.el)) prev.el.append(document.createElement('br'));
    prev.el.append(join, ...next.el.childNodes);
    wsRemoveBlock(N, next);
    prev.el.focus();
    getSelection().collapse(join, 0);
  } else if (!wsFocus(N, i - 1, 'end')) wsFocus(N, i, 'start');
  wsSync(N);
}
function wsTextKey(N, blk, e) {
  const ed = blk.el, i = N.blocks.indexOf(blk), k = e.key, ctrl = (e.ctrlKey || e.metaKey) && !e.altKey;
  if (ctrl && k.toLowerCase() === 'm') {
    e.preventDefault();
    N.last = { blk };
    return wsInsertMath(N);
  }
  // Ctrl+B bold, Ctrl+I italic, Ctrl+Shift+X crossed out (Ctrl+U would underline: not one of the note's styles)
  const cmd = ctrl && ({ b: !e.shiftKey && 'bold', i: !e.shiftKey && 'italic', x: e.shiftKey && 'strikeThrough', u: 'none' })[k.toLowerCase()];
  if (cmd) {
    e.preventDefault();
    if (cmd !== 'none') wsStyle(N, ed, cmd);
    return;
  }
  // Shift+Up / Down on selected text: bigger, smaller
  if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && (k === 'ArrowUp' || k === 'ArrowDown') && wsSelIn(ed)) {
    e.preventDefault();
    return wsResize(N, ed, k === 'ArrowUp' ? 1 : -1);
  }
  // Enter is a new line in the same piece of text
  if (k === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    document.execCommand('insertLineBreak');
    return;
  }
  const start = wsCaretAt(ed, 'start'), end = wsCaretAt(ed, 'end');
  if (k === 'Backspace' && start && i > 0) {
    e.preventDefault();
    const empty = !wsPlain(ed) && N.blocks.length > 1;
    wsFocus(N, i - 1, 'end');
    if (empty) { wsRemoveBlock(N, blk); wsSync(N); }
  } else if (e.key === 'ArrowUp' && start && i > 0) { e.preventDefault(); wsFocus(N, i - 1, 'end'); }
  else if (e.key === 'ArrowDown' && end && i < N.blocks.length - 1) { e.preventDefault(); wsFocus(N, i + 1, 'start'); }
}
const wsHasText = (n) => n.b.some((b) => (b.t === 'math' ? b.v?.length : b.v?.trim()));

// a note's (or picture's) name, at the top in its bar. empty: it just says NOTE, or the picture's file name
const wsNameHtml = (n, empty, tip) => `<input class="wname" value="${esc(n.title || '')}" placeholder="${esc(empty)}" maxlength="60" spellcheck="false" autocomplete="off" title="${esc(tip)}"><span class="wgap"></span>`;
function wsNameHook(N) {
  const inp = N.el.querySelector('.wname');
  inp.addEventListener('input', () => {
    if (inp.value.trim()) N.n.title = inp.value; else delete N.n.title;
    wsSave();
  });
  // Enter (or Tab) goes on into the note, Esc just stops typing the name
  inp.addEventListener('keydown', (e) => {
    if (!['Enter', 'Escape', 'Tab'].includes(e.key) || e.shiftKey) return;
    e.preventDefault();
    inp.blur();
    if (e.key !== 'Escape' && N.blocks.length) wsFocus(N, 0, 'start');
  });
  inp.addEventListener('blur', () => { inp.scrollLeft = 0; });
}

// the four pins, one in the middle of each side, for strings
const wsPinsHtml = () => WS_SIDES.map((s) => `<span class="wpin s-${s}" data-side="${s}" title="Drag from here onto another note or picture to tie them together with a string"></span>`).join('');
function wsHook(N) {
  const { el, n } = N;
  el.querySelectorAll('.wpin').forEach((p) => p.addEventListener('mousedown', (e) => wsTie(e, n, p.dataset.side)));
  // pointing near a side shows that side's pin
  el.addEventListener('mousemove', (e) => { if (!WS.temp) wsNear(el, wsSideAt(el, e.clientX, e.clientY, 30)); });
  el.addEventListener('mouseleave', () => { if (!WS.temp) wsNear(el, null); });
}
// off the board, with its strings
function wsRemove(N) {
  const d = wsData();
  d.notes = d.notes.filter((x) => x !== N.n);
  d.links = d.links.filter((l) => l.a !== N.n.id && l.b !== N.n.id);
  WS.notes.delete(N.n.id);
  N.el.remove();
  wsDrawLinks();
  wsSave();
}

// a note's colour: the palette's first (the theme's own colour) is the plain look, any other tints the whole note
function wsTint(el, n) {
  const on = (n.col || 0) !== 0;
  el.classList.toggle('tint', on);
  if (on) el.style.setProperty('--nc', palHex(n.col)); else el.style.removeProperty('--nc');
}
function wsNote(n) {
  if (n.k === 'img') return wsPicture(n);
  const el = document.createElement('div');
  el.className = 'wnote';
  el.dataset.id = n.id;
  wsTint(el, n);
  el.innerHTML = `${wsPinsHtml()}
    <div class="wbar">${wsNameHtml(n, 'NOTE', 'Click to give this note a name, drag to move it')}<button class="wmath" title="Add a math expression where the cursor is (Ctrl+M)">+ MATH</button><button class="wclr" title="Change colour"></button><button class="wx" title="Delete this note">✕</button></div>
    <div class="wbody"></div><div class="wres" title="Drag to resize"></div>`;
  wsPlace(el, n);
  const N = { n, el, body: el.querySelector('.wbody'), blocks: [], last: null };
  WS.notes.set(n.id, N);
  n.b.forEach((b) => wsBlock(N, b, N.blocks.length));
  if (!N.blocks.length) wsBlock(N, { t: 'text', v: '' }, 0);
  // clicking the empty bottom of a note carries on at the end
  N.body.addEventListener('mousedown', (e) => {
    if (e.target !== N.body) return;
    e.preventDefault();
    wsFocus(N, N.blocks.length - 1, 'end');
  });
  el.querySelector('.wmath').addEventListener('mousedown', (e) => e.preventDefault());
  el.querySelector('.wmath').addEventListener('click', () => wsInsertMath(N));
  el.querySelector('.wclr').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    palMenu(r.left - 8, r.bottom + 4, 'NOTE COLOUR', n.col || 0, (i) => { n.col = i; wsTint(el, n); wsSave(); });
  });
  el.querySelector('.wx').addEventListener('click', async () => {
    const what = n.title ? `"${n.title.trim()}"` : 'this note';
    if ((wsHasText(n) || n.title) && !(await ask({ title: 'DELETE NOTE', text: `Throw ${what} away? Its strings go with it.`, ok: '[ DELETE ]' }))) return;
    wsRemove(N);
  });
  wsHook(N);
  wsNameHook(N);
  wsMovable(el, n, [170, 90]);
  wsWorld().appendChild(el);
  return N;
}

// ---- pictures: { k: 'img', p: where it is inside the Pictures folder, ar: its width / height } ----
// drag one by the picture or its bar, resize it from the corner (it keeps its shape). the file itself stays where
// it is: the board only shows it, and ✕ only takes it off the board
const WS_PIC_BAR = 24; // the bar and the frame, on top of the picture itself
const wsPicUrl = (p) => `/api/pic?p=${encodeURIComponent(p)}`;
function wsPicSize(n, w) {
  n.w = w;
  n.h = Math.round((w - 2) / (n.ar || 4 / 3)) + WS_PIC_BAR;
}
function wsPicture(n) {
  const el = document.createElement('div');
  el.className = 'wnote wimg';
  el.dataset.id = n.id;
  const name = n.p.split('/').pop();
  el.innerHTML = `${wsPinsHtml()}
    <div class="wbar">${wsNameHtml(n, name, `PICTURES / ${n.p.split('/').join(' / ')} // click to give it a name of its own, drag to move it`)}<button class="wx" title="Take it off the board (the file stays where it is)">✕</button></div>
    <div class="wpic"><img draggable="false" alt=""></div><div class="wres" title="Drag to resize"></div>`;
  wsPlace(el, n);
  const N = { n, el, body: el.querySelector('.wpic'), blocks: [], last: null };
  WS.notes.set(n.id, N);
  const img = el.querySelector('img');
  img.addEventListener('load', () => {
    el.classList.remove('gone');
    // its real shape, the first time (or when the file got swapped for one of another shape)
    const ar = img.naturalWidth / img.naturalHeight;
    if (ar && Math.abs(ar - (n.ar || 0)) > 0.002) {
      n.ar = ar;
      wsPicSize(n, n.w);
      wsPlace(el, n);
      wsDrawLinks();
      wsSave();
    }
  });
  img.addEventListener('error', () => { el.classList.add('gone'); N.body.dataset.msg = `NOT IN PICTURES ANY MORE:\n${n.p}`; });
  img.src = wsPicUrl(n.p);
  el.querySelector('.wx').addEventListener('click', () => wsRemove(N));
  wsHook(N);
  wsNameHook(N);
  wsMovable(el, n, [90, 60]);
  wsWorld().appendChild(el);
  return N;
}
function wsAddPic(p, ar) {
  const d = wsData(), mid = wsMiddle();
  const n = { id: Date.now(), k: 'img', p, ar: ar || 4 / 3, z: ++WS.z };
  // about 340 across its longer side, whatever the zoom
  wsPicSize(n, Math.round((n.ar >= 1 ? 340 : 340 * n.ar) + 2));
  n.x = Math.round(mid.x - n.w / 2 + (d.notes.length % 6) * 18);
  n.y = Math.round(mid.y - n.h / 2 + (d.notes.length % 6) * 18);
  d.notes.push(n);
  wsSave();
  wsNote(n);
  wsDrawLinks();
}
// choosing one: the Pictures folder and the folders in it, as a grid of thumbnails. nothing from anywhere else
async function wsPicDlg(dir = WS.picDir) {
  let r;
  try {
    r = await (await fetch(`/api/pics?dir=${encodeURIComponent(dir || '')}`)).json();
  } catch {
    return toast('> COULDN\'T LOOK IN THE PICTURES FOLDER.');
  }
  WS.picDir = r.dir;
  let dlg = $('#wsPicDlg');
  if (!dlg) {
    screen.insertAdjacentHTML('beforeend', `<div class="dlg pop wpicdlg" id="wsPicDlg"><div class="dlgbox"><div class="t">APERTURE EDUCATION // PUT A PICTURE ON THE BOARD</div><div class="b">
      <div class="wpp"><button class="cmd" id="wspUp">[ ▲ UP ]</button><span class="wpath" id="wspPath"></span><button class="cmd" id="wspRe" title="Look again">[ REFRESH ]</button></div>
      <div class="wpgrid" id="wspGrid"></div>
      <div class="note" id="wspNote"></div>
      <div class="act">${desktop ? '<button class="cmd" id="wspOpen">[ OPEN THE PICTURES FOLDER ]</button>' : ''}<button class="cmd" id="wspNo">[ CANCEL ]</button></div></div></div></div>`);
    dlg = $('#wsPicDlg');
    $('#wspNo').addEventListener('click', () => dlg.remove());
    $('#wspRe').addEventListener('click', () => wsPicDlg(WS.picDir));
    $('#wspUp').addEventListener('click', () => { if (dlg.dataset.up != null) wsPicDlg(dlg.dataset.up); });
    $('#wspOpen')?.addEventListener('click', () => window.aperture.openPath(dlg.dataset.root));
    $('#wspGrid').addEventListener('click', (e) => {
      const f = e.target.closest('[data-dir]');
      if (f) return wsPicDlg(f.dataset.dir);
      const t = e.target.closest('[data-p]');
      if (!t) return;
      const img = t.querySelector('img');
      wsAddPic(t.dataset.p, img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0);
      dlg.remove();
    });
  }
  dlg.dataset.root = r.root;
  if (r.up != null) dlg.dataset.up = r.up; else delete dlg.dataset.up;
  $('#wspUp').disabled = r.up == null;
  $('#wspPath').textContent = ['PICTURES', ...(r.dir ? r.dir.split('/') : [])].join(' / ');
  $('#wspPath').title = r.root;
  const join = (a, b) => (a ? `${a}/${b}` : b);
  $('#wspGrid').innerHTML = r.missing ? '<div class="wpnone">&gt; THERE\'S NO PICTURES FOLDER ON THIS PC.</div>'
    : !r.folders.length && !r.pics.length ? '<div class="wpnone">&gt; NO PICTURES IN HERE.</div>'
      : [...r.folders.map((f) => `<button class="wpt wpf" data-dir="${esc(join(r.dir, f))}" title="${esc(f)}"><span class="wpi">▤</span><span class="wpn">${esc(f)}</span></button>`),
        ...r.pics.map((p) => `<button class="wpt" data-p="${esc(p.p)}" title="${esc(p.name)}"><span class="wpi"><img loading="lazy" decoding="async" draggable="false" alt="" src="${wsPicUrl(p.p)}"></span><span class="wpn">${esc(p.name)}</span></button>`)].join('');
  $('#wspGrid').scrollTop = 0;
  $('#wspNote').textContent = `Only pictures from your Pictures folder (${r.root}) can go on the board. To use another one, put it in there first.`;
}
function wsAddNote(x, y) {
  const d = wsData(), mid = wsMiddle();
  const n = { id: Date.now(), x: Math.round(x ?? mid.x - 120 + (d.notes.length % 6) * 18), y: Math.round(y ?? mid.y - 100 + (d.notes.length % 6) * 18), w: 240, h: 200, c: 0, z: ++WS.z, b: [{ t: 'text', v: '' }] };
  d.notes.push(n);
  wsSave();
  const N = wsNote(n);
  wsFocus(N, 0, 'end');
}

// ---- strings between notes: they hang from the pins and sag in the middle like yarn on a cork board ----
// they run behind the notes, so they never cover what's written. drag a string to move its bend wherever it's out of
// the way (it keeps that shape when the notes move), click it for its colour, to cut it, or to let it hang again.
// a note has a pin in the middle of each side: the top one is always there, the others show when you point near
// their side. a string goes from whichever pin you drag to the side of the other note you let go nearest to, so a
// note right under another can hang straight down from its bottom instead of going round to the top
const WS_SIDES = ['t', 'r', 'b', 'l'];
function wsPin(n, s = 't') {
  if (s === 'b') return { x: n.x + n.w / 2, y: n.y + n.h };
  if (s === 'l') return { x: n.x, y: n.y + n.h / 2 };
  if (s === 'r') return { x: n.x + n.w, y: n.y + n.h / 2 };
  return { x: n.x + n.w / 2, y: n.y };
}
// the side of a note that's closest to a point on the screen (within `reach` pixels of it, when given)
function wsSideAt(el, cx, cy, reach) {
  const r = el.getBoundingClientRect();
  const d = { t: cy - r.top, b: r.bottom - cy, l: cx - r.left, r: r.right - cx };
  const s = WS_SIDES.reduce((a, b) => (d[b] < d[a] ? b : a));
  return reach == null || d[s] < reach ? s : null;
}
function wsNear(el, side) {
  if (side) el.dataset.near = side; else delete el.dataset.near;
}
// the point in the middle of the string: where it sags to by itself, or where you dragged it (o, from the middle
// of the straight line between the pins). the steeper the string, the less it sags: one going straight down hangs straight
function wsBend(l, a, b) {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const o = l?.o || { x: 0, y: Math.min(150, 18 + len * 0.2) * (len ? Math.abs(b.x - a.x) / len : 1) };
  return { mid, o, h: { x: mid.x + o.x, y: mid.y + o.y } };
}
const wsEnds = (l, byId) => [wsPin(byId.get(l.a), l.sa), wsPin(byId.get(l.b), l.sb)];
// a curve from pin to pin that goes through the bend point (halfway along it)
function wsStringPath(a, b, l) {
  const { mid, h } = wsBend(l, a, b);
  return `M${a.x},${a.y} Q${2 * h.x - mid.x},${2 * h.y - mid.y} ${b.x},${b.y}`;
}
function wsDrawLinks() {
  const d = wsData(), svg = $('#wsLinks'), top = $('#wsLinksTop');
  if (!svg) return;
  const byId = new Map(d.notes.map((n) => [n.id, n]));
  d.links = d.links.filter((l) => byId.has(l.a) && byId.has(l.b) && l.a !== l.b);
  let html = '';
  for (const l of d.links) {
    const [a, b] = wsEnds(l, byId), col = wsStrCol(l.c), straight = wsStraight(l);
    // straight: pin to pin. loose: it sags, and its bend can be dragged
    const p = straight ? `M${a.x},${a.y} L${b.x},${b.y}` : wsStringPath(a, b, l);
    const { h } = wsBend(l, a, b);
    html += `<g data-l="${l.id}"><path class="lsh" d="${p}"/><path class="lst" d="${p}" stroke="${col}"/><path class="lhit" d="${p}"><title>${straight ? 'Click for its colour, to let it hang loose or to cut it' : 'Drag to move the string out of the way, click for its colour or to cut it'}</title></path>${straight ? '' : `<circle class="lbend" cx="${h.x}" cy="${h.y}" r="5" stroke="${col}"/>`}</g>`;
  }
  svg.innerHTML = html;
  // pins where strings are tied can stay out of sight (they still come out when you point near that side)
  wsBoard().classList.toggle('nopins', d.opt.pins === false);
  // the pins that have strings stay out, in the string's colour
  const tied = new Map();
  for (const l of d.links) for (const k of [`${l.a}:${l.sa || 't'}`, `${l.b}:${l.sb || 't'}`]) if (!tied.has(k)) tied.set(k, wsStrCol(l.c));
  for (const N of WS.notes.values()) {
    for (const pin of N.el.querySelectorAll('.wpin')) {
      const k = `${N.n.id}:${pin.dataset.side}`;
      pin.classList.toggle('tied', tied.has(k));
      pin.style.setProperty('--pin', tied.get(k) || '');
    }
  }
  // the one you're tying right now goes over everything, so you can see where it's going
  if (top) top.innerHTML = WS.temp ? `<path class="lst temp" d="${wsStraight(null) ? `M${WS.temp.a.x},${WS.temp.a.y} L${WS.temp.b.x},${WS.temp.b.y}` : wsStringPath(WS.temp.a, WS.temp.b)}" stroke="${wsStrCol(WS.lastString)}"/>` : '';
  wsFmtUpdate();
}
// pressing on a string: dragging moves its bend, a plain click opens its menu
function wsGrabString(e, l) {
  if (wsStraight(l)) return wsDrag(() => {}, (ev) => wsStringMenu(l.id, ev.clientX, ev.clientY));
  const d = wsData(), byId = new Map(d.notes.map((n) => [n.id, n]));
  const { o } = wsBend(l, ...wsEnds(l, byId));
  const p0 = wsToWorld(e.clientX, e.clientY), o0 = { ...o };
  let moved = false;
  wsDrag((ev) => {
    const p = wsToWorld(ev.clientX, ev.clientY);
    if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) return;
    if (!moved) { moved = true; wsBoard().classList.add('bending'); }
    l.o = { x: Math.round(o0.x + p.x - p0.x), y: Math.round(o0.y + p.y - p0.y) };
    wsDrawLinks();
  }, (ev) => {
    wsBoard().classList.remove('bending');
    if (moved) wsSave();
    else wsStringMenu(l.id, ev.clientX, ev.clientY);
  });
}
// dragging from one of a note's pins: a string follows the pointer. over another note it snaps to the side you're
// nearest, and that's where it ties on when you let go
function wsTie(e, from, side = 't') {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  const d = wsData(), fromEl = WS.notes.get(from.id)?.el;
  WS.temp = { a: wsPin(from, side), b: wsToWorld(e.clientX, e.clientY) };
  fromEl?.querySelector(`.wpin.s-${side}`)?.classList.add('from');
  let to = null, toEl = null, toSide = null;
  const aim = (ev) => {
    const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.wnote');
    const n = t && t !== fromEl ? d.notes.find((x) => String(x.id) === t.dataset.id) : null;
    if (toEl && toEl !== t) { toEl.classList.remove('target'); wsNear(toEl, null); }
    to = n;
    toEl = n ? t : null;
    toSide = n ? wsSideAt(t, ev.clientX, ev.clientY) : null;
    if (toEl) { toEl.classList.add('target'); wsNear(toEl, toSide); }
    WS.temp.b = n ? wsPin(n, toSide) : wsToWorld(ev.clientX, ev.clientY);
    wsDrawLinks();
  };
  wsDrawLinks();
  wsBoard().classList.add('tying');
  wsDrag(aim, (ev) => {
    aim(ev);
    WS.temp = null;
    wsBoard().classList.remove('tying');
    fromEl?.querySelector('.wpin.from')?.classList.remove('from');
    if (toEl) { toEl.classList.remove('target'); wsNear(toEl, null); }
    if (fromEl) wsNear(fromEl, null);
    if (to && !d.links.some((l) => (l.a === from.id && l.b === to.id) || (l.a === to.id && l.b === from.id))) {
      d.links.push({ id: Date.now(), a: from.id, sa: side, b: to.id, sb: toSide, c: WS.lastString });
      wsSave();
    } else if (to) toast('> THOSE TWO ARE ALREADY TIED TOGETHER.');
    wsDrawLinks();
  });
}
function wsStringMenu(id, x, y) {
  const d = wsData(), l = d.links.find((k) => String(k.id) === String(id));
  if (!l) return;
  const straight = wsStraight(l);
  palMenu(x, y, 'STRING', palIdx(PALETTE.some((p) => p.k === l.c) ? l.c : 'red'), (i) => { l.c = WS.lastString = PALETTE[i].k; wsSave(); wsDrawLinks(); }, [
    // this one string against how the board has them (STRINGS at the top)
    { label: straight ? 'LET THIS ONE HANG LOOSE' : 'MAKE THIS ONE STRAIGHT', act: () => { l.st = !straight; if (l.st === !!d.opt.straight) delete l.st; wsSave(); wsDrawLinks(); } },
    ...(l.o && !straight ? [{ label: 'LET IT HANG BY ITSELF AGAIN', act: () => { delete l.o; wsSave(); wsDrawLinks(); } }] : []),
    { label: 'CUT THE STRING', act: () => { d.links = d.links.filter((k) => k !== l); wsSave(); wsDrawLinks(); } },
  ]);
}
// the board's own way of drawing strings (one string can still be set the other way in its menu)
function wsStringsMenu(x, y) {
  const o = wsData().opt, set = (patch) => { Object.assign(o, patch); wsSave(); wsDrawLinks(); };
  const dot = (on) => (on ? '● ' : '  ');
  openMenu(x, y, 'STRINGS', [
    { label: `${dot(!o.straight)}LOOSE`, hint: 'THEY HANG AND SAG', act: () => set({ straight: false }) },
    { label: `${dot(!!o.straight)}STRAIGHT`, hint: 'PIN TO PIN', act: () => set({ straight: true }) },
    '-',
    { label: `${dot(o.pins !== false)}SHOW THEIR PINS`, act: () => set({ pins: true }) },
    { label: `${dot(o.pins === false)}HIDE THEIR PINS`, hint: 'POINT NEAR A SIDE', act: () => set({ pins: false }) },
  ]);
}

function initWorkspace() {
  if (WS.ready) return;
  WS.ready = true;
  const d = wsData(), board = wsBoard();
  // the strings behind the notes, and a layer on top for the one being tied
  wsWorld().innerHTML = '<svg class="wslinks" id="wsLinks"></svg><svg class="wslinks top" id="wsLinksTop"></svg>';
  d.notes.forEach(wsNote);
  wsDrawLinks();
  wsApplyView();
  // drag an empty spot (or anywhere with the wheel button held) to move the board
  board.addEventListener('mousedown', (e) => {
    const empty = e.target === board || e.target === wsWorld() || e.target.id === 'wsLinks';
    if (!(e.button === 1 || (e.button === 0 && empty))) return;
    e.preventDefault();
    if (board.contains(document.activeElement)) document.activeElement.blur();
    const v = wsData().view, x0 = v.x, y0 = v.y, sx = e.clientX, sy = e.clientY;
    board.classList.add('panning');
    wsDrag((ev) => { v.x = x0 + ev.clientX - sx; v.y = y0 + ev.clientY - sy; wsApplyView(); }, () => { board.classList.remove('panning'); wsSave(); });
  });
  // the wheel zooms, except inside a note, where it scrolls (hold Ctrl to zoom there too)
  board.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && e.target.closest('.wnote .wbody')) return;
    e.preventDefault();
    wsZoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });
  board.addEventListener('dblclick', (e) => {
    if (!(e.target === board || e.target === wsWorld() || e.target.id === 'wsLinks')) return;
    const p = wsToWorld(e.clientX, e.clientY);
    wsAddNote(p.x - 20, p.y - 12);
  });
  // strings: drag to bend one out of the way, click to recolour or cut it, right-click for the menu straight away
  $('#wsLinks').addEventListener('mousedown', (e) => {
    const g = e.target.closest('[data-l]');
    if (!g) return;
    e.preventDefault();
    e.stopPropagation();
    const l = wsData().links.find((k) => String(k.id) === g.dataset.l);
    if (!l) return;
    if (e.button === 2) return wsStringMenu(l.id, e.clientX, e.clientY);
    if (e.button === 0) wsGrabString(e, l);
  });
  $('#wsLinks').addEventListener('contextmenu', (e) => e.preventDefault());
  $('#wsNote').addEventListener('click', () => wsAddNote());
  $('#wsStr').addEventListener('click', (e) => { const r = e.currentTarget.getBoundingClientRect(); wsStringsMenu(r.left, r.bottom + 4); });
  // the bar over selected text (pressing its buttons keeps the text selected)
  board.insertAdjacentHTML('beforeend', `<div class="wsfmt" id="wsFmt" hidden><button data-f="bold" title="Bold (Ctrl+B)"><b>B</b></button><button data-f="italic" title="Italic (Ctrl+I)"><i>I</i></button><button data-f="strikeThrough" title="Crossed out (Ctrl+Shift+X)"><s>S</s></button><span class="fsep"></span><button data-f="-1" title="Smaller (Shift+Down)">A&minus;</button><button data-f="1" title="Bigger (Shift+Up)">A+</button></div>`);
  $('#wsFmt').addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
  $('#wsFmt').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'), at = wsFmtNote();
    if (!b || !at) return;
    const f = b.dataset.f;
    if (f === '1' || f === '-1') wsResize(at.N, at.ed, +f); else wsStyle(at.N, at.ed, f);
  });
  $('#wsPic').addEventListener('click', () => wsPicDlg());
  $('#wsClear').addEventListener('click', async () => {
    if (!d.notes.length) return;
    const pics = d.notes.filter((n) => n.k === 'img').length, notes = d.notes.length - pics;
    const what = [notes ? plural(notes, 'note') : '', pics ? plural(pics, 'picture') : ''].filter(Boolean).join(' and ');
    if (!(await ask({ title: 'CLEAR THE BOARD', text: `Take all ${what} off the board, with their strings? (Picture files stay where they are.)`, ok: '[ CLEAR ]' }))) return;
    $$('.wnote', wsBoard()).forEach((el) => el.remove());
    WS.notes.clear();
    d.notes = [];
    d.links = [];
    wsDrawLinks();
    wsSave();
  });
  $('#wsZoomIn').addEventListener('click', () => wsZoomMid(1.25));
  $('#wsZoomOut').addEventListener('click', () => wsZoomMid(0.8));
  $('#wsZoomPct').addEventListener('click', () => wsZoomMid(1 / wsData().view.s));
  $('#wsAll').addEventListener('click', wsShowAll);
}
document.addEventListener('view', (e) => {
  if (e.detail !== 'ws') return;
  initWorkspace();
  // things drawn while the board was hidden get measured again
  for (const N of WS.notes.values()) {
    if (N.n.k !== 'img') wsTint(N.el, N.n);
    N.blocks.forEach((b) => b.t === 'math' && b.field.render());
  }
  wsDrawLinks();
});
