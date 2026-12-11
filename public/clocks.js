// ===== timer, stopwatch and alarm (study mode's TIMERS tab) =====
// they keep running whatever screen you're on, and the alarms ring whenever the app is open. the ringing has its
// own little sound, separate from the music, so the equalizer, volume and sleep timer never touch it
const CLK = {
  ready: false, page: 'timer',
  timer: { total: 25 * 60000, left: 25 * 60000, end: 0, state: 'idle' }, // idle, run, pause
  sw: { start: 0, acc: 0, run: false, laps: [] },
  fired: '', tick: 0, audio: null,
};
const p2 = (n) => String(n).padStart(2, '0');
function clkFmt(ms, cs = false) {
  ms = Math.max(0, ms);
  const t = cs ? Math.floor(ms / 10) : Math.ceil(ms / 1000);
  const s = cs ? Math.floor(t / 100) : t;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const main = h ? `${h}:${p2(m)}:${p2(r)}` : `${p2(m)}:${p2(r)}`;
  return cs ? `${main}.${p2(t % 100)}` : main;
}

// ---- the sound ----
function clkChime() {
  try {
    CLK.audio ||= new AudioContext();
    const ac = CLK.audio, t = ac.currentTime;
    if (ac.state === 'suspended') ac.resume();
    [[880, 0], [1174.7, 0.16], [1568, 0.32], [1174.7, 0.62], [1568, 0.78]].forEach(([f, d]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t + d);
      g.gain.linearRampToValueAtTime(0.22, t + d + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.45);
      o.connect(g).connect(ac.destination);
      o.start(t + d);
      o.stop(t + d + 0.5);
    });
  } catch {}
}
// a popup that rings until you deal with it (or 3 minutes pass). buttons: [[label, fn, hot]]
function clkRing(title, big, small, buttons) {
  const d = document.createElement('div');
  d.className = 'dlg pop ringdlg';
  d.innerHTML = `<div class="dlgbox"><div class="t">APERTURE EDUCATION // ${esc(title)}</div><div class="b">
    <div class="ringbig">${esc(big)}</div>${small ? `<div class="ringsmall">${esc(small)}</div>` : ''}
    <div class="act">${buttons.map(([l, , hot], i) => `<button class="cmd bx ${hot ? 'hot' : ''}" data-b="${i}">${esc(l)}</button>`).join('')}</div></div></div>`;
  screen.appendChild(d);
  clkChime();
  const started = Date.now();
  const loop = setInterval(() => {
    // Esc removes popups, so the ringing stops with it
    if (!d.isConnected || Date.now() - started > 180000) return clearInterval(loop);
    clkChime();
  }, 1600);
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]');
    if (!b) return;
    clearInterval(loop);
    d.remove();
    buttons[+b.dataset.b][1]?.();
  });
  setTimeout(() => d.querySelector('.hot')?.focus(), 30);
}

