// ===== C++ for the COMPILER tab and the PROGRAMMING 1 course (personalized) =====
// programs get compiled with the Visual Studio that's on this pc, with the settings a new Visual Studio console project
// has (Debug, x64, SDL checks), so the errors and warnings are the ones you'd get in Visual Studio itself. they run
// hidden, with their console in the app: what they print streams to the page and what you type goes to them.
// a small helper gets compiled in next to every program (HELPER below, never part of your code): output comes through
// straight away, a crash ends the program instead of putting up a Windows error box, memory that was never deleted
// gets written down, and the course can decide what rand() gives so it can check a program whose numbers are random.
// on Linux and macOS there is no Visual Studio: g++ or clang++ does it there (lib/gcc.js), everything else is the same
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';
import * as gcc from './gcc.js';

const WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
// where programs get built and run. on Linux /tmp is shared with everyone on the PC (and sometimes nothing in it may be
// run), so there it's a folder of your own next to your files
const work = () => (WIN ? path.join(os.tmpdir(), 'aperture-cpp') : path.join(dataDir(), 'cpp', 'build'));
// what a new console project in Visual Studio 2022 compiles with (Debug x64), plus /utf-8 so č ć ž š đ come out right
const FLAGS = ['/nologo', '/EHsc', '/std:c++14', '/permissive-', '/W3', '/sdl', '/Od', '/MTd', '/RTC1', '/GS', '/fp:precise',
  '/Zc:wchar_t', '/Zc:forScope', '/Zc:inline', '/D_DEBUG', '/D_CONSOLE', '/D_UNICODE', '/DUNICODE', '/utf-8', '/diagnostics:column', '/FC'];
const OUT_MAX = 4 << 20; // a program that prints more than this is stuck in a loop, it gets stopped
const TEST_MS = 4000; // a checked program that runs longer is stuck (or waits for input it never gets)

