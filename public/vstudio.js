// ===== the COMPILER tab (personalized) =====
// write C++ and run it, compiled by the Visual Studio on this pc (lib/cpp.js) with the settings of a new Visual Studio
// console project, so the errors are the ones Visual Studio gives. the program's console is in the tab: what it prints
// shows up there and you type its input there. the ERROR LIST explains the usual errors, in the course's language, and
// it fills itself while you type: a moment after you stop, the code gets compiled without running it.
// it takes the whole screen: the app's side menu goes away and comes back with MENU. a level of PROGRAMMING 1
// (course.js) has its task in the panel under the editor, MY FILES opens the list of your own files. during a test
// (exam.js) the test's tasks and clock take the place of the guide and your files, and nothing here gives hints
const VS = {
  ed: null,
  file: null, // { kind: 'my' | 'course' | 'exam', name }
  files: [],
  dirty: false,
  saveT: null,
  prog: null, // the running program: { id, es }
  diags: [],
  panel: 'con',
  ready: null, // which compiler, once known
  busy: false,
  liveT: null, // the check while you type, see vsLive
  live: 0,
  state: '', // 'live' when the last thing the state said came from that check
};
const VS_NEW = `#include <iostream>
using namespace std;

int main()
{
    cout << "Hello World!" << endl;
    return 0;
}
`;
const vsLang = () => (profile.p1Lang === 'en' ? 'en' : 'bs');
const vsT = (o) => (typeof o === 'string' ? o : o?.[vsLang()] ?? o?.bs ?? '');

