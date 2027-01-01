/* منطق الريح والكفّ والشعلة، بلا رسم، ليُختبر وحده */
MR.Wind = (function () {
  var SH = { len: 3.3, hw: .82 };                     // طول ظل الريح ونصف عرض الكفّ (متر)
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sst(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  /* مقدار الستر عند نقطة خلف كفّ في p ضد ريح اتجاهها d : 0 مكشوف، 1 مستور */
  function shelter(px, py, dx, dy, x, y, sz) {
    var hw = SH.hw * (sz || 1), LN = SH.len * (.5 + .5 * (sz || 1)), rx = x - px, ry = y - py, a = rx * dx + ry * dy, b = Math.abs(-rx * dy + ry * dx);
    if (a < -.12 || a > LN) return 0;
    var w = hw * (1 - a / (2 * LN));
    return sst(w + .12, w - .12, b) * sst(LN, LN - .7, a) * sst(-.12, .02, a);
  }
  /* هبّة: جبهة تعبر المكان. o = {ang, v, band, spots:[[x,y]]} */
  function gust(o) {
    var g = { ang: o.ang, dx: Math.cos(o.ang), dy: Math.sin(o.ang), v: o.v, band: o.band, power: o.power || 1 }, lo = 1e9, hi = -1e9;
    o.pts.forEach(function (p) { var s = p[0] * g.dx + p[1] * g.dy; if (s < lo) lo = s; if (s > hi) hi = s; });
    g.s0 = lo - 2.6; g.end = (hi - g.s0 + g.band + .8) / g.v;
    return g;
  }
  function front(g, t) { return g.s0 + g.v * t; }
  function strength(g, t, x, y) {
    var s = x * g.dx + y * g.dy, f = front(g, t); if (s > f || s < f - g.band) return 0;
    return sst(f, f - .35, s) * sst(f - g.band, f - g.band + .35, s);
  }
  function step(L, w, dt, k) { // الشعلة: L.h حياتها، w شدة الريح عليها
    if (L.out) return;
    if (w > .08) L.h -= dt / k.die * w; else L.h = Math.min(1, L.h + dt / k.rec);
    if (L.h <= 0) { L.h = 0; L.out = true; }
  }
  /* لاعب آلي متوسط: يفحص أن للهبّة حلًا كاملًا قبل عرضها */
  function solve(o, truth, k) {
    var g = gust(o), P = o.pts, n = P.length, i, j, t = 0, dt = 1 / 30, p = [0, 0], goal = [0, 0], next = 0, L = P.map(function () { return { h: 1 }; }), cx = -g.dy, cy = g.dx;
    var T0 = P.map(function (q) { return (q[0] * g.dx + q[1] * g.dy - g.s0) / g.v; }), T1 = T0.map(function (a) { return a + g.band / g.v; }), minh = 1;
    while (t < g.end) {
      if (t >= next) {
        next = t + .22; var best = -1, any = false;
        for (i = 0; i < n; i++) if (truth[i] && T1[i] > t && T0[i] < t + .75) {
          any = true;
          for (j = 0; j < 12; j++) {
            var a = [.35, .9, 1.6, 2.3][j >> 2], b = [-.4, 0, .4][j % 3], qx = P[i][0] - g.dx * a + cx * b, qy = P[i][1] - g.dy * a + cy * b, sc = 0;
            for (var m = 0; m < n; m++) {
              var c = shelter(qx, qy, g.dx, g.dy, P[m][0], P[m][1]); if (c < .2) continue;
              if (truth[m]) { if (T1[m] > t && T0[m] < t + .75) sc += c * (1 + 2 * (1 - L[m].h) + clamp(1 - (T0[m] - t), 0, 1)); }
              else if (T1[m] > t && T0[m] < t + .3 && !L[m].out) sc -= c * .85;
            }
            sc -= .05 * Math.hypot(qx - p[0], qy - p[1]); if (sc > best) { best = sc; goal = [qx, qy]; }
          }
        }
        if (!any) goal = [p[0] - g.dx * 6, p[1] - g.dy * 6];
      }
      var vx = goal[0] - p[0], vy = goal[1] - p[1], l = Math.hypot(vx, vy), s = Math.min(1, 8 * dt / (l + 1e-6)); p[0] += vx * s; p[1] += vy * s;
      for (i = 0; i < n; i++) { step(L[i], strength(g, t, P[i][0], P[i][1]) * (1 - shelter(p[0], p[1], g.dx, g.dy, P[i][0], P[i][1])), dt, k); if (truth[i]) minh = Math.min(minh, L[i].h); }
      t += dt;
    }
    for (i = 0; i < n; i++) if (!!L[i].out === !!truth[i]) return 0;
    return minh;
  }
  /* لاعب يعرف الجواب ويده بطيئة: يتجه إلى أقرب قنديل صحيح ستصله الريح، ويبقى عنده حتى تتجاوزه */
  function slow(o, truth, k, speed, lag) {
    var g = gust(o), P = o.pts, n = P.length, i, t = 0, dt = 1 / 30, sz = o.sz || 1, p = [0, -.4], q = null, next = .3, L = P.map(function () { return { h: 1 }; }), minh = 1, T0 = P.map(function (a) { return (a[0] * g.dx + a[1] * g.dy - g.s0) / g.v; });
    while (t < g.end) {
      if (t >= next) { next = t + (lag || .45); var b = -1; for (i = 0; i < n; i++) if (truth[i] && !L[i].out && T0[i] + g.band / g.v > t + .12 && (b < 0 || T0[i] < T0[b])) b = i; q = b < 0 ? null : [P[b][0] - g.dx * .8 * sz, P[b][1] - g.dy * .8 * sz]; if (b < 0) q = [p[0] - g.dx * 2, p[1] - 2]; }
      if (q) { var vx = q[0] - p[0], vy = q[1] - p[1], l = Math.hypot(vx, vy), s = Math.min(1, (speed || 2.6) * dt / (l + 1e-6)); p[0] += vx * s; p[1] += vy * s; }
      for (i = 0; i < n; i++) { step(L[i], strength(g, t, P[i][0], P[i][1]) * (1 - shelter(p[0], p[1], g.dx, g.dy, P[i][0], P[i][1], sz)), dt, k); if (truth[i]) minh = Math.min(minh, L[i].h); } t += dt;
    }
    for (i = 0; i < n; i++) if (!!L[i].out === !!truth[i]) return 0; return minh;
  }
  /* يختار مواضع واتجاه ريح لها حل كامل */
  function deal(spots, truth, o, k, rnd, keep) {
    var best = null, n = truth.length, tries = 0;
    while (tries++ < 140) {
      var idx = spots.map(function (_, i) { return i; }), pick = [], i;
      for (i = idx.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), q = idx[i]; idx[i] = idx[j]; idx[j] = q; }
      if (keep) { keep.forEach(function (kk) { idx.splice(idx.indexOf(kk[1]), 1); }); }
      for (i = 0; i < n; i++) { var kp = keep && keep.filter(function (z) { return z[0] === i; })[0]; pick.push(kp ? kp[1] : idx.pop()); }
      var ang = o.angles[Math.floor(rnd() * o.angles.length)] + (rnd() - .5) * (o.jit === undefined ? .35 : o.jit), pts = pick.map(function (s) { return spots[s]; });
      var opt = { ang: ang, v: o.v, band: o.band, pts: pts }, m; opt.sz = o.sz; m = o.slow ? slow(opt, truth, k, o.slow) : solve(opt, truth, k);
      if (m > (o.margin || .12)) { opt.pick = pick; opt.tries = tries; return opt; }
      if (!best || m > best.m) { best = opt; best.pick = pick; best.m = m; }
    }
    best.tries = tries; return best;
  }
  /* حركة الهواء حول الكفّ (للغبار) */
  function flow(sh, dx, dy, x, y, w, out) {
    out[0] = dx * w; out[1] = dy * w; if (!sh || !sh.on) return out;
    var rx = x - sh.x, ry = y - sh.y, a = rx * dx + ry * dy, b = -rx * dy + ry * dx, R = SH.hw * 1.05 * (sh.sz || 1), r2 = a * a + b * b;
    if (a < .15) { if (r2 < R * R * 9) { var q = R * R / Math.max(r2, R * R * .35), c = (a * a - b * b) / Math.max(r2, .01), s = 2 * a * b / Math.max(r2, .01); var va = w * (1 - q * c), vb = -w * q * s * 1.15; if (a < 0 && Math.abs(b) < .12) vb += (b < 0 ? -1 : 1) * w * .4 * q; out[0] = dx * va - dy * vb; out[1] = dy * va + dx * vb; } }
    else { var c2 = shelter(sh.x, sh.y, dx, dy, x, y, sh.sz); var k = w * (1 - .93 * c2), e = Math.exp(-Math.pow((Math.abs(b) - SH.hw * (sh.sz || 1)) * 2.2, 2)) * Math.exp(-a * .6) * w * .25; out[0] = dx * k - dy * (b < 0 ? -e : e); out[1] = dy * k + dx * (b < 0 ? -e : e); }
    return out;
  }
  return { SH: SH, shelter: shelter, gust: gust, front: front, strength: strength, step: step, solve: solve, slow: slow, deal: deal, flow: flow, clamp: clamp, sst: sst };
})();
