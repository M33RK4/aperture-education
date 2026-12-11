// ===== what the C++ editor suggests while you type (personalized) =====
// ccSuggest looks at the code and at where the caret is, and says what could come there: a header after #include <, the
// members of a struct after . or ->, and otherwise keywords, the library's functions, the names in your own code and a
// few whole pieces (for, if, switch, main...). codeedit.js shows the list, Tab puts the marked one in
const CC_HEADS = ['iostream', 'cstring', 'cstdlib', 'ctime', 'string', 'iomanip', 'cmath', 'cctype', 'fstream', 'vector', 'algorithm', 'climits', 'cstdio'];
// the ones you type all the time always come first
const CC_TOP = ['cout', 'cin', 'endl', 'int', 'return'];
const CC_WORDS = ['int', 'return', 'char', 'void', 'float', 'double', 'bool', 'string', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'default',
  'continue', 'struct', 'new', 'delete', 'delete[]', 'nullptr', 'const', 'true', 'false', 'sizeof', 'unsigned', 'long', 'short', 'static', 'using',
  'namespace', 'this', 'class', 'public', 'private', 'enum', 'auto', 'std'];
// where each one comes from. ( : something goes between the brackets, () : nothing does
const CC_LIB = new Map(Object.entries({
  iostream: 'cout cin endl cerr', cstdlib: 'rand() srand( system( abs( exit( NULL', ctime: 'time(', cstring: 'strlen( strcmp( strcpy_s( strcat_s( strncpy_s( strchr( strstr(',
  cctype: 'toupper( tolower( isdigit( isalpha( isupper( islower( isspace(', cmath: 'sqrt( pow( round( floor( ceil(', iomanip: 'setw( setprecision( fixed',
  string: 'getline( to_string( stoi(', algorithm: 'swap( max( min( sort(',
}).flatMap(([head, names]) => names.split(' ').map((n) => [n.replace(/\(.*/, ''), { head, call: n.includes('('), none: n.endsWith('()') }])));
const CC_CIN = 'ignore() getline( get() clear() fail()';
const CC_STRING = 'length() size() c_str() empty() substr( find( push_back( at( clear()';
// whole pieces, the same ones Visual Studio puts in. $1 is where you start typing, Tab goes on to $2 and $3
const CC_WHOLE = {
  for: 'for (int i = 0; i < $1; i++)\n{\n    $2\n}',
  while: 'while ($1)\n{\n    $2\n}',
  if: 'if ($1)\n{\n    $2\n}',
  else: 'else\n{\n    $1\n}',
  'else if': 'else if ($1)\n{\n    $2\n}',
  do: 'do\n{\n    $2\n} while ($1);',
  switch: 'switch ($1)\n{\ncase $2:\n    $3\n    break;\ndefault:\n    break;\n}',
  struct: 'struct $1\n{\n    $2\n};',
};
const CC_TYPE = 'int|char|float|double|bool|void|string|long|short|unsigned|auto|size_t';

// the code with its comments and text blanked out (the same length, so every place in it stays where it was)
function ccBlank(src) {
  return src.replace(CE_TOK, (t, line, block, str, chr) => (line ?? block ?? str ?? chr) == null ? t : t.replace(/[^\n]/g, ' '));
}
// is this place inside a comment or inside quotes?
function ccInside(src, at) {
  CE_TOK.lastIndex = 0;
  let m;
  while ((m = CE_TOK.exec(src)) && m.index < at) {
    if (!m[0]) { CE_TOK.lastIndex++; continue; }
    const end = m.index + m[0].length;
    if (end < at) continue;
    if (m[1]) return true;
    if (m[2]) return end > at || !m[2].endsWith('*/') || m[2].length < 4;
    if (m[3] || m[4]) return end > at || m[0].length < 2 || m[0].at(-1) !== m[0][0] || /(^|[^\\])(\\\\)*\\.$/.test(m[0]);
    return false;
  }
  return false;
}
// struct / class names and what's in them: Jelo → [{ name, call, none }]
function ccStructs(src) {
  const all = new Map();
  for (const m of src.matchAll(/\b(?:struct|class)\s+([A-Za-z_]\w*)[^;{()]*\{/g)) {
    let depth = 1, i = m.index + m[0].length, flat = '';
    for (; i < src.length && depth; i++) {
      const c = src[i];
      if (c === '{') { if (depth++ === 1) flat += /[)\w]\s*$/.test(flat) && flat.includes('(', flat.lastIndexOf(';') + 1) ? ';' : ''; }
      else if (c === '}') depth--;
      else if (depth === 1) flat += c;
    }
    const list = [];
    const add = (name, call, none) => { if (name !== m[1] && !list.some((x) => x.name === name)) list.push({ name, call, none }); };
    for (let s of flat.split(';')) {
      s = s.replace(/\b(public|private|protected)\s*:/g, '').trim();
      const fn = /([~\w]+)\s*\(([^)]*)/.exec(s.replace(/=.*/s, ''));
      if (fn) { if (!fn[1].startsWith('~')) add(fn[1], true, !fn[2].trim()); continue; }
      s.split(',').forEach((part, k) => {
        const f = /([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*)*$/.exec(part.replace(/=.*/s, '').trim());
        if (f && (k || /[\s*&]/.test(part.trim().slice(0, f.index)))) add(f[1], false, false);
      });
    }
    all.set(m[1], list);
  }
  return all;
}
// the names in your own code: variables, functions, structs
function ccNames(src) {
  const code = src.replace(/^[ \t]*#.*$/gm, ''), names = new Map();
  for (const m of code.matchAll(/\b([A-Za-z_]\w*)[ \t]*[*&]*[ \t]+[*&]*(?:\w+::)?([A-Za-z_]\w*)\s*\(([^()]*)\)\s*(?:const\s*)?[{;]/g)) {
    if (!/^(return|new|delete|else|throw|case)$/.test(m[1])) names.set(m[2], { name: m[2], call: true, none: !m[3].trim() });
  }
  for (const [n] of code.matchAll(/\b[A-Za-z_]\w*/g)) if (n.length > 1 && !names.has(n)) names.set(n, { name: n, call: false, none: false });
  for (const n of [...names.keys()]) if (n === 'main' || CE_KW.has(n) || CE_LIB.has(n) || CC_LIB.has(n)) names.delete(n);
  return names;
}

// → null, or { from, to, items: [{ label, text, stops, tag }] }: text goes in place of from..to, the caret to stops[0].
// force (Ctrl+Space) shows the list even when nothing is typed yet
function ccSuggest(src, at, force = false) {
  const ls = src.lastIndexOf('\n', at - 1) + 1;
  const line = src.slice(ls, at);
  const rest = src.slice(at, src.indexOf('\n', at) < 0 ? src.length : src.indexOf('\n', at));
  if (/^\w/.test(rest)) return null;
  const done = (from, to, items) => (items.length ? { from, to, items: items.slice(0, 40) } : null);
  const plain = (label, text = label, tag = '') => ({ label, text, stops: [text.length], tag });

  // #include <iostream>, or any part of it
  const dir = /^[ \t]*(#[ \t]*\w*)$/.exec(line), inc = /^[ \t]*#[ \t]*include[ \t]*(<([\w.]*))?$/.exec(line);
  if ((dir || inc) && !ccInside(src, ls)) {
    const had = [...src.matchAll(/^[ \t]*#[ \t]*include[ \t]*<([\w.]+)>/gm)].map((m) => m[1]);
    const heads = CC_HEADS.filter((h) => !had.includes(h));
    if (dir) {
      const typed = dir[1].replace(/\s/g, '');
      const items = [...heads.map((h) => `#include <${h}>`), '#define ', '#define _CRT_SECURE_NO_WARNINGS', '#pragma once', '#ifndef ', '#endif'];
      return done(at - dir[1].length, at, rest.trim() ? [] : items.filter((x) => x.startsWith(typed) && x !== typed).map((x) => plain(x.trim(), x)));
    }
    const word = inc[2] || '';
    return done(at - (inc[1] || '').length, at + (inc[1] && rest[0] === '>' ? 1 : 0), heads.filter((h) => h.startsWith(word)).map((h) => plain(`<${h}>`)));
  }
  if (/^[ \t]*#/.test(line) || ccInside(src, at)) return null;

  const word = /(?:^|\W)([A-Za-z_]\w*)$/.exec(line)?.[1] || '';
  if (!word && /\w$/.test(line)) return null;
  const from = at - word.length, before = line.slice(0, from - ls);
  // the code without the word that's being typed, or it would suggest itself
  const code = ccBlank(`${src.slice(0, from)}${' '.repeat(word.length)}${src.slice(at)}`);
  const fits = (n) => n !== word && n.toLowerCase().startsWith(word.toLowerCase());
  // with its brackets, the caret between them (or behind them when nothing goes in)
  const named = ({ name, call, none }, tag = '') => {
    if (!call || /^\s*\(/.test(rest)) return plain(name, name, tag);
    return { label: name, text: `${name}()`, stops: [name.length + (none ? 2 : 1)], tag, open: !none };
  };
  const listed = (s) => s.split(' ').map((n) => ({ name: n.replace(/\(.*/, ''), call: n.includes('('), none: n.endsWith('()') }));
  const structs = ccStructs(code);

  // after . -> or :: only what belongs to it
  const mem = /(->|\.|::)\s*$/.exec(before);
  if (mem) {
    const obj = before.slice(0, mem.index);
    const name = /([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*)*$/.exec(obj)?.[1];
    if (!name && !/[)\]]\s*$/.test(obj)) return null;
    let list;
    if (mem[1] === '::') list = name === 'std' ? [...CC_LIB].map(([n, f]) => ({ name: n, ...f })) : structs.get(name);
    else if (name === 'cin') list = listed(CC_CIN);
    else if (name === 'cout') return null;
    else {
      // what it was made as: Jelo* niz, the last one above the caret counts. not found: the members of every struct
      const types = [...structs.keys(), 'string'].join('|');
      const was = name && [...code.slice(0, at).matchAll(new RegExp(`\\b(${types})\\b\\s*[*&]*\\s*(?:\\w+(?:\\s*=[^,;]*)?\\s*,\\s*[*&]*\\s*)*${name}\\b`, 'g'))].pop()?.[1];
      list = was === 'string' ? listed(CC_STRING) : was ? structs.get(was) : [...structs.values()].flat().filter((x, i, a) => a.findIndex((y) => y.name === x.name) === i);
    }
    if (!list || list.some((x) => x.name === word)) return null;
    return done(from, at, list.filter((x) => fits(x.name)).map((x) => named(x)));
  }

  if (word.length < 2 && !force) return null;
  const names = ccNames(code);
  const top = (code.slice(0, from).match(/\{/g) || []).length === (code.slice(0, from).match(/\}/g) || []).length; // not inside any { }
  // text with $1 $2 $3 in it → what goes in and where the caret stops, in that order
  const whole = (label, text) => {
    const indent = /^[ \t]*/.exec(line)[0], stops = [];
    let out = '';
    for (const p of text.replace(/\n/g, `\n${indent}`).split(/(\$\d)/)) {
      if (/^\$\d$/.test(p)) stops[+p[1] - 1] = out.length; else out += p;
    }
    return { label, text: out, stops: stops.length ? stops : [out.length], tag: '{ }' };
  };
  const main = top && !/\bmain\s*\(/.test(code);
  const body = 'main()\n{\n    $1\n\n    return 0;\n}';

  // a type in front means a new name is being typed. only names that are in the code already are offered then (a function
  // you promised at the top and write further down)
  const type = `(?:^|[\\s(,;{])(?:${[CC_TYPE, ...structs.keys()].join('|')})\\s*[*&]*\\s*`;
  // int a, b: the b as well. between ( and ) a comma is followed by the next type instead
  const also = /\([^)]*$/.test(before) ? '' : '(?:\\w+(?:\\s*\\[[^\\]]*\\])?(?:\\s*=[^,;]*)?\\s*,\\s*[*&]*\\s*)*';
  if (new RegExp(`${type}${also}$`).test(before)) {
    if (/\b(unsigned|long|short)\s+$/.test(before) && 'int'.startsWith(word)) return done(from, at, word === 'int' ? [] : [plain('int')]);
    if (names.has(word)) return null;
    const own = [...names.values()].filter((x) => fits(x.name) && (top || !x.call)).map((x) => plain(x.name));
    return done(from, at, [...(main && 'main'.startsWith(word) && /^\s*int\s+$/.test(before) && !rest.trim() ? [whole('main', body)] : []), ...(top ? own : [])]);
  }
  if (/\busing\s+$/.test(before)) return done(from, at, 'namespace'.startsWith(word) ? [plain('namespace std;')] : []);
  if (/\b(struct|class|enum|namespace|goto)\s+$/.test(before)) return null;

  const begins = /(^|[{};):])\s*$|\belse\s*$/.test(before) && !rest.trim(); // a new statement starts here
  const items = [];
  const push = (rank, it) => { if (!items.some((x) => x.label === it.label)) items.push({ ...it, rank: rank + items.length / 1000 + (it.label.startsWith(word) ? 0 : 50) }); };
  // whole pieces
  if (begins) {
    for (const [k, text] of Object.entries(CC_WHOLE)) {
      if (!k.startsWith(word) || (top && k !== 'struct')) continue;
      if (k === 'while' && /\}\s*$/.test(before)) push(1, whole('while', 'while ($1);')); // the end of a do { }
      else push(k === word || k.startsWith(`${word} `) ? 0 : 1, whole(k, text));
    }
    if (main && 'main'.startsWith(word)) push(0, whole('main', `int ${body}`));
    if ('using'.startsWith(word) && !/\busing\s+namespace\s+std\b/.test(code)) push(1, plain('using namespace std;'));
    if ('srand'.startsWith(word) && !top && !/\bsrand\s*\(/.test(code)) push(1, plain('srand(time(NULL));', undefined, '<ctime>'));
  }
  // a word that's finished as it is needs nothing more, Tab is free for something else then
  const known = CC_WORDS.includes(word) || CC_LIB.has(word) || names.has(word);
  if (known) {
    const more = [...CC_LIB].filter(([n]) => n.startsWith(`${word}_`)).map(([n, f]) => named({ name: n, ...f }, `<${f.head}>`));
    if (word === 'delete' && !/^\s*\[/.test(rest)) more.push(plain('delete[]'));
    for (const x of more) push(2, x);
  } else {
    for (const n of CC_TOP) if (fits(n)) push(2, plain(n, n, CC_LIB.has(n) ? `<${CC_LIB.get(n).head}>` : ''));
    for (const x of names.values()) if (fits(x.name)) push(3, named(x));
    for (const n of CC_WORDS) if (fits(n) && !(n === 'delete[]' && /^\s*\[/.test(rest))) push(4, plain(n));
    for (const [n, f] of CC_LIB) if (fits(n)) push(4, named({ name: n, ...f }, `<${f.head}>`));
  }
  return done(from, at, items.sort((a, b) => a.rank - b.rank));
}

// Tab right in front of something that closes: how far it goes (0: there's nothing to step over). not at the start of a
// line, there Tab moves the line
function ccSkip(src, at) {
  const ls = src.lastIndexOf('\n', at - 1) + 1;
  const line = src.slice(ls, at);
  if (!line.trim()) return 0;
  const m = /^( *)([)\]};>"'])/.exec(src.slice(at, at + 40));
  if (!m) return 0;
  if (m[2] === '>') return /^[ \t]*#[ \t]*include[ \t]*<[\w.]*$/.test(line) && !m[1] ? 1 : 0;
  // a quote only when it closes: outside of one it's the start of the next text
  if (m[2] === '"' || m[2] === "'") return !m[1] && ccInside(src, at) ? 1 : 0;
  if (ccInside(src, at)) return 0;
  return m[0].length;
}
