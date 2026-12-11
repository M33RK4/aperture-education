// pictures for the workspace (study mode). they only come from the Windows Pictures folder: the board keeps where a
// picture is inside it ('Screenshots/graph.png'), and nothing from anywhere else gets handed out, not even through
// .. or a link that points out of it
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const IMG = new Set(['.jpg', '.jpeg', '.jfif', '.png', '.gif', '.webp', '.bmp', '.avif']);
const SKIP = new Set(['desktop.ini', 'thumbs.db']);
const MAX = 3000;

// where Windows keeps the Pictures folder. the app (main.js) asks Electron, which knows when OneDrive has moved it.
// `node server.js` on its own reads the same setting from the registry
let found = null;
export function picturesDir() {
  if (process.env.APERTURE_PICTURES) return process.env.APERTURE_PICTURES;
  if (found) return found;
  if (process.platform === 'win32') {
    try {
      const out = execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', '/v', 'My Pictures'], { encoding: 'utf8', windowsHide: true });
      const m = /My Pictures\s+REG_(?:EXPAND_)?SZ\s+(.+)/.exec(out);
      if (m) found = m[1].trim().replace(/%([^%]+)%/g, (all, v) => process.env[v] ?? all);
    } catch {}
  }
  found ||= path.join(os.homedir(), 'Pictures');
  return found;
}

// a place inside the Pictures folder from its part after it, or null if it isn't one (or isn't there)
function inside(rel) {
  let root, real;
  try {
    root = fs.realpathSync.native(picturesDir());
    real = fs.realpathSync.native(path.resolve(root, String(rel || '')));
  } catch {
    return null;
  }
  // Windows doesn't tell Pictures and pictures apart, Linux does
  const same = (p) => (process.platform === 'win32' ? p.toLowerCase() : p);
  const a = same(root), b = same(real);
  return b === a || b.startsWith(a.endsWith(path.sep) ? a : a + path.sep) ? { root, real } : null;
}
const relOf = (root, p) => path.relative(root, p).split(path.sep).join('/');
const isPic = (name) => IMG.has(path.extname(name).toLowerCase());

export function pictureRoutes(app) {
  // what's in a folder of Pictures: its folders, and its pictures newest first
  app.get('/api/pics', (req, res) => {
    const at = inside(req.query.dir);
    if (!at) return res.json({ root: picturesDir(), missing: !fs.existsSync(picturesDir()), dir: '', up: null, folders: [], pics: [] });
    const folders = [], pics = [];
    let items = [];
    try { items = fs.readdirSync(at.real, { withFileTypes: true }); } catch {}
    for (const it of items) {
      if (it.name.startsWith('.') || SKIP.has(it.name.toLowerCase())) continue;
      const p = path.join(at.real, it.name);
      let st;
      try { st = fs.statSync(p); } catch { continue; }
      if (st.isDirectory()) folders.push(it.name);
      else if (isPic(it.name) && pics.length < MAX) pics.push({ name: it.name, p: relOf(at.root, p), t: st.mtimeMs });
    }
    folders.sort((x, y) => x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' }));
    pics.sort((x, y) => y.t - x.t);
    const dir = relOf(at.root, at.real);
    res.json({ root: at.root, dir, up: at.real === at.root ? null : relOf(at.root, path.dirname(at.real)), folders, pics });
  });
  // one picture
  app.get('/api/pic', (req, res) => {
    const at = inside(req.query.p);
    if (!at || !isPic(at.real)) return res.status(404).end();
    let st;
    try { st = fs.statSync(at.real); } catch { return res.status(404).end(); }
    if (!st.isFile()) return res.status(404).end();
    res.sendFile(at.real, { dotfiles: 'allow', headers: { 'Cache-Control': 'max-age=600' } });
  });
}