const HELPER = String.raw`// Aperture Education: compiled in next to every program from the COMPILER tab, never part of your own code
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cstdarg>
#include <cwchar>
#include <crtdbg.h>
#include <rtcapi.h>
#include <windows.h>

// rand() and srand() work like the real ones (the same numbers for the same seed), except that the course can hand
// the program its numbers (APERTURE_RAND=12,400,7) to check it with numbers it knows
static unsigned long aperture_seed = 1;
static int aperture_list[512];
static int aperture_count = -1, aperture_at = 0;
extern "C" void __cdecl srand(unsigned int seed) { aperture_seed = seed; }
extern "C" int __cdecl rand(void) {
  if (aperture_count < 0) {
    aperture_count = 0;
    char buf[4096]; size_t n = 0;
    if (!getenv_s(&n, buf, sizeof buf, "APERTURE_RAND") && n > 1) {
      char* p = buf;
      while (*p && aperture_count < 512) {
        char* q; long v = strtol(p, &q, 10);
        if (q == p) break;
        aperture_list[aperture_count++] = (int)v;
        p = q;
        while (*p == ',' || *p == ' ') p++;
      }
    }
  }
  if (aperture_count > 0) return aperture_list[aperture_at < aperture_count ? aperture_at++ : aperture_count - 1];
  aperture_seed = aperture_seed * 214013L + 2531011L;
  return (int)((aperture_seed >> 16) & 0x7fff);
}

// where Visual Studio would show a box (a damaged heap, abort, a failed run-time check) the message goes to the
// console and the program ends. the list of memory that was never deleted goes to a file for the app
static HANDLE aperture_report = INVALID_HANDLE_VALUE;
static void aperture_put(HANDLE h, const char* s) { DWORD w; WriteFile(h, s, (DWORD)strlen(s), &w, nullptr); }
static int __cdecl aperture_hook(int type, char* message, int* ret) {
  if (ret) *ret = 0;
  if (type == _CRT_WARN) {
    aperture_put(aperture_report != INVALID_HANDLE_VALUE ? aperture_report : GetStdHandle(STD_ERROR_HANDLE), message);
    return TRUE;
  }
  fflush(stdout);
  aperture_put(GetStdHandle(STD_ERROR_HANDLE), "\n");
  aperture_put(GetStdHandle(STD_ERROR_HANDLE), message);
  TerminateProcess(GetCurrentProcess(), 3);
  return TRUE;
}
static int __cdecl aperture_hookw(int type, wchar_t* message, int* ret) {
  char buf[2048];
  if (!WideCharToMultiByte(CP_UTF8, 0, message, -1, buf, sizeof buf, nullptr, nullptr)) buf[0] = 0;
  buf[sizeof buf - 1] = 0;
  return aperture_hook(type, buf, ret);
}
static int __cdecl aperture_rtc(int kind, const wchar_t*, int, const wchar_t*, const wchar_t* format, ...) {
  wchar_t msg[1024];
  va_list a;
  va_start(a, format);
  _vsnwprintf_s(msg, _countof(msg), _TRUNCATE, format, a);
  va_end(a);
  char buf[2200], txt[2048];
  if (!WideCharToMultiByte(CP_UTF8, 0, msg, -1, txt, sizeof txt, nullptr, nullptr)) txt[0] = 0;
  txt[sizeof txt - 1] = 0;
  sprintf_s(buf, "\n%s\n", txt); // it already reads "Run-Time Check Failure #2 - ..."
  (void)kind;
  fflush(stdout);
  aperture_put(GetStdHandle(STD_ERROR_HANDLE), buf);
  TerminateProcess(GetCurrentProcess(), 3);
  return 0;
}
static int aperture_setup() {
  setvbuf(stdout, nullptr, _IONBF, 0);
  SetErrorMode(SEM_FAILCRITICALERRORS | SEM_NOGPFAULTERRORBOX | SEM_NOOPENFILEERRORBOX);
  _set_error_mode(_OUT_TO_STDERR);
  _set_abort_behavior(0, _CALL_REPORTFAULT);
  wchar_t file[1024]; size_t n = 0;
  if (!_wgetenv_s(&n, file, _countof(file), L"APERTURE_REPORT") && n > 1)
    aperture_report = CreateFileW(file, GENERIC_WRITE, FILE_SHARE_READ, nullptr, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
  _CrtSetReportHook2(_CRT_RPTHOOK_INSTALL, aperture_hook);
  _CrtSetReportHookW2(_CRT_RPTHOOK_INSTALL, aperture_hookw);
  _RTC_SetErrorFuncW(aperture_rtc);
  _CrtSetDbgFlag(_CrtSetDbgFlag(_CRTDBG_REPORT_FLAG) | _CRTDBG_LEAK_CHECK_DF);
  return 0;
}
static int aperture_ready = aperture_setup();
`;

let dataDir = () => path.join(os.tmpdir(), 'aperture-tunes-data');
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
// `started` gets the process, for whoever may want to stop it
const exec = (file, args, { started, ...opts } = {}) => new Promise((resolve) => {
  const proc = execFile(file, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 32 << 20, ...opts }, (err, stdout, stderr) =>
    resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, stdout: stdout || '', stderr: stderr || '' }));
  started?.(proc);
});

