// ===== study mode =====
// the study tools (calculator, graph, Claude, workspace, timers) are always in the side menu. BEGIN STUDYING above
// them starts a locked session: you say until when, and the app goes full screen and won't let you out until then.
// no Alt+Tab, no Alt+F4, no Windows key, no closing or minimising (main.js does the locking, so it holds even if this
// page reloads, and it carries on if the app gets restarted).
// STRICT STUDY MODE (options, or right in the setup) takes away the way out: no END IT EARLY, and closing the app
// from Task Manager just opens it again.
// TAKE A BREAK lifts the lock for as long as you pick, two hours altogether per session (main.js keeps count). it
// warns you before it's over, and then it goes full screen and locks again by itself. a strict session has no breaks.
// a test (Programming 1, exam.js) locks the app too, until it's handed in: STUDY.test is when it ends at the latest.
// no breaks and no END IT EARLY then, and strict mode makes it a strict lock. a session from before carries on after
// it (STUDY.prev, main.js keeps all of this)
const STUDY = { locked: false, strict: false, until: 0, tick: 0, brk: null, brkUsed: 0, warns: [], tm: null, test: 0, prev: null };
const BREAK_MAX = 2 * 3600000;
// typed exactly to end a session early. long on purpose
const STUDY_PHRASE = 'I AM ABANDONING THE TEST AND I ACCEPT THE CONSEQUENCES';

function studyLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h}:${p2(m)}:${p2(s % 60)}`;
}
const studyLen = (ms) => {
  const m = Math.round(ms / 60000), h = Math.floor(m / 60);
  return h ? `${h} H${m % 60 ? ` ${m % 60} MIN` : ''}` : `${m} MIN`;
};
const strictOn = () => !!profile.studyStrict;

// ---- options: strict study mode ----
function studyOpts() {
  $$('#optStrict [data-strict]').forEach((b) => b.classList.toggle('on', (b.dataset.strict === '1') === strictOn()));
  tmDraw();
}
$$('#optStrict [data-strict]').forEach((b) => b.addEventListener('click', () => {
  saveProfile({ studyStrict: b.dataset.strict === '1' });
  studyOpts();
}));

// Linux and macOS have no Task Manager to switch off and nothing that opens the app again
if (onLinux || onMac) $('#optStrictRow small').textContent = "With it on, a study session can't be ended early at all: no END IT EARLY and no breaks. If the app gets closed anyway, the session carries on when it opens next. It only stops when the time is up.";

// ---- strict: Task Manager ----
// a strict session switches Task Manager off (main.js), but Windows has to say yes to the app doing that, once.
// until then there's a [ BLOCK IT TOO ] wherever strict mode is. STUDY.tm: true, false, or null when it can't be told
// (not the desktop app)
async function tmCheck() {
  if (!desktop || onLinux || onMac || !window.aperture.study) { STUDY.tm = null; return tmDraw(); }
  const r = await window.aperture.study('tm').catch(() => null);
  STUDY.tm = r ? !!r.ready : null;
  tmDraw();
}
function tmDraw() {
  $$('[data-tm]').forEach((el) => {
    const show = STUDY.tm === false && (el.dataset.tm === 'always' || strictOn());
    el.hidden = !show;
    if (show && !el.querySelector('[data-tm-allow]')) el.innerHTML = `<span>&gt; TASK MANAGER CAN STILL BE OPENED FROM CTRL+ALT+DEL. SWITCHING IT OFF NEEDS WINDOWS' OK ONCE.</span><button type="button" class="cmd" data-tm-allow>[ BLOCK IT TOO ]</button>`;
  });
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-tm-allow]');
  if (!b || !desktop) return;
  $$('[data-tm-allow]').forEach((x) => { x.disabled = true; x.textContent = '[ ANSWER WINDOWS... ]'; });
  const r = await window.aperture.study('tm-allow').catch(() => null);
  STUDY.tm = !!r?.ready;
  $$('[data-tm]').forEach((el) => { el.innerHTML = ''; });
  tmDraw();
  toast(STUDY.tm ? '> DONE. STRICT SESSIONS SWITCH TASK MANAGER OFF FROM NOW ON.' : '> WINDOWS DIDN\'T ALLOW IT. TASK MANAGER STAYS AVAILABLE.');
});
document.addEventListener('view', (e) => { if (e.detail === 'opts') tmCheck(); });

// ---- the button above the calculator ----
$('#studyGo').addEventListener('click', () => (STUDY.locked ? studySession() : studyDialog(false)));