// ---- a time of day to pick: two big numbers with arrows, the wheel works on them too ----
// on a 12 hour clock there's an AM / PM next to them. typing 14 for the hour still works, that's 2 PM
function makeTimePicker(host, h, m, onChange) {
  const twelve = clock12();
  host.classList.add('tpick');
  host.innerHTML = `<div class="tpu"><button type="button" class="tpb" data-d="h+">▲</button><input class="tpin" data-u="h" maxlength="2" inputmode="numeric" spellcheck="false"><button type="button" class="tpb" data-d="h-">▼</button><small>HOUR</small></div>
    <span class="tpc">:</span>
    <div class="tpu"><button type="button" class="tpb" data-d="m+">▲</button><input class="tpin" data-u="m" maxlength="2" inputmode="numeric" spellcheck="false"><button type="button" class="tpb" data-d="m-">▼</button><small>MINUTE</small></div>${twelve ? '<div class="tphalf"><button type="button" data-half="0">AM</button><button type="button" data-half="1">PM</button></div>' : ''}`;
  const st = { h, m };
  const [ih, im] = host.querySelectorAll('.tpin');
  const half = () => host.querySelectorAll('[data-half]').forEach((b) => b.classList.toggle('on', +b.dataset.half === (st.h < 12 ? 0 : 1)));
  const show = () => { ih.value = twelve ? st.h % 12 || 12 : p2(st.h); im.value = p2(st.m); half(); onChange?.(st.h, st.m); };
  const step = (u, d) => {
    if (u === 'h') st.h = (st.h + d + 24) % 24;
    else {
      const total = st.h * 60 + st.m + d * 5 - (d > 0 ? st.m % 5 : (st.m % 5 ? st.m % 5 - 5 : 0));
      const t = ((total % 1440) + 1440) % 1440;
      st.h = Math.floor(t / 60);
      st.m = t % 60;
    }
    show();
  };
  const setHalf = (n) => { st.h = (st.h % 12) + n * 12; show(); };
  host.addEventListener('mousedown', (e) => { if (e.target.closest('.tpb')) e.preventDefault(); });
  host.addEventListener('click', (e) => {
    const b = e.target.closest('.tpb'), n = e.target.closest('[data-half]');
    if (b) step(b.dataset.d[0], b.dataset.d[1] === '+' ? 1 : -1);
    if (n) setHalf(+n.dataset.half);
  });
  host.addEventListener('wheel', (e) => { const i = e.target.closest('.tpu')?.querySelector('.tpin'); if (!i) return; e.preventDefault(); step(i.dataset.u, e.deltaY < 0 ? 1 : -1); }, { passive: false });
  for (const i of [ih, im]) {
    i.addEventListener('focus', () => i.select());
    // a click picks the whole number too, so typing replaces it (the browser would put the cursor somewhere in it)
    i.addEventListener('mousedown', (e) => { e.preventDefault(); i.focus(); i.select(); });
    i.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); step(i.dataset.u, e.key === 'ArrowUp' ? 1 : -1); i.select(); }
      if (twelve && /^[ap]$/i.test(e.key)) { e.preventDefault(); setHalf(e.key.toLowerCase() === 'p' ? 1 : 0); i.select(); }
    });
    i.addEventListener('input', () => {
      if (/\D/.test(i.value)) i.value = i.value.replace(/\D/g, '');
      const n = parseInt(i.value, 10);
      if (Number.isNaN(n)) return;
      if (i.dataset.u !== 'h') st.m = Math.min(59, n);
      else if (twelve && n > 0 && n < 13) st.h = (n % 12) + (st.h < 12 ? 0 : 12); // the same half of the day
      else st.h = Math.min(23, n);
      half();
      onChange?.(st.h, st.m);
      // two digits typed in the hour: carry on in the minutes
      if (i === ih && i.value.length === 2) { im.focus(); }
    });
    i.addEventListener('blur', show);
  }
  show();
  return { get: () => ({ ...st }), set(nh, nm) { st.h = nh; st.m = nm; show(); } };
}

// ---- timer ----
function tmSetFromInputs() {
  const v = (id) => Math.max(0, parseInt($(id).value, 10) || 0);
  const ms = (Math.min(99, v('#tmH')) * 3600 + Math.min(59, v('#tmM')) * 60 + Math.min(59, v('#tmS'))) * 1000;
  CLK.timer.total = CLK.timer.left = ms;
}
function tmStart() {
  const T = CLK.timer;
  if (T.left <= 0) return toast('> SET A TIME FIRST.');
  T.end = Date.now() + T.left;
  T.state = 'run';
  saveProfile({ timerLast: T.total });
  clkDraw();
}
function tmPause() { const T = CLK.timer; T.left = T.end - Date.now(); T.state = 'pause'; clkDraw(); }
function tmReset() { const T = CLK.timer; T.state = 'idle'; T.left = T.total; clkDraw(); }
function tmDone() {
  const T = CLK.timer;
  T.state = 'idle';
  T.left = T.total;
  clkDraw();
  clkRing('TIMER', "TIME'S UP", `${clkFmt(T.total)} have passed.`, [['[ AGAIN ]', tmStart], ['[ OK ]', null, true]]);
}