// ---- finding Visual Studio ----
class NoVS extends Error {}
let tools = null; // a promise of { name, cl, env }, kept once it worked
async function findGcc() {
  // a Mac always has a clang++, but until Apple's tools are installed all it does is pop up a window that offers them.
  // xcode-select knows without asking
  if (MAC && !process.env.APERTURE_CXX && (await exec('/usr/bin/xcode-select', ['-p'])).code) throw new NoVS("Apple's command line tools aren't installed");
  for (const cxx of process.env.APERTURE_CXX ? [process.env.APERTURE_CXX] : MAC ? ['clang++'] : ['g++', 'clang++']) {
    const r = await exec(cxx, ['--version']);
    if (r.code) continue;
    const first = r.stdout.split('\n')[0];
    const ver = /(\d+\.\d+(?:\.\d+)?)/.exec(first.replace(/\(.*?\)/g, ''))?.[1] || '';
    // LC_ALL=C: English messages with plain quotes, the app explains them
    return { gcc: true, name: `${/clang/i.test(first) ? 'clang++' : 'g++'} ${ver}`.trim(), cl: cxx, env: { ...process.env, LC_ALL: 'C' } };
  }
  throw new NoVS('no g++');
}
async function findTools() {
  if (!WIN || process.env.APERTURE_CXX) return findGcc(); // APERTURE_CXX: another compiler (for testing)
  const vswhere = path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
  if (!fs.existsSync(vswhere)) throw new NoVS('no Visual Studio');
  const ask = (prop) => exec(vswhere, ['-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', prop, '-utf8']).then((r) => r.stdout.trim().split(/\r?\n/)[0] || '');
  const vs = await ask('installationPath');
  const build = vs && path.join(vs, 'VC', 'Auxiliary', 'Build');
  const vcvars = build && path.join(build, 'vcvars64.bat');
  if (!vcvars || !fs.existsSync(vcvars)) throw new NoVS('no C++ in Visual Studio');
  const name = (await ask('displayName')) || 'Visual Studio';
  // vcvars64.bat takes several seconds, so what it sets up is kept until Visual Studio gets updated
  let stamp = vcvars;
  try { stamp += '|' + fs.readFileSync(path.join(build, 'Microsoft.VCToolsVersion.default.txt'), 'utf8').trim(); } catch {}
  const cache = path.join(dataDir(), 'cpp', 'msvc.json');
  let env = null;
  try {
    const c = JSON.parse(fs.readFileSync(cache, 'utf8'));
    if (c.stamp === stamp) env = c.env;
  } catch {}
  if (!env) {
    const r = await exec('cmd.exe', ['/d', '/s', '/c', `""${vcvars}" >nul 2>nul && set"`], { windowsVerbatimArguments: true });
    env = {};
    for (const line of r.stdout.split(/\r?\n/)) {
      const i = line.indexOf('=');
      if (i > 0) env[line.slice(0, i)] = line.slice(i + 1);
    }
    if (!env.INCLUDE) throw new NoVS('Visual Studio could not be set up');
    try {
      fs.mkdirSync(path.dirname(cache), { recursive: true });
      fs.writeFileSync(cache, JSON.stringify({ stamp, env }));
    } catch {}
  }
  env.VSLANG = '1033'; // English messages, the app explains them (see public/vstudio.js)
  const pathVar = Object.keys(env).find((k) => k.toLowerCase() === 'path');
  const cl = (env[pathVar] || '').split(';').map((d) => path.join(d, 'cl.exe')).find((f) => /Hostx64[\\/]x64/i.test(f) && fs.existsSync(f))
    || (env[pathVar] || '').split(';').map((d) => path.join(d, 'cl.exe')).find((f) => fs.existsSync(f));
  if (!cl) throw new NoVS('cl.exe not found');
  return { name, cl, env };
}
function toolchain() {
  // a failure isn't kept: Visual Studio may get installed while the app is open
  return (tools ||= findTools().catch((e) => { tools = null; throw e; }));
}

// the helper gets compiled once (again when it or Visual Studio changes)
const helpers = new Map();
function helperObj(t) {
  const code = t.gcc ? gcc.HELPER : HELPER, flags = t.gcc ? gcc.flagsFor(t.name) : FLAGS;
  const dir = path.join(work(), `helper-${hash(code + flags.join(' ') + t.cl + (t.gcc ? t.name + JSON.stringify(gcc.HEADERS) : ''))}`);
  if (!helpers.has(dir)) {
    helpers.set(dir, (async () => {
      const obj = path.join(dir, t.gcc ? 'aperture_helper.o' : 'aperture_helper.obj');
      if (fs.existsSync(obj)) return obj;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'aperture_helper.cpp'), code);
      if (t.gcc) {
        fs.mkdirSync(path.join(dir, 'include'), { recursive: true });
        for (const [name, text] of Object.entries(gcc.HEADERS)) fs.writeFileSync(path.join(dir, 'include', name), text);
      }
      const r = await exec(t.cl, t.gcc ? [...flags, '-c', 'aperture_helper.cpp', '-o', obj] : [...flags, '/c', 'aperture_helper.cpp'], { cwd: dir, env: t.env });
      if (r.code || !fs.existsSync(obj)) throw new Error(`the helper didn't compile:\n${r.stdout}${r.stderr}`);
      return obj;
    })().catch((e) => { helpers.delete(dir); throw e; }));
  }
  return helpers.get(dir);
}

