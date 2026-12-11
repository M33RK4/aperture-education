// ===== the TEST SIMULATOR at the end of PROGRAMMING 1 (personalized) =====
// opens once every level of the course is done. a test is four tasks like the ones in the course, two hours on the
// clock, and four empty files: no starter code, no hints, no solutions, no suggestions while you type and no AI. the
// compiler (vstudio.js) is the test room then: the tasks are tabs at the top, SUBMIT marks one as done (you can always
// come back to it) and FINISH grades all four the way they are at that moment. so does the clock when it runs out, also
// when the app was closed. every task has a list of things that earn points (EX_CHECKS), each one gets checked by
// building the program and running it with set input and set rand() numbers, like CHECK does in the course.
// the words and the model solutions live in exams.txt: another test is another # TRACK there plus its checks here
const EX = { data: null, id: null, res: null, open: {}, busy: false, at: 0, fail: null, timer: null, told: 0 };
const EX_HOURS = 2;
// 55% is a pass. below that it's a 5
const EX_GRADES = [[95, 10], [85, 9], [75, 8], [65, 7], [55, 6], [0, 5]];
const exGradeOf = (pct) => EX_GRADES.find(([from]) => pct >= from)[1];
const EXW = {
  bs: {
    sim: 'SIMULATOR ISPITA', blurb: 'Pravi ispit: 4 nova zadatka, 2 sata, prazni fajlovi i nikakva pomoć.', test: 'TEST', tasks: 'ZADATKA', hours: 'SATA', task: 'ZADATAK', points: 'bodova',
    start: 'ZAPOČNI TEST ▸', again: 'PROBAJ PONOVO ▸', back: 'NAZAD NA TEST ▸', finish: 'ZAVRŠI TEST', submit: 'PREDAJ ZADATAK', submitted: 'PREDATO', notYet: 'NIJE PREDATO', best: 'NAJBOLJE', grade: 'OCJENA', fail: 'PAO', pass: 'POLOŽENO', failed: 'NIJE POLOŽENO',
    locked: (n, all) => `OTVARA SE KAD ZAVRŠIŠ SVE NIVOE (${n}/${all})`, lockedLong: (n, all) => `Test se otvara kad završiš sve nivoe kursa. Sada je gotovo ${n} od ${all}. Nivoe koje već znaš možeš označiti kvadratićem pored njih.`,
    rules: 'KAKO IDE TEST', gradesT: 'OCJENE', before: 'DOSADAŠNJI TESTOVI',
    list: [
      'Dobiješ **4 zadatka** slična onima iz kursa, ali ne ista. Zajedno nose 100 bodova.',
      'Imaš **2 sata**. Sat ide i kad zatvoriš aplikaciju, a kad vrijeme istekne, test se sam završi i ocijeni.',
      'Svaki zadatak počinje od **potpuno praznog fajla**: `#include`, `main` i sve ostalo pišeš sam(a).',
      '**Nema pomoći**: nema savjeta, rješenja ni provjere, editor ne predlaže kod, a vodič, tvoji fajlovi i AI su zatvoreni. Greške u kodu se i dalje vide, kao u Visual Studiju, i program možeš pokretati koliko hoćeš.',
      '**PREDAJ ZADATAK** znači da si gotov(a) s njim. I dalje mu se možeš vratiti i mijenjati ga, sve dok ne klikneš **ZAVRŠI TEST**.',
      'Ocjenjuje se kod kakav je na kraju, i za zadatke koje nisi predao(la). Bodovi se dobijaju po dijelovima, ali zadatak koji se **ne može kompajlirati nosi 0 bodova**.',
    ],
    startQ: 'Test traje 2 sata i sat se ne može zaustaviti. Vodič, tvoji fajlovi i AI su zatvoreni dok ne završiš. Spreman(na)?',
    finQ: (left) => `${left ? `Još nisi predao(la): ${left}. Ocjenjuje se ono što je sada napisano. ` : ''}Završiti test i ocijeniti ga? Poslije ovoga nema više izmjena.`,
    badQ: (n) => `Ovaj zadatak se trenutno ne može kompajlirati (greške: ${n}), a takav nosi 0 bodova. Predati ga ipak? Možeš mu se vratiti.`,
    emptyQ: 'Ovaj zadatak je još prazan, a prazan nosi 0 bodova. Predati ga ipak? Možeš mu se vratiti.',
    allIn: '> SVA 4 ZADATKA SU PREDATA. PREGLEDAJ IH ILI ZAVRŠI TEST.', inOne: (k) => `> ZADATAK ${k} JE PREDAT.`,
    running: 'TEST JE U TOKU', runText: 'Vodič je zatvoren dok traje test.', left: 'PREOSTALO', leftMin: (m) => `> JOŠ ${m} MINUTA DO KRAJA TESTA.`,
    noAi: '> NEMA AI-a DOK TRAJE TEST.', timeUp: '> VRIJEME JE ISTEKLO. TEST SE OCJENJUJE.', graded: (p, g) => `> TEST JE OCIJENJEN: ${p}% // OCJENA ${g}. REZULTAT JE U PROGRAMMING 1.`,
    grading: 'OCJENJUJEM…', gradingText: (k) => `Zadatak ${k} od 4: program se kompajlira i pokreće s različitim unosima.`,
    noGrade: 'TEST NIJE OCIJENJEN', noGradeText: 'Tvoj kod je sačuvan. Riješi ovo pa probaj ponovo:', retry: 'OCIJENI PONOVO ▸',
    used: 'vrijeme', late: 'vrijeme je isteklo', yours: 'TVOJ KOD', yoursHide: 'SAKRIJ SVOJ KOD', sol: 'RJEŠENJE', solHide: 'SAKRIJ RJEŠENJE', emptyFile: '(prazan fajl)', gone: '(fajl više ne postoji)', list2: 'NAZAD NA TEST',
    of: 'od', below: 'ispod 55%', none: 'nije testirano',
  },
  en: {
    sim: 'TEST SIMULATOR', blurb: 'A real exam: 4 new tasks, 2 hours, empty files and no help at all.', test: 'TEST', tasks: 'TASKS', hours: 'HOURS', task: 'TASK', points: 'points',
    start: 'START THE TEST ▸', again: 'TRY AGAIN ▸', back: 'BACK TO THE TEST ▸', finish: 'FINISH TEST', submit: 'SUBMIT TASK', submitted: 'SUBMITTED', notYet: 'NOT SUBMITTED', best: 'BEST', grade: 'GRADE', fail: 'FAIL', pass: 'PASSED', failed: 'NOT PASSED',
    locked: (n, all) => `OPENS WHEN EVERY LEVEL IS DONE (${n}/${all})`, lockedLong: (n, all) => `The test opens once every level of the course is done. Right now it's ${n} of ${all}. Levels you already know can be checked off with the little box next to them.`,
    rules: 'HOW THE TEST WORKS', gradesT: 'GRADES', before: 'YOUR TESTS SO FAR',
    list: [
      'You get **4 tasks** like the ones in the course, but not the same. Together they\'re worth 100 points.',
      'You have **2 hours**. The clock keeps going when you close the app, and when the time is up the test finishes and gets graded by itself.',
      'Every task starts from a **completely empty file**: you write the `#include` lines, `main` and everything else yourself.',
      '**No help**: no hints, solutions or CHECK, the editor doesn\'t suggest code, and the guide, your own files and the AI are closed. Mistakes in the code still show, like in Visual Studio, and you can run your program as often as you like.',
      '**SUBMIT TASK** means you\'re done with it. You can still go back and change it, until you click **FINISH TEST**.',
      'The code gets graded the way it is at the end, also for tasks you didn\'t submit. You earn points for each part that works, but a task that **doesn\'t build gets 0 points**.',
    ],
    startQ: "The test takes 2 hours and the clock can't be paused. The guide, your own files and the AI are closed until you finish. Ready?",
    finQ: (left) => `${left ? `Not submitted yet: ${left}. What's there now gets graded. ` : ''}Finish the test and grade it? After this nothing can be changed any more.`,
    badQ: (n) => `This task doesn't build right now (errors: ${n}), and then it gets 0 points. Submit it anyway? You can come back to it.`,
    emptyQ: 'This task is still empty, and an empty one gets 0 points. Submit it anyway? You can come back to it.',
    allIn: '> ALL 4 TASKS ARE SUBMITTED. LOOK THEM OVER OR FINISH THE TEST.', inOne: (k) => `> TASK ${k} IS SUBMITTED.`,
    running: 'THE TEST IS RUNNING', runText: 'The guide is closed during the test.', left: 'TIME LEFT', leftMin: (m) => `> ${m} MINUTES LEFT IN THE TEST.`,
    noAi: '> NO AI DURING THE TEST.', timeUp: '> THE TIME IS UP. THE TEST IS BEING GRADED.', graded: (p, g) => `> THE TEST IS GRADED: ${p}% // GRADE ${g}. THE RESULT IS IN PROGRAMMING 1.`,
    grading: 'GRADING…', gradingText: (k) => `Task ${k} of 4: the program gets built and run with different input.`,
    noGrade: "THE TEST ISN'T GRADED YET", noGradeText: 'Your code is saved. Sort this out and try again:', retry: 'GRADE IT AGAIN ▸',
    used: 'time', late: 'the time ran out', yours: 'YOUR CODE', yoursHide: 'HIDE YOUR CODE', sol: 'SOLUTION', solHide: 'HIDE THE SOLUTION', emptyFile: '(an empty file)', gone: "(the file isn't there any more)", list2: 'BACK TO THE TEST',
    of: 'of', below: 'below 55%', none: 'not tested',
  },
};
const exW = (k) => EXW[p1Lang()][k];