// ---- stopwatch ----
const swNow = () => CLK.sw.acc + (CLK.sw.run ? Date.now() - CLK.sw.start : 0);
function swToggle() {
  const S = CLK.sw;
  if (S.run) { S.acc += Date.now() - S.start; S.run = false; } else { S.start = Date.now(); S.run = true; }
  clkDraw();
}
function swLap() {
  const S = CLK.sw;
  if (!S.run) return;
  const t = swNow();
  S.laps.push(t);
  swLaps();
}
function swReset() { const S = CLK.sw; S.run = false; S.acc = 0; S.laps = []; swLaps(); clkDraw(); }
function swLaps() {
  const L = CLK.sw.laps;
  const splits = L.map((t, i) => t - (L[i - 1] || 0));
  const best = splits.length > 1 ? Math.min(...splits) : -1, worst = splits.length > 1 ? Math.max(...splits) : -1;
  $('#swLaps').innerHTML = L.length ? `<div class="lrow head"><span>LAP</span><span>TIME</span><span>TOTAL</span></div>${L.map((t, i) => `<div class="lrow ${splits[i] === best ? 'best' : splits[i] === worst ? 'worst' : ''}"><span>${p2(i + 1)}</span><span>${clkFmt(splits[i], true)}</span><span>${clkFmt(t, true)}</span></div>`).reverse().join('')}`
    : '<div class="lnone">LAP marks a time without stopping.</div>';
}

// ---- saved stopwatch times: { id, n (name), t (ms), d (when it was saved) } ----
// for keeping how long something took. the same name again is the same task, and its fastest time gets marked
const swSaved = () => profile.swSaved || [];
const swKey = (n) => n.trim().toLowerCase();
function swBest(name, list = swSaved()) {
  const k = swKey(name), same = list.filter((x) => swKey(x.n) === k);
  return same.length ? Math.min(...same.map((x) => x.t)) : null;
}
function swSaveDlg() {
  const t = swNow();
  if (!t) return toast('> START THE STOPWATCH FIRST.');
  $('.dlg.pop')?.remove();
  // names used before, newest first, each once (as it was written last time)
  const seen = new Map();
  for (const x of swSaved().slice().reverse()) if (!seen.has(swKey(x.n))) seen.set(swKey(x.n), x.n);
  const names = [...seen.values()].slice(0, 30);
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop" id="swDlg"><form class="dlgbox"><div class="t">APERTURE EDUCATION // SAVE THIS TIME</div><div class="b">
    <div class="ringbig">${clkFmt(t, true)}</div>
    <label class="allab">WHAT WAS IT?<input class="askin" id="swName" maxlength="60" spellcheck="false" autocomplete="off" list="swNames" placeholder="like CHAPTER 3 EXERCISES"></label>
    <datalist id="swNames">${names.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="swcmp" id="swCmp"></div>
    <label class="check"><input type="checkbox" id="swClear" ${CLK.sw.run ? '' : 'checked'}><span></span>RESET THE STOPWATCH AFTER</label>
    <div class="act"><button type="button" class="cmd" id="swNo">[ CANCEL ]</button><button type="submit" class="cmd hot" id="swYes" disabled>[ SAVE ]</button></div></div></form></div>`);
  const dlg = $('#swDlg'), inp = $('#swName');
  // typing a name you used before says how this one compares
  const cmp = () => {
    const n = inp.value.trim(), best = n ? swBest(n) : null;
    $('#swYes').disabled = !n;
    $('#swCmp').innerHTML = best == null ? '' : t < best ? `&gt; NEW BEST. ${clkFmt(best - t, true)} FASTER THAN ${clkFmt(best, true)}.`
      : t === best ? '&gt; EXACTLY YOUR BEST.' : `&gt; ${clkFmt(t - best, true)} SLOWER THAN YOUR BEST (${clkFmt(best, true)}).`;
  };
  inp.addEventListener('input', cmp);
  $('#swNo').addEventListener('click', () => dlg.remove());
  dlg.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = inp.value.trim();
    if (!n) return;
    const best = swBest(n);
    saveProfile({ swSaved: [...swSaved(), { id: Date.now(), n, t, d: Date.now() }].slice(-500) });
    if ($('#swClear').checked) swReset();
    dlg.remove();
    swSavedDraw();
    toast(best != null && t < best ? `> NEW BEST FOR ${n.toUpperCase()}: ${clkFmt(t, true)}` : `> SAVED: ${n.toUpperCase()} // ${clkFmt(t, true)}`);
  });
  setTimeout(() => inp.focus(), 30);
}
function swSavedDraw() {
  const box = $('#swSaved');
  if (!box) return;
  const list = swSaved();
  // the fastest of each name that's been saved more than once
  const count = new Map(), best = new Map();
  for (const x of list) {
    const k = swKey(x.n);
    count.set(k, (count.get(k) || 0) + 1);
    if (!best.has(k) || x.t < best.get(k).t) best.set(k, x);
  }
  const when = (d) => { const a = new Date(d); return `${p2(a.getDate())}/${p2(a.getMonth() + 1)} ${hhmm(a)}`; };
  box.innerHTML = list.length ? `<div class="srow head"><span>SAVED TIMES</span><span>TIME</span><span>WHEN</span><span></span></div>${list.slice().reverse().map((x) => {
    const top = count.get(swKey(x.n)) > 1 && best.get(swKey(x.n)) === x;
    return `<div class="srow${top ? ' best' : ''}" data-id="${x.id}"><span class="sn" title="${esc(x.n)}">${esc(x.n)}${top ? '<b>BEST</b>' : ''}</span><span>${clkFmt(x.t, true)}</span><span class="sw">${when(x.d)}</span><span class="sa"><button class="cmd" data-sact="ren" title="Rename">[ ✎ ]</button><button class="cmd" data-sact="del" title="Delete">[ ✕ ]</button></span></div>`;
  }).join('')}` : '<div class="lnone">SAVE keeps the time with a name, so you can see how long things take you.</div>';
}

