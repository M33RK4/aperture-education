// ===== the TEST SIMULATOR in PROGRAMMING 1 (personalized) =====
// the tests are test chambers, made from real exams. every one is open from the start, in any order, also before the
// guide is done: START TESTING (on top of the guide) opens the chamber screen, a sign like the ones in the test chambers
// on the left (←/→ go to the chamber before or after) and the rules on the right. a test is four tasks, two hours on the
// clock, and four empty files: no starter code, no hints, no solutions, no suggestions while you type and no AI. the
// compiler (vstudio.js) is the test room then: the tasks are tabs at the top, SUBMIT marks one as done (you can always
// come back to it) and FINISH grades all four the way they are at that moment. so does the clock when it runs out, also
// when the app was closed. every task has a list of things that earn points (EX_CHECKS), each one gets checked by
// building the program and running it with set input and set rand() numbers, like CHECK does in the course.
// the words and the model solutions live in exams.txt: another test is another # TRACK there (with the icons for its
// sign: icons are its four tasks, rules the ones it uses, see EX_ICONS) plus its checks here
const EX = { data: null, id: null, res: null, open: {}, busy: false, at: 0, fail: null, timer: null, told: 0 };
const EX_HOURS = 2;
// 55% is a pass. below that it's a 5
const EX_GRADES = [[95, 10], [85, 9], [75, 8], [65, 7], [55, 6], [0, 5]];
const exGradeOf = (pct) => EX_GRADES.find(([from]) => pct >= from)[1];
const EXW = {
  bs: {
    sim: 'SIMULATOR ISPITA', blurb: 'Testovi sa pravih ispita: 4 zadatka, 2 sata, prazni fajlovi i nikakva pomoć. Radi ih kojim god redom hoćeš, i prije nego završiš vodič.', test: 'TEST', tasks: 'ZADATKA', hours: 'SATA', task: 'ZADATAK', points: 'bodova',
    start: 'ZAPOČNI TEST ▸', again: 'PROBAJ PONOVO ▸', back: 'NAZAD NA TEST ▸', finish: 'ZAVRŠI TEST', submit: 'PREDAJ ZADATAK', submitted: 'PREDATO', notYet: 'NIJE PREDATO', best: 'NAJBOLJE', grade: 'OCJENA', fail: 'PAO', pass: 'POLOŽENO', failed: 'NIJE POLOŽENO',
    testing: 'ZAPOČNI TESTIRANJE', testingShort: 'TESTOVI', chambers: 'TESTNE KOMORE', passedN: (n, all) => `POLOŽENO ${n} OD ${all}`, keys: '← → druga komora', open: 'OTVORI',
    bestIs: (p, g) => `Tvoj najbolji rezultat ovdje: **${p}%**, ${g > 5 ? `ocjena **${g}**` : '**nije položeno**'}.`,
    tipTask: (k, pts) => `ZADATAK ${k} // ${pts} BODOVA`, notHere: 'NEMA U OVOJ KOMORI', notPassed: 'JOŠ NIJE POLOŽENO',
    rules: 'KAKO IDE TEST', gradesT: 'OCJENE', before: 'DOSADAŠNJI TESTOVI',
    list: [
      'Dobiješ **4 zadatka** sa pravog ispita. Zajedno nose 100 bodova.',
      'Imaš **2 sata**. Sat ide i ako se aplikacija zatvori, a kad vrijeme istekne, test se sam završi i ocijeni.',
      (on, tm) => `**Aplikacija se zaključa** preko cijelog ekrana, kao kad učiš: ne može se zatvoriti, ne možeš se prebaciti u drugi program i nema pauza. Otključa se kad završiš test ili kad istekne vrijeme.${!on ? ' Ako uključiš **strogi način** (STRICT MODE, u OPTIONS ili u prozoru prije početka), važe i njegova pravila.' : EX_OS === 'win' ? ` **Strogi način** (STRICT MODE) je uključen, pa važe i njegova pravila:${tm ? ' nema Task Managera,' : ''} nema prebacivanja na drugu radnu površinu, a ako se aplikacija ipak zatvori, sama se opet otvori.` : ' **Strogi način** (STRICT MODE) je uključen: ako se aplikacija ipak zatvori, test se nastavlja kad se opet otvori.'}`,
      'Svaki zadatak počinje od **potpuno praznog fajla**: `#include`, `main` i sve ostalo pišeš sam(a).',
      '**Nema pomoći**: nema savjeta, rješenja ni provjere, editor ne predlaže kod, a vodič, tvoji fajlovi i AI su zatvoreni. Greške u kodu se i dalje vide, kao u Visual Studiju, i program možeš pokretati koliko hoćeš.',
      '**PREDAJ ZADATAK** znači da si gotov(a) s njim. I dalje mu se možeš vratiti i mijenjati ga, sve dok ne klikneš **ZAVRŠI TEST**.',
      'Ocjenjuje se kod kakav je na kraju, i za zadatke koje nisi predao(la). Bodovi se dobijaju po dijelovima, ali zadatak koji se **ne može kompajlirati nosi 0 bodova**.',
    ],
    startQ: 'Test traje 2 sata i sat se ne može zaustaviti. Vodič, tvoji fajlovi i AI su zatvoreni dok ne završiš.', ready: 'SPREMAN(NA)?', cancel: 'ODUSTANI', strictT: 'STROGI NAČIN (STRICT MODE)',
    lockQ: {
      win: 'Kad počne, Aperture Education ide preko cijelog ekrana i zaključa se, kao kad učiš (BEGIN STUDYING): Alt+Tab, Alt+F4 i Windows tipka ne rade, a prozor se ne može zatvoriti ni smanjiti.',
      linux: 'Kad počne, Aperture Education ide preko cijelog ekrana i zaključa se, kao kad učiš (BEGIN STUDYING): prozor se ne može zatvoriti ni smanjiti, a ako se prebaciš u drugi program (Linux ne da aplikaciji da isključi Alt+Tab i Super tipku), odmah se vrati naprijed.',
      mac: 'Kad počne, Aperture Education ide preko cijelog ekrana i zaključa se, kao kad učiš (BEGIN STUDYING): Dock, traka s menijima, Cmd+Tab i Force Quit ne rade, a prozor se ne može zatvoriti ni smanjiti.',
    },
    lockEnd: 'Pauza nema. Otključa se kad završiš test (ZAVRŠI TEST) ili kad istekne vrijeme.',
    strictQ: (tm) => (EX_OS === 'win' ? `&gt; STROGI NAČIN JE UKLJUČEN, PA VAŽE I NJEGOVA PRAVILA:${tm ? ' NEMA TASK MANAGERA,' : ''} NEMA PREBACIVANJA NA DRUGU RADNU POVRŠINU, A AKO SE APLIKACIJA IPAK ZATVORI, SAMA SE OPET OTVORI.` : '&gt; STROGI NAČIN JE UKLJUČEN. AKO SE APLIKACIJA IPAK ZATVORI, TEST SE NASTAVLJA KAD SE OPET OTVORI.'),
    sessionQ: (h, on) => (on ? `Učenje koje je sada u toku nastavlja se poslije testa, do ${h}.` : 'Učenje koje je sada u toku produžava se do kraja testa.'), brkQ: 'Pauza od učenja se tada završava.',
    noLock: '> APLIKACIJA SE NIJE ZAKLJUČALA, PA TEST NIJE POČEO. POKUŠAJ PONOVO.', locked: '> TEST JE POČEO I APLIKACIJA JE ZAKLJUČANA. SRETNO.', lockedStrict: '> STROGI TEST JE POČEO. JEDINI IZLAZ JE ZAVRŠI TEST.',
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
    sim: 'TEST SIMULATOR', blurb: 'Tests from real exams: 4 tasks, 2 hours, empty files and no help at all. Take them in any order, also before the guide is done.', test: 'TEST', tasks: 'TASKS', hours: 'HOURS', task: 'TASK', points: 'points',
    start: 'START THE TEST ▸', again: 'TRY AGAIN ▸', back: 'BACK TO THE TEST ▸', finish: 'FINISH TEST', submit: 'SUBMIT TASK', submitted: 'SUBMITTED', notYet: 'NOT SUBMITTED', best: 'BEST', grade: 'GRADE', fail: 'FAIL', pass: 'PASSED', failed: 'NOT PASSED',
    testing: 'START TESTING', testingShort: 'TESTS', chambers: 'TEST CHAMBERS', passedN: (n, all) => `${n} OF ${all} PASSED`, keys: '← → another chamber', open: 'OPEN',
    bestIs: (p, g) => `Your best here: **${p}%**, ${g > 5 ? `grade **${g}**` : '**not passed**'}.`,
    tipTask: (k, pts) => `TASK ${k} // ${pts} POINTS`, notHere: 'NOT IN THIS CHAMBER', notPassed: 'NOT PASSED YET',
    rules: 'HOW THE TEST WORKS', gradesT: 'GRADES', before: 'YOUR TESTS SO FAR',
    list: [
      'You get **4 tasks** from a real exam. Together they\'re worth 100 points.',
      'You have **2 hours**. The clock keeps going even if the app gets closed, and when the time is up the test finishes and gets graded by itself.',
      (on, tm) => `**The app locks** full screen, like a study session: it can't be closed, you can't switch to another program, and there are no breaks. It unlocks when you finish the test or the time runs out.${!on ? ' With **STRICT MODE** on (in OPTIONS, or in the window before the test begins), its rules apply too.' : EX_OS === 'win' ? ` **STRICT MODE** is on, so its rules apply too:${tm ? ' no Task Manager,' : ''} no switching to another desktop, and if the app gets closed anyway, it opens again.` : ' **STRICT MODE** is on: if the app gets closed anyway, the test carries on when it opens again.'}`,
      'Every task starts from a **completely empty file**: you write the `#include` lines, `main` and everything else yourself.',
      '**No help**: no hints, solutions or CHECK, the editor doesn\'t suggest code, and the guide, your own files and the AI are closed. Mistakes in the code still show, like in Visual Studio, and you can run your program as often as you like.',
      '**SUBMIT TASK** means you\'re done with it. You can still go back and change it, until you click **FINISH TEST**.',
      'The code gets graded the way it is at the end, also for tasks you didn\'t submit. You earn points for each part that works, but a task that **doesn\'t build gets 0 points**.',
    ],
    startQ: "The test takes 2 hours and the clock can't be paused. The guide, your own files and the AI are closed until you finish.", ready: 'READY?', cancel: 'CANCEL', strictT: 'STRICT MODE',
    lockQ: {
      win: 'When it begins, Aperture Education goes full screen and locks, like a study session (BEGIN STUDYING): Alt+Tab, Alt+F4 and the Windows key stop working, and the window can\'t be closed or minimised.',
      linux: 'When it begins, Aperture Education goes full screen and locks, like a study session (BEGIN STUDYING): the window can\'t be closed or minimised, and if you switch to another program (Linux doesn\'t let an app switch off Alt+Tab or the Super key) it comes straight back to the front.',
      mac: 'When it begins, Aperture Education goes full screen and locks, like a study session (BEGIN STUDYING): the Dock, the menu bar, Cmd+Tab and Force Quit stop working, and the window can\'t be closed or minimised.',
    },
    lockEnd: 'There are no breaks. It unlocks when you finish the test (FINISH TEST) or the time runs out.',
    strictQ: (tm) => (EX_OS === 'win' ? `&gt; STRICT MODE IS ON, SO ITS RULES APPLY TOO:${tm ? ' NO TASK MANAGER,' : ''} NO SWITCHING TO ANOTHER DESKTOP, AND IF THE APP GETS CLOSED ANYWAY, IT OPENS AGAIN.` : '&gt; STRICT MODE IS ON. IF THE APP GETS CLOSED ANYWAY, THE TEST CARRIES ON WHEN IT OPENS AGAIN.'),
    sessionQ: (h, on) => (on ? `The study session you're in carries on after the test, until ${h}.` : 'The study session you\'re in gets longer: it lasts until the test is over.'), brkQ: 'Your break from studying ends then.',
    noLock: '> THE APP DIDN\'T LOCK, SO THE TEST DIDN\'T BEGIN. TRY AGAIN.', locked: '> THE TEST HAS BEGUN AND THE APP IS LOCKED. GOOD LUCK.', lockedStrict: '> THE STRICT TEST HAS BEGUN. THE ONLY WAY OUT IS FINISH TEST.',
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
// the lock says different things on each system
const EX_OS = onLinux ? 'linux' : onMac ? 'mac' : 'win';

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
const exBest = (id) => exPast(id).reduce((a, x) => (!a || x.pct > a.pct ? x : a), null);
// how many chambers have been passed (a 6 or better at least once)
const exPassed = () => (EX.data?.tracks || []).filter((t) => exBest(t.id)?.grade > 5).length;
// the chamber START TESTING opens: the one you were at, or else the first one not passed yet
const exFirst = () => (exTest(EX.id) || EX.data.tracks.find((t) => !(exBest(t.id)?.grade > 5)) || EX.data.tracks[0]).id;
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

// ---- the end of the path in the guide: one platform for all the chambers ----
function exMap() {
  if (!EX.data) return '';
  const all = EX.data.tracks.length, n = exPassed(), state = n === all ? 'done' : n ? 'known' : 'now';
  return `<section class="p1ch" data-t="TEST"><div class="p1div"><span>${exW('test')}</span></div><div class="p1chh"><b>${exW('sim')}</b><span>${exW('blurb')}</span></div>`
    + `<div class="p1way" style="height:170px"><button class="p1node exam ext ${state}" data-ex="chambers" style="left:50%;top:70px" aria-label="${exW('testing')}">${P1_HEX}<span class="no">${n}/${all}</span>${n ? '' : `<span class="p1bub">${exW('testing')}</span>`}</button>`
    + `<button class="p1lab r exam ${state}" data-ex="chambers" style="--x:0px;top:70px;max-width:300px"><small>${exW('passedN')(n, all)}</small>${exW('chambers')} 01–${String(all).padStart(2, '0')}</button></div></section>`;
}
// what the map has to be drawn again for
const exKey = () => [!!EX.data, (profile.exams || []).length].join();
// on top of the guide, after the four parts: straight to the chambers
const exJump = () => {
  const all = EX.data.tracks.length, n = exPassed();
  return `<button class="p1j test${n ? ' done' : ''}" data-ex="chambers" title="${esc(exW('passedN')(n, all))}"><b><span class="lg">${exW('testing')}</span><span class="sh">${exW('testingShort')}</span> ▸</b><span>${n ? '✓ ' : ''}${n}/${all}</span></button>`;
};
const exMapHead = () => `<div class="p1hl"><div class="sm">${p1W('course')} <i>›</i> ${EX.data.tracks.length} ${exW('chambers').toLowerCase()} <i>›</i> ${EX_HOURS} ${exW('hours')}</div><div class="big">${exW('sim')}</div></div>`;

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
  // the chamber screen: its sign on the left (the arrows under it and ←/→ go through the chambers), the rules on the right
  const ts = EX.data.tracks, i = ts.indexOf(t), best = exBest(t.id), nb = (d) => ts[(i + d + ts.length) % ts.length];
  exHead(t.id, esc(p1T(t.name)));
  box.innerHTML = `<div class="p1text p1read expage exwide"><div class="exch"><div class="exside">${exSign(t)}`
    + `<div class="exnav"><button class="cmd" data-ex="page" data-id="${nb(-1).id}" title="${esc(p1T(nb(-1).name))}">◂ ${exNo(nb(-1))}</button><span>${exW('keys')}</span><button class="cmd" data-ex="page" data-id="${nb(1).id}" title="${esc(p1T(nb(1).name))}">${exNo(nb(1))} ▸</button></div></div>`
    + `<div class="exinfo"><h4>${exW('rules')}</h4>${p1Md(exW('list').map((s) => `- ${typeof s === 'function' ? s(strictOn(), STUDY.tm) : s}`).join('\n'))}`
    + `<h4>${exW('gradesT')}</h4><div class="exgrades">${[...EX_GRADES].reverse().map(([from, g], k, a) => `<div class="${g === 5 ? 'no' : ''}"><b>${g === 5 ? exW('fail') : g}</b><small>${g === 5 ? exW('below') : `${from}–${k === a.length - 1 ? 100 : a[k + 1][0] - 1}%`}</small></div>`).join('')}</div>`
    + `${best ? p1Md(exW('bestIs')(best.pct, best.grade)) : ''}<div class="p1acts exbegin"><button class="p1go" data-ex="start">${past.length ? exW('again') : exW('start')}</button></div>`
    + `${past.length ? `<h4>${exW('before')}</h4><div class="extasks">${[...past].reverse().map((r) => `<button class="exrow" data-ex="result" data-n="${r.n}"><b class="${r.grade > 5 ? 'ok' : 'no'}">${r.grade}</b><span>${new Date(r.start).toLocaleDateString(p1Lang() === 'bs' ? 'bs-Latn-BA' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span><small>${exW('used')} ${exClock(r.used)}</small><i class="${r.grade > 5 ? 'on' : ''}">${r.pct}% // ${r.grade > 5 ? exW('pass') : exW('failed')}</i></button>`).join('')}</div>` : ''}</div></div></div>`;
}

// ---- the sign of a chamber, like the ones by the door of a test chamber: its number, how many there are, how far
// you've got (the chambers passed), and what waits inside. the pictograms are black on the white sign, the ones a
// chamber doesn't have are grey. hovering one (or tabbing to it) says what it means
const exNo = (t) => String(EX.data.tracks.indexOf(t) + 1).padStart(2, '0');
const EX_SVG = (inner) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const exDot = (x, y, r = 3.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const exTx = (x, y, s, t) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="currentColor" stroke="none">${t}</text>`;
// the four tasks of a chamber (icons: in exams.txt), then the rules it uses (rules:)
const EX_ICONS = {
  digits: exTx(24, 21, 19, '472') + '<path d="M13 27v13M9 36l4 4 4-4M24 27v13M20 36l4 4 4-4M35 27v13M31 36l4 4 4-4"/>',
  dice: '<rect x="7" y="7" width="34" height="34" rx="6"/>' + exDot(16, 16) + exDot(32, 16) + exDot(24, 24) + exDot(16, 32) + exDot(32, 32),
  dice2: '<rect x="17" y="5" width="26" height="26" rx="5" class="bg"/><rect x="5" y="17" width="26" height="26" rx="5" class="bg"/>' + exDot(24, 11, 2.6) + exDot(37, 11, 2.6) + exDot(37, 24, 2.6) + exDot(11, 23, 2.6) + exDot(18, 30, 2.6) + exDot(25, 37, 2.6),
  coin: '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="12.5" stroke-width="2"/>' + exTx(24, 29.5, 15, 'G'),
  cards: '<rect x="8" y="9" width="21" height="29" rx="3" transform="rotate(-14 18.5 23.5)" class="bg"/><rect x="19" y="11" width="21" height="29" rx="3" transform="rotate(10 29.5 25.5)" class="bg"/>' + `<g transform="rotate(10 29.5 25.5)">${exTx(29.5, 31, 15, 'K')}</g>`,
  target: '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="10.5"/>' + exDot(24, 24, 4),
  bars: '<path d="M6 42h36"/><path d="M10 42V30M19 42V13M28 42V34M37 42V20" stroke-width="6" stroke-linecap="butt"/><path d="M4 25h40" stroke-width="2" stroke-dasharray="3 3"/>',
  sigma: '<path d="M36 9H12l13 15-13 15h24" stroke-width="3.5"/>',
  divide: exDot(24, 11, 3.8) + '<path d="M9 24h30" stroke-width="3.5"/>' + exDot(24, 37, 3.8),
  prime: '<rect x="5" y="5" width="17" height="17" stroke-width="2.5"/><rect x="26" y="5" width="17" height="17" stroke-width="2.5"/><rect x="5" y="26" width="17" height="17" stroke-width="2.5"/><rect x="26" y="26" width="17" height="17" stroke-width="2.5"/>' + exTx(13.5, 18, 12, '2') + exTx(34.5, 18, 12, '3') + exTx(13.5, 39, 12, '5') + exTx(34.5, 39, 12, '7'),
  grid: '<rect x="7" y="7" width="34" height="34"/><path d="M18.3 7v34M29.7 7v34M7 18.3h34M7 29.7h34" stroke-width="2.5"/><path d="M7 7h34v11.3H7Z" fill="currentColor"/>',
  jersey: '<path d="M18 6 7 10.5 3 21l7.5 3 2-4.5V42h23V19.5l2 4.5 7.5-3L41 10.5 30 6c-1.5 3.5-10.5 3.5-12 0Z"/>' + exTx(24, 36, 14, '10'),
  tv: '<rect x="6" y="13" width="36" height="24" rx="3"/><path d="M17 5l7 8 7-8M24 37v5M15 43h18"/>',
  cap: '<path d="M24 9 44 18 24 27 4 18Z" fill="currentColor"/><path d="M12 22v9c0 4 6 7 12 7s12-3 12-7v-9M40 19v12"/>' + exDot(40, 34, 2.6),
  clapper: '<path d="M7 21h34v18a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2Z"/><path d="M6 15 39 7l2 7-33 8Z"/><path d="M15 13l5 6M25 10.5l5 6M35 8l3.5 5" stroke-width="2.5"/>',
  gamepad: '<path d="M14 14h20c6 0 9 7 9 14 0 6-2 10-6 10-3 0-5-3-7-6H18c-2 3-4 6-7 6-4 0-6-4-6-10 0-7 3-14 9-14Z"/><path d="M15 21v9M10.5 25.5h9" stroke-width="2.5"/>' + exDot(32, 22, 2.4) + exDot(36.5, 27.5, 2.4),
  book: '<path d="M24 13c-4-3-10-4-18-4v28c8 0 14 1 18 4 4-3 10-4 18-4V9c-8 0-14 1-18 4ZM24 13v28"/>',
  // the rules
  game: '<path d="M24 44V30L13 18M24 30l11-12M13 25v-7h7M35 25v-7h-7"/>' + exTx(9, 13, 12, 'Y') + exTx(39, 13, 12, 'N'),
  rec: '<path d="M24 8A16 16 0 1 1 10.1 16"/><path d="M4 19l6.1-3 1.4 7"/>' + exTx(24, 28.5, 12, 'f()'),
  nobr: '<path d="M19 14h-5v20h5M29 14h5v20h-5"/><circle cx="24" cy="24" r="19"/><path d="M10.6 10.6l26.8 26.8"/>',
  mem: '<rect x="13" y="13" width="22" height="22" rx="2"/><rect x="19" y="19" width="10" height="10" fill="currentColor" stroke="none"/><path d="M18 13V7M24 13V7M30 13V7M18 41v-6M24 41v-6M30 41v-6M13 18H7M13 24H7M13 30H7M41 18h-6M41 24h-6M41 30h-6" stroke-width="2.5"/>',
};
const EX_RULES = {
  game: { bs: ['IGRA', 'Jedan zadatak je igra: program čita tvoje poteze (y/n, broj…) i igra dok igra ne završi.'], en: ['A GAME', 'One task is a game: the program reads your moves (y/n, a number…) and plays until the game is over.'] },
  rec: { bs: ['OBAVEZNA REKURZIJA', 'Jedan zadatak se mora riješiti rekurzivnom funkcijom (onom koja poziva samu sebe).'], en: ['RECURSION REQUIRED', 'One task has to be solved with a recursive function (one that calls itself).'] },
  nobr: { bs: ['BEZ UGLASTIH ZAGRADA', 'Umjesto niz[i] se piše *(niz + i): aritmetika pokazivača. Zagrade smiju samo u deklaraciji, new i delete[].'], en: ['NO SQUARE BRACKETS', 'Instead of niz[i] you write *(niz + i): pointer arithmetic. Brackets only in a declaration, new and delete[].'] },
  mem: { bs: ['DINAMIČKA MEMORIJA', 'Sve što napraviš sa new mora se obrisati sa delete. Provjerava se da ništa ne ostane.'], en: ['DYNAMIC MEMORY', 'Everything you make with new has to be deleted. It gets checked that nothing is left.'] },
};
function exSign(t) {
  const ts = EX.data.tracks, all = ts.length, n = exPassed(), lang = p1Lang(), ok = exBest(t.id)?.grade > 5;
  const icon = (key, head, text, off = false) => `<span class="exic${off ? ' off' : ''}" tabindex="0" role="img" aria-label="${esc(`${head}: ${text}`)}">${EX_SVG(EX_ICONS[key] || '')}<span class="tip"><b>${esc(head)}</b>${esc(text)}</span></span>`;
  const tasks = (t.icons || '').split(/\s+/).filter(Boolean).map((key, k) => {
    const l = exTasks(t.id)[k];
    return icon(key, exW('tipTask')(k + 1, l && EX_CHECKS[l.id] ? exPts(l) : '?'), l ? p1T(l.title) : '');
  }).join('');
  const has = new Set((t.rules || '').split(/\s+/));
  const rules = Object.entries(EX_RULES).map(([key, w]) => icon(key, has.has(key) ? w[lang][0] : `${w[lang][0]} // ${exW('notHere')}`, w[lang][1], !has.has(key))).join('');
  return `<div class="exsign" aria-label="${esc(p1T(t.name))}"><hr><div class="num">${exNo(t)}</div><div class="of">${exNo(t)}/${String(all).padStart(2, '0')}</div>`
    + `<div class="bar" title="${esc(exW('passedN')(n, all))}"><i style="width:${(n / all) * 100}%"></i></div><hr>`
    + `<div class="ics">${tasks}</div><div class="ics">${rules}</div>`
    // the box in the corner: a black check once the chamber has been passed
    + `<div class="foot"><div class="wm" role="img" aria-label="Aperture Education"></div><span class="exok" role="img" title="${esc(ok ? exW('pass') : exW('notPassed'))}" aria-label="${esc(ok ? exW('pass') : exW('notPassed'))}">${ok ? EX_SVG('<path d="M10 25l9 9 19-21" stroke-width="5.5"/>') : ''}</span></div></div>`;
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
  if (!(await exStartDlg(t)) || exOn()) return;
  await vsSave();
  const now = Date.now(), end = now + EX_HOURS * 3600000, n = Math.max(0, ...exPast(t.id).map((x) => x.n)) + 1;
  // the app locks first (study.js): no lock, no test
  if (!(await studyTestLock(end))) return toast(exW('noLock'));
  saveProfile({ exam: { id: t.id, n, start: now, end, at: 1, sub: {} } });
  flushProfile();
  // an unfinished test of the same number may have left files behind (its result never got saved): they'd be a head start
  for (let k = 1; k <= 4; k++) await vsApi('POST', '/api/cpp/file/delete', { kind: 'exam', name: exFile(profile.exam, k) });
  P1.want = null;
  EX.told = 0;
  EX.fail = null;
  exTick();
  exRoom(1);
  toast(exW(STUDY.strict ? 'lockedStrict' : 'locked'));
}
// before it begins: what it entails (the lock, and strict mode, which can be switched right here), and are you sure
function exStartDlg(t) {
  $('.dlg.pop')?.remove();
  const s = STUDY.locked && !STUDY.test, longer = STUDY.until > Date.now() + EX_HOURS * 3600000 + 60000;
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop studydlg" id="exGo"><form class="dlgbox"><div class="t">APERTURE EDUCATION // ${exW('test')} // ${esc(p1T(t.name).toUpperCase())}</div><div class="b">
    <div class="note">${exW('startQ')}</div>
    <div class="note">${exW('lockQ')[EX_OS]} ${exW('lockEnd')}${s ? ` ${exW('sessionQ')(hhmm(STUDY.until), longer)}${STUDY.brk ? ` ${exW('brkQ')}` : ''}` : ''}</div>
    <div class="ststrict"><span>${exW('strictT')}</span><div class="seg2" id="exStrictSeg"><button type="button" class="cmd" data-st="1">[ ON ]</button><button type="button" class="cmd" data-st="0">[ OFF ]</button></div></div>
    <div class="strictwarn" id="exStrictWarn"></div><div class="sttm" data-tm hidden></div>
    <div class="stq">&gt; ${exW('ready')}</div>
    <div class="act"><button type="button" class="cmd" id="exGoNo">[ ${exW('cancel')} ]</button><button type="submit" class="cmd hot" id="exGoYes">[ ${exW('start')} ]</button></div>
  </div></form></div>`);
  const dlg = $('#exGo');
  // strict mode, the same switch as in OPTIONS and the study setup. when it's on the window says so in red
  const draw = () => {
    $$('#exStrictSeg [data-st]', dlg).forEach((b) => b.classList.toggle('on', (b.dataset.st === '1') === strictOn()));
    $('#exStrictWarn').innerHTML = strictOn() ? exW('strictQ')(STUDY.tm) : '';
    $('.dlgbox', dlg).classList.toggle('strict', strictOn());
    tmDraw();
  };
  $('#exStrictSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    saveProfile({ studyStrict: b.dataset.st === '1' });
    studyOpts();
    draw();
    if (view === 'course' && P1.page === 'exam') exPage(); // the rules beside it say it too
  });
  draw();
  tmCheck().then(() => $('#exGo') && draw());
  setTimeout(() => $('#exGoYes').focus(), 30);
  return new Promise((done) => {
    $('#exGoNo').addEventListener('click', () => { dlg.remove(); done(false); });
    dlg.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); dlg.remove(); done(true); });
  });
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
  // the lock comes off (study.js)
  studyTestDone();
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

// ---- chambers 02 to 06: what they share ----
// the numbers right after a pattern, all of them in order (the pattern's group is the number)
const exGrab = (r, re) => [...p1N(r.out).matchAll(re)].map((m) => Number(m[1].replace(',', '.')));
// the output from the first of these labels to the first end label after it (or to the end)
function exSeg(out, from, to = []) {
  const o = p1N(out), at = Math.min(...[].concat(from).map((w) => o.indexOf(w)).filter((i) => i >= 0));
  if (!Number.isFinite(at)) return '';
  const rest = o.slice(at), end = Math.min(...[].concat(to).map((w) => rest.indexOf(w, 1)).filter((i) => i > 0), rest.length);
  return rest.slice(0, end);
}
// everything printed before the first of these labels (all of it when there's none)
function exBefore(out, labels) {
  const o = p1N(out), at = Math.min(...[].concat(labels).map((w) => o.indexOf(w)).filter((i) => i >= 0));
  return Number.isFinite(at) ? o.slice(0, at) : o;
}
// the last number on every line that has `re` (and not `not`)
const exLast = (r, re, not) => p1N(r.out).split('\n').filter((s) => re.test(s) && !not?.test(s)).map((s) => p1Nums(s).at(-1)).filter((x) => x != null);
// the numbers after the last ":" of every line ("Sezona 2: 5" → 5)
const exAfterColons = (s) => s.split('\n').flatMap((x) => p1Nums(x.slice(x.lastIndexOf(':') + 1)));
// do the numbers `want` show up in `got` in this order (each one within tol)
function exInOrder(got, want, tol = 0.011) {
  let j = 0;
  for (const x of got) if (j < want.length && Math.abs(x - want[j]) <= tol) j++;
  return j === want.length;
}
const exMean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const exR = (xs) => exNums(xs.map((x) => (Number.isFinite(x) ? Math.round(x * 1000) / 1000 : x)));
const exYes = (n) => `${'y\n'.repeat(n)}n\n`;
const exWrongs = (r) => (p1N(r.out).match(/pogres|neisprav|nevazec|nepoznat|wrong|invalid/g) || []).length;
const exIs = (what, want, got) => (got === want ? null : p1Bad(`${what.bs} treba biti ${want}, a ispisano je ${got ?? 'ništa'}.`, `${what.en} should be ${want}, it printed ${got ?? 'nothing'}.`));
function exNear(what, want, got) {
  if (p1Near(got, want)) return null;
  const whole = got === Math.trunc(want) && want % 1;
  return p1Bad(`${what.bs} treba biti ${exR([want])}, a ispisano je ${got ?? 'ništa'}.${whole ? ' To je cjelobrojno dijeljenje.' : ''}`, `${what.en} should be ${exR([want])}, it printed ${got ?? 'nothing'}.${whole ? ' That is a whole-number division.' : ''}`);
}
function exHasAll(r, words) {
  const o = p1N(r.out), miss = words.filter((w) => !o.includes(w));
  return miss.length ? p1Bad(`U ispisu nedostaje: ${miss.join(', ')}.`, `Not in the output: ${miss.join(', ')}.`) : null;
}
// how a game ended, by the last word about it: 'win', 'loss' or null
function exEnd(r) {
  const o = p1N(r.out), at = (ws) => Math.max(...ws.map((w) => o.lastIndexOf(w)));
  const win = at(['pobijed', 'pobjed', 'cestit', 'you win', 'you won']), loss = at(['izgubi', 'poraz', 'gubitak', 'you lose', 'you lost']);
  return win < 0 && loss < 0 ? null : win > loss ? 'win' : 'loss';
}
// the games played again by the rules with what the program itself printed (play(r, i) gives end, used and all): every one
// the rules end like `kind` ends there, as a win or a loss (as), and right then. w: what one move is called
function exEnds(rs, runs, play, kind, as, none, w) {
  let seen = 0;
  for (const i of runs) {
    const r = rs[i], g = play(r, i), got = exEnd(r);
    if (g.end === 'early' && got === as) return p1Bad(`Igra je završila prerano, poslije ${g.all.length}. ${w.bs}.`, `The game ended too soon, after ${w.en} ${g.all.length}.`);
    if (g.end !== kind) continue;
    seen++;
    if (got !== as) return as === 'win' ? p1Bad('Na kraju treba pisati da je igrač pobijedio.', 'At the end it should say that the player won.') : p1Bad('Na kraju treba pisati da je igrač izgubio.', 'At the end it should say that the player lost.');
    if (g.all.length !== g.used) return p1Bad(`Igra treba stati poslije ${g.used}. ${w.bs}, a bilo ih je ${g.all.length}.`, `The game should stop after ${w.en} ${g.used}, there were ${g.all.length}.`);
    const dead = exDead(r);
    if (dead) return dead;
  }
  return seen ? null : none;
}
// the functions in the code: name, what's between the () and the body (comments and strings left out)
function exFns(code) {
  const c = p1Strip(code), out = [], re = /\b([A-Za-z_]\w*)\s*\(([^()]*)\)\s*(?:const\s*)?\{/g;
  let m;
  while ((m = re.exec(c))) {
    if (/^(if|for|while|switch|catch|return)$/.test(m[1])) continue;
    let depth = 0, i = m.index + m[0].length - 1;
    for (; i < c.length; i++) {
      if (c[i] === '{') depth++;
      else if (c[i] === '}' && --depth === 0) break;
    }
    out.push({ name: m[1], args: m[2], body: c.slice(m.index + m[0].length, i) });
    re.lastIndex = i;
  }
  return out;
}
// recursion like the task wants it: at least `least` functions call themselves, and loops only in main (with oneNum, also
// in functions that get no pointer, like the check of one number)
function exRecMain(code, least = 1, oneNum = false) {
  const loops = exFns(code).filter((f) => f.name !== 'main' && exLoops(f.body) && !(oneNum && !f.args.includes('*'))).map((f) => f.name);
  if (loops.length) return p1Bad(`Petlje su dozvoljene samo u main funkciji${oneNum ? ' i u provjeri jednog broja' : ''}, a ima ih u: ${loops.join(', ')}.`, `Loops are only allowed in main${oneNum ? ' and in the check of one number' : ''}, there are some in: ${loops.join(', ')}.`);
  const rec = p1Recursive(code);
  if (rec.length >= least) return null;
  if (!rec.length) return p1Bad('Nema rekurzivne funkcije (one koja poziva samu sebe).', "There's no recursive function (one that calls itself).");
  return p1Bad(`Rekurzivnih funkcija treba biti bar ${least}, a ima ih ${rec.length} (${rec.join(', ')}).`, `There should be at least ${least} recursive functions, there are ${rec.length} (${rec.join(', ')}).`);
}
// marks that come up in every struct task: the struct with its member functions (a name, or [name, another spelling that
// counts too]), no memory left, no brackets
function exMStruct(pts, st, fns) {
  const names = fns.map((f) => [].concat(f)[0]).join(', ');
  return { pts, name: p1Bad(`struct ${st} ima funkcije članice ${names}`, `struct ${st} has the member functions ${names}`), code: (code) => {
    const miss = [[`struct ${st}`, new RegExp(`\\bstruct\\s+${st}\\b`)], ...fns.map((f) => [[].concat(f)[0], new RegExp(`\\b(?:${[].concat(f).join('|')})\\s*\\(`)])].filter(([, re]) => !p1Has(code, re)).map(([f]) => f);
    return miss.length ? p1Bad(`Nedostaje: ${miss.join(', ')}.`, `Missing: ${miss.join(', ')}.`) : null;
  } };
}
const exMMem = (pts, need, runs) => ({ pts, need, name: p1Bad('Sva memorija je dealocirana', 'All the memory gets deleted'), runs, end: true,
  check: (r) => (r.leaks ? p1Bad(`Nikad nije obrisano: ${r.leaks.bytes} B (blokova: ${r.leaks.blocks}). Za svaki new treba delete.`, `Never deleted: ${r.leaks.bytes} B (blocks: ${r.leaks.blocks}). Every new needs a delete.`) : null),
  code: (code) => (p1Has(code, /\bnew\b/) ? null : p1Bad('Nema dinamičke alokacije (new).', "There's no dynamic allocation (new).")) });
const exMNoBr = (pts, need) => ({ pts, need, name: p1Bad('Bez uglastih zagrada, samo aritmetika pokazivača', 'No square brackets, only pointer arithmetic'),
  code: (code) => { const bad = p1Brackets(code); return bad.length ? p1Bad(`Uglaste zagrade u redu: ${bad.join(', ')}.`, `Square brackets in line: ${bad.join(', ')}.`) : null; } });
// averages after the header. right: the values the program should make with rand(), raw: the ones the formula without its
// + at the end gives (rand() % 10 instead of rand() % 10 + 1), off: what that leaves out. when the program printed the raw
// ones, the averages go by those, so a wrong range only costs points once
const EX_AVG = ['prosje', 'average'];
const exShift = (r, right, raw, off) => { const ints = p1Ints(exBefore(r.out, EX_AVG)); return right && !p1Sub(ints, right) && p1Sub(ints, raw) ? off : 0; };
function exAvgsOk(r, want, right, raw, off) {
  const shift = exShift(r, right, raw, off), w = want.map((x) => x - shift), got = exAfterColons(exSeg(r.out, EX_AVG));
  return exInOrder(got, w) ? null : p1Bad(`Prosjeci trebaju biti ${exR(w)}, a ispisano je ${exR(got)}.`, `The averages should be ${exR(w)}, it printed ${exR(got)}.`);
}
// the number printed right after a name ("War: 5.33" → 5.33), the last time it shows up. "fiction" isn't the one in "non-fiction"
function exNamed(out, name) {
  const re = new RegExp(`(?<![a-z-])${p1N(name)}(?![a-z-])[^\\d\\n-]{0,8}?(-?\\d+(?:[.,]\\d+)?|-?nan|-?inf)`, 'g'), m = [...p1N(out).matchAll(re)].at(-1);
  return !m ? null : /nan|inf/.test(m[1]) ? NaN : Number(m[1].replace(',', '.'));
}
function exNamedOk(r, want, right, raw, off) {
  const shift = exShift(r, right, raw, off), w = Object.entries(want).map(([k, v]) => [k, v ? v - shift : 0]);
  const bad = w.filter(([k, v]) => !p1Near(exNamed(r.out, k), v)).map(([k]) => `${k}: ${exNamed(r.out, k) ?? '?'}`), say = w.map(([k, v]) => `${k}: ${exR([v])}`).join(', ');
  return bad.length ? p1Bad(`Treba ${say}, a ispisano je ${bad.join(', ')}.`, `It should be ${say}, it printed ${bad.join(', ')}.`) : null;
}

// chamber 02, task 1: the numbers it made, and what the rules say about them
const exT2Gen = (r) => exGrab(r, /generisan\w*\s*(?:broj)?\s*(?:je)?\s*:?\s*(\d+)/g);
function exT2Rule(gens) {
  const firsts = [];
  let threes = 0, stop = -1;
  for (const [i, n] of gens.entries()) {
    if (String(n).includes('5')) { stop = i; break; }
    if (String(n).includes('3')) threes++;
    else firsts.push(+String(n)[0]);
  }
  return { firsts, threes, stop };
}
const exT2Firsts = (r) => exLast(r, /prva\s+cifra|first\s+digit/);
const exT2Msgs = (r) => (p1N(r.out).match(/ne\s+racuna|ne\s+uracunava|ne\s+broji|not\s+counted/g) || []).length;
// task 2: what the dice showed, and the game played again with that
const exT2Rolls = (r) => exGrab(r, /\b(?:pala|palo|pao|bacio|bacili)\b[^\d\n]{0,12}(\d+)/g);
const exT2Score = (r) => exGrab(r, /(?:novi|trenutni)\s+rezultat\w*[^\d\n-]{0,8}(-?\d+)/g);
function exT2Dice(r, i) {
  const all = exT2Rolls(r), sums = [];
  let s = 0, used = 0, six = 0, one = 0, end = 'eof';
  for (const k of EX_CHECKS.T2Z2.tests[i].stdin.split('\n').map((x) => x.trim().toLowerCase())) {
    if (k === 'n') { end = s >= 28 && s <= 30 ? 'nwin' : 'nloss'; break; }
    if (k !== 'y') continue;
    const d = all[used];
    if (d == null) { end = 'early'; break; }
    used++;
    s += d;
    sums.push(s);
    six = d === 6 ? six + 1 : 0;
    one = d === 1 ? one + 1 : 0;
    if (six === 3) { end = 'six'; break; }
    if (one === 3) { end = 'one'; break; }
    if (s > 30) { end = 'over'; break; }
  }
  return { all, sums, used, end };
}
const EX_ROLL = { bs: 'bacanja', en: 'roll' };
// task 3: the array it printed when it's as long as it should be, or the right one
const exArr = (r, from, to) => p1Ints(exSeg(r.out, from, to));
const EX_T2Z3 = [[8, -5, 99, 3, 32, 0, 12], [-100, 100, 50], [50], [-10, -20, -5, -30], [10, 20, 30, 40, 50], [-100, 100, 50]];
const exT2Arr = (r) => exArr(r, ['elementi'], ['najmanj', 'najvec', 'prosje', 'min', 'max']);
const exT2Own = (r, i) => { const a = exT2Arr(r); return a.length ? a : EX_T2Z3[i]; };

// chamber 03, task 1: what happened to every number: ok (taken), skip or stop
function exT3Seen(r) {
  const ev = [];
  for (const s of p1N(r.out).split('\n')) {
    const n = p1Ints(s)[0];
    if (n == null || /prosje|average/.test(s)) continue;
    const kind = /preskac|skip/.test(s) ? 'skip' : /pocinje|kraj|zavrs|stop|prekid/.test(s) ? 'stop' : /generisan|prihvac|broj/.test(s) ? 'ok' : null;
    if (!kind) continue;
    if (kind !== 'ok' && ev.at(-1)?.kind === 'ok' && ev.at(-1).n === n) ev.pop();
    ev.push({ kind, n });
  }
  return ev;
}
const exT3Kind = (n) => (String(n)[0] === '5' ? 'stop' : exMean([...String(n)].map(Number)) > 4 ? 'skip' : 'ok');
function exT3Check(r, kind) {
  const ev = exT3Seen(r), should = ev.filter((e) => exT3Kind(e.n) === kind);
  if (!ev.length) return p1Bad('Ne vidim nijedan broj ("Generisani broj: …").', 'I don\'t see any number ("Generisani broj: …").');
  const bad = should.filter((e) => e.kind !== kind).map((e) => e.n);
  if (!bad.length) return null;
  return kind === 'skip' ? p1Bad(`Prosjek cifara je veći od 4, pa treba preskočiti: ${exNums(bad)}.`, `The digit average is over 4, so these should be skipped: ${exNums(bad)}.`) : p1Bad(`Prosjek cifara nije veći od 4, pa treba prihvatiti: ${exNums(bad)}.`, `The digit average isn't over 4, so these should be taken: ${exNums(bad)}.`);
}
// task 2: the score after every guess, and whether it says it was a hit (not "niste pogodili")
const exT3Score = (r) => exGrab(r, /rezultat\w*[^\d\n-]{0,8}(-?\d+)/g);
const exT3Out = (r) => p1N(r.out).replace(/nis(?:te|i)\s+pogod\w*/g, '');
const exT3Hit = (o) => /pogodil|pogodio|pogodak|correct/.exec(o);
// task 3
const EX_T3Z3 = [[22, 5, 12, 36, 7, 37, 17, 11, 3, 27], [2, 4, 6, 8, 10], [1, 40, 39, 1, 1], [3, 5, 7, 9, 11, 13]];
const exT3Arr = (r) => exArr(r, ['elementi'], ['najvec', 'neparn', 'broj parnih', 'parnih']);
const exT3Own = (r, i) => { const a = exT3Arr(r); return a.length ? a : EX_T3Z3[i]; };

// chamber 04, task 1: the throws it printed (the last six numbers of every line with six or more, before the end)
function exT4Throws(r) {
  const o = p1N(r.out), at = o.search(/ukup|dobitn|total/);
  return (at < 0 ? o : o.slice(0, at)).split('\n').map((s) => p1Ints(s)).filter((x) => x.length >= 6).map((x) => x.slice(-6));
}
// how many times each number came up, sorted: "3,3" is a win, "2,4" and "6" aren't
const exT4Kind = (t) => Object.values(t.reduce((a, x) => ({ ...a, [x]: (a[x] || 0) + 1 }), {})).sort().join();
function exT4Not(r, kind) {
  const ts = exT4Throws(r), k = ts.findIndex((t) => exT4Kind(t) === kind);
  if (k < 0) return kind === '6' ? p1Bad('Ne vidim bacanje sa šest istih brojeva.', "I don't see the throw with six of the same.") : p1Bad('Ne vidim bacanje sa 4 + 2 ista broja.', "I don't see the throw with 4 + 2 of the same.");
  return k === ts.length - 1 ? p1Bad(`Program je stao na ${ts[k].join(' ')}, a to nije dobitak.`, `The program stopped at ${ts[k].join(' ')}, and that isn't a win.`) : null;
}
// task 2: rows, columns and the right matrix; what it printed, and what it should print by its own numbers
const EX_T4Z2 = [[2, 3, [3, 7, 1, 9, 2, 4]], [1, 1, [5]], [3, 2, [0, 0, 0, 9, 0, 0]], [1, 4, [8, 1, 6, 2]]];
function exT4Mat(r, i) {
  const [rows, cols, right] = EX_T4Z2[i], o = r.out;
  const first = p1Ints(exSeg(o, ['prva matrica', 'matrica'], ['najvec', 'maks', 'max', 'druga']));
  const m = first.length === rows * cols ? first : right;
  const max = [...Array(cols).keys()].map((j) => Math.max(...[...Array(rows).keys()].map((k) => m[k * cols + j])));
  const maxGot = p1Ints(exSeg(o, ['najvec', 'maks', 'max'], ['druga', 'prosje']));
  const second = p1Ints(exSeg(o, ['druga'], ['prosje', 'average']));
  const want2 = [...Array(rows)].flatMap(() => (maxGot.length === cols ? maxGot : max));
  return { first, max, maxGot, second, want2, avg: exMean(second.length === rows * cols ? second : want2) };
}
// task 3
const EX_T4Z3 = [[4, 7, -3, 13, 2, 9], [1, 4, 7], [17], [97, 0, 1, -7, 89], [1, 4, 9]];
const exT4Arr = (r) => exArr(r, ['elementi niza', 'elementi'], ['najmanj', 'najvec', 'nema', 'u nizu']);

// chamber 05, task 1: the numbers it printed before the end, and the end
const exT5List = (r) => { const o = p1N(r.out), at = o.search(/program|zavrs|kraj/); return p1Ints(at < 0 ? o : o.slice(0, at)); };
const exT5End = (r) => ({ x: p1After(r.out, ['sa brojem', 'brojem', 'zavrsio']), c: p1After(r.out, ['posljednje cifre', 'od posljednje', 'srednju cifru', 'srednja cifra']), s: p1After(r.out, ['ukupna suma', 'suma', 'zbir']) });
const exUniq = (n) => new Set(String(n)).size === String(n).length;
const exMid = (n) => Math.trunc(n / 10) % 10 > n % 10;
// task 2: the coins it printed, and the game played again with them
const exT5CoinsOf = (r) => [...p1N(r.out).matchAll(/\bpa[ol]\w*\s+(?:je\s+)?(?:na\s*)?:?\s*(glava|glave|pismo|pisma|g|p)\b/g)].map((m) => m[1][0]);
const exT5Score = (r) => exGrab(r, /trenutni\s+rezultat\w*[^\d\n-]{0,8}(-?\d+)/g);
function exT5Coins(r, i) {
  const all = exT5CoinsOf(r), sums = [];
  let s = 3, g = 0, p = 0, used = 0, end = 'eof';
  for (const k of EX_CHECKS.T5Z2.tests[i].stdin.split('\n').map((x) => x.trim().toLowerCase())) {
    if (k === 'n') { end = 'quit'; break; }
    if (k !== 'y') continue;
    const c = all[used];
    if (c == null) { end = 'early'; break; }
    used++;
    if (c === 'g') { s++; g++; p = 0; } else { s--; p++; g = 0; }
    sums.push(s);
    if (g === 3) { end = 'ggg'; break; }
    if (p === 3) { end = 'ppp'; break; }
    if (s >= 10) { end = 'ten'; break; }
    if (s <= 0) { end = 'zero'; break; }
  }
  return { all, sums, used, end };
}
const EX_TOSS = { bs: 'bacanja', en: 'toss' };
// task 3: every digit sum it printed (not the final one)
const exT5Steps = (r) => exLast(r, /rezultat\s+sume|suma\s+znamenki|suma\s+cifara|zbir\s+cifara/, /finaln|konacn/);
const exT5Final = (r) => p1After(r.out, ['finalna suma', 'finaln', 'konacn']);
const exDsum = (n) => [...String(n)].reduce((a, c) => a + +c, 0);
const EX_T5Z3 = [68999, 546, 100000, 145, 99999];
// task 4: what rand() gives in every run (the ratings are those + 1)
const EX_T5Z4 = [[7, 0, 8, 1, 6, 2, 5, 3, 4, 9, 0, 7, 9, 0, 7, 8, 5, 0, 1, 7, 4, 0, 4, 5, 2, 6], [3, 8], [9, 0, 0, 0]];

// chamber 06, task 1: every number it made and what it said about it ('in', 'out' or 'stop')
function exT6Gen(r) {
  const ls = p1N(r.out).split('\n'), ev = [];
  ls.forEach((s, k) => {
    const m = /generisan\w*\s*(?:broj)?\s*(?:je)?\s*:?\s*(\d+)(.*)/.exec(s);
    if (!m) return;
    const say = m[2] + (ls[k + 1] && !/generisan/.test(ls[k + 1]) ? ` ${ls[k + 1]}` : '');
    ev.push({ n: +m[1], say: /prekid|kraj|stop|zavrs|samo neparne/.test(say) ? 'stop' : /ne\s+ulazi|ne\s+racuna|ne\s+uracun|nije/.test(say) ? 'out' : /ulazi|uracun|dodan|sum/.test(say) ? 'in' : null });
  });
  return ev;
}
const exDigits = (n, odd) => [...String(n)].every((c) => c % 2 === (odd ? 1 : 0));
// the numbers before the first one with only odd digits
const exT6Before = (ns) => { const k = ns.findIndex((n) => exDigits(n, true)); return k < 0 ? ns : ns.slice(0, k); };
// task 2: the cards it printed, and the game played again with them. the scores: the 10 at the start and repeats left out
const exT6CardsOf = (r) => exGrab(r, /\bkart\w*\s*(?:je)?\s*:?\s*(\d+)/g);
const exT6Score = (r) => exGrab(r, /rezultat\w*[^\d\n-]{0,8}(-?\d+)/g);
const exT6Pts = (xs) => [10, ...xs].filter((x, k, a) => !k || x !== a[k - 1]).slice(1);
function exT6Cards(r, i) {
  const all = exT6CardsOf(r), sums = [], moves = EX_CHECKS.T6Z2.tests[i].stdin.split('\n').map((x) => x.trim().toLowerCase());
  let s = 10, kings = 0, used = 0, m = 0, end;
  for (;;) {
    const c = all[used];
    if (c == null) { end = 'early'; break; }
    used++;
    s += c <= 10 ? c : c <= 13 ? -1 : 0;
    sums.push(s);
    kings = c === 13 ? kings + 1 : 0;
    if (kings === 4) { end = 'kings'; break; }
    if (s >= 20 && s <= 23) { end = 'win'; break; }
    if (s > 23) { end = 'over'; break; }
    if (s < 5) { end = 'under'; break; }
    let k;
    do k = moves[m++]; while (k != null && k !== 'y' && k !== 'n');
    if (k == null) { end = 'eof'; break; }
    if (k === 'n') { end = 'quit'; break; }
  }
  return { all, sums, used, end };
}
const EX_CARD = { bs: 'karte', en: 'card' };
// task 3: every "Djelioci broja N: ..." line (N and the list) and every sum
const exT6Divs = (r) => p1N(r.out).split('\n').map((s) => /djelioc\w*\s*(?:broja)?\s*(\d+)\s*:(.*)/.exec(s)).filter(Boolean).map((m) => ({ n: +m[1], ds: p1Ints(m[2]) }));
const exT6Sums = (r) => exGrab(r, /\bzbir\w*\s*(?:je)?\s*:?\s*(-?\d+)/g);
const exDivs = (n) => [...Array(Math.max(0, n)).keys()].map((d) => d + 1).filter((d) => n % d === 0);
const exSigma = (n) => exDivs(n).reduce((a, b) => a + b, 0);
const EX_T6Z3 = [17, 6, 100, 9, 40];
const EX_T6Z4 = [[4, 3, 2, 3, 1, 2, 4], [0, 4], [4, 0, 0, 0, 0]];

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

  // ---- chamber 02 ----
  // the numbers are rand() % 9999 + 1. the last number of every run ends the program with the formula wrong too, so a
  // wrong range only costs the points for the range
  T2Z1: {
    tests: [{ rand: [1246, 7, 8800, 1233, 3, 1508] }, { rand: [4554] }, { rand: [999, 2221, 3549] }, { rand: [9998, 0, 4] }],
    // 1247 8 8801 1234 4 1509 / 4555 / 1000 2222 3550 (a 3 and a 5) / 9999 1 5
    marks: [
      { pts: 3, name: p1Bad('Brojevi su od 1 do 9999', 'The numbers go from 1 to 9999'), runs: [3], end: true, check: (r) => { const got = exT2Gen(r); return exSame(got, [9999, 1, 5]) ? null : p1Bad(`Brojevi trebaju biti 9999, 1, 5, a ispisano je ${exNums(got)}. Formula je rand() % 9999 + 1.`, `The numbers should be 9999, 1, 5, it printed ${exNums(got)}. The formula is rand() % 9999 + 1.`); } },
      { pts: 3, name: p1Bad('Ispisuje se prva cifra svakog uračunatog broja', 'The first digit of every counted number gets printed'), runs: [0], check: (r) => {
        const gens = exT2Gen(r), want = gens.length ? exT2Rule(gens).firsts : [1, 8, 8, 4], got = exT2Firsts(r);
        return exSame(got, want) ? null : p1Bad(`Prve cifre trebaju biti ${exNums(want)}, a ispisano je ${exNums(got)}.`, `The first digits should be ${exNums(want)}, it printed ${exNums(got)}.`);
      } },
      { pts: 3, name: p1Bad('Broj sa cifrom 3 se ne računa, i to piše', "A number with a 3 isn't counted, and it says so"), runs: [0], check: (r) => {
        const want = exT2Rule(exT2Gen(r)).threes, got = exT2Msgs(r);
        return want && got === want ? null : p1Bad(`"Uneseni broj se ne racuna." treba pisati ${want || 1} put(a), a piše ${got}.`, `"Uneseni broj se ne racuna." should be there ${want || 1} time(s), it's there ${got}.`);
      } },
      { pts: 3, name: p1Bad('Program staje na prvom broju sa cifrom 5 (i kad ima i 3)', 'The program stops at the first number with a 5 (also when it has a 3)'), runs: [0, 2], end: true, check: (r) => {
        const gens = exT2Gen(r), g = exT2Rule(gens);
        if (g.stop < 0) return p1Bad(`Program ne staje na broju sa cifrom 5 (ispisano je: ${exNums(gens.slice(0, 8))}).`, `The program doesn't stop at a number with a 5 (it printed: ${exNums(gens.slice(0, 8))}).`);
        if (g.stop < gens.length - 1) return p1Bad(`Program treba stati na ${gens[g.stop]}, a nastavio je dalje.`, `The program should stop at ${gens[g.stop]}, it kept going.`);
        if (exT2Msgs(r) > g.threes) return p1Bad(`${gens[g.stop]} ima cifru 5, pa program staje i ne piše da se broj ne računa.`, `${gens[g.stop]} has a 5, so the program stops and doesn't say the number isn't counted.`);
        return p1After(r.out, ['prosjek', 'prosjecn', 'average'], true) == null ? p1Bad('Na kraju nema prosjeka.', "There's no average at the end.") : null;
      } },
      // goes by the first digits it printed itself
      { pts: 3, name: p1Bad('Prosjek prvih cifara je tačan, i sa decimalama (0 kad ništa nije uračunato)', 'The average of the first digits is right, decimals too (0 when nothing was counted)'), runs: [0, 1], check: (r) => {
        const f = exT2Firsts(r), want = f.length ? exMean(f) : exMean(exT2Rule(exT2Gen(r)).firsts);
        return exNear(p1Bad('Prosjek', 'The average'), want, p1After(r.out, ['prosjek', 'prosjecn', 'average'], true));
      } },
    ],
  },
  // the dice is rand() % 6 + 1. everything about the game goes by the rolls the program printed
  T2Z2: {
    tests: [
      { rand: [5, 4, 5, 4, 5], stdin: exYes(5) }, // 6 5 6 5 6: 28, then n: a win
      { rand: [5, 4, 5, 4, 5, 4], stdin: exYes(8) }, // ... 33 after the 6th roll: a loss
      { rand: [5, 5, 5], stdin: exYes(5) }, // three sixes
      { rand: [0, 0, 0], stdin: exYes(4) }, // three ones
      { rand: [3, 3], stdin: 'y\ny\nn\n' }, // 4 4: 8, then n: a loss
      { rand: [2], stdin: 'x\n5\ny\nn\n' }, // two wrong keys, then a 3
      { rand: [5, 5, 4, 5, 5, 0], stdin: exYes(6) }, // 30 exactly, then n: a win
      { rand: [5, 5, 4, 5, 5, 1], stdin: exYes(7) }, // 31: a loss
    ],
    marks: [
      { pts: 2, name: p1Bad('Kockica daje brojeve od 1 do 6 i ispisuje se šta je palo', 'The dice gives 1 to 6 and prints what came up'), runs: [0, 3], check: (r, i) => {
        const want = i ? [1, 1, 1] : [6, 5, 6, 5, 6], got = exT2Rolls(r).slice(0, want.length);
        return exSame(got, want) ? null : p1Bad(`Treba pasti ${exNums(want)}, a ispisano je ${exNums(got)}. Formula je rand() % 6 + 1.`, `It should roll ${exNums(want)}, it printed ${exNums(got)}. The formula is rand() % 6 + 1.`);
      } },
      { pts: 4, name: p1Bad('Rezultat sabira sve što je palo', 'The score adds up everything that came up'), runs: [0, 6], check: (r, i) => {
        const g = exT2Dice(r, i), got = exT2Score(r).slice(0, g.sums.length);
        if (g.sums.length < 2) return p1Bad(`Ne vidim dovoljno bacanja (palo je: ${exNums(g.all)}).`, `I don't see enough rolls (rolls: ${exNums(g.all)}).`);
        return exSame(got, g.sums) ? null : p1Bad(`Za ${exNums(g.all.slice(0, g.used))} rezultat treba biti ${exNums(g.sums)}, a ispisano je ${exNums(got)}.`, `For ${exNums(g.all.slice(0, g.used))} the score should be ${exNums(g.sums)}, it printed ${exNums(got)}.`);
      } },
      { pts: 3, name: p1Bad('Na n pobjeđuje rezultat od 28 do 30', 'On n, a score from 28 to 30 wins'), whole: (rs) => exEnds(rs, [0, 6], exT2Dice, 'nwin', 'win', p1Bad('Nijedna igra nije došla do 28 – 30.', 'No game got to 28 – 30.'), EX_ROLL) },
      { pts: 1, name: p1Bad('Na n gubi rezultat ispod 28', 'On n, a score under 28 loses'), whole: (rs) => exEnds(rs, [4], exT2Dice, 'nloss', 'loss', p1Bad('Nijedna igra nije završila na n ispod 28.', 'No game ended on n under 28.'), EX_ROLL) },
      { pts: 3, name: p1Bad('Preko 30 je poraz, i igra staje', 'Over 30 loses, and the game stops'), whole: (rs) => exEnds(rs, [1, 7], exT2Dice, 'over', 'loss', p1Bad('Nijedna igra nije prešla 30.', 'No game went over 30.'), EX_ROLL) },
      { pts: 3, name: p1Bad('Tri šestice zaredom su pobjeda', 'Three sixes in a row win'), whole: (rs) => exEnds(rs, [2], exT2Dice, 'six', 'win', p1Bad('Tri šestice zaredom nikad ne padnu.', 'Three sixes in a row never come up.'), EX_ROLL) },
      { pts: 2, name: p1Bad('Tri jedinice zaredom su poraz', 'Three ones in a row lose'), whole: (rs) => exEnds(rs, [3], exT2Dice, 'one', 'loss', p1Bad('Tri jedinice zaredom nikad ne padnu.', 'Three ones in a row never come up.'), EX_ROLL) },
      { pts: 2, name: p1Bad('Pogrešan znak: poruka, a kockica se ne baca', 'A wrong key: a message, and no roll'), runs: [5], check: (r) => {
        if (exWrongs(r) < 2) return p1Bad('Za "x" i za "5" treba ispisati "Ups, unijeli ste pogresni znak!".', 'For "x" and for "5" it should print "Ups, unijeli ste pogresni znak!".');
        return exT2Rolls(r).length === 1 ? null : p1Bad('Kod pogrešnog znaka se kockica ne baca.', "The dice isn't rolled on a wrong key.");
      } },
    ],
  },
  // the elements are rand() % 201 - 100. min, max and the average go by the elements it printed
  T2Z3: {
    tests: [
      { stdin: '7\n', rand: [108, 95, 199, 103, 132, 100, 112] }, // 8 -5 99 3 32 0 12
      { stdin: '0\n51\n3\n', rand: [0, 200, 150] }, // 0 and 51 aren't allowed
      { stdin: '1\n', rand: [150] }, // 50
      { stdin: '4\n', rand: [90, 80, 95, 70] }, // -10 -20 -5 -30
      { stdin: '5\n', rand: [110, 120, 130, 140, 150] }, // 10 20 30 40 50
      { stdin: '3\n', rand: [0, 200, 150] }, // -100 100 50
    ],
    marks: [
      { pts: 3, name: p1Bad('Elementi su od -100 do 100 i ispisani su', 'The elements go from -100 to 100 and get printed'), runs: [5], check: (r) => { const got = exT2Arr(r); return exSame(got, [-100, 100, 50]) ? null : p1Bad(`Elementi trebaju biti -100 100 50, a ispisano je ${exNums(got)}. Formula je rand() % 201 - 100.`, `The elements should be -100 100 50, it printed ${exNums(got)}. The formula is rand() % 201 - 100.`); } },
      { pts: 2, name: p1Bad('Veličina se unosi ponovo dok nije od 1 do 50', 'The size gets entered again until it is 1 to 50'), runs: [1], end: true, check: (r) => (exT2Arr(r).length === 3 ? null : p1Bad('Za 0 i 51 program treba pitati ponovo, pa niz ima 3 elementa.', 'For 0 and 51 the program should ask again, so the array has 3 elements.')) },
      { pts: 4, name: p1Bad('Najmanji broj je tačan', 'The smallest number is right'), runs: [0, 3, 4], check: (r, i) => exIs(p1Bad('Najmanji broj', 'The smallest number'), Math.min(...exT2Own(r, i)), p1After(r.out, ['najmanji', 'minimum', 'min'])) },
      { pts: 4, name: p1Bad('Najveći broj je tačan', 'The biggest number is right'), runs: [0, 3, 4], check: (r, i) => exIs(p1Bad('Najveći broj', 'The biggest number'), Math.max(...exT2Own(r, i)), p1After(r.out, ['najveci', 'maksimum', 'max'])) },
      { pts: 4, name: p1Bad('Prosjek je tačan, i sa decimalama', 'The average is right, decimals too'), runs: [0, 2, 3], check: (r, i) => exNear(p1Bad('Prosjek', 'The average'), exMean(exT2Own(r, i)), p1After(r.out, ['prosjek', 'prosjecn', 'average'], true)) },
      { pts: 4, need: [2, 3, 4], name: p1Bad('Rekurzivne funkcije, petlje samo u main', 'Recursive functions, loops only in main'), code: (code) => exRecMain(code, 3) },
      exMNoBr(2, [2, 3, 4]),
      exMMem(2, [2, 3, 4], [0, 4]),
    ],
  },
  // the ratings are rand() % 10 + 1
  T2Z4: {
    tests: [
      { stdin: '2\nBreaking Bad\nCrime\nSAD\n3\n2\nFriends\nDrama\nComedy\nSAD\n2\n1\n', rand: [6, 2, 8, 9, 0, 3, 4, 5] }, // 7 3 9 / 10 1 4, and 5 6
      { stdin: '1\nLa Casa de Papel\nCrime\nSpanija\n1\n3\n', rand: [9, 0, 14] }, // 10 / 1 / 5
      { stdin: '1\nBridgerton\nHorror\nromance\nRomance\nVelika Britanija\n2\n2\n', rand: [1, 2, 3, 4] }, // two wrong genres: 2 3 / 4 5
    ],
    marks: [
      exMStruct(4, 'Serija', ['unos', 'ispis', 'dealokacija', ['getAveragesBySeasons', 'getAveragesBySesons']]),
      { pts: 6, name: p1Bad('Unos i ispis podataka, i sa razmacima', 'Entering and printing the data, with spaces too'), runs: [0, 1], check: (r, i) => exHasAll(r, i ? ['la casa de papel', 'spanija'] : ['breaking bad', 'friends', 'sad']) },
      { pts: 5, name: p1Bad('Pogrešan žanr se unosi ponovo', 'A wrong genre gets entered again'), runs: [2], check: (r) => (p1N(r.out).includes('velika britanija') ? null : p1Bad('Za "Horror" i "romance" program treba ponovo tražiti žanr (pa je država Velika Britanija).', 'For "Horror" and "romance" the program should ask for the genre again (so the country is Velika Britanija).')) },
      { pts: 6, name: p1Bad('Ocjene su random od 1 do 10 i ispisane su', 'The ratings are random from 1 to 10 and get printed'), runs: [0, 1], check: (r, i) => {
        const want = i ? [10, 1, 5] : [7, 3, 9, 10, 1, 4, 5, 6];
        return p1Sub(p1Ints(exBefore(r.out, EX_AVG)), want) ? null : p1Bad(`Ocjene trebaju biti ${want.join(' ')} (rand() % 10 + 1), a nisu sve u ispisu.`, `The ratings should be ${want.join(' ')} (rand() % 10 + 1), not all of them are in the output.`);
      } },
      { pts: 9, name: p1Bad('getAveragesBySeasons: prosjek svake sezone', 'getAveragesBySeasons: the average of every season'), runs: [0, 1], check: (r, i) => (i ? exAvgsOk(r, [10, 1, 5], [10, 1, 5], [9, 0, 4], 1) : exAvgsOk(r, [19 / 3, 5, 5.5], [7, 3, 9, 10, 1, 4, 5, 6], [6, 2, 8, 9, 0, 3, 4, 5], 1)) },
      exMMem(5, [1, 4], [0, 1]),
      exMNoBr(5, [1, 3, 4]),
    ],
  },

  // ---- chamber 03 ----
  // the numbers are rand() % 10000. every number that stops a run has a digit average of 4 or less, so the order of the
  // two checks doesn't change anything
  T3Z1: {
    tests: [{ rand: [1203, 9999, 4000, 12, 80, 5123] }, { rand: [5010] }, { rand: [7777, 1001, 33, 51] }, { rand: [9999, 0, 10, 5000] }],
    marks: [
      { pts: 2, name: p1Bad('Brojevi su od 0 do 9999', 'The numbers go from 0 to 9999'), runs: [3], end: true, check: (r) => { const got = exT3Seen(r).map((e) => e.n); return exSame(got, [9999, 0, 10, 5000]) ? null : p1Bad(`Brojevi trebaju biti 9999, 0, 10, 5000, a ispisano je ${exNums(got)}. Formula je rand() % 10000.`, `The numbers should be 9999, 0, 10, 5000, it printed ${exNums(got)}. The formula is rand() % 10000.`); } },
      { pts: 3, name: p1Bad('Broj sa prosjekom cifara većim od 4 se preskače', 'A number with a digit average over 4 gets skipped'), runs: [0, 2], check: (r) => exT3Check(r, 'skip') },
      { pts: 3, name: p1Bad('Ostali brojevi se prihvate i ispišu', 'The other numbers get taken and printed'), runs: [0, 2], check: (r) => exT3Check(r, 'ok') },
      { pts: 2, name: p1Bad('Program staje na broju koji počinje sa 5', 'The program stops at a number that starts with 5'), runs: [0, 2], end: true, check: (r) => {
        const ev = exT3Seen(r), k = ev.findIndex((e) => String(e.n)[0] === '5');
        if (k < 0) return p1Bad('Program ne staje na broju koji počinje cifrom 5.', "The program doesn't stop at a number that starts with 5.");
        if (k < ev.length - 1) return p1Bad(`Program treba stati na ${ev[k].n}, a nastavio je dalje.`, `The program should stop at ${ev[k].n}, it kept going.`);
        return ev[k].kind === 'stop' ? null : p1Bad(`${ev[k].n} se ne računa: treba ispisati "Broj ${ev[k].n} pocinje cifrom 5. Kraj programa."`, `${ev[k].n} isn't counted: it should print "Broj ${ev[k].n} pocinje cifrom 5. Kraj programa."`);
      } },
      // goes by the numbers it took itself
      { pts: 3, name: p1Bad('Prosjek zadnjih cifara je tačan, i sa decimalama', 'The average of the last digits is right, decimals too'), runs: [0, 2], check: (r, i) => {
        const ok = exT3Seen(r).filter((e) => e.kind === 'ok').map((e) => e.n % 10), want = ok.length ? exMean(ok) : i ? 2 : 1.25;
        return exNear(p1Bad('Prosjek', 'The average'), want, p1After(r.out, ['prosjek', 'prosjecn', 'average'], true));
      } },
      { pts: 2, name: p1Bad('Kad nijedan broj nije prihvaćen, prosjek je 0', 'When no number was taken, the average is 0'), runs: [1], end: true, check: (r) => exIs(p1Bad('Prosjek', 'The average'), 0, p1After(r.out, ['prosjek', 'prosjecn', 'average'], true)) },
    ],
  },
  // the number is rand() % 50 + 1. the guesses give the same points when it's one less (rand() % 50), so only the range
  // run cares about that
  T3Z2: {
    tests: [
      { rand: [24], stdin: '30\n22\n40\n25\n-1\n' }, // 25: 2, 3, 0 points, three misses (25 never gets read)
      { rand: [9], stdin: '1\n10\n9\n-1\n' }, // 10: 1 point, then the hit
      { rand: [49], stdin: '-1\n' }, // over right away
      { rand: [0], stdin: '60\n0\n9\n12\n5\n1\n-1\n' }, // 1: 60 and 0 aren't guesses, then 1, 0 and 2 points
      { rand: [19], stdin: '13\n10\n-1\n' }, // 20: 2 and 1 points
      { rand: [49], stdin: '50\n-1\n' }, // 50: a hit
    ],
    marks: [
      { pts: 2, name: p1Bad('Broj je od 1 do 50', 'The number goes from 1 to 50'), runs: [5], check: (r) => (exT3Hit(exT3Out(r)) ? null : p1Bad('Zamišljeni broj je 50, a "50" nije pogodak. Formula je rand() % 50 + 1.', 'The number is 50, and "50" isn\'t a hit. The formula is rand() % 50 + 1.')) },
      { pts: 7, name: p1Bad('Bodovi po razlici: 3, 2, 1 ili 0', 'Points by the difference: 3, 2, 1 or 0'), runs: [0, 4], check: (r, i) => {
        const want = i ? [2, 3] : [2, 5, 5], got = exT3Score(r).slice(0, want.length), say = EX_CHECKS.T3Z2.tests[i].stdin.split('\n').slice(0, want.length).join(', ');
        return exSame(got, want) ? null : p1Bad(`Za ${say} (broj je ${i ? 20 : 25}) rezultat treba biti ${exNums(want)}, a ispisano je ${exNums(got)}.`, `For ${say} (the number is ${i ? 20 : 25}) the score should be ${exNums(want)}, it printed ${exNums(got)}.`);
      } },
      { pts: 3, name: p1Bad('Pogodak završava igru', 'A hit ends the game'), runs: [1], end: true, check: (r) => {
        const o = exT3Out(r), m = exT3Hit(o);
        if (!m) return p1Bad('Ne vidim "Pogodili ste broj!".', 'I don\'t see "Pogodili ste broj!".');
        return /\bunes|pogodi\s+broj|guess/.test(o.slice(m.index + m[0].length)) ? p1Bad('Poslije pogotka igra treba završiti, a pita za novi broj.', 'After a hit the game should end, it asks for another number.') : null;
      } },
      { pts: 3, name: p1Bad('Tri promašaja zaredom završavaju igru', 'Three misses in a row end the game'), runs: [0, 3], end: true, check: (r) => {
        if (exT3Hit(exT3Out(r))) return p1Bad('Igra treba završiti poslije trećeg promašaja, a nastavila je.', 'The game should end after the third miss, it went on.');
        return /tri puta|3 puta|zaredom|three/.test(p1N(r.out)) ? null : p1Bad('Ne vidim "Tri puta zaredom niste pogodili!".', 'I don\'t see "Tri puta zaredom niste pogodili!".');
      } },
      { pts: 2, name: p1Bad('-1 završava igru', '-1 ends the game'), runs: [2, 4], end: true, check: (r, i) => exIs(p1Bad('Broj osvojenih bodova', 'The points won'), i === 4 ? 3 : 0,p1After(r.out, ['osvojenih', 'ukupno', 'konacn'])) },
      { pts: 3, name: p1Bad('Broj van 1 – 50 nije pokušaj', "A number outside 1 – 50 isn't a guess"), runs: [3], check: (r) => {
        if ((p1N(r.out).match(/mora biti|izvan|opseg|pogres|nije u|invalid|between/g) || []).length < 2) return p1Bad('Za 60 i za 0 treba ispisati "Broj mora biti od 1 do 50!".', 'For 60 and for 0 it should print "Broj mora biti od 1 do 50!".');
        const got = exT3Score(r).slice(0, 3);
        return exSame(got, [1, 1, 3]) ? null : p1Bad(`60 i 0 nisu pokušaji, pa rezultat treba biti 1, 1, 3, a ispisano je ${exNums(got)}.`, `60 and 0 aren't guesses, so the score should be 1, 1, 3, it printed ${exNums(got)}.`);
      } },
    ],
  },
  // the elements are rand() % 40 + 1. the biggest odd one and the even count go by the elements it printed
  T3Z3: {
    tests: [
      { stdin: '10\n', rand: [21, 4, 11, 35, 6, 36, 16, 10, 2, 26] }, // 22 5 12 36 7 37 17 11 3 27
      { stdin: '3\n101\n5\n', rand: [1, 3, 5, 7, 9] }, // 2 4 6 8 10: no odd one
      { stdin: '5\n', rand: [0, 39, 38, 0, 0] }, // 1 40 39 1 1
      { stdin: '6\n', rand: [2, 4, 6, 8, 10, 12] }, // 3 5 7 9 11 13: no even one
    ],
    marks: [
      { pts: 3, name: p1Bad('Elementi su od 1 do 40 i ispisani su', 'The elements go from 1 to 40 and get printed'), runs: [2], check: (r) => { const got = exT3Arr(r); return exSame(got, [1, 40, 39, 1, 1]) ? null : p1Bad(`Elementi trebaju biti 1 40 39 1 1, a ispisano je ${exNums(got)}. Formula je rand() % 40 + 1.`, `The elements should be 1 40 39 1 1, it printed ${exNums(got)}. The formula is rand() % 40 + 1.`); } },
      { pts: 3, name: p1Bad('Veličina se unosi ponovo dok nije od 5 do 100', 'The size gets entered again until it is 5 to 100'), runs: [1], end: true, check: (r) => (exT3Arr(r).length === 5 ? null : p1Bad('Za 3 i 101 program treba pitati ponovo, pa niz ima 5 elemenata.', 'For 3 and 101 the program should ask again, so the array has 5 elements.')) },
      { pts: 6, name: p1Bad('Najveći neparni broj je tačan', 'The biggest odd number is right'), runs: [0, 2, 3], check: (r, i) => exIs(p1Bad('Najveći neparni broj', 'The biggest odd number'), Math.max(0, ...exT3Own(r, i).filter((x) => x % 2)), p1After(r.out, ['najveci neparan', 'najveci neparni', 'neparn', 'najveci'])) },
      { pts: 2, name: p1Bad('Bez neparnih brojeva je najveći neparni 0', 'With no odd numbers the biggest odd one is 0'), runs: [1], check: (r, i) => exIs(p1Bad('Najveći neparni broj', 'The biggest odd number'), Math.max(0, ...exT3Own(r, i).filter((x) => x % 2)), p1After(r.out, ['najveci neparan', 'najveci neparni', 'neparn', 'najveci'])) },
      { pts: 4, name: p1Bad('Broj parnih je tačan', 'The even count is right'), runs: [0, 1, 3], check: (r, i) => exIs(p1Bad('Broj parnih', 'The even count'), exT3Own(r, i).filter((x) => x % 2 === 0).length, p1After(r.out, ['broj parnih', 'parnih'])) },
      { pts: 3, need: [2, 4], name: p1Bad('Rekurzivne funkcije, petlje samo u main', 'Recursive functions, loops only in main'), code: (code) => exRecMain(code, 3) },
      exMNoBr(2, [2, 4]),
      exMMem(2, [2, 4], [0, 3]),
    ],
  },
  // the payments are rand() % 901 + 100
  T3Z4: {
    tests: [
      { stdin: 'Amar\nHodzic\n12345\nPolitehnicki fakultet\n2\n3\n', rand: [250, 20, 899, 0, 800, 400] }, // 350 120 999 / 100 900 500
      { stdin: 'Lejla\nBegic\n777\nFIT\n3\n1\n', rand: [0, 900, 1351] }, // 100 / 1000 / 550
      { stdin: 'Ena\nKovac\n1\nETF Sarajevo\n1\n4\n', rand: [1, 2, 3, 4] }, // 101 102 103 104
    ],
    marks: [
      exMStruct(4, 'Student', ['unos', 'ispis', 'dealokacija', 'izracunajProsjekPoSemestrima']),
      { pts: 6, name: p1Bad('Unos i ispis podataka, i sa razmacima', 'Entering and printing the data, with spaces too'), runs: [0, 2], check: (r, i) => exHasAll(r, i ? ['ena', 'kovac', 'etf sarajevo'] : ['amar', 'hodzic', '12345', 'politehnicki fakultet']) },
      { pts: 8, name: p1Bad('Uplate su random od 100 do 1000 i ispisane su', 'The payments are random from 100 to 1000 and get printed'), runs: [0, 1], check: (r, i) => {
        const want = i ? [100, 1000, 550] : [350, 120, 999, 100, 900, 500];
        return p1Sub(p1Ints(exBefore(r.out, EX_AVG)), want) ? null : p1Bad(`Uplate trebaju biti ${want.join(' ')} (rand() % 901 + 100), a nisu sve u ispisu.`, `The payments should be ${want.join(' ')} (rand() % 901 + 100), not all of them are in the output.`);
      } },
      { pts: 10, name: p1Bad('izracunajProsjekPoSemestrima: prosjek svakog semestra', 'izracunajProsjekPoSemestrima: the average of every semester'), runs: [0, 2], check: (r, i) => (i ? exAvgsOk(r, [102.5], [101, 102, 103, 104], [1, 2, 3, 4], 100) : exAvgsOk(r, [1469 / 3, 500], [350, 120, 999, 100, 900, 500], [250, 20, 899, 0, 800, 400], 100)) },
      { pts: 2, name: p1Bad('Jedan dinamički objekat: new Student', 'One dynamic object: new Student'), runs: [0], end: true, code: (code) => (!p1Has(code, /\bnew\s+Student\b/) || p1Has(code, /\bnew\s+Student\s*\[/) ? p1Bad('Treba jedan dinamički objekat (new Student), a ne niz.', 'There should be one dynamic object (new Student), not an array.') : null) },
      exMMem(5, [1, 3], [0, 2]),
      exMNoBr(5, [1, 2, 3]),
    ],
  },

  // ---- chamber 04 ----
  // every die is rand() % 6 + 1. a wrong range gives the same shapes, so only the first mark cares
  T4Z1: {
    tests: [
      { rand: [0, 1, 2, 3, 4, 5, 1, 1, 1, 1, 4, 4, 2, 2, 2, 5, 5, 0, 3, 0, 3, 0, 3, 0] }, // 1 2 3 4 5 6 / 2 2 2 2 5 5 / 3 3 3 6 6 1 / 4 1 4 1 4 1
      { rand: [5, 5, 5, 4, 4, 4] }, // 6 6 6 5 5 5 right away
      { rand: [2, 2, 2, 2, 2, 2, 1, 4, 1, 4, 1, 4] }, // six 3s, then 2 5 2 5 2 5
      { rand: [0, 0, 0, 1, 1, 2, 4, 4, 4, 5, 5, 5] }, // 1 1 1 2 2 3 (only one triple), then 5 5 5 6 6 6
    ],
    marks: [
      { pts: 3, name: p1Bad('Šest kockica od 1 do 6, i svako bacanje se ispiše', 'Six dice from 1 to 6, and every throw gets printed'), runs: [0], check: (r) => {
        const want = [1, 2, 3, 4, 5, 6, 2, 2, 2, 2, 5, 5, 3, 3, 3, 6, 6, 1, 4, 1, 4, 1, 4, 1], got = exT4Throws(r).flat().slice(0, 24);
        return got.length >= 6 && exSame(got, want.slice(0, got.length)) ? null : p1Bad(`Bacanja trebaju biti ${want.join(' ')}, a ispisano je ${got.join(' ') || 'ništa'}. Formula je rand() % 6 + 1.`, `The throws should be ${want.join(' ')}, it printed ${got.join(' ') || 'nothing'}. The formula is rand() % 6 + 1.`);
      } },
      { pts: 5, name: p1Bad('Program staje na prvom bacanju sa dva broja po tri puta', 'The program stops at the first throw with two numbers three times each'), runs: [1, 3], end: true, check: (r) => {
        const ts = exT4Throws(r), k = ts.findIndex((t) => exT4Kind(t) === '3,3');
        if (!ts.length) return p1Bad('Ne vidim nijedno bacanje.', "I don't see any throw.");
        if (k < 0) return p1Bad(`Program je stao na ${ts.at(-1).join(' ')}, a tu nisu dva broja po tri puta.`, `The program stopped at ${ts.at(-1).join(' ')}, and that isn't two numbers three times each.`);
        return k < ts.length - 1 ? p1Bad(`Program treba stati na ${ts[k].join(' ')}, a nastavio je dalje.`, `The program should stop at ${ts[k].join(' ')}, it kept going.`) : null;
      } },
      { pts: 2, name: p1Bad('4 + 2 ista nisu dobitak', "4 + 2 of the same isn't a win"), runs: [0], check: (r) => exT4Not(r, '2,4') },
      { pts: 2, name: p1Bad('Šest istih nije dobitak', "Six of the same isn't a win"), runs: [2], check: (r) => exT4Not(r, '6') },
      { pts: 3, name: p1Bad('Na kraju: broj bacanja i dobitna kombinacija', 'At the end: the number of throws and the winning one'), runs: [0, 1], check: (r) => {
        const ts = exT4Throws(r), tail = p1Ints(exSeg(r.out, ['ukup', 'dobitn', 'total']));
        if (!ts.length) return p1Bad('Ne vidim nijedno bacanje.', "I don't see any throw.");
        if (tail[0] !== ts.length) return p1Bad(`Bacanja je bilo ${ts.length}, a ispisano je ${tail[0] ?? 'ništa'}.`, `There were ${ts.length} throws, it printed ${tail[0] ?? 'nothing'}.`);
        return exSame(tail.slice(-6), ts.at(-1)) ? null : p1Bad(`Dobitna kombinacija je ${ts.at(-1).join(' ')}, a ispisano je ${tail.slice(1).join(' ') || 'ništa'}.`, `The winning throw is ${ts.at(-1).join(' ')}, it printed ${tail.slice(1).join(' ') || 'nothing'}.`);
      } },
    ],
  },
  // the matrix is rand() % 10. the column maximums, the second matrix and the average go by what the program printed
  T4Z2: {
    tests: [{ stdin: '2\n3\n', rand: [3, 7, 1, 9, 2, 4] }, { stdin: '0\n-2\n1\n1\n', rand: [5] }, { stdin: '3\n2\n', rand: [0, 0, 0, 9, 0, 0] }, { stdin: '1\n4\n', rand: [18, 11, 16, 12] }],
    marks: [
      { pts: 3, name: p1Bad('Matrica je random od 0 do 9 i ispisana je', 'The matrix is random from 0 to 9 and gets printed'), runs: [3], check: (r) => { const got = exT4Mat(r, 3).first; return exSame(got, [8, 1, 6, 2]) ? null : p1Bad(`Matrica treba biti 8 1 6 2, a ispisano je ${got.join(' ') || 'ništa'}. Formula je rand() % 10.`, `The matrix should be 8 1 6 2, it printed ${got.join(' ') || 'nothing'}. The formula is rand() % 10.`); } },
      { pts: 4, name: p1Bad('Najveći broj svake kolone', 'The biggest number of every column'), runs: [0, 2], check: (r, i) => { const g = exT4Mat(r, i); return exSame(g.maxGot, g.max) ? null : p1Bad(`Najveći po kolonama su ${g.max.join(' ')}, a ispisano je ${g.maxGot.join(' ') || 'ništa'}.`, `The column maximums are ${g.max.join(' ')}, it printed ${g.maxGot.join(' ') || 'nothing'}.`); } },
      { pts: 4, name: p1Bad('Druga matrica: svaka kolona ima najveći broj te kolone', 'The second matrix: every column has that column\'s biggest number'), runs: [0, 2], check: (r, i) => { const g = exT4Mat(r, i); return exSame(g.second, g.want2) ? null : p1Bad(`Druga matrica treba biti ${g.want2.join(' ')}, a ispisano je ${g.second.join(' ') || 'ništa'}.`, `The second matrix should be ${g.want2.join(' ')}, it printed ${g.second.join(' ') || 'nothing'}.`); } },
      { pts: 3, name: p1Bad('Prosjek druge matrice, i sa decimalama', 'The average of the second matrix, decimals too'), runs: [0, 2], check: (r, i) => exNear(p1Bad('Prosjek', 'The average'), exT4Mat(r, i).avg, p1After(r.out, ['prosjek', 'prosjecn', 'average'], true)) },
      { pts: 2, name: p1Bad('Redovi i kolone se unose ponovo dok nisu bar 1', 'Rows and columns get entered again until they are at least 1'), runs: [1], end: true, check: (r) => (exSame(exT4Mat(r, 1).first, [5]) ? null : p1Bad('Za 0 i -2 program treba pitati ponovo, pa je matrica 1 x 1 (samo 5).', 'For 0 and -2 the program should ask again, so the matrix is 1 x 1 (just 5).')) },
      exMMem(4, [1, 2], [0, 2]),
    ],
  },
  // the user enters the elements
  T4Z3: {
    tests: [{ stdin: '6\n4 7 -3 13 2 9\n' }, { stdin: '0\n3\n1 4 7\n' }, { stdin: '1\n17\n' }, { stdin: '5\n97 0 1 -7 89\n' }, { stdin: '3\n1 4 9\n' }],
    marks: [
      { pts: 3, name: p1Bad('Elementi se unose i ispisuju', 'The elements get entered and printed'), runs: [0, 3], check: (r, i) => { const got = exT4Arr(r); return exSame(got, EX_T4Z3[i]) ? null : p1Bad(`Treba ispisati ${EX_T4Z3[i].join(' ')}, a ispisano je ${got.join(' ') || 'ništa'}.`, `It should print ${EX_T4Z3[i].join(' ')}, it printed ${got.join(' ') || 'nothing'}.`); } },
      { pts: 2, name: p1Bad('Veličina se unosi ponovo dok nije bar 1', 'The size gets entered again until it is at least 1'), runs: [1], end: true, check: (r) => (exSame(exT4Arr(r), [1, 4, 7]) ? null : p1Bad('Za 0 program treba pitati ponovo, pa je niz 1 4 7.', 'For 0 the program should ask again, so the array is 1 4 7.')) },
      { pts: 6, name: p1Bad('Najmanji prost broj je tačan', 'The smallest prime is right'), runs: [0, 3], check: (r, i) => exIs(p1Bad('Najmanji prost broj', 'The smallest prime'), [2, 0, 0, 89][i], p1After(r.out, ['najmanji prost', 'najmanji', 'min'])) },
      { pts: 6, name: p1Bad('Najveći prost broj je tačan', 'The biggest prime is right'), runs: [0, 2, 3], check: (r, i) => exIs(p1Bad('Najveći prost broj', 'The biggest prime'), [13, 0, 17, 97][i], p1After(r.out, ['najveci prost', 'najveci', 'max'])) },
      { pts: 3, name: p1Bad('Kad nema prostih brojeva, to piše', 'When there are no primes, it says so'), runs: [4], end: true, check: (r) => (/nema\s+prost|nema\s+nijedn|no\s+prime|ne\s+postoji|nije\s+pronadjen/.test(p1N(r.out)) ? null : p1Bad('Za 1 4 9 treba ispisati "U nizu nema prostih brojeva."', 'For 1 4 9 it should print "U nizu nema prostih brojeva."')) },
      { pts: 5, need: [2, 3], name: p1Bad('Rekurzivne funkcije, petlje samo u main i u provjeri jednog broja', 'Recursive functions, loops only in main and in the check of one number'), code: (code) => exRecMain(code, 3, true) },
    ],
  },
  // the user enters the ratings
  T4Z4: {
    tests: [
      { stdin: '1\nBrad\nPitt\nSAD\n2\n3\n8 6 10\n4 6 7\n' }, // 6 6 8.5
      { stdin: '2\nAna\nDe Armas\nKuba\n1\n2\n11 9 0 10\nTom\nHanks\nSAD\n3\n1\n5\n7\n7\n' }, // 11 and 0 get entered again: 9 10, and 6.33
      { stdin: '1\nTom\nHardy\nVelika Britanija\n2\n2\n1 2\n3 4\n' }, // 2 3
    ],
    marks: [
      exMStruct(4, 'Glumac', ['unos', 'ispis', 'dealokacija', 'getAveragesByUsers']),
      { pts: 6, name: p1Bad('Unos i ispis podataka, i sa razmacima', 'Entering and printing the data, with spaces too'), runs: [0, 2], check: (r, i) => exHasAll(r, i ? ['tom', 'hardy', 'velika britanija'] : ['brad', 'pitt', 'sad']) },
      { pts: 6, name: p1Bad('Ocjene se unose i ispisuju', 'The ratings get entered and printed'), runs: [0, 2], check: (r, i) => {
        const want = i ? [1, 2, 3, 4] : [8, 6, 10, 4, 6, 7];
        return p1Sub(p1Ints(exBefore(r.out, EX_AVG)), want) ? null : p1Bad(`Ocjene trebaju biti ${want.join(' ')}, a nisu sve u ispisu.`, `The ratings should be ${want.join(' ')}, not all of them are in the output.`);
      } },
      { pts: 4, name: p1Bad('Ocjena van 1 – 10 se unosi ponovo', 'A rating outside 1 – 10 gets entered again'), runs: [1], check: (r) => {
        if ((p1N(r.out).match(/mora biti|pogres|neisprav|nevazec|invalid|wrong|izvan/g) || []).length < 2) return p1Bad('Za 11 i za 0 treba ispisati poruku i tražiti ocjenu ponovo.', 'For 11 and for 0 it should print a message and ask for the rating again.');
        return p1Sub(p1Ints(exBefore(r.out, EX_AVG)), [9, 10, 5, 7, 7]) ? null : p1Bad('Ocjene trebaju biti 9 10 (11 i 0 se ne pamte), pa 5 7 7.', "The ratings should be 9 10 (11 and 0 aren't kept), then 5 7 7.");
      } },
      { pts: 10, name: p1Bad('getAveragesByUsers: prosjek svakog korisnika', 'getAveragesByUsers: the average of every user'), runs: [0, 2], check: (r, i) => exAvgsOk(r, i ? [2, 3] : [6, 6, 8.5]) },
      exMMem(5, [1, 4], [0, 2]),
      exMNoBr(5, [1, 2, 4]),
    ],
  },

  // ---- chamber 05 ----
  // the numbers are rand() % 901 + 100. the sum and the count go by the numbers it printed
  T5Z1: {
    tests: [{ rand: [402, 634, 264, 651, 65, 677] }, { rand: [900] }, { rand: [3, 287, 75, 21] }, { rand: [0] }],
    // 502 734 364 751 165, stops at 777 / 1000 / 103 387 175, stops at 121 / 100
    marks: [
      { pts: 3, name: p1Bad('Brojevi su od 100 do 1000', 'The numbers go from 100 to 1000'), runs: [1, 3], end: true, check: (r, i) => {
        const want = i === 1 ? 1000 : 100, got = exT5End(r).x;
        return got === want ? null : p1Bad(`Program treba stati na ${want}, a ispisano je ${got ?? 'ništa'}. Formula je rand() % 901 + 100.`, `The program should stop at ${want}, it printed ${got ?? 'nothing'}. The formula is rand() % 901 + 100.`);
      } },
      { pts: 3, name: p1Bad('Suma brojeva sa različitim ciframa', 'The sum of the numbers with different digits'), runs: [0, 2], check: (r, i) => {
        const l = exT5List(r), { x, s } = exT5End(r), want = l.length ? l.filter(exUniq).reduce((a, b) => a + b, 0) : [2516, 0, 665][i];
        return s === want || (x != null && s === want + x) ? null : p1Bad(`Za ${exNums(l)} suma treba biti ${want}, a ispisano je ${s ?? 'ništa'}.`, `For ${exNums(l)} the sum should be ${want}, it printed ${s ?? 'nothing'}.`);
      } },
      { pts: 3, name: p1Bad('Program staje na broju sa ponovljenom cifrom i ne dodaje ga', "The program stops at a number with a repeated digit and doesn't add it"), runs: [0, 2], end: true, check: (r) => {
        const l = exT5List(r), { x, s } = exT5End(r), rep = l.find((n) => !exUniq(n));
        if (rep != null) return p1Bad(`${rep} ima ponovljenu cifru, pa ga ne treba ispisati.`, `${rep} has a repeated digit, so it shouldn't be printed.`);
        if (x == null) return p1Bad('Ne vidim "Program se je zavrsio sa brojem: …".', 'I don\'t see "Program se je zavrsio sa brojem: …".');
        if (exUniq(x)) return p1Bad(`Program je stao na ${x}, a on nema ponovljenu cifru.`, `The program stopped at ${x}, and it has no repeated digit.`);
        return l.length && s === l.reduce((a, b) => a + b, 0) + x ? p1Bad(`${x} ne ulazi u sumu.`, `${x} doesn't go into the sum.`) : null;
      } },
      { pts: 3, name: p1Bad('Broj onih sa srednjom cifrom većom od posljednje', 'The count of the ones whose middle digit is bigger than the last'), runs: [0, 2], check: (r, i) => { const l = exT5List(r); return exIs(p1Bad('Taj broj', 'That count'), l.length ? l.filter((n) => exUniq(n) && exMid(n)).length : [3, 0, 2][i], exT5End(r).c); } },
      { pts: 3, name: p1Bad('Kad ništa nije dodano, oba su 0', 'When nothing was added, both are 0'), runs: [1], end: true, check: (r) => { const { c, s, x } = exT5End(r); return c === 0 && (s === 0 || s === x) ? null : p1Bad(`Ispisano je: broj ${c ?? 'ništa'}, suma ${s ?? 'ništa'}.`, `It printed: count ${c ?? 'nothing'}, sum ${s ?? 'nothing'}.`); } },
    ],
  },
  // the coin is rand() % 2: 0 is heads (G). everything about the game goes by the coins the program printed
  T5Z2: {
    tests: [
      { rand: [0, 1, 0, 1, 0], stdin: exYes(5) }, // G P G P G: 4 3 4 3 4, then n
      { rand: [0, 0, 0], stdin: exYes(5) }, // three heads
      { rand: [0, 0, 1, 0, 0, 1, 1, 1], stdin: exYes(9) }, // 4 5 4 5 6 5 4 3: three tails
      { rand: [1, 1, 0, 1, 1], stdin: exYes(6) }, // 2 1 2 1 0
      { rand: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], stdin: exYes(18) }, // up to 10 after 17 tosses
      { rand: [0], stdin: 'x\ny\nq\nn\n' }, // two wrong inputs, one toss
    ],
    marks: [
      { pts: 2, name: p1Bad('Novčić: 0 je glava (G), 1 je pismo (P), i ispisuje se', 'The coin: 0 is heads (G), 1 is tails (P), and it gets printed'), runs: [0], check: (r) => { const got = exT5CoinsOf(r).slice(0, 5).join(' ').toUpperCase(); return got === 'G P G P G' ? null : p1Bad(`Treba pasti G P G P G (rand() % 2), a ispisano je ${got || 'ništa'}.`, `It should come up G P G P G (rand() % 2), it printed ${got || 'nothing'}.`); } },
      { pts: 5, name: p1Bad('Glava +1, pismo -1, od 3 boda', 'Heads +1, tails -1, from 3 points'), runs: [0, 4], check: (r, i) => {
        const g = exT5Coins(r, i), got = exT5Score(r).slice(0, g.sums.length), seen = g.all.slice(0, g.used).join(' ').toUpperCase();
        if (g.sums.length < 2) return p1Bad(`Ne vidim dovoljno bacanja (palo je: ${g.all.join(' ').toUpperCase() || '–'}).`, `I don't see enough tosses (it came up: ${g.all.join(' ').toUpperCase() || '–'}).`);
        return exSame(got, g.sums) ? null : p1Bad(`Za ${seen} rezultat treba biti ${exNums(g.sums)}, a ispisano je ${exNums(got)}.`, `For ${seen} the score should be ${exNums(g.sums)}, it printed ${exNums(got)}.`);
      } },
      { pts: 3, name: p1Bad('Tri glave zaredom su pobjeda', 'Three heads in a row win'), whole: (rs) => exEnds(rs, [1], exT5Coins, 'ggg', 'win', p1Bad('Tri glave zaredom nikad ne padnu.', 'Three heads in a row never come up.'), EX_TOSS) },
      { pts: 2, name: p1Bad('Tri pisma zaredom su poraz', 'Three tails in a row lose'), whole: (rs) => exEnds(rs, [2], exT5Coins, 'ppp', 'loss', p1Bad('Tri pisma zaredom nikad ne padnu.', 'Three tails in a row never come up.'), EX_TOSS) },
      { pts: 2, name: p1Bad('0 bodova je poraz', '0 points lose'), whole: (rs) => exEnds(rs, [3], exT5Coins, 'zero', 'loss', p1Bad('Nijedna igra nije došla do 0.', 'No game got to 0.'), EX_TOSS) },
      { pts: 2, name: p1Bad('10 bodova je pobjeda', '10 points win'), whole: (rs) => exEnds(rs, [4], exT5Coins, 'ten', 'win', p1Bad('Nijedna igra nije došla do 10.', 'No game got to 10.'), EX_TOSS) },
      { pts: 2, name: p1Bad('n prekida igru (poraz)', 'n ends the game (a loss)'), whole: (rs) => exEnds(rs, [0], exT5Coins, 'quit', 'loss', p1Bad('Nijedna igra nije prekinuta sa n.', 'No game was ended with n.'), EX_TOSS) },
      { pts: 2, name: p1Bad('Pogrešan unos: poruka, a novčić se ne baca', 'Wrong input: a message, and no toss'), runs: [5], check: (r) => {
        if (exWrongs(r) < 2) return p1Bad('Za "x" i za "q" treba ispisati "Pogresan unos!".', 'For "x" and for "q" it should print "Pogresan unos!".');
        return exT5CoinsOf(r).length === 1 ? null : p1Bad('Kod pogrešnog unosa se novčić ne baca.', "The coin isn't tossed on wrong input.");
      } },
    ],
  },
  // the user enters the number
  T5Z3: {
    tests: [{ stdin: '68999\n' }, { stdin: '546\n' }, { stdin: '99\n100001\n100000\n' }, { stdin: '145\n' }, { stdin: '99999\n' }], // 41 5 / 15 6 / 1 / 10 / 45 9
    marks: [
      { pts: 4, name: p1Bad('Broj se unosi ponovo dok nije od 100 do 100 000', 'The number gets entered again until it is 100 to 100 000'), runs: [2], end: true, check: (r) => (exSame(exT5Steps(r), [1]) && exT5Final(r) === 1 ? null : p1Bad('Za 99 i 100001 program treba pitati ponovo, pa je za 100000 suma 1.', 'For 99 and 100001 the program should ask again, so for 100000 the sum is 1.')) },
      { pts: 6, name: p1Bad('Suma cifara je tačna', 'The digit sum is right'), runs: [0, 1, 4], check: (r, i) => exIs(p1Bad('Suma cifara', 'The digit sum'), exDsum(EX_T5Z3[i]), exT5Steps(r)[0]) },
      // goes by the sums it printed itself
      { pts: 6, name: p1Bad('Sabira se ponovo dok je suma veća od 10, pa finalna suma', 'It adds again while the sum is over 10, then the final sum'), runs: [0, 1, 4], check: (r) => {
        const s = exT5Steps(r), f = exT5Final(r);
        if (!s.length) return p1Bad('Ne vidim nijednu sumu ("Rezultat sume znamenki je: …").', 'I don\'t see any sum ("Rezultat sume znamenki je: …").');
        for (let k = 1; k < s.length; k++) if (s[k] !== exDsum(s[k - 1])) return p1Bad(`Poslije ${s[k - 1]} treba doći ${exDsum(s[k - 1])}, a ispisano je ${s[k]}.`, `After ${s[k - 1]} it should be ${exDsum(s[k - 1])}, it printed ${s[k]}.`);
        if (s.at(-1) > 10) return p1Bad(`${s.at(-1)} je veće od 10, pa treba ponovo sabrati cifre.`, `${s.at(-1)} is over 10, so the digits should be added again.`);
        const early = s.slice(0, -1).find((x) => x <= 10);
        if (early != null) return p1Bad(`${early} nije veće od 10, pa tu treba stati.`, `${early} isn't over 10, so it should stop there.`);
        return exIs(p1Bad('Finalna suma', 'The final sum'), s.at(-1), f);
      } },
      { pts: 3, name: p1Bad('Na tačno 10 se staje', 'It stops at exactly 10'), runs: [3], end: true, check: (r) => (exSame(exT5Steps(r), [10]) && exT5Final(r) === 10 ? null : p1Bad(`Za 145 suma je 10, a 10 nije veće od 10, pa je to finalna suma. Ispisano je ${exNums(exT5Steps(r))}.`, `For 145 the sum is 10, and 10 isn't over 10, so that's the final sum. It printed ${exNums(exT5Steps(r))}.`)) },
      { pts: 6, need: [1], name: p1Bad('Rekurzivna funkcija, petlje samo u main', 'A recursive function, loops only in main'), code: (code) => exRecMain(code, 1) },
    ],
  },
  // the ratings are rand() % 10 + 1. a genre's average is the average of its games' averages
  T5Z4: {
    tests: [
      { stdin: '3\nCall of Duty\nWar\nEA\n12\n1\nGrand Theft Auto\nOpen World\nRockstar\n5\n2\nRed Dead Redemption\nOpen World\nRockstar\n2\n2\n', rand: EX_T5Z4[0] }, // 5.33 / 0 / (5.1 + 5.25) / 2
      { stdin: '1\nCivilization\nRPG\nstrategy\nStrategy\nFiraxis\n1\n2\n', rand: EX_T5Z4[1] }, // two wrong genres: 4 9
      { stdin: '2\nBattlefield\nWar\nEA DICE\n1\n1\nHell Let Loose\nWar\nTeam17\n1\n3\n', rand: EX_T5Z4[2] }, // 10, and 1 1 1: (10 + 1) / 2, not 13 / 4
    ],
    marks: [
      exMStruct(5, 'Igrica', ['unos', 'ispis', 'dealokacija']),
      { pts: 5, name: p1Bad('Unos i ispis podataka, i sa razmacima', 'Entering and printing the data, with spaces too'), runs: [0, 2], check: (r, i) => exHasAll(r, i ? ['battlefield', 'ea dice', 'hell let loose', 'team17'] : ['call of duty', 'grand theft auto', 'red dead redemption', 'rockstar']) },
      { pts: 5, name: p1Bad('Pogrešan žanr se unosi ponovo', 'A wrong genre gets entered again'), runs: [1], check: (r) => (p1N(r.out).includes('firaxis') ? null : p1Bad('Za "RPG" i "strategy" program treba ponovo tražiti žanr (pa je izdavač Firaxis).', 'For "RPG" and "strategy" the program should ask for the genre again (so the publisher is Firaxis).')) },
      { pts: 6, name: p1Bad('Ocjene su random od 1 do 10 i ispisane su', 'The ratings are random from 1 to 10 and get printed'), runs: [0, 2], check: (r, i) => {
        const want = EX_T5Z4[i].map((x) => (x % 10) + 1);
        return p1Sub(p1Ints(exBefore(r.out, EX_AVG)), want) ? null : p1Bad(`Ocjene trebaju biti ${want.join(' ')} (rand() % 10 + 1), a nisu sve u ispisu.`, `The ratings should be ${want.join(' ')} (rand() % 10 + 1), not all of them are in the output.`);
      } },
      { pts: 9, name: p1Bad('getAverageByGenre: prosjek za War, Strategy i Open World', 'getAverageByGenre: the average for War, Strategy and Open World'),
        code: (code) => (p1Has(code, /\bfloat\s*\*\s*getAverageByGenre\s*\(\s*(?:const\s+)?Igrica\s*\*/) ? null : p1Bad('Nema globalne funkcije float* getAverageByGenre(Igrica* niz, int velNiza).', 'The global function float* getAverageByGenre(Igrica* niz, int velNiza) is missing.')),
        runs: [0, 2], check: (r, i) => exNamedOk(r, i ? { War: 5.5, Strategy: 0, 'Open World': 0 } : { War: 64 / 12, Strategy: 0, 'Open World': 5.175 }, EX_T5Z4[i].map((x) => (x % 10) + 1), EX_T5Z4[i], 1) },
      exMMem(5, [1, 4], [0, 2]),
      exMNoBr(5, [1, 3, 4]),
    ],
  },

  // ---- chamber 06 ----
  // the numbers are rand() % 701 + 200. the sum and the count go by the numbers it printed
  T6Z1: {
    tests: [{ rand: [392, 444, 224, 60, 393] }, { rand: [0, 700, 175] }, { rand: [111] }, { rand: [86, 488, 15, 399] }],
    // 592 644 424 260 593 / 200 900 375 / 311 / 286 688 215 599
    marks: [
      { pts: 2, name: p1Bad('Brojevi su od 200 do 900', 'The numbers go from 200 to 900'), runs: [1], end: true, check: (r) => { const got = exT6Gen(r).map((e) => e.n); return exSame(got, [200, 900, 375]) ? null : p1Bad(`Brojevi trebaju biti 200, 900, 375, a ispisano je ${exNums(got)}. Formula je rand() % 701 + 200.`, `The numbers should be 200, 900, 375, it printed ${exNums(got)}. The formula is rand() % 701 + 200.`); } },
      { pts: 3, name: p1Bad('U sumu ulaze samo brojevi sa svim parnim ciframa', 'Only the numbers with all even digits go into the sum'), runs: [0, 3], check: (r) => {
        const ev = exT6Gen(r), k = ev.findIndex((e) => exDigits(e.n, true)), before = k < 0 ? ev : ev.slice(0, k);
        if (!before.length) return p1Bad('Ne vidim nijedan "Generisani broj: …".', 'I don\'t see any "Generisani broj: …".');
        const bad = before.filter((e) => e.say !== (exDigits(e.n, false) ? 'in' : 'out')).map((e) => e.n);
        return bad.length ? p1Bad(`Pogrešno za: ${exNums(bad)} (ulazi samo broj čije su sve cifre parne).`, `Wrong for: ${exNums(bad)} (only a number whose digits are all even goes in).`) : null;
      } },
      { pts: 4, name: p1Bad('Ukupna suma je tačna', 'The total sum is right'), runs: [0, 1, 3], check: (r, i) => {
        const ev = exT6Gen(r), k = ev.findIndex((e) => exDigits(e.n, true)), before = k < 0 ? ev : ev.slice(0, k);
        const want = !before.length ? [1328, 200, 0, 974][i] : before.every((e) => e.say) ? before.filter((e) => e.say === 'in').reduce((a, e) => a + e.n, 0) : before.filter((e) => exDigits(e.n, false)).reduce((a, e) => a + e.n, 0);
        return exIs(p1Bad('Ukupna suma', 'The total sum'), want, p1After(r.out, ['ukupna suma', 'suma', 'zbir']));
      } },
      { pts: 4, name: p1Bad('Broj onih sa prvom cifrom većom od posljednje', 'The count of the ones whose first digit is bigger than the last'), runs: [0, 1, 3], check: (r, i) => {
        const ns = exT6Before(exT6Gen(r).map((e) => e.n)), want = ns.length ? ns.filter((n) => +String(n)[0] > n % 10).length : [3, 2, 0, 0][i];
        return exIs(p1Bad('Taj broj', 'That count'), want, p1After(r.out, ['od posljednje', 'posljednje', 'prva cifra veca', 'kojima']));
      } },
      { pts: 2, name: p1Bad('Broj sa svim neparnim ciframa prekida program', 'A number with all odd digits stops the program'), runs: [0, 2], end: true, check: (r) => {
        const ev = exT6Gen(r), k = ev.findIndex((e) => exDigits(e.n, true));
        if (k < 0) return p1Bad('Program ne staje na broju sa svim neparnim ciframa.', "The program doesn't stop at a number with all odd digits.");
        if (k < ev.length - 1) return p1Bad(`Program treba stati na ${ev[k].n}, a nastavio je dalje.`, `The program should stop at ${ev[k].n}, it kept going.`);
        return ev[k].say === 'stop' ? null : p1Bad(`Za ${ev[k].n} treba pisati "- Prekid programa (broj sadrzi samo neparne cifre)".`, `For ${ev[k].n} it should say "- Prekid programa (broj sadrzi samo neparne cifre)".`);
      } },
    ],
  },
  // a card is rand() % 14 + 1, and 14 (the joker) is worth 0. everything about the game goes by the cards the program printed
  T6Z2: {
    tests: [
      { rand: [3, 5], stdin: 'y\ny\n' }, // 4 6: 14, 20, a win
      { rand: [7, 7], stdin: 'y\ny\n' }, // 8 8: 18, 26, over 23
      { rand: [12, 12, 12, 12], stdin: 'y\n'.repeat(4) }, // four kings
      { rand: [10, 11, 12, 10, 11, 12], stdin: 'y\n'.repeat(6) }, // J Q K J Q K: 9 8 7 6 5 4, under 5
      { rand: [2], stdin: 'n\n' }, // 3: 13, then n
      { rand: [13, 9], stdin: 'y\n' }, // the joker: 10, then 10: 20
      { rand: [12, 12, 12, 4, 12], stdin: 'y\ny\ny\ny\nn\n' }, // K K K 5 K: not four in a row, 11, then n
      { rand: [1, 1], stdin: 'a\ny\nn\n' }, // a is wrong: 2 2, 14, then n
      { rand: [8, 3], stdin: 'y\n' }, // 9 4: 19, 23, a win
    ],
    marks: [
      { pts: 3, name: p1Bad('Karte su od 1 do 14 i ispisuju se', 'The cards go from 1 to 14 and get printed'), runs: [0, 8], check: (r, i) => {
        const want = i ? [9, 4] : [4, 6], got = exT6CardsOf(r).slice(0, 2);
        return exSame(got, want) ? null : p1Bad(`Karte trebaju biti ${exNums(want)}, a ispisano je ${exNums(got)}. Formula je rand() % 14 + 1.`, `The cards should be ${exNums(want)}, it printed ${exNums(got)}. The formula is rand() % 14 + 1.`);
      } },
      { pts: 5, name: p1Bad('Bodovi: 1 – 10 koliki je broj, Žandar, Dama i Kralj -1', 'Points: 1 – 10 their number, Jack, Queen and King -1'), runs: [0, 3, 6], check: (r, i) => {
        const g = exT6Cards(r, i), want = exT6Pts(g.sums), got = exT6Pts(exT6Score(r)).slice(0, want.length);
        if (g.sums.length < 2) return p1Bad(`Ne vidim dovoljno karata (izvučeno je: ${exNums(g.all)}).`, `I don't see enough cards (it drew: ${exNums(g.all)}).`);
        return exSame(got, want) ? null : p1Bad(`Za karte ${exNums(g.all.slice(0, g.used))} rezultat treba biti ${exNums(want)}, a ispisano je ${exNums(got)}.`, `For the cards ${exNums(g.all.slice(0, g.used))} the score should be ${exNums(want)}, it printed ${exNums(got)}.`);
      } },
      { pts: 3, name: p1Bad('4 Kralja zaredom su automatski gubitak', '4 Kings in a row lose straight away'), whole: (rs) => exEnds(rs, [2], exT6Cards, 'kings', 'loss', p1Bad('4 Kralja zaredom nikad ne dođu.', '4 Kings in a row never come up.'), EX_CARD)
        || (/zaredom|4 kralja|cetiri kralja|four kings/.test(p1N(rs[6].out)) ? p1Bad('K K K 5 K nisu 4 Kralja zaredom.', "K K K 5 K aren't 4 Kings in a row.") : null) },
      { pts: 2, name: p1Bad('Ispod 5 je poraz', 'Under 5 loses'), whole: (rs) => exEnds(rs, [3], exT6Cards, 'under', 'loss', p1Bad('Nijedna igra nije pala ispod 5.', 'No game went under 5.'), EX_CARD) },
      { pts: 2, name: p1Bad('Preko 23 je poraz', 'Over 23 loses'), whole: (rs) => exEnds(rs, [1], exT6Cards, 'over', 'loss', p1Bad('Nijedna igra nije prešla 23.', 'No game went over 23.'), EX_CARD) },
      { pts: 2, name: p1Bad('Od 20 do 23 je pobjeda', '20 to 23 wins'), whole: (rs) => exEnds(rs, [0, 8], exT6Cards, 'win', 'win', p1Bad('Nijedna igra nije došla do 20 – 23.', 'No game got to 20 – 23.'), EX_CARD) },
      { pts: 1, name: p1Bad('Džoker (14) donosi 0 bodova', 'The joker (14) is worth 0 points'), runs: [5], check: (r) => {
        const g = exT6Cards(r, 5), want = exT6Pts(g.sums), got = exT6Pts(exT6Score(r)).slice(0, want.length);
        if (g.all[0] !== 14) return p1Bad(`Prva karta treba biti 14, a ispisano je ${g.all[0] ?? 'ništa'}.`, `The first card should be 14, it printed ${g.all[0] ?? 'nothing'}.`);
        return exSame(got, want) && exEnd(r) === 'win' ? null : p1Bad('Poslije Džokera rezultat ostaje 10, pa 10 daje 20: pobjeda.', 'After the joker the score stays 10, then a 10 makes 20: a win.');
      } },
      { pts: 2, name: p1Bad('n je poraz, a pogrešan unos se ponovi', 'n loses, and wrong input gets asked again'), whole: (rs) => exEnds(rs, [4, 7], exT6Cards, 'quit', 'loss', p1Bad('Nijedna igra nije prekinuta sa n.', 'No game was ended with n.'), EX_CARD)
        || (exWrongs(rs[7]) < 1 ? p1Bad('Za "a" treba ispisati "Pogresan unos!".', 'For "a" it should print "Pogresan unos!".') : null) },
    ],
  },
  // the user enters the number. every sum goes by the program's own numbers before it
  T6Z3: {
    tests: [{ stdin: '17\n' }, { stdin: '6\n' }, { stdin: '5\n101\n100\n' }, { stdin: '9\n' }, { stdin: '40\n' }], // 18 39 56 / 12 / 217 256 / 13 14 24 / 90 234 546 1344
    marks: [
      { pts: 3, name: p1Bad('Broj se unosi ponovo dok nije od 6 do 100', 'The number gets entered again until it is 6 to 100'), runs: [2], check: (r) => (exT6Divs(r)[0]?.n === 100 || exT6Sums(r)[0] === 217 ? null : p1Bad('Za 5 i 101 program treba pitati ponovo, pa počinje od 100.', 'For 5 and 101 the program should ask again, so it starts from 100.')) },
      { pts: 5, name: p1Bad('Djelioci se ispisuju', 'The divisors get printed'), runs: [0, 4], check: (r, i) => {
        const ds = exT6Divs(r);
        if (!ds.length) return p1Bad(`Ne vidim "Djelioci broja ${EX_T6Z3[i]}: …".`, `I don't see "Djelioci broja ${EX_T6Z3[i]}: …".`);
        const bad = ds.find((d) => !exSame(d.ds, exDivs(d.n)));
        return bad ? p1Bad(`Djelioci broja ${bad.n} su ${exDivs(bad.n).join(' ')}, a ispisano je ${bad.ds.join(' ') || 'ništa'}.`, `The divisors of ${bad.n} are ${exDivs(bad.n).join(' ')}, it printed ${bad.ds.join(' ') || 'nothing'}.`) : null;
      } },
      { pts: 6, name: p1Bad('Zbir djelilaca je tačan', 'The sum of the divisors is right'), runs: [0, 1, 4], check: (r, i) => {
        const s = exT6Sums(r), from = [EX_T6Z3[i], ...s.slice(0, -1)], ds = exT6Divs(r);
        if (!s.length) return p1Bad('Ne vidim nijedan "Zbir: …".', 'I don\'t see any "Zbir: …".');
        if (ds.length === s.length) { const k = s.findIndex((x, j) => x !== ds[j].ds.reduce((a, b) => a + b, 0)); return k < 0 ? null : p1Bad(`Zbir djelilaca ${ds[k].ds.join(' ')} je ${ds[k].ds.reduce((a, b) => a + b, 0)}, a ispisano je ${s[k]}.`, `The divisors ${ds[k].ds.join(' ')} add up to ${ds[k].ds.reduce((a, b) => a + b, 0)}, it printed ${s[k]}.`); }
        const k = s.findIndex((x, j) => x !== exSigma(from[j]));
        return k < 0 ? null : p1Bad(`Zbir djelilaca broja ${from[k]} je ${exSigma(from[k])}, a ispisano je ${s[k]}.`, `The divisors of ${from[k]} add up to ${exSigma(from[k])}, it printed ${s[k]}.`);
      } },
      { pts: 6, name: p1Bad('Ponavlja se dok zbir nije djeljiv sa 4', 'It repeats until the sum divides by 4'), runs: [0, 3, 4], end: true, check: (r) => {
        const s = exT6Sums(r), early = s.slice(0, -1).find((x) => x % 4 === 0);
        if (!s.length) return p1Bad('Ne vidim nijedan "Zbir: …".', 'I don\'t see any "Zbir: …".');
        if (early != null) return p1Bad(`${early} je djeljivo sa 4, pa tu treba stati.`, `${early} divides by 4, so it should stop there.`);
        return s.at(-1) % 4 === 0 ? null : p1Bad(`${s.at(-1)} nije djeljivo sa 4, pa treba nastaviti sa djeliocima broja ${s.at(-1)}.`, `${s.at(-1)} doesn't divide by 4, so it should go on with the divisors of ${s.at(-1)}.`);
      } },
      { pts: 5, need: [1, 2], name: p1Bad('Rekurzivna funkcija, petlje samo u main', 'A recursive function, loops only in main'), code: (code) => exRecMain(code, 1) },
    ],
  },
  // the ratings are rand() % 5 + 1. a category's average is the average of its books' averages
  T6Z4: {
    tests: [
      { stdin: '2\nNa Drini cuprija\nFiction\nProsveta\n2\n2\nSapiens\nNon-Fiction\nHarper\n1\n3\n', rand: EX_T6Z4[0] }, // 5 4 / 3 4, and 2 3 5
      { stdin: '1\nGone Girl\nThriller\nmystery\nMystery\nCrown\n1\n2\n', rand: EX_T6Z4[1] }, // two wrong categories: 1 5
      { stdin: '2\nDervis i smrt\nFiction\nSvjetlost\n1\n1\nTvrdjava\nFiction\nSvjetlost\n2\n2\n', rand: EX_T6Z4[2] }, // 5, and 1 1 / 1 1: (5 + 1) / 2, not 9 / 5
    ],
    marks: [
      exMStruct(5, 'Knjiga', ['unos', 'ispis', 'dealokacija']),
      { pts: 5, name: p1Bad('Unos i ispis podataka, i sa razmacima', 'Entering and printing the data, with spaces too'), runs: [0, 2], check: (r, i) => exHasAll(r, i ? ['dervis i smrt', 'tvrdjava', 'svjetlost'] : ['na drini cuprija', 'sapiens', 'prosveta', 'harper']) },
      { pts: 5, name: p1Bad('Pogrešna kategorija se unosi ponovo', 'A wrong category gets entered again'), runs: [1], check: (r) => (p1N(r.out).includes('crown') ? null : p1Bad('Za "Thriller" i "mystery" program treba ponovo tražiti kategoriju (pa je izdavač Crown).', 'For "Thriller" and "mystery" the program should ask for the category again (so the publisher is Crown).')) },
      { pts: 6, name: p1Bad('Ocjene su random od 1 do 5 i ispisane su', 'The ratings are random from 1 to 5 and get printed'), runs: [0, 2], check: (r, i) => {
        const want = EX_T6Z4[i].map((x) => (x % 5) + 1);
        return p1Sub(p1Ints(exBefore(r.out, EX_AVG)), want) ? null : p1Bad(`Ocjene trebaju biti ${want.join(' ')} (rand() % 5 + 1), a nisu sve u ispisu.`, `The ratings should be ${want.join(' ')} (rand() % 5 + 1), not all of them are in the output.`);
      } },
      { pts: 9, name: p1Bad('getAverageByCategory: prosjek za Fiction, Non-Fiction i Mystery', 'getAverageByCategory: the average for Fiction, Non-Fiction and Mystery'),
        code: (code) => (p1Has(code, /\bfloat\s*\*\s*getAverageByCategory\s*\(\s*(?:const\s+)?Knjiga\s*\*/) ? null : p1Bad('Nema globalne funkcije float* getAverageByCategory(Knjiga* niz, int velNiza).', 'The global function float* getAverageByCategory(Knjiga* niz, int velNiza) is missing.')),
        runs: [0, 2], check: (r, i) => exNamedOk(r, i ? { Fiction: 3, 'Non-Fiction': 0, Mystery: 0 } : { Fiction: 4, 'Non-Fiction': 10 / 3, Mystery: 0 }, EX_T6Z4[i].map((x) => (x % 5) + 1), EX_T6Z4[i], 1) },
      exMMem(5, [1, 4], [0, 2]),
      exMNoBr(5, [1, 3, 4]),
    ],
  },
};

// ---- the buttons ----
async function exAct(b) {
  const act = b.dataset.ex, k = +b.dataset.k || undefined;
  if (act === 'map') { P1.page = 'map'; return p1Show(); }
  if (act === 'page') return exOpenPage(b.dataset.id);
  if (act === 'chambers') return exLoad().then(() => exOpenPage(exFirst()));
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
// on the chamber screen ← and → go to the chamber before and after (round and round)
document.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  if (view !== 'course' || P1.page !== 'exam' || exOn() || EX.res != null || !EX.data || !$('#askDlg').hidden || $('.dlg.pop')) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  const ts = EX.data.tracks, i = ts.findIndex((t) => t.id === EX.id);
  e.preventDefault();
  exOpenPage(ts[(Math.max(i, 0) + (e.key === 'ArrowRight' ? 1 : -1) + ts.length) % ts.length].id);
  $('.exnav .cmd:' + (e.key === 'ArrowRight' ? 'last-child' : 'first-child'))?.focus({ preventScroll: true });
});
// the clock starts with the app: a test can still be going from before, or have run out in the meantime
document.addEventListener('view', () => {
  if (EX.timer || !exOn()) return;
  EX.timer = -1;
  Promise.all([exLoad(), p1Load()]).then(() => (profile.exam?.fin ? exFinish(true) : exTick()));
});
exLoad().then(() => { if (view === 'course') p1Show(); }).catch(() => {});