// ---- compiling ----
// file.cpp(12,5): error C2065: 'x': undeclared identifier    and    main.obj : error LNK2019: unresolved external ...
const AT_LINE = /^(.*?)\((\d+)(?:,(\d+))?\)\s*:\s*(fatal error|error|warning)\s+([A-Z]+\d+)\s*:\s*(.*)$/;
const NO_LINE = /^(.*?)\s*:\s*(fatal error|error|warning)\s+([A-Z]+\d+)\s*:\s*(.*)$/;
function parseDiags(text, src) {
  const out = [];
  for (const raw of text.split(/\r?\n/)) {
    const s = raw.trim();
    let m = AT_LINE.exec(s);
    if (m) {
      const mine = path.resolve(m[1]).toLowerCase() === src.toLowerCase();
      out.push({ kind: m[4] === 'warning' ? 'warning' : 'error', code: m[5], msg: m[6], line: +m[2], col: +m[3] || 1, file: mine ? null : path.basename(m[1]) });
      continue;
    }
    m = NO_LINE.exec(s);
    if (m) out.push({ kind: m[2] === 'warning' ? 'warning' : 'error', code: m[3], msg: m[4], line: 0, col: 0, file: path.basename(m[1]) });
  }
  // "1 unresolved externals" only repeats the one before it
  return out.filter((d, i) => !(d.code === 'LNK1120' && out.some((e, j) => j !== i && e.code.startsWith('LNK'))));
}
const cleanName = (name) => {
  const n = String(name || '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '').replace(/^\.+/, '').trim().slice(0, 80);
  return /\.(cpp|h|hpp)$/i.test(n) ? n : `${n || 'main'}.cpp`;
};
// the file keeps its name (it shows up in messages), but a plain one: the compiler gets it on the command line
function source(dir, name, code) {
  const file = cleanName(name).replace(/[^\w.-]+/g, '_');
  const src = path.join(dir, /\.cpp$/i.test(file) ? file : `${file}.cpp`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(src, String(code ?? ''));
  return src;
}
const diagsOf = (t, r, src) => (t.gcc ? gcc.parseDiags : parseDiags)(`${r.stdout}\n${r.stderr}`, src);

// the errors while you type: the code only gets compiled, there's no program at the end. newer code stops the check of
// the older one, so there's never more than one going
let checking = null;
async function check(code, name) {
  const t = await toolchain();
  const inc = t.gcc ? path.join(path.dirname(await helperObj(t)), 'include') : null;
  checking?.kill();
  const dir = path.join(work(), `check-${process.pid}`);
  const src = source(dir, name, code);
  let me = null;
  const r = await exec(t.cl, t.gcc ? [...gcc.flagsFor(t.name), '-I', inc, '-c', path.basename(src), '-o', 'check.o'] : [...FLAGS, '/c', path.basename(src), '/Focheck.obj'],
    { cwd: dir, env: t.env, started: (p) => { me = checking = p; } });
  const old = checking !== me;
  if (!old) checking = null;
  return old ? { ok: false, old } : { ok: true, diags: diagsOf(t, r, src) };
}
async function build(code, name) {
  const t = await toolchain();
  const obj = await helperObj(t);
  const WORK = work();
  const id = crypto.randomBytes(6).toString('hex');
  const dir = path.join(WORK, id);
  const src = source(dir, name, code);
  const start = Date.now();
  const exe = path.join(dir, WIN ? 'program.exe' : 'program');
  const args = t.gcc ? [...gcc.flagsFor(t.name), '-I', path.join(path.dirname(obj), 'include'), ...(MAC ? [obj, path.basename(src)] : [path.basename(src), obj]), '-o', path.basename(exe), ...(WIN ? [] : ['-pthread'])] // (a Mac sets them up in this order: the helper first, so its count of what's left comes last)
    : [...FLAGS, path.basename(src), obj, '/Feprogram.exe', '/link', '/INCREMENTAL:NO'];
  const r = await exec(t.cl, args, { cwd: dir, env: t.env });
  const ok = r.code === 0 && fs.existsSync(exe);
  if (!ok) later(() => removeDir(dir), 2000);
  return { id, dir, exe, ok, ms: Date.now() - start, diags: diagsOf(t, r, src), vs: t.name };
}

// ---- running ----
const later = (fn, ms) => setTimeout(fn, ms).unref?.();
const removeDir = (dir) => fs.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }, () => {});
function killTree(proc) {
  if (!proc || proc.exitCode !== null || proc.signalCode) return;
  // a program can start others (system("pause") is a cmd.exe), they go too
  if (WIN) execFile('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { windowsHide: true }, () => {});
  else {
    // on Linux the program leads a group of its own (detached, see launch), the whole group goes
    try { process.kill(-proc.pid, 'SIGKILL'); } catch { proc.kill('SIGKILL'); }
  }
}
const sigCode = (s) => (s ? 128 + (os.constants.signals[s] || 0) : -1);
function leaksIn(file) {
  let txt = '';
  try { txt = fs.readFileSync(file, 'utf8'); } catch { return null; }
  const blocks = [...txt.matchAll(/normal block at [^,]+, (\d+) bytes long/g)];
  return blocks.length ? { blocks: blocks.length, bytes: blocks.reduce((a, m) => a + Number(m[1]), 0) } : null;
}
function launch(b, rand) {
  const report = path.join(b.dir, 'report.txt');
  const env = { ...process.env, APERTURE_REPORT: report, LIBC_FATAL_STDERR_: '1' }; // (Linux: its own crash messages go to the console too)
  delete env.APERTURE_RAND;
  if (rand?.length) env.APERTURE_RAND = rand.map((n) => Math.trunc(Number(n)) || 0).join(',');
  const proc = spawn(b.exe, [], { cwd: b.dir, env, windowsHide: true, detached: !WIN, stdio: ['pipe', 'pipe', 'pipe'] });
  proc.stdin.on('error', () => {}); // writing to a program that already ended
  return { proc, report };
}

// programs from the RUN button: they keep going until they end or get stopped, the page follows them through
// /api/cpp/run/:id/events and types into them through /api/cpp/run/:id/input
const progs = new Map();
function startProgram(b) {
  const { proc, report } = launch(b);
  const p = { id: b.id, proc, dir: b.dir, events: [], seq: 0, subs: new Set(), bytes: 0, done: false, pending: null, flushTimer: null, idle: null };
  const flush = () => {
    clearTimeout(p.flushTimer);
    p.flushTimer = null;
    if (p.pending) { emit(p, p.pending); p.pending = null; }
  };
  const take = (t) => {
    const dec = new StringDecoder('utf8');
    return (chunk) => {
      if (p.done) return;
      p.bytes += chunk.length;
      if (p.bytes > OUT_MAX) { p.flood = true; killTree(proc); return; }
      const s = dec.write(chunk);
      if (!s) return;
      // a program with no buffering writes a few letters at a time, those get sent together
      if (p.pending && p.pending.t !== t) flush();
      p.pending = p.pending ? { t, s: p.pending.s + s } : { t, s };
      p.flushTimer ||= setTimeout(flush, 25);
    };
  };
  proc.stdout.on('data', take('out'));
  proc.stderr.on('data', take('err'));
  const start = Date.now();
  proc.on('error', (e) => { flush(); end({ t: 'exit', code: -1, ms: 0, error: String(e.message || e) }); });
  // on Linux a crash has no code but a signal (SIGSEGV...), the code is then what a shell would show
  proc.on('close', (code, signal) => {
    flush();
    end({ t: 'exit', code: code ?? sigCode(signal), signal, ms: Date.now() - start, flood: !!p.flood, stopped: !!p.stopped, leaks: leaksIn(report) });
  });
  function end(ev) {
    if (p.done) return;
    emit(p, ev);
    p.done = true;
    later(() => { progs.delete(p.id); removeDir(p.dir); }, 60000);
  }
  progs.set(p.id, p);
  watchIdle(p);
  return p;
}
function emit(p, ev) {
  const e = { ...ev, n: ++p.seq };
  p.events.push(e);
  for (const res of p.subs) res.write(`id: ${e.n}\ndata: ${JSON.stringify(e)}\n\n`);
}
// nobody's watching (the page went away): the program doesn't keep running forever
function watchIdle(p) {
  clearTimeout(p.idle);
  if (p.subs.size || p.done) return;
  p.idle = setTimeout(() => { if (!p.subs.size && !p.done) { p.stopped = true; killTree(p.proc); } }, 30000);
  p.idle.unref?.();
}

// a checked run: all the input at once, the output back when it ends (or after TEST_MS)
function runOnce(b, c = {}) {
  return new Promise((resolve) => {
    const { proc, report } = launch(b, c.rand);
    let out = '', err = '', bytes = 0, timeout = false, flood = false;
    const dOut = new StringDecoder('utf8'), dErr = new StringDecoder('utf8');
    const start = Date.now();
    proc.stdout.on('data', (d) => { bytes += d.length; if (bytes > OUT_MAX / 8) { flood = true; killTree(proc); } else out += dOut.write(d); });
    proc.stderr.on('data', (d) => { if (err.length < 64000) err += dErr.write(d); });
    const timer = setTimeout(() => { timeout = true; killTree(proc); }, TEST_MS);
    proc.on('error', (e) => { clearTimeout(timer); resolve({ out, err: String(e.message || e), code: -1, ms: 0 }); });
    proc.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ out: out + dOut.end(), err: err + dErr.end(), code: code ?? sigCode(signal), signal, ms: Date.now() - start, timeout, flood, leaks: timeout || flood ? null : leaksIn(report) });
    });
    proc.stdin.end(String(c.stdin ?? ''));
  });
}