// the errors and warnings you run into while learning, said simply
const VS_HINTS = {
  C2065: { bs: 'To ime nije deklarisano. Provjeri da li je dobro napisano (velika i mala slova se razlikuju), da li je varijabla deklarisana prije ovog reda i u istom bloku { }, i da li imaš #include i using namespace std;.', en: "That name isn't declared. Check the spelling (upper and lower case differ), that the variable is declared before this line and in the same { } block, and that you have the #include and using namespace std;." },
  C3861: { bs: 'Funkcija nije pronađena. Napiši je (ili samo njen prototip) IZNAD main-a, ili provjeri kako se zove.', en: "The function wasn't found. Write it (or just its prototype) ABOVE main, or check its name." },
  C2143: { bs: 'Nedostaje ; ili zagrada. Greška je često na kraju reda IZNAD onog koji je prijavljen.', en: 'A ; or a bracket is missing. The mistake is often at the end of the line ABOVE the one reported.' },
  C2146: { bs: 'Sintaksna greška: najčešće nedostaje ; na kraju prethodnog reda.', en: 'Syntax error: usually a missing ; at the end of the line before.' },
  C2059: { bs: 'Sintaksna greška: nešto je na pogrešnom mjestu (zagrada, zarez, ;).', en: "Syntax error: something is in the wrong place (a bracket, a comma, a ;)." },
  C2061: { bs: 'Sintaksna greška: Visual Studio ne zna šta je ovo ime na tom mjestu (tip koji ne postoji?).', en: "Syntax error: Visual Studio doesn't know what this name is doing there (a type that doesn't exist?)." },
  C2062: { bs: 'Tip se pojavio tamo gdje ne treba, npr. int u pozivu funkcije: piši f(x), ne f(int x).', en: 'A type where it shouldn\'t be, e.g. int in a function call: write f(x), not f(int x).' },
  C1075: { bs: 'Nedostaje zatvarajuća }. Prebroj otvorene i zatvorene vitičaste zagrade.', en: 'A closing } is missing. Count the opening and closing braces.' },
  C2447: { bs: '{ bez funkcije ispred: vjerovatno ; iza zaglavlja funkcije (int main(); {) ili višak }.', en: 'A { with no function in front of it: probably a ; after the function header (int main(); {) or an extra }.' },
  C2601: { bs: 'Funkcija je napisana unutar druge funkcije. Vjerovatno nedostaje } prije nje.', en: 'A function is written inside another function. Probably a } is missing before it.' },
  C2181: { bs: 'else bez if-a: vjerovatno ; odmah iza if (...) ili nedostaju { } oko više naredbi.', en: 'An else without its if: probably a ; right after if (...) or missing { } around several statements.' },
  C4996: { bs: 'Visual Studio ne dozvoljava "nesigurne" funkcije kao strcpy, strcat, scanf. Koristi strcpy_s(odredište, veličina, izvor), strcat_s, scanf_s, ili na sam vrh fajla stavi #define _CRT_SECURE_NO_WARNINGS.', en: 'Visual Studio refuses "unsafe" functions like strcpy, strcat, scanf. Use strcpy_s(destination, size, source), strcat_s, scanf_s, or put #define _CRT_SECURE_NO_WARNINGS at the very top of the file.' },
  C4700: { bs: 'Varijabla se koristi prije nego što je dobila vrijednost. Daj joj početnu vrijednost, npr. int suma = 0;', en: 'The variable is used before it got a value. Give it a starting value, e.g. int sum = 0;' },
  C4703: { bs: 'Pokazivač se možda koristi prije nego što je dobio vrijednost. Inicijalizuj ga (= nullptr) i dodijeli mu memoriju prije upotrebe.', en: 'The pointer may be used before it got a value. Initialise it (= nullptr) and give it memory before using it.' },
  C2440: { bs: 'Pogrešan tip: npr. tekst "..." u char* (treba const char* ili kopija u niz), ili int* tamo gdje treba int.', en: 'Wrong type: e.g. text "..." into a char* (it needs const char*, or a copy into an array), or an int* where an int belongs.' },
  C2664: { bs: 'Funkciji je poslan argument pogrešnog tipa. Uporedi poziv sa zaglavljem funkcije (npr. & za adresu, * za vrijednost).', en: "A function got an argument of the wrong type. Compare the call with the function's header (e.g. & for an address, * for the value)." },
  C2660: { bs: 'Funkcija je pozvana s pogrešnim brojem argumenata.', en: 'The function is called with the wrong number of arguments.' },
  C2039: { bs: 'Ta struktura nema član s tim imenom. Provjeri ime u struct-u.', en: "That struct has no member with that name. Check the name in the struct." },
  C2228: { bs: 'Lijevo od . mora biti objekat. Za pokazivač na objekat koristi -> (npr. (niz + i)->unos()).', en: 'Left of . must be an object. For a pointer to an object use -> (e.g. (arr + i)->input()).' },
  C2819: { bs: '-> ide samo uz pokazivač. Za običan objekat koristi tačku.', en: '-> only goes with a pointer. For a plain object use a dot.' },
  C2232: { bs: '-> ide samo uz pokazivač. Za običan objekat koristi tačku.', en: '-> only goes with a pointer. For a plain object use a dot.' },
  C2100: { bs: '* (dereferenciranje) ispred nečega što nije pokazivač.', en: '* (dereference) in front of something that isn\'t a pointer.' },
  C2106: { bs: 'Lijevo od = mora biti varijabla. Možda si mislio(la) == (poređenje)?', en: 'Left of = must be a variable. Did you mean == (comparison)?' },
  C2109: { bs: '[] ide samo uz niz ili pokazivač.', en: '[] only goes with an array or a pointer.' },
  C2001: { bs: 'Navodnik " nije zatvoren u istom redu.', en: 'A " is not closed on the same line.' },
  C2015: { bs: 'Jednostruki navodnici \'...\' su za JEDAN znak. Za tekst koristi dvostruke "...".', en: 'Single quotes \'...\' are for ONE character. For text use double quotes "...".' },
  C2360: { bs: 'Varijabla deklarisana unutar case-a: stavi { } oko naredbi tog case-a.', en: 'A variable declared inside a case: put { } around that case\'s statements.' },
  C2361: { bs: 'Varijabla deklarisana unutar case-a: stavi { } oko naredbi tog case-a.', en: 'A variable declared inside a case: put { } around that case\'s statements.' },
  C2050: { bs: 'switch radi samo s cijelim brojevima i znakovima (int, char), ne sa tekstom ni float-om.', en: "switch only works with whole numbers and characters (int, char), not with text or float." },
  C2084: { bs: 'Ova funkcija je već napisana (dvaput isto ime i parametri).', en: 'This function is already written (the same name and parameters twice).' },
  C2086: { bs: 'Ova varijabla je već deklarisana u istom bloku.', en: 'This variable is already declared in the same block.' },
  C2374: { bs: 'Ova varijabla je već deklarisana u istom bloku.', en: 'This variable is already declared in the same block.' },
  C2082: { bs: 'Varijabla se zove isto kao parametar funkcije. Daj joj drugo ime.', en: 'A variable has the same name as a parameter of the function. Give it another name.' },
  C4715: { bs: 'Funkcija u nekom slučaju ne vrati vrijednost. Dodaj return za svaki put kroz funkciju.', en: "The function doesn't return a value in some case. Add a return for every way through the function." },
  C4716: { bs: 'Funkcija mora vratiti vrijednost: dodaj return.', en: 'The function must return a value: add a return.' },
  C4244: { bs: 'Upozorenje, program radi: vrijednost se pretvara u manji tip (npr. srand(time(0)) ili double u int). Za srand možeš pisati srand((unsigned)time(0)).', en: 'A warning, the program still runs: a value goes into a smaller type (e.g. srand(time(0)) or double into int). For srand you can write srand((unsigned)time(0)).' },
  C4267: { bs: 'Upozorenje, program radi: strlen vraća size_t, a sprema se u int. Može ostati tako, ili piši (int)strlen(t).', en: 'A warning, the program still runs: strlen returns a size_t, and it goes into an int. You can leave it, or write (int)strlen(t).' },
  C4305: { bs:'Upozorenje: decimalni broj je double. Za float piši 2.5f.', en: 'A warning: a decimal number is a double. For a float write 2.5f.' },
  C4018: { bs: 'Upozorenje: poređenje broja sa i bez znaka (npr. int i strlen). Bezopasno u malim programima.', en: 'A warning: comparing signed and unsigned numbers (e.g. int and strlen). Harmless in small programs.' },
  C4552: { bs: 'Upozorenje: ovaj izraz ništa ne radi. Možda == umjesto =, ili obrnuto?', en: 'A warning: this expression does nothing. Maybe == instead of =, or the other way round?' },
  C4553: { bs: 'Upozorenje: == ovdje ništa ne radi. Da li si htio(la) = (dodjelu)?', en: 'A warning: == does nothing here. Did you mean = (assignment)?' },
  C4101: { bs: 'Upozorenje: varijabla je deklarisana, ali se nigdje ne koristi.', en: "A warning: the variable is declared but never used." },
  C4067: { bs: 'Upozorenje: višak teksta iza #include ili druge # naredbe.', en: 'A warning: extra text after an #include or another # line.' },
  C1083: { bs: 'Taj #include ne postoji. Provjeri ime (npr. <iostream>, <cstring>, <ctime>).', en: "That #include doesn't exist. Check the name (e.g. <iostream>, <cstring>, <ctime>)." },
  LNK2019: { bs: 'Funkcija je deklarisana (prototip), ali nije napisana, ili se njeno ime ili parametri razlikuju od prototipa.', en: "A function is declared (prototype) but never written, or its name or parameters differ from the prototype." },
  LNK2005: { bs: 'Ista funkcija ili globalna varijabla je napisana dvaput.', en: 'The same function or global variable is written twice.' },
  LNK1561: { bs: 'Nema funkcije main. Svaki program mora imati int main().', en: 'There is no main function. Every program needs int main().' },
};
// how a program ended, when it didn't end normally
const VS_EXIT = {
  0xC0000005: { bs: 'Program je pristupio memoriji koja mu ne pripada: nullptr, pokazivač izvan niza, ili memorija koja je već obrisana.', en: "The program touched memory it doesn't own: a nullptr, a pointer past the end of an array, or memory that was already deleted." },
  0xC00000FD: { bs: 'Stack overflow: rekurzija se nikad ne zaustavlja. Provjeri bazni slučaj (kada funkcija prestaje sama sebe pozivati).', en: 'Stack overflow: the recursion never stops. Check the base case (when the function stops calling itself).' },
  0xC0000094: { bs: 'Dijeljenje cijelog broja s nulom.', en: 'A whole number divided by zero.' },
  0xC0000409: { bs: 'Upis izvan niza (program je pisao preko kraja niza).', en: 'A write outside an array (the program wrote past its end).' },
  0xC0000374: { bs: 'Heap je oštećen: upis izvan dinamičkog niza ili dvostruki delete.', en: 'The heap is damaged: a write outside a dynamic array, or a double delete.' },
  3: { bs: 'Program je prekinut zbog greške (poruka je iznad).', en: 'The program was stopped because of an error (the message is above).' },
};
// on Linux a crash has a name instead of a number
VS_EXIT.SIGSEGV = VS_EXIT.SIGBUS = { bs: `${VS_EXIT[0xC0000005].bs} Ili rekurzija koja se nikad ne zaustavlja.`, en: `${VS_EXIT[0xC0000005].en} Or a recursion that never stops.` };
VS_EXIT.SIGFPE = VS_EXIT[0xC0000094];
// a Mac stops these two on purpose (see FLAGS_MAC in lib/gcc.js)
VS_EXIT.SIGTRAP = VS_EXIT.SIGILL = { bs: 'Program je prekinut: dijeljenje cijelog broja s nulom, ili funkcija koja treba vratiti vrijednost, a nema return.', en: 'The program was stopped: a whole number divided by zero, or a function that should give something back but has no return.' };
VS_EXIT.SIGABRT = { bs: 'Program je prekinut: upis izvan niza, dvostruki delete ili greška koja je ispisana iznad.', en: 'The program was stopped: a write outside an array, a double delete, or the error printed above.' };

