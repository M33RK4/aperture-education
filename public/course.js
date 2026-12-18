// ===== PROGRAMMING 1: a course that builds up to the four tasks of the exam (personalized) =====
// four tracks, one per exam task, shown as one long path of levels. each level teaches one thing and ends with a small
// task. the guide (this tab) is for reading, the code gets written in the compiler (the COMPILER tab, vstudio.js),
// which has the level's task in the panel under the editor. CHECK compiles it and runs it with set input (and set
// rand() numbers, see lib/cpp.js) and says what's right and what isn't. the last level of each track is the exam task
// itself. everything is in Bosnian or English (the switch at the top). the words live in course.txt, the checks are here.
// once every level is done, the test simulator at the end of the path opens (exam.js)
const P1 = { data: null, lesson: null, res: {}, hints: {}, sol: {}, busy: false };
const p1Lang = () => (profile.p1Lang === 'en' ? 'en' : 'bs');
const p1T = (o) => (o == null ? '' : typeof o === 'string' ? o : o[p1Lang()] ?? o.bs ?? '');
const p1Bad = (bs, en) => ({ bs, en });
const P1W = {
  bs: { course: 'PROGRAMIRANJE 1', levels: 'NIVOI', level: 'NIVO', start: 'KRENI', cont: 'NASTAVI', solved: 'RIJEŠENO', know: 'VEĆ ZNAM', knowQ: 'Već znaš ovo? Označi nivo kao završen', knowNot: 'Skini oznaku', knowAll: 'VEĆ ZNAM CIJELI ZADATAK', knowNone: 'SKINI OZNAKE VEĆ ZNAM', code: 'PIŠI KOD ▸', read: 'ČITAJ LEKCIJU', check: '✓ PROVJERI', hint: 'SAVJET', ask: 'PITAJ', sol: 'RJEŠENJE', solHide: 'SAKRIJ RJEŠENJE', reset: 'OD POČETKA', prev: 'PRETHODNI NIVO', next: 'SLJEDEĆI NIVO', task: 'ZADATAK', exam: 'ISPITNI ZADATAK', of: 'OD', checking: 'PROVJERAVAM…', solTitle: 'RJEŠENJE', toEditor: 'STAVI U EDITOR', ok: 'TAČNO! Sve provjere su prošle.', okExam: 'ISPITNI ZADATAK JE RIJEŠEN! Sve provjere su prošle.', input: 'Unos', output: 'Ispis programa', nothing: '(ništa)', sure: 'Prvo probaj sam(a): tako se najviše nauči. Ipak pokazati rješenje?', resetQ: 'Vratiti kod ovog nivoa na početni? Tvoj sadašnji kod se briše.', track: 'ZADATAK', points: 'bodova', parts: 'parcijalno', intro: 'Svaki nivo objasni jednu stvar i završi se malim zadatkom. Na kraju svakog puta čeka zadatak sa ispita. Ko polaže parcijalno, radi samo 3. i 4. zadatak, a nivoi se mogu otvarati bilo kojim redom. Ono što već znaš označi kvadratićem pored nivoa.', note: 'PROVJERI pokrene tvoj program s unaprijed zadanim unosom i kaže šta valja, a šta ne. PITAJ pošalje zadatak i tvoj kod AI-u koji izabereš u kartici AI i traži savjet, ne gotovo rješenje.' },
  en: { course: 'PROGRAMMING 1', levels: 'LEVELS', level: 'LEVEL', start: 'START', cont: 'CONTINUE', solved: 'SOLVED', know: 'I KNOW THIS', knowQ: 'Already know this? Check the level off', knowNot: 'Uncheck it', knowAll: 'I KNOW THIS WHOLE TASK', knowNone: 'UNCHECK WHAT I KNOW', code: 'WRITE THE CODE ▸', read: 'READ THE LESSON', check: '✓ CHECK', hint: 'HINT', ask: 'ASK', sol: 'SOLUTION', solHide: 'HIDE THE SOLUTION', reset: 'START OVER', prev: 'PREVIOUS LEVEL', next: 'NEXT LEVEL', task: 'TASK', exam: 'EXAM TASK', of: 'OF', checking: 'CHECKING…', solTitle: 'SOLUTION', toEditor: 'PUT IT IN THE EDITOR', ok: 'CORRECT! Every check passed.', okExam: 'EXAM TASK SOLVED! Every check passed.', input: 'Input', output: 'What the program printed', nothing: '(nothing)', sure: "Try it yourself first: that's how you learn the most. Show the solution anyway?", resetQ: "Put this level's code back to how it started? Your current code goes.", track: 'TASK', points: 'points', parts: 'partial exam', intro: "Each level explains one thing and ends with a small task. At the end of every path there's a task from the exam. If you're taking the partial exam, you only need tasks 3 and 4, and you can open the levels in any order. Check off what you already know with the little box next to a level.", note: "CHECK runs your program with set input and tells you what's right and what isn't. ASK sends the task and your code to the AI you picked in the AI tab and asks for advice, not a finished solution." },
};
const p1W = (k) => P1W[p1Lang()][k];