// ---- until when ----
function studyDialog(extend) {
  $('.dlg.pop')?.remove();
  const now = Date.now();
  const from = extend ? STUDY.until : now;
  const start = new Date(Math.ceil((from + 60 * 60000) / 300000) * 300000); // an hour on, at a round 5 minutes
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop studydlg" id="stDlg"><form class="dlgbox"><div class="t">APERTURE EDUCATION // ${extend ? 'EXTEND THE STUDY PROTOCOL' : 'STUDY PROTOCOL'}</div><div class="b">
    <div class="stq">&gt; ${extend ? `YOU'RE IN UNTIL ${hhmm(STUDY.until)}. STUDY UNTIL WHEN INSTEAD?` : 'UNTIL WHEN ARE YOU STUDYING?'}</div>
    <div class="tpwrap" id="stPick"></div>
    <div class="seg2 stquick">${[30, 60, 90, 120, 180].map((m) => `<button type="button" class="cmd" data-add="${m}">[ +${studyLen(m * 60000)} ]</button>`).join('')}</div>
    <div class="stsum" id="stSum"></div>
    ${extend ? '' : `<div class="ststrict"><span>STRICT MODE</span><div class="seg2" id="stStrictSeg"><button type="button" class="cmd" data-st="1">[ ON ]</button><button type="button" class="cmd" data-st="0">[ OFF ]</button></div></div>
    <div class="strictwarn" id="stStrictWarn"></div><div class="sttm" data-tm hidden></div>`}
    <div class="note">${extend ? 'You can only make it longer, not shorter.'
      : `When you begin, Aperture Education goes full screen and stays there until that time. ${onLinux ? 'Linux doesn\'t let an app switch off Alt+Tab or the Super key, so those still work, but the app comes straight back to the front and' : onMac ? 'The Dock, the menu bar, Cmd+Tab and Force Quit stop working (shutting the Mac down from the menu too), and the window' : 'Alt+Tab, Alt+F4 and the Windows key stop working, and the window'} can\'t be closed or minimised. The music keeps playing, and the study tools stay in the side menu. You can take breaks along the way, 2 hours altogether (not in strict mode).`}</div>
    <div class="act"><button type="button" class="cmd" id="stNo">[ CANCEL ]</button><button type="submit" class="cmd hot" id="stGo">[ ${extend ? 'EXTEND' : 'BEGIN'} ]</button></div>
  </div></form></div>`);
  const dlg = $('#stDlg');
  let target = 0;
  const sum = (h, m) => {
    const n = Date.now(), d = new Date(n);
    d.setHours(h, m, 0, 0);
    while (d.getTime() <= n + 30000) d.setDate(d.getDate() + 1);
    target = d.getTime();
    const len = target - n;
    const day = new Date(n).getDate() === d.getDate() ? 'TODAY' : 'TOMORROW';
    const short = extend && target <= STUDY.until;
    $('#stSum').innerHTML = short
      ? `<span class="bad">&gt; THAT'S NOT LATER THAN ${hhmm(STUDY.until)}.</span>`
      : `&gt; ${extend ? 'NEW TOTAL LEFT' : 'SESSION'}: <b>${studyLen(len)}</b> // ENDS ${day} AT <b>${dayTime(h, m)}</b>${len > 10 * 3600000 ? '<br><span class="bad">&gt; THAT\'S A LONG ONE. CHECK THE TIME.</span>' : ''}`;
    $('#stGo').disabled = short;
    strictDraw();
  };
  // strict mode, right here as well as in OPTIONS. when it's on the setup says so in red
  const strictDraw = () => {
    if (extend) return;
    $$('#stStrictSeg [data-st]', dlg).forEach((b) => b.classList.toggle('on', (b.dataset.st === '1') === strictOn()));
    $('#stStrictWarn').innerHTML = strictOn()
      ? `&gt; STRICT MODE IS ON. THERE IS NO WAY OUT BEFORE ${target ? hhmm(target) : 'THE END'}: NO "END IT EARLY"${onLinux || onMac ? ' AND NO BREAKS. IF THE APP GETS CLOSED ANYWAY, THE SESSION CARRIES ON WHEN IT OPENS NEXT.' : `,${STUDY.tm ? ' NO TASK MANAGER,' : ''} NO SWITCHING TO ANOTHER DESKTOP, NO BREAKS, AND IF THE APP GETS CLOSED ANYWAY IT OPENS AGAIN.`}`
      : '';
    $('#stDlg .dlgbox').classList.toggle('strict', strictOn());
    tmDraw();
  };
  dlg.querySelector('#stStrictSeg')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    saveProfile({ studyStrict: b.dataset.st === '1' });
    studyOpts();
    strictDraw();
  });
  const pick = makeTimePicker($('#stPick'), start.getHours(), start.getMinutes(), sum);
  if (!extend) tmCheck().then(strictDraw);
  dlg.querySelector('.stquick').addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const t = new Date(Math.max(Date.now(), extend ? STUDY.until : 0) + +b.dataset.add * 60000);
    pick.set(t.getHours(), t.getMinutes());
  });
  $('#stNo').addEventListener('click', () => dlg.remove());
  dlg.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if ($('#stGo').disabled) return;
    $('#stGo').disabled = true;
    const until = target, strict = extend ? STUDY.strict : strictOn();
    if (desktop && window.aperture.study) {
      const r = await window.aperture.study(extend ? 'extend' : 'begin', { until, strict }).catch(() => null);
      if (!r?.ok) { $('#stGo').disabled = false; return toast('> THE LOCK DIDN\'T ENGAGE. TRY AGAIN.'); }
    }
    dlg.remove();
    if (extend) { STUDY.until = until; toast(`> EXTENDED. YOU'RE IN UNTIL ${hhmm(until)}.`); studyTick(); }
    else if (!STUDY.locked) studyEnter(until, strict, true);
  });
  setTimeout(() => dlg.querySelector('.tpin').focus(), 30);
}

