import { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage, screen, session, powerMonitor, components } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startServer, OUTPUT, KEY, KEY_COOKIE } from './server.js';
import { statsMerge } from './public/statsmerge.js';
import { joinStats } from './lib/sharedstats.js';
import { blockKeys } from './lib/studykeys.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON = path.join(__dirname, 'build', 'icon.png');
// Aperture Education: its own name (package.json), so it has its own folder in %APPDATA%, its own install and taskbar
// entry, and it can run next to the normal Aperture Tunes
const NAME = app.getName();
// in Windows menus & marks the shortcut letter, && is a real &
const MENU_NAME = NAME.replace(/&/g, '&&');

// it used to be called Aperture Tunes & Education, and Aperture Tunes Personalized before that. the first time it opens
// under the new name it takes everything from the newest of those folders: settings, notes, history, study log, your
// code and the AI sign-ins. this has to happen before anything else opens the new folder. the old folder is left as it was
const OLD_NAMES = ['Aperture Tunes & Education', 'Aperture Tunes Personalized'];
(function adoptOldName() {
  try {
    const mine = app.getPath('userData');
    if (fs.existsSync(path.join(mine, 'profile.json'))) return;
    const old = OLD_NAMES.map((n) => path.join(app.getPath('appData'), n)).find((d) => d !== mine && fs.existsSync(path.join(d, 'profile.json')));
    if (!old) return;
    // caches get rebuilt by themselves, and the lock files belong to the old app
    const skip = new Set(['lockfile', 'SingletonLock', 'SingletonCookie', 'SingletonSocket', 'DevToolsActivePort', 'Crashpad', 'Cache', 'Code Cache', 'GPUCache',
      'GPUPersistentCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'GrShaderCache', 'ShaderCache', 'study-keys.exe', 'study-keys.cs', 'study-keys.ps1']);
    // file by file, so one the old app still has open doesn't keep the rest from coming along. profile.json goes last:
    // once that's there, this doesn't run again
    const copy = (from, to) => {
      for (const d of fs.readdirSync(from, { withFileTypes: true })) {
        if (skip.has(d.name) || (from === old && d.name === 'profile.json')) continue;
        const a = path.join(from, d.name), b = path.join(to, d.name);
        try {
          if (d.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copy(a, b); } else if (d.isFile()) fs.copyFileSync(a, b);
        } catch {}
      }
    };
    fs.mkdirSync(mine, { recursive: true });
    copy(old, mine);
    fs.copyFileSync(path.join(old, 'profile.json'), path.join(mine, 'profile.json'));
  } catch {}
})();

if (!app.requestSingleInstanceLock()) app.quit();

let win, mini, tray, port;
let quitting = false;
let lastState = null; // what's playing, so the mini player and tray can show it

// your username, settings, playlists and queue get saved in %APPDATA%\Aperture Education\profile.json
const profileFile = () => path.join(app.getPath('userData'), 'profile.json');

// the first time it opens it takes a copy of the normal Aperture Tunes' library, settings, playlists and caches, so
// nothing has to be set up again. from then on the two keep their own and don't touch each other's (except the
// listening statistics, those are shared, see statsFile)
function adoptNormalData() {
  const mine = app.getPath('userData');
  const normal = path.join(app.getPath('appData'), 'Aperture Tunes');
  if (mine === normal || fs.existsSync(path.join(mine, 'profile.json')) || !fs.existsSync(path.join(normal, 'profile.json'))) return;
  fs.mkdirSync(mine, { recursive: true });
  for (const f of ['library.json', 'loudness.json', 'lyrics', 'covers', 'profile.json']) {
    try { fs.cpSync(path.join(normal, f), path.join(mine, f), { recursive: true, force: false }); } catch {}
  }
}
let profile = null;
function readProfile() {
  if (!profile) {
    try {
      profile = JSON.parse(fs.readFileSync(profileFile(), 'utf8'));
    } catch {
      profile = {};
    }
  }
  return profile;
}
function writeProfile(patch) {
  profile = { ...readProfile(), ...patch };
  fs.mkdirSync(path.dirname(profileFile()), { recursive: true });
  fs.writeFileSync(profileFile(), JSON.stringify(profile));
  return profile;
}

// listening statistics: shared with the normal Aperture Tunes. both use its stats.json (%APPDATA%\Aperture Tunes), so
// the two apps show the same history, and saving merges (public/statsmerge.js) so both can be open at the same time
const statsFile = () => path.join(app.getPath('appData'), 'Aperture Tunes', 'stats.json');
// Education used to keep its own copy. the first time it opens with shared statistics, its history and the normal
// app's become one (lib/sharedstats.js), its old file stays as stats.json.before-sharing. when it first opened (its
// folder, or the one from its old name) is where the two copies went their own ways
function shareStats() {
  const born = [app.getPath('userData'), ...OLD_NAMES.map((n) => path.join(app.getPath('appData'), n))]
    .map((d) => { try { return fs.statSync(d).birthtimeMs; } catch { return Infinity; } });
  try { joinStats(path.join(app.getPath('userData'), 'stats.json'), statsFile(), Math.min(...born)); } catch {}
}
function readStats() {
  try {
    return JSON.parse(fs.readFileSync(statsFile(), 'utf8'));
  } catch {
    return null;
  }
}
function writeStats(data) {
  fs.mkdirSync(path.dirname(statsFile()), { recursive: true });
  // written to a temp file first so a crash mid-write can't wipe the history (with its own name: another copy of the
  // app may be saving at the same moment)
  const tmp = `${statsFile()}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, statsFile());
}
// another copy of Aperture Tunes may have saved to the same file since this one last read it: what's in the file now,
// plus what was listened to here since then (public/statsmerge.js). gives back what the file holds afterwards
function saveStats(base, mine) {
  const out = statsMerge(base, mine, readStats());
  writeStats(out);
  return out;
}

const keepInside = (b) => (b && screen.getAllDisplays().some((d) => b.x >= d.bounds.x - 50 && b.y >= d.bounds.y - 50 && b.x < d.bounds.x + d.bounds.width && b.y < d.bounds.y + d.bounds.height) ? b : null);

async function createWindow() {
  adoptNormalData();
  shareStats();
  process.env.APERTURE_DATA = app.getPath('userData');
  process.env.APERTURE_MUSIC = app.getPath('music');
  process.env.APERTURE_PICTURES = app.getPath('pictures');
  port = await startServer(0);
  // the server's key (see server.js), for this run only. the app's windows send it along by themselves, nothing
  // else on the pc has it
  await session.defaultSession.cookies.set({ url: `http://127.0.0.1:${port}`, name: KEY_COOKIE, value: KEY, httpOnly: true, sameSite: 'strict' });
  win = new BrowserWindow({
    width: 1200,
    height: 740,
    minWidth: 960,
    minHeight: 600,
    frame: false,
    backgroundColor: '#140f06',
    title: NAME,
    icon: ICON,
    show: false,
    // keeps the music and crossfades going when the window is hidden in the tray. webviewTag is for the AI and SPOTIFY tabs
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), backgroundThrottling: false, webviewTag: true },
  });
  win.once('ready-to-show', () => win.show());
  // a study session that was still running when the app closed carries on
  const { studyUntil: until, studySessionStrict: strict } = readProfile();
  if (until > Date.now() + 5000) {
    study = { until, strict: !!strict };
    win.once('ready-to-show', () => studyStart(until, !!strict, true));
  } else if (readProfile().studySegStart || until) {
    // it ran out while the app was closed: what was studied before that still counts
    studyLogLeftover('closed');
    writeProfile({ studyUntil: 0, studySessionStrict: false, studySid: 0, studyBreakUsed: 0, studyBreakStart: 0, studyBreakEnd: 0, studyTest: 0, studyPrev: null });
  }
  // Task Manager left switched off (the app was killed after a strict session ran out): back on
  if (!(until > Date.now() + 5000 && strict)) taskMgr(true);
  // keep everything in this window, any web links open in your normal browser. only web links: anything else
  // (file:, or another app's link type) could start a program
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (studyLocked()) send('study-note', 'link');
    else if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  // closing can mean quit, hide to the tray, or swap to the mini player (set in options)
  // Windows shutting down or signing out: let go so it can, the session picks up again when the app opens next
  win.on('session-end', studyShutdown);
  win.on('close', (e) => {
    // not while studying, not even when quitting (Cmd+Q on a Mac). on a break it only gets out of the way: it has to be there to lock
    // up again when the break is over
    if (study) {
      e.preventDefault();
      quitting = false;
      if (study.brk) { win.minimize(); send('study-note', 'close'); }
      return;
    }
    if (quitting) return;
    const mode = readProfile().closeMode || 'quit';
    if (mode === 'quit') return;
    e.preventDefault();
    win.hide();
    if (mode === 'mini') openMini();
    else showTray();
  });
  // in the tray, minimised or behind the mini player nobody sees this window, but it isn't slowed down there (see
  // backgroundThrottling), so the page gets told: it stops drawing until it's back. the music doesn't notice
  for (const e of ['show', 'hide', 'minimize', 'restore']) win.on(e, () => send('awake', win.isVisible() && !win.isMinimized()));
  win.loadURL(`http://127.0.0.1:${port}/`);
}

