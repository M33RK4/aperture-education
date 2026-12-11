// ===== C++ on Linux and macOS: the part of lib/cpp.js that works with g++ or clang++ instead of Visual Studio (personalized) =====
// the same idea: your program gets compiled together with a small helper that writes its output straight away, counts the
// memory that was never deleted and lets the course decide what rand() gives. what Visual Studio has and g++ doesn't
// (strcpy_s and friends) comes from the little headers below, so a solution that works in the exam works here too
import path from 'node:path';

// as close to the settings of lib/cpp.js as g++ gets. an uninitialised variable is an error, like it is in Visual Studio
const FLAGS = ['-std=c++14', '-g', '-O0', '-Wall', '-Werror=uninitialized', '-fstack-protector-all', '-fno-diagnostics-show-caret', '-fdiagnostics-color=never'];
// Apple's own chips divide by zero without a word (the answer is 0): these two make it stop there, like everywhere else
const FLAGS_MAC = process.platform === 'darwin' ? ['-fsanitize=integer-divide-by-zero', '-fsanitize-trap=integer-divide-by-zero'] : [];
export const flagsFor = (name) => (name.startsWith('clang') ? [...FLAGS.map((f) => (f === '-fno-diagnostics-show-caret' ? '-fno-caret-diagnostics' : f)), ...FLAGS_MAC] : FLAGS);

// these sit in front of the system's own headers: each one brings in the real one first, then what's missing. that way
// strcpy_s still needs its #include, like in Visual Studio
const SAFE = String.raw`
#ifndef APERTURE_SAFE_STRINGS
#define APERTURE_SAFE_STRINGS
#include <stddef.h>
typedef int errno_t;
inline errno_t strcpy_s(char* to, size_t size, const char* from) {
  if (!to || !size) return 22;
  if (!from) { to[0] = 0; return 22; }
  size_t n = __builtin_strlen(from);
  if (n >= size) { to[0] = 0; aperture_too_small("strcpy_s"); }
  __builtin_memcpy(to, from, n + 1);
  return 0;
}
inline errno_t strcat_s(char* to, size_t size, const char* from) {
  if (!to || !size || !from) return 22;
  size_t a = __builtin_strlen(to), n = __builtin_strlen(from);
  if (a + n >= size) { to[0] = 0; aperture_too_small("strcat_s"); }
  __builtin_memcpy(to + a, from, n + 1);
  return 0;
}
inline errno_t strncpy_s(char* to, size_t size, const char* from, size_t count) {
  if (!to || !size || !from) return 22;
  size_t n = __builtin_strlen(from);
  if (count < n) n = count;
  if (n >= size) { to[0] = 0; aperture_too_small("strncpy_s"); }
  __builtin_memcpy(to, from, n);
  to[n] = 0;
  return 0;
}
template <size_t N> inline errno_t strcpy_s(char (&to)[N], const char* from) { return strcpy_s(to, N, from); }
template <size_t N> inline errno_t strcat_s(char (&to)[N], const char* from) { return strcat_s(to, N, from); }
template <size_t N> inline errno_t strncpy_s(char (&to)[N], const char* from, size_t count) { return strncpy_s(to, N, from, count); }
#endif
`;
const before = (name) => '#pragma GCC system_header\n#include_next <' + name + '>\n';
const strings = (name) => before(name) + '#ifdef __cplusplus\nextern "C" void aperture_too_small(const char* what) __attribute__((noreturn));\n' + SAFE + '#endif\n';
// the biggest number Visual Studio's rand() gives
const numbers = (name) => before(name) + '#undef RAND_MAX\n#define RAND_MAX 32767\n';
export const HEADERS = { cstring: strings('cstring'), 'string.h': strings('string.h'), cstdlib: numbers('cstdlib'), 'stdlib.h': numbers('stdlib.h') };