// ---- while it's on, the button opens this: a break, longer, or (not in strict mode) out ----
function studySession() {
  $('.dlg.pop')?.remove();
  const b = STUDY.brk;
  if (STUDY.test) return studyTestSession();
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop studydlg" id="stSes"><div class="dlgbox${STUDY.strict && !b ? ' strict' : ''}"><div class="t">APERTURE EDUCATION // ${b ? 'ON A BREAK' : 'STUDY PROTOCOL IN PROGRESS'}</div><div class="b">
    <div class="ringbig" id="stSesLeft">${b ? brkLeft() : studyLeft(STUDY.until - Date.now())}</div>
    <div class="ringsmall">${b ? `IT LOCKS AGAIN AT ${hhmm(b.end)} // THE SESSION ENDS AT ${hhmm(STUDY.until)}` : `LOCKED UNTIL ${hhmm(STUDY.until)}`}</div>
    ${STUDY.strict ? '<div class="strictwarn">&gt; STRICT MODE. THIS SESSION CAN\'T BE ENDED EARLY.</div><div class="sttm" data-tm="always" hidden></div>' : ''}
    ${b ? '<div class="note stbrkline">Coming back early keeps the rest of the break for later.</div>'
      : STUDY.strict ? '' : `<div class="stbrkline"><span id="stBrkLine">${brkLine()}</span><button class="cmd bx" id="stSesBrk">[ TAKE A BREAK ]</button></div>`}
    <div class="act">${b ? '<button class="cmd" id="stSesNo">[ KEEP RESTING ]</button>' : '<button class="cmd" id="stSesNo">[ BACK TO WORK ]</button>'}${STUDY.strict ? '' : '<button class="cmd" id="stSesEnd">[ END IT EARLY ]</button>'}<button class="cmd${b ? '' : ' bx'}" id="stSesMore">[ STUDY LONGER ]</button>${b ? '<button class="cmd bx hot" id="stSesBack">[ BACK TO STUDYING NOW ]</button>' : ''}</div>
  </div></div></div>`);
  $('#stSesNo').addEventListener('click', () => $('#stSes').remove());
  if (STUDY.strict) tmCheck();
  $('#stSesMore').addEventListener('click', () => studyDialog(true));
  $('#stSesEnd')?.addEventListener('click', studyEndEarly);
  $('#stSesBrk')?.addEventListener('click', studyBreakDlg);
  $('#stSesBack')?.addEventListener('click', () => { $('#stSes').remove(); studyBreakBack(); });
}

// ---- a test (exam.js) ----
// it begins: the app locks until the test is over. false if the lock didn't engage (then there's no test)
async function studyTestLock(end) {
  const strict = strictOn();
  if (desktop && window.aperture.study) {
    const r = await window.aperture.study('test', { end, strict }).catch(() => null);
    if (!r?.ok) return false;
    if (STUDY.locked) studyApply(r);
    else studyEnter(r.until, r.strict, true, r);
    return true;
  }
  // in a plain browser this page does it all itself, and full screen is the best it can do
  if (!STUDY.locked) studyEnter(end, strict, true, { test: end });
  else {
    if (STUDY.brk) await studyBreakBack();
    if (!STUDY.test) STUDY.prev = { until: STUDY.until, strict: STUDY.strict };
    Object.assign(STUDY, { test: end, until: Math.max(STUDY.until, end), strict: STUDY.strict || strict });
    studyClasses();
    studyTick();
  }
  return true;
}
// it was handed in, or the time ran out: the lock comes off, or the session from before carries on. (the desktop app
// gets asked every time: the page may not know yet about a lock from before it started)
async function studyTestDone() {
  if (desktop && window.aperture.study) {
    const r = await window.aperture.study('test-done').catch(() => null);
    if (r?.until && STUDY.locked) studyApply(r);
    return;
  }
  if (!STUDY.test) return;
  const p = STUDY.prev;
  if (!(p?.until > Date.now() + 30000)) return studyFinished('test');
  Object.assign(STUDY, { test: 0, prev: null, until: p.until, strict: p.strict });
  studyClasses();
  studyTick();
}
// the study button during a test: how long it has left, and that handing it in is the way out
function studyTestSession() {
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop studydlg" id="stSes"><div class="dlgbox${STUDY.strict ? ' strict' : ''}"><div class="t">APERTURE EDUCATION // TEST IN PROGRESS</div><div class="b">
    <div class="ringbig" id="stSesLeft">${studyLeft(STUDY.test - Date.now())}</div>
    <div class="ringsmall">LOCKED UNTIL THE TEST IS HANDED IN // AT ${hhmm(STUDY.test)} AT THE LATEST</div>
    ${STUDY.strict ? '<div class="strictwarn">&gt; STRICT MODE. ITS RULES APPLY UNTIL THE TEST IS OVER.</div><div class="sttm" data-tm="always" hidden></div>' : ''}
    <div class="note">No breaks during a test. FINISH TEST (in the COMPILER) hands it in, and then the lock comes off${STUDY.prev?.until > STUDY.test ? ` and your study session carries on until ${hhmm(STUDY.prev.until)}` : ''}.</div>
    <div class="act"><button class="cmd hot bx" id="stSesNo">[ BACK TO THE TEST ]</button></div>
  </div></div></div>`);
  $('#stSesNo').addEventListener('click', () => $('#stSes').remove());
  if (STUDY.strict) tmCheck();
}

