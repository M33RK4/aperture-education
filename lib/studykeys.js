// study mode: Windows itself handles Alt+Tab, Alt+Esc and the Windows key before any app sees them, so the only
// way to stop them is a low level keyboard hook. this is a tiny helper program that does just that for as long as a
// study session is on. it only swallows those few keys, it doesn't look at or keep anything else you type.
// it watches the app and quits by itself when the app goes away, so the keys can never stay blocked.
// in a STRICT session, if the app goes away before the end time it opens the app again first (that's what makes
// closing it from Task Manager pointless). after the end time it never opens anything.
// a strict session also swallows Ctrl+Shift+Esc (Task Manager; main.js switches Task Manager off as well), and if the
// screen gets switched to another virtual desktop (a touchpad swipe can do that, no keys needed) it switches straight
// back to the app's. Ctrl+Alt+Del itself can't be stopped by anything.
//
// the helper gets built from the code below the first time it's needed, with the C# compiler every Windows has
// (.NET Framework), into the app's data folder. it runs on its own, apart from the app: Windows would otherwise close
// it together with the app, and then it couldn't open the app again
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const CS = String.raw`using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;
using Microsoft.Win32;
// Windows' own "which virtual desktop is this window on" (documented, shobjidl_core.h)
[ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("a5cd92ff-29be-454c-8d04-d82879fb3f1b")]
interface IVirtualDesktopManager {
  [PreserveSig] int IsWindowOnCurrentVirtualDesktop(IntPtr hwnd, out int onCurrent);
  [PreserveSig] int GetWindowDesktopId(IntPtr hwnd, out Guid desktop);
  [PreserveSig] int MoveWindowToDesktop(IntPtr hwnd, ref Guid desktop);
}
[ComImport, Guid("aa509086-5ca9-4c25-8f95-589d3c07b48a")]
class VirtualDesktopManager { }
public static class ApertureStudyKeys {
  delegate IntPtr HookProc(int code, IntPtr wParam, IntPtr lParam);
  [StructLayout(LayoutKind.Sequential)]
  struct KeyInfo { public uint vk; public uint scan; public uint flags; public uint time; public IntPtr extra; }
  [DllImport("user32.dll", SetLastError = true)] static extern IntPtr SetWindowsHookEx(int id, HookProc fn, IntPtr mod, uint thread);
  [DllImport("user32.dll")] static extern bool UnhookWindowsHookEx(IntPtr hook);
  [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int vk);
  [DllImport("kernel32.dll", CharSet = CharSet.Auto)] static extern IntPtr GetModuleHandle(string name);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hwnd);
  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr hwnd);
  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  static HookProc proc = OnKey;
  static IntPtr hook = IntPtr.Zero;
  static bool strict = false;
  static int ownKeysUntil = 0; // the key presses this program makes itself (to get back to the app's desktop) get through until then
  static bool Down(int vk) { return (GetAsyncKeyState(vk) & 0x8000) != 0; }
  static IntPtr OnKey(int code, IntPtr wParam, IntPtr lParam) {
    if (code >= 0) {
      KeyInfo k = (KeyInfo)Marshal.PtrToStructure(lParam, typeof(KeyInfo));
      if ((k.flags & 0x10) != 0 && unchecked(Environment.TickCount - ownKeysUntil) < 0) return CallNextHookEx(hook, code, wParam, lParam);
      bool alt = (k.flags & 0x20) != 0;
      uint vk = k.vk;
      if (vk == 0x5B || vk == 0x5C) return (IntPtr)1;                                            // Windows keys
      if (alt && (vk == 0x09 || vk == 0x1B || vk == 0x73 || vk == 0x20)) return (IntPtr)1;        // Alt+Tab, Alt+Esc, Alt+F4, Alt+Space
      if (vk == 0x1B && Down(0x11) && !Down(0x10)) return (IntPtr)1;                              // Ctrl+Esc opens Start
      if (strict && vk == 0x1B && Down(0x11) && Down(0x10)) return (IntPtr)1;                     // Ctrl+Shift+Esc opens Task Manager
    }
    return CallNextHookEx(hook, code, wParam, lParam);
  }
  // ---- staying on the app's virtual desktop (strict) ----
  static IVirtualDesktopManager desks;
  static IntPtr app = IntPtr.Zero;
  static int tries = 0, nextTry = 0;
  // is the app's window on another virtual desktop than the one on screen?
  static bool Away() {
    if (desks == null || app == IntPtr.Zero || !IsWindow(app)) return false;
    int on;
    return desks.IsWindowOnCurrentVirtualDesktop(app, out on) == 0 && on == 0;
  }
  // how many desktops to the right (+) or left (-) the app's desktop is from the one on screen, 0 if that can't be told.
  // Windows keeps their order and the one on screen in the registry
  static int Steps() {
    Guid mine;
    if (desks.GetWindowDesktopId(app, out mine) != 0) return 0;
    const string vd = @"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Explorer\";
    byte[] ids = Registry.GetValue(vd + "VirtualDesktops", "VirtualDesktopIDs", null) as byte[];
    byte[] cur = (Registry.GetValue(vd + @"SessionInfo\" + Process.GetCurrentProcess().SessionId + @"\VirtualDesktops", "CurrentVirtualDesktop", null)
      ?? Registry.GetValue(vd + "VirtualDesktops", "CurrentVirtualDesktop", null)) as byte[];
    if (ids == null || cur == null || cur.Length != 16) return 0;
    Guid now = new Guid(cur);
    int a = -1, b = -1;
    for (int i = 0; i * 16 + 16 <= ids.Length; i++) {
      byte[] g = new byte[16];
      Array.Copy(ids, i * 16, g, 0, 16);
      Guid x = new Guid(g);
      if (x == mine) a = i;
      if (x == now) b = i;
    }
    return a < 0 || b < 0 ? 0 : a - b;
  }
  static void Key(byte vk, bool up, bool ext) { keybd_event(vk, 0, (uint)((up ? 2 : 0) | (ext ? 1 : 0)), UIntPtr.Zero); }
  static void Back() {
    if (unchecked(Environment.TickCount - nextTry) < 0) return;
    nextTry = unchecked(Environment.TickCount + 900);
    ownKeysUntil = unchecked(Environment.TickCount + 700);
    tries++;
    if (tries % 2 == 1) {
      // bring the app's window forward: Windows then switches to its desktop. a tap of Alt first makes this the program
      // that got the last input, which Windows wants before it lets a program bring a window forward
      Key(0x12, false, false);
      Key(0x12, true, false);
      SetForegroundWindow(app);
      return;
    }
    // that didn't do it: step back over like Ctrl+Win+arrows would
    int steps = Steps();
    if (steps == 0) return;
    byte arrow = (byte)(steps > 0 ? 0x27 : 0x25);
    Key(0x11, false, false);
    Key(0x5B, false, true);
    for (int i = 0; i < Math.Abs(steps); i++) { Key(arrow, false, true); Key(arrow, true, true); }
    Key(0x5B, true, true);
    Key(0x11, true, false);
  }
  // the app's own command line, sent over in base64 so spaces and quotes survive the trip
  static string Args(string b64) {
    if (string.IsNullOrEmpty(b64)) return "";
    string[] parts = Encoding.UTF8.GetString(Convert.FromBase64String(b64)).Split('\u0001');
    StringBuilder sb = new StringBuilder();
    foreach (string a in parts) { if (a.Length == 0) continue; if (sb.Length > 0) sb.Append(' '); sb.Append('"').Append(a.Replace("\"", "\\\"")).Append('"'); }
    return sb.ToString();
  }
  // study-keys.exe <app pid> [<end time, ms since 1970> <app exe> <app folder> <app args, base64> [watch | strict <app window>]]
  // watch: a break in a strict session. the keys work like normal, it only keeps an eye on the app.
  // strict: a strict session's lock. Task Manager's keys too, and the screen stays on the app's virtual desktop.
  // study-keys.exe --desktop <window>: only says whether that window is on the desktop on screen (for testing)
  [STAThread]
  public static void Main(string[] a) {
    if (a.Length == 0 || a[0] == "--check") return;
    if (a[0] == "--desktop") {
      app = new IntPtr(long.Parse(a[1]));
      try { desks = (IVirtualDesktopManager)new VirtualDesktopManager(); } catch { }
      Console.WriteLine("manager=" + (desks != null) + " away=" + Away() + " steps=" + (desks != null ? Steps() : 0));
      return;
    }
    int parent = int.Parse(a[0]);
    long until = a.Length > 1 ? long.Parse(a[1]) : 0;
    string exe = a.Length > 2 ? a[2] : "", dir = a.Length > 3 ? a[3] : "", args = a.Length > 4 ? a[4] : "";
    bool watch = a.Length > 5 && a[5] == "watch";
    strict = a.Length > 6 && a[5] == "strict";
    if (strict) {
      app = new IntPtr(long.Parse(a[6]));
      try { desks = (IVirtualDesktopManager)new VirtualDesktopManager(); } catch { desks = null; }
    }
    if (!watch) {
      using (Process me = Process.GetCurrentProcess())
      using (ProcessModule mod = me.MainModule)
        hook = SetWindowsHookEx(13, proc, GetModuleHandle(mod.ModuleName), 0);
    }
    if (strict) {
      Timer d = new Timer();
      d.Interval = 250;
      d.Tick += delegate { try { if (Away()) Back(); else tries = 0; } catch { } };
      d.Start();
    }
    Timer t = new Timer();
    t.Interval = 400;
    t.Tick += delegate {
      bool alive = false;
      try { using (Process p = Process.GetProcessById(parent)) alive = !p.HasExited; } catch { }
      if (alive) return;
      t.Stop();
      long now = (long)(DateTime.UtcNow - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds;
      if (exe.Length > 0 && now < until) {
        try {
          ProcessStartInfo si = new ProcessStartInfo(exe, Args(args));
          si.UseShellExecute = false;
          if (dir.Length > 0) si.WorkingDirectory = dir;
          Process.Start(si);
        } catch { }
      }
      Application.Exit();
    };
    t.Start();
    Application.Run();
    if (hook != IntPtr.Zero) UnhookWindowsHookEx(hook);
  }
}
`;

