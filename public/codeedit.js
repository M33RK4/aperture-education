// ===== the C++ editor of the COMPILER tab (personalized) =====
// a textarea you type in, with the coloured code drawn underneath it. it behaves like Visual Studio's editor where it
// matters: Enter keeps the indent (and adds one after {), } moves back out, brackets and quotes come in pairs, Tab /
// Shift+Tab indent whole lines, Ctrl+/ (or Ctrl+K Ctrl+C / Ctrl+K Ctrl+U) comments lines, Ctrl+D copies a line and
// Alt+↑ / ↓ moves it. errors get a red wavy line, warnings a green one, and the mouse on such a line says what's wrong.
// while you type it suggests how to go on (complete.js): Tab takes the marked one, ↑ ↓ pick another, Esc closes the list.
// Tab also steps over a bracket or quote that closes, and goes to the next place to fill in after a for or an if
const CE_KW = new Set(('alignas alignof asm auto bool break case catch char char16_t char32_t class const constexpr const_cast continue '
  + 'decltype default delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long '
  + 'mutable namespace new noexcept nullptr operator private protected public register reinterpret_cast return short signed sizeof '
  + 'static static_assert static_cast struct switch template this throw true try typedef typeid typename union unsigned using virtual '
  + 'void volatile wchar_t while').split(' '));
const CE_LIB = new Set(('std cout cin cerr endl string getline ignore rand srand time strlen strcpy strcpy_s strcat strcat_s strcmp '
  + 'strncpy_s strncmp strchr strstr toupper tolower isdigit isalpha isupper islower isspace abs pow sqrt round floor ceil size_t '
  + 'printf scanf scanf_s setw setprecision fixed system NULL main swap max min exit').split(' '));
const CE_TOK = /(\/\/[^\n]*)|(\/\*[\s\S]*?(?:\*\/|$))|("(?:[^"\\\n]|\\.)*"?)|('(?:[^'\\\n]|\\.)*'?)|(^[ \t]*#[ \t]*include\b[^\n]*|^[ \t]*#[ \t]*\w+)|(\b\d[\w.']*|\.\d[\w]*)|([A-Za-z_]\w*)/gm;