function vsApi(method, url, body) {
  return fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
    .then((r) => (r.ok ? r.json() : { ok: false, why: `HTTP ${r.status}` }))
    .catch((e) => ({ ok: false, why: String(e.message || e) }));
}

// ---- the editor and its file ----
function vsInit() {
  if (VS.ed) return;
  VS.ed = new CodeEditor($('#vsEd'), { onChange: vsChanged });
  const w = profile.vsW || {};
  vsSizes(w);
  vsGrips();
}
function vsChanged() {
  VS.dirty = true;
  $('#vsSaved').textContent = '●';
  $('#vsSaved').title = 'Not saved yet';
  clearTimeout(VS.saveT);
  VS.saveT = setTimeout(vsSave, 700);
  vsLiveSoon();
}
// ---- the errors while you type ----
// the code gets compiled a moment after you stop typing. nothing opens or moves by itself: the line gets its wavy line,
// the ERROR LIST its number, and the first error is written next to it (a click goes there)
const VS_PAUSE = 500;
function vsLiveSoon(ms = VS_PAUSE) {
  clearTimeout(VS.liveT);
  VS.live++; // an answer about older code doesn't count any more
  VS.liveT = setTimeout(vsLive, ms);
}
async function vsLive() {
  if (VS.busy) return vsLiveSoon();
  if (!VS.ready || !VS.file || view !== 'vs') return;
  const code = VS.ed.value, file = VS.file, n = ++VS.live;
  // an empty file isn't a mistake
  const r = code.trim() ? await vsApi('POST', '/api/cpp/check', { code, name: file.name }) : { ok: true, diags: [] };
  if (n !== VS.live || VS.busy || VS.file !== file || VS.ed.value !== code || !r.ok) return;
  vsSetDiags(r.diags);
  vsLiveSay();
}
function vsLiveSay() {
  if (VS.prog) return; // RUNNING stays
  const errs = VS.diags.filter((d) => d.kind === 'error'), e = errs[0];
  if (e) vsState(`✖ ${e.line ? `LINE ${e.line}: ` : ''}${e.msg}${errs.length > 1 ? `  (+${errs.length - 1})` : ''}`, 'bad live');
  else if (VS.state === 'live') vsState('READY');
  VS.state = e ? 'live' : '';
}
async function vsSave() {
  clearTimeout(VS.saveT);
  if (!VS.dirty || !VS.file) return;
  VS.dirty = false;
  const r = await vsApi('PUT', '/api/cpp/file', { kind: VS.file.kind, name: VS.file.name, code: VS.ed.value });
  if (r.ok) {
    if (!VS.dirty) { $('#vsSaved').textContent = ''; $('#vsSaved').title = ''; }
  } else {
    VS.dirty = true;
    $('#vsSaved').textContent = '!';
    $('#vsSaved').title = `Not saved: ${r.why || 'error'}`;
  }
}
// opens a file (with `starter` in it when it doesn't exist yet)
async function vsOpen(kind, name, starter = VS_NEW) {
  vsInit();
  await vsSave();
  const r = await vsApi('GET', `/api/cpp/file?kind=${encodeURIComponent(kind)}&name=${encodeURIComponent(name)}`);
  VS.file = { kind, name };
  VS.ed.value = r.ok ? r.code : starter;
  VS.dirty = false;
  if (!r.ok) {
    VS.dirty = true;
    vsSave();
  }
  $('#vsSaved').textContent = '';
  $('#vsFname').textContent = kind === 'course' ? `${name}  (PROGRAMMING 1)` : kind === 'exam' ? `Zadatak${profile.exam.at}.cpp` : name;
  VS.ed.plain = kind === 'exam'; // no suggestions in a test
  if (kind === 'my' && VS.panel === 'task') vsPanel('con');
  VS.diags = [];
  vsErrors();
  if (VS.state === 'live') { vsState('READY'); VS.state = ''; }
  vsLiveSoon(60);
  // vsKind: next time the tab opens where you were, a lesson or your own file
  if (kind === 'my') saveProfile({ vsFile: name, vsKind: kind });
  else if (kind === 'course' && profile.vsKind !== kind) saveProfile({ vsKind: kind });
  vsSide();
}
async function vsLoadFiles() {
  const r = await vsApi('GET', '/api/cpp/files?kind=my');
  VS.files = (r.files || []).sort((a, b) => a.name.localeCompare(b.name));
  VS.dir = r.dir;
  return VS.files;
}