// ---- alarms: { id, h, m, label, on, daily } ----
const alarms = () => profile.alarms || [];
function alSave(list) { saveProfile({ alarms: list }); alDraw(); }
function alNext(a) {
  const n = new Date(), d = new Date(n);
  d.setHours(a.h, a.m, 0, 0);
  if (d <= n) d.setDate(d.getDate() + 1);
  return d;
}
function alIn(ms) {
  const m = Math.round(ms / 60000), h = Math.floor(m / 60);
  return h ? `${h} H ${m % 60} MIN` : `${m} MIN`;
}
function alDraw() {
  const box = $('#alList');
  if (!box) return;
  const list = alarms();
  box.innerHTML = list.length ? list.map((a) => `<div class="alrow ${a.on ? 'on' : ''}" data-id="${a.id}">
      <div class="alt">${dayTime(a.h, a.m)}</div>
      <div class="all"><b>${esc(a.label || 'ALARM')}</b><small>${a.on ? `RINGS IN ${alIn(alNext(a) - Date.now())}` : 'OFF'} // ${a.daily ? 'EVERY DAY' : 'ONCE'}</small></div>
      <div class="seg2"><button class="cmd ${a.on ? 'on' : ''}" data-act="on">[ ${a.on ? 'ON' : 'OFF'} ]</button><button class="cmd" data-act="daily">[ ${a.daily ? 'EVERY DAY' : 'ONCE'} ]</button><button class="cmd" data-act="edit">[ CHANGE ]</button><button class="cmd" data-act="del">[ ✕ ]</button></div>
    </div>`).join('') : '<div class="lnone">No alarms yet.</div>';
}
function alEdit(a) {
  $('.dlg.pop')?.remove();
  const n = new Date();
  const cur = a || { h: (n.getHours() + 1) % 24, m: 0, label: '', daily: false };
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop" id="alDlg"><form class="dlgbox"><div class="t">APERTURE EDUCATION // ${a ? 'CHANGE ALARM' : 'NEW ALARM'}</div><div class="b">
    <div class="tpwrap" id="alPick"></div>
    <label class="allab">LABEL<input class="askin" id="alLabel" maxlength="40" spellcheck="false" autocomplete="off" placeholder="ALARM"></label>
    <div class="seg2"><button type="button" class="cmd" data-daily="0">[ ONCE ]</button><button type="button" class="cmd" data-daily="1">[ EVERY DAY ]</button></div>
    <div class="act"><button type="button" class="cmd" id="alNo">[ CANCEL ]</button><button type="submit" class="cmd hot">[ SAVE ]</button></div></div></form></div>`);
  const dlg = $('#alDlg');
  const pick = makeTimePicker($('#alPick'), cur.h, cur.m);
  let daily = !!cur.daily;
  const seg = () => $$('[data-daily]', dlg).forEach((b) => b.classList.toggle('on', (b.dataset.daily === '1') === daily));
  seg();
  $('#alLabel').value = cur.label || '';
  $$('[data-daily]', dlg).forEach((b) => b.addEventListener('click', () => { daily = b.dataset.daily === '1'; seg(); }));
  $('#alNo').addEventListener('click', () => dlg.remove());
  dlg.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const { h, m } = pick.get();
    const item = { id: a?.id || Date.now(), h, m, label: $('#alLabel').value.trim(), on: true, daily };
    const list = alarms().filter((x) => x.id !== item.id);
    alSave([...list, item].sort((x, y) => x.h * 60 + x.m - (y.h * 60 + y.m)));
    dlg.remove();
    toast(`> ALARM SET FOR ${dayTime(h, m)} // IN ${alIn(alNext(item) - Date.now())}`);
  });
  setTimeout(() => dlg.querySelector('.tpin').focus(), 30);
}
function alCheck(now) {
  const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()} ${now.getHours()}:${now.getMinutes()}`;
  if (key === CLK.fired) return;
  const due = alarms().filter((a) => a.on && a.h === now.getHours() && a.m === now.getMinutes());
  if (!due.length) return;
  CLK.fired = key;
  // one-off alarms switch themselves off once they've rung
  alSave(alarms().map((a) => (due.some((d) => d.id === a.id) && !a.daily ? { ...a, on: false } : a)));
  for (const a of due) {
    clkRing('ALARM', dayTime(a.h, a.m), a.label || '', [
      ['[ SNOOZE 5 MIN ]', () => {
        const t = new Date(Date.now() + 5 * 60000);
        const s = { id: Date.now(), h: t.getHours(), m: t.getMinutes(), label: `${a.label || 'ALARM'} (SNOOZED)`, on: true, daily: false, snooze: true };
        alSave([...alarms().filter((x) => !(x.snooze && !x.on)), s]);
      }],
      ['[ OK ]', null, true],
    ]);
  }
}

document.addEventListener('clock', () => { alDraw(); swSavedDraw(); }); // 12 or 24 hours

// ---- the screen ----
function clkDraw() {
  const T = CLK.timer, S = CLK.sw;
  const tLeft = T.state === 'run' ? T.end - Date.now() : T.left;
  // the side menu shows whatever is counting
  const badge = T.state === 'run' || T.state === 'pause' ? clkFmt(tLeft) : S.run ? clkFmt(swNow()) : '';
  const nb = $('#nClock');
  if (nb && nb.textContent !== badge) nb.textContent = badge;
  if (!CLK.ready || view !== 'clock') return;
  if (CLK.page === 'timer') {
    const idle = T.state === 'idle';
    $$('#clkTimer .tin').forEach((i) => (i.readOnly = !idle));
    $('#clkTimer').classList.toggle('running', !idle);
    const s = Math.ceil(Math.max(0, tLeft) / 1000);
    const vals = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60];
    ['#tmH', '#tmM', '#tmS'].forEach((id, k) => {
      const el = $(id), v = p2(vals[k]);
      if (!(idle && document.activeElement === el) && el.value !== v) el.value = v; // not while you're typing in it
    });
    const frac = T.total ? clamp(1 - tLeft / T.total, 0, 1) : 0;
    const cells = $$('#tmBar i'), on = Math.round(frac * cells.length);
    cells.forEach((c, k) => c.classList.toggle('on', !idle && k < on));
    $('#tmGo').textContent = T.state === 'run' ? '[ PAUSE ]' : T.state === 'pause' ? '[ CARRY ON ]' : '[ START ]';
    $('#tmEnd').textContent = T.state === 'run' ? `RINGS AT ${new Date(T.end).toTimeString().slice(0, 5)}` : T.state === 'pause' ? 'PAUSED' : '';
  } else if (CLK.page === 'sw') {
    $('#swTime').textContent = clkFmt(swNow(), true);
    $('#swGo').textContent = S.run ? '[ STOP ]' : S.acc ? '[ CARRY ON ]' : '[ START ]';
    $('#swLap').disabled = !S.run;
    $('#swSave').disabled = !swNow();
  }
}
function clkPage(p) {
  CLK.page = p;
  $$('#clkTabs [data-page]').forEach((b) => b.classList.toggle('on', b.dataset.page === p));
  $$('.clkpage').forEach((x) => (x.hidden = x.dataset.page !== p));
  if (p === 'alarm') alDraw();
  clkDraw();
}
function initClocksView() {
  if (CLK.ready) return;
  CLK.ready = true;
  $('#tmBar').innerHTML = '<i></i>'.repeat(40);
  const last = profile.timerLast || 25 * 60000;
  CLK.timer.total = CLK.timer.left = last;
  $('#tmPresets').innerHTML = [5, 10, 15, 25, 45, 60, 90].map((m) => `<button class="cmd" data-min="${m}">[ ${m < 60 ? `${m} MIN` : `${m / 60} H`.replace('1.5 H', '1 H 30')} ]</button>`).join('');
  $('#tmPresets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-min]');
    if (!b || CLK.timer.state !== 'idle') return;
    CLK.timer.total = CLK.timer.left = +b.dataset.min * 60000;
    clkDraw();
  });
  $$('#clkTimer .tin').forEach((i) => {
    i.addEventListener('focus', () => i.select());
    i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, ''); });
    i.addEventListener('blur', () => { if (CLK.timer.state === 'idle') { tmSetFromInputs(); clkDraw(); } });
    i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { i.blur(); tmStart(); } });
  });
  $('#clkTimer').addEventListener('click', (e) => {
    const b = e.target.closest('[data-adj]');
    if (!b || CLK.timer.state !== 'idle') return;
    tmSetFromInputs();
    const unit = { h: 3600000, m: 60000, s: 1000 }[b.dataset.adj[0]] * (b.dataset.adj[1] === '+' ? 1 : -1);
    CLK.timer.total = CLK.timer.left = clamp(CLK.timer.total + unit, 0, 99 * 3600000 + 59 * 60000 + 59000);
    clkDraw();
  });
  $('#tmGo').addEventListener('click', () => (CLK.timer.state === 'run' ? tmPause() : tmStart()));
  $('#tmReset').addEventListener('click', tmReset);
  $('#swGo').addEventListener('click', swToggle);
  $('#swLap').addEventListener('click', swLap);
  $('#swReset').addEventListener('click', swReset);
  $('#swSave').addEventListener('click', swSaveDlg);
  $('#swSaved').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-sact]');
    if (!b) return;
    const id = +b.closest('[data-id]').dataset.id, x = swSaved().find((s) => s.id === id);
    if (!x) return;
    if (b.dataset.sact === 'ren') {
      const n = await ask({ title: 'RENAME SAVED TIME', text: `${clkFmt(x.t, true)}, saved ${new Date(x.d).toLocaleDateString()}`, input: true, value: x.n, ok: '[ RENAME ]' });
      if (!n) return;
      saveProfile({ swSaved: swSaved().map((s) => (s.id === id ? { ...s, n: n.slice(0, 60) } : s)) });
    } else {
      if (!(await ask({ title: 'DELETE SAVED TIME', text: `Delete "${x.n}" (${clkFmt(x.t, true)})?`, ok: '[ DELETE ]' }))) return;
      saveProfile({ swSaved: swSaved().filter((s) => s.id !== id) });
    }
    swSavedDraw();
  });
  $('#alAdd').addEventListener('click', () => alEdit(null));
  $('#alList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const id = +b.closest('[data-id]').dataset.id;
    const list = alarms(), a = list.find((x) => x.id === id);
    if (!a) return;
    if (b.dataset.act === 'on') alSave(list.map((x) => (x.id === id ? { ...x, on: !x.on } : x)));
    else if (b.dataset.act === 'daily') alSave(list.map((x) => (x.id === id ? { ...x, daily: !x.daily } : x)));
    else if (b.dataset.act === 'edit') alEdit(a);
    else if (b.dataset.act === 'del') alSave(list.filter((x) => x.id !== id));
  });
  $$('#clkTabs [data-page]').forEach((b) => b.addEventListener('click', () => clkPage(b.dataset.page)));
  swLaps();
  swSavedDraw();
  clkPage('timer');
}
// started once at boot so alarms ring even when study mode isn't on
function initClocks() {
  clearInterval(CLK.tick);
  let lastMin = -1;
  CLK.tick = setInterval(() => {
    const T = CLK.timer;
    if (T.state === 'run' && Date.now() >= T.end) tmDone();
    const now = new Date();
    if (now.getMinutes() !== lastMin || now.getSeconds() < 2) { lastMin = now.getMinutes(); alCheck(now); if (view === 'clock' && CLK.page === 'alarm') alDraw(); }
    clkDraw();
  }, 100);
}
document.addEventListener('view', (e) => {
  if (e.detail !== 'clock') return;
  initClocksView();
  clkPage(CLK.page);
});
// space starts and stops the stopwatch / timer while you're on it (instead of the music)
document.addEventListener('keydown', (e) => {
  if (view !== 'clock' || e.code !== 'Space' || e.target.closest?.('input, textarea, select') || $('.dlg.pop')) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (CLK.page === 'sw') swToggle();
  else if (CLK.page === 'timer') (CLK.timer.state === 'run' ? tmPause() : tmStart());
}, true);
