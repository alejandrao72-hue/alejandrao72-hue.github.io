/* Contact: a one-time design-tool moment when the section comes into view.
   The portrait gets a selection frame with its real size, the text stack shows its auto layout,
   and the real gaps appear as spacing bands with their values. Then everything clears.
   Decorative only: aria-hidden, no pointer events, skipped with reduced motion. */
(function () {
  var sec = document.querySelector('.contact');
  if (!sec || !('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var photo = sec.querySelector('.contact-portrait img'), stack = sec.querySelector('.contact-text'),
      title = sec.querySelector('.contact-title'), row = sec.querySelector('.contact-row');
  if (!photo || !stack || !title || !row) return;

  var NS = 'http://www.w3.org/2000/svg', PLUM = '#8D307E', PAPER = '#FBF7F4';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ff-contact-guides'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  sec.appendChild(svg);

  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function ease(x) { return x * x * (3 - 2 * x); }
  function prog(t, a, b) { return ease(clamp((t - a) / (b - a))); }
  function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; }
  function rel(r, o) { return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; }

  // hatched spacing fill, like a design tool's spacing view
  var defs = el('defs', {});
  var pat = el('pattern', { id: 'ffHatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 6, height: 6, fill: 'rgba(227,171,211,.28)' }, pat);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: 'rgba(141,48,126,.35)', 'stroke-width': 1.5 }, pat);

  var parts = [];
  function group(start, end) { var g = el('g', { opacity: 0 }); parts.push({ g: g, a: start, b: end }); return g; }
  function handle(g, x, y) { el('rect', { x: x - 4, y: y - 4, width: 8, height: 8, fill: PAPER, stroke: PLUM, 'stroke-width': 1.5 }, g); }
  function badge(g, cx, y, text) {
    var w = text.length * 6.6 + 14;
    el('rect', { x: cx - w / 2, y: y, width: w, height: 20, fill: PLUM }, g);
    var tx = el('text', { x: cx, y: y + 14, fill: '#fff', 'font-size': 12, 'font-weight': 600, 'text-anchor': 'middle', 'font-family': 'Schibsted Grotesk, Helvetica, Arial, sans-serif' }, g);
    tx.textContent = text;
  }
  function spacing(g, r, value, vertical) {
    el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, fill: 'url(#ffHatch)' }, g);
    var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    badge(g, cx, cy - 10, String(Math.round(value)));
  }

  function build() {
    while (svg.lastChild && svg.lastChild !== defs) svg.removeChild(svg.lastChild);
    parts = [];
    var o = sec.getBoundingClientRect();
    svg.setAttribute('width', o.width); svg.setAttribute('height', o.height);
    var P = rel(photo.getBoundingClientRect(), o), S = rel(stack.getBoundingClientRect(), o),
        Tt = rel(title.getBoundingClientRect(), o), R = rel(row.getBoundingClientRect(), o);

    // 1. portrait selected, with its real size
    var g1 = group(0, 0.25);
    el('rect', { x: P.x, y: P.y, width: P.w, height: P.h, fill: 'none', stroke: PLUM, 'stroke-width': 1.5 }, g1);
    handle(g1, P.x, P.y); handle(g1, P.x + P.w, P.y); handle(g1, P.x, P.y + P.h); handle(g1, P.x + P.w, P.y + P.h);
    var g2 = group(0.35, 0.6);
    badge(g2, P.x + P.w + 16 + 40, P.y + P.h / 2 - 10, Math.round(P.w) + ' × ' + Math.round(P.h));

    // 2. the text stack is an auto layout frame
    var g3 = group(0.6, 0.9);
    el('rect', { x: S.x - 8, y: S.y - 8, width: S.w + 16, height: S.h + 16, fill: 'none', stroke: PLUM, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }, g3);
    var gap = R.y - (Tt.y + Tt.h);
    var lab = el('g', {}, g3);
    el('rect', { x: S.x - 8, y: S.y - 32, width: 118, height: 20, fill: PLUM }, lab);
    var t = el('text', { x: S.x + 2, y: S.y - 18, fill: '#fff', 'font-size': 12, 'font-weight': 600, 'font-family': 'Schibsted Grotesk, Helvetica, Arial, sans-serif' }, lab);
    t.textContent = 'Auto layout  ↓ ' + Math.round(gap);
    var pgap = Tt.y - (P.y + P.h);

    // 3. real gaps as spacing bands
    if (gap > 6) spacing(group(0.9, 1.15), { x: S.x, y: Tt.y + Tt.h, w: Math.min(S.w, Tt.w), h: gap }, gap, true);
    var pg = Tt.y - (P.y + P.h);
    if (pg > 6) spacing(group(0.75, 1.0), { x: S.x, y: P.y + P.h, w: Math.min(S.w, Tt.w), h: pg }, pg, true);
    var links = row.querySelector('.contact-links'), cta = row.querySelector('.ff-btn');
    if (links && cta) {
      var L = rel(links.getBoundingClientRect(), o), B = rel(cta.getBoundingClientRect(), o), hg = B.x - (L.x + L.w);
      if (hg > 6 && Math.abs(B.y - L.y) < B.h) spacing(group(1.15, 1.4), { x: L.x + L.w, y: B.y, w: hg, h: B.h }, hg, false);
    }
  }

  var t0 = 0, raf = 0, END = 3.6;
  function frame(now) {
    var t = (now - t0) / 1000, out = 1 - prog(t, 3.0, END);
    parts.forEach(function (p) { p.g.setAttribute('opacity', (prog(t, p.a, p.b) * out).toFixed(3)); });
    if (t < END) raf = requestAnimationFrame(frame); else svg.parentNode && svg.parentNode.removeChild(svg);
  }
  function play() {
    try { build(); } catch (e) { return; }
    t0 = performance.now(); raf = requestAnimationFrame(frame);
    addEventListener('resize', function () { cancelAnimationFrame(raf); if (svg.parentNode) svg.parentNode.removeChild(svg); }, { once: true });
  }
  var io = new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) { io.disconnect(); setTimeout(play, 250); }
  }, { threshold: 0.55 });
  var go = function () { io.observe(photo); };
  if (photo.complete) go(); else photo.addEventListener('load', go, { once: true });
})();