const CSC = ['Framework64', 'Framework']
  .map((f) => path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', f, 'v4.0.30319', 'csc.exe'))
  .find((p) => fs.existsSync(p));

// builds the helper into dir, or reuses the one already there if its code hasn't changed. resolves to its path.
// every version of the code gets its own file name, so a new one never has to overwrite one that's still running
// (an update in the middle of a session); the old ones get tidied away once they're free
const VERSION = crypto.createHash('sha1').update(CS).digest('hex').slice(0, 8);
function helper(dir) {
  const src = path.join(dir, `study-keys-${VERSION}.cs`), exe = path.join(dir, `study-keys-${VERSION}.exe`);
  return new Promise((resolve, reject) => {
    try {
      fs.mkdirSync(dir, { recursive: true });
      for (const f of fs.readdirSync(dir)) {
        if (/^study-keys(-[0-9a-f]{8})?\.(exe|cs|ps1)$/.test(f) && !f.startsWith(`study-keys-${VERSION}.`)) fs.rm(path.join(dir, f), { force: true }, () => {});
      }
      if (fs.existsSync(exe) && fs.existsSync(src) && fs.readFileSync(src, 'utf8') === CS) return resolve(exe);
      if (!CSC) return reject(new Error('no C# compiler (.NET Framework 4) on this PC'));
      fs.writeFileSync(src, CS);
      fs.rmSync(exe, { force: true });
      execFile(CSC, ['/nologo', '/target:winexe', '/optimize+', `/out:${exe}`, '/r:System.Windows.Forms.dll', src], { windowsHide: true, timeout: 60000 }, (err, out) => {
        if (err || !fs.existsSync(exe)) { fs.rmSync(src, { force: true }); return reject(new Error(String(out || err?.message || 'build failed').trim())); }
        resolve(exe);
      });
    } catch (e) { reject(e); }
  });
}

// dir: somewhere writable. reopen: { exe, args, cwd, until, hwnd } for a strict session (hwnd: the app's window, to
// keep the screen on its desktop), null otherwise. watchOnly: on a break, when the keys have to work (then only a
// strict session needs it, to open the app again if it gets killed).
// resolves to the running helper process, or null when it couldn't start (the rest of the lock still works then)
export async function blockKeys(dir, reopen = null, watchOnly = false) {
  if (process.platform !== 'win32' || (watchOnly && !reopen)) return null;
  try {
    const exe = await helper(dir);
    const args = [String(process.pid)];
    if (reopen) args.push(String(Math.round(reopen.until)), reopen.exe, reopen.cwd || '', Buffer.from((reopen.args || []).join('\u0001'), 'utf8').toString('base64'));
    if (reopen) args.push(...(watchOnly ? ['watch'] : ['strict', String(reopen.hwnd || 0)]));
    const p = spawn(exe, args, { windowsHide: true, detached: true, stdio: 'ignore' });
    p.on('error', () => {});
    p.unref();
    return p;
  } catch {
    return null;
  }
}
// just builds the helper (for testing): resolves to its path, or rejects with why not
export const buildKeys = helper;