// C++ text → coloured html. also used for the code in the course's lessons
function ceHighlight(src) {
  let out = '', at = 0, m, prev = '';
  CE_TOK.lastIndex = 0;
  while ((m = CE_TOK.exec(src))) {
    if (!m[0]) { CE_TOK.lastIndex++; continue; }
    out += esc(src.slice(at, m.index));
    const t = m[0];
    let cls = '';
    if (m[1] || m[2]) cls = 'c';
    else if (m[3] || m[4]) cls = 's';
    else if (m[5]) {
      // #include <iostream>: the part in <> or "" is coloured like text
      const inc = /^([ \t]*#[ \t]*include)([ \t]*)(<[^>\n]*>?|"[^"\n]*"?)?(.*)$/.exec(t);
      if (inc) out += `<i class="p">${esc(inc[1])}</i>${inc[2]}${inc[3] ? `<i class="s">${esc(inc[3])}</i>` : ''}${esc(inc[4])}`;
      else out += `<i class="p">${esc(t)}</i>`;
      at = m.index + t.length;
      prev = t;
      continue;
    } else if (m[6]) cls = 'n';
    else if (CE_KW.has(t)) cls = 'k';
    else if (CE_LIB.has(t)) cls = 'f';
    // a name right after struct / class is a type
    else if (/^(struct|class|enum)$/.test(prev)) cls = 't';
    out += cls ? `<i class="${cls}">${esc(t)}</i>` : esc(t);
    at = m.index + t.length;
    prev = t;
  }
  return out + esc(src.slice(at));
}

class CodeEditor {
  constructor(host, { onChange, onKey } = {}) {
    this.onChange = onChange || (() => {});
    this.onKey = onKey || (() => false);
    this.diags = [];
    this.lines = 1;
    host.innerHTML = '<div class="ce"><div class="ce-scroll"><div class="ce-inner"><div class="ce-gut"></div><div class="ce-code">'
      + '<div class="ce-cur"></div><div class="ce-marks"></div><pre class="ce-hl"></pre>'
      + '<textarea class="ce-ta" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off"></textarea><div class="ce-pop" hidden></div></div></div></div></div>';
    this.root = host.firstChild;
    this.scroll = $('.ce-scroll', this.root);
    this.gut = $('.ce-gut', this.root);
    this.hl = $('.ce-hl', this.root);
    this.marks = $('.ce-marks', this.root);
    this.cur = $('.ce-cur', this.root);
    this.ta = $('.ce-ta', this.root);
    this.popEl = $('.ce-pop', this.root);
    this.pop = null; // the open list: { from, to, items, at }
    this.stops = null; // where Tab goes next in a for / if / switch that was just put in
    this.was = '';
    const ta = this.ta;
    ta.addEventListener('input', (e) => {
      this.moveStops(e);
      const typed = !this.quiet && (e.inputType === 'insertText' || (e.inputType === 'deleteContentBackward' && this.pop));
      this.popHide();
      this.render();
      this.onChange();
      if (typed) this.suggest();
    });
    ta.addEventListener('mousedown', () => { this.popHide(); this.stops = null; });
    // a click in the list puts that one in, the caret stays where it is
    this.popEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const it = e.target.closest('[data-i]');
      if (it && this.pop) { this.pop.at = +it.dataset.i; this.accept(); }
    });
    ta.addEventListener('keydown', (e) => this.key(e));
    // the textarea is as big as the code, it never scrolls itself (the box around it does)
    ta.addEventListener('scroll', () => { ta.scrollTop = 0; ta.scrollLeft = 0; });
    // the typing box lies over the wavy lines, so it's the one that says what's wrong there
    ta.addEventListener('mousemove', (e) => {
      const line = Math.floor((e.clientY - this.hl.getBoundingClientRect().top) / this.lh()) + 1;
      const say = this.diags.filter((d) => d.line === line).map((d) => `${d.kind === 'error' ? '✖' : '⚠'} ${d.code}: ${d.msg}`).join('\n');
      if (ta.title !== say) ta.title = say;
    });
    const caret = () => requestAnimationFrame(() => this.caretLine());
    ta.addEventListener('keyup', caret);
    ta.addEventListener('mouseup', caret);
    ta.addEventListener('focus', () => this.root.classList.add('focus'));
    ta.addEventListener('blur', () => { this.root.classList.remove('focus'); this.popHide(); });
    // a click under the last line puts the caret at the end, like in Visual Studio
    this.scroll.addEventListener('mousedown', (e) => {
      if (e.target === ta) return;
      e.preventDefault();
      ta.focus();
      if (e.target.closest('.ce-gut')) {
        const line = Math.floor((e.clientY - this.hl.getBoundingClientRect().top) / this.lh());
        this.selectLine(line);
      } else ta.setSelectionRange(ta.value.length, ta.value.length);
      caret();
    });
    this.render();
  }
  get value() { return this.ta.value; }
  set value(v) {
    this.ta.value = String(v ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
    this.diags = [];
    this.lines = this.ta.value.split('\n').length;
    this.was = this.ta.value;
    this.stops = null;
    this.popHide();
    this.render();
    this.ta.setSelectionRange(0, 0);
    this.scroll.scrollTop = 0;
    this.scroll.scrollLeft = 0;
  }
  focus() { this.ta.focus({ preventScroll: true }); this.caretLine(); }
  lh() { return parseFloat(getComputedStyle(this.hl).lineHeight) || 20; }
  cw() {
    if (!this._cw) {
      const s = document.createElement('span');
      s.textContent = 'M'.repeat(40);
      this.hl.appendChild(s);
      this._cw = s.getBoundingClientRect().width / 40 || 8;
      s.remove();
    }
    return this._cw;
  }
  render() {
    const v = this.ta.value;
    // the extra line keeps an empty last line as tall as the others
    this.hl.innerHTML = `${ceHighlight(v)}\n `;
    const n = v.split('\n').length;
    if (n !== this.lines) {
      // lines came or went: the marks under that place move along, until the next check
      const by = n - this.lines, old = this.drawn || '';
      let same = 0;
      while (same < v.length && v[same] === old[same]) same++;
      const at = v.slice(0, same).split('\n').length;
      for (const d of this.diags) if (d.line > at || (by > 0 && d.line === at && v[same - 1] === '\n')) d.line = Math.max(at, d.line + by);
      this.lines = n;
    }
    this.drawn = v;
    this.drawGutter();
    this.drawMarks();
    this.caretLine();
  }
  drawGutter() {
    const bad = new Map();
    for (const d of this.diags) if (d.line && (!bad.has(d.line) || d.kind === 'error')) bad.set(d.line, d.kind);
    let g = '';
    for (let i = 1; i <= this.lines; i++) g += bad.has(i) ? `<b class="${bad.get(i)}">${i}</b>\n` : `${i}\n`;
    this.gut.innerHTML = g;
  }
  // the wavy lines: under the word the message is about (or the rest of the line)
  drawMarks() {
    const lines = this.ta.value.split('\n'), lh = this.lh(), cw = this.cw();
    this.marks.innerHTML = this.diags.filter((d) => d.line >= 1 && d.line <= lines.length).map((d) => {
      const text = lines[d.line - 1];
      let c = Math.max(0, Math.min(text.length, (d.col || 1) - 1));
      if (c >= text.trimEnd().length) c = Math.max(0, text.search(/\S/));
      const word = /^(\w+|\S)/.exec(text.slice(c));
      const len = Math.max(1, word ? word[0].length : 1);
      return `<i class="${d.kind}" style="top:${(d.line - 1) * lh + lh - 4}px;left:${c * cw}px;width:${len * cw}px" title="${esc(`${d.code}: ${d.msg}`)}"></i>`;
    }).join('');
  }
  setDiags(diags) {
    this.diags = (diags || []).filter((d) => !d.file && d.line);
    this.drawGutter();
    this.drawMarks();
  }
  // the line with the caret gets a frame, and stays on screen
  caretLine() {
    const ta = this.ta, lh = this.lh();
    const line = ta.value.slice(0, ta.selectionEnd).split('\n').length - 1;
    const col = ta.selectionEnd - (ta.value.lastIndexOf('\n', ta.selectionEnd - 1) + 1);
    this.cur.style.top = `${line * lh}px`;
    this.cur.style.height = `${lh}px`;
    this.cur.hidden = ta.selectionStart !== ta.selectionEnd;
    if (document.activeElement !== ta) return;
    const sc = this.scroll, gw = this.gut.offsetWidth, cw = this.cw();
    const y = line * lh, x = col * cw;
    if (y < sc.scrollTop) sc.scrollTop = y;
    else if (y + lh > sc.scrollTop + sc.clientHeight) sc.scrollTop = y + lh - sc.clientHeight + 4;
    if (x < sc.scrollLeft) sc.scrollLeft = Math.max(0, x - 40);
    else if (x + gw + 30 > sc.scrollLeft + sc.clientWidth) sc.scrollLeft = x + gw + 60 - sc.clientWidth;
  }
  goTo(line, col = 1) {
    const lines = this.ta.value.split('\n');
    line = clamp(line, 1, lines.length);
    let at = 0;
    for (let i = 0; i < line - 1; i++) at += lines[i].length + 1;
    at += clamp(col - 1, 0, lines[line - 1].length);
    this.ta.focus({ preventScroll: true });
    this.ta.setSelectionRange(at, at);
    // the line ends up in the middle of the box, not at its very edge
    this.scroll.scrollTop = Math.max(0, (line - 1) * this.lh() - this.scroll.clientHeight / 3);
    this.caretLine();
  }
  selectLine(i) {
    const v = this.ta.value, lines = v.split('\n');
    if (i >= lines.length) return this.ta.setSelectionRange(v.length, v.length);
    let at = 0;
    for (let k = 0; k < i; k++) at += lines[k].length + 1;
    this.ta.setSelectionRange(at, Math.min(v.length, at + lines[i].length + 1));
  }
  // every change goes through the browser's own typing, so Ctrl+Z / Ctrl+Y undo and redo it
  put(start, end, text, selStart = start + text.length, selEnd = selStart) {
    const ta = this.ta;
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(start, end);
    this.quiet = true;
    const done = text ? document.execCommand('insertText', false, text) : (start === end || document.execCommand('delete'));
    this.quiet = false;
    if (!done) {
      ta.setRangeText(text, start, end, 'end');
      this.was = ta.value;
      this.stops = null;
      this.render();
      this.onChange();
    }
    ta.setSelectionRange(selStart, selEnd);
    this.caretLine();
  }
  // ---- the list with suggestions ----
  suggest(force = false) {
    const ta = this.ta;
    const s = !this.plain && ta.selectionStart === ta.selectionEnd ? ccSuggest(ta.value, ta.selectionStart, force) : null;
    if (!s) return this.popHide();
    this.pop = { ...s, at: 0, moved: false };
    this.popDraw();
  }
  popHide() {
    if (!this.pop) return;
    this.pop = null;
    this.popEl.hidden = true;
  }
  popDraw() {
    const { items, at, from } = this.pop, el = this.popEl, v = this.ta.value;
    const typed = v.slice(from, this.ta.selectionStart).length;
    el.innerHTML = items.map((x, i) => {
      const same = x.label.slice(0, typed).toLowerCase() === v.slice(from, from + typed).toLowerCase() ? typed : 0;
      return `<div class="it${i === at ? ' on' : ''}" data-i="${i}"><span><b>${esc(x.label.slice(0, same))}</b>${esc(x.label.slice(same))}</span><small>${esc(x.tag || '')}</small>${i === at ? '<kbd>TAB</kbd>' : ''}</div>`;
    }).join('');
    el.hidden = false;
    // under the word, or above it when there's more room there. always inside what's on the screen
    const sc = this.scroll, lh = this.lh(), cw = this.cw();
    const line = v.slice(0, from).split('\n').length - 1, col = from - (v.lastIndexOf('\n', from - 1) + 1);
    const y = 4 + line * lh - sc.scrollTop, below = sc.clientHeight - y - lh - 6, above = y - 6;
    const up = below < Math.min(el.scrollHeight, 190) && above > below;
    el.style.maxHeight = `${Math.max(44, Math.min(190, up ? above : below))}px`;
    el.style.top = `${sc.scrollTop + (up ? y - el.offsetHeight - 2 : y + lh + 2)}px`;
    const right = sc.scrollLeft + sc.clientWidth - this.gut.offsetWidth - el.offsetWidth - 8;
    el.style.left = `${Math.max(0, Math.min(6 + col * cw - 7, right))}px`;
    const on = el.children[at];
    if (on.offsetTop < el.scrollTop) el.scrollTop = on.offsetTop;
    else if (on.offsetTop + on.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = on.offsetTop + on.offsetHeight - el.clientHeight;
  }
  accept() {
    const { from, to, items, at } = this.pop, it = items[at];
    this.popHide();
    const [first, ...more] = it.stops;
    this.put(from, to, it.text, from + first);
    // a piece with more places to fill in: Tab goes there. a name that came with its ( ): typing the ( again is fine
    if (more.length) Object.assign(this, { stops: more.map((x) => from + x), stopFrom: from + first });
    this.open = it.open ? from + first : -1;
    // #include < > and the like go straight on
    if (/[<.]$/.test(it.text)) this.suggest();
  }
  // the places to fill in move along with what gets typed in front of them
  moveStops(e) {
    const now = this.ta.value, by = now.length - this.was.length;
    this.was = now;
    if (!this.stops) return;
    if (/^history/.test(e.inputType || '')) { this.stops = null; return; }
    const at = this.ta.selectionStart - Math.max(0, by);
    if (by < 0 && this.stops.some((x) => x > at && x + by < at)) { this.stops = null; return; }
    this.stops = this.stops.map((x) => (x > at ? x + by : x));
  }
  tab() {
    const ta = this.ta, v = ta.value, s = ta.selectionStart;
    const skip = ccSkip(v, s);
    if (this.stops) {
      // a bracket you opened yourself comes first: (strlen(a|) → over the ), then on to the next place
      const mine = ccBlank(v).slice(this.stopFrom, s);
      const deep = this.stopFrom <= s && (mine.match(/[([{]/g) || []).length > (mine.match(/[)\]}]/g) || []).length;
      if (!(skip && v[s + skip - 1] !== ';' && (deep || ccInside(v, s)))) {
        const to = this.stops.shift();
        this.stopFrom = to;
        if (!this.stops.length) this.stops = null;
        ta.setSelectionRange(to, to);
        this.caretLine();
        return true;
      }
    }
    if (!skip) return false;
    ta.setSelectionRange(s + skip, s + skip);
    this.caretLine();
    return true;
  }
  // the lines the selection touches: [start of the first, end of the last]
  lineSpan() {
    const v = this.ta.value, s = this.ta.selectionStart;
    let e = this.ta.selectionEnd;
    if (e > s && v[e - 1] === '\n') e--; // a selection that ends at the start of a line doesn't take that line
    const a = v.lastIndexOf('\n', s - 1) + 1;
    let b = v.indexOf('\n', e);
    if (b < 0) b = v.length;
    return [a, b];
  }
  // changes each selected line with fn, keeps them selected
  eachLine(fn) {
    const [a, b] = this.lineSpan();
    const v = this.ta.value;
    const lines = v.slice(a, b).split('\n');
    const next = fn(lines).join('\n');
    const one = !v.slice(a, b).includes('\n') && this.ta.selectionStart === this.ta.selectionEnd;
    if (one) {
      // a single line with just a caret: the caret moves with the text
      const caret = this.ta.selectionStart + (next.length - (b - a));
      this.put(a, b, next, Math.max(a, caret));
    } else this.put(a, b, next, a, a + next.length);
  }
  key(e) {
    if (this.onKey(e)) return e.preventDefault();
    const ta = this.ta, v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key;
    const open = this.open;
    if (!['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock'].includes(k)) this.open = -1;
    // (on a Mac Ctrl+Space can be taken, and Option+Space types a space the compiler doesn't understand)
    if ((ctrl || (onMac && e.altKey)) && e.code === 'Space') { e.preventDefault(); return this.suggest(true); }
    if (this.pop && !ctrl && !e.altKey) {
      const p = this.pop;
      if ((k === 'Tab' && !e.shiftKey) || (k === 'Enter' && p.moved)) { e.preventDefault(); return this.accept(); }
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        p.at = (p.at + (k === 'ArrowDown' ? 1 : p.items.length - 1)) % p.items.length;
        p.moved = true;
        return this.popDraw();
      }
      // only the list closes, you stay in the code
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); return this.popHide(); }
    }
    if (/^(Arrow|Home|End|Page)/.test(k) || ctrl) this.popHide();
    if (/^(ArrowUp|ArrowDown|Enter|Escape|Page)/.test(k)) this.stops = null;
    // Ctrl+K and then Ctrl+C / Ctrl+U: Visual Studio's comment / uncomment
    if (this.chord) {
      this.chord = false;
      if (ctrl && (k === 'c' || k === 'C')) { e.preventDefault(); return this.comment(true); }
      if (ctrl && (k === 'u' || k === 'U')) { e.preventDefault(); return this.comment(false); }
    }
    if (ctrl && (k === 'k' || k === 'K')) { e.preventDefault(); this.chord = true; return; }
    if (ctrl && k === '/') { e.preventDefault(); return this.comment(null); }
    if (ctrl && (k === 'd' || k === 'D')) {
      e.preventDefault();
      const [a, b] = this.lineSpan();
      const text = v.slice(a, b);
      return this.put(b, b, `\n${text}`, s + text.length + 1, en + text.length + 1);
    }
    // Ctrl+F would jump to the library's search box, that's not what you want while writing code
    if (ctrl && (k === 'f' || k === 'F')) { e.stopPropagation(); return; }
    if (e.altKey && (k === 'ArrowUp' || k === 'ArrowDown')) {
      e.preventDefault();
      const [a, b] = this.lineSpan();
      const up = k === 'ArrowUp';
      if (up && a === 0) return;
      if (!up && b >= v.length) return;
      if (up) {
        const p = v.lastIndexOf('\n', a - 2) + 1;
        const moved = `${v.slice(a, b)}\n${v.slice(p, a - 1)}`;
        return this.put(p, b, moved, s - (a - p), en - (a - p));
      }
      let q = v.indexOf('\n', b + 1);
      if (q < 0) q = v.length;
      const below = v.slice(b + 1, q);
      return this.put(a, q, `${below}\n${v.slice(a, b)}`, s + below.length + 1, en + below.length + 1);
    }
    if (k === 'Tab' && !ctrl && !e.altKey) {
      e.preventDefault();
      const multi = v.slice(s, en).includes('\n');
      if (e.shiftKey) return this.eachLine((ls) => ls.map((l) => l.replace(/^( {1,4}|\t)/, '')));
      if (multi) return this.eachLine((ls) => ls.map((l) => (l.trim() ? `    ${l}` : l)));
      if (s === en && this.tab()) return;
      const col = s - (v.lastIndexOf('\n', s - 1) + 1);
      return this.put(s, en, ' '.repeat(4 - (col % 4)));
    }
    if (k === 'Enter' && !ctrl && !e.altKey) {
      e.preventDefault();
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      const indent = /^[ \t]*/.exec(v.slice(ls, s))[0];
      const before = v.slice(ls, s).trimEnd();
      const after = v.slice(en, v.indexOf('\n', en) < 0 ? v.length : v.indexOf('\n', en));
      const more = /[{(\[]$/.test(before) || /^\s*(case\b.*|default\s*):\s*$/.test(before);
      const inner = indent + (more ? '    ' : '');
      // between { and }: the } goes to its own line under the {
      if (/[{(\[]$/.test(before) && /^\s*[})\]]/.test(after)) {
        const text = `\n${inner}\n${indent}`;
        return this.put(s, en, text, s + 1 + inner.length);
      }
      return this.put(s, en, `\n${inner}`);
    }
    if (k === 'Home' && !ctrl && !e.altKey) {
      // to where the text starts, and from there to the very start of the line
      const ls = v.lastIndexOf('\n', en - 1) + 1;
      const first = ls + /^[ \t]*/.exec(v.slice(ls))[0].length;
      const to = en === first ? ls : first;
      e.preventDefault();
      ta.setSelectionRange(e.shiftKey ? Math.min(s, to) : to, e.shiftKey ? Math.max(s === en ? en : s, to) : to);
      return this.caretLine();
    }
    if (k === 'Backspace' && s === en && s > 0) {
      const pair = v[s - 1] + (v[s] || '');
      if (['()', '[]', '{}', '""', "''"].includes(pair) || (pair === '<>' && this.including(s - 1))) { e.preventDefault(); return this.put(s - 1, s + 1, ''); }
      return;
    }
    if (ctrl || (e.altKey && !onMac) || k.length !== 1) return; // Option is how a Mac types { [ ] }
    const next = v[en] || '';
    // the ( of a name that was just put in with its brackets
    if (k === '(' && s === en && open === s) return e.preventDefault();
    // #include < gets its > too, and a list of headers
    if (k === '<' && s === en && !next.trim() && this.including(s)) {
      e.preventDefault();
      this.put(s, en, '<>', s + 1);
      return this.suggest();
    }
    if (k === '>' && s === en && next === '>' && ccSkip(v, s)) {
      e.preventDefault();
      this.popHide();
      ta.setSelectionRange(s + 1, s + 1);
      return this.caretLine();
    }
    // typing a closing bracket or quote that's already there just steps over it
    if (s === en && (k === ')' || k === ']' || k === '}' || k === '"' || k === "'") && next === k) {
      e.preventDefault();
      ta.setSelectionRange(s + 1, s + 1);
      return this.caretLine();
    }
    if (k === '}' && s === en) {
      // } on an empty line goes back one step
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      const head = v.slice(ls, s);
      if (/^[ \t]+$/.test(head)) {
        e.preventDefault();
        const indent = head.replace(/ {1,4}$|\t$/, '');
        return this.put(ls, s, `${indent}}`);
      }
    }
    const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
    if (pairs[k]) {
      // around a selection: wrap it
      if (s !== en) {
        e.preventDefault();
        return this.put(s, en, k + v.slice(s, en) + pairs[k], s + 1, en + 1);
      }
      const prev = v[s - 1] || '';
      const quote = k === '"' || k === "'";
      // a quote right after a letter (it's) or a backslash (\") stays alone, and so does a bracket in front of a word
      if (quote && (/\w|\\/.test(prev) || this.inComment(s))) return;
      if (!quote && /\w/.test(next)) return;
      e.preventDefault();
      return this.put(s, en, k + pairs[k], s + 1);
    }
  }
  // right after #include
  including(at) {
    const v = this.ta.value;
    return /^[ \t]*#[ \t]*include[ \t]*$/.test(v.slice(v.lastIndexOf('\n', at - 1) + 1, at));
  }
  inComment(at) {
    const v = this.ta.value;
    const ls = v.lastIndexOf('\n', at - 1) + 1;
    return v.slice(ls, at).includes('//');
  }
  // on = true comments, false uncomments, null does whichever fits (all commented → uncomment)
  comment(on) {
    this.eachLine((ls) => {
      const code = ls.filter((l) => l.trim());
      const all = code.length && code.every((l) => /^\s*\/\//.test(l));
      const add = on ?? !all;
      if (!add) return ls.map((l) => l.replace(/^(\s*)\/\/ ?/, '$1'));
      const pad = Math.min(...code.map((l) => /^\s*/.exec(l)[0].length));
      return ls.map((l) => (l.trim() ? `${l.slice(0, pad)}//${l.slice(pad)}` : l));
    });
  }
}