// ---- the side: your files ----
// open or not is remembered for your own files and for the levels separately (a level starts without it)
const vsKindNow = () => (VS.file?.kind === 'course' ? 'course' : 'my');
const vsFilesOpen = () => profile.vsFiles?.[vsKindNow()] ?? vsKindNow() === 'my';
function vsSide() {
  const l = p1Cur(), ex = exCur(), open = !ex && vsFilesOpen();
  $('#vsSide').hidden = $('#vsGripSide').hidden = !open;
  $('#vsFilesTab').classList.toggle('on', open);
  $('#vsCheck').hidden = !l;
  $('#vsTaskTab').hidden = !l && !ex;
  if (ex) $('#vsTaskTab').textContent = exW('task');
  exBar();
  if (l) {
    $('#vsCheck').textContent = `[ ${p1W('check')} ]`;
    $('#vsTaskTab').textContent = l.exam ? p1W('exam') : p1W('task');
  }
  vsSizes(profile.vsW || {});
  p1Task();
  vsFilesList();
}
function vsFilesList() {
  if (exCur() || !vsFilesOpen()) return;
  const cur = VS.file?.kind === 'my' ? VS.file.name : null;
  const lesson = p1Cur() || p1Id(profile.p1?.last);
  $('#vsSide').innerHTML = `<div class="vsh">SOLUTION EXPLORER</div>
    ${lesson ? `<div class="vsproj"><span>PROGRAMMING 1</span></div><div class="vsfl one"><div class="vsf${p1Cur() ? ' on' : ''}" data-lesson="${lesson.id}" title="${esc(p1T(lesson.title))}"><span class="vsfi">++</span><span class="vsfn">${lesson.id}.cpp // ${esc(p1T(lesson.title))}</span></div></div>` : ''}
    <div class="vsproj"><span>MY FILES</span><button class="cmd small" id="vsNew" title="A new .cpp file">[ + NEW ]</button></div>
    <div class="vsfl">${VS.files.map((f) => `<div class="vsf${f.name === cur ? ' on' : ''}" data-f="${esc(f.name)}"><span class="vsfi">++</span><span class="vsfn">${esc(f.name)}</span>`
      + `<button class="vsfa" data-ren title="Rename">✎</button><button class="vsfa" data-del title="Delete">×</button></div>`).join('') || '<div class="vsnone">No files yet.</div>'}</div>
    <div class="vsfoot">${desktop ? '<button class="cmd small" id="vsFolder" title="Open the folder with your files">[ OPEN FOLDER ]</button>' : ''}</div>`;
}
$('#vsSide').addEventListener('click', async (e) => {
  if (e.target.closest('#vsNew')) return vsNewFile();
  if (e.target.closest('#vsFolder')) {
    const r = await window.aperture?.openPath(VS.dir);
    if (r && r !== 'Locked') toast(`> ${String(r).toUpperCase()}`);
    return;
  }
  const row = e.target.closest('.vsf');
  if (!row) return;
  if (row.dataset.lesson) return p1Code(row.dataset.lesson);
  const name = row.dataset.f;
  if (e.target.closest('[data-del]')) {
    if (!(await ask({ title: 'DELETE FILE', text: `Delete ${name}? It goes into the "deleted" folder next to your files, so it can still be found there.`, ok: '[ DELETE ]' }))) return;
    const r = await vsApi('POST', '/api/cpp/file/delete', { kind: 'my', name });
    if (!r.ok) return toast(`> COULDN'T DELETE IT: ${r.why || ''}`.toUpperCase());
    await vsLoadFiles();
    if (VS.file?.kind === 'my' && VS.file.name === name) {
      VS.file = null;
      VS.dirty = false;
      await vsOpenFirst();
    } else vsFilesList();
    return;
  }
  if (e.target.closest('[data-ren]')) {
    const to = await ask({ title: 'RENAME FILE', text: 'The new name:', input: true, value: name });
    if (!to || to === name) return;
    await vsSave();
    const r = await vsApi('POST', '/api/cpp/file/rename', { kind: 'my', from: name, to });
    if (!r.ok) return toast(r.exists ? '> THERE IS ALREADY A FILE WITH THAT NAME.' : `> COULDN'T RENAME IT. ${r.why || ''}`.toUpperCase());
    if (VS.file?.kind === 'my' && VS.file.name === name) {
      VS.file.name = r.name;
      $('#vsFname').textContent = r.name;
      saveProfile({ vsFile: r.name });
    }
    await vsLoadFiles();
    return vsFilesList();
  }
  if (VS.file?.kind === 'my' && VS.file.name === name) return VS.ed.focus();
  await vsOpen('my', name);
  VS.ed.focus();
});
async function vsNewFile() {
  let n = 1;
  while (VS.files.some((f) => f.name.toLowerCase() === `source${n}.cpp`)) n++;
  const name = await ask({ title: 'NEW FILE', text: 'Its name:', input: true, value: `Source${n}.cpp` });
  if (!name) return;
  const clean = /\.(cpp|h|hpp)$/i.test(name) ? name : `${name}.cpp`;
  if (VS.files.some((f) => f.name.toLowerCase() === clean.toLowerCase())) return toast('> THERE IS ALREADY A FILE WITH THAT NAME.');
  const r = await vsApi('PUT', '/api/cpp/file', { kind: 'my', name: clean, code: VS_NEW });
  if (!r.ok) return toast(`> COULDN'T MAKE IT. ${r.why || ''}`.toUpperCase());
  await vsLoadFiles();
  await vsOpen('my', r.name);
  VS.ed.focus();
}
async function vsOpenFirst() {
  await vsLoadFiles();
  if (!VS.files.length) {
    await vsApi('PUT', '/api/cpp/file', { kind: 'my', name: 'main.cpp', code: VS_NEW });
    await vsLoadFiles();
  }
  const want = VS.files.find((f) => f.name === profile.vsFile) || VS.files[0];
  await vsOpen('my', want.name);
}
$('#vsFilesTab').addEventListener('click', async () => {
  saveProfile({ vsFiles: { ...(profile.vsFiles || {}), [vsKindNow()]: !vsFilesOpen() } });
  if (!VS.files.length) await vsLoadFiles();
  vsSide();
});
$('#vsCheck').addEventListener('click', () => p1Check());