function studyShutdown() {
  if (!study) return;
  const { until, strict } = study;
  studyEnd('shutdown');
  writeProfile({ studyUntil: until, studySessionStrict: strict });
}

function showMain() {
  if (!win) return;
  win.show();
  if (win.isMinimized()) win.restore();
  win.focus();
  if (mini) mini.close();
  if (tray) {
    tray.destroy();
    tray = null;
  }
}

function quit() {
  quitting = true;
  app.quit();
}

const media = (cmd) => win?.webContents.send('media', cmd);

function trayMenu() {
  const playing = lastState?.playing;
  return Menu.buildFromTemplate([
    { label: lastState?.title ? `${lastState.title} - ${lastState.artist || ''}` : 'Nothing playing', enabled: false },
    { type: 'separator' },
    { label: playing ? 'Pause' : 'Play', click: () => media('toggle') },
    { label: 'Next', click: () => media('next') },
    { label: 'Previous', click: () => media('prev') },
    { type: 'separator' },
    { label: `Open ${MENU_NAME}`, click: showMain },
    { label: 'Mini player', click: () => { win.hide(); openMini(); } },
    { label: 'Quit', click: quit },
  ]);
}

// a Mac's menu bar wants it a bit bigger, and sharp on its finer screens too
function trayIcon() {
  const src = nativeImage.createFromPath(ICON);
  if (process.platform !== 'darwin') return src.resize({ width: 16, height: 16 });
  const i = nativeImage.createEmpty();
  for (const n of [1, 2]) i.addRepresentation({ scaleFactor: n, width: 18 * n, height: 18 * n, buffer: src.resize({ width: 18 * n, height: 18 * n, quality: 'best' }).toPNG() });
  return i;
}
function showTray() {
  if (tray) return;
  tray = new Tray(trayIcon());
  tray.setToolTip(NAME);
  tray.setContextMenu(trayMenu());
  tray.on('click', showMain);
}

