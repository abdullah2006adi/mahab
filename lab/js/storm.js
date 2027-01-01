/* منطق العاصفة في المستوى الصعب: ذراع ريح تدور حول الفنار، بلا رسم، ليُختبر وحده */
MR.Storm = (function () {
  var WD = MR.Wind, PI2 = 6.283185, K = { die: 1.35, rec: 1.2, A: .86, lead: 1.13, sz: 1.35 };
  function norm(a) { while (a > Math.PI) a -= PI2; while (a < -Math.PI) a += PI2; return a; }
  /* o = {pts, truth, rot, om, dbl, a0} */
  function make(o) { return { P: o.pts, L: o.pts.map(function () { return { h: 1, out: false, w: 0, c: 0 }; }), truth: o.truth, rot: o.rot, om: o.om, dbl: o.dbl, a0: o.a0, go: 0, t: 0, pw: 0, end: (o.dbl ? Math.PI : PI2) + K.A + .05 }; }
  function front(s) { return s.a0 + s.rot * s.go; }
  function arm(s, x, y) {
    var r = Math.hypot(x, y), a = Math.atan2(y, x), f = front(s), v = 0; for (var i = 0; i < (s.dbl ? 2 : 1); i++) { var d = norm(a - f - i * Math.PI) * s.rot; v = Math.max(v, WD.sst(-K.A, -K.A + .13, d) * WD.sst(.02, -.10, d)); }
    return v * WD.sst(1.1, 2.0, r) * s.pw;
  }
  function dir(s, x, y) { var r = Math.hypot(x, y) || 1; return [-y / r * s.rot, x / r * s.rot]; }
  function cover(s, sh, x, y) { if (!sh || !sh.on) return 0; var d = dir(s, sh.x, sh.y), c = WD.shelter(sh.x, sh.y, d[0], d[1], x, y, K.sz); if (s.dbl) c = Math.max(c, WD.shelter(-sh.x, -sh.y, -d[0], -d[1], x, y, K.sz)); return c; }
  function step(s, sh, dt, ev) {
    s.t += dt; s.pw = Math.min(1, s.pw + dt); var left = s.end - s.go; if (left < .25) s.pw = Math.min(s.pw, left / .25); s.go = Math.min(s.end, s.go + s.om * dt * Math.min(1, .25 + s.t * .75));
    s.P.forEach(function (p, i) { var l = s.L[i]; l.raw = arm(s, p[0], p[1]); l.c = cover(s, sh, p[0], p[1]); l.w = l.raw * (1 - l.c); if (l.out) return; WD.step(l, l.w, dt, K); if (l.out && ev) ev(i); });
    return s.go >= s.end;
  }
  function solve(o, hand) { // hand: سرعة اليد ومهلة التفكير
    hand = hand || { v: 3.0, re: .45 };
    var s = make(o), sh = { x: 0, y: -4, on: true }, dt = 1 / 30, next = 0, goal = [0, -4], ang = s.P.map(function (p) { return Math.atan2(p[1], p[0]); }), per = o.dbl ? Math.PI : PI2, done = false, n = 0;
    while (!done && n++ < 1100) {
      if (s.t >= next) {
        next = s.t + hand.re; var best = -1e9; s.P.forEach(function (p, i) {
          if (!s.truth[i]) return; [.4, .85, 1.4].forEach(function (a) { [-.35, 0, .35].forEach(function (b) {
            var d = dir(s, p[0], p[1]), q = { on: true, x: p[0] - d[0] * a - d[1] * b, y: p[1] - d[1] * a + d[0] * b }, sc = -.05 * Math.hypot(q.x - sh.x, q.y - sh.y); s.P.forEach(function (m, j) {
              if (s.L[j].out) return; var gap = norm(ang[j] - front(s)) * s.rot; if (gap < 0) gap += PI2; var g2 = o.dbl ? gap % Math.PI : gap, now = g2 > per - K.A * .92 && s.go > .3, soon = g2 < s.om * .55 && s.go + g2 < s.end; if (!now && !soon) return; var c = cover(s, q, m[0], m[1]); if (s.truth[j]) sc += c * (1 + 2 * (1 - s.L[j].h) + (now ? 1 : 0)); else if (now) sc -= c * 1.1;
            }); if (sc > best) { best = sc; goal = [q.x, q.y]; }
          }); });
        });
      }
      var vx = goal[0] - sh.x, vy = goal[1] - sh.y, D = Math.hypot(vx, vy), k = Math.min(1, hand.v * dt / (D + 1e-6)); sh.x += vx * k; sh.y += vy * k; done = step(s, sh, dt);
    }
    return s.L.filter(function (l, i) { return !!l.out === !!s.truth[i]; }).length;
  }
  /* يوزع العبارات على الحلقة بحيث يكون لكل معيار حل كامل؛ محاولة واحدة في كل نداء */
  function dealer(spots, items, nc, rnd) {
    var tr = 0, n = Math.min(items.length, spots.length), best = null; return function () {
      tr++; var pos = spots.map(function (_, i) { return i; }), i, j, q; for (i = pos.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); q = pos[i]; pos[i] = pos[j]; pos[j] = q; } pos = pos.slice(0, n);
      var T = function (c) { return items.slice(0, n).map(function (x) { return x.tags.indexOf(c + 1) >= 0; }); }, last = T(nc - 1), at = {}; pos.forEach(function (p, i) { at[p] = last[i]; });
      var h = spots.length / 2, dbl = spots.every(function (_, p) { var a = at[p], b = at[(p + h) % spots.length]; return a === undefined || b === undefined ? !(a || b) || true : a === b; }); if (!dbl && tr < 160) return null;
      var pts = pos.map(function (p) { return spots[p]; }), turns = [], sc = 0; for (var c = 0; c < nc; c++) { var k = Math.floor(rnd() * n), rot = c % 2 ? 1 : -1, a = Math.atan2(pts[k][1], pts[k][0]), o = { pts: pts, truth: T(c), rot: rot, om: .40 + .03 * c, dbl: dbl && c === nc - 1 && nc > 1, a0: a - rot * K.lead }; if (o.dbl) o.om = .38; sc += solve(o); turns.push(o); }
      var r = { pos: pos, turns: turns, miss: sc, tries: tr }; if (!best || sc < best.miss) best = r; return sc === 0 || tr > 260 ? best : null;
    };
  }
  /* يختار من عبارات المجموعة ما يملأ الحلقة: لكل معيار ما ينطبق عليه وما لا ينطبق، وللأخير عدد زوجي */
  function cast(items, nc, n) {
    if (items.length <= n) return MR.shuffle(items); var best = null, bs = -1e9; for (var i = 0; i < 90; i++) { var a = MR.shuffle(items).slice(0, n), sc = 0; for (var c = 0; c < nc; c++) { var h = a.filter(function (x) { return x.tags.indexOf(c + 1) >= 0; }).length, last = c === nc - 1; if (!h || h === n) sc -= 20; sc -= Math.abs(h - (last ? 4 : 2)); if (last && h % 2) sc -= 3; } if (sc > bs) { bs = sc; best = a; } } return best;
  }
  return { cast: cast, K: K, make: make, step: step, arm: arm, dir: dir, cover: cover, front: front, solve: solve, dealer: dealer, norm: norm };
})();