// ---- guide and compiler: two tabs next to each other, each with the whole screen ----
$$('[data-goto]').forEach((b) => b.addEventListener('click', () => {
  const to = b.dataset.goto;
  if (to === view) return;
  // from a level's code straight to that level's page
  if (to === 'course' && p1Cur()) return p1Lesson(p1Cur().id);
  showView(to);
}));
// the app's side menu is out of the way in here (and on the test screens, course.js), MENU brings it back over the code
// until you pick something. gives back whether it changed anything (Esc uses that, see app.js)
function vsMenu(on) {
  const r = document.documentElement.classList;
  if (r.contains('sidemenu') === on) return false;
  r.toggle('sidemenu', on);
  $$('#vsMenu, #p1Menu').forEach((b) => b.classList.toggle('on', on));
  return true;
}
$$('#vsMenu, #p1Menu').forEach((b) => b.addEventListener('click', (e) => {
  e.stopPropagation();
  vsMenu(!document.documentElement.classList.contains('sidemenu'));
}));
document.addEventListener('mousedown', (e) => { if (!e.target.closest('#side, #vsMenu, #p1Menu, .ctx, .dlg')) vsMenu(false); });

// ---- the console ----
function vsPanel(p) {
  VS.panel = p;
  $$('[data-vsp]').forEach((b) => b.classList.toggle('on', b.dataset.vsp === p));
  $('#vsCon').hidden = p !== 'con';
  $('#vsErr').hidden = p !== 'err';
  $('#vsTask').hidden = p !== 'task';
}
$$('[data-vsp]').forEach((b) => b.addEventListener('click', () => vsPanel(b.dataset.vsp)));
function vsState(txt, cls = '') {
  VS.state = '';
  $('#vsState').title = cls.includes('live') ? txt : '';
  $('#vsState').textContent = txt;
  $('#vsState').className = `vsstate ${cls}`;
}
// adds to the console. kind: '' (the program), 'err' (its error output), 'sys' (the app), 'in' (what you typed)
function vsPrint(text, kind = '') {
  const out = $('#vsOut');
  const inp = $('#vsIn');
  const last = inp ? inp.previousSibling : out.lastChild;
  if (last && last.nodeType === 1 && last.className === kind && !kind.includes('x')) last.textContent += text;
  else {
    const s = document.createElement('span');
    s.className = kind;
    s.textContent = text;
    out.insertBefore(s, inp || null);
  }
  // a program that prints a lot: only the end stays
  while (out.textContent.length > 300000 && out.firstChild && out.firstChild !== inp) out.firstChild.remove();
  const con = $('#vsCon');
  con.scrollTop = con.scrollHeight;
}
function vsClear() {
  const inp = $('#vsIn');
  $('#vsOut').textContent = '';
  if (inp) $('#vsOut').appendChild(inp);
}
$('#vsClear').addEventListener('click', vsClear);
// where you type the program's input: at the end of what it printed, like in a real console
function vsInput(on) {
  let inp = $('#vsIn');
  if (!on) return inp?.remove();
  if (inp) return;
  inp = document.createElement('span');
  inp.id = 'vsIn';
  inp.className = 'vsin';
  inp.contentEditable = 'true';
  inp.spellcheck = false;
  $('#vsOut').appendChild(inp);
}
$('#vsOut').addEventListener('keydown', (e) => {
  if (e.target.id !== 'vsIn') return;
  if (e.key === 'Enter') {
    e.preventDefault();
    const text = e.target.textContent;
    e.target.textContent = '';
    vsPrint(`${text}\n`, 'in');
    if (VS.prog) vsApi('POST', `/api/cpp/run/${VS.prog.id}/input`, { text: `${text}\n` });
  }
});
// pasting into it: plain text, and one line at a time goes in as if typed
$('#vsOut').addEventListener('paste', (e) => {
  if (e.target.id !== 'vsIn') return;
  e.preventDefault();
  document.execCommand('insertText', false, (e.clipboardData.getData('text/plain') || '').replace(/\r?\n[\s\S]*$/, ''));
});
// a click anywhere in the console goes to the input (unless you're selecting text to copy)
$('#vsCon').addEventListener('mouseup', () => {
  if (String(getSelection())) return;
  const inp = $('#vsIn');
  if (!inp) return;
  inp.focus();
  getSelection().selectAllChildren(inp);
  getSelection().collapseToEnd();
});