// ---- the files you write (the COMPILER tab's own, one per lesson of the course, one per task of a test) ----
const KINDS = { my: 'files', course: 'course', exam: 'exam' };
const folder = (kind) => path.join(dataDir(), 'cpp', KINDS[kind] || KINDS.my);
function filePath(kind, name) {
  const n = cleanName(name);
  return path.join(folder(kind), n);
}

const noVS = (res, e) => res.json({ ok: false, novs: true, linux: !WIN && !MAC, mac: MAC, why: e.message });
export function cppRoutes(app, getDataDir) {
  if (getDataDir) dataDir = getDataDir;
  // old runs from a previous time the app was open (not the compiled helper, that one gets reused). only old ones:
  // the preview server and the app can both be running
  try {
    for (const d of fs.readdirSync(work())) {
      const f = path.join(work(), d);
      if (!d.startsWith('helper-') && Date.now() - fs.statSync(f).mtimeMs > 3600000) removeDir(f);
    }
  } catch {}
  process.on('exit', () => { for (const p of progs.values()) try { if (WIN) p.proc.kill(); else if (!p.done) process.kill(-p.proc.pid, 'SIGKILL'); } catch {} });

  // which Visual Studio is used. asking also gets it ready, so the first RUN doesn't wait
  app.get('/api/cpp/status', async (req, res) => {
    try {
      const t = await toolchain();
      helperObj(t).catch(() => {});
      res.json({ ok: true, vs: t.name, gcc: !!t.gcc });
    } catch (e) {
      if (e instanceof NoVS) return noVS(res, e);
      res.json({ ok: false, why: String(e.message || e) });
    }
  });

  app.post('/api/cpp/check', async (req, res) => {
    const { code, name } = req.body || {};
    try {
      res.json(await check(code, name));
    } catch (e) {
      if (e instanceof NoVS) return noVS(res, e);
      res.json({ ok: false, why: String(e.message || e) });
    }
  });
  app.post('/api/cpp/run', async (req, res) => {
    const { code, name } = req.body || {};
    try {
      const b = await build(code, name);
      if (!b.ok) return res.json({ ok: false, diags: b.diags, ms: b.ms });
      const p = startProgram(b);
      res.json({ ok: true, id: p.id, diags: b.diags, ms: b.ms, exe: b.exe, pid: p.proc.pid });
    } catch (e) {
      if (e instanceof NoVS) return noVS(res, e);
      res.json({ ok: false, why: String(e.message || e) });
    }
  });
  app.get('/api/cpp/run/:id/events', (req, res) => {
    const p = progs.get(req.params.id);
    if (!p) return res.status(404).end();
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    // after a dropped connection the page says what it already has, so nothing comes twice
    const after = Number(req.headers['last-event-id']) || 0;
    for (const e of p.events) if (e.n > after) res.write(`id: ${e.n}\ndata: ${JSON.stringify(e)}\n\n`);
    p.subs.add(res);
    clearTimeout(p.idle);
    req.on('close', () => { p.subs.delete(res); watchIdle(p); });
  });
  app.post('/api/cpp/run/:id/input', (req, res) => {
    const p = progs.get(req.params.id);
    if (!p || p.done) return res.json({ ok: false });
    p.proc.stdin.write(String(req.body?.text ?? ''));
    res.json({ ok: true });
  });
  app.post('/api/cpp/run/:id/stop', (req, res) => {
    const p = progs.get(req.params.id);
    if (p && !p.done) { p.stopped = true; killTree(p.proc); }
    res.json({ ok: true });
  });

  // the course's CHECK: compile once, run it with each set of input (and rand() numbers), hand back what it printed
  app.post('/api/cpp/test', async (req, res) => {
    const { code, name, cases = [] } = req.body || {};
    let b = null;
    try {
      b = await build(code, name);
      if (!b.ok) return res.json({ ok: false, diags: b.diags, ms: b.ms });
      const results = [];
      for (const c of cases.slice(0, 12)) results.push(await runOnce(b, c));
      res.json({ ok: true, diags: b.diags, results });
    } catch (e) {
      if (e instanceof NoVS) return noVS(res, e);
      res.json({ ok: false, why: String(e.message || e) });
    } finally {
      if (b?.ok) later(() => removeDir(b.dir), 3000);
    }
  });

  app.get('/api/cpp/files', (req, res) => {
    const dir = folder(req.query.kind);
    let list = [];
    try {
      list = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isFile() && /\.(cpp|h|hpp)$/i.test(d.name)).map((d) => {
        const st = fs.statSync(path.join(dir, d.name));
        return { name: d.name, size: st.size, mtime: st.mtimeMs };
      });
    } catch {}
    res.json({ dir, files: list });
  });
  app.get('/api/cpp/file', (req, res) => {
    try {
      res.json({ ok: true, code: fs.readFileSync(filePath(req.query.kind, req.query.name), 'utf8') });
    } catch {
      res.json({ ok: false });
    }
  });
  app.put('/api/cpp/file', (req, res) => {
    const { kind, name, code } = req.body || {};
    const f = filePath(kind, name);
    try {
      fs.mkdirSync(path.dirname(f), { recursive: true });
      // written next to it first, so a crash in the middle can't leave half a file
      fs.writeFileSync(`${f}.tmp`, String(code ?? ''));
      fs.renameSync(`${f}.tmp`, f);
      res.json({ ok: true, name: path.basename(f) });
    } catch (e) {
      res.json({ ok: false, why: String(e.message || e) });
    }
  });
  app.post('/api/cpp/file/rename', (req, res) => {
    const { kind, from, to } = req.body || {};
    const a = filePath(kind, from), b = filePath(kind, to);
    if (a.toLowerCase() !== b.toLowerCase() && fs.existsSync(b)) return res.json({ ok: false, exists: true });
    try {
      fs.renameSync(a, b);
      res.json({ ok: true, name: path.basename(b) });
    } catch (e) {
      res.json({ ok: false, why: String(e.message || e) });
    }
  });
  // deleting moves the file into a "deleted" folder next to them, nothing is really gone
  app.post('/api/cpp/file/delete', (req, res) => {
    const { kind, name } = req.body || {};
    const f = filePath(kind, name);
    try {
      const bin = path.join(dataDir(), 'cpp', 'deleted');
      fs.mkdirSync(bin, { recursive: true });
      fs.renameSync(f, path.join(bin, `${Date.now()} ${path.basename(f)}`));
      res.json({ ok: true });
    } catch (e) {
      res.json({ ok: false, why: String(e.message || e) });
    }
  });
}
