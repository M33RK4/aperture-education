// ===== CHERRY BLOSSOM: the tree, the faint branches and the petals in the wind (only in that screen colour, html.sakura) =====
// half a cherry tree grows in from the right edge, faint branches reach in from the left, a few flowers keep opening
// and closing, and petals blow off the tree and drift left across the screen. it all sits behind the panels apart
// from the petals. it gets built the first time the cherry blossom colour is on (html.sakura), never in the others.
// LIGHT mode stops it (sakura.css), unless CHERRY BLOSSOMS is ticked in its list (options.js, FX)
(() => {
  // the same "random" tree every time: a seeded generator, so the drawing never jumps about between starts
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const PINKS = ['#ffd3e4', '#f7b6cf', '#ffe6ef', '#f29bbf', '#fbc3d8'];
  const f1 = (n) => Math.round(n * 10) / 10;

  // one branch and everything growing out of it. ang is the direction (up is -90°), w its thickness
  function grow(rnd, out, x, y, ang, len, w, depth) {
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    // a little bend, so no branch is a ruler line
    const bend = (rnd() - 0.5) * len * 0.35;
    const cx = (x + ex) / 2 + Math.cos(ang + Math.PI / 2) * bend, cy = (y + ey) / 2 + Math.sin(ang + Math.PI / 2) * bend;
    out.branches.push(`<path d="M${f1(x)} ${f1(y)}Q${f1(cx)} ${f1(cy)} ${f1(ex)} ${f1(ey)}" stroke-width="${f1(w)}"/>`);
    // the thinner branches carry blossoms along them, the tips carry a whole cluster
    if (w < 6 && rnd() < 0.5) out.spots.push([(x + ex) / 2, (y + ey) / 2, 0.5]);
    if (depth === 0 || w < 1.6) { out.spots.push([ex, ey, 1]); return; }
    const kids = rnd() < 0.2 ? 3 : 2;
    for (let i = 0; i < kids; i++) {
      // spread out to both sides, and lean up and towards the middle of the screen (left) like a tree reaching for light
      const spread = (i / (kids - 1 || 1) - 0.5) * (0.9 + rnd() * 0.5);
      const pull = -0.12 + (rnd() - 0.5) * 0.25;
      grow(rnd, out, ex, ey, ang + spread + pull, len * (0.68 + rnd() * 0.14), w * (0.58 + rnd() * 0.1), depth - 1);
    }
  }

  // a cluster of blossoms around a spot: a soft cloud underneath, flowers on top. some of the flowers open and close
  function bloom(rnd, out, [x, y, size], faint) {
    const clouds = Math.round(size + rnd() * 0.6);
    for (let i = 0; i < clouds; i++) {
      const r = (14 + rnd() * 20) * size;
      out.clouds.push(`<circle cx="${f1(x + (rnd() - 0.5) * 50 * size)}" cy="${f1(y + (rnd() - 0.5) * 36 * size)}" r="${f1(r)}" fill="${PINKS[i % PINKS.length]}" opacity="${f1(0.07 + rnd() * 0.09)}"/>`);
    }
    const flowers = Math.round((faint ? 3 : 4) * size + rnd() * 2);
    for (let i = 0; i < flowers; i++) {
      const fx = x + (rnd() - 0.5) * 70 * size, fy = y + (rnd() - 0.5) * 50 * size;
      const s = (0.45 + rnd() * 0.5) * (faint ? 0.8 : 1);
      const open = !faint && out.opening < 14 && rnd() < 0.18;
      if (open) out.opening++;
      // the turning and size go on the outside, so the opening (a css transform) can't undo them
      const anim = open ? ` class="sk-open" style="--ad:${f1(9 + rnd() * 8)}s;--adl:-${f1(rnd() * 16)}s"` : '';
      out.flowers.push(`<g transform="translate(${f1(fx)} ${f1(fy)}) rotate(${Math.round(rnd() * 72)}) scale(${f1(s)})"><use href="#skFl" fill="${PINKS[Math.floor(rnd() * PINKS.length)]}" opacity="${f1(0.45 + rnd() * 0.4)}"${anim}/></g>`);
    }
  }

  // one five-petal flower, each petal with the little notch at its tip that cherry blossoms have
  const PETAL = 'M0 0C-5.5-3-6-9.5-1.8-12L0-10.4 1.8-12C6-9.5 5.5-3 0 0Z';
  const FLOWER = `<g id="skFl">${[0, 72, 144, 216, 288].map((a) => `<path d="${PETAL}" transform="rotate(${a})"/>`).join('')}`
    + '<circle r="2.2" fill="#c94f80"/><circle r="1" fill="#ffe6a8"/></g>';

  function drawTree(seed, view, start, faint) {
    const rnd = seeded(seed);
    const out = { branches: [], spots: [], clouds: [], flowers: [], opening: 0 };
    grow(rnd, out, ...start);
    out.spots.forEach((s) => bloom(rnd, out, s, faint));
    return `<svg class="sk-tree" viewBox="${view}" preserveAspectRatio="${faint ? 'xMinYMin' : 'xMaxYMax'} meet">`
      // the flower is defined once, in the big tree (the first one on the page), and the others use it too
      + `${faint ? '' : `<defs>${FLOWER}</defs>`}<g class="sk-sway" style="--ad:${faint ? 11 : 9}s;--adl:0s">`
      + `<g class="sk-wood">${out.branches.join('')}</g><g>${out.clouds.join('')}</g><g>${out.flowers.join('')}</g></g></svg>`;
  }

  // petals: each one falls with its own speed, start and wind, and flutters as it goes
  function petals(n) {
    const rnd = seeded(7);
    let html = '';
    for (let i = 0; i < n; i++) {
      // most come off the tree on the right, a few from higher up out of sight
      const x = 40 + rnd() * 62, y = -8 + rnd() * 45;
      const dur = 11 + rnd() * 9;
      html += `<div class="sk-petal" style="left:${f1(x)}vw;top:${f1(y)}vh;--dx:-${Math.round(35 + rnd() * 40)}vw;--ad:${f1(dur)}s;--adl:-${f1(rnd() * dur)}s;--s:${f1(0.7 + rnd() * 0.6)}">`
        + `<i style="--ad:${f1(1.6 + rnd() * 1.8)}s;--adl:-${f1(rnd() * 3)}s;--r0:${Math.round(rnd() * 360)}deg"></i></div>`;
    }
    return html;
  }

  let built = false;
  function build() {
    if (built || !document.documentElement.classList.contains('sakura')) return;
    const screen = document.getElementById('screen');
    if (!screen) return;
    built = true;
    const layer = document.createElement('div');
    layer.className = 'sk-layer';
    layer.id = 'skTree';
    layer.setAttribute('aria-hidden', 'true');
    // right: half a tree, its trunk coming in from below the right edge. left: faint branches from the top corner
    layer.innerHTML = `<div class="sk-right">${drawTree(11, '0 0 700 1000', [760, 1040, -Math.PI / 2 - 0.5, 270, 44, 5], false)}</div>`
      + `<div class="sk-left">${drawTree(5, '0 0 520 420', [-30, 30, 0.32, 150, 13, 4], true)}</div>`
      + `<div class="sk-left2">${drawTree(23, '0 0 420 300', [-30, 260, -0.35, 120, 9, 3], true)}</div>`;
    const wind = document.createElement('div');
    wind.className = 'sk-layer sk-wind';
    wind.setAttribute('aria-hidden', 'true');
    wind.innerHTML = petals(18);
    // behind the panels, just over the background. the petals go over the panels
    const frame = screen.querySelector('.frame');
    screen.insertBefore(layer, frame ? frame.nextSibling : screen.firstChild);
    screen.appendChild(wind);
  }
  document.addEventListener('theme', build);
  build();
})();