// ---- the error list ----
function vsErrors() {
  const ds = VS.diags;
  const errs = ds.filter((d) => d.kind === 'error').length, warns = ds.length - errs;
  $('#vsErrN').textContent = ds.length ? `(${errs}${warns ? ` / ${warns}` : ''})` : '';
  $('#vsErrN').className = errs ? 'bad' : '';
  VS.ed?.setDiags(ds);
  if (!ds.length) {
    $('#vsErr').innerHTML = '<div class="vsnone">No errors or warnings.</div>';
    return;
  }
  $('#vsErr').innerHTML = `<table><thead><tr><th></th><th>CODE</th><th>DESCRIPTION</th><th>LINE</th></tr></thead><tbody>${ds.map((d, i) => {
    const hint = !exCur() && VS_HINTS[d.like || d.code];
    return `<tr class="${d.kind}" data-i="${i}"><td class="ico">${d.kind === 'error' ? '✖' : '⚠'}</td><td class="code">${esc(d.code)}</td>`
      + `<td><div>${esc(d.msg)}</div>${hint ? `<div class="hint">${esc(vsT(hint))}</div>` : ''}</td><td class="ln">${d.line ? d.line : esc(d.file || '')}</td></tr>`;
  }).join('')}</tbody></table>`;
}
$('#vsErr').addEventListener('click', (e) => {
  const row = e.target.closest('tr[data-i]');
  const d = row && VS.diags[row.dataset.i];
  if (d?.line && !d.file) VS.ed.goTo(d.line, d.col);
});
$('#vsState').addEventListener('click', () => {
  const d = VS.state === 'live' && VS.diags.find((x) => x.kind === 'error');
  if (!d) return;
  vsPanel('err');
  if (d.line && !d.file) VS.ed.goTo(d.line, d.col);
});
function vsSetDiags(diags) {
  VS.diags = diags || [];
  vsErrors();
}
// when there's no compiler: what to install
function vsNoVS(r) {
  vsClear();
  if (r?.mac) {
    vsPrint(vsLang() === 'bs'
      ? '> NEMA C++ KOMPAJLERA NA OVOM MACU.\n\nApple ga daje besplatno. Upiši ovo u Terminal, potvrdi instalaciju i probaj ponovo kad završi:\n\n'
      : '> NO C++ COMPILER ON THIS MAC.\n\nApple gives it away for free. Type this into Terminal, confirm the installation, and try again once it is done:\n\n', 'sys');
    vsPrint('  xcode-select --install\n', 'in');
    vsState('NO COMPILER', 'bad');
    $('#vsInfo').textContent = 'NO C++ COMPILER FOUND';
    return;
  }
  if (r?.linux) {
    vsPrint(vsLang() === 'bs'
      ? '> NEMA C++ KOMPAJLERA (g++) NA OVOM RAČUNARU.\n\nInstaliraj ga u terminalu, pa probaj ponovo:\n\n'
      : "> NO C++ COMPILER (g++) ON THIS PC.\n\nInstall it in a terminal, then try again:\n\n", 'sys');
    vsPrint('  Ubuntu, Mint, Debian:  sudo apt install g++\n  Fedora:                sudo dnf install gcc-c++\n  Arch, Manjaro:         sudo pacman -S gcc\n', 'in');
    vsState('NO COMPILER', 'bad');
    $('#vsInfo').textContent = 'NO C++ COMPILER FOUND';
    return;
  }
  vsPrint(vsLang() === 'bs'
    ? '> NEMA VISUAL STUDIJA S C++ NA OVOM RAČUNARU.\n\nInstaliraj Visual Studio Community (besplatan) i u Visual Studio Installeru označi "Desktop development with C++". Poslije toga ova kartica sama radi.\n'
    : '> NO VISUAL STUDIO WITH C++ ON THIS PC.\n\nInstall Visual Studio Community (free) and tick "Desktop development with C++" in the Visual Studio Installer. After that this tab works by itself.\n', 'sys');
  if (r?.why) vsPrint(`\n(${r.why})\n`, 'sys dim');
  vsState('NO VISUAL STUDIO', 'bad');
  $('#vsInfo').textContent = 'NO VISUAL STUDIO FOUND';
}
function vsBuildResult(r, what) {
  if (r.novs) { vsNoVS(r); return false; }
  vsSetDiags(r.diags);
  if (!r.ok) {
    const errs = (r.diags || []).filter((d) => d.kind === 'error').length;
    vsState(errs ? `BUILD FAILED: ${plural(errs, 'ERROR')}` : 'BUILD FAILED', 'bad');
    VS.state = 'live'; // goes away again once the errors are gone
    if (r.why && !errs) {
      vsClear();
      vsPrint(`> THE BUILD DIDN'T WORK:\n${r.why}\n`, 'err');
      return false;
    }
    vsPanel('err');
    return false;
  }
  if (what) vsState(what);
  return true;
}

