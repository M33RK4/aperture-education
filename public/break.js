// the little window that says a study break is nearly over, on top of whatever else you're doing (main.js, studyPop).
// the main window does the locking, this one only counts down
const $ = (s) => document.querySelector(s);
const api = window.aperture;
let end = 0, shown = Date.now();

function draw() {
  if (!end) return;
  const left = Math.max(0, end - Date.now()), s = Math.ceil(left / 1000);
  $('#bkLeft').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  document.body.classList.toggle('last', left <= 60000);
  // a first warning gets out of the way by itself. the last minute stays
  if (left > 62000 && Date.now() - shown > 25000) api.study('break-hide');
}
async function load() {
  const [s, p] = await Promise.all([api.study('state').catch(() => null), api.getProfile().catch(() => null)]);
  end = s?.brk?.end || 0;
  document.documentElement.classList.toggle('blue', p?.theme === 'blue');
  document.documentElement.classList.toggle('pink', p?.theme === 'pink');
  document.documentElement.classList.toggle('lightfx', !!p?.lightFx);
  document.documentElement.classList.toggle('keep-blink', !!p?.fxKeep?.blink);
  draw();
}
// shown again for the last minute after hiding
document.addEventListener('visibilitychange', () => { if (!document.hidden) { shown = Date.now(); load(); } });
$('#bkNow').addEventListener('click', () => api.study('break-end'));
$('#bkHide').addEventListener('click', () => api.study('break-hide'));
setInterval(draw, 250);
load();
