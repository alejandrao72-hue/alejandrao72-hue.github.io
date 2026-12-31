/* Finding Form hero motion.
   Live DOM text and the six art tiles move from the opening collage to the resolved hero.
   Timings and geometry come from hero-motion-data.json (approved-motion-v1-retina-2x).
   Plays once per session. Reduced motion, no JS, very narrow screens and errors all keep
   the static resolved hero, which is the page's default layout. */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('ff-intro')) return;

  var wrap = document.querySelector('.hero-wrap');
  var grid = document.querySelector('.hero-grid');
  var art = document.querySelector('.hero-art img');
  if (!wrap || !grid || !art) { root.classList.remove('ff-intro'); return; }

  var T = {
    tiles: { // id: [sourceCol, sourceRow, start, settle, arcX, arcY]
      '01': [0, 0, 1.04, 2.05, 15, -28], '02': [1, 0, 1.42, 2.66, 32, -23], '03': [0, 1, 1.13, 2.27, 12, 14],
      '04': [1, 1, 0.50, 1.65, -17, -36], '05': [0, 2, 1.65, 2.95, -25, 18], '06': [1, 2, 1.40, 2.82, 26, 30]
    },
    // the actions keep one fixed place (bottom left) in every state, so the art tile that sat there moves to the right
    desktopTiles: { '01': [3, 0], '02': [2, 2], '03': [1, 1], '04': [0, 0], '05': [3, 2], '06': [1, 2] },
    mobileTiles: { '04': [0, 0], '02': [2, 1], '01': [3, 1], '03': [0, 2], '05': [2, 3], '06': [3, 3] },
    text: { name: [0.76, 1.9], role: [1.48, 2.16], statement: [1.53, 2.73], actions: [1.98, 2.92] },
    poster: [2.95, 3.25], backing: [2.65, 3.15], end: 3.3
  };
  var PLUM = '#8D307E', PAPER = '#FBF7F4';
  var drawOrder = ['02', '06', '05', '01', '03', '04'];

  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function ease(x) { return x * x * (3 - 2 * x); }
  function prog(t, a, b) { return ease(clamp((t - a) / (b - a))); }
  function mix(a, b, f) { return a + (b - a) * f; }
  function fade(t, a, b, c, d) { return prog(t, a, b) * (1 - prog(t, c, d)); }

  var els = {
    name: grid.querySelector('.hero-name'),
    role: grid.querySelector('.hero-role'),
    statement: grid.querySelector('.hero-statement')
  };
  var cta = grid.querySelector('.hero-cta');
  if (!cta) { root.classList.remove('ff-intro'); return; }
  for (var k in els) if (!els[k]) { root.classList.remove('ff-intro'); return; }

  // tile layer and guide layer, both decorative
  var layer = document.createElement('div');
  layer.className = 'ff-tiles'; layer.setAttribute('aria-hidden', 'true');
  var tiles = {};
  drawOrder.forEach(function (id) {
    var d = document.createElement('div'); d.className = 'ff-tile';
    var im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = 'assets/hero/hero-tile-' + id + '.webp';
    d.appendChild(im); layer.appendChild(d); tiles[id] = { el: d, img: im };
  });
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ff-guides'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  wrap.appendChild(layer); wrap.appendChild(svg);

  var G = null; // geometry, recomputed until the timeline starts
  function rel(r, o) { return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; }
  function clearText() { for (var k in els) { els[k].style.transform = ''; } }

  function measure() {
    clearText();
    grid.style.minHeight = '';
    var o = wrap.getBoundingClientRect();
    var g = rel(grid.getBoundingClientRect(), o);
    var mobile = innerWidth < 600;
    var A = rel(art.getBoundingClientRect(), o);
    var isMobileArt = (art.currentSrc || '').indexOf('mobile') > -1;
    // tile area: the poster widens left by 328*611/1764 of the 2x source; the mobile art is the atlas itself
    var ext = isMobileArt ? 0 : A.w * (113.6 / 724.6);
    var area = { x: A.x + ext, y: A.y, w: A.w - ext, h: A.h };
    var box = {}; for (var k in els) box[k] = rel(els[k].getBoundingClientRect(), o);
    box.cta = rel(cta.getBoundingClientRect(), o);

    var cw = g.w / 4, rows, inset, base, map, cells;
    if (!mobile) {
      // approved cell proportion, but never taller than the art the screen allows (short laptop screens)
      var ch = Math.min(cw * 222 / 328, A.h * 666 / 656 / 3); rows = [ch, ch, ch];
      inset = 22 * cw / 328; base = { name: 0.8, role: 0.87, statement: 0.88, actions: 1 };
      map = T.desktopTiles;
      cells = { name: [1, 0, 2], role: [0, 1, 1], statement: [2, 1, 2] };
    } else {
      inset = 10; base = { name: 1, role: 1, statement: 0.78, actions: 0.9 };
      map = T.mobileTiles;
      cells = { name: [1, 0, 3], role: [0, 1, 2], statement: [1, 2, 3] };
      var tileH = cw * 314 / 441;
      var actH = box.cta.h;
      rows = [
        Math.max(tileH, box.name.h + 2 * inset),
        Math.max(tileH, box.role.h + 2 * inset),
        Math.max(tileH, box.statement.h * base.statement + 2 * inset),
        Math.max(tileH, actH + 2 * inset)
      ];
    }
    var last = rows.length - 1, rowY;
    function stack() { rowY = [g.y]; for (var i = 0; i < rows.length; i++) rowY.push(rowY[i] + rows[i]); }
    stack();
    // the actions sit centered in the bottom-left cell and never move; keep them clear of the resolved statement
    var stmtBottom = box.statement.y + box.statement.h + (mobile ? 22 : 28);
    var ctaY = rowY[last] + (rows[last] - box.cta.h) / 2;
    if (ctaY < stmtBottom) {
      if (mobile) { rows[last - 1] += stmtBottom - ctaY; stack(); ctaY = rowY[last] + (rows[last] - box.cta.h) / 2; }
      else ctaY = stmtBottom;
    }
    cta.style.top = (ctaY - g.y).toFixed(1) + 'px';
    function cell(c, r, span) { return { x: g.x + c * cw, y: rowY[r], w: cw * (span || 1), h: rows[r] }; }

    var open = {};
    function place(key, R, b, s0) {
      // fit the cell, but never shrink text below 75% so it stays readable
      var s = Math.max(Math.min(s0, (R.w - 2 * inset) / b.w, (R.h - 2 * inset) / b.h), Math.min(s0, 0.75));
      open[key] = { dx: R.x + inset - b.x, dy: R.y + (R.h - b.h * s) / 2 - b.y, s: s };
    }
    ['name', 'role', 'statement'].forEach(function (k) { var c = cells[k]; place(k, cell(c[0], c[1], c[2]), box[k], base[k]); });

    var tl = {};
    Object.keys(T.tiles).forEach(function (id) {
      var src = T.tiles[id], m = map[id];
      var F = { x: area.x + src[0] * area.w / 2, y: area.y + src[1] * area.h / 3, w: area.w / 2, h: area.h / 3 };
      var C = cell(m[0], m[1], 1);
      var s0 = Math.max(C.w / F.w, C.h / F.h);
      tl[id] = { F: F, C: C, s0: s0, ix: (F.w - C.w / s0) / 2, iy: (F.h - C.h / s0) / 2 };
      var st = tiles[id].el.style;
      st.left = F.x + 'px'; st.top = F.y + 'px'; st.width = F.w + 'px'; st.height = F.h + 'px';
    });
    var openingBottom = Math.max(rowY[rowY.length - 1], ctaY + box.cta.h) - g.y;
    if (openingBottom > g.h) grid.style.minHeight = Math.ceil(openingBottom) + 'px';
    svg.setAttribute('width', o.width); svg.setAttribute('height', Math.max(o.height, openingBottom + g.y));
    G = { open: open, tl: tl, area: area, cw: cw, g: g, k: mobile ? 0.6 : cw / 328, mobile: mobile };
  }

  // guides
  function el(tag, attrs) { var e = document.createElementNS(NS, tag); for (var a in attrs) e.setAttribute(a, attrs[a]); return e; }
  function line(x1, y1, x2, y2, a, w, dash) {
    if (a <= 0) return;
    svg.appendChild(el('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: PLUM, 'stroke-width': w || 1.5, 'stroke-dasharray': dash || 'none', opacity: a }));
  }
  function marker(x, y, a) {
    var m = G.mobile ? 6 : 8;
    svg.appendChild(el('rect', { x: x - m / 2, y: y - m / 2, width: m, height: m, fill: PAPER, stroke: PLUM, 'stroke-width': 1.5, opacity: a }));
  }
  function boxGuide(r, a) {
    if (a <= 0) return;
    svg.appendChild(el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: 'none', stroke: PLUM, 'stroke-width': 1.5, opacity: a }));
    marker(r.x, r.y, a); marker(r.x + r.w, r.y, a); marker(r.x, r.y + r.h, a); marker(r.x + r.w, r.y + r.h, a);
  }
  function measureLabel(x1, y, x2, label, a) {
    if (a <= 0 || x2 - x1 < 10) return;
    line(x1, y, x2, y, a, 1.4);
    line(x1, y, x1 + 5, y - 3.5, a, 1.4); line(x1, y, x1 + 5, y + 3.5, a, 1.4);
    line(x2, y, x2 - 5, y - 3.5, a, 1.4); line(x2, y, x2 - 5, y + 3.5, a, 1.4);
    var fs = G.mobile ? 11 : 13, w = label.length * fs * 0.6 + 10, cx = (x1 + x2) / 2;
    svg.appendChild(el('rect', { x: cx - w / 2, y: y - fs - 9, width: w, height: fs + 5, fill: PAPER, opacity: a }));
    var tx = el('text', { x: cx, y: y - 8, fill: PLUM, 'font-size': fs, 'font-family': 'Schibsted Grotesk, Helvetica, Arial, sans-serif', 'font-weight': 600, 'text-anchor': 'middle', opacity: a });
    tx.textContent = label; svg.appendChild(tx);
  }

  function tileRect(id, t) {
    var d = G.tl[id], src = T.tiles[id], v = prog(t, src[2], src[3]), wave = Math.sin(Math.PI * v), k = G.k;
    var s = mix(d.s0, 1, v), ix = mix(d.ix, 0, v), iy = mix(d.iy, 0, v);
    var x = mix(d.C.x, d.F.x, v) + src[4] * k * wave, y = mix(d.C.y, d.F.y, v) + src[5] * k * wave;
    return { x: x, y: y, w: (d.F.w - 2 * ix) * s, h: (d.F.h - 2 * iy) * s, s: s, ix: ix, iy: iy, v: v };
  }

  function render(t, guides) {
    // text: from its opening cell back to its own place in the layout
    var tw = { name: T.text.name, role: T.text.role, statement: T.text.statement };
    // on narrow screens tiles cross the statement row, so the paper backing would read as stray bars
    var back = G.mobile ? 0 : 1 - prog(t, T.backing[0], T.backing[1]);
    for (var k in els) {
      var o = G.open[k], v = prog(t, tw[k][0], tw[k][1]);
      var s = mix(o.s, 1, v);
      els[k].style.transform = 'translate(' + (o.dx * (1 - v)).toFixed(2) + 'px,' + (o.dy * (1 - v)).toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
      els[k].style.setProperty('--ff-back', back.toFixed(3));
    }
    // tiles
    Object.keys(G.tl).forEach(function (id) {
      var r = tileRect(id, t), d = G.tl[id], st = tiles[id].el.style;
      var tx = r.x - d.F.x - r.ix * r.s, ty = r.y - d.F.y - r.iy * r.s;
      var gap = mix(1.2, -0.25, r.v);
      st.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + r.s.toFixed(4) + ')';
      st.clipPath = 'inset(' + (r.iy + gap / 2 / r.s).toFixed(2) + 'px ' + (r.ix + gap / 2 / r.s).toFixed(2) + 'px)';
    });
    // poster takes over in exactly the same geometry, then the tiles go
    var pv = prog(t, T.poster[0], T.poster[1]);
    art.style.opacity = pv.toFixed(3);
    layer.style.opacity = pv >= 1 ? 0 : 1;
    // guides: real measurements of the relationships as they appear
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (!guides) return;
    var A = G.area, k = G.k;
    var a = fade(t, 0.32, 0.48, 0.97, 1.12);
    if (a > 0) {
      var d = tileRect('04', t); boxGuide(d, a);
      var edge = Math.min(d.x + d.w + 55 * k, G.g.x + G.cw + 85 * k);
      line(d.x + d.w, d.y - 18 * k, d.x + d.w, d.y - 3, a, 1.5, '3 3');
      measureLabel(d.x + d.w, d.y - 13 * k - 4, edge, String(Math.round(edge - d.x - d.w)), a);
    }
    a = fade(t, 1.10, 1.24, 1.85, 2.07);
    if (a > 0) {
      var e = tileRect('03', t); boxGuide(e, a);
      line(e.x + e.w, e.y - 22 * k, e.x + e.w, e.y + e.h + 14 * k, a, 1.3, '3 5');
      line(A.x, A.y - 9, A.x, A.y + A.h, a * 0.85, 1.3, '3 5');
    }
    a = fade(t, 2.00, 2.18, 2.82, 3.06);
    if (a > 0) {
      line(A.x, A.y - 9, A.x, A.y + A.h, a, 1.3, '4 5');
      line(A.x + A.w / 2, A.y - 10, A.x + A.w / 2, A.y + A.h, a, 1.3, '4 5');
      var q = tileRect('05', t); boxGuide(q, a * 0.72);
      marker(A.x + A.w / 2, A.y + A.h / 3, a); marker(A.x + A.w / 2, A.y + A.h * 2 / 3, a);
      measureLabel(q.x, q.y - 14 * k, q.x + q.w, 'W ' + Math.round(q.w), a * 0.85);
    }
  }

  /* The collage is the resting state. The first sign of a visitor (moving the mouse, a small scroll,
     a touch or a key) plays the assembly once: fragments find their form, hold, then go back.
     After that the tertiary button replays it. Reduced motion: the button switches states without movement. */
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var btn = document.querySelector('.ff-form-btn');
  var btnLabel = btn && btn.querySelector('span');
  var LABEL_IDLE = btn ? btn.getAttribute('data-idle') : '', LABEL_RUN = btn ? btn.getAttribute('data-run') : '';
  var HOLD = 1.8, BACK_SPEED = 1.35;
  var state = 'collage', raf = 0, t0 = 0, cur = 0, ready = false, queued = false, autoDone = false;

  function setLabel(running) {
    if (!btn) return;
    btnLabel.textContent = running ? LABEL_RUN : LABEL_IDLE;
    btn.setAttribute('aria-pressed', running ? 'true' : 'false');
  }
  function show(t, guides) { cur = t; render(t, guides); }
  function toCollage() { cancelAnimationFrame(raf); state = 'collage'; show(0, false); setLabel(false); }

  function play() {
    if (!ready) { queued = true; return; }
    cancelAnimationFrame(raf);
    if (reduce) { // no movement: swap states
      if (state === 'collage') { state = 'form'; show(T.end, false); setLabel(true); }
      else toCollage();
      return;
    }
    state = 'forward'; setLabel(true);
    t0 = performance.now();
    var total = T.end + HOLD + T.end / BACK_SPEED;
    (function tick(now) {
      var e = (now - t0) / 1000;
      if (e < T.end) show(e, true);
      else if (e < T.end + HOLD) { state = 'hold'; show(T.end, false); }
      else if (e < total) { state = 'back'; show(Math.max(0, T.end - (e - T.end - HOLD) * BACK_SPEED), false); }
      else return toCollage();
      raf = requestAnimationFrame(tick);
    })(t0);
  }

  function onResize() {
    var running = state !== 'collage' && state !== 'form';
    try { measure(); } catch (e) { return giveUp(); }
    if (running) toCollage(); else show(cur, false);
  }
  function giveUp() { cancelAnimationFrame(raf); clearText(); art.style.opacity = ''; if (layer.parentNode) layer.parentNode.removeChild(layer); if (svg.parentNode) svg.parentNode.removeChild(svg); root.classList.remove('ff-intro'); }
  function stop() { root.classList.remove('ff-intro'); }

  try { measure(); show(0, false); } catch (e) { return giveUp(); }
  addEventListener('resize', onResize);

  if (btn) btn.addEventListener('click', function () {
    autoDone = true; removeTriggers();
    if (state === 'collage') play(); else toCollage();
  });

  // first-interaction trigger: never follows the pointer, only notices that someone is there
  var moved = 0, lx = null, ly = null;
  function auto() { if (autoDone) return; autoDone = true; removeTriggers(); if (!reduce) play(); }
  function onMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (lx !== null) moved += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly);
    lx = e.clientX; ly = e.clientY;
    if (moved > 24) auto();
  }
  function onScroll() { if (scrollY > 2) auto(); }
  var triggers = [['pointermove', onMove], ['wheel', auto], ['scroll', onScroll], ['touchmove', auto], ['keydown', auto]];
  function removeTriggers() { triggers.forEach(function (x) { removeEventListener(x[0], x[1]); }); }
  if (!reduce) triggers.forEach(function (x) { addEventListener(x[0], x[1], { passive: true }); });

  // geometry is final once fonts and tiles are in
  function onReady() {
    if (ready) return; ready = true;
    try { measure(); } catch (e) { return giveUp(); }
    var still = /[?&]ffT=([\d.]+)/.exec(location.search); // review aid: freeze one moment of the timeline
    if (still) { autoDone = true; removeTriggers(); show(parseFloat(still[1]), true); return; }
    show(0, false);
    if (queued) play();
  }
  var waits = [];
  if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
  Object.keys(tiles).forEach(function (id) { var im = tiles[id].img; if (im.decode) waits.push(im.decode().catch(function () {})); });
  if (art.decode) waits.push(art.decode().catch(function () {}));
  var guard = setTimeout(onReady, 1600);
  Promise.all(waits).then(function () { clearTimeout(guard); onReady(); }, function () { clearTimeout(guard); onReady(); });
})();