async function exLoad() {
  if (EX.data) return EX.data;
  const d = p1Parse(await fetch('exams.txt').then((r) => r.text()));
  for (const l of d.lessons) l.track = l.id.replace(/Z\d+$/, '');
  EX.data = d;
  return d;
}
const exTest = (id) => EX.data?.tracks.find((t) => t.id === id);
const exTasks = (id) => (EX.data?.lessons || []).filter((l) => l.track === id);
// the test that's going on: { id, n (which attempt), start, end, at (the task that's open), sub: { 1: when }, fin }.
// fin: finished, but not graded yet
const exOn = () => !!profile.exam;
const exPast = (id) => (profile.exams || []).filter((x) => x.id === id);
const exFile = (x, k) => `${x.id}-${x.n}-Z${k}.cpp`;
// the task the compiler has open (null outside a test)
const exCur = () => (exOn() && VS.file?.kind === 'exam' ? exTasks(profile.exam.id)[profile.exam.at - 1] || null : null);
function exReady() {
  const all = P1.data?.lessons || [], done = p1Done();
  const n = all.filter((l) => done[l.id]).length;
  return { n, all: all.length, ok: all.length > 0 && n === all.length };
}
const exPts = (l) => EX_CHECKS[l.id].marks.reduce((a, m) => a + m.pts, 0);
const exLeft = () => Math.max(0, profile.exam.end - Date.now());
function exClock(ms) {
  const s = Math.ceil(ms / 1000), p = (v) => String(v).padStart(2, '0');
  return `${Math.floor(s / 3600)}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

// ---- the clock ----
function exTick() {
  clearInterval(EX.timer);
  if (!exOn() || profile.exam.fin) return;
  const tick = () => {
    if (!exOn() || profile.exam.fin) return clearInterval(EX.timer);
    const left = exLeft(), min = Math.ceil(left / 60000);
    for (const el of $$('.exclock')) {
      el.textContent = exClock(left);
      el.classList.toggle('low', min <= 10);
    }
    const tell = [5, 10, 30].find((m) => min <= m);
    if (tell && min === tell && EX.told !== tell) toast(exW('leftMin')(tell));
    if (tell) EX.told = tell;
    if (left <= 0) exFinish(true);
  };
  EX.timer = setInterval(tick, 1000);
  tick();
}

// ---- the end of the path in the guide: one platform per test ----
function exMap() {
  if (!EX.data) return '';
  const { n, all, ok } = exReady();
  const nodes = EX.data.tracks.map((t, i) => {
    const past = exPast(t.id), best = past.reduce((a, x) => (!a || x.pct > a.pct ? x : a), null);
    const open = ok || past.length;
    const state = best ? (best.grade > 5 ? 'done' : 'known') : open ? 'now' : 'ahead';
    const say = best ? `${exW('best')}: ${best.pct}% // ${exW('grade')} ${best.grade}` : open ? `4 ${exW('tasks')} // ${EX_HOURS} ${exW('hours')}` : exW('locked')(n, all);
    return `<button class="p1node exam ext ${state}" data-ex="page" data-id="${t.id}" style="left:50%;top:${70 + i * 150}px" aria-label="${esc(p1T(t.name))}">${P1_HEX}<span class="no">${best ? best.grade : open ? '?' : '🔒&#xFE0E;'}</span>${state === 'now' ? `<span class="p1bub">${p1W('start')}</span>` : ''}</button>`
      + `<button class="p1lab r exam ${state}" data-ex="page" data-id="${t.id}" style="--x:0px;top:${70 + i * 150}px;max-width:300px"><small>${say}</small>${esc(p1T(t.name))}</button>`;
  }).join('');
  return `<section class="p1ch" data-t="TEST"><div class="p1div"><span>${exW('test')}</span></div><div class="p1chh"><b>${exW('sim')}</b><span>${exW('blurb')}</span></div>`
    + `<div class="p1way" style="height:${150 * EX.data.tracks.length + 20}px">${nodes}</div></section>`;
}
// what the map has to be drawn again for
const exKey = () => [!!EX.data, (profile.exams || []).length].join();
function exJump(on) {
  const { n, all, ok } = exReady();
  const best = Math.max(0, ...(profile.exams || []).map((x) => x.grade));
  return `<button class="p1j test${on ? ' on' : ''}${best > 5 ? ' done' : ''}" data-jump="TEST" title="${esc(exW('sim'))}"><b>${exW('test')}</b><span>${best > 5 ? `✓ ${best}` : ok ? '▸' : `${n}/${all}`}</span></button>`;
}
const exMapHead = () => `<div class="p1hl"><div class="sm">${p1W('course')} <i>›</i> 100 ${exW('points')} <i>›</i> ${EX_HOURS} ${exW('hours')}</div><div class="big">${exW('sim')}</div></div>`;

