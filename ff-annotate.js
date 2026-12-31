/* Finding Form, design-tool annotations on scroll.
   As a section comes into view, one real measurement appears for a moment: a selection with its size,
   the gaps of an auto layout, the padding of a panel, or the type spec of a heading. Values are measured
   from the live page, never invented. Rules: each annotation plays once, at most two at a time, never
   over a product screenshot's content, decorative only (aria-hidden, no pointer events), and nothing at
   all with reduced motion. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // [selector, type, index, dark]
  // Placed on structure and whitespace, never on dense reading areas (summaries, quotes, metrics, body copy).
  // About four moments per page, spread out so only one is ever in view.
  // Structure and whitespace only. Gap bands carry no numbers; the single value lives in the chip above,
  // so nothing ever sits on top of text, quotes or metrics.
  var PLAN = [
    // home
    ['.hero-nums', 'gaps', 0],
    ['.project .cover', 'select', 0],
    ['.project .project-info', 'gaps', 1],
    ['.project .cover', 'select', 3],
    ['.more-thumb', 'select', 0],
    ['.about', 'gaps', 0, true],
    // case studies (each page uses whichever of these it has)
    ['.section-tag', 'color', 0],
    ['.before-shot', 'select', 0],
    ['.full-img', 'select', 0],
    ['.insight-grid', 'gaps', 0],
    ['.problem-grid', 'gaps', 0],
    ['.opp4-item', 'padding', 0],
    ['.section-tag', 'color', 3],
    ['.results-row', 'gaps', 0],
    ['.stat-row', 'gaps', 0],
    ['.dv-frame', 'select', 0],
    ['.next', 'padding', 0]
  ];

  var NS = 'http://www.w3.org/2000/svg', FONT = 'Schibsted Grotesk, Helvetica, Arial, sans-serif';
  var HOLD = 2.2, FADE_IN = 0.35, FADE_OUT = 0.5, MAX_ACTIVE = 1;
  var active = 0, queue = [];

  function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; }
  function abs(r) { return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; }
  function visible(n) { var r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; }

  function palette(dark) {
    return dark ? { line: '#E3ABD3', badge: '#E3ABD3', text: '#161413', hatch: 'rgba(227,171,211,.22)', stripe: 'rgba(227,171,211,.55)', handle: '#161413' }
                : { line: '#8D307E', badge: '#8D307E', text: '#FFFFFF', hatch: 'rgba(227,171,211,.28)', stripe: 'rgba(141,48,126,.35)', handle: '#FBF7F4' };
  }

  function overlay(dark) {
    var svg = el('svg', { 'aria-hidden': 'true', focusable: 'false' });
    svg.setAttribute('class', 'ff-annot');
    svg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:60;opacity:0;transition:opacity ' + FADE_IN + 's ease';
    svg.setAttribute('width', 1); svg.setAttribute('height', 1);
    var p = palette(dark), id = 'ffh' + Math.random().toString(36).slice(2, 7);
    var defs = el('defs', {}, svg);
    var pat = el('pattern', { id: id, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    el('rect', { width: 6, height: 6, fill: p.hatch }, pat);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: p.stripe, 'stroke-width': 1.5 }, pat);
    document.body.appendChild(svg);
    return { svg: svg, p: p, hatch: 'url(#' + id + ')' };
  }
  function badge(o, x, y, text, anchor) {
    var w = text.length * 6.6 + 14, maxX = document.documentElement.clientWidth + scrollX - 8;
    var bx = anchor === 'start' ? x : x - w / 2;
    bx = Math.max(scrollX + 8, Math.min(bx, maxX - w));
    el('rect', { x: bx, y: y, width: w, height: 20, fill: o.p.badge }, o.svg);
    var t = el('text', { x: bx + w / 2, y: y + 14, fill: o.p.text, 'font-size': 12, 'font-weight': 600, 'text-anchor': 'middle', 'font-family': FONT }, o.svg);
    t.textContent = text;
  }
  function band(o, r, value, label) {
    if (r.w < 2 || r.h < 2) return;
    el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: o.hatch }, o.svg);
    // label only when it fits inside the band, so it never covers neighbouring content
    if (label && value >= 4 && r.w >= 30 && r.h >= 22) badge(o, r.x + r.w / 2, r.y + r.h / 2 - 10, String(Math.round(value)));
  }
  function frame(o, r, dashed) {
    el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: 'none', stroke: o.p.line, 'stroke-width': dashed ? 1.2 : 1.5, 'stroke-dasharray': dashed ? '4 4' : 'none' }, o.svg);
  }
  function handles(o, r) {
    [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]].forEach(function (c) {
      el('rect', { x: c[0] - 4, y: c[1] - 4, width: 8, height: 8, fill: o.p.handle, stroke: o.p.line, 'stroke-width': 1.5 }, o.svg);
    });
  }

  var draw = {
    select: function (o, n) {
      var r = abs(n.getBoundingClientRect());
      frame(o, r); handles(o, r);
      badge(o, r.x + r.w / 2, r.y + r.h + 10, Math.round(r.w) + ' × ' + Math.round(r.h));
      return true;
    },
    gaps: function (o, n) {
      var kids = [].slice.call(n.children).filter(visible).map(function (k) { return abs(k.getBoundingClientRect()); });
      if (kids.length < 2) return false;
      var shown = 0, dir = '', val = 0;
      for (var i = 1; i < kids.length && shown < 4; i++) {
        var a = kids[i - 1], b = kids[i];
        var overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        var overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        if (b.x >= a.x + a.w - 1 && overlapY > 0) {
          var g = b.x - (a.x + a.w); if (g < 3) continue;
          band(o, { x: a.x + a.w, y: Math.max(a.y, b.y), w: g, h: overlapY }, g, false); if (!dir) { dir = '→'; val = g; } shown++;
        } else if (b.y >= a.y + a.h - 1 && overlapX > 0) {
          var gv = b.y - (a.y + a.h); if (gv < 3) continue;
          band(o, { x: Math.max(a.x, b.x), y: a.y + a.h, w: overlapX, h: gv }, gv, false); if (!dir) { dir = '↓'; val = gv; } shown++;
        }
      }
      if (!shown) return false;
      var R = abs(n.getBoundingClientRect());
      frame(o, { x: R.x - 6, y: R.y - 6, w: R.w + 12, h: R.h + 12 }, true);
      badge(o, R.x - 6, R.y - 30, 'Auto layout ' + dir + ' ' + Math.round(val), 'start');
      return true;
    },
    padding: function (o, n) {
      var cs = getComputedStyle(n), R = abs(n.getBoundingClientRect());
      var pt = parseFloat(cs.paddingTop), pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight), pb = parseFloat(cs.paddingBottom);
      if (!(pt > 3 || pl > 3)) return false;
      frame(o, R, true);
      if (pt > 3) band(o, { x: R.x + pl, y: R.y, w: R.w - pl - pr, h: pt }, pt, false);
      if (pl > 3) band(o, { x: R.x, y: R.y, w: pl, h: R.h }, pl, false);
      badge(o, R.x, R.y - 30, 'Padding ' + Math.round(pt), 'start');
      return true;
    },
    color: function (o, n) {
      var c = getComputedStyle(n).backgroundColor.match(/\d+(\.\d+)?/g);
      if (!c || (c[3] !== undefined && +c[3] === 0)) return false;
      var hex = '#' + c.slice(0, 3).map(function (v) { return (+v).toString(16).padStart(2, '0'); }).join('').toUpperCase();
      var r = abs(n.getBoundingClientRect());
      frame(o, { x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 8 }, true);
      var bx = r.x + r.w + 14, by = r.y + r.h / 2 - 10;
      el('rect', { x: bx, y: by, width: 92, height: 20, fill: o.p.badge }, o.svg);
      el('rect', { x: bx + 6, y: by + 5, width: 10, height: 10, fill: hex, stroke: '#fff', 'stroke-width': 1 }, o.svg);
      var t = el('text', { x: bx + 22, y: by + 14, fill: o.p.text, 'font-size': 12, 'font-weight': 600, 'font-family': FONT }, o.svg);
      t.textContent = hex;
      return true;
    }
  };

  function run(item) {
    if (active >= MAX_ACTIVE) { queue.push(item); return; }
    active++;
    var o = overlay(item.dark), ok = false;
    try { ok = draw[item.type](o, item.node); } catch (e) { ok = false; }
    if (!ok) { o.svg.remove(); return done(); }
    requestAnimationFrame(function () { o.svg.style.opacity = '1'; });
    setTimeout(function () {
      o.svg.style.transition = 'opacity ' + FADE_OUT + 's ease'; o.svg.style.opacity = '0';
      setTimeout(function () { o.svg.remove(); done(); }, FADE_OUT * 1000 + 50);
    }, (FADE_IN + HOLD) * 1000);
  }
  function done() {
    active--;
    // skip anything that waited too long or scrolled away: annotations belong to what is on screen now
    while (queue.length) {
      var next = queue.shift(), r = next.node.getBoundingClientRect();
      if (Date.now() - next.queued < 9000 && r.bottom > 0 && r.top < innerHeight) { setTimeout(function () { run(next); }, 200); return; }
    }
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var item = e.target.__ffAnnot;
      if (!item || item.queued) return; item.queued = Date.now();
      // wait for the section's own reveal to settle so measurements are final
      setTimeout(function () { if (visible(item.node)) run(item); }, 750);
    });
  }, { threshold: 0.4 });

  function start() {
    PLAN.forEach(function (p) {
      var n = document.querySelectorAll(p[0])[p[2]];
      if (!n || n.__ffAnnot) return;
      n.__ffAnnot = { node: n, type: p[1], dark: !!p[3] };
      io.observe(n);
    });
  }
  addEventListener('resize', function () { [].forEach.call(document.querySelectorAll('.ff-annot'), function (s) { s.remove(); }); });
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
