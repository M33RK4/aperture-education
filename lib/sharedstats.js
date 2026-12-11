// Aperture Education shares its listening statistics with the normal Aperture Tunes: both use the normal one's
// stats.json. Education used to keep a copy of its own, which started out as a copy of the normal one's (the first
// time Education opened, see adoptNormalData in main.js). joinStats turns the two into one history, once:
// - the days from before the copy are in both files and count once
// - the day of the copy can have a bit in each, the bigger one counts (the rest was the same listening)
// - after that, what each app played counts for both
// both old files are kept: the normal one as stats.json.before-sharing next to it, Education's own the same way
import fs from 'node:fs';
import path from 'node:path';

const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const startOfDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
const keys = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])];
const n0 = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const earliest = (a, b) => (a && b ? Math.min(a, b) : a || b || 0);
const sameDay = (a, b) => Math.round(n0(a.sec)) === Math.round(n0(b.sec)) && n0(a.n) === n0(b.n);

// a: Education's own history, b: the normal app's. forkTime: when Education first opened (its folder was made)
export function joinHistories(a, b, forkTime) {
  a.days ||= {}; a.songs ||= {}; b.days ||= {}; b.songs ||= {};
  // where the two went their own ways: the first day they disagree on, at the latest the day Education was set up
  const firstDiff = Object.keys(a.days).filter((k) => b.days[k] && !sameDay(a.days[k], b.days[k])).sort()[0];
  const split = [firstDiff, Number.isFinite(forkTime) ? dayKey(forkTime) : null].filter(Boolean).sort()[0] || '';
  const days = {};
  for (const k of keys(a.days, b.days)) {
    const x = a.days[k], y = b.days[k];
    if (!x || !y || sameDay(x, y)) { days[k] = structuredClone(x || y); continue; }
    const f = k > split ? (p, q) => n0(p) + n0(q) : (p, q) => Math.max(n0(p), n0(q));
    const songs = {};
    for (const s of keys(x.songs, y.songs)) songs[s] = f(x.songs?.[s], y.songs?.[s]);
    days[k] = { ...y, ...x, sec: f(x.sec, y.sec), n: f(x.n, y.n), songs };
  }
  // what the normal app's days added on top of Education's: in total and per song
  let addSec = 0, addN = 0;
  const addSong = {};
  for (const [k, d] of Object.entries(days)) {
    const x = a.days[k] || { sec: 0, n: 0, songs: {} };
    addSec += n0(d.sec) - n0(x.sec);
    addN += n0(d.n) - n0(x.n);
    for (const [s, v] of Object.entries(d.songs || {})) addSong[s] = (addSong[s] || 0) + n0(v) - n0(x.songs?.[s]);
  }
  // songs: plays the normal app made after the split are the ones in its play log that Education doesn't have
  const from = split ? startOfDay(split) : 0;
  const songs = {};
  for (const s of keys(a.songs, b.songs)) {
    const x = a.songs[s], y = b.songs[s];
    if (!x || !y) { songs[s] = structuredClone(x || y); continue; }
    const had = new Set(x.log || []);
    const extra = (y.log || []).filter((t) => t >= from && !had.has(t)).length;
    const log = [...new Set([...(x.log || []), ...(y.log || [])])].sort((p, q) => p - q).slice(-200);
    songs[s] = { ...y, ...x, n: n0(x.n) + extra, sec: n0(x.sec) + Math.max(0, addSong[s] || 0), skips: Math.max(n0(x.skips), n0(y.skips)),
      first: earliest(x.first, y.first), last: Math.max(n0(x.last), n0(y.last)), log };
  }
  return { ...b, ...a, v: 2, since: earliest(a.since, b.since), total: n0(a.total) + addSec, plays: n0(a.plays) + addN,
    longest: n0(b.longest?.sec) > n0(a.longest?.sec) ? b.longest : a.longest, days, songs };
}

const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
// own: Education's old stats.json, shared: the normal app's. returns what happened
export function joinStats(own, shared, forkTime) {
  if (!fs.existsSync(own)) return 'nothing to join';
  const mine = read(own);
  if (!mine) return 'own file unreadable, left alone';
  const there = fs.existsSync(shared), theirs = there ? read(shared) : null;
  if (there && !theirs) return 'shared file unreadable, left alone';
  // the shared file remembers what got joined into it, so a crash halfway can't count anything twice
  const done = (theirs?.joinedFrom || []).includes(own);
  if (!done) {
    const out = theirs ? joinHistories(mine, theirs, forkTime) : { ...mine, v: 2 };
    out.joinedFrom = [...(theirs?.joinedFrom || []), own];
    fs.mkdirSync(path.dirname(shared), { recursive: true });
    if (there && !fs.existsSync(shared + '.before-sharing')) fs.copyFileSync(shared, shared + '.before-sharing');
    const tmp = `${shared}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(out));
    fs.renameSync(tmp, shared);
  }
  let keep = own + '.before-sharing';
  for (let i = 2; fs.existsSync(keep); i++) keep = `${own}.before-sharing-${i}`;
  fs.renameSync(own, keep);
  return done ? 'already joined, own file put aside' : theirs ? 'joined' : 'moved over';
}