// ---- building and running ----
async function vsRun() {
  if (VS.busy) return;
  vsInit();
  await vsStop(true);
  VS.busy = true;
  clearTimeout(VS.liveT);
  await vsSave();
  vsState('BUILDING…', 'work');
  $('#vsRun').disabled = true;
  vsPanel('con');
  vsClear();
  vsPrint(`> BUILDING ${VS.file?.name || 'main.cpp'}…\n`, 'sys x');
  const r = await vsApi('POST', '/api/cpp/run', { code: VS.ed.value, name: VS.file?.name });
  VS.busy = false;
  $('#vsRun').disabled = false;
  vsClear();
  if (!vsBuildResult(r)) {
    if (r.ok === false && !r.novs && (r.diags || []).length) {
      vsPrint(`> BUILD FAILED. THE ERRORS ARE IN THE ERROR LIST.\n`, 'sys x');
      VS.ed.focus();
    }
    return;
  }
  vsPrint(`> BUILT IN ${(r.ms / 1000).toFixed(1)} S${r.diags.length ? ` // ${plural(r.diags.length, 'WARNING')}` : ''}\n`, 'sys x');
  vsState('RUNNING', 'run');
  $('#vsStop').hidden = false;
  vsInput(true);
  const prog = { id: r.id, pid: r.pid, exe: r.exe, es: null };
  VS.prog = prog;
  const es = new EventSource(`/api/cpp/run/${r.id}/events`);
  prog.es = es;
  es.onmessage = (m) => {
    if (VS.prog !== prog) return es.close();
    const ev = JSON.parse(m.data);
    if (ev.t === 'out') vsPrint(ev.s);
    else if (ev.t === 'err') vsPrint(ev.s, 'err');
    else if (ev.t === 'exit') {
      es.close();
      vsEnded(prog, ev);
    }
  };
  setTimeout(() => $('#vsIn')?.focus(), 30);
}
function vsEnded(prog, ev) {
  VS.prog = null;
  vsInput(false);
  $('#vsStop').hidden = true;
  const code = ev.code >>> 0;
  const hex = `0x${code.toString(16).toUpperCase()}`;
  const exe = (prog.exe || 'program.exe').split(/[\\/]/).pop();
  vsPrint(`\n${exe} (process ${prog.pid || '?'}) exited with code ${ev.code} (${ev.signal || hex}).\n`, 'sys x');
  const bs = vsLang() === 'bs';
  if (ev.stopped) vsPrint(bs ? '> Program je zaustavljen.\n' : '> The program was stopped.\n', 'sys x');
  else if (ev.flood) vsPrint(bs ? '> Program je ispisao previše teksta (vjerovatno beskonačna petlja), pa je zaustavljen.\n' : '> The program printed far too much (probably an endless loop), so it was stopped.\n', 'err x');
  else if (exCur()) { /* what a crash or a leak means is for you to find out in a test */ } else if (VS_EXIT[ev.signal || code]) vsPrint(`> ${vsT(VS_EXIT[ev.signal || code])}\n`, 'err x');
  if (ev.leaks && !exCur()) {
    vsPrint(bs
      ? `> CURENJE MEMORIJE: ${ev.leaks.blocks} ${ev.leaks.blocks === 1 ? 'blok' : 'bloka'} (${ev.leaks.bytes} B) je alocirano sa new, a nikad obrisano sa delete.\n`
      : `> MEMORY LEAK: ${plural(ev.leaks.blocks, 'block')} (${ev.leaks.bytes} B) made with new and never deleted.\n`, 'warn x');
  }
  vsState(ev.stopped ? 'STOPPED' : code === 0 ? 'READY' : 'CRASHED', code === 0 || ev.stopped ? '' : 'bad');
}
async function vsStop(quiet = false) {
  const p = VS.prog;
  if (!p) return;
  await vsApi('POST', `/api/cpp/run/${p.id}/stop`);
  if (quiet) {
    p.es?.close();
    VS.prog = null;
    vsInput(false);
    $('#vsStop').hidden = true;
  }
}
// only builds: the errors, without running anything
async function vsBuild() {
  if (VS.busy) return;
  vsInit();
  VS.busy = true;
  clearTimeout(VS.liveT);
  await vsSave();
  vsState('BUILDING…', 'work');
  const r = await vsApi('POST', '/api/cpp/test', { code: VS.ed.value, name: VS.file?.name, cases: [] });
  VS.busy = false;
  if (vsBuildResult(r, r.diags?.length ? `BUILD SUCCEEDED // ${plural(r.diags.length, 'WARNING')}` : 'BUILD SUCCEEDED')) {
    if (r.diags.length) vsPanel('err');
  }
}
$('#vsRun').addEventListener('click', vsRun);
$('#vsStop').addEventListener('click', () => vsStop());
$('#vsBuild').addEventListener('click', vsBuild);
// Visual Studio's keys: Ctrl+F5 (and F5) run, Shift+F5 stops, Ctrl+Shift+B builds
document.addEventListener('keydown', (e) => {
  if (view !== 'vs' || !$('#askDlg').hidden || $('.dlg.pop')) return;
  if (e.key === 'F5' && e.shiftKey) { e.preventDefault(); vsStop(); }
  else if (e.key === 'F5') { e.preventDefault(); vsRun(); }
  else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'B' || e.key === 'b')) { e.preventDefault(); vsBuild(); }
  else if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); vsSave(); }
});