// ---- breaks ----
// how long one could be right now: what's left of the two hours, and it has to be over a minute before the session is.
// a strict session has none
const brkRoom = () => (STUDY.strict || STUDY.test ? 0 : Math.max(0, Math.min(BREAK_MAX - STUDY.brkUsed, STUDY.until - Date.now() - 60000)));
const brkLeft = () => { const s = Math.max(0, Math.ceil((STUDY.brk.end - Date.now()) / 1000)); return s >= 3600 ? studyLeft(s * 1000) : `${Math.floor(s / 60)}:${p2(s % 60)}`; };
// 45 MIN, 1 H, 1 H 30 MIN
const brkMin = (ms) => { const m = Math.floor(ms / 60000), h = Math.floor(m / 60); return h ? `${h} H${m % 60 ? ` ${m % 60} MIN` : ''}` : `${m} MIN`; };
function brkLine() {
  const left = BREAK_MAX - STUDY.brkUsed;
  if (left < 60000) return `NO BREAK TIME LEFT // ALL ${brkMin(BREAK_MAX)} ARE USED UP`;
  return `BREAK TIME LEFT: ${brkMin(left)} OF ${brkMin(BREAK_MAX)}`;
}
// how long the break should be
const BRK_CHIPS = [5, 10, 15, 30, 45, 60, 90, 120];
function studyBreakDlg() {
  $('.dlg.pop')?.remove();
  if (STUDY.strict) return toast('> NO BREAKS IN STRICT MODE.');
  const room = Math.floor(brkRoom() / 60000);
  if (room < 1) return toast(BREAK_MAX - STUDY.brkUsed < 60000 ? '> NO BREAK TIME LEFT IN THIS SESSION.' : '> TOO CLOSE TO THE END FOR A BREAK.');
  const chips = BRK_CHIPS.filter((m) => m <= room);
  if (!chips.includes(room)) chips.push(room);
  let min = Math.min(15, room);
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop studydlg" id="stBrk"><form class="dlgbox"><div class="t">APERTURE EDUCATION // TAKE A BREAK</div><div class="b">
    <div class="stq">&gt; HOW LONG A BREAK?</div>
    <div class="ringbig" id="stBrkN"></div>
    <div class="xf stbrkslide"><div class="slider"><div class="track" id="stBrkS"><div class="fill"></div><div class="knob"></div></div></div></div>
    <div class="seg2 stquick">${chips.map((m) => `<button type="button" class="cmd" data-min="${m}">[ ${BRK_CHIPS.includes(m) ? '' : 'ALL '}${m < 60 ? m : brkMin(m * 60000).replace(' MIN', '')} ]</button>`).join('')}</div>
    <div class="stsum" id="stBrkSum"></div>
    <div class="note">The lock lifts and the full screen ends, so you can use the PC normally. You get a warning before the break is over, and then it goes full screen and locks again by itself. Coming back early keeps the rest for later.</div>
    <div class="act"><button type="button" class="cmd" id="stBrkNo">[ CANCEL ]</button><button type="submit" class="cmd hot">[ START THE BREAK ]</button></div>
  </div></form></div>`);
  const dlg = $('#stBrk');
  // the knob follows the mouse, and lands on the whole minute when you let go
  const slider = makeSlider($('#stBrkS'), (t, done) => {
    min = clamp(Math.round(1 + t * (room - 1)), 1, room);
    slider.set(t);
    draw(done);
  });
  const draw = (move = true) => {
    $('#stBrkN').textContent = brkMin(min * 60000);
    const after = BREAK_MAX - STUDY.brkUsed - min * 60000;
    $('#stBrkSum').innerHTML = `&gt; BACK AT <b>${hhmm(Date.now() + min * 60000)}</b> // <b>${after < 60000 ? 'NO' : brkMin(after)}</b> BREAK TIME LEFT AFTER`;
    $$('[data-min]', dlg).forEach((b) => b.classList.toggle('on', +b.dataset.min === min));
    if (move) slider.set(room > 1 ? (min - 1) / (room - 1) : 1);
  };
  draw();
  dlg.querySelector('.stquick').addEventListener('click', (e) => {
    const b = e.target.closest('[data-min]');
    if (b) { min = +b.dataset.min; draw(); }
  });
  $('#stBrkNo').addEventListener('click', () => dlg.remove());
  dlg.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ms = min * 60000;
    if (desktop && window.aperture.study) {
      const r = await window.aperture.study('break', { ms }).catch(() => null);
      if (!r?.ok) return toast('> THE BREAK DIDN\'T START. TRY AGAIN.');
      dlg.remove();
      return studyApply(r);
    }
    // in a plain browser this page does it all itself
    dlg.remove();
    const now = Date.now();
    if (profile.studySegStart) saveProfile({ studyLog: [...(profile.studyLog || []), { sid: profile.studySid, s: profile.studySegStart, e: now, p: STUDY.until, st: STUDY.strict ? 1 : 0, r: 'break' }].slice(-3000), studySegStart: 0 });
    studyApply({ until: STUDY.until, strict: STUDY.strict, brk: { start: now, end: now + ms }, brkUsed: STUDY.brkUsed });
  });
}
// back before the break is over
async function studyBreakBack() {
  if (!STUDY.brk) return;
  if (desktop && window.aperture.study) {
    const r = await window.aperture.study('break-end').catch(() => null);
    if (r?.ok) studyApply(r);
    return;
  }
  const now = Date.now();
  const used = Math.min(BREAK_MAX, STUDY.brkUsed + Math.min(now, STUDY.brk.end) - STUDY.brk.start);
  saveProfile({ studySegStart: now });
  studyApply({ until: STUDY.until, strict: STUDY.strict, brk: null, brkUsed: used });
}
// a break (or the end of one): what main.js says is how it is. the first time it shows up, it says so
function studyApply(s) {
  const was = STUDY.brk;
  STUDY.until = s.until;
  STUDY.brk = s.brk || null;
  STUDY.brkUsed = s.brkUsed || 0;
  if ('test' in s) Object.assign(STUDY, { test: s.test || 0, prev: s.prev || null, strict: !!s.strict });
  studyClasses();
  studyTick();
  if (!was && STUDY.brk) {
    $('.dlg.pop.studydlg')?.remove();
    STUDY.warns = brkWarns(STUDY.brk);
    toast(`> ON A BREAK UNTIL ${hhmm(STUDY.brk.end)}. THE LOCK IS LIFTED.`);
    if (!desktop && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  } else if (was && !STUDY.brk) {
    $('.dlg.pop.studydlg')?.remove();
    clkChime();
    toast('> THE BREAK IS OVER. BACK TO THE TEST.');
    if (!desktop) document.documentElement.requestFullscreen?.().catch(() => {});
  }
}
// same as main.js: long breaks 5 minutes and 1 minute before, short ones just at the end
const brkWarns = (b) => (b.end - b.start >= 8 * 60000 ? [300000, 60000] : b.end - b.start >= 2 * 60000 ? [60000] : [20000]);
function studyWarned(left) {
  clkChime();
  toast(left > 90000 ? `> ${Math.ceil(left / 60000)} MINUTES OF BREAK LEFT.` : `> ${Math.ceil(left / 1000)} SECONDS OF BREAK LEFT. THEN IT LOCKS AGAIN.`);
}
function studyEndEarly() {
  if (STUDY.strict) return;
  $('.dlg.pop')?.remove();
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop studydlg" id="stEnd"><form class="dlgbox"><div class="t">APERTURE EDUCATION // ABANDON TEST</div><div class="b">
    <div class="note">You said until ${hhmm(STUDY.until)}. To end it now anyway, type this exactly:</div>
    <div class="stphrase">${STUDY_PHRASE}</div>
    <input class="askin" id="stEndIn" spellcheck="false" autocomplete="off">
    <div class="act"><button type="button" class="cmd" id="stEndNo">[ KEEP STUDYING ]</button><button type="submit" class="cmd" id="stEndGo" disabled>[ END IT ]</button></div></div></form></div>`);
  const dlg = $('#stEnd'), inp = $('#stEndIn');
  // no pasting it in
  inp.addEventListener('paste', (e) => e.preventDefault());
  inp.addEventListener('drop', (e) => e.preventDefault());
  inp.addEventListener('input', () => { $('#stEndGo').disabled = inp.value.trim().toUpperCase() !== STUDY_PHRASE; });
  $('#stEndNo').addEventListener('click', () => dlg.remove());
  dlg.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if ($('#stEndGo').disabled) return;
    dlg.remove();
    if (desktop && window.aperture.study) {
      const r = await window.aperture.study('end').catch(() => null);
      if (!r?.ok) return toast('> THE LOCK STAYS ON.');
    }
    studyFinished('early');
  });
  setTimeout(() => inp.focus(), 30);
}

// ---- on and off ----
// locked: no window buttons. onbreak: a normal window for a while. strict stays the whole session
function studyClasses() {
  const c = document.documentElement.classList;
  c.toggle('locked', STUDY.locked && !STUDY.brk);
  c.toggle('onbreak', STUDY.locked && !!STUDY.brk);
  c.toggle('strict', STUDY.locked && STUDY.strict);
}
function studyEnter(until, strict, fresh, s = null) {
  Object.assign(STUDY, { locked: true, strict: !!strict, until, brk: s?.brk || null, brkUsed: s?.brkUsed || 0, test: s?.test || 0, prev: s?.prev || null });
  STUDY.warns = STUDY.brk ? brkWarns(STUDY.brk) : [];
  studyClasses();
  clearInterval(STUDY.tick);
  STUDY.tick = setInterval(studyTick, 500);
  studyTick();
  // the app was closed in the middle of a break
  if (STUDY.brk) return toast(`> STILL ON A BREAK UNTIL ${hhmm(STUDY.brk.end)}.`);
  if (fresh && !STUDY.test) {
    showView('calc');
    toast(strict ? '> STRICT STUDY PROTOCOL ENGAGED. THERE IS NO WAY OUT.' : '> STUDY PROTOCOL ENGAGED. GOOD LUCK.');
  }
  // the desktop app keeps the study log itself (main.js). in a plain browser this page does
  if (!desktop && fresh) saveProfile({ studySid: Date.now(), studySegStart: Date.now() });
  // in a plain browser there's no lock, full screen is the best it can do
  if (!desktop) document.documentElement.requestFullscreen?.().catch(() => {});
}
function studyTick() {
  // the desktop app's main process ends the session itself, a browser has only this page
  if (STUDY.locked && STUDY.until <= Date.now() && !desktop) return studyFinished('time');
  // in a test, what counts is how long the test has left
  const left = (STUDY.test || STUDY.until) - Date.now();
  const b = STUDY.brk;
  // a break in a plain browser: main.js does this in the app
  if (b && !desktop) {
    const bl = b.end - Date.now();
    if (bl <= 0) return studyBreakBack();
    if (STUDY.warns.some((w) => bl <= w)) { STUDY.warns = STUDY.warns.filter((w) => bl > w); studyWarned(bl); }
  }
  $('#studyGo .stlabel').textContent = !STUDY.locked ? 'BEGIN STUDYING' : STUDY.test ? (STUDY.strict ? 'STRICT TEST // LEFT' : 'TEST // LEFT') : b ? 'ON A BREAK // LEFT' : STUDY.strict ? 'STRICT // LEFT' : 'STUDYING // LEFT';
  $('#studyLeft').textContent = !STUDY.locked ? '' : b ? brkLeft() : studyLeft(left);
  // the compiler hides the side menu, so it says the time that's left itself
  // (a test has its own clock up there)
  $('#vsLeft').textContent = !STUDY.locked || STUDY.test ? '' : `${b ? 'BREAK' : 'STUDYING'} // ${$('#studyLeft').textContent}`;
  $('#studyGo').classList.toggle('on', STUDY.locked);
  $('#studyGo').classList.toggle('soon', STUDY.locked && (b ? b.end - Date.now() < 60000 : left < 5 * 60000));
  $('#studyGo').title = !STUDY.locked ? 'Start a locked study session' : STUDY.test ? 'A test is going on. The lock comes off when it\'s handed in' : b ? `On a break. It locks again at ${hhmm(b.end)}` : `Locked until ${hhmm(STUDY.until)}`;
  const ses = $('#stSesLeft');
  if (ses) ses.textContent = b ? brkLeft() : studyLeft(left);
}
// the lock is off: the time is up, or it was ended early. the tools just stay where they are
function studyFinished(reason) {
  if (!STUDY.locked) return;
  STUDY.locked = false;
  clearInterval(STUDY.tick);
  // a test lock ends quietly: the test shows its own result
  const test = !!STUDY.test || reason === 'test';
  Object.assign(STUDY, { test: 0, prev: null });
  // it ended during a break (END IT EARLY): its last stretch is already written down, so only how it ended changes
  if (!desktop && STUDY.brk) {
    const log = [...(profile.studyLog || [])], i = log.findLastIndex((g) => g.sid === profile.studySid);
    if (i >= 0) { log[i] = { ...log[i], r: reason }; saveProfile({ studyLog: log, studySid: 0 }); }
  }
  Object.assign(STUDY, { brk: null, brkUsed: 0, warns: [] });
  studyClasses();
  if (!desktop && profile.studySegStart) {
    const seg = { sid: profile.studySid, s: profile.studySegStart, e: Date.now(), p: STUDY.until, st: STUDY.strict ? 1 : 0, r: reason };
    saveProfile({ studyLog: [...(profile.studyLog || []), seg].slice(-3000), studySegStart: 0, studySid: 0 });
  }
  studyTick();
  if (!desktop && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  $('.dlg.pop.studydlg')?.remove();
  if (reason === 'shutdown' || test) return;
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop studydlg" id="stDone"><div class="dlgbox"><div class="t">APERTURE EDUCATION // ${reason === 'time' ? 'STUDY PROTOCOL COMPLETE' : 'STUDY PROTOCOL ABORTED'}</div><div class="b">
    <div class="ringbig">${reason === 'time' ? 'TIME\'S UP.' : 'YOU LEFT EARLY.'}</div>
    <div class="note">${reason === 'time' ? 'The test is over and the doors are unlocked.' : 'The lock is off. This will be noted in your file.'}</div>
    <div class="act"><button class="cmd hot bx" id="stDoneOk">[ OK ]</button></div></div></div></div>`);
  $('#stDoneOk').addEventListener('click', () => $('#stDone').remove());
  if (reason === 'time') clkChime();
}

// ---- STATISTICS > STUDY TIME ----
// every stretch the lock was on, plus the one running now
async function studyLogNow() {
  let p = profile, live = null;
  if (desktop && window.aperture.getProfile) p = (await window.aperture.getProfile().catch(() => null)) || profile;
  if (STUDY.locked && p.studySegStart) live = { sid: p.studySid || p.studySegStart, s: p.studySegStart, e: Date.now(), p: STUDY.until, st: STUDY.strict ? 1 : 0, r: 'now' };
  return [...(p.studyLog || []), ...(live ? [live] : [])].filter((g) => g.e > g.s);
}
const studyDayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const studyDur = (ms) => fmtHours(Math.round(ms / 1000));
async function renderStudyStats() {
  const body = $('#statsBody');
  const log = await studyLogNow();
  if (!ST.study || view !== 'stats') return;
  if (!log.length) {
    body.innerHTML = '<div class="empty big">&gt; No study sessions yet. BEGIN STUDYING (above CALCULATOR in the side menu) starts one, and the time you spend locked in shows up here.</div>';
    return;
  }
  // minutes per day and per hour of the day: a stretch past midnight (or past the hour) gets split
  const perDay = new Map(), perHour = Array(24).fill(0);
  for (const g of log) {
    for (let t = g.s; t < g.e;) {
      const d = new Date(t);
      const nextHour = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime();
      const until = Math.min(g.e, nextHour);
      perDay.set(studyDayKey(t), (perDay.get(studyDayKey(t)) || 0) + (until - t));
      perHour[d.getHours()] += until - t;
      t = until;
    }
  }
  const now = new Date(), dayMs = 86400000;
  const today = perDay.get(studyDayKey(now)) || 0;
  let week = 0;
  for (let i = 0; i < 7; i++) week += perDay.get(studyDayKey(now - i * dayMs)) || 0;
  const monthKey = studyDayKey(now).slice(0, 7);
  let month = 0, all = 0;
  for (const [k, ms] of perDay) { all += ms; if (k.startsWith(monthKey)) month += ms; }
  // sessions: the stretches of one session together (a shutdown in the middle doesn't make it two)
  const ses = new Map();
  for (const g of log) {
    const x = ses.get(g.sid) || { sid: g.sid, s: g.s, e: g.e, ms: 0, brk: 0, p: g.p, st: g.st, r: g.r };
    // between a stretch that ended with a break and the next one is the break
    if (x.r === 'break' && x.ms) x.brk += Math.max(0, g.s - x.e);
    x.s = Math.min(x.s, g.s); x.e = Math.max(x.e, g.e); x.ms += g.e - g.s; x.p = g.p || x.p; x.st = x.st || g.st; x.r = g.r;
    ses.set(g.sid, x);
  }
  const sessions = [...ses.values()].sort((a, b) => b.s - a.s);
  const longest = sessions.reduce((m, x) => (x.ms > m.ms ? x : m), sessions[0]);
  const early = sessions.filter((x) => x.r === 'early').length;
  // days in a row with at least a minute of studying, up to today (or yesterday, if today hasn't started yet)
  let streak = 0;
  for (let i = (perDay.get(studyDayKey(now)) || 0) >= 60000 ? 0 : 1; (perDay.get(studyDayKey(now - i * dayMs)) || 0) >= 60000; i++) streak++;
  const chart = Array.from({ length: 30 }, (_, i) => { const t = now - (29 - i) * dayMs; return { t, min: Math.round((perDay.get(studyDayKey(t)) || 0) / 60000) }; });
  const maxMin = Math.max(1, ...chart.map((c) => c.min)), maxHour = Math.max(1, ...perHour);
  const peak = perHour.indexOf(Math.max(...perHour));
  const how = (x) => (x.r === 'now' ? '<b class="now">IN PROGRESS</b>' : x.r === 'break' ? (STUDY.locked && STUDY.brk && x === sessions[0] ? '<b class="now">ON A BREAK</b>' : 'ENDED ON A BREAK') : x.r === 'early' ? '<b class="bad">ENDED EARLY</b>' : x.r === 'closed' ? '<b class="bad">APP CLOSED</b>' : x.r === 'paused' ? 'PAUSED' : x.r === 'test' ? 'TEST HANDED IN' : 'FINISHED');
  body.innerHTML = `
    <div class="tiles">
      <div class="tile2"><span>TODAY</span><b>${studyDur(today)}</b><small>${streak ? `${plural(streak, 'DAY').toUpperCase()} IN A ROW` : 'NO STREAK YET'}</small></div>
      <div class="tile2"><span>LAST 7 DAYS</span><b>${studyDur(week)}</b><small>ABOUT ${studyDur(week / 7)} A DAY</small></div>
      <div class="tile2"><span>THIS MONTH</span><b>${studyDur(month)}</b><small>${studyDur(all)} ALTOGETHER</small></div>
      <div class="tile2"><span>SESSIONS</span><b>${sessions.length}</b><small>LONGEST ${studyDur(longest.ms)}${early ? ` // ${early} ENDED EARLY` : ''}</small></div>
    </div>
    <div class="chart"><div class="ch">MINUTES STUDIED PER DAY // LAST 30 DAYS</div>
      <div class="bars">${chart.map((c, i) => `<i style="height:${Math.max(c.min ? 3 : 0, (c.min / maxMin) * 100)}%" class="${i === 29 ? 'today' : ''}" title="${fmtDay(c.t)}: ${c.min} min"></i>`).join('')}</div></div>
    <div class="rep-charts">
      <div class="rep-box"><div class="ch">RECENT SESSIONS</div><div class="stlog">${sessions.slice(0, 12).map((x) => `<div class="sl">
        <span class="d">${fmtDay(x.s)}</span><span class="t">${hhmm(x.s)}–${hhmm(x.e)}</span><span class="m">${studyDur(x.ms)}</span>
        <span class="h">${x.st ? '<b class="st">STRICT</b> ' : ''}${how(x)}${x.brk > 30000 ? ` <i>// ${studyDur(x.brk)} OF BREAKS</i>` : ''}${x.p && x.r !== 'now' && x.r !== 'break' && Math.abs(x.p - x.e) > 60000 && x.r !== 'time' && x.r !== 'test' ? ` <i>// PLANNED ${hhmm(x.p)}</i>` : ''}</span></div>`).join('')}</div></div>
      <div class="rep-box"><div class="ch">WHEN YOU STUDY${perHour.some(Boolean) ? ` // MOSTLY AROUND ${dayHour(peak)}` : ''}</div>
        <div class="hours">${perHour.map((ms, h) => `<i style="height:${Math.max(ms ? 4 : 0, (ms / maxHour) * 100)}%" class="${h === peak && ms ? 'hi' : ''}" title="${dayHour(h)}: ${Math.round(ms / 60000)} min"></i>`).join('')}</div>
        <div class="hlab">${dayAxis()}</div></div>
    </div>`;
}
// while a session runs, the page counts along
setInterval(() => { if (view === 'stats' && ST.study && STUDY.locked) renderStudyStats(); }, 30000);

// called once the app has booted: alarms start, and a session that was still running carries on
async function initStudy() {
  initClocks();
  studyOpts();
  studyTick();
  if (!desktop || !window.aperture.study) return;
  tmCheck();
  window.aperture.onStudy((s) => {
    if (s.warn) return studyWarned(s.warn);
    if (s.until) { if (STUDY.locked) studyApply(s); else studyEnter(s.until, s.strict, true, s); }
    else studyFinished(s.reason || 'time');
  });
  // (a strict session has no breaks to wait for)
  window.aperture.onNote?.((n) => toast({
    link: `> LINKS STAY CLOSED UNTIL THE TEST IS OVER${STUDY.strict || STUDY.test ? '' : ' (OR YOU TAKE A BREAK)'}.`,
    folder: `> FOLDERS STAY CLOSED UNTIL THE TEST IS OVER${STUDY.strict || STUDY.test ? '' : ' (OR YOU TAKE A BREAK)'}.`,
    close: '> STILL ON A BREAK. THE APP STAYS OPEN SO IT CAN LOCK AGAIN AFTER.',
  }[n]));
  const s = await window.aperture.study('state').catch(() => null);
  if (s?.until > Date.now() && !STUDY.locked) studyEnter(s.until, s.strict, true, s);
}
