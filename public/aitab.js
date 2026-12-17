// ===== the AI tab (study mode): Claude, ChatGPT or Gemini, whichever you like =====
// each one is its website in its own little browser with its own storage, so you sign in once and it remembers you.
// switching between them keeps each one where it was. links to other sites don't open while you're studying (main.js
// blocks them). PROGRAMMING 1's ASK AI button (course.js) brings its question here
const AIS = {
  claude: { name: 'CLAUDE', home: 'https://claude.ai/new', part: 'persist:claude' },
  chatgpt: { name: 'CHATGPT', home: 'https://chatgpt.com/', part: 'persist:chatgpt' },
  gemini: { name: 'GEMINI', home: 'https://gemini.google.com/app', part: 'persist:gemini' },
};
const AI = { pick: 'claude', views: {} }; // views: { claude: { wv, loaded } }
const aiPick = () => (AIS[profile.aiPick] ? profile.aiPick : 'claude');

function aiStatus(txt, retry = false) {
  const s = $('#aiStatus');
  s.hidden = !txt;
  s.innerHTML = txt ? `<div>${esc(txt)}<span class="cursor">_</span></div>${retry ? '<button class="cmd bx" id="aiRetry">[ TRY AGAIN ]</button>' : ''}` : '';
  $('#aiRetry')?.addEventListener('click', () => {
    const v = AI.views[AI.pick];
    aiStatus(`> RECONNECTING TO ${AIS[AI.pick].name}`);
    v?.wv.loadURL(AIS[AI.pick].home);
  });
}
function aiOpen(id) {
  if (!desktop) {
    $('#aiBody').innerHTML = `<div class="clmsg">&gt; THE AI TAB ONLY WORKS IN THE DESKTOP APP.<br><br>Claude, ChatGPT and Gemini don't allow themselves to be shown inside a web page, the app gives each one a window of its own.</div>`;
    return null;
  }
  if (AI.views[id]) return AI.views[id];
  const a = AIS[id];
  const v = { wv: document.createElement('webview'), loaded: false, failed: false };
  const wv = v.wv;
  wv.className = 'clwv';
  wv.setAttribute('partition', a.part);
  wv.setAttribute('allowpopups', '');
  wv.setAttribute('src', a.home);
  const mine = () => AI.pick === id;
  wv.addEventListener('did-start-loading', () => { if (!v.loaded && mine()) aiStatus(`> ESTABLISHING UPLINK TO ${a.name}`); });
  wv.addEventListener('did-stop-loading', () => {
    v.loaded = true;
    if (mine() && !v.failed) aiStatus('');
    v.failed = false;
    v.onLoad?.();
    v.onLoad = null;
  });
  wv.addEventListener('did-fail-load', (e) => {
    // -3 is a load that got replaced by another one, not a real failure
    if (e.errorCode === -3 || !e.isMainFrame) return;
    v.failed = true;
    if (mine()) aiStatus(`> UPLINK FAILED (${e.errorDescription || e.errorCode}). CHECK THE INTERNET.`, true);
  });
  $('#aiBody').appendChild(wv);
  AI.views[id] = v;
  return v;
}
// shows the one you picked, the others stay loaded behind it
function aiShow(id) {
  AI.pick = id;
  $$('[data-ai]').forEach((b) => b.classList.toggle('on', b.dataset.ai === id));
  $('#aiTitle').textContent = `APERTURE EDUCATION // AI // ${AIS[id].name}`;
  const v = aiOpen(id);
  for (const [k, o] of Object.entries(AI.views)) o.wv.classList.toggle('off', k !== id);
  if (v) aiStatus(v.loaded ? '' : `> ESTABLISHING UPLINK TO ${AIS[id].name}`);
  setTimeout(() => v?.wv.focus(), 50);
  return v;
}
$$('[data-ai]').forEach((b) => b.addEventListener('click', () => {
  saveProfile({ aiPick: b.dataset.ai });
  aiShow(b.dataset.ai);
}));
const aiCur = () => AI.views[AI.pick]?.wv;
$('#aiBack').addEventListener('click', () => { if (aiCur()?.canGoBack()) aiCur().goBack(); });
$('#aiNew').addEventListener('click', () => aiCur()?.loadURL(AIS[AI.pick].home));
$('#aiReload').addEventListener('click', () => aiCur()?.reload());

// a question from the course: it's copied, the chosen AI comes up, and it gets pasted into its chat box (if the page
// has its box ready, otherwise Ctrl+V does it)
async function aiAsk(text) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.appendChild(t);
    t.select();
    copied = document.execCommand('copy');
    t.remove();
  }
  showView('ai');
  const v = AI.views[AI.pick];
  const bs = profile.p1Lang !== 'en';
  if (!copied) return toast(bs ? '> PITANJE NIJE KOPIRANO. KOPIRAJ GA IZ LEKCIJE.' : "> COULDN'T COPY THE QUESTION. COPY IT FROM THE LESSON.");
  toast(bs ? '> PITANJE JE KOPIRANO. AKO NIJE U CHATU, ZALIJEPI GA SA CTRL+V.' : "> QUESTION COPIED. IF IT ISN'T IN THE CHAT, PASTE IT WITH CTRL+V.");
  if (!v) return;
  const paste = () => setTimeout(() => {
    v.wv.focus();
    v.wv.paste();
  }, 700);
  if (v.loaded) paste();
  else v.onLoad = paste;
}

// the scanlines make long text hard to read, so they go away on this screen
// (the same for the code and the lessons)
document.addEventListener('view', (e) => {
  document.documentElement.classList.toggle('noscan', ['ai', 'vs', 'course', 'spotify'].includes(e.detail));
  if (e.detail === 'ai') aiShow(aiPick());
});