export const HELPER = String.raw`// Aperture Education: compiled in next to every program from the COMPILER tab, never part of your own code
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <new>

// only Linux's own library says these two never throw, and it has to be said the same way here
#ifdef __GLIBC__
#define APERTURE_PLAIN noexcept
#else
#define APERTURE_PLAIN
#endif

// rand() and srand() give what Visual Studio's would (the same numbers for the same seed), except that the course can
// hand the program its numbers (APERTURE_RAND=12,400,7) to check it with numbers it knows
static unsigned int aperture_seed = 1;
static int aperture_list[512];
static int aperture_count = -1, aperture_at = 0;
extern "C" void srand(unsigned int seed) APERTURE_PLAIN { aperture_seed = seed; }
extern "C" int rand(void) APERTURE_PLAIN {
  if (aperture_count < 0) {
    aperture_count = 0;
    const char* p = getenv("APERTURE_RAND");
    while (p && *p && aperture_count < 512) {
      char* q;
      long v = strtol(p, &q, 10);
      if (q == p) break;
      aperture_list[aperture_count++] = (int)v;
      p = q;
      while (*p == ',' || *p == ' ') p++;
    }
  }
  if (aperture_count > 0) return aperture_list[aperture_at < aperture_count ? aperture_at++ : aperture_count - 1];
  aperture_seed = aperture_seed * 214013u + 2531011u;
  return (int)((aperture_seed >> 16) & 0x7fff);
}

static void aperture_say(const char* s) { if (write(2, s, strlen(s)) < 0) return; }
static void aperture_stop(const char* why) {
  fflush(stdout);
  aperture_say("\n");
  aperture_say(why);
  aperture_say("\n");
  _exit(3);
}
extern "C" void aperture_too_small(const char* what) __attribute__((noreturn));
extern "C" void aperture_too_small(const char* what) {
  fflush(stdout);
  aperture_say("\n");
  aperture_say(what);
  aperture_say(": the text doesn't fit (the buffer is too small)\n");
  _exit(3);
}

// new and delete with a note in front of every block (and a mark behind it): what never gets deleted can be counted at
// the end, and deleting something twice or writing past its end gets noticed
struct ApertureBlock { ApertureBlock* prev; ApertureBlock* next; size_t size; size_t mark; };
static const size_t APERTURE_LIVE = 0x41504552u, APERTURE_GONE = 0x44454144u, APERTURE_SYSTEM = 0x53595354u;
static const unsigned char APERTURE_END[8] = { 0xFD, 0xFD, 0xFD, 0xFD, 0xFD, 0xFD, 0xFD, 0xFD };
static ApertureBlock* aperture_first = nullptr;
static int aperture_lock = 0; // a program may use threads
static void aperture_in() { while (__sync_lock_test_and_set(&aperture_lock, 1)) usleep(1); }
static void aperture_out() { __sync_lock_release(&aperture_lock); }
static void* aperture_new(size_t n) {
  ApertureBlock* b = n > (size_t)-1 - 64 ? nullptr : (ApertureBlock*)malloc(sizeof(ApertureBlock) + n + 8);
  if (!b) return nullptr;
  b->size = n;
  b->mark = APERTURE_LIVE;
  b->prev = nullptr;
  aperture_in();
  b->next = aperture_first;
  if (aperture_first) aperture_first->prev = b;
  aperture_first = b;
  aperture_out();
  unsigned char* p = (unsigned char*)(b + 1);
  memset(p, 0xCD, n); // like Visual Studio's debug build: memory nobody wrote to yet has a telling value
  memcpy(p + n, APERTURE_END, 8);
  return p;
}
static void aperture_delete(void* p) {
  if (!p) return;
  ApertureBlock* b = (ApertureBlock*)p - 1;
  if (b->mark != APERTURE_LIVE && b->mark != APERTURE_SYSTEM) aperture_stop(b->mark == APERTURE_GONE ? "HEAP ERROR: this memory was already deleted" : "HEAP ERROR: delete of something that didn't come from new");
  if (memcmp((unsigned char*)p + b->size, APERTURE_END, 8)) aperture_stop("HEAP CORRUPTION DETECTED: the program wrote past the end of memory from new");
  aperture_in();
  if (b->prev) b->prev->next = b->next; else aperture_first = b->next;
  if (b->next) b->next->prev = b->prev;
  aperture_out();
  b->mark = APERTURE_GONE;
  memset(p, 0xDD, b->size);
  free(b);
}
static void* aperture_must(size_t n) {
  void* p = aperture_new(n);
  if (!p) throw std::bad_alloc();
  return p;
}
void* operator new(size_t n) { return aperture_must(n); }
void* operator new[](size_t n) { return aperture_must(n); }
void* operator new(size_t n, const std::nothrow_t&) noexcept { return aperture_new(n); }
void* operator new[](size_t n, const std::nothrow_t&) noexcept { return aperture_new(n); }
void operator delete(void* p) noexcept { aperture_delete(p); }
void operator delete[](void* p) noexcept { aperture_delete(p); }
void operator delete(void* p, size_t) noexcept { aperture_delete(p); }
void operator delete[](void* p, size_t) noexcept { aperture_delete(p); }
void operator delete(void* p, const std::nothrow_t&) noexcept { aperture_delete(p); }
void operator delete[](void* p, const std::nothrow_t&) noexcept { aperture_delete(p); }

__attribute__((constructor)) static void aperture_setup() {
  setvbuf(stdout, nullptr, _IONBF, 0);
#ifdef __APPLE__
  // what macOS itself made before your program even started isn't something you forgot to delete
  for (ApertureBlock* b = aperture_first; b; b = b->next) b->mark = APERTURE_SYSTEM;
#endif
}
// after everything else, the program's own global objects too: what's still there was never deleted
__attribute__((destructor)) static void aperture_report() {
  const char* name = getenv("APERTURE_REPORT");
  bool any = false;
  for (ApertureBlock* b = aperture_first; b; b = b->next) if (b->mark == APERTURE_LIVE) any = true;
  if (!name || !any) return;
  FILE* f = fopen(name, "w");
  if (!f) return;
  for (ApertureBlock* b = aperture_first; b; b = b->next) if (b->mark == APERTURE_LIVE) fprintf(f, "normal block at %p, %zu bytes long\n", (void*)(b + 1), b->size);
  fclose(f);
}
`;