// ---- the borders between the parts can be dragged ----
function vsSizes(w) {
  $('#vsBody').style.setProperty('--vs-side', `${w.files || 230}px`);
  // a third of the screen for the panel, until you drag it yourself
  $('#vsBody').style.setProperty('--vs-con', w.panel ? `${w.panel}px` : 'clamp(190px, 34%, 340px)');
}
function vsGrips() {
  const drag = (grip, fn) => grip.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const box = $('#vsBody').getBoundingClientRect();
    grip.classList.add('on');
    const move = (ev) => fn(ev, box);
    const up = () => {
      grip.classList.remove('on');
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      saveProfile({ vsW: { ...(profile.vsW || {}) } });
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  });
  drag($('#vsGripSide'), (e, box) => {
    const w = Math.round(clamp(e.clientX - box.left, 150, box.width - 320));
    profile.vsW = { ...(profile.vsW || {}), files: w };
    vsSizes(profile.vsW);
  });
  drag($('#vsGripCon'), (e, box) => {
    const h = Math.round(clamp(box.bottom - e.clientY, 70, box.height - 120));
    profile.vsW = { ...(profile.vsW || {}), panel: h };
    vsSizes(profile.vsW);
  });
}

async function vsShow() {
  vsInit();
  if (!VS.files.length) await vsLoadFiles();
  // a level you were just reading in the guide, otherwise whatever was open (last time)
  if (exOn()) {
    await exRoom();
    if (view !== 'vs') return; // it's finished and waits to be graded, that's on the guide's side
  } else if (P1.want) await p1Code(P1.want);
  else if (!VS.file && profile.vsKind === 'course' && profile.p1?.last) await p1Code(profile.p1.last);
  if (!VS.file) await vsOpenFirst();
  vsSide();
  if (!VS.ready) {
    $('#vsInfo').textContent = 'LOOKING FOR THE COMPILER…';
    // the first time, Visual Studio gets set up (a few seconds), it's ready by the time you press RUN
    vsApi('GET', '/api/cpp/status').then((r) => {
      if (r.ok) {
        VS.ready = r.vs;
        $('#vsInfo').textContent = `${r.vs.toUpperCase()} // DEBUG // ${r.gcc ? 'C++14' : 'x64'}`;
        if (!$('#vsState').textContent) vsState('READY');
        vsLiveSoon(60);
      } else if (r.novs) vsNoVS(r);
      else $('#vsInfo').textContent = `COMPILER: ${String(r.why || 'ERROR').toUpperCase()}`;
    });
  }
  vsLiveSoon(60);
  setTimeout(() => VS.ed.focus(), 50);
}
document.addEventListener('view', (e) => {
  document.documentElement.classList.toggle('wide', e.detail === 'vs');
  vsMenu(false);
  if (e.detail === 'vs') vsShow();
  else vsSave();
});
window.addEventListener('beforeunload', () => {
  if (VS.prog) navigator.sendBeacon?.(`/api/cpp/run/${VS.prog.id}/stop`);
});