// ---- course.txt ----
// # TRACK A / # LESSON A1 start a part, `key: value` lines set its fields, `--- name` starts a block of text
function p1Parse(txt) {
  const tracks = [], lessons = [];
  let cur = null, block = null;
  for (const line of txt.replace(/\r/g, '').split('\n')) {
    const head = /^# (TRACK|LESSON) (\w+)\s*$/.exec(line);
    if (head) {
      cur = { id: head[2] };
      (head[1] === 'TRACK' ? tracks : lessons).push(cur);
      block = null;
      continue;
    }
    if (!cur) continue;
    const b = /^--- ([\w.]+)\s*$/.exec(line);
    if (b) {
      block = b[1];
      cur[block] = '';
      continue;
    }
    if (block) { cur[block] += `${line}\n`; continue; }
    const kv = /^([\w.]+):\s?(.*)$/.exec(line);
    if (kv) cur[kv[1]] = kv[2];
  }
  const two = (o, k) => ({ bs: (o[`${k}.bs`] || '').trim(), en: (o[`${k}.en`] || o[`${k}.bs`] || '').trim() });
  for (const t of tracks) Object.assign(t, { name: two(t, 'name'), blurb: two(t, 'blurb') });
  for (const l of lessons) {
    l.track = l.id[0];
    Object.assign(l, { title: two(l, 'title'), learn: two(l, 'learn'), task: two(l, 'task') });
    const hints = (lang) => (l[`hints.${lang}`] || '').split(/^\* /m).map((h) => h.trim()).filter(Boolean);
    l.hints = { bs: hints('bs'), en: hints('en').length ? hints('en') : hints('bs') };
    l.starter = (l.starter || '').replace(/\n+$/, '\n');
    l.solution = (l.solution || '').replace(/\n+$/, '\n');
    l.exam = l.exam === 'yes';
  }
  return { tracks, lessons };
}
// a little markdown: ```cpp / ```out blocks, ## headings, - lists, 1. lists, > tips (>! warnings), `code`, **bold**
function p1Md(src) {
  // `code` is set aside first, so the ** in `int**` can't start a bold part
  const inline = (s) => {
    const codes = [];
    const t = esc(s).replace(/`([^`]+)`/g, (m, c) => `\u0000${codes.push(c) - 1}\u0000`).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    return t.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[i]}</code>`);
  };
  let html = '';
  const parts = src.split(/^```(\w*)\n([\s\S]*?)^```\s*$/m);
  for (let i = 0; i < parts.length; i += 3) {
    // a ## heading is only its own line, whatever follows it is the next paragraph
    for (const para of parts[i].replace(/^(## .*)$/gm, '$1\n').split(/\n\s*\n/)) {
      const p = para.trim();
      if (!p) continue;
      const ls = p.split('\n');
      if (ls.every((l) => /^- /.test(l))) html += `<ul>${ls.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
      else if (ls.every((l) => /^\d+\. /.test(l))) html += `<ol>${ls.map((l) => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
      else if (/^## /.test(p)) html += `<h4>${inline(p.slice(3))}</h4>`;
      else if (/^>!? /.test(p)) html += `<div class="p1tip${p.startsWith('>!') ? ' warn' : ''}">${ls.map((l) => inline(l.replace(/^>!? ?/, ''))).join('<br>')}</div>`;
      else html += `<p>${ls.map(inline).join('<br>')}</p>`;
    }
    if (i + 2 < parts.length) {
      const code = parts[i + 2].replace(/\n$/, '');
      html += parts[i + 1] === 'out' ? `<pre class="p1code out">${esc(code)}</pre>` : `<pre class="p1code">${ceHighlight(code)}</pre>`;
    }
  }
  return html;
}
const p1Plain = (md) => md.replace(/^```\w*\n?|^```$/gm, '').replace(/\*\*([^*`]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/^>!? ?/gm, '').trim();

async function p1Load() {
  if (P1.data) return P1.data;
  const txt = await fetch('course.txt').then((r) => r.text());
  P1.data = p1Parse(txt);
  return P1.data;
}
// a level is finished when CHECK passed (solved), or when you checked it off yourself because you already know it (known)
const p1Solved = () => profile.p1?.done || {};
const p1Known = () => profile.p1?.known || {};
const p1Done = () => ({ ...p1Known(), ...p1Solved() });
function p1Mark(id) {
  if (p1Solved()[id]) return;
  const { [id]: _, ...known } = p1Known();
  saveProfile({ p1: { ...(profile.p1 || {}), known, done: { ...p1Solved(), [id]: Date.now() } } });
  p1Count();
}
// checks levels off as already known, or takes that back. solved ones stay solved
function p1Know(ids, on) {
  const known = { ...p1Known() };
  for (const id of ids) {
    if (!on) delete known[id];
    else if (!p1Solved()[id]) known[id] = Date.now();
  }
  saveProfile({ p1: { ...(profile.p1 || {}), known } });
  p1Count();
}
function p1Count() {
  const all = P1.data?.lessons.length || 0;
  const n = Object.keys(p1Done()).filter((id) => P1.data?.lessons.some((l) => l.id === id)).length;
  $('#nCourse').textContent = all ? `${n}/${all}` : '';
}

// ---- the guide (the PROGRAMMING 1 tab): the path of levels, and the page of one level ----
const P1_PTS = { A: [15], B: [20], C: [25, 40], D: [40, 60] };
const P1_STEP = 122; // how far apart the levels are on the path, top to bottom
P1.page = 'map'; // 'map', 'lesson' or 'exam' (a test's page, exam.js)
P1.want = null; // a level opened in the guide that the compiler doesn't have open yet
const p1Id = (id) => P1.data?.lessons.find((l) => l.id === id);
const p1Of = (l) => P1.data.lessons.filter((x) => x.track === l.track);
const p1Track = (l) => P1.data.tracks.find((t) => t.id === l.track);
// the level the compiler has open (null when it's one of your own files)
const p1Cur = () => (VS.file?.kind === 'course' ? p1Id(VS.file.name.replace(/\.cpp$/i, '')) || null : null);
const p1Pts = (id) => { const p = P1_PTS[id] || []; return `${p[0] ? `${p[0]} ${p1W('points')}` : ''}${p[1] ? ` // ${p1W('parts')} ${p[1]}` : ''}`.toUpperCase(); };

async function p1Show() {
  await p1Load();
  p1Count();
  $$('[data-p1lang]').forEach((b) => b.classList.toggle('on', b.dataset.p1lang === p1Lang()));
  // while a test is going on, its page is all there is here
  const exam = EX.data && (exOn() || P1.page === 'exam'), lesson = !exam && P1.page === 'lesson' && P1.lesson;
  // the test screens get the whole window, like the compiler (MENU brings the side menu back)
  if (view === 'course') {
    if (!exam) vsMenu(false);
    document.documentElement.classList.toggle('wide', !!exam);
    barAuto(!!exam); // and the player bar tucks itself away (app.js)
  }
  $('#p1Map').hidden = !!(lesson || exam);
  $('#p1Page').hidden = !(lesson || exam);
  $('#p1Up').hidden = true;
  if (exam) exPage();
  else if (lesson) p1Page();
  else p1Map();
}
function p1SetLang(lang) {
  saveProfile({ p1Lang: lang });
  P1.drawn = null;
  if (view === 'course') p1Show();
  if (VS.ed) { vsErrors(); vsSide(); }
}
$$('[data-p1lang]').forEach((b) => b.addEventListener('click', () => p1SetLang(b.dataset.p1lang)));

// the card on top: which task you're in (it follows as you scroll), or the level that's open
function p1Head(html) {
  if ($('#p1Head').innerHTML !== html) $('#p1Head').innerHTML = html;
}
function p1MapHead(id) {
  const d = P1.data, done = p1Done(), test = id === 'TEST';
  const t = test ? null : d.tracks.find((x) => x.id === id) || d.tracks[0];
  const count = (tr) => { const ls = d.lessons.filter((l) => l.track === tr.id); return [ls.filter((l) => done[l.id]).length, ls.length]; };
  const [n, all] = t ? count(t) : [exPassed(), EX.data?.tracks.length || 1];
  p1Head(`${test ? exMapHead() : `<div class="p1hl"><div class="sm">${p1W('course')} <i>›</i> ${p1W('track')} ${esc(t.exam)} <i>›</i> ${p1Pts(t.id)}</div><div class="big">${esc(p1T(t.name))}</div></div>`}`
    + `<div class="p1jump">${d.tracks.map((x) => { const [a, b] = count(x); return `<button class="p1j${x === t ? ' on' : ''}${a === b ? ' done' : ''}" data-jump="${x.id}" title="${esc(p1T(x.name))}"><b>${esc(x.exam)}</b><span>${a === b ? '✓' : `${a}/${b}`}</span></button>`; }).join('')}${EX.data ? exJump() : ''}</div>`
    + `<div class="p1bar"><i style="width:${(n / all) * 100}%"></i></div>`);
}

// a level: a hexagonal platform with its number on it. the sides are drawn lower than the top, so it has some height
const P1_HEX = '<svg viewBox="0 0 128 96" aria-hidden="true"><path class="hb" d="M4 50 34 78 94 78 124 50 124 60 94 90 34 90 4 60Z"/><path class="hs" d="M4 36 34 64 94 64 124 36 124 50 94 78 34 78 4 50Z"/>'
  + '<path class="hl" d="M4 50 34 78 94 78 124 50"/><path class="ht" d="M34 8 94 8 124 36 94 64 34 64 4 36Z"/><path class="hr" d="M38.5 14 89.5 14 113 36 89.5 58 38.5 58 15 36Z"/></svg>';
// what waits at the end of every task
const P1_CAKE = '<svg class="cake" viewBox="0 0 80 72" aria-hidden="true"><ellipse class="pl" cx="40" cy="62" rx="36" ry="8"/><path class="cb" d="M12 36v22c0 5 12.5 9 28 9s28-4 28-9V36Z"/>'
  + '<path class="cf" d="M12 46v5c0 5 12.5 9 28 9s28-4 28-9v-5c0 5-12.5 9-28 9s-28-4-28-9Z"/><ellipse class="ct" cx="40" cy="36" rx="28" ry="9"/>'
  + '<g class="cc"><circle cx="17" cy="36" r="4.5"/><circle cx="27" cy="41.5" r="4.5"/><circle cx="40" cy="43.5" r="4.5"/><circle cx="53" cy="41.5" r="4.5"/><circle cx="63" cy="36" r="4.5"/></g>'
  + '<g class="cr"><circle cx="17" cy="32" r="2.4"/><circle cx="27" cy="37.5" r="2.4"/><circle cx="40" cy="39.5" r="2.4"/><circle cx="53" cy="37.5" r="2.4"/><circle cx="63" cy="32" r="2.4"/></g>'
  + '<path class="cd" d="M38 16h4v18h-4z"/><path class="fl" d="M40 3c3.5 4.5 4.5 6.5 4.5 8.500a4.5 4.5 0 0 1-9 0C35.5 9.5 36.5 7.5 40 3Z"/></svg>';

// the little box to check a level off. `flip`: the words go in front of it (for names on the left of the path)
function p1Box(id, flip, attr = `data-know="${id}"`, cls = '') {
  const on = !!p1Known()[id], box = `<i>${on ? '✓' : ''}</i>`, words = `<span>${p1W('know')}</span>`;
  return `<button class="p1kn${on ? ' on' : ''}${cls}" ${attr} role="checkbox" aria-checked="${on}" aria-label="${id} ${p1W('know')}" title="${on ? p1W('knowNot') : p1W('knowQ')}">${flip ? words + box : box + words}</button>`;
}

// the path of one task: the levels wind left and right, the exam task waits in the middle at the end
function p1Path(t, k, next, width) {
  const ls = P1.data.lessons.filter((l) => l.track === t.id), done = p1Done(), solved = p1Solved();
  const amp = clamp(width / 2 - 250, 70, 165) * (k % 2 ? -1 : 1);
  const at = ls.map((l, i) => ({ x: l.exam ? 0 : Math.round(Math.sin((i * Math.PI) / 3) * amp), y: 62 + i * P1_STEP + (l.exam ? 34 : 0) }));
  let lines = '', nodes = '';
  ls.forEach((l, i) => {
    const a = at[i], b = at[i + 1], half = width / 2 - Math.abs(a.x) - 84;
    if (b) {
      const mid = (a.y + b.y) / 2, p = `M${a.x} ${a.y}C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`;
      const cls = `${done[l.id] ? 'on' : ''}${ls[i + 1].exam ? ' dots' : ''}`;
      lines += `<path class="e ${cls}" d="${p}"/><path class="m ${cls}" d="${p}"/>`;
    }
    const state = solved[l.id] ? 'done' : done[l.id] ? 'known' : l === next ? 'now' : 'ahead';
    const side = a.x < 0 ? 'l' : 'r';
    const title = esc(p1T(l.title)), name = l.exam ? p1W('exam') : l.id;
    nodes += `<button class="p1node ${state}${l.exam ? ' exam' : ''}" data-l="${l.id}" style="left:calc(50% + ${a.x}px);top:${a.y}px" aria-label="${l.id} ${title}">`
      + `${P1_HEX}${l.exam ? P1_CAKE : `<span class="no">${done[l.id] ? '✓' : i + 1}</span>`}${l === next ? `<span class="p1bub">${Object.keys(done).length ? p1W('cont') : p1W('start')}</span>` : ''}</button>`
      + `<div class="p1lab ${side} ${state}${l.exam ? ' exam' : ''}" data-l="${l.id}" style="--x:${Math.abs(a.x)}px;top:${a.y}px;max-width:${Math.min(290, half)}px"><small>${solved[l.id] ? `${name} // ${p1W('solved')}` : side === 'l' ? `${p1Box(l.id, true)} ${name}` : `${name} ${p1Box(l.id)}`}</small>${title}</div>`;
  });
  const tall = at.at(-1).y + 92;
  // the whole task at once: check off what's left, or take back everything you checked off in it
  const left = ls.some((l) => !done[l.id]), all = left || ls.some((l) => !solved[l.id]);
  return `<section class="p1ch" data-t="${t.id}">${k ? `<div class="p1div"><span>${p1W('track')} ${esc(t.exam)}</span></div>` : ''}<div class="p1chh"><b>${esc(p1T(t.name))}</b><span>${esc(p1T(t.blurb))}</span>${all ? `<button class="cmd p1all" data-know="${t.id}">[ ${left ? `✓ ${p1W('knowAll')}` : p1W('knowNone')} ]</button>` : ''}</div>`
    + `<div class="p1way" style="height:${tall}px"><svg class="p1line" width="2" height="2">${lines}</svg>${nodes}</div></section>`;
}
function p1Map() {
  const d = P1.data, box = $('#p1Map'), done = p1Done();
  const width = Math.min(box.clientWidth - 24, 900);
  const next = d.lessons.find((l) => !done[l.id]);
  // drawn again only when something changed, so it stays where you scrolled to
  const key = [width, p1Lang(), Object.keys(p1Solved()).join(), Object.keys(p1Known()).join(), exKey()].join('|');
  if (P1.drawn !== key) {
    const first = P1.drawn == null;
    const keep = box.scrollTop;
    P1.drawn = key;
    box.innerHTML = `<div class="p1in"><p class="p1intro">${p1W('intro')}</p>${d.tracks.map((t, k) => p1Path(t, k, next, width)).join('')}${exMap()}<p class="p1note">${p1W('note')}</p></div>`;
    if (first && next && next !== d.lessons[0]) {
      const el = $(`.p1node[data-l="${next.id}"]`, box);
      box.scrollTop = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - box.clientHeight / 2;
    } else box.scrollTop = keep;
  }
  p1Scrolled();
}
function p1Scrolled() {
  if (P1.page !== 'map' || !P1.data) return;
  const box = $('#p1Map'), top = box.getBoundingClientRect().top + box.clientHeight * 0.35;
  const here = $$('.p1ch', box).filter((s) => s.getBoundingClientRect().top <= top).pop();
  p1MapHead(here?.dataset.t || 'A');
  $('#p1Up').hidden = box.scrollTop < 400;
}
$('#p1Map').addEventListener('scroll', p1Scrolled, { passive: true });
$('#p1Up').addEventListener('click', () => $('#p1Map').scrollTo({ top: 0, behavior: still('slide') ? 'auto' : 'smooth' }));
new ResizeObserver(() => { if (view === 'course' && P1.page === 'map' && P1.data && !$('#p1Map').hidden) p1Map(); }).observe($('#p1Map'));
$('#p1Map').addEventListener('click', (e) => {
  const k = e.target.closest('[data-know]');
  if (k) {
    const id = k.dataset.know, ls = P1.data.lessons.filter((l) => l.id === id || l.track === id), done = p1Done();
    p1Know(ls.map((l) => l.id), p1Id(id) ? !p1Known()[id] : ls.some((l) => !done[l.id]));
    p1Map();
    return $(`#p1Map [data-know="${id}"]`)?.focus({ preventScroll: true });
  }
  const l = e.target.closest('[data-l]');
  if (l) p1Lesson(l.dataset.l);
});

// ---- the page of one level: what it teaches, its task, hints. the code gets written in the compiler ----
async function p1Lesson(id) {
  if (exOn()) return exRoom();
  await p1Load();
  const l = p1Id(id);
  if (!l) return;
  const other = P1.lesson !== l;
  P1.lesson = l;
  P1.page = 'lesson';
  P1.want = p1Cur() === l ? null : id;
  if (view !== 'course') showView('course');
  await p1Show();
  if (other) $('#p1Page').scrollTop = 0;
}
// the hints that are open and the solution, the same in the guide and in the compiler
function p1Help(l) {
  const hints = l.hints[p1Lang()];
  return hints.slice(0, P1.hints[l.id] || 0).map((h, k) => `<div class="p1hint"><div class="n">${p1W('hint')} ${k + 1}</div>${p1Md(h)}</div>`).join('')
    + (P1.sol[l.id] ? `<div class="p1task"><div class="tt">${p1W('solTitle')}</div><pre class="p1code">${ceHighlight(l.solution.replace(/\n$/, ''))}</pre><button class="cmd" data-p1="usesol">${p1W('toEditor')}</button></div>` : '');
}
function p1HelpActs(l) {
  const hints = l.hints[p1Lang()], shown = P1.hints[l.id] || 0;
  return `${hints.length ? `<button class="cmd" data-p1="hint"${shown >= hints.length ? ' disabled' : ''}>${p1W('hint')} ${Math.min(shown + 1, hints.length)}/${hints.length}</button>` : ''}`
    + `<button class="cmd" data-p1="ask">${p1W('ask')} ${AIS[aiPick()].name}</button>${l.solution.trim() ? `<button class="cmd" data-p1="sol">${P1.sol[l.id] ? p1W('solHide') : p1W('sol')}</button>` : ''}`;
}
function p1Page() {
  const l = P1.lesson, d = P1.data, i = d.lessons.indexOf(l), ls = p1Of(l);
  const prev = d.lessons[i - 1], next = d.lessons[i + 1];
  const solved = p1Solved()[l.id];
  p1Head(`<button class="cmd p1back" data-p1="map">◂ ${p1W('levels')}</button>`
    + `<div class="p1hl"><div class="sm">${p1W('track')} ${esc(p1Track(l).exam)} <i>›</i> ${p1W('level')} ${ls.indexOf(l) + 1} ${p1W('of')} ${ls.length}${solved ? ` <i>›</i> <u>✓ ${p1W('solved')}</u>` : ''}</div><div class="big">${l.exam ? `${p1W('exam')}: ` : ''}${esc(p1T(l.title))}</div></div>`
    + `${solved ? '' : p1Box(l.id, false, 'data-p1="know"', ' big')}<button class="p1go" data-p1="code">${p1W('code')}</button><div class="p1bar"><i style="width:${((ls.indexOf(l) + 1) / ls.length) * 100}%"></i></div>`);
  $('#p1Page').innerHTML = `<div class="p1text p1read">${p1Md(p1T(l.learn))}`
    + `<div class="p1task"><div class="tt">${l.exam ? p1W('exam') : p1W('task')}</div>${p1Md(p1T(l.task))}<div class="p1acts"><button class="p1go" data-p1="code">${p1W('code')}</button>${p1HelpActs(l)}</div></div>`
    + p1Help(l)
    + `<div class="p1nav">${prev ? `<button class="p1nb" data-p1="prev"><small>◂ ${p1W('prev')}</small>${esc(p1T(prev.title))}</button>` : '<span></span>'}${next ? `<button class="p1nb r" data-p1="next"><small>${p1W('next')} ▸</small>${esc(p1T(next.title))}</button>` : '<span></span>'}</div></div>`;
}
// Esc on a level's page goes back to the path first (app.js asks before it goes to the screen before)
function p1Back() {
  if (view !== 'course' || P1.page === 'map' || exOn()) return false;
  P1.page = 'map';
  p1Show();
  return true;
}

// ---- the same level in the compiler: its own file in the editor, its task in the panel under it ----
async function p1Code(id) {
  if (exOn()) return exRoom();
  await p1Load();
  const l = p1Id(id);
  if (!l) return;
  P1.lesson = l;
  P1.want = null;
  if (p1Cur() !== l) await vsOpen('course', `${id}.cpp`, l.starter);
  saveProfile({ p1: { ...(profile.p1 || {}), last: id } });
  vsPanel('task');
  if (view !== 'vs') showView('vs');
  else vsSide();
}
function p1Task() {
  if (exCur()) return exTaskDraw();
  const el = $('#vsTask'), l = p1Cur();
  if (!l) { el.innerHTML = ''; return; }
  const ls = p1Of(l), res = P1.res[l.id];
  const same = el.dataset.lesson === l.id, was = [$('.vstl', el)?.scrollTop, $('.vstr', el)?.scrollTop];
  el.dataset.lesson = l.id;
  el.innerHTML = `<div class="vstl p1text"><div class="vsth">${p1W('track')} ${esc(p1Track(l).exam)} // ${p1W('level')} ${ls.indexOf(l) + 1} ${p1W('of')} ${ls.length} // <b>${esc(p1T(l.title))}</b></div>${p1Md(p1T(l.task))}</div>`
    + `<div class="vstr p1text"><div class="p1acts"><button class="cmd go" data-p1="check"${P1.busy ? ' disabled' : ''}>${P1.busy ? p1W('checking') : p1W('check')}</button>${p1HelpActs(l)}<button class="cmd" data-p1="read">${p1W('read')}</button><button class="cmd" data-p1="reset">${p1W('reset')}</button></div>`
    + `<div class="p1res">${res ? p1ResHtml(res, l) : ''}</div>${p1Help(l)}</div>`;
  if (same) { $('.vstl', el).scrollTop = was[0] || 0; $('.vstr', el).scrollTop = was[1] || 0; }
}

// every button of a level, wherever it is
async function p1Act(act, l) {
  const again = () => { if (view === 'vs') p1Task(); else if (P1.page === 'lesson') p1Page(); };
  const d = P1.data, i = d.lessons.indexOf(l);
  if (act === 'map') { P1.page = 'map'; return view === 'course' ? p1Show() : showView('course'); }
  if (act === 'read') return p1Lesson(l.id);
  if (act === 'code') return p1Code(l.id);
  if (act === 'check') return p1Check();
  if (act === 'know') { p1Know([l.id], !p1Known()[l.id]); return again(); }
  // after a level is solved: on to the next one, past the ones you checked off
  if (act === 'on') return p1Lesson((d.lessons.slice(i + 1).find((x) => !p1Known()[x.id]) || d.lessons[i + 1]).id);
  if (act === 'hint') { P1.hints[l.id] = (P1.hints[l.id] || 0) + 1; return again(); }
  if (act === 'ask') return aiAsk(p1Question(l));
  if (act === 'sol') {
    if (!P1.sol[l.id] && !p1Done()[l.id] && !(await ask({ title: p1W('solTitle'), text: p1W('sure'), ok: `[ ${p1W('sol')} ]` }))) return;
    P1.sol[l.id] = !P1.sol[l.id];
    return again();
  }
  if (act === 'usesol') {
    await p1Code(l.id);
    VS.ed.put(0, VS.ed.value.length, l.solution);
    return VS.ed.focus();
  }
  if (act === 'reset') {
    if (!(await ask({ title: p1W('reset'), text: p1W('resetQ'), ok: `[ ${p1W('reset')} ]` }))) return;
    VS.ed.put(0, VS.ed.value.length, l.starter, 0);
    return VS.ed.focus();
  }
  if (act === 'prev' && i > 0) return p1Lesson(d.lessons[i - 1].id);
  if (act === 'next' && i < d.lessons.length - 1) return p1Lesson(d.lessons[i + 1].id);
}
for (const [box, which] of [['#p1Head', () => P1.lesson], ['#p1Page', () => P1.lesson], ['#vsTask', p1Cur]]) {
  $(box).addEventListener('click', (e) => {
    const jump = e.target.closest('[data-jump]');
    if (jump) return $(`.p1ch[data-t="${jump.dataset.jump}"]`)?.scrollIntoView({ behavior: still('slide') ? 'auto' : 'smooth', block: 'start' });
    const b = e.target.closest('[data-p1]');
    if (b && !b.disabled && which()) p1Act(b.dataset.p1, which());
  });
}

// ---- checking ----
// lower case, no č ć ž š đ, so "Neriješeno" and "nerijeseno" are the same
const p1N = (s) => String(s ?? '').toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\r/g, '');
const p1Ints = (s) => (String(s).match(/-?\d+/g) || []).map(Number);
const p1Nums = (s) => (String(s).match(/-?\d+(?:[.,]\d+)?/g) || []).map((x) => Number(x.replace(',', '.')));
// the number that goes with a label, or null: the first one after the label's ":" (or after the label when there's no
// ":"), on the line where the label shows up last. "Suma brojeva bez cifre 6: 4693" → 4693, "Zbir: 7 Razlika: -1" → 7.
// the labels go from the most exact to the loosest, the first one found counts
function p1After(out, labels, float = false) {
  const n = p1N(out);
  for (const lab of [].concat(labels)) {
    const at = n.lastIndexOf(lab);
    if (at < 0) continue;
    let rest = n.slice(at + lab.length).split('\n')[0];
    const colon = rest.indexOf(':');
    if (colon >= 0) rest = rest.slice(colon + 1);
    const m = /(-?\d+(?:[.,]\d+)?|-?nan|-?inf)/.exec(rest);
    if (!m) continue;
    if (/nan|inf/.test(m[1])) return NaN;
    const v = Number(m[1].replace(',', '.'));
    return float ? v : Math.trunc(v);
  }
  return null;
}
const p1Near = (a, b, tol = 0.011) => a != null && Number.isFinite(a) && Math.abs(a - b) <= tol;
// does `small` appear inside `big` in the same order (not necessarily next to each other)
function p1Sub(big, small) {
  let j = 0;
  for (const x of big) if (j < small.length && x === small[j]) j++;
  return j === small.length;
}

// the code without comments, strings and characters (each replaced by spaces, so lines stay where they are)
function p1Strip(code) {
  return code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, (m) => m.replace(/[^\n]/g, ' '));
}
const p1LineAt = (s, i) => s.slice(0, i).split('\n').length;
// [] that aren't allowed: everything except a declaration (char ime[40]), new int[n] and delete[]
function p1Brackets(code) {
  const c = p1Strip(code);
  const bad = [];
  const re = /\[/g;
  let m;
  while ((m = re.exec(c))) {
    const before = c.slice(Math.max(0, m.index - 120), m.index);
    // the statement the [ is in: from the last ; { } ( or line break before it
    const stmt = before.slice(Math.max(...[';', '{', '}', '(', '\n'].map((ch) => before.lastIndexOf(ch))) + 1);
    if (/\bdelete\s*$/.test(stmt)) continue;
    if (/\bnew\s+(?:const\s+)?[\w:]+(?:\s*\*)*\s*$/.test(stmt)) continue;
    if (/^\s*(?:const\s+|static\s+|unsigned\s+|signed\s+)*(?:int|char|float|double|bool|long|short|auto|size_t|wchar_t|[A-Z]\w*)\s*\**\s*\w+(?:\s*,\s*\**\s*\w+)*\s*$/.test(stmt)) continue;
    bad.push(p1LineAt(c, m.index));
  }
  return [...new Set(bad)];
}
// the functions that call themselves
function p1Recursive(code) {
  const c = p1Strip(code);
  const out = [];
  const re = /\b([A-Za-z_]\w*)\s*\(([^()]*)\)\s*(?:const\s*)?\{/g;
  let m;
  while ((m = re.exec(c))) {
    const name = m[1];
    if (/^(if|for|while|switch|catch|main|return)$/.test(name)) continue;
    let depth = 0, i = m.index + m[0].length - 1, end = c.length;
    for (; i < c.length; i++) {
      if (c[i] === '{') depth++;
      else if (c[i] === '}' && --depth === 0) { end = i; break; }
    }
    const body = c.slice(m.index + m[0].length, end);
    if (new RegExp(`\\b${name}\\s*\\(`).test(body)) out.push(name);
  }
  return out;
}
const p1Has = (code, re) => re.test(p1Strip(code));
// what got printed after the last ":" (the answer, not a prompt like "Unesi K (kamen), P (papir): "), or all of it
const p1Tail = (out) => { const o = p1N(out); return o.slice(o.lastIndexOf(':') + 1); };

// the checks of every lesson: tests (stdin, rand) with what to look for in what got printed, and rules for the code.
// a check gives back the problems it found (none = fine), each in both languages
const P1_ODD = (n) => Math.abs(n) % 2 === 1;
const P1_CHECKS = {
  A1: {
    tests: [{ check: (r) => {
      const ls = p1N(r.out).split('\n').map((x) => x.trim()).filter(Boolean);
      const a = ls.findIndex((x) => x.includes('zdravo'));
      const b = ls.findIndex((x) => /ja\s+ucim\s+c\+\+/.test(x));
      if (a < 0) return [p1Bad('Ne vidim red "Zdravo!".', 'I don\'t see the line "Zdravo!".')];
      if (b < 0) return [p1Bad('Ne vidim red "Ja učim C++.".', 'I don\'t see the line "Ja učim C++.".')];
      if (a === b) return [p1Bad('Oba teksta su u istom redu: poslije prvog treba endl (ili "\\n").', 'Both are on the same line: the first needs an endl (or "\\n") after it.')];
      return [];
    } }],
  },
  A2: {
    tests: [[3, 4], [10, -2], [-5, -5]].map(([a, b]) => ({ stdin: `${a} ${b}\n`, show: `${a} ${b}`, check: (r) => {
      const p = [];
      const z = p1After(r.out, ['zbir', 'sum']), raz = p1After(r.out, ['razlika', 'difference']), pr = p1After(r.out, ['proizvod', 'product']);
      if (z !== a + b) p.push(p1Bad(`Zbir od ${a} i ${b} je ${a + b}, a ispisano je ${z ?? 'ništa'}.`, `The sum of ${a} and ${b} is ${a + b}, the program printed ${z ?? 'nothing'}.`));
      if (raz !== a - b) p.push(p1Bad(`Razlika ${a} - ${b} je ${a - b}, a ispisano je ${raz ?? 'ništa'}.`, `The difference ${a} - ${b} is ${a - b}, the program printed ${raz ?? 'nothing'}.`));
      if (pr !== a * b) p.push(p1Bad(`Proizvod ${a} * ${b} je ${a * b}, a ispisano je ${pr ?? 'ništa'}.`, `The product ${a} * ${b} is ${a * b}, the program printed ${pr ?? 'nothing'}.`));
      return p;
    } })),
  },
  A3: {
    tests: [4, 7, 0, -3, -8].map((n) => ({ stdin: `${n}\n`, show: `${n}`, check: (r) => {
      const o = p1N(r.out);
      const said = /neparan|\bodd\b/.test(o) ? 'odd' : /\bparan\b|\beven\b/.test(o) ? 'even' : null;
      const want = P1_ODD(n) ? 'odd' : 'even';
      if (!said) return [p1Bad(`Za ${n} program nije ispisao ni "paran" ni "neparan".`, `For ${n} the program printed neither "paran" (even) nor "neparan" (odd).`)];
      if (said === want) return [];
      if (n < 0 && P1_ODD(n)) return [p1Bad(`Za ${n} program kaže paran. U C++ je ${n} % 2 jednako -1, a ne 1! Provjeravaj n % 2 != 0 (ili n % 2 == 0).`, `For ${n} the program says even. In C++, ${n} % 2 is -1, not 1! Check n % 2 != 0 (or n % 2 == 0).`)];
      return [p1Bad(`${n} je ${P1_ODD(n) ? 'neparan' : 'paran'}, a program kaže suprotno.`, `${n} is ${want}, the program says the opposite.`)];
    } })),
  },
  A4: {
    tests: [5, 1, 10].map((n) => ({ stdin: `${n}\n`, show: `${n}`, check: (r) => {
      const ls = r.out.split('\n');
      const si = ls.findIndex((x) => /suma|sum/i.test(p1N(x)));
      const nums = p1Ints(ls.slice(0, si < 0 ? ls.length : si).join('\n'));
      const want = Array.from({ length: n }, (_, i) => i + 1);
      const p = [];
      const s = p1After(r.out, ['suma', 'sum']);
      // the n you typed may show up again in a prompt, only the last n numbers count
      const got = nums.slice(-n);
      if (got.join() !== want.join()) p.push(p1Bad(`Za n = ${n} trebaju brojevi ${want.join(', ')}, a ispisano je ${nums.join(', ') || 'ništa'}.`, `For n = ${n} it should print ${want.join(', ')}, it printed ${nums.join(', ') || 'nothing'}.`));
      if (s !== (n * (n + 1)) / 2) p.push(p1Bad(`Suma od 1 do ${n} je ${(n * (n + 1)) / 2}, a ispisano je ${s ?? 'ništa'}.`, `The sum from 1 to ${n} is ${(n * (n + 1)) / 2}, it printed ${s ?? 'nothing'}.`));
      return p;
    } })),
  },
  A5: {
    tests: [1263, 505, 6, 600, 9999].map((n) => ({ stdin: `${n}\n`, show: `${n}`, check: (r) => {
      const p = [];
      const sum = String(n).split('').reduce((a, c) => a + Number(c), 0);
      const has = String(n).includes('6');
      const s = p1After(r.out, ['suma cifara', 'digit sum', 'suma', 'sum']);
      if (s !== sum) p.push(p1Bad(`Suma cifara broja ${n} je ${sum}, a ispisano je ${s ?? 'ništa'}.`, `The digit sum of ${n} is ${sum}, it printed ${s ?? 'nothing'}.`));
      const m = /(sadrzi|contains)\s*6\s*:?\s*(da|ne|yes|no)\b/.exec(p1N(r.out));
      if (!m) p.push(p1Bad('Ne vidim red "Sadrži 6: DA" ili "Sadrži 6: NE".', 'I don\'t see the line "Sadrži 6: DA" or "Sadrži 6: NE".'));
      else if (/da|yes/.test(m[2]) !== has) p.push(p1Bad(`${n} ${has ? 'sadrži' : 'ne sadrži'} cifru 6, a program kaže ${m[2].toUpperCase()}.${n === 600 ? ' (Pazi: cifra 6 je ovdje prva, iza nje su nule.)' : ''}`, `${n} ${has ? 'contains' : "doesn't contain"} the digit 6, the program says ${m[2].toUpperCase()}.${n === 600 ? ' (Careful: the 6 comes first here, then zeros.)' : ''}`));
      return p;
    } })),
  },
  A6: {
    uses: [{ re: /\brand\s*\(/, bad: p1Bad('Program mora koristiti rand().', 'The program has to use rand().') }],
    tests: [[0, 400, 450, 32767, 123], [1, 2, 3, 4, 5]].map((raw) => ({ rand: raw, check: (r) => {
      const got = p1Ints(r.out);
      const want = raw.map((x) => (x % 401) + 100);
      if (got.length !== 5) return [p1Bad(`Treba tačno 5 brojeva, a ispisano je ${got.length}.`, `It should print exactly 5 numbers, it printed ${got.length}.`)];
      const out = got.find((x) => x < 100 || x > 500);
      if (out != null) return [p1Bad(`${out} je izvan granica 100 do 500. Formula je rand() % (max - min + 1) + min, dakle rand() % 401 + 100.`, `${out} is outside 100 to 500. The formula is rand() % (max - min + 1) + min, so rand() % 401 + 100.`)];
      if (raw[1] === 400 && got[1] === 100) return [p1Bad('Broj 500 se nikad ne može pojaviti: rand() % 400 daje samo 0 do 399. Treba % 401 (max - min + 1).', 'The number 500 can never come up: rand() % 400 only gives 0 to 399. It needs % 401 (max - min + 1).')];
      if (got.join() !== want.join()) return [p1Bad(`Kad rand() vrati ${raw.join(', ')}, brojevi trebaju biti ${want.join(', ')}, a ispisano je ${got.join(', ')}. Provjeri formulu: rand() % 401 + 100.`, `When rand() returns ${raw.join(', ')}, the numbers should be ${want.join(', ')}, it printed ${got.join(', ')}. Check the formula: rand() % 401 + 100.`)];
      return [];
    } })),
    note: (code) => (p1Has(code, /\bsrand\s*\(/) ? null : p1Bad('Savjet: bez srand(time(0)) na početku programa, svako pokretanje daje iste brojeve.', 'Tip: without srand(time(0)) at the start, every run gives the same numbers.')),
  },
  A7: {
    tests: [[[9, 49, 94], [10, 50, 95], 3, 60], [[99], [100], 1, 0], [[0, 89, 90], [1, 90, 91], 3, 91]].map(([raw, nums, cnt, sum]) => ({ rand: raw, check: (r) => {
      const p = [];
      const ls = r.out.split('\n');
      const ui = ls.findIndex((x) => /ukupno|count|total/i.test(p1N(x)));
      const before = p1Ints(ls.slice(0, ui < 0 ? ls.length : ui).join('\n'));
      if (before.join() !== nums.join()) p.push(p1Bad(`Brojevi trebaju biti ${nums.join(', ')}${nums.length === 3 && nums[1] === 90 ? ' (90 nije veće od 90, pa petlja ide dalje)' : ''}, a ispisano je ${before.join(', ') || 'ništa'}.`, `The numbers should be ${nums.join(', ')}${nums.length === 3 && nums[1] === 90 ? ' (90 is not greater than 90, so the loop goes on)' : ''}, it printed ${before.join(', ') || 'nothing'}.`));
      const u = p1After(r.out, ['ukupno brojeva', 'ukupno', 'count', 'total']);
      const s = p1After(r.out, ['suma', 'sum']);
      if (u !== cnt) p.push(p1Bad(`Ukupno brojeva treba biti ${cnt}, a ispisano je ${u ?? 'ništa'}.`, `The count should be ${cnt}, it printed ${u ?? 'nothing'}.`));
      if (s !== sum) p.push(p1Bad(`Suma (bez posljednjeg broja) treba biti ${sum}, a ispisano je ${s ?? 'ništa'}.`, `The sum (without the last number) should be ${sum}, it printed ${s ?? 'nothing'}.`));
      return p;
    } })),
  },
  A8: {
    uses: [{ re: /\brand\s*\(/, bad: p1Bad('Zadatak traži rand().', 'The task requires rand().') }],
    tests: [[[396, 236, 105, 336, 250, 126, 15]], [[0]], [[60, 199, 306, 9]]].map(([raw]) => ({ rand: raw, check: (r) => {
      const p = [];
      const nums = raw.map((x) => x + 100);
      let stop = nums.findIndex((x) => x < 120);
      if (stop < 0) stop = nums.length - 1;
      const seen = nums.slice(0, stop);
      const six = seen.filter((x) => String(x).includes('6'));
      const rest = seen.filter((x) => !String(x).includes('6'));
      const sum = rest.reduce((a, b) => a + b, 0);
      const last = nums[stop];
      // not the "Ukupno brojeva sa cifrom 6: 4" line, that's the count
      const printed = [...p1N(r.out).matchAll(/(?<!(?:ukupno|total)\s*)(?:\bbroj\w*\s+sa\s+cifrom\s+6|\bnumbers?\s+with\s+(?:the\s+)?digit\s+6)\s*:\s*(\d+)/g)].map((m) => Number(m[1]));
      if (printed.join() !== six.join()) p.push(p1Bad(`Treba ispisati brojeve sa cifrom 6: ${six.join(', ') || '(nijedan)'}; ispisano je ${printed.join(', ') || 'ništa'} (u obliku "Broj sa cifrom 6: 496").`, `It should print the numbers with a 6: ${six.join(', ') || '(none)'}; it printed ${printed.join(', ') || 'nothing'} (as "Broj sa cifrom 6: 496").`));
      const s = p1After(r.out, ['suma brojeva bez cifre 6', 'suma', 'sum']);
      const c = p1After(r.out, ['ukupno brojeva sa cifrom 6', 'ukupno', 'count', 'total']);
      if (s !== sum && s !== sum + last) p.push(p1Bad(`Suma brojeva bez cifre 6 treba biti ${sum} (ili ${sum + last} ako računaš i posljednji broj ${last}), a ispisano je ${s ?? 'ništa'}.`, `The sum of the numbers without a 6 should be ${sum} (or ${sum + last} if you count the last number ${last} too), it printed ${s ?? 'nothing'}.`));
      if (c !== six.length) p.push(p1Bad(`Brojeva sa cifrom 6 ima ${six.length}, a ispisano je ${c ?? 'ništa'}.`, `There are ${six.length} numbers with a 6, it printed ${c ?? 'nothing'}.`));
      return p;
    } })),
  },
  B1: {
    tests: [['k', 'K'], ['M', 'M'], ['q', 'Q']].map(([c, up]) => ({ stdin: `${c}\n`, show: c, check: (r) => {
      // the letter after the last ":" on the line that says "slovo" (case matters here, so not the lower-cased output)
      const line = r.out.replace(/\r/g, '').split('\n').filter((x) => /slovo|case/i.test(x) && x.includes(':')).pop();
      const got = line ? line.slice(line.lastIndexOf(':') + 1).trim()[0] : null;
      if (!got) return [p1Bad('Ne vidim red "Veliko slovo: X".', 'I don\'t see the line "Veliko slovo: X".')];
      if (got !== up) return [p1Bad(`Za "${c}" treba ispisati ${up}, a ispisano je ${got}.`, `For "${c}" it should print ${up}, it printed ${got}.`)];
      return [];
    } })),
  },
  B2: {
    tests: [['k', 'kamen', 'rock'], ['P', 'papir', 'paper'], ['m', 'makaze', 'scissors'], ['x', 'nepoznat', 'unknown']].map(([c, w, e]) => ({ stdin: `${c}\n`, show: c, check: (r) => {
      const o = p1Tail(r.out);
      const words = { kamen: /kamen|rock/, papir: /papir|paper/, makaze: /makaze|scissors/, nepoznat: /nepoznat|unknown/ };
      if (!words[w].test(o)) return [p1Bad(`Za "${c}" treba ispisati "${w}".`, `For "${c}" it should print "${w}" (${e}).`)];
      const extra = Object.keys(words).filter((k) => k !== w && words[k].test(o));
      if (extra.length) return [p1Bad(`Za "${c}" je ispisano i "${extra.join('", "')}": vjerovatno nedostaje break.`, `For "${c}" it also printed "${extra.join('", "')}": a break is probably missing.`)];
      return [];
    } })),
  },
  B3: {
    tests: [['K', 'M', 'w'], ['K', 'P', 'l'], ['P', 'P', 'd'], ['M', 'P', 'w'], ['P', 'K', 'w'], ['M', 'K', 'l'], ['m', 'k', 'l']].map(([a, b, res]) => ({ stdin: `${a}\n${b}\n`, show: `${a} ${b}`, check: (r) => {
      const o = p1Tail(r.out);
      const said = [/pobjed|\bwin/.test(o) && 'w', /poraz|\blos[et]/.test(o) && 'l', /nerijes|nerjes|\bdraw|\btie|isti/.test(o) && 'd'].filter(Boolean);
      const name = { w: ['Pobjeda', 'a win'], l: ['Poraz', 'a loss'], d: ['Neriješeno', 'a draw'] };
      if (said.length !== 1 || said[0] !== res) return [p1Bad(`Igrač ${a}, kompjuter ${b}: treba ispisati "${name[res][0]}"${said.length ? `, a ispisano je "${said.map((x) => name[x][0]).join('", "')}"` : ''}.${a !== a.toUpperCase() ? ' (Mala slova: koristi toupper.)' : ''}`, `Player ${a}, computer ${b}: that's ${name[res][1]} ("${name[res][0]}")${said.length ? `, it printed "${said.map((x) => name[x][0]).join('", "')}"` : ''}.${a !== a.toUpperCase() ? ' (Lower case: use toupper.)' : ''}`)];
      return [];
    } })),
  },
  B4: {
    uses: [{ re: /\brand\s*\(/, bad: p1Bad('Kompjuter bira pomoću rand().', 'The computer picks with rand().') }],
    tests: [[0], [1], [2], [3], [32767]].map((raw) => ({ rand: raw, check: (r) => {
      const m = /izabra\w*\s*:?\s*([a-z])/i.exec(r.out) || /chose\s*:?\s*([a-z])/i.exec(r.out);
      if (!m) return [p1Bad('Ne vidim red "Kompjuter je izabrao: X".', 'I don\'t see the line "Kompjuter je izabrao: X".')];
      if (!/^[KPM]$/.test(m[1])) return [p1Bad(`Kompjuter je izabrao "${m[1]}", a smije samo K, P ili M (velika slova).`, `The computer chose "${m[1]}", it may only pick K, P or M (capitals).`)];
      r.pick = m[1];
      return [];
    } })),
    all: (rs) => {
      const picks = new Set(rs.slice(0, 3).map((r) => r.pick).filter(Boolean));
      return picks.size === 3 || rs.slice(0, 3).some((r) => !r.pick) ? [] : [p1Bad('Kad rand() vrati 0, 1 i 2, kompjuter mora izabrati sva tri znaka. Koristi rand() % 3 i dodijeli svakom ostatku po jedan znak.', 'When rand() returns 0, 1 and 2, the computer has to pick all three letters. Use rand() % 3 and give each remainder its own letter.')];
    },
  },
  B5: {
    tests: [['+ + + +', [4, 5], 'w'], ['- - -', [2, 1, 0], 'l'], ['+ q', [4], 'l'], ['+ - + + +', [4, 3, 4, 5], 'w'], ['Q', [], 'l']].map(([moves, pts, end]) => ({ stdin: `${moves.split(' ').join('\n')}\n`, show: moves, check: (r) => {
      const p = [];
      const o = p1N(r.out);
      const got = [...o.matchAll(/bodov\w*\s*:?\s*(-?\d+)|points?\s*:?\s*(-?\d+)/g)].map((m) => Number(m[1] ?? m[2])).filter((x, i, a) => !(i === 0 && x === 3 && a.length > pts.length));
      if (got.join() !== pts.join()) p.push(p1Bad(`Za unos ${moves} bodovi trebaju biti ${pts.join(', ') || '(nijedan ispis)'}, a ispisano je ${got.join(', ') || 'ništa'}.${got.includes(6) ? ' Igra se mora završiti kad dođeš do 5.' : ''}`, `For the input ${moves} the points should be ${pts.join(', ') || '(none printed)'}, it printed ${got.join(', ') || 'nothing'}.${got.includes(6) ? ' The game must end when you reach 5.' : ''}`));
      const w = /pobjed|\bwin/.test(o), l = /poraz|\blos[et]/.test(o);
      if (end === 'w' && !w) p.push(p1Bad('Na 5 bodova treba ispisati "Pobjeda!".', 'At 5 points it should print "Pobjeda!".'));
      if (end === 'l' && !l) p.push(p1Bad(`Treba ispisati "Poraz!"${/q/i.test(moves) ? ' (Q prekida igru, i to je poraz)' : ''}.`, `It should print "Poraz!"${/q/i.test(moves) ? ' (Q ends the game, which counts as a loss)' : ''}.`));
      return p;
    } })),
  },
  B6: {
    uses: [{ re: /\brand\s*\(/, bad: p1Bad('Računar bira pomoću rand().', 'The computer picks with rand().') }],
    tests: [[0, 'k'], [1, 'K'], [2, 'k']].map(([raw, me]) => ({ rand: [raw], stdin: `${`${me}\n`.repeat(12)}Q\n`, show: `${me} ×12, Q`, check: (r) => {
      const p = [];
      const picks = [...r.out.matchAll(/izabra\w*\s*:?\s*([A-Za-z])/g)].map((m) => m[1].toUpperCase());
      if (!picks.length) return [p1Bad('Ne vidim "Kompjuter je izabrao: X".', 'I don\'t see "Kompjuter je izabrao: X".')];
      const pc = picks[0];
      r.pick = pc;
      if (picks.some((x) => x !== pc)) return [p1Bad('Kad rand() stalno vraća isti broj, kompjuter mora stalno birati isti znak.', 'When rand() keeps returning the same number, the computer must keep picking the same letter.')];
      const o = p1N(r.out);
      const win = /pobjed/.test(o.replace(/pobijedio|pobjedio/g, '')) || /\byou win|victory/.test(o);
      const lost = /poraz|\byou lose|defeat/.test(o);
      const pts = [...o.matchAll(/bodov\w*\s*:?\s*(-?\d+)|points?\s*:?\s*(-?\d+)/g)].map((m) => Number(m[1] ?? m[2]));
      if (pts[0] !== 3) p.push(p1Bad('Na početku treba ispisati "Pocetni bodovi: 3".', 'At the start it should print "Pocetni bodovi: 3".'));
      if (pc === 'M') {
        if (picks.length !== 2) p.push(p1Bad(`Kamen pobjeđuje makaze: poslije 2 pobjede igrač ima 5 bodova i igra je gotova, a odigrano je ${picks.length} rundi.`, `Rock beats scissors: after 2 wins the player has 5 points and the game is over, but ${picks.length} rounds were played.`));
        if (pts.at(-1) !== 5) p.push(p1Bad(`Posljednji ispis bodova treba biti 5, a jeste ${pts.at(-1) ?? 'ništa'}.`, `The last points printed should be 5, they were ${pts.at(-1) ?? 'nothing'}.`));
        if (!win) p.push(p1Bad('Na 5 bodova treba ispisati "Pobjeda!".', 'At 5 points it should print "Pobjeda!".'));
      } else if (pc === 'P') {
        if (picks.length !== 3) p.push(p1Bad(`Papir pobjeđuje kamen: poslije 3 poraza igrač ima 0 bodova i igra je gotova, a odigrano je ${picks.length} rundi.`, `Paper beats rock: after 3 losses the player has 0 points and the game is over, but ${picks.length} rounds were played.`));
        if (pts.at(-1) !== 0) p.push(p1Bad(`Posljednji ispis bodova treba biti 0, a jeste ${pts.at(-1) ?? 'ništa'}.`, `The last points printed should be 0, they were ${pts.at(-1) ?? 'nothing'}.`));
        if (!lost) p.push(p1Bad('Na 0 bodova treba ispisati "Poraz!".', 'At 0 points it should print "Poraz!".'));
      } else if (pc === 'K') {
        if (picks.length < 12) p.push(p1Bad(`Isti znak (K protiv K) ne mijenja bodove, igra treba ići dok igrač ne pritisne Q (12 rundi), a završila je poslije ${picks.length}.`, `The same letter (K against K) doesn't change the points, the game should go on until Q (12 rounds), it ended after ${picks.length}.`));
        if (pts.some((x) => x !== 3)) p.push(p1Bad('Kod istog znaka se bodovi ne mijenjaju, a ovdje su se promijenili.', "With the same letter the points don't change, here they did."));
        if (!lost) p.push(p1Bad('Na Q treba ispisati "Poraz!".', 'On Q it should print "Poraz!".'));
      } else p.push(p1Bad(`Kompjuter je izabrao "${pc}", a smije samo K, P ili M.`, `The computer chose "${pc}", it may only pick K, P or M.`));
      return p;
    } })),
    all: (rs) => (rs.every((r) => r.pick) && new Set(rs.map((r) => r.pick)).size !== 3 ? [p1Bad('Za rand() 0, 1 i 2 kompjuter mora izabrati sva tri različita znaka.', 'For rand() 0, 1 and 2 the computer must pick all three different letters.')] : []),
  },
  C1: {
    uses: [
      { re: /\bint\s+kvadrat\s*\(\s*int\b[^)]*\)\s*\{/, bad: p1Bad('Nedostaje funkcija int kvadrat(int x) { ... }.', 'The function int kvadrat(int x) { ... } is missing.') },
      { re: /\bint\s+veci\s*\(\s*int\b[^,)]*,\s*int\b[^)]*\)\s*\{/, bad: p1Bad('Nedostaje funkcija int veci(int a, int b) { ... }.', 'The function int veci(int a, int b) { ... } is missing.') },
    ],
    tests: [[3, 8], [-4, -9], [5, 5]].map(([a, b]) => ({ stdin: `${a} ${b}\n`, show: `${a} ${b}`, check: (r) => {
      const p = [];
      const k = p1After(r.out, ['kvadrat', 'square']), v = p1After(r.out, ['veci', 'larger', 'bigger']);
      if (k !== a * a) p.push(p1Bad(`Kvadrat od ${a} je ${a * a}, a ispisano je ${k ?? 'ništa'}.`, `The square of ${a} is ${a * a}, it printed ${k ?? 'nothing'}.`));
      if (v !== Math.max(a, b)) p.push(p1Bad(`Veći od ${a} i ${b} je ${Math.max(a, b)}, a ispisano je ${v ?? 'ništa'}.`, `The larger of ${a} and ${b} is ${Math.max(a, b)}, it printed ${v ?? 'nothing'}.`));
      return p;
    } })),
  },
  C2: {
    uses: [{ re: /\bvoid\s+linija\s*\(\s*int\b[^)]*\)\s*\{/, bad: p1Bad('Nedostaje funkcija void linija(int n) { ... }.', 'The function void linija(int n) { ... } is missing.') }],
    tests: [3, 1, 5].map((n) => ({ stdin: `${n}\n`, show: `${n}`, check: (r) => {
      // the prompt ("Unesi n: ") ends up on the first line of stars, so only the stars at the end of a line count
      const got = r.out.replace(/\r/g, '').split('\n').map((x) => /(\*+)\s*$/.exec(x)?.[1].length).filter(Boolean);
      const want = Array.from({ length: n }, (_, i) => i + 1);
      if (got.join() !== want.join()) return [p1Bad(`Za n = ${n} trebaju redovi sa ${want.join(', ')} zvjezdica, a ima ih ${got.join(', ') || '0'}.`, `For n = ${n} the lines should have ${want.join(', ')} stars, they have ${got.join(', ') || '0'}.`)];
      return [];
    } })),
    note: (code) => {
      const c = p1Strip(code);
      const main = c.search(/\bint\s+main\s*\(/);
      const proto = c.search(/\bvoid\s+linija\s*\([^)]*\)\s*;/);
      return proto >= 0 && proto < main ? null : p1Bad('Savjet: ova lekcija vježba prototip. Napiši void linija(int n); iznad main-a, a samu funkciju ispod.', 'Tip: this lesson practises the prototype. Write void linija(int n); above main and the function itself below it.');
    },
  },
  C3: {
    recursive: 'suma',
    tests: [5, 1, 100].map((n) => ({ stdin: `${n}\n`, show: `${n}`, check: (r) => {
      const s = p1After(r.out, ['suma', 'sum']);
      return s === (n * (n + 1)) / 2 ? [] : [p1Bad(`Za n = ${n} suma je ${(n * (n + 1)) / 2}, a ispisano je ${s ?? 'ništa'}.`, `For n = ${n} the sum is ${(n * (n + 1)) / 2}, it printed ${s ?? 'nothing'}.`)];
    } })),
  },
  C4: {
    recursive: ['unazad', 'unaprijed'],
    noLoops: true,
    tests: [4, 1, 6].map((n) => ({ stdin: `${n}\n`, show: `${n}`, check: (r) => {
      const down = Array.from({ length: n }, (_, i) => n - i), up = [...down].reverse();
      const got = p1Ints(r.out);
      const tail = got.slice(-2 * n);
      if (tail.slice(0, n).join() !== down.join()) return [p1Bad(`unazad(${n}) treba ispisati ${down.join(' ')}, a ispisano je ${tail.slice(0, n).join(' ') || 'ništa'}.`, `unazad(${n}) should print ${down.join(' ')}, it printed ${tail.slice(0, n).join(' ') || 'nothing'}.`)];
      if (tail.slice(n).join() !== up.join()) return [p1Bad(`unaprijed(${n}) treba ispisati ${up.join(' ')}, a ispisano je ${tail.slice(n).join(' ') || 'ništa'}. Ispiši broj POSLIJE rekurzivnog poziva.`, `unaprijed(${n}) should print ${up.join(' ')}, it printed ${tail.slice(n).join(' ') || 'nothing'}. Print the number AFTER the recursive call.`)];
      return [];
    } })),
  },
  C5: {
    recursive: 'binarno',
    tests: [13, 1, 8, 1883, 255].map((n) => ({ stdin: `${n}\n`, show: `${n}`, check: (r) => {
      const want = n.toString(2);
      const m = /binarn\w*\s*:?\s*([01]+)|binary\s*:?\s*([01]+)/.exec(p1N(r.out));
      const got = m ? m[1] ?? m[2] : (p1N(r.out).match(/[01]+/g) || []).pop();
      if (got === want) return [];
      if (got && got === [...want].reverse().join('')) return [p1Bad(`Za ${n} je ispisano ${got}: cifre su obrnutim redom. Ispiši n % 2 POSLIJE rekurzivnog poziva binarno(n / 2).`, `For ${n} it printed ${got}: the digits are reversed. Print n % 2 AFTER the recursive call binarno(n / 2).`)];
      if (got && got === `0${want}`) return [p1Bad(`Za ${n} je ispisano ${got}: višak nule na početku. Neka bazni slučaj bude n == 0 bez ispisa (ili n < 2 sa ispisom n).`, `For ${n} it printed ${got}: an extra 0 in front. Let the base case be n == 0 printing nothing (or n < 2 printing n).`)];
      return [p1Bad(`${n} binarno je ${want}, a ispisano je ${got ?? 'ništa'}.`, `${n} in binary is ${want}, it printed ${got ?? 'nothing'}.`)];
    } })),
  },
  C6: {
    recursive: true,
    uses: [{ re: /\brand\s*\(/, bad: p1Bad('Broj se generiše pomoću rand().', 'The number is made with rand().') }],
    tests: [[558, 608], [0, 50], [1950, 2000]].map(([raw, n]) => ({ rand: [raw], check: (r) => {
      const p = [];
      const g = p1After(r.out, ['generisani broj', 'generated number', 'broj', 'number']);
      const m = /(?:binarna\s+reprezentacija|binar\w*|binary)\s*:?\s*([01]+)/.exec(p1N(r.out));
      if (g == null) return [p1Bad('Ne vidim "Generisani broj: N".', 'I don\'t see "Generisani broj: N".')];
      if (g < 50 || g > 2000) p.push(p1Bad(`Broj ${g} je izvan granica 50 do 2000. Formula: rand() % 1951 + 50.`, `${g} is outside 50 to 2000. The formula: rand() % 1951 + 50.`));
      else if (g !== n) p.push(p1Bad(`Kad rand() vrati ${raw}, broj treba biti ${n}, a jeste ${g}. Provjeri formulu: rand() % (2000 - 50 + 1) + 50.${n === 2000 ? ' Inače se 2000 nikad ne može pojaviti.' : ''}`, `When rand() returns ${raw} the number should be ${n}, it is ${g}. Check the formula: rand() % (2000 - 50 + 1) + 50.${n === 2000 ? ' Otherwise 2000 can never come up.' : ''}`));
      if (!m) p.push(p1Bad('Ne vidim "Binarna reprezentacija: ...".', 'I don\'t see "Binarna reprezentacija: ...".'));
      else if (m[1] !== g.toString(2)) p.push(p1Bad(`${g} binarno je ${g.toString(2)}, a ispisano je ${m[1]}${m[1] === [...g.toString(2)].reverse().join('') ? ' (obrnutim redom)' : ''}.`, `${g} in binary is ${g.toString(2)}, it printed ${m[1]}${m[1] === [...g.toString(2)].reverse().join('') ? ' (reversed)' : ''}.`));
      return p;
    } })),
  },
  D1: {
    uses: [{ re: /\bvoid\s+zamijeni\s*\(\s*int\s*\*\s*\w+\s*,\s*int\s*\*\s*\w+\s*\)/, bad: p1Bad('Nedostaje funkcija void zamijeni(int* a, int* b).', 'The function void zamijeni(int* a, int* b) is missing.') }],
    tests: [[3, 8], [-1, 5], [7, 7]].map(([x, y]) => ({ stdin: `${x} ${y}\n`, show: `${x} ${y}`, check: (r) => {
      const o = p1N(r.out);
      const gx = /\bx\s*=\s*(-?\d+)/.exec(o), gy = /\by\s*=\s*(-?\d+)/.exec(o);
      if (!gx || !gy) return [p1Bad('Ne vidim "x = ..., y = ...".', 'I don\'t see "x = ..., y = ...".')];
      if (Number(gx[1]) !== y || Number(gy[1]) !== x) return [p1Bad(`Poslije zamjene treba x = ${y}, y = ${x}, a ispisano je x = ${gx[1]}, y = ${gy[1]}.${Number(gx[1]) === Number(gy[1]) && x !== y ? ' Treba ti pomoćna varijabla (temp).' : ''}`, `After swapping it should be x = ${y}, y = ${x}, it printed x = ${gx[1]}, y = ${gy[1]}.${Number(gx[1]) === Number(gy[1]) && x !== y ? ' You need a helper variable (temp).' : ''}`)];
      return [];
    } })),
  },
  D2: {
    noBrackets: true,
    tests: [[1, 2, 3, 4, 5], [-3, -7, -1, -9, -2], [10, 40, 20, 50, 30]].map((a) => ({ stdin: `${a.join(' ')}\n`, show: a.join(' '), check: (r) => {
      const p = [];
      const s = p1After(r.out, ['suma', 'sum']), m = p1After(r.out, ['najveci', 'largest', 'max']);
      const sum = a.reduce((x, y) => x + y, 0), max = Math.max(...a);
      if (s !== sum) p.push(p1Bad(`Suma je ${sum}, a ispisano je ${s ?? 'ništa'}.`, `The sum is ${sum}, it printed ${s ?? 'nothing'}.`));
      if (m !== max) p.push(p1Bad(`Najveći je ${max}, a ispisano je ${m ?? 'ništa'}.${m === 0 && max < 0 ? ' Ne kreći od najveci = 0: kreni od prvog elementa, *niz.' : ''}`, `The largest is ${max}, it printed ${m ?? 'nothing'}.${m === 0 && max < 0 ? " Don't start from largest = 0: start from the first element, *niz." : ''}`));
      return p;
    } })),
  },
  D3: {
    noBrackets: true,
    leaks: true,
    uses: [{ re: /\bnew\b/, bad: p1Bad('Niz se pravi sa new.', 'The array is made with new.') }, { re: /\bdelete\s*\[\s*\]/, bad: p1Bad('Niz se briše sa delete[].', 'The array is deleted with delete[].') }],
    tests: [[3, [0, 9, 4]], [4, [1, 1, 1, 1]], [1, [6]]].map(([n, raw]) => ({ stdin: `${n}\n`, rand: raw, show: `${n}`, check: (r) => {
      const p = [];
      const vals = raw.map((x) => (x % 10) + 1);
      const avg = vals.reduce((a, b) => a + b, 0) / n;
      const ls = r.out.split('\n');
      const pi = ls.findIndex((x) => /prosjek|average/i.test(p1N(x)));
      const nums = p1Ints(ls.slice(0, pi < 0 ? ls.length : pi).join('\n'));
      if (!p1Sub(nums, vals)) p.push(p1Bad(`Kad rand() vrati ${raw.join(', ')}, niz treba biti ${vals.join(' ')} (rand() % 10 + 1), a ispisano je ${nums.join(' ') || 'ništa'}.`, `When rand() returns ${raw.join(', ')}, the array should be ${vals.join(' ')} (rand() % 10 + 1), it printed ${nums.join(' ') || 'nothing'}.`));
      const a = p1After(r.out, ['prosjek', 'average'], true);
      if (!p1Near(a, avg)) p.push(p1Bad(`Prosjek je ${+avg.toFixed(2)}, a ispisano je ${a ?? 'ništa'}.${a === Math.trunc(avg) ? ' To je cjelobrojno dijeljenje: podijeli kao float, npr. (float)suma / n.' : ''}`, `The average is ${+avg.toFixed(2)}, it printed ${a ?? 'nothing'}.${a === Math.trunc(avg) ? ' That is whole-number division: divide as a float, e.g. (float)sum / n.' : ''}`));
      return p;
    } })),
  },
  D4: {
    noBrackets: true,
    leaks: true,
    uses: [{ re: /\bgetline\s*\(/, bad: p1Bad('Ime s razmakom se učitava sa cin.getline.', 'A name with a space is read with cin.getline.') }],
    tests: ['Ana Maric', 'Mehmed Mesa Selimovic', 'X'].map((name) => ({ stdin: `${name}\n`, show: name, check: (r) => {
      const p = [];
      // the last "Ime: ..." (a prompt like "Unesi ime i prezime: " has no "Ime:" of its own, prezime isn't ime)
      const m = [...r.out.replace(/\r/g, '').matchAll(/\b(?:ime|name)\s*:[ \t]*([^\n]*)/gi)].pop();
      const got = m ? m[1].trim() : null;
      if (got !== name) p.push(p1Bad(`Treba ispisati "Ime: ${name}", a ispisano je ${got == null ? 'ništa' : `"Ime: ${got}"`}.${got && name.startsWith(got) ? ' Učitan je samo dio do razmaka: koristi cin.getline(temp, 100).' : ''}`, `It should print "Ime: ${name}", it printed ${got == null ? 'nothing' : `"Ime: ${got}"`}.${got && name.startsWith(got) ? ' Only the part up to the space was read: use cin.getline(temp, 100).' : ''}`));
      const d = p1After(r.out, ['duzina', 'length']);
      if (d !== name.length) p.push(p1Bad(`Dužina je ${name.length}, a ispisano je ${d ?? 'ništa'}.`, `The length is ${name.length}, it printed ${d ?? 'nothing'}.`));
      return p;
    } })),
  },
  D5: {
    uses: [{ re: /\bstrcmp\s*\(/, bad: p1Bad('Tekstove poredi sa strcmp.', 'Compare the texts with strcmp.') }],
    tests: [[['Pizza', 'Fast Food'], 1, 'fast food'], [['Tradicionalna'], 0, 'tradicionalna'], [['Burek', 'Pita', 'Tjestenina'], 2, 'tjestenina']].map(([ins, wrong, cat]) => ({ stdin: `${ins.join('\n')}\n`, show: ins.join(' / '), check: (r) => {
      const p = [];
      const o = p1N(r.out);
      const w = (o.match(/pogresn|wrong|invalid/g) || []).length;
      if (w !== wrong) p.push(p1Bad(`Za unos ${ins.join(' / ')} poruka "Pogresna kategorija!" treba se pojaviti ${wrong} put(a), a pojavila se ${w}.${ins.includes('Fast Food') && w > wrong ? ' "Fast Food" ima razmak: učitavaj sa cin.getline, ne sa cin >>.' : ''}`, `For the input ${ins.join(' / ')} the message "Pogresna kategorija!" should show ${wrong} time(s), it showed ${w}.${ins.includes('Fast Food') && w > wrong ? ' "Fast Food" has a space: read it with cin.getline, not cin >>.' : ''}`));
      if (!new RegExp(`kategorija\\s*:\\s*${cat}|category\\s*:\\s*${cat}`).test(o)) p.push(p1Bad(`Na kraju treba "Kategorija: ${ins.at(-1)}".`, `At the end it should print "Kategorija: ${ins.at(-1)}".`));
      return p;
    } })),
  },
  D6: {
    leaks: true,
    uses: [
      { re: /\bstruct\s+Knjiga\b/, bad: p1Bad('Nedostaje struct Knjiga.', 'struct Knjiga is missing.') },
      { re: /\bvoid\s+(?:Knjiga\s*::\s*)?unos\s*\(\s*\)/, bad: p1Bad('Knjiga treba funkciju članicu void unos().', 'Knjiga needs the member function void unos().') },
      { re: /\bvoid\s+(?:Knjiga\s*::\s*)?ispis\s*\(\s*\)/, bad: p1Bad('Knjiga treba funkciju članicu void ispis().', 'Knjiga needs the member function void ispis().') },
      { re: /\bvoid\s+(?:Knjiga\s*::\s*)?dealokacija\s*\(\s*\)/, bad: p1Bad('Knjiga treba funkciju članicu void dealokacija().', 'Knjiga needs the member function void dealokacija().') },
    ],
    tests: [['Na Drini cuprija', 1945], ['Dervis i smrt', 1966]].map(([t, y]) => ({ stdin: `${t}\n${y}\n`, show: `${t} / ${y}`, check: (r) => {
      const p = [];
      const o = p1N(r.out);
      if (!o.includes(p1N(t))) p.push(p1Bad(`Ne vidim naslov "${t}" u ispisu.`, `I don't see the title "${t}" in the output.`));
      if (p1After(r.out, ['godina', 'year']) !== y) p.push(p1Bad(`Ne vidim "Godina: ${y}".`, `I don't see "Godina: ${y}".`));
      return p;
    } })),
  },
  D7: {
    noBrackets: true,
    leaks: true,
    uses: [{ re: /\bnew\s+Knjiga\s*\[/, bad: p1Bad('Niz knjiga se pravi sa new Knjiga[n].', 'The array of books is made with new Knjiga[n].') }],
    tests: [[['Tvrdjava', 1970], ['Prokleta avlija', 1954]], [['Ostrvo', 1991]]].map((books) => ({ stdin: `${books.length}\n${books.map(([t, y]) => `${t}\n${y}\n`).join('')}`, show: books.map(([t, y]) => `${t} (${y})`).join(', '), check: (r) => {
      const p = [];
      const o = p1N(r.out);
      for (const [t, y] of books) {
        if (!o.includes(p1N(t))) p.push(p1Bad(`Ne vidim naslov "${t}".${t === books[0][0] ? ' Ako prvi naslov ispadne prazan: poslije cin >> n dodaj cin.ignore().' : ''}`, `I don't see the title "${t}".${t === books[0][0] ? ' If the first title comes out empty: add cin.ignore() after cin >> n.' : ''}`));
        if (!o.includes(String(y))) p.push(p1Bad(`Ne vidim godinu ${y}.`, `I don't see the year ${y}.`));
      }
      return p;
    } })),
  },
  D8: {
    noBrackets: true,
    leaks: true,
    uses: [{ re: /\bint\s*\*\s*\*/, bad: p1Bad('Matrica je int** (pokazivač na pokazivače).', 'The matrix is an int** (a pointer to pointers).') }],
    tests: [[2, 3, [0, 1, 2, 3, 4, 5]], [1, 1, [9]], [3, 2, [9, 9, 0, 0, 4, 4]]].map(([rows, cols, raw]) => ({ stdin: `${rows} ${cols}\n`, rand: raw, show: `${rows} ${cols}`, check: (r) => {
      const p = [];
      const vals = raw.map((x) => (x % 10) + 1);
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      const ls = r.out.split('\n');
      const pi = ls.findIndex((x) => /prosjek|average/i.test(p1N(x)));
      const nums = p1Ints(ls.slice(0, pi < 0 ? ls.length : pi).join('\n'));
      if (!p1Sub(nums, vals)) p.push(p1Bad(`Matrica ${rows}×${cols} treba biti ${vals.join(' ')} (red po red), a ispisano je ${nums.join(' ') || 'ništa'}.`, `The ${rows}×${cols} matrix should be ${vals.join(' ')} (row by row), it printed ${nums.join(' ') || 'nothing'}.`));
      const a = p1After(r.out, ['prosjek', 'average'], true);
      if (!p1Near(a, avg)) p.push(p1Bad(`Prosjek je ${+avg.toFixed(2)}, a ispisano je ${a ?? 'ništa'}.`, `The average is ${+avg.toFixed(2)}, it printed ${a ?? 'nothing'}.`));
      return p;
    } })),
  },
  D9: {
    noBrackets: true,
    leaks: true,
    uses: [{ re: /\bfloat\s*\*\s*prosjeciRedova\s*\(\s*int\s*\*\s*\*/, bad: p1Bad('Nedostaje funkcija float* prosjeciRedova(int** m, int r, int k).', 'The function float* prosjeciRedova(int** m, int r, int k) is missing.') }],
    tests: [[2, 3, [0, 1, 2, 3, 4, 5]], [3, 2, [9, 9, 0, 0, 4, 4]]].map(([rows, cols, raw]) => ({ stdin: `${rows} ${cols}\n`, rand: raw, show: `${rows} ${cols}`, check: (r) => {
      const vals = raw.map((x) => (x % 10) + 1);
      const want = Array.from({ length: rows }, (_, i) => vals.slice(i * cols, i * cols + cols).reduce((a, b) => a + b, 0) / cols);
      const o = p1N(r.out);
      const got = [...o.matchAll(/(?:prosjek\s+reda|row\s+average|average\s+of\s+row)\s*\d+\s*:?\s*(-?\d+(?:[.,]\d+)?)/g)].map((m) => Number(m[1].replace(',', '.')));
      if (got.length !== rows || got.some((g, i) => !p1Near(g, want[i]))) return [p1Bad(`Prosjeci redova trebaju biti ${want.map((x) => +x.toFixed(2)).join(', ')} (u obliku "Prosjek reda 1: 2"), a ispisano je ${got.join(', ') || 'ništa'}.`, `The row averages should be ${want.map((x) => +x.toFixed(2)).join(', ')} (as "Prosjek reda 1: 2"), it printed ${got.join(', ') || 'nothing'}.`)];
      return [];
    } })),
  },
  D10: {
    noBrackets: true,
    leaks: true,
    uses: [
      { re: /\bstruct\s+Jelo\b/, bad: p1Bad('Nedostaje struct Jelo.', 'struct Jelo is missing.') },
      { re: /\bfloat\s*\*\s*getAverageByCategory\s*\(\s*Jelo\s*\*/, bad: p1Bad('Nedostaje globalna funkcija float* getAverageByCategory(Jelo* niz, int velNiza).', 'The global function float* getAverageByCategory(Jelo* niz, int velNiza) is missing.') },
      { re: /\bvoid\s+(?:Jelo\s*::\s*)?unos\s*\(/, bad: p1Bad('Jelo treba funkciju članicu unos.', 'Jelo needs the member function unos.') },
      { re: /\bvoid\s+(?:Jelo\s*::\s*)?ispis\s*\(/, bad: p1Bad('Jelo treba funkciju članicu ispis.', 'Jelo needs the member function ispis.') },
      { re: /\bvoid\s+(?:Jelo\s*::\s*)?dealokacija\s*\(/, bad: p1Bad('Jelo treba funkciju članicu dealokacija.', 'Jelo needs the member function dealokacija.') },
      { re: /\brand\s*\(/, bad: p1Bad('Ocjene moraju biti random (rand()).', 'The grades have to be random (rand()).') },
    ],
    tests: [
      { stdin: '2\nCevapi\nPizza\nTradicionalna\nHaso\n2\n3\nSpageti\nTjestenina\nMario\n1\n2\n', rand: [4, 5, 6, 7, 8, 9, 0, 1], show: 'Cevapi (Pizza → Tradicionalna) 2×3, Spageti (Tjestenina) 1×2', want: { tjestenina: 1.5, tradicionalna: 7.5, 'fast food': 0 } },
      { stdin: '1\nBurger\nFast Food\nAmir\n1\n1\n', rand: [9], show: 'Burger (Fast Food) 1×1', want: { tjestenina: 0, tradicionalna: 0, 'fast food': 10 } },
    ].map((t) => ({ ...t, check: (r) => {
      const p = [];
      const o = p1N(r.out);
      for (const [cat, v] of Object.entries(t.want)) {
        const at = o.lastIndexOf(cat);
        const m = at >= 0 && /^[^\d\n-]{0,40}(-?\d+(?:[.,]\d+)?|-?nan|-?inf)/.exec(o.slice(at + cat.length));
        if (!m) { p.push(p1Bad(`Ne vidim prosjek za kategoriju "${cat}" (npr. "${cat}: ${v}").`, `I don't see the average for "${cat}" (e.g. "${cat}: ${v}").`)); continue; }
        if (/nan|inf/.test(m[1])) { p.push(p1Bad(`Prosjek za "${cat}" je ${m[1]}: dijeljenje nulom kad kategorija nema jela. Tada prosjek treba biti 0.`, `The average for "${cat}" is ${m[1]}: a division by zero when the category has no dishes. Then the average should be 0.`)); continue; }
        if (!p1Near(Number(m[1].replace(',', '.')), v)) p.push(p1Bad(`Prosjek za "${cat}" treba biti ${v}, a ispisano je ${m[1]}.`, `The average for "${cat}" should be ${v}, it printed ${m[1]}.`));
      }
      return p;
    } })),
  },
};

const P1_EXIT = (code, signal) => {
  const c = code >>> 0;
  return VS_EXIT[signal || c] || p1Bad(`Program se srušio (kod ${code}).`, `The program crashed (code ${code}).`);
};
// runs the checks of the level that's open in the compiler
async function p1Check() {
  const l = p1Cur();
  if (!l || P1.busy) return;
  const spec = P1_CHECKS[l.id] || { tests: [{}] };
  P1.busy = true;
  vsPanel('task');
  p1Task();
  await vsSave();
  const code = VS.ed.value;
  const rows = [];
  const add = (kind, msg, extra) => rows.push({ kind, msg, extra });
  // the rules for the code itself
  if (spec.noBrackets) {
    const bad = p1Brackets(code);
    if (bad.length) add('bad', p1Bad(`Uglaste zagrade su zabranjene (red ${bad.join(', ')}). Umjesto niz[i] piši *(niz + i), umjesto m[i][j] piši *(*(m + i) + j). Dozvoljene su samo u deklaraciji (char ime[40]), u new int[n] i u delete[].`, `Square brackets are forbidden (line ${bad.join(', ')}). Instead of arr[i] write *(arr + i), instead of m[i][j] write *(*(m + i) + j). They're only allowed in a declaration (char name[40]), in new int[n] and in delete[].`));
  }
  if (spec.recursive) {
    const rec = p1Recursive(code);
    const need = spec.recursive === true ? null : [].concat(spec.recursive);
    if (need) {
      for (const f of need) if (!rec.includes(f)) add('bad', p1Bad(`Funkcija ${f} mora biti rekurzivna (pozivati samu sebe).`, `The function ${f} has to be recursive (call itself).`));
    } else if (!rec.length) add('bad', p1Bad('Zadatak traži rekurzivnu funkciju (koja poziva samu sebe), a nema je.', 'The task requires a recursive function (one that calls itself), there is none.'));
  }
  if (spec.noLoops && p1Has(code, /\b(for|while)\s*\(|\bdo\s*\{/)) add('bad', p1Bad('U ovoj lekciji nema petlji: neka rekurzija radi ponavljanje.', 'No loops in this lesson: let the recursion do the repeating.'));
  for (const u of spec.uses || []) if (!p1Has(code, u.re)) add('bad', u.bad);
  const note = spec.note?.(code);
  const tests = spec.tests || [{}];
  const r = await vsApi('POST', '/api/cpp/test', { code, name: VS.file?.name, cases: tests.map((t) => ({ stdin: t.stdin || '', rand: t.rand })) });
  P1.busy = false;
  if (r.novs) {
    vsNoVS(r);
    add('bad', p1Bad('Nema C++ kompajlera na ovom računaru (konzola kaže kako se instalira).', 'There is no C++ compiler on this PC (the console says how to install one).'));
  } else if (!r.ok) {
    vsSetDiags(r.diags);
    if ((r.diags || []).some((d) => d.kind === 'error')) {
      vsPanel('err');
      add('bad', p1Bad('Program se ne može kompajlirati. Greške su u ERROR LIST ispod koda.', "The program doesn't compile. The errors are in the ERROR LIST under the code."));
    } else add('bad', p1Bad(`Provjera nije uspjela: ${r.why || 'greška'}`, `The check didn't work: ${r.why || 'error'}`));
  } else {
    vsSetDiags(r.diags);
    r.results.forEach((res, i) => {
      const t = tests[i];
      let probs = [];
      if (res.timeout) probs.push(p1Bad('Program se nije završio za 4 sekunde: beskonačna petlja, ili čeka unos koji ne dolazi.', "The program didn't finish within 4 seconds: an endless loop, or it waits for input that never comes."));
      else if (res.flood) probs.push(p1Bad('Program ispisuje bez kraja: beskonačna petlja.', 'The program prints without end: an endless loop.'));
      else if (res.code !== 0) probs.push(P1_EXIT(res.code, res.signal));
      else {
        try {
          probs = t.check ? t.check(res) : [];
        } catch (e) {
          probs = [p1Bad(`Provjera se zbunila: ${e.message}`, `The check got confused: ${e.message}`)];
        }
        if (spec.leaks && res.leaks) probs.push(p1Bad(`Curenje memorije: ${res.leaks.bytes} B (${res.leaks.blocks} ${res.leaks.blocks === 1 ? 'blok' : 'bloka'}) je napravljeno sa new, a nikad obrisano sa delete. Za svaki new treba delete (za niz delete[]).`, `Memory leak: ${res.leaks.bytes} B (${plural(res.leaks.blocks, 'block')}) made with new and never deleted. Every new needs a delete (delete[] for an array).`));
      }
      const label = t.show ? `${p1W('input')}: ${t.show}` : tests.length > 1 ? `${i + 1}` : '';
      const extra = { stdin: t.stdin, out: res.out, err: res.err };
      if (!probs.length) add('ok', label ? { bs: `${label}: u redu.`, en: `${label}: fine.` } : { bs: 'Ispis je u redu.', en: 'The output is right.' }, extra);
      else probs.forEach((pr, k) => add('bad', { bs: `${label ? `${label}: ` : ''}${pr.bs}`, en: `${label ? `${label}: ` : ''}${pr.en}` }, k === 0 ? extra : null));
    });
    if (spec.all) for (const pr of spec.all(r.results)) add('bad', pr);
  }
  if (note) add('info', note);
  const pass = rows.length && !rows.some((x) => x.kind === 'bad');
  P1.res[l.id] = { rows, pass, at: Date.now() };
  if (pass) p1Mark(l.id);
  if (p1Cur() === l) p1Task();
}
function p1ResHtml(res, l) {
  const out = res.rows.map((r) => `<div class="row ${r.kind}"><span class="m">${r.kind === 'ok' ? '✓' : r.kind === 'bad' ? '✖' : '·'}</span><span>${esc(p1T(r.msg))}</span></div>`
    + (r.extra && r.kind === 'bad' ? `<details><summary>${p1W('output')}</summary>${r.extra.stdin ? `<div>${p1W('input')}:</div><pre class="p1code out">${esc(r.extra.stdin)}</pre>` : ''}<pre class="p1code out">${esc((r.extra.out || '') + (r.extra.err ? `\n${r.extra.err}` : '')) || p1W('nothing')}</pre></details>` : '')).join('');
  const more = l !== P1.data.lessons.at(-1);
  return (res.pass ? `<div class="p1win"><span>✓ ${l.exam ? p1W('okExam') : p1W('ok')}</span>${more ? `<button class="p1go" data-p1="on">${p1W('next')} ▸</button>` : `<button class="p1go" data-p1="map">${p1W('levels')} ▸</button>`}</div>` : '') + out;
}

// what ASK sends to the AI: the lesson, the task, your code and what the check said. it asks for help, not the answer
function p1Question(l) {
  const bs = p1Lang() === 'bs';
  if (p1Cur() !== l) {
    return bs
      ? `Učim C++ za ispit iz Programiranja 1 (u Visual Studiju). Čitam lekciju "${l.id}: ${p1T(l.title)}".\n\nU njoj piše:\n${p1Plain(p1T(l.learn))}\n\nZadatak:\n${p1Plain(p1T(l.task))}\n\nObjasni mi ovo jednostavnije, s jednim malim primjerom, ali nemoj riješiti zadatak umjesto mene. Odgovaraj na bosanskom.`
      : `I'm learning C++ for a Programming 1 exam (in Visual Studio). I'm reading the lesson "${l.id}: ${p1T(l.title)}".\n\nIt says:\n${p1Plain(p1T(l.learn))}\n\nThe task:\n${p1Plain(p1T(l.task))}\n\nExplain this to me in a simpler way with one small example, but don't solve the task for me.`;
  }
  const res = P1.res[l.id];
  const errs = VS.diags.filter((d) => d.kind === 'error');
  let q = bs
    ? `Učim C++ za ispit iz Programiranja 1 (u Visual Studiju). Radim lekciju "${l.id}: ${p1T(l.title)}".\n\nZadatak:\n${p1Plain(p1T(l.task))}\n\nMoj kod:\n\`\`\`cpp\n${VS.ed.value.trimEnd()}\n\`\`\`\n`
    : `I'm learning C++ for a Programming 1 exam (in Visual Studio). I'm on the lesson "${l.id}: ${p1T(l.title)}".\n\nThe task:\n${p1Plain(p1T(l.task))}\n\nMy code:\n\`\`\`cpp\n${VS.ed.value.trimEnd()}\n\`\`\`\n`;
  if (errs.length) q += `\n${bs ? 'Visual Studio javlja greške' : 'Visual Studio reports these errors'}:\n${errs.map((d) => `- ${d.line ? `${bs ? 'red' : 'line'} ${d.line}: ` : ''}${d.code}: ${d.msg}`).join('\n')}\n`;
  else if (res && !res.pass) q += `\n${bs ? 'Provjera kaže' : 'The checker says'}:\n${res.rows.filter((r) => r.kind === 'bad').map((r) => `- ${p1T(r.msg)}`).join('\n')}\n`;
  q += bs
    ? '\nObjasni mi šta ne valja i daj mi savjet kako da to sam(a) popravim, ali mi nemoj napisati cijelo rješenje. Odgovaraj na bosanskom.'
    : "\nExplain what's wrong and give me a hint so I can fix it myself, but please don't write the whole solution for me.";
  return q;
}

// clicking PROGRAMMING 1 in the menu while you're already there goes back to the path
let p1Before = null;
document.addEventListener('view', (e) => {
  const again = p1Before === 'course';
  p1Before = e.detail;
  if (e.detail !== 'course') return;
  if (again) P1.page = 'map';
  p1Show();
});
p1Load().then(p1Count).catch(() => {});
// the course can be there before your profile is: counted again once the app opens its first screen
document.addEventListener('view', p1Count, { once: true });