function openMini() {
  if (mini) return mini.show();
  if (tray) {
    tray.destroy();
    tray = null;
  }
  const p = readProfile();
  const pos = keepInside(p.miniPos);
  const area = screen.getPrimaryDisplay().workArea;
  mini = new BrowserWindow({
    width: 360,
    height: 96,
    x: pos ? pos.x : area.x + area.width - 380,
    y: pos ? pos.y : area.y + area.height - 116,
    frame: false,
    resizable: false,
    maximizable: false,
    skipTaskbar: false,
    alwaysOnTop: p.miniPin !== false,
    backgroundColor: '#140f06',
    title: NAME,
    icon: ICON,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs') },
  });
  mini.webContents.on('will-navigate', (e) => e.preventDefault());
  mini.loadURL(`http://127.0.0.1:${port}/mini.html`);
  mini.webContents.on('did-finish-load', () => lastState && mini?.webContents.send('np-state', lastState));
  mini.on('moved', () => {
    const [x, y] = mini.getPosition();
    writeProfile({ miniPos: { x, y } });
  });
  mini.on('closed', () => {
    mini = null;
    // closing the mini player while the big window is hidden would leave nothing on screen
    if (!quitting && win && !win.isVisible()) quit();
  });
}

// ===== study mode (personalized) =====
// the window goes full screen on top of everything and stays there until the time you picked: it can't be closed,
// minimised or left with Alt+Tab / Alt+F4 / the Windows key. the end time is saved, so quitting through Task Manager
// and opening the app again just carries on. Ctrl+Alt+Del still works, and END IT EARLY (the study button) is the
// way out. a strict session has no END IT EARLY, and if the app gets killed the key watcher opens it again.
// a break lifts all of that for a while (two hours altogether per session) and then puts it back by itself. a strict
// session has no breaks.
// a test (Programming 1, public/exam.js) locks the app the same way, for as long as it runs: study.test is when it
// ends at the latest. a test has no breaks and no END IT EARLY, handing it in (FINISH TEST) is the way out, strict or
// not. a study session that was already on when the test began carries on after it, the way it was (study.prev)
let study = null; // { until, strict, timer, watch, keys, covers, brk: { start, end, warns } while on a break, test, prev: { until, strict } }
let pop = null; // the little "your break is nearly over" window
const STUDY_MAX = 24 * 3600000;
const BREAK_MAX = 2 * 3600000; // breaks, altogether, in one session
const BREAK_MIN = 60000;
const send = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };
const studyLocked = () => !!study && !study.brk;