// ---- the page of a test: how it goes, that it's running, that it's being graded, or what came out ----
function exOpenPage(id, res = null) {
  EX.id = id;
  EX.res = res;
  EX.open = {};
  P1.page = 'exam';
  if (view !== 'course') showView('course');
  else p1Show();
  $('#p1Page').scrollTop = 0;
}
const exHead = (id, big, right = '', back = true) => p1Head(`${back ? `<button class="cmd p1back" data-ex="map">◂ ${p1W('levels')}</button>` : ''}`
  + `<div class="p1hl"><div class="sm">${exW('sim')} <i>›</i> ${esc(p1T(exTest(id).name))}</div><div class="big">${big}</div></div>${right}`);
function exPage() {
  const x = profile.exam;
  if (x) EX.id = x.id;
  const t = exTest(EX.id) || EX.data.tracks[0], box = $('#p1Page');
  if (x && !x.fin) {
    exHead(t.id, exW('running'), `<button class="p1go" data-ex="room">${exW('back')}</button>`, false);
    box.innerHTML = `<div class="p1text p1read expage"><p>${exW('runText')}</p><div class="exbig"><span class="exclock">${exClock(exLeft())}</span><small>${exW('left')}</small></div>`
      + `<div class="extasks">${exTasks(t.id).map((l, i) => `<button class="exrow" data-ex="room" data-k="${i + 1}"><b>${i + 1}</b><span>${esc(p1T(l.title))}</span><small>${exPts(l)} ${exW('points')}</small><i class="${x.sub[i + 1] ? 'on' : ''}">${x.sub[i + 1] ? `✓ ${exW('submitted')}` : exW('notYet')}</i></button>`).join('')}</div>`
      + `<div class="p1acts"><button class="p1go" data-ex="room">${exW('back')}</button><button class="cmd" data-ex="finish">[ ${exW('finish')} ]</button></div></div>`;
    return;
  }
  if (x) {
    exHead(t.id, EX.fail ? exW('noGrade') : exW('grading'), '', false);
    box.innerHTML = `<div class="p1text p1read expage">${EX.fail ? `<p>${exW('noGradeText')}</p><div class="p1tip warn">${esc(p1T(EX.fail))}</div><div class="p1acts"><button class="p1go" data-ex="regrade">${exW('retry')}</button></div>`
      : `<div class="exbig"><span>${EX.at || 1} / 4</span><small>${exW('grading')}</small></div><div class="exbar"><i style="width:${(((EX.at || 1) - 1) / 4) * 100}%"></i></div><p>${exW('gradingText')(EX.at || 1)}</p>`}</div>`;
    return;
  }
  const past = exPast(t.id), res = EX.res != null && past.find((r) => r.n === EX.res);
  if (res) return exResult(t, res);
  const { n, all, ok } = exReady(), open = ok || past.length;
  const go = open ? `<button class="p1go" data-ex="start">${past.length ? exW('again') : exW('start')}</button>` : '';
  exHead(t.id, esc(p1T(t.name)), go);
  box.innerHTML = `<div class="p1text p1read expage">${open ? '' : `<div class="p1tip warn">${esc(exW('lockedLong')(n, all))}</div>`}`
    + `<h4>${exW('rules')}</h4>${p1Md(exW('list').map((s) => `- ${s}`).join('\n'))}`
    + `<h4>${exW('gradesT')}</h4><div class="exgrades">${[...EX_GRADES].reverse().map(([from, g], i, a) => `<div class="${g === 5 ? 'no' : ''}"><b>${g === 5 ? exW('fail') : g}</b><small>${g === 5 ? exW('below') : `${from}–${i === a.length - 1 ? 100 : a[i + 1][0] - 1}%`}</small></div>`).join('')}</div>`
    + `<div class="p1acts">${go}</div>`
    + `${past.length ? `<h4>${exW('before')}</h4><div class="extasks">${[...past].reverse().map((r) => `<button class="exrow" data-ex="result" data-n="${r.n}"><b class="${r.grade > 5 ? 'ok' : 'no'}">${r.grade}</b><span>${new Date(r.start).toLocaleDateString(p1Lang() === 'bs' ? 'bs-Latn-BA' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span><small>${exW('used')} ${exClock(r.used)}</small><i class="${r.grade > 5 ? 'on' : ''}">${r.pct}% // ${r.grade > 5 ? exW('pass') : exW('failed')}</i></button>`).join('')}</div>` : ''}</div>`;
}
function exResult(t, r) {
  const ok = r.grade > 5;
  exHead(t.id, `${r.pct}% // ${ok ? `${exW('grade')} ${r.grade}` : exW('failed')}`, `<button class="cmd p1back" data-ex="page" data-id="${t.id}">[ ${exW('list2')} ]</button><button class="p1go" data-ex="start">${exW('again')}</button>`);
  const tasks = exTasks(t.id);
  $('#p1Page').innerHTML = `<div class="p1text p1read expage"><div class="exscore ${ok ? 'ok' : 'no'}"><b>${r.grade}</b><div><span>${ok ? exW('pass') : exW('failed')}</span><small>${r.got} ${exW('of')} ${r.max} ${exW('points')} // ${r.pct}% // ${exW('used')} ${exClock(r.used)}${r.late ? ` (${exW('late')})` : ''}</small></div></div>`
    + r.tasks.map((x, i) => {
      const l = tasks[i], k = i + 1;
      if (!l) return '';
      const code = EX.open[`code${k}`], sol = EX.open[`sol${k}`];
      return `<div class="p1task exres"><div class="tt"><span>${exW('task')} ${k} // ${esc(p1T(l.title))}</span><b>${x.got} / ${x.max}</b></div>`
        + (x.why ? `<div class="p1res"><div class="row bad"><span class="m">✖</span><span>${esc(p1T(x.why))}</span></div></div>` : '')
        + `<div class="p1res">${x.rows.map((m) => `<div class="row ${m.bad ? 'bad' : 'ok'}"><span class="m">${m.bad ? '✖' : '✓'}</span><span>${esc(p1T(m.name))}${m.bad && m.bad !== true ? `<em>${esc(p1T(m.bad))}</em>` : ''}</span><small>${m.bad ? 0 : m.pts}/${m.pts}</small></div>`).join('')}</div>`
        + `<div class="p1acts"><button class="cmd" data-ex="code" data-k="${k}">[ ${code == null ? exW('yours') : exW('yoursHide')} ]</button><button class="cmd" data-ex="sol" data-k="${k}">[ ${sol ? exW('solHide') : exW('sol')} ]</button></div>`
        + (code != null ? `<div class="vsth">${exW('yours')}</div><pre class="p1code">${code.trim() ? ceHighlight(code.trimEnd()) : esc(code || exW('emptyFile'))}</pre>` : '')
        + (sol ? `<div class="vsth">${exW('sol')}</div><pre class="p1code">${ceHighlight(l.solution.trimEnd())}</pre>` : '') + '</div>';
    }).join('') + '</div>';
}

