// ===== WHAT'S NEW: once after every update, a window with what changed =====
// it shows up by itself the first time the app opens on a new version, and never again until the next one.
// options (WINDOW > WHAT'S NEW) brings it back any time. profile.newsSeen is the version it was last shown for.
// someone who's only just installed the app doesn't get it: there's nothing new to them yet
// this list gets written again for every update. 'colours' and 'spotify' after a text add the colour buttons or the
// Spotify steps under it
const NEWS = {
  items: [
    ['CHERRY BLOSSOM', 'A new screen colour: a cherry tree in bloom behind everything, flowers opening and petals falling. Pick it right here, or any time in ⚙ OPTIONS > LOOK.', 'colours'],
    ['SPOTIFY IN YOUR COLOURS', 'The SPOTIFY tab takes on the screen colour now, with the typewriter font and square corners, and changes along with it. To switch Spotify on:', 'spotify'],
    ['OPTIMIZATION IS ONE LIST', 'The FULL and LIGHT buttons are gone. What you tick keeps moving, everything else gets cut. The cherry blossoms are on the list too: they\'re as much work for your PC as the heaviest things there.'],
  ],
  spotify: [
    'Open <b>⚙ OPTIONS</b> at the bottom of the side menu and go to <b>MUSIC</b>.',
    'At <b>SPOTIFY TAB</b>, click <b>[ SHOW IT ]</b>.',
    '<b>SPOTIFY</b> shows up in the side menu, in place of the music player here (that comes back when you hide Spotify). Click it and log in with your Spotify account. It gets the whole window, <b>[ ☰ MENU ]</b> at the top brings the side menu back.',
  ],
  // the button at the bottom: what it says, and where it takes you
  go: ['TAKE ME TO OPTIMIZATION', () => {
    showView('opts');
    optsOpen('light');
    const row = $('#optKeep').closest('.opt');
    row.classList.add('flash');
    setTimeout(() => row.classList.remove('flash'), 2400);
  }],
};
const newsVersion = () => APP_VERSION.split('.').slice(0, 2).join('.');

function newsShow() {
  $('.dlg.pop')?.remove();
  const item = ([title, text, extra]) => `<div class="nwitem"><div class="nwh">&gt; ${esc(title)}</div><div class="nwt">${esc(text)}</div>${
    extra === 'colours' ? `<div class="nwcol">${Object.keys(THEMES).map((k) => `<button class="cmd nwsw" data-theme="${k}" style="--sw:${THEMES[k].main}"><i></i>${k === 'sakura' ? 'CHERRY BLOSSOM' : k.toUpperCase()}</button>`).join('')}</div>` : ''}${
    extra === 'spotify' ? `<ol class="nwsteps">${NEWS.spotify.map((s) => `<li>${s}</li>`).join('')}</ol>
      <div class="nwnote">The first time, the app fetches Widevine, the copy protection Spotify's music uses. That takes a few seconds and needs the internet.</div>` : ''}</div>`;
  screen.insertAdjacentHTML('beforeend', `<div class="dlg pop newsdlg" id="newsDlg"><div class="dlgbox xwide"><div class="t">APERTURE EDUCATION ${esc(newsVersion())} // WHAT'S NEW<button class="cmd" id="newsX">[ X ]</button></div>
    <div class="b">${NEWS.items.map(item).join('')}
      <div class="act"><button class="cmd" id="newsGo">[ ${esc(NEWS.go[0])} ]</button><button class="cmd hot" id="newsOk">[ GOT IT ]</button></div></div></div></div>`);
  const dlg = $('#newsDlg');
  dlg.querySelector('.nwcol')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    saveProfile({ theme: b.dataset.theme });
    applyLayout();
    sendMini();
  });
  $('#newsOk').addEventListener('click', () => dlg.remove());
  $('#newsX').addEventListener('click', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.remove(); });
  $('#newsGo').addEventListener('click', () => {
    dlg.remove();
    NEWS.go[1]();
  });
  applyTheme(); // the colour buttons show which one is on
}
// at start-up, after the boot screen
function newsCheck() {
  if (!APP_VERSION || profile.newsSeen === APP_VERSION) return;
  const fresh = !profile.username && !profile.newsSeen; // a first install
  saveProfile({ newsSeen: APP_VERSION });
  if (!fresh) newsShow();
}
$('#optNews').addEventListener('click', newsShow);