// other screens get covered so there's nothing to look at or click there
function studyCovers() {
  const mine = screen.getDisplayMatching(win.getBounds()).id;
  return screen.getAllDisplays().filter((d) => d.id !== mine).map((d) => {
    const c = new BrowserWindow({ ...d.bounds, frame: false, show: false, focusable: false, skipTaskbar: true, resizable: false, movable: false, minimizable: false, closable: false, backgroundColor: '#05080d' });
    c.setAlwaysOnTop(true, 'screen-saver');
    c.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent('<body style="margin:0;height:100vh;display:grid;place-items:center;background:#05080d;color:#3a74b0;font:13px Consolas,monospace;letter-spacing:3px">STUDY PROTOCOL IN PROGRESS // EYES ON THE MAIN SCREEN</body>')}`);
    c.once('ready-to-show', () => c.showInactive());
    return c;
  });
}
// ---- the study log, for STATISTICS > STUDY TIME: every stretch of time the lock was on ----
// { sid: when the session began, s / e: start and end of the stretch, p: the planned end, st: strict, r: how it ended:
// time, early, break (a break started, it carries on after), paused (Windows shut down in the middle, it carries on
// next time), closed (the app was killed), test (a test was handed in) }
function studyLog(seg) {
  if (!(seg.e > seg.s)) return;
  writeProfile({ studyLog: [...(readProfile().studyLog || []), seg].slice(-3000) });
}
// the session ended during a break: its last stretch was already written down, so only how it ended changes
function studyLogMark(sid, r) {
  const log = [...(readProfile().studyLog || [])];
  const i = log.findLastIndex((g) => g.sid === sid);
  if (i >= 0) { log[i] = { ...log[i], r }; writeProfile({ studyLog: log }); }
}
// a stretch that never got written down because the app was killed: it lasted until its last sign of life
function studyLogLeftover(reason) {
  const p = readProfile();
  if (!p.studySegStart) return;
  const e = Math.max(p.studySegStart, Math.min(p.studyBeat || p.studySegStart, p.studyUntil || Infinity));
  studyLog({ sid: p.studySid || p.studySegStart, s: p.studySegStart, e, p: p.studyUntil, st: p.studySessionStrict ? 1 : 0, r: reason });
  writeProfile({ studySegStart: 0 });
}
// back to the front whenever something else got focus (unless it's one of our own windows or a file picker)
function studyFront() {
  if (!study || !win || win.isDestroyed()) return;
  if (Date.now() >= study.until) return studyEnd('time');
  // a sign of life now and then, in case the app gets killed (see studyLogLeftover)
  if (Date.now() - (study.beat || 0) > 30000) { study.beat = Date.now(); writeProfile({ studyBeat: study.beat }); }
  if (study.brk) return studyBreakTick();
  if (win.isMinimized()) win.restore();
  if (!win.isVisible()) win.show();
  if (!win.isKiosk()) win.setKiosk(true);
  if (!BrowserWindow.getFocusedWindow() && win.isEnabled()) {
    win.setAlwaysOnTop(true, 'screen-saver');
    win.moveTop();
    win.focus();
  }
}
// the window's Windows handle, for the key helper (it keeps the screen on this window's virtual desktop)
const hwndOf = (w) => {
  try { const b = w.getNativeWindowHandle(); return String(b.length >= 8 ? b.readBigUInt64LE(0) : b.readUInt32LE(0)); } catch { return '0'; }
};
// ---- strict: no Task Manager ----
// Windows' own "Task Manager has been disabled" switch, for this Windows account only. the app is only allowed to
// flip it once you've said yes to that once (TASK MANAGER in options or the study setup asks Windows for permission,
// see taskMgrAllow). while a strict session runs it's on, and it goes back to how it was as soon as the session is over.
// so it can never stay off by mistake: the app puts it back whenever it starts without a strict session, and Windows
// itself puts it back at the next sign-in if the PC went down in the middle (RunOnce)
const TM_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\System';
const RUNONCE_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce';
// Windows' own programs by their full path (another whoami, Git's say, could be first in line otherwise)
const SYS32 = path.join(process.env.WINDIR || 'C:\\Windows', 'System32');
const REG = path.join(SYS32, 'reg.exe');
const tmFile = () => path.join(app.getPath('userData'), 'study-taskmgr.json');
const reg = (args) => new Promise((res) => execFile(REG, args, { windowsHide: true }, (err, out) => res(err ? null : String(out))));
let tmQueue = Promise.resolve();
const taskMgr = (on) => (tmQueue = tmQueue.then(() => (on ? taskMgrBack() : taskMgrOff())).catch(() => {}));
// can the app flip the switch? (only after the permission from taskMgrAllow; trying it with a value of its own)
async function taskMgrReady() {
  if (process.platform !== 'win32') return false;
  const ok = (await reg(['add', TM_KEY, '/v', 'ApertureTunesCheck', '/t', 'REG_DWORD', '/d', '1', '/f'])) != null;
  if (ok) await reg(['delete', TM_KEY, '/v', 'ApertureTunesCheck', '/f']);
  return ok;
}
async function taskMgrOff() {
  if (process.platform !== 'win32' || fs.existsSync(tmFile())) return;
  const out = await reg(['query', TM_KEY, '/v', 'DisableTaskMgr']);
  const m = out && /DisableTaskMgr\s+REG_DWORD\s+0x([0-9a-f]+)/i.exec(out);
  const prev = m ? parseInt(m[1], 16) : null;
  if (prev) return; // it's off already (someone else did that): not ours to touch
  const back = prev == null ? `"${REG}" delete "${TM_KEY}" /v DisableTaskMgr /f` : `"${REG}" add "${TM_KEY}" /v DisableTaskMgr /t REG_DWORD /d ${prev} /f`;
  if ((await reg(['add', RUNONCE_KEY, '/v', 'ApertureTunesTaskManager', '/t', 'REG_SZ', '/d', back, '/f'])) == null) return;
  fs.writeFileSync(tmFile(), JSON.stringify({ prev }));
  if ((await reg(['add', TM_KEY, '/v', 'DisableTaskMgr', '/t', 'REG_DWORD', '/d', '1', '/f'])) == null) await taskMgrBack();
}
async function taskMgrBack() {
  if (process.platform !== 'win32' || !fs.existsSync(tmFile())) return;
  let prev = null;
  try { prev = JSON.parse(fs.readFileSync(tmFile(), 'utf8')).prev; } catch {}
  const done = prev == null ? await reg(['delete', TM_KEY, '/v', 'DisableTaskMgr', '/f']) : await reg(['add', TM_KEY, '/v', 'DisableTaskMgr', '/t', 'REG_DWORD', '/d', String(prev), '/f']);
  // still on (that shouldn't happen): the note stays, so the next start or sign-in tries again
  if (done == null && (await reg(['query', TM_KEY, '/v', 'DisableTaskMgr'])) != null) return;
  await reg(['delete', RUNONCE_KEY, '/v', 'ApertureTunesTaskManager', '/f']);
  fs.rmSync(tmFile(), { force: true });
}
// the one-time permission: Windows asks "do you want to allow this app to make changes", and on yes a small
// PowerShell script running as administrator lets this Windows account (only) change that one setting by itself.
// nothing else changes. resolves to whether the app can flip it now
const TM_ALLOW = String.raw`$root = if ([Security.Principal.WindowsIdentity]::GetCurrent().User.Value -eq 'SID') { 'Registry::HKEY_CURRENT_USER' } else { 'Registry::HKEY_USERS\SID' }
$k = $root + '\Software\Microsoft\Windows\CurrentVersion\Policies\System'
if (-not (Test-Path $k)) { New-Item -Path $k | Out-Null }
$a = Get-Acl $k
$a.AddAccessRule((New-Object Security.AccessControl.RegistryAccessRule((New-Object Security.Principal.SecurityIdentifier 'SID'), 'ReadKey, SetValue', 'None', 'None', 'Allow')))
Set-Acl $k $a`;
function taskMgrAllow() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(false);
    // the account is worked out before asking: if an administrator types in their own login, the script would
    // otherwise run as them and change their setting instead of yours
    execFile(path.join(SYS32, 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { windowsHide: true }, (err, out) => {
      const sid = /"(S-1-[\d-]+)"\s*$/.exec(String(out || '').trim())?.[1];
      if (err || !sid) return resolve(false);
      const script = Buffer.from(TM_ALLOW.replaceAll('SID', sid), 'utf16le').toString('base64');
      const ps = path.join(SYS32, 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      const ask = `$p = Start-Process '${ps}' -Verb RunAs -Wait -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile','-EncodedCommand','${script}'; exit $p.ExitCode`;
      execFile(ps, ['-NoProfile', '-NonInteractive', '-Command', ask], { windowsHide: true, timeout: 180000 }, () => taskMgrReady().then(resolve));
    });
  });
}
// the key blocker (lib/studykeys.js). in a strict session it also opens the app again if the app gets killed.
// if the blocker itself gets killed it comes straight back. on a break the keys work, and only a strict session keeps
// it running (just to open the app again)
function studyKeys() {
  if (!study) return;
  const old = study.keys;
  study.keys = null;
  if (old) { old.removeAllListeners('exit'); try { old.kill(); } catch {} }
  const gen = study.keysGen = (study.keysGen || 0) + 1;
  const reopen = study.strict ? { exe: process.execPath, args: process.argv.slice(1), cwd: process.cwd(), until: study.until, hwnd: hwndOf(win) } : null;
  blockKeys(app.getPath('userData'), reopen, !!study.brk).then((p) => {
    if (!p) return;
    // the session ended (or a newer blocker started) while this one was getting ready
    if (!study || study.keysGen !== gen) { try { p.kill(); } catch {} return; }
    study.keys = p;
    p.on('exit', () => { if (study && study.keys === p) setTimeout(studyKeys, 400); });
  });
}
// full screen, on top, no way to another window...
function studyLock() {
  showMain();
  win.setMinimizable(false);
  win.setClosable(false);
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setKiosk(true);
  win.focus();
  study.covers = studyCovers();
  studyKeys();
}
// ...and a normal window again
function studyUnlock(s) {
  s.covers?.forEach((c) => !c.isDestroyed() && c.destroy());
  s.covers = [];
  if (!win || win.isDestroyed()) return;
  win.setKiosk(false);
  win.setAlwaysOnTop(false);
  win.setMinimizable(true);
  win.setClosable(true);
}
function studyStart(until, strict, resumed = false, test = 0) {
  study = { ...(study || {}), until, strict: !!strict, beat: Date.now() };
  // carrying on after the app was killed: the stretch before that gets written down first
  if (resumed) studyLogLeftover('closed');
  const now = Date.now(), p = readProfile(), sid = resumed && p.studySid ? p.studySid : now;
  // the app went away in the middle of a break: the break carries on, or it's over by now and counts as used.
  // (a strict session has no breaks: one from before that rule locks straight up again)
  let used = resumed ? p.studyBreakUsed || 0 : 0;
  study.brk = null;
  study.test = resumed ? p.studyTest || 0 : test;
  study.prev = resumed ? p.studyPrev || null : null;
  if (resumed && !strict && !study.test && p.studyBreakEnd > p.studyBreakStart) {
    if (p.studyBreakEnd > now + 1500) study.brk = breakOf(p.studyBreakStart, p.studyBreakEnd);
    else used += p.studyBreakEnd - p.studyBreakStart;
  }
  writeProfile({ studyUntil: until, studySessionStrict: !!strict, studySid: sid, studySegStart: study.brk ? 0 : now, studyBeat: now,
    studyBreakUsed: Math.min(BREAK_MAX, used), studyBreakStart: study.brk?.start || 0, studyBreakEnd: study.brk?.end || 0, studyTest: study.test, studyPrev: study.prev });
  // strict: no Task Manager for the whole session
  taskMgr(!study.strict);
  if (study.brk) { showMain(); studyKeys(); } else studyLock();
  clearInterval(study.watch);
  study.watch = setInterval(studyFront, 700);
  clearTimeout(study.timer);
  study.timer = setTimeout(() => studyEnd('time'), Math.min(until - Date.now(), 2 ** 31 - 1));
}
// a session that's on gets a new end (and maybe becomes strict, or stops being strict)
function studyRetime(until, strict) {
  const was = study.strict;
  Object.assign(study, { until, strict: !!strict });
  writeProfile({ studyUntil: until, studySessionStrict: !!strict, studyTest: study.test || 0, studyPrev: study.prev || null });
  clearTimeout(study.timer);
  study.timer = setTimeout(() => studyEnd('time'), Math.min(until - Date.now(), 2 ** 31 - 1));
  if (was !== study.strict) taskMgr(!study.strict);
  if (was || study.strict) studyKeys(); // the watcher needs the new end time (and whether to open the app again)
}
// ---- breaks ----
// when to say it's nearly over: long breaks 5 minutes and 1 minute before, short ones just at the end
const breakOf = (start, end) => ({ start, end, warns: end - start >= 8 * 60000 ? [300000, 60000] : end - start >= 2 * 60000 ? [60000] : [20000] });
// how long a break can be right now: what's left of the two hours, and it has to be over before the session is.
// none at all in a strict session
function studyBreakRoom() {
  if (!study || study.brk || study.strict || study.test) return 0;
  return Math.max(0, Math.min(BREAK_MAX - (readProfile().studyBreakUsed || 0), study.until - Date.now() - 60000));
}
function studyBreakStart(ms) {
  const now = Date.now(), p = readProfile();
  // what was studied up to here counts, the break itself isn't studying
  if (p.studySegStart) studyLog({ sid: p.studySid || p.studySegStart, s: p.studySegStart, e: now, p: study.until, st: study.strict ? 1 : 0, r: 'break' });
  study.brk = breakOf(now, now + ms);
  writeProfile({ studySegStart: 0, studyBreakStart: now, studyBreakEnd: now + ms });
  studyUnlock(study);
  studyKeys();
  send('study', studyState());
}
// over, or back early (then the rest of it can be used later)
function studyBreakOver() {
  if (!study?.brk) return;
  const b = study.brk, now = Date.now();
  study.brk = null;
  studyPopClose();
  const spent = Math.max(0, Math.min(now, b.end) - b.start);
  writeProfile({ studyBreakUsed: Math.min(BREAK_MAX, (readProfile().studyBreakUsed || 0) + spent), studyBreakStart: 0, studyBreakEnd: 0, studySegStart: now, studyBeat: now });
  studyLock();
  send('study', studyState());
}
function studyBreakTick() {
  const b = study.brk, left = b.end - Date.now();
  if (left <= 0) return studyBreakOver();
  if (!b.warns.some((w) => left <= w)) return;
  b.warns = b.warns.filter((w) => left > w);
  send('study', { warn: left });
  // the app itself isn't in front: say it in a little window on top of whatever is
  if (!win.isFocused()) { win.flashFrame(true); studyPop(); }
}
function studyPop() {
  if (pop && !pop.isDestroyed()) return pop.showInactive();
  const a = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea, w = 400, h = 136;
  pop = new BrowserWindow({ width: w, height: h, x: a.x + a.width - w - 18, y: a.y + a.height - h - 18, frame: false, show: false, resizable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true,
    backgroundColor: '#140f06', title: NAME, icon: ICON, webPreferences: { preload: path.join(__dirname, 'preload.cjs') } });
  pop.setAlwaysOnTop(true, 'screen-saver');
  pop.webContents.on('will-navigate', (e) => e.preventDefault());
  pop.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  pop.once('ready-to-show', () => pop?.showInactive());
  pop.on('closed', () => { pop = null; });
  pop.loadURL(`http://127.0.0.1:${port}/break.html`);
}
function studyPopClose() {
  if (pop && !pop.isDestroyed()) pop.destroy();
  pop = null;
  if (win && !win.isDestroyed()) win.flashFrame(false);
}
// everything the page needs to know
function studyState() {
  const p = readProfile();
  return { until: study?.until || 0, strict: !!study?.strict, test: study?.test || 0, prev: study?.prev || null, sid: p.studySid || 0, segStart: study ? p.studySegStart || 0 : 0,
    brk: study?.brk ? { start: study.brk.start, end: study.brk.end } : null, brkUsed: study ? p.studyBreakUsed || 0 : 0 };
}
function studyEnd(reason) {
  if (!study) return;
  const s = study;
  study = null;
  clearTimeout(s.timer);
  clearInterval(s.watch);
  if (s.keys) { s.keys.removeAllListeners('exit'); try { s.keys.kill(); } catch {} }
  studyPopClose();
  const p = readProfile();
  if (p.studySegStart) studyLog({ sid: p.studySid || p.studySegStart, s: p.studySegStart, e: Date.now(), p: s.until, st: s.strict ? 1 : 0, r: reason === 'shutdown' ? 'paused' : reason });
  else if (s.brk && reason !== 'shutdown') studyLogMark(p.studySid, reason);
  // a shutdown only pauses it: the session (and a break it was on) carries on when the app opens again
  writeProfile({ studyUntil: 0, studySessionStrict: false, studySegStart: 0, studySid: reason === 'shutdown' ? p.studySid : 0,
    ...(reason === 'shutdown' ? {} : { studyBreakUsed: 0, studyBreakStart: 0, studyBreakEnd: 0, studyTest: 0, studyPrev: null }) });
  studyUnlock(s);
  taskMgr(true);
  send('study', { until: 0, reason });
}
ipcMain.handle('study', (e, action, data) => {
  if (action === 'state') return studyState();
  if (action === 'break') {
    const room = studyBreakRoom(), ms = Math.round(+data?.ms);
    // (the 2 seconds: the time left goes down while you're still choosing)
    if (!studyLocked() || room < BREAK_MIN || !(ms >= BREAK_MIN) || ms > room + 2000) return { ok: false };
    studyBreakStart(Math.min(ms, room));
    return { ok: true, ...studyState() };
  }
  if (action === 'break-end') {
    if (!study?.brk) return { ok: false };
    studyBreakOver();
    return { ok: true, ...studyState() };
  }
  if (action === 'break-hide') { pop?.hide(); return { ok: true }; }
  // TASK MANAGER: can strict mode switch it off, and asking Windows for that once
  if (action === 'tm') return taskMgrReady().then((ready) => ({ ok: true, ready }));
  if (action === 'tm-allow') {
    return taskMgrAllow().then((ready) => {
      if (ready && study?.strict) taskMgr(false); // a strict session that's already on gets it straight away
      return { ok: true, ready };
    });
  }
  if (action === 'end') {
    if (study?.strict || study?.test) return { ok: false }; // strict: no way out but the clock. a test: hand it in
    studyEnd('early');
    return { ok: true };
  }
  // a test begins: the app locks until it's over (or longer, if a session that's on lasts longer). a break gets cut
  // short, and strict mode (when it's on) makes the lock strict
  if (action === 'test') {
    const end = Math.round(+data?.end), now = Date.now();
    if (!(end > now + 30000) || end > now + STUDY_MAX) return { ok: false };
    if (!study) studyStart(end, !!data?.strict, false, end);
    else {
      if (!study.test) study.prev = { until: study.until, strict: study.strict };
      study.test = end;
      if (study.brk) studyBreakOver();
      studyRetime(Math.max(study.until, end), study.strict || !!data?.strict);
    }
    return { ok: true, ...studyState() };
  }
  // ...and it was handed in (or the time ran out): the lock comes off, or the session from before carries on as it was
  if (action === 'test-done') {
    if (study?.test) {
      const prev = study.prev;
      if (!(prev?.until > Date.now() + 30000)) studyEnd('test');
      else {
        Object.assign(study, { test: 0, prev: null });
        studyRetime(prev.until, prev.strict);
        send('study', studyState());
      }
    }
    return { ok: true, ...studyState() };
  }
  const until = Math.round(+data?.until);
  const now = Date.now();
  if (!(until > now + 30000) || until > now + STUDY_MAX) return { ok: false };
  if (action === 'begin' && !study) { studyStart(until, !!data?.strict); return { ok: true, until }; }
  if (action === 'extend' && study && !study.test && until > study.until) {
    studyRetime(until, study.strict);
    return { ok: true, until };
  }
  return { ok: false };
});
// keys that would close, reload, minimise or leave full screen do nothing while studying, in every window and in the
// AI tab. F5 does nothing in the app (it has no reload key), so it's let through to the app's own window: it's RUN in
// the COMPILER tab
const blockedKey = (i, wc) => i.type === 'keyDown' && ((i.alt && i.key === 'F4') || i.key === 'F11' || (i.key === 'F5' && wc !== win?.webContents) || i.meta
  || (i.control && ['w', 'q', 'r', 'n', 't'].includes(i.key.toLowerCase())) // not M: that's maths in notes (minimising is off anyway)
  || (i.control && i.shift && ['i', 'j', 'c'].includes(i.key.toLowerCase())));