// ---- the test room: the compiler, with the test's own buttons at the top ----
async function exRoom(k = profile.exam.at) {
  await exLoad();
  const x = profile.exam;
  if (!x) return;
  if (x.fin) return showView('course');
  if (x.at !== k) saveProfile({ exam: { ...x, at: k } });
  const name = exFile(x, k);
  if (VS.file?.kind !== 'exam' || VS.file.name !== name) {
    // a program of the task before doesn't keep running under this one
    await vsStop(true);
    vsClear();
    await vsOpen('exam', name, '');
  }
  vsPanel('task');
  if (view !== 'vs') showView('vs');
  else { vsSide(); VS.ed.focus(); }
}
// the top bar of the compiler: the tasks, the clock, SUBMIT and FINISH instead of the guide, your files and CHECK
function exBar() {
  const l = exCur(), x = profile.exam;
  document.documentElement.classList.toggle('intest', !!l);
  $('#exBar').hidden = $('#exActs').hidden = !l;
  if (!l) return;
  $('#exBar').innerHTML = `<span class="exname">${esc(p1T(exTest(x.id).name).toUpperCase())}</span><span class="exclock" title="${exW('left')}">${exClock(exLeft())}</span><span class="tabsep"></span>`
    + exTasks(x.id).map((t, i) => `<button class="tab${x.at === i + 1 ? ' on' : ''}" data-ex="room" data-k="${i + 1}" title="${esc(p1T(t.title))}${x.sub[i + 1] ? ` // ${exW('submitted')}` : ''}">${exW('task')} ${i + 1}${x.sub[i + 1] ? ' ✓' : ''}</button>`).join('');
  $('#exActs').innerHTML = `<span class="tabsep"></span><button class="tab vsck" data-ex="submit">[ ${x.sub[x.at] ? `✓ ${exW('submitted')}` : exW('submit')} ]</button><button class="tab" data-ex="finish">[ ${exW('finish')} ]</button>`;
}
// the panel under the editor: only the task, on its whole width
function exTaskDraw() {
  const el = $('#vsTask'), l = exCur(), x = profile.exam;
  const same = el.dataset.lesson === l.id, was = $('.vstl', el)?.scrollTop;
  el.dataset.lesson = l.id;
  el.innerHTML = `<div class="vstl p1text exonly"><div class="vsth">${exW('task')} ${x.at} ${exW('of')} 4 // ${exPts(l)} ${exW('points')} // <b>${esc(p1T(l.title))}</b>${x.sub[x.at] ? ` // ✓ ${exW('submitted')}` : ''}<button class="cmd small" data-ex="lang">${p1Lang() === 'bs' ? 'ENGLISH' : 'BOSANSKI'}</button></div>${p1Md(p1T(l.task))}</div>`;
  if (same) $('.vstl', el).scrollTop = was || 0;
}

async function exStart() {
  const t = exTest(EX.id);
  if (!t || exOn()) return;
  if (!(await ask({ title: `${exW('test')} // ${p1T(t.name).toUpperCase()}`, text: exW('startQ'), ok: `[ ${exW('start')} ]` }))) return;
  await vsSave();
  const now = Date.now(), n = Math.max(0, ...exPast(t.id).map((x) => x.n)) + 1;
  saveProfile({ exam: { id: t.id, n, start: now, end: now + EX_HOURS * 3600000, at: 1, sub: {} } });
  flushProfile();
  // an unfinished test of the same number may have left files behind (its result never got saved): they'd be a head start
  for (let k = 1; k <= 4; k++) await vsApi('POST', '/api/cpp/file/delete', { kind: 'exam', name: exFile(profile.exam, k) });
  P1.want = null;
  EX.told = 0;
  EX.fail = null;
  exTick();
  exRoom(1);
}
async function exSubmit() {
  const x = profile.exam, k = x.at;
  await vsSave();
  // what's written right now counts, not what the last check said
  clearTimeout(VS.liveT);
  await vsLive();
  const errs = VS.diags.filter((d) => d.kind === 'error').length, empty = !VS.ed.value.trim();
  if ((errs || empty) && !(await ask({ title: `${exW('task')} ${k}`, text: empty ? exW('emptyQ') : exW('badQ')(errs), ok: `[ ${exW('submit')} ]` }))) return;
  if (!exOn() || profile.exam.fin || profile.exam.at !== k) return; // the clock ran out, or another task got opened meanwhile
  const sub = { ...profile.exam.sub, [k]: Date.now() };
  saveProfile({ exam: { ...profile.exam, sub } });
  const next = [1, 2, 3, 4].map((i) => ((k - 1 + i) % 4) + 1).find((i) => !sub[i]);
  toast(next ? exW('inOne')(k) : exW('allIn'));
  if (next) exRoom(next);
  else vsSide();
}

// ---- the end: everything gets saved, the clock stops and the four tasks get graded ----
async function exFinish(auto = false) {
  if (EX.busy || !exOn()) return;
  if (!profile.exam.fin) {
    if (!auto) {
      const left = [1, 2, 3, 4].filter((k) => !profile.exam.sub[k]).map((k) => `${exW('task').toLowerCase()} ${k}`).join(', ');
      if (!(await ask({ title: exW('finish'), text: exW('finQ')(left), ok: `[ ${exW('finish')} ]` }))) return;
      if (EX.busy || !exOn() || profile.exam.fin) return;
    } else {
      if (!$('#askDlg').hidden) askDone?.(null);
      toast(exW('timeUp'));
    }
    EX.busy = true;
    if (VS.file?.kind === 'exam') await vsSave();
    saveProfile({ exam: { ...profile.exam, fin: Math.min(Date.now(), profile.exam.end), late: auto } });
    flushProfile();
  }
  EX.busy = true;
  EX.fail = null;
  EX.at = 1;
  await Promise.all([exLoad(), p1Load()]);
  await vsStop(true);
  // the test's files are closed from here on
  if (VS.file?.kind === 'exam') { VS.file = null; VS.dirty = false; }
  const x = profile.exam, draw = () => { if (view === 'course') p1Show(); };
  P1.page = 'exam';
  EX.id = x.id;
  if (view === 'vs') showView('course');
  else draw();
  const tasks = [];
  for (const [i, l] of exTasks(x.id).entries()) {
    EX.at = i + 1;
    draw();
    const f = await vsApi('GET', `/api/cpp/file?kind=exam&name=${encodeURIComponent(exFile(x, i + 1))}`);
    const r = f.why ? { fail: f.why } : await exGradeTask(l, f.ok ? f.code : '');
    if (r.fail) {
      EX.busy = false;
      EX.fail = r.fail;
      return draw();
    }
    tasks.push(r);
  }
  const got = tasks.reduce((a, r) => a + r.got, 0), max = tasks.reduce((a, r) => a + r.max, 0);
  const pct = Math.floor((got / max) * 100 + 1e-9), grade = exGradeOf(pct);
  const rec = { id: x.id, n: x.n, start: x.start, used: x.fin - x.start, late: !!x.late, got, max, pct, grade, tasks };
  // what went wrong in older tests isn't kept word for word
  const older = (profile.exams || []).slice(-29).map((r, i, a) => (i < a.length - 8 ? { ...r, tasks: r.tasks.map((y) => ({ ...y, rows: y.rows.map((m) => ({ ...m, bad: !!m.bad })) })) } : r));
  saveProfile({ exam: null, exams: [...older, rec] });
  flushProfile();
  EX.busy = false;
  EX.res = x.n;
  EX.open = {};
  if (view === 'course') { draw(); $('#p1Page').scrollTop = 0; } else toast(exW('graded')(pct, grade));
}
// one task: builds it, runs it with every set of input, and goes through the list of what earns points
async function exGradeTask(l, code) {
  const spec = EX_CHECKS[l.id], max = exPts(l);
  const none = (why) => ({ got: 0, max, why, rows: spec.marks.map((m) => ({ pts: m.pts, name: m.name, bad: true })) });
  if (!p1Strip(code).trim()) return none(p1Bad('Zadatak je ostao prazan.', 'This task was left empty.'));
  const r = await vsApi('POST', '/api/cpp/test', { code, name: `Zadatak${l.id.slice(-1)}.cpp`, cases: spec.tests.map((t) => ({ stdin: t.stdin || '', rand: t.rand })) });
  if (!r.ok) {
    const e = (r.diags || []).find((d) => d.kind === 'error');
    if (r.novs || !e) return { fail: r.novs ? p1Bad('Nema C++ kompajlera na ovom računaru (kartica COMPILER kaže kako se instalira).', 'There is no C++ compiler on this PC (the COMPILER tab says how to install one).') : p1Bad(`Provjera nije uspjela: ${r.why || 'greška'}`, `The check didn't work: ${r.why || 'error'}`) };
    return none(p1Bad(`Program se ne može kompajlirati, pa nema bodova. ${e.line ? `Red ${e.line}: ` : ''}${e.msg}`, `The program doesn't build, so there are no points. ${e.line ? `Line ${e.line}: ` : ''}${e.msg}`));
  }
  const ok = [], rows = spec.marks.map((m, k) => {
    let bad = null;
    if (m.need && !m.need.some((i) => ok[i])) bad = p1Bad(`Ne računa se dok ne radi: ${spec.marks[m.need[0]].name.bs}.`, `Doesn't count until this works: ${spec.marks[m.need[0]].name.en}.`);
    bad ||= m.code?.(code) || m.whole?.(r.results) || null;
    for (const i of m.runs || []) {
      if (bad) break;
      const res = r.results[i], dead = exDead(res);
      bad = m.check?.(res, i) || null;
      if (bad && dead) bad = p1Bad(`${bad.bs} ${dead.bs}`, `${bad.en} ${dead.en}`);
      else if (dead && m.end) bad = dead;
    }
    ok[k] = !bad;
    return { pts: m.pts, name: m.name, bad };
  });
  return { got: rows.reduce((a, m) => a + (m.bad ? 0 : m.pts), 0), max, rows };
}
// a run that didn't end like it should
function exDead(r) {
  if (r.timeout) return p1Bad('Program se nije završio (beskonačna petlja, ili čeka unos koji ne dolazi).', "The program didn't finish (an endless loop, or it waits for input that never comes).");
  if (r.flood) return p1Bad('Program ispisuje bez kraja (beskonačna petlja).', 'The program prints without end (an endless loop).');
  return r.code !== 0 ? P1_EXIT(r.code, r.signal) : null;
}

// ---- what earns points ----
// tests: what each run gets. marks: pts, name, and then: runs (which tests it looks at), check(r, i) gives back what's
// wrong or nothing, end: the program also has to end normally there, whole(rs): looks at all the runs together, code(code):
// a rule for the code itself, need: one of these marks (by number) has to be right, so "no memory leaks" isn't free for
// an empty program. one mistake should cost points once: what depends on rand() goes by what the program says it got
const exNums = (xs) => xs.join(', ') || '–';
const exSame = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// task 1: the numbers it printed as having a 4
const exFours = (r) => {
  const o = p1N(r.out), end = Math.min(...['prosjek', 'average', 'kraj'].map((w) => o.indexOf(w)).filter((i) => i >= 0), o.length);
  return p1Ints(o.slice(0, end).replace(/(cifr\w*|digit|digitom|znamenk\w*)\s+4\b/g, '$1'));
};
const exAvg = (r) => p1After(r.out, ['prosjek', 'prosjecn', 'average'], true);
const exMax = (r) => p1After(r.out, ['najveci', 'maks', 'max', 'biggest', 'largest']);
// task 2: what came up, the points after every round (the 4 from the start and repeats left out), how it ended
const exRolls = (r) => [...p1N(r.out).matchAll(/(?:palo|pao|pala|rolled|kockica)\s*(?:je|broj)?\s*(?:je)?\s*:?\s*(\d+)/g)].map((m) => +m[1]);
const exAllPts = (r) => [...p1N(r.out).matchAll(/bodov\w*\s*(?:su|je)?\s*:?\s*(-?\d+)|points?\s*:?\s*(-?\d+)/g)].map((m) => +(m[1] ?? m[2]));
const exEnding = (r) => {
  const o = p1N(r.out), t = o.slice(Math.max(o.lastIndexOf('bodov'), o.lastIndexOf('palo'), 0)).replace(/pobjedio|pobijedio|pobjedila|pobijedila/g, 'pobjeda');
  return /poraz|izgubi/.test(t) ? 'loss' : /pobjed/.test(t) ? 'win' : null;
};
// the game played again by the rules, with the program's own rolls and its own points at the start
function exGame(r, stdin) {
  const rolls = exRolls(r), start = exAllPts(r)[0] ?? 4, pts = [];
  let p = start, j = 0, end = null;
  for (const c of stdin.toUpperCase().match(/\S/g)) {
    if (c === 'Q') { end = 'quit'; break; }
    if (!'PNS'.includes(c)) continue;
    const d = rolls[j];
    if (d == null) { end = 'early'; break; } // the program stopped before the rules say so
    j++;
    p += c === 'S' ? (d === 6 ? 3 : -1) : (d % 2 === 0) === (c === 'P') ? 1 : -1;
    pts.push(p);
    if (p >= 7) { end = 'win'; break; }
    if (p <= 0) { end = 'loss'; break; }
  }
  return { start, pts, end, rolls: j, all: rolls };
}
const exRounds = (r, start) => { const p = exAllPts(r).filter((x, i, a) => x !== a[i - 1]); return p[0] === start ? p.slice(1) : p; };
function exRoundsOk(r, stdin, least = 1) {
  const g = exGame(r, stdin), got = exRounds(r, g.start);
  if (g.pts.length < least) return p1Bad(`Ne vidim dovoljno rundi (palo je: ${exNums(g.all)}).`, `I don't see enough rounds (rolls: ${exNums(g.all)}).`);
  return exSame(got.slice(0, g.pts.length), g.pts) ? null : p1Bad(`Za ${stdin.trim().split('\n').slice(0, g.rolls).join(', ')} i kockicu ${exNums(g.all.slice(0, g.rolls))} bodovi trebaju biti ${exNums(g.pts)}, a ispisano je ${exNums(got)}.`, `For ${stdin.trim().split('\n').slice(0, g.rolls).join(', ')} and the rolls ${exNums(g.all.slice(0, g.rolls))} the points should be ${exNums(g.pts)}, it printed ${exNums(got)}.`);
}
// every game that should end in a win (or a loss at 0) does, and none ends like that too soon
function exEndOk(rs, which, runs) {
  let seen = 0;
  for (const i of runs) {
    const r = rs[i], g = exGame(r, EX_CHECKS.T1Z2.tests[i].stdin), end = exEnding(r);
    if (g.end === 'early' && end === which) return p1Bad(`Igra je završila prerano, sa ${g.pts.at(-1) ?? g.start} bodova.`, `The game ended too soon, at ${g.pts.at(-1) ?? g.start} points.`);
    if (g.end !== which) continue;
    seen++;
    const bad = exEndWant(r, which, g.rolls);
    if (bad) return bad;
    if (exDead(r)) return exDead(r);
  }
  return seen ? null : which === 'win' ? p1Bad('Nijedna igra nije došla do 7 bodova.', 'No game got to 7 points.') : p1Bad('Nijedna igra nije došla do 0 bodova.', 'No game got to 0 points.');
}
const exEndWant = (r, want, rolls) => {
  const end = exEnding(r), n = exRolls(r).length;
  if (end !== want) return want === 'win' ? p1Bad('Na kraju treba pisati "Pobjeda!".', 'At the end it should say "Pobjeda!".') : p1Bad('Na kraju treba pisati "Poraz!".', 'At the end it should say "Poraz!".');
  return n === rolls ? null : p1Bad(`Igra treba stati poslije ${rolls}. bacanja, a kockica je bačena ${n} puta.`, `The game should stop after roll ${rolls}, the dice was rolled ${n} times.`);
};
// task 3: the number it says it made, the sum, the octal one
const exGen = (r) => p1After(r.out, ['generisani broj', 'generisan', 'generated', 'broj']);
const exEven = (n) => [...String(n)].reduce((a, c) => a + (c % 2 ? 0 : +c), 0);
const exLoops = (code) => p1Has(code, /\b(for|while)\s*\(|\bdo\s*\{/);
const exRecRule = (code) => (exLoops(code) ? p1Bad('Petlje nisu dozvoljene u ovom zadatku.', "Loops aren't allowed in this task.") : p1Recursive(code).length ? null : p1Bad('Nema rekurzivne funkcije (one koja poziva samu sebe).', "There's no recursive function (one that calls itself)."));
// task 4
const exTotal = (r, pos, want) => {
  const got = [...p1N(r.out).matchAll(new RegExp(`\\b${pos}\\b[^a-z0-9\\n]{0,12}(?:ukupno|golov\\w*)?[^a-z0-9\\n]{0,6}(\\d+)`, 'g'))].map((m) => +m[1]);
  return got.includes(want) ? null : got.length ? `${pos}: ${got.at(-1)}` : `${pos}: ?`;
};
const exTotals = (r, want) => {
  const bad = Object.entries(want).map(([pos, n]) => exTotal(r, pos, n)).filter(Boolean);
  const say = Object.entries(want).map(([pos, n]) => `${pos}: ${n}`).join(', ');
  return bad.length ? p1Bad(`Treba ${say}, a ispisano je ${bad.join(', ')}.`, `It should be ${say}, it printed ${bad.join(', ')}.`) : null;
};
const EX_CHECKS = {
  // the numbers are rand() % 291 + 10
  T1Z1: {
    tests: [
      { rand: [15, 130, 80, 33, 100, 240, 285] }, // 25, 140, 90, 43, 110, 250, 295
      { rand: [4, 295, 290] }, // 14, 14, 300
      { rand: [280] }, // 290: it's over right away
      { rand: [270, 25, 271] }, // 280 still counts, 35, 281
      { rand: [194, 34, 99, 281] }, // 204, 44, 109, 291
    ],
    marks: [
      { pts: 3, name: p1Bad('Brojevi su od 10 do 300', 'The numbers go from 10 to 300'), runs: [1], end: true, check: (r) => (exSame(exFours(r), [14, 14]) ? null : p1Bad('Provjeri formulu: rand() % (300 - 10 + 1) + 10.', 'Check the formula: rand() % (300 - 10 + 1) + 10.')) },
      { pts: 3, name: p1Bad('Ispisuju se brojevi sa cifrom 4, i samo oni', 'The numbers with a 4 get printed, and only those'), runs: [0, 4], check: (r, i) => { const want = i ? [204, 44] : [140, 43], got = exFours(r); return exSame(got, want) ? null : p1Bad(`Treba ispisati ${exNums(want)}, a ispisano je ${exNums(got)}.`, `It should print ${exNums(want)}, it printed ${exNums(got)}.`); } },
      { pts: 2, name: p1Bad('Program staje na prvom broju većem od 280', 'The program stops at the first number over 280'), runs: [0, 3], end: true, check: (r, i) => (exAvg(r) == null ? p1Bad('Na kraju nema prosjeka.', "There's no average at the end.") : i === 3 && exMax(r) === 0 ? p1Bad('280 nije veće od 280, pa program ne smije stati na njemu.', "280 isn't over 280, so the program shouldn't stop there.") : null) },
      { pts: 3, name: p1Bad('Prosjek je tačan, i sa decimalama', 'The average is right, decimals too'), runs: [0, 4], check: (r, i) => { const want = i ? 109 : 118.75, got = exAvg(r); return p1Near(got, want, 0.06) ? null : p1Bad(`Prosjek treba biti ${want}, a ispisano je ${got ?? 'ništa'}.${got === Math.trunc(want) ? ' To je cjelobrojno dijeljenje.' : ''}`, `The average should be ${want}, it printed ${got ?? 'nothing'}.${got === Math.trunc(want) ? ' That is a whole-number division.' : ''}`); } },
      { pts: 2, name: p1Bad('Najveći broj je tačan', 'The biggest number is right'), runs: [0, 4], check: (r, i) => { const want = i ? 109 : 250, got = exMax(r); return got === want ? null : p1Bad(`Najveći broj treba biti ${want}, a ispisano je ${got ?? 'ništa'}.`, `The biggest number should be ${want}, it printed ${got ?? 'nothing'}.`); } },
      { pts: 2, name: p1Bad('Kad nijedan broj nije uračunat, oba su 0', 'When no number was counted, both are 0'), runs: [2], end: true, check: (r) => { const a = exAvg(r), m = exMax(r); return a === 0 && m === 0 ? null : Number.isNaN(a) ? p1Bad('Prosjek je dijeljenje s nulom.', 'The average is a division by zero.') : p1Bad(`Ispisano je: prosjek ${a ?? 'ništa'}, najveći ${m ?? 'ništa'}.`, `It printed: average ${a ?? 'nothing'}, biggest ${m ?? 'nothing'}.`); } },
    ],
  },
  // the dice is rand() % 6 + 1
  T1Z2: {
    tests: [
      { rand: [1, 4, 5], stdin: 'P\nN\nP\nP\nP\nQ\n' }, // 2, 5, 6: 5, 6, 7 points
      { rand: [1, 4, 0, 5], stdin: 'N\nP\nS\nN\nN\nN\nQ\n' }, // 2, 5, 1, 6: all wrong
      { rand: [5], stdin: 'S\nS\nQ\n' }, // the six right away: 7 points
      { rand: [1, 2], stdin: 'P\nQ\n' },
      { rand: [1, 2, 11], stdin: 'X\np\n7\ns\nQ\n' }, // X and 7 are wrong input: 2, 3
      { rand: [7, 5, 5], stdin: 'P\nN\nS\nQ\n' }, // 2, 6, 6: 5, 4, 7 points
      { rand: [1, 1, 5], stdin: 'P\nP\nS\nP\nQ\n' }, // 2, 2, 6: 5, 6, 9 points
    ],
    marks: [
      { pts: 1, name: p1Bad('Igrač počinje sa 4 boda', 'The player starts with 4 points'), runs: [0], check: (r) => (exAllPts(r)[0] === 4 ? null : p1Bad('Ne vidim "Pocetni bodovi: 4".', 'I don\'t see "Pocetni bodovi: 4".')) },
      { pts: 3, name: p1Bad('Kockica daje brojeve od 1 do 6 i ispisuje se šta je palo', 'The dice gives 1 to 6 and prints what came up'), runs: [1, 5], check: (r, i) => { const want = i === 1 ? [2, 5, 1, 6] : [2, 6, 6], got = exRolls(r).slice(0, want.length); return exSame(got, want) ? null : p1Bad(`Treba pasti ${exNums(want)}, a ispisano je ${exNums(got)}. Formula je rand() % 6 + 1.`, `It should roll ${exNums(want)}, it printed ${exNums(got)}. The formula is rand() % 6 + 1.`); } },
      { pts: 4, name: p1Bad('Bodovi za paran i neparan broj (+1 / -1)', 'Points for even and odd (+1 / -1)'), runs: [0, 1], check: (r, i) => exRoundsOk(r, EX_CHECKS.T1Z2.tests[i].stdin, 2) },
      { pts: 3, name: p1Bad('Pogođena šestica nosi 3 boda', 'A right guess for the six gives 3 points'), runs: [2, 5], check: (r, i) => (exRolls(r).includes(6) ? exRoundsOk(r, EX_CHECKS.T1Z2.tests[i].stdin) : p1Bad('Šestica nikad ne padne.', 'A six never comes up.')) },
      { pts: 3, name: p1Bad('Pobjeda na 7 ili više bodova, i igra staje', 'A win at 7 points or more, and the game stops'), whole: (rs) => exEndOk(rs, 'win', [0, 1, 2, 5, 6]) },
      { pts: 3, name: p1Bad('Poraz na 0 bodova, i igra staje', 'A loss at 0 points, and the game stops'), whole: (rs) => exEndOk(rs, 'loss', [0, 1, 2, 5, 6]) },
      { pts: 1, name: p1Bad('Q prekida igru (poraz)', 'Q ends the game (a loss)'), runs: [3], end: true, check: (r) => exEndWant(r, 'loss', 1) },
      { pts: 2, name: p1Bad('Pogrešan unos ne mijenja ništa, a mala slova vrijede', 'Wrong input changes nothing, and small letters count'), runs: [4], check: (r) => {
        if (!exRolls(r).length) return p1Bad('Malo slovo (p) treba vrijediti isto kao veliko.', 'A small letter (p) should count the same as a capital.');
        const n = (p1N(r.out).match(/pogres|neisprav|nepoznat|nevazec|wrong|invalid/g) || []).length;
        if (n < 2) return p1Bad('Za "X" i za "7" treba ispisati "Pogresan unos!".', 'For "X" and for "7" it should print "Pogresan unos!".');
        return exRolls(r).length === 2 ? exRoundsOk(r, EX_CHECKS.T1Z2.tests[4].stdin) : p1Bad('Kod pogrešnog unosa se kockica ne baca.', "The dice isn't rolled on wrong input.");
      } },
    ],
  },
  // the number is rand() % 4901 + 100
  T1Z3: {
    tests: [{ rand: [508] }, { rand: [1783] }, { rand: [0] }, { rand: [4900] }, { rand: [5313] }, { rand: [2368] }], // 608, 1883, 100, 5000, 512, 2468
    marks: [
      { pts: 5, name: p1Bad('Broj je od 100 do 5000', 'The number goes from 100 to 5000'), runs: [2, 3, 4], check: (r, i) => { const want = [608, 1883, 100, 5000, 512, 2468][i], got = exGen(r); return got === want ? null : p1Bad(`Broj treba biti ${want}, a ispisano je ${got ?? 'ništa'}. Formula je rand() % (5000 - 100 + 1) + 100.`, `The number should be ${want}, it printed ${got ?? 'nothing'}. The formula is rand() % (5000 - 100 + 1) + 100.`); } },
      // what's right goes by the number the program itself says it made, so a mistake in the formula only counts once
      { pts: 7, name: p1Bad('Zbir parnih cifara je tačan (rekurzijom)', 'The sum of the even digits is right (with recursion)'), code: exRecRule, runs: [0, 1, 2, 3, 5], check: (r) => { const n = exGen(r), got = p1After(r.out, ['zbir', 'suma', 'sum']); return n != null && got === exEven(n) ? null : p1Bad(`Za ${n ?? '?'} zbir treba biti ${exEven(n ?? 0)}, a ispisano je ${got ?? 'ništa'}.`, `For ${n ?? '?'} the sum should be ${exEven(n ?? 0)}, it printed ${got ?? 'nothing'}.`); } },
      { pts: 7, name: p1Bad('Oktalni broj je tačan (rekurzijom)', 'The octal number is right (with recursion)'), code: exRecRule, runs: [0, 1, 3, 4, 5], check: (r) => {
        const n = exGen(r), got = p1After(r.out, ['oktaln', 'octal']), want = (n ?? 0).toString(8);
        if (n != null && String(got) === want) return null;
        const back = String(got) === String(+[...want].reverse().join(''));
        return p1Bad(`Za ${n ?? '?'} treba biti ${want}, a ispisano je ${got ?? 'ništa'}${back ? ' (obrnutim redom)' : ''}.`, `For ${n ?? '?'} it should be ${want}, it printed ${got ?? 'nothing'}${back ? ' (in reverse)' : ''}.`);
      } },
      { pts: 6, name: p1Bad('Obje funkcije su rekurzivne, bez petlji', 'Both functions are recursive, without loops'), runs: [0], check: (r) => (p1After(r.out, ['zbir', 'suma', 'sum', 'oktaln', 'octal']) == null ? p1Bad('Nema nijednog rezultata.', "There's no result at all.") : null),
        code: (code) => exRecRule(code) || (p1Recursive(code).length < 2 ? p1Bad(`Samo jedna funkcija poziva samu sebe (${p1Recursive(code)[0]}).`, `Only one function calls itself (${p1Recursive(code)[0]}).`) : null) },
    ],
  },
  // the goals are rand() % 6. 25 to 29 give the same with rand() % 5 + 1, so the range only counts in the run that's there for it
  T1Z4: {
    tests: [
      { rand: [28, 29, 25, 25, 26, 27, 28, 26], stdin: '2\nAmar Hodzic\nNapad\nFK Igman\n2\n3\nTarik Basic\nOdbrana\nSloga\n1\n2\n' }, // names with spaces
      { rand: [29, 25, 29, 26, 27], stdin: '3\nEmir\nSredina\nBorac\n1\n2\nDino\nSredina\nVitez\n2\n1\nVedad\nNapad\nZeljeznicar\n1\n1\n' }, // 5 1, 5 / 2, and 3
      { rand: [27, 28], stdin: '1\nAmar\nGolman\nnapad\nNapad\nIgman\n1\n2\n' }, // two wrong positions first
      { rand: [0, 5, 11, 6, 26], stdin: '2\nIvan\nOdbrana\nRudar\n2\n2\nMarko\nNapad\nSloga\n1\n1\n' }, // 0 5 / 5 0, and 2
      { rand: [28, 26, 28, 29, 25, 25, 26, 27], stdin: '2\nTarik\nOdbrana\nSloga\n1\n2\nAmar\nNapad\nIgman\n2\n3\n' }, // 4 2, and 4 5 1 / 1 2 3
    ],
    marks: [
      { pts: 3, name: p1Bad('struct Igrac ima funkcije članice unos, ispis i dealokacija', 'struct Igrac has the member functions unos, ispis and dealokacija'), code: (code) => {
        const miss = [['struct Igrac', /\bstruct\s+Igrac\b/], ...['unos', 'ispis', 'dealokacija'].map((f) => [f, new RegExp(`\\b${f}\\s*\\(`)])].filter(([, re]) => !p1Has(code, re)).map(([f]) => f);
        return miss.length ? p1Bad(`Nedostaje: ${miss.join(', ')}.`, `Missing: ${miss.join(', ')}.`) : null;
      } },
      { pts: 5, name: p1Bad('Unos i ispis podataka, i sa razmacima', 'Entering and printing the data, with spaces too'), runs: [0], check: (r) => {
        const miss = ['Amar Hodzic', 'FK Igman', 'Tarik Basic', 'Sloga'].filter((x) => !p1N(r.out).includes(x.toLowerCase()));
        return miss.length ? p1Bad(`U ispisu nedostaje: ${miss.join(', ')}.`, `Not in the output: ${miss.join(', ')}.`) : null;
      } },
      { pts: 5, name: p1Bad('Pogrešna pozicija se unosi ponovo', 'A wrong position gets entered again'), runs: [2], check: (r) => (p1N(r.out).includes('igman') ? exTotals(r, { napad: 7 }) : p1Bad('Za "Golman" i "napad" program treba ponovo tražiti poziciju.', 'For "Golman" and "napad" the program should ask for the position again.')) },
      { pts: 5, name: p1Bad('Matrica golova je random od 0 do 5 i ispisana je', 'The goal matrix is random from 0 to 5 and gets printed'), runs: [1, 3], check: (r, i) => {
        const want = i === 1 ? [5, 1, 5, 2, 3] : [0, 5, 5, 0, 2];
        return p1Sub(p1Ints(r.out), want) ? null : p1Bad(`Golovi trebaju biti ${want.join(' ')} (rand() % 6), a nisu svi u ispisu.`, `The goals should be ${want.join(' ')} (rand() % 6), not all of them are in the output.`);
      } },
      { pts: 7, name: p1Bad('getGoloviPoPoziciji: ukupni golovi za sve tri pozicije', 'getGoloviPoPoziciji: the goals for all three positions'), code: (code) => (p1Has(code, /\bint\s*\*\s*getGoloviPoPoziciji\s*\(\s*(?:const\s+)?Igrac\s*\*/) ? null : p1Bad('Nema funkcije int* getGoloviPoPoziciji(Igrac* niz, int velNiza).', 'The function int* getGoloviPoPoziciji(Igrac* niz, int velNiza) is missing.')),
        runs: [1, 4], check: (r, i) => exTotals(r, i === 1 ? { napad: 3, sredina: 13, odbrana: 0 } : { napad: 16, sredina: 0, odbrana: 6 }) },
      { pts: 5, name: p1Bad('getNajboljiIgrac: igrač sa najviše golova', 'getNajboljiIgrac: the player with the most goals'), code: (code) => (p1Has(code, /\bIgrac\s*\*\s*getNajboljiIgrac\s*\(\s*(?:const\s+)?Igrac\s*\*/) ? null : p1Bad('Nema funkcije Igrac* getNajboljiIgrac(Igrac* niz, int velNiza).', 'The function Igrac* getNajboljiIgrac(Igrac* niz, int velNiza) is missing.')),
        runs: [1, 4], check: (r, i) => {
          const [name, n] = i === 1 ? ['Dino', 7] : ['Amar', 16], o = p1N(r.out), at = o.lastIndexOf('najbolj'), rest = at < 0 ? '' : o.slice(at);
          return rest.includes(name.toLowerCase()) && p1Ints(rest).includes(n) ? null : p1Bad(`Najbolji igrač je ${name} (${n}), a to ne piše iza "Najbolji igrac:".`, `The best player is ${name} (${n}), and that isn't after "Najbolji igrac:".`);
        } },
      { pts: 5, need: [1, 4], name: p1Bad('Sva memorija je dealocirana', 'All the memory gets deleted'), runs: [1, 4], end: true, check: (r) => (r.leaks ? p1Bad(`Nikad nije obrisano: ${r.leaks.bytes} B (blokova: ${r.leaks.blocks}). Za svaki new treba delete.`, `Never deleted: ${r.leaks.bytes} B (blocks: ${r.leaks.blocks}). Every new needs a delete.`) : null),
        code: (code) => (p1Has(code, /\bnew\b/) ? null : p1Bad('Nema dinamičke alokacije (new).', "There's no dynamic allocation (new).")) },
      { pts: 5, need: [1, 4], name: p1Bad('Bez uglastih zagrada, samo aritmetika pokazivača', 'No square brackets, only pointer arithmetic'), code: (code) => { const bad = p1Brackets(code); return bad.length ? p1Bad(`Uglaste zagrade u redu: ${bad.join(', ')}.`, `Square brackets in line: ${bad.join(', ')}.`) : null; } },
    ],
  },
};

// ---- the buttons ----
async function exAct(b) {
  const act = b.dataset.ex, k = +b.dataset.k || undefined;
  if (act === 'map') { P1.page = 'map'; return p1Show(); }
  if (act === 'page') return exOpenPage(b.dataset.id);
  if (act === 'result') return exOpenPage(EX.id, +b.dataset.n);
  if (act === 'start') return exStart();
  if (act === 'room') return exRoom(k);
  if (act === 'submit') return exSubmit();
  if (act === 'finish') return exFinish();
  if (act === 'regrade') return exFinish(true);
  if (act === 'lang') return p1SetLang(p1Lang() === 'bs' ? 'en' : 'bs');
  if (act === 'sol') { EX.open[`sol${k}`] = !EX.open[`sol${k}`]; return exPage(); }
  if (act === 'code') {
    const key = `code${k}`;
    if (EX.open[key] != null) EX.open[key] = null;
    else {
      const f = await vsApi('GET', `/api/cpp/file?kind=exam&name=${encodeURIComponent(exFile({ id: EX.id, n: EX.res }, k))}`);
      EX.open[key] = f.ok ? f.code : `${exW('gone')}`;
    }
    return exPage();
  }
}
for (const box of ['#p1Head', '#p1Page', '#p1Map', '#vsTask', '#exBar', '#exActs']) {
  $(box).addEventListener('click', (e) => {
    const b = e.target.closest('[data-ex]');
    if (b && !b.disabled) exAct(b);
  });
}
// the clock starts with the app: a test can still be going from before, or have run out in the meantime
document.addEventListener('view', () => {
  if (EX.timer || !exOn()) return;
  EX.timer = -1;
  Promise.all([exLoad(), p1Load()]).then(() => (profile.exam?.fin ? exFinish(true) : exTick()));
});
exLoad().then(() => { if (view === 'course') p1Show(); }).catch(() => {});