// what g++ (or clang++) says, and which of Visual Studio's messages that is: the page explains those (VS_HINTS in
// public/vstudio.js). the first one that fits counts
const LIKE = [
  [/strcpy_s|strcat_s/, 'C3861'],
  [/was not declared in this scope|use of undeclared identifier|has not been declared/, 'C2065'],
  [/does not name a type|unknown type name/, 'C2061'],
  [/expected '\}' at end of input|expected '\}'/, 'C1075'],
  [/expected unqualified-id before '\{'/, 'C2447'],
  [/a function-definition is not allowed here|function definition is not allowed here/, 'C2601'],
  [/'else' without a previous 'if'|expected expression before 'else'/, 'C2181'],
  [/expected ('[;,)(]'|.* before|initializer)/, 'C2143'],
  [/missing terminating|unterminated/, 'C2001'],
  [/multi-character character constant|character constant too long/, 'C2015'],
  [/jump to case label|cannot jump from switch/, 'C2360'],
  [/switch quantity not an integer|statement requires expression of integer type/, 'C2050'],
  [/used uninitialized|is uninitialized when used/, 'C4700'],
  [/too (few|many) arguments|no matching function/, 'C2660'],
  [/has no member named|no member named/, 'C2039'],
  [/which is of (pointer|non-class) type|member reference type .* is a pointer/, 'C2228'],
  [/base operand of '->' has non-pointer/, 'C2819'],
  [/invalid type argument of unary '\*'|indirection requires pointer/, 'C2100'],
  [/lvalue required as left operand|expression is not assignable/, 'C2106'],
  [/invalid types .* for array subscript|subscripted value is not/, 'C2109'],
  [/cannot convert .* (to|for) argument|for argument/, 'C2664'],
  [/invalid conversion|cannot convert|cannot initialize|incompatible/, 'C2440'],
  [/shadows a parameter|redefinition of .*parameter/, 'C2082'],
  [/redeclaration of|conflicting declaration/, 'C2374'],
  [/redefinition of|previously defined/, 'C2084'],
  [/no return statement|control reaches end|non-void function/, 'C4715'],
  [/comparison of integer expressions of different signedness|different signs/, 'C4018'],
  [/statement has no effect|expression result unused|equality comparison result unused/, 'C4552'],
  [/unused variable|set but not used/, 'C4101'],
  [/extra tokens at end/, 'C4067'],
  [/No such file or directory|file not found/, 'C1083'],
  [/undefined reference to ['"`]?main\b/, 'LNK1561'],
  [/undefined reference/, 'LNK2019'],
  [/multiple definition of/, 'LNK2005'],
];
const like = (msg) => LIKE.find(([re]) => re.test(msg))?.[1] || null;

// main.cpp:12:5: error: 'x' was not declared in this scope    and    main.cpp:(.text+0x9): undefined reference to `f()'
const AT = /^(.*?):(\d+):(?:(\d+):)?\s*(fatal error|error|warning):\s*(.*)$/;
const LINK = /(undefined reference to .*|multiple definition of .*)$/;
// Apple's linker says the same in its own words:    "f(int)", referenced from:    and    duplicate symbol 'f(int)' in:
const apple = (s) => {
  const un = /^"(.+)", referenced from:$/.exec(s), twice = /^duplicate symbol '?(.+?)'? in:/.exec(s);
  if (un) return `undefined reference to '${un[1] === '_main' ? 'main' : un[1]}'`;
  return twice ? `multiple definition of '${twice[1]}'` : s;
};
export function parseDiags(text, src) {
  const out = [], seen = new Set();
  const add = (d) => {
    const key = [d.line, d.msg].join('|');
    if (seen.has(key)) return;
    seen.add(key);
    out.push(d);
  };
  for (const raw of text.split(/\r?\n/)) {
    const s = raw.trim().replace(/[‘’]/g, "'");
    const m = AT.exec(s);
    if (m) {
      // [-Wunused-variable] at the end is the name of the warning
      const flag = /\s*\[(-[Wf][^\]]+)\]\s*$/.exec(m[5]);
      const msg = flag ? m[5].slice(0, flag.index) : m[5];
      const mine = path.basename(m[1]) === path.basename(src);
      add({ kind: m[4] === 'warning' ? 'warning' : 'error', code: flag?.[1].startsWith('-W') ? flag[1].replace('-Werror=', '-W') : 'C++', like: like(msg), msg, line: +m[2], col: +m[3] || 1, file: mine ? null : path.basename(m[1]) });
      continue;
    }
    const l = LINK.exec(apple(s));
    if (l) add({ kind: 'error', code: 'LINK', like: like(l[1]), msg: l[1], line: 0, col: 0, file: path.basename(src) });
  }
  return out;
}