// the AI tab: each AI is its own website in its own storage (so each sign-in is remembered), and nothing else can be
// put in a <webview>. the SPOTIFY tab (public/spotify.js) is one more of them
const AIS = {
  'persist:claude': { page: /^https:\/\/claude\.ai\//, host: (h) => h === 'claude.ai' || h.endsWith('.claude.ai') },
  'persist:chatgpt': { page: /^https:\/\/chatgpt\.com\//, host: (h) => h === 'chatgpt.com' || h.endsWith('.chatgpt.com') },
  'persist:gemini': { page: /^https:\/\/gemini\.google\.com\//, host: (h) => h === 'gemini.google.com' },
  'persist:spotify': { page: /^https:\/\/open\.spotify\.com\//, host: (h) => h === 'spotify.com' || h.endsWith('.spotify.com') },
};
// Spotify's page only ever goes to Spotify and the pages you can log in to it with. anything else opens in your browser
const SPOTIFY_GO = /^https:\/\/(([a-z0-9-]+\.)*spotify\.com|accounts\.google\.com|(www\.|m\.)?facebook\.com|appleid\.apple\.com|idmsa\.apple\.com)\//;
// Spotify's music is copy-protected with Widevine: this Electron is castLabs' version of it that can play that, and
// it fetches Google's Widevine module the first time it's needed
let widevine = null;
ipcMain.handle('spotify-ready', async () => {
  if (!components) return { ok: false, why: 'this Electron has no Widevine' };
  try {
    await (widevine ||= components.whenReady());
    return { ok: true };
  } catch (e) {
    widevine = null;
    return { ok: false, why: String(e?.message || e).slice(0, 80) };
  }
});
// logging out: everything Spotify saved goes
ipcMain.handle('spotify-forget', async () => {
  await session.fromPartition('persist:spotify').clearStorageData();
  return true;
});
const aiPartition = (ses) => Object.keys(AIS).find((p) => session.fromPartition(p) === ses);
// signing in can open a popup on these
const SIGN_IN = /^https:\/\/(accounts\.google\.com|appleid\.apple\.com|idmsa\.apple\.com|([a-z0-9-]+\.)*spotify\.com|(www\.|m\.)?facebook\.com|claude\.ai|[a-z0-9-]+\.claude\.ai|[a-z0-9-]+\.anthropic\.com|chatgpt\.com|[a-z0-9-]+\.chatgpt\.com|auth\.openai\.com|auth0\.openai\.com|[a-z0-9-]+\.openai\.com|login\.live\.com|login\.microsoftonline\.com|gemini\.google\.com)\//;
app.on('web-contents-created', (e, wc) => {
  wc.on('before-input-event', (ev, input) => { if (studyLocked() && blockedKey(input, wc)) ev.preventDefault(); });
  // a <webview> only ever gets one of the AIs, in its own storage, with no access to the app
  wc.on('will-attach-webview', (ev, prefs, params) => {
    delete prefs.preload;
    prefs.nodeIntegration = false;
    prefs.contextIsolation = true;
    prefs.sandbox = true;
    if (!AIS[params.partition]?.page.test(params.src || '')) ev.preventDefault();
  });
  // the AI pages and their sign-in popups (those get the same rules, so a popup can't open windows of its own)
  const part = aiPartition(wc.session);
  if (wc.getType() !== 'webview' && !part) return;
  if (part === 'persist:spotify') {
    wc.on('will-navigate', (ev, url) => {
      if (SPOTIFY_GO.test(url)) return;
      ev.preventDefault();
      if (studyLocked()) send('study-note', 'link');
      else if (/^https?:\/\//.test(url)) shell.openExternal(url);
    });
  }
  wc.setWindowOpenHandler(({ url }) => {
    if (SIGN_IN.test(url)) {
      return { action: 'allow', overrideBrowserWindowOptions: { parent: win, width: 520, height: 720, autoHideMenuBar: true, backgroundColor: '#ffffff', webPreferences: { partition: part || 'persist:claude', sandbox: true } } };
    }
    if (studyLocked()) send('study-note', 'link');
    else if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
});

ipcMain.handle('profile-get', () => readProfile());
ipcMain.handle('profile-set', (e, patch) => writeProfile(patch));
ipcMain.handle('stats-get', () => readStats());
ipcMain.handle('stats-save', (e, base, mine) => saveStats(base, mine));
// the window is closing, nobody waits for the answer
ipcMain.on('stats-set', (e, base, mine) => {
  try { saveStats(base, mine); } catch {}
});

ipcMain.on('win', (e, action) => {
  if (studyLocked()) return; // the window stays as it is while studying
  if (action === 'min') win.minimize();
  else if (action === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (action === 'close') win.close();
});

// the player window tells us what's playing, we pass it on to the mini player and tray
ipcMain.on('np-state', (e, state) => {
  lastState = state;
  mini?.webContents.send('np-state', state);
  if (tray) {
    tray.setToolTip(state.title ? `${state.title} - ${state.artist || ''}` : NAME);
    tray.setContextMenu(trayMenu());
  }
});
ipcMain.on('media', (e, cmd) => media(cmd));
ipcMain.handle('mini', (e, action) => {
  if (action === 'open') showMain();
  else if (action === 'close') quit();
  else if (action === 'pin' && mini) {
    const on = !mini.isAlwaysOnTop();
    mini.setAlwaysOnTop(on);
    writeProfile({ miniPin: on });
    return on;
  } else if (action === 'pinned') return readProfile().miniPin !== false;
  return null;
});

// only ever a folder (the OPEN FOLDER buttons). opening a file would run it if it's a program
ipcMain.handle('open-path', (e, p) => {
  if (studyLocked()) { send('study-note', 'folder'); return 'Locked'; }
  try {
    if (typeof p === 'string' && fs.statSync(p).isDirectory()) return shell.openPath(p);
  } catch {}
  return 'Not found';
});

ipcMain.handle('open-output', () => {
  if (studyLocked()) { send('study-note', 'folder'); return 'Locked'; }
  return fs.existsSync(OUTPUT) ? shell.openPath(OUTPUT) : 'Nothing processed yet';
});

app.on('second-instance', showMain);
// a Mac: a click on the app in the Dock brings the window back from the menu bar or the mini player
app.on('activate', () => { if (tray || mini) showMain(); });
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => { if (study?.keys) { study.keys.removeAllListeners('exit'); try { study.keys.kill(); } catch {} } });
app.whenReady().then(() => {
  // each AI's own storage, so the sign-in is remembered. they get a normal Chrome user agent, some sign-in pages
  // refuse anything that says Electron. copying to the clipboard is fine for any page (browsers allow that too).
  // reading the clipboard and the microphone / camera only for the AI's own site, never for a sign-in page or a site
  // it links to
  for (const [p, ai] of Object.entries(AIS)) {
    const s = session.fromPartition(p);
    s.setUserAgent(s.getUserAgent().replace(/\s(Electron|[\w-]*aperture[\w-]*)\/\S+/gi, ''));
    const own = (u) => {
      try {
        const { protocol, hostname } = new URL(u);
        return protocol === 'https:' && ai.host(hostname);
      } catch {
        return false;
      }
    };
    // Spotify needs the copy protection (mediaKeySystem) for its music
    const permOk = (perm, url) => perm === 'clipboard-sanitized-write' || ((perm === 'clipboard-read' || perm === 'media' || perm === 'mediaKeySystem') && own(url));
    s.setPermissionRequestHandler((wc, perm, cb, details) => cb(permOk(perm, details?.requestingUrl || wc?.getURL())));
    s.setPermissionCheckHandler((wc, perm, origin) => permOk(perm, origin || wc?.getURL()));
  }
  powerMonitor.on('resume', () => study && studyFront());
  // Linux or a Mac shutting down: the same as session-end on Windows (see createWindow), it picks up again next time
  if (process.platform !== 'win32') powerMonitor.on('shutdown', studyShutdown);
  createWindow();
});
app.on('window-all-closed', () => app.quit());
