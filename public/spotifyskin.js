// ===== the SPOTIFY tab in the app's own colours =====
// Spotify's page gets the screen's colour, the app's typewriter font and square corners laid over it. it's only a coat
// of paint: logging in, playing and everything else is Spotify's own page, untouched.
// it doesn't break when Spotify changes its page, because it hardly names anything on it: Spotify paints its whole page
// from a short list of colour names (background-base, text-base, essential-bright-accent...), and the skin only gives
// those names new colours. if Spotify ever renames them, the page simply shows in Spotify's own colours again
// (nothing breaks, nothing stops working) until the names here are updated.
// spotify.js isn't changed for this: the skin notices the Spotify window appearing in the SPOTIFY tab by itself.
(() => {
  const body = document.getElementById('spBody');
  if (!body) return;

  // the empty panel behind it, while Spotify loads, takes the screen's colour too instead of Spotify's grey
  const st = document.createElement('style');
  st.textContent = '.spbody { background: var(--bg); }';
  document.head.appendChild(st);

  function skinCSS() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue('--' + n).trim();
    const rgb = v('rgb'), on = v('on'), bg = v('bg'), hi = v('amber-hi'), main = v('amber'), cream = v('cream');
    const a = (o) => `rgba(${rgb}, ${o})`;
    const font = "Consolas, 'Lucida Console', monospace";
    // the colours of a normal stretch of Spotify's page
    const base = `
      --background-base: ${bg}; --background-highlight: ${v('panel5')}; --background-press: ${v('deeper')};
      --background-elevated-base: ${v('panel')}; --background-elevated-highlight: ${v('panel5')}; --background-elevated-press: ${v('deeper')};
      --background-tinted-base: ${a(0.1)}; --background-tinted-highlight: ${a(0.16)}; --background-tinted-press: ${a(0.24)};
      --text-base: ${hi}; --text-subdued: ${a(0.75)}; --text-bright-accent: ${main};
      --text-negative: ${v('red')}; --text-announcement: ${v('blue')}; --text-warning: ${v('word')}; --text-positive: ${main};
      --essential-base: ${hi}; --essential-subdued: ${v('amber-dim')}; --essential-bright-accent: ${main};
      --essential-negative: ${v('red')}; --essential-announcement: ${v('blue')}; --essential-warning: ${v('word')}; --essential-positive: ${main};
      --decorative-base: ${hi}; --decorative-subdued: ${a(0.18)};
      --background-noise: none;`;
    return `
:root, .encore-dark-theme, .encore-dark-theme .encore-base-set, .encore-dark-theme .encore-muted-accent-set {${base.replace(/;/g, ' !important;')}
  --encore-title-font-stack: ${font} !important; --encore-body-font-stack: ${font} !important; --encore-variable-font-stack: ${font} !important;
}
/* the green buttons (play, sign up) become the screen's colour, with dark writing on them like the app's own buttons */
.encore-dark-theme .encore-bright-accent-set, .encore-bright-accent-set {
  --background-base: ${main} !important; --background-highlight: ${hi} !important; --background-press: ${v('amber-dim')} !important;
  --background-elevated-base: ${hi} !important; --background-elevated-highlight: ${hi} !important; --background-elevated-press: ${v('amber-dim')} !important;
  --background-tinted-base: ${main} !important; --background-tinted-highlight: ${hi} !important; --background-tinted-press: ${v('amber-dim')} !important;
  --text-base: ${on} !important; --text-subdued: ${on} !important; --text-bright-accent: ${on} !important;
  --essential-base: ${on} !important; --essential-subdued: ${on} !important; --essential-bright-accent: ${on} !important;
  --decorative-base: ${on} !important; --decorative-subdued: ${v('amber-dim')} !important;
}
/* Spotify's white buttons and white pop-ups become cream with dark writing */
.encore-dark-theme .encore-inverted-light-set, .encore-inverted-light-set, .encore-dark-theme .encore-inverted-set {
  --background-base: ${cream} !important; --background-highlight: ${hi} !important; --background-press: ${main} !important;
  --background-elevated-base: ${hi} !important; --background-elevated-highlight: ${hi} !important; --background-elevated-press: ${main} !important;
  --background-tinted-base: ${cream} !important; --background-tinted-highlight: ${hi} !important; --background-tinted-press: ${main} !important;
  --text-base: ${on} !important; --text-subdued: ${v('on-dim')} !important; --text-bright-accent: ${on} !important;
  --essential-base: ${on} !important; --essential-subdued: ${v('on-dim')} !important; --essential-bright-accent: ${on} !important;
  --decorative-base: ${on} !important; --decorative-subdued: ${v('amber-dim')} !important;
}
/* the black behind the panels, and the typewriter font even where Spotify names its font directly */
html, body, #main, [data-testid="root"] { background-color: ${v('deeper')} !important; }
body, button, input, textarea, select, h1, h2, h3, h4, h5, h6, p, span, a, div { font-family: ${font} !important; }
/* square corners, like everything in the app */
*, *::before, *::after { border-radius: 0 !important; }
/* thin scrollbars in the screen's colour */
::-webkit-scrollbar { width: 8px; height: 8px; background: transparent; }
::-webkit-scrollbar-thumb { background: ${a(0.35)}; }
::-webkit-scrollbar-thumb:hover { background: ${a(0.6)}; }
.os-scrollbar-handle { background: ${a(0.35)} !important; }
.os-scrollbar-handle:hover { background: ${a(0.6)} !important; }
/* selected text and the keyboard focus ring */
::selection { background: ${a(0.35)}; color: ${hi}; }
:focus-visible { outline-color: ${main} !important; }
${document.body.classList.contains('truecolor') ? '' : `/* the picture tint option: covers in the screen's colour, like the app's own covers */
img { filter: ${v('tint')}; }`}`;
  }

  // ---- the part that keeps up with Spotify by itself ----
  // most of Spotify's colours aren't named, they're written straight into its style files (#000 behind the panels,
  // #b3b3b3 for grey writing, #1ed760 for its green). so every time its page loads, this reads the style files Spotify
  // is using right now, picks out every rule with one of its greys or greens, and lays the same rule over it in the
  // screen's colours. when Spotify changes its page, the skin reads the new files and follows: nothing to update by hand.
  // greys go dark to light along the screen's colours (black -> the darkest panel, white -> the brightest writing),
  // Spotify's greens become the screen's main colour, and every other colour (album art, the blue dot) stays as it is
  const hex = (h) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const mix = (p, q, t) => p.map((x, i) => Math.round(x + (q[i] - x) * t));
  function palette() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => hex(cs.getPropertyValue('--' + n).trim());
    return {
      // Spotify's grey (0 = black, 255 = white) -> the colour it becomes
      grey: [[0, v('deeper')], [18, v('bg')], [31, v('panel5')], [42, mix(v('panel5'), v('panel4'), 0.5)], [62, v('panel4')],
        [124, v('amber-dim')], [179, v('amber')], [255, v('amber-hi')]],
      green: [v('amber-dim'), v('amber'), v('amber-hi')],
    };
  }
  // this one runs inside Spotify's page (it's turned into text and sent there), so it can't use anything from out here
  function recolour(pal) {
    const S = window.__apSkin || (window.__apSkin = { done: new Set(), rules: [], out: new CSSStyleSheet(), busy: null });
    S.pal = pal;
    if (!document.adoptedStyleSheets.includes(S.out)) document.adoptedStyleSheets = [...document.adoptedStyleSheets, S.out];
    const COL = /rgba?\([^)]*\)|#[0-9a-f]{3,8}\b/gi;
    const lerp = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
    function map(c) {
      let r, g, b, a = 1;
      if (c[0] === '#') {
        let h = c.slice(1);
        if (h.length <= 4) h = [...h].map((x) => x + x).join('');
        if (h.length !== 6 && h.length !== 8) return c;
        [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
        if (h.length === 8) a = parseInt(h.slice(6), 16) / 255;
      } else {
        const n = c.match(/[\d.]+%?/g);
        if (!n || n.length < 3 || n.some((x) => x.endsWith('%'))) return c;
        [r, g, b] = n.slice(0, 3).map(Number);
        if (n[3] !== undefined) a = Number(n[3]);
      }
      const hi = Math.max(r, g, b), lo = Math.min(r, g, b);
      let to;
      if (hi - lo <= 12) { // a grey
        const y = (r + g + b) / 3, G = S.pal.grey;
        let i = 0;
        while (i < G.length - 2 && y > G[i + 1][0]) i++;
        to = lerp(G[i][1], G[i + 1][1], Math.min(1, Math.max(0, (y - G[i][0]) / (G[i + 1][0] - G[i][0]))));
      } else if (g === hi && g - r > 60 && g - b > 40 && r < 120) { // Spotify's green, light or dark
        const l = (hi + lo) / 510, [d, m, h] = S.pal.green;
        to = l < 0.45 ? lerp(d, m, Math.max(0, (l - 0.3) / 0.15)) : l <= 0.52 ? m : lerp(m, h, Math.min(1, (l - 0.52) / 0.08));
      } else return c;
      return a >= 1 ? `rgb(${to.join(',')})` : `rgba(${to.join(',')},${+a.toFixed(3)})`;
    }
    // pick out, once per style file, the rules that hold a Spotify grey or green
    function collect(list, wrap) {
      for (const rule of list) {
        if (rule.selectorText !== undefined && rule.style) {
          const d = [];
          for (let i = 0; i < rule.style.length; i++) {
            const p = rule.style[i], val = rule.style.getPropertyValue(p);
            if (!val.includes('url(') && COL.test(val)) d.push([p, val, rule.style.getPropertyPriority(p)]);
            COL.lastIndex = 0;
          }
          if (d.length) S.rules.push({ wrap, sel: rule.selectorText, d });
        } else if (rule.cssRules && !(rule instanceof CSSKeyframesRule)) {
          collect(rule.cssRules, [...wrap, rule.cssText.slice(0, rule.cssText.indexOf('{'))]);
        }
      }
    }
    function build() {
      const out = S.rules.map(({ wrap, sel, d }) => {
        const body = d.map(([p, val, pr]) => `${p}:${val.replace(COL, map)}${pr ? ' !important' : ''}`).join(';');
        return wrap.reduce((inner, w) => `${w}{${inner}}`, `${sel}{${body}}`);
      });
      try { S.out.replaceSync(out.join('\n')); } catch {}
    }
    async function scan(force) {
      const jobs = [], before = S.rules.length;
      for (const sh of document.styleSheets) {
        const id = sh.href || sh.ownerNode;
        if (S.done.has(id)) continue;
        S.done.add(id);
        let rules = null;
        try { rules = sh.cssRules; } catch {}
        if (rules) collect(rules, []);
        else if (sh.href) {
          jobs.push(fetch(sh.href).then((r) => r.text()).then((t) => {
            const tmp = new CSSStyleSheet();
            tmp.replaceSync(t.replace(/@import[^;]+;/g, ''));
            collect(tmp.cssRules, []);
          }).catch(() => S.done.delete(id)));
        }
      }
      await Promise.all(jobs);
      if (force || S.rules.length !== before) build();
    }
    // Spotify loads more style files as you go to other pages: those get read too
    if (!S.watching) {
      S.watching = true;
      let t = 0;
      new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 250); }).observe(document.head, { childList: true });
      document.addEventListener('load', (e) => { if (e.target.tagName === 'LINK') scan(); }, true);
    }
    return scan(true).then(() => S.rules.length);
  }

  // every Spotify window the tab opens gets the skin, again after every reload, and a new one when the theme changes
  const skins = new Map(); // webview -> the key of the skin it carries
  async function paint(wv) {
    try {
      wv.executeJavaScript(`(${recolour})(${JSON.stringify(palette())})`).catch(() => {});
      const old = skins.get(wv);
      const key = await wv.insertCSS(skinCSS());
      skins.set(wv, key);
      if (old) wv.removeInsertedCSS(old).catch(() => {});
    } catch { /* the window was closed meanwhile */ }
  }
  function watch(wv) {
    if (skins.has(wv)) return;
    skins.set(wv, null);
    // a reload throws the old skin away, so it goes on again every time a page is ready
    wv.addEventListener('dom-ready', () => { skins.set(wv, null); paint(wv); });
  }
  new MutationObserver(() => {
    body.querySelectorAll('webview').forEach(watch);
    for (const wv of skins.keys()) if (!wv.isConnected) skins.delete(wv);
  }).observe(body, { childList: true });
  // a new screen colour, or the picture tint switched on or off: repaint
  const repaint = () => { for (const wv of skins.keys()) if (wv.isConnected) paint(wv); };
  document.addEventListener('theme', repaint);
  let tc = document.body.classList.contains('truecolor');
  new MutationObserver(() => {
    if (tc === document.body.classList.contains('truecolor')) return;
    tc = !tc;
    repaint();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
