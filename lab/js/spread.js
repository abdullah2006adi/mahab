/* منطق انتشار الشعلة مع الريح في المستوى المتوسط، بلا رسم، ليُختبر وحده */
MR.Spread = (function () {
  var WD = MR.Wind, K = { reach: 5.0, half: .25, ign: 1.2, weak: 3.8, die: 2.6, rec: .9, w: .82, sz: 1.35 };
  function norm(a) { while (a > Math.PI) a -= 6.283185; while (a < -Math.PI) a += 6.283185; return a; }
  /* o = {pts:[[x,y]], kind:['src','ok','no'..], th, om} */
  function make(o) { return { L: o.pts.map(function (p, i) { return { x: p[0], y: p[1], ok: o.kind[i] !== 'no', src: o.kind[i] === 'src', lit: o.kind[i] === 'src', h: 1, e: 0, g: 0, c: 0, from: null }; }), th: o.th, om: o.om, t: 0, over: 0, k: o.k || 1 }; }
  function cover(s, sh, l) { return sh && sh.on ? WD.shelter(sh.x, sh.y, Math.cos(s.th), Math.sin(s.th), l.x, l.y, K.sz) : 0; }
  /* ev(name, lamp, from): أحداث للعرض والصوت */
  function step(s, sh, dt, ev) {
    s.t += dt; s.th = norm(s.th + s.om * dt * (1 + .28 * Math.sin(s.t * .9))); var L = s.L, i, j, l, m;
    for (i = 0; i < L.length; i++) { L[i].c = cover(s, sh, L[i]); L[i].hit = null; L[i].aim = null; }
    for (i = 0; i < L.length; i++) {
      l = L[i]; if (!l.lit) continue; var w = K.w * (1 - l.c); l.w = w;
      if (w > .4) { l.e += dt; if (l.e > K.weak) { l.h -= dt / K.die * w; } } else { l.e = Math.max(0, l.e - dt * 3); l.h = Math.min(1, l.h + dt / K.rec); }
      if (l.src) l.h = Math.max(l.h, .22);
      if (l.h <= 0) { l.lit = false; l.h = 0; l.e = 0; l.g = 0; if (ev) ev('dead', l); continue; }
      if (w > .4) { var b = null, bd = K.half; for (j = 0; j < L.length; j++) { m = L[j]; if (m.lit || m === l) continue; var dx = m.x - l.x, dy = m.y - l.y, d = Math.hypot(dx, dy); if (d > K.reach) continue; var a = Math.abs(norm(Math.atan2(dy, dx) - s.th)); if (a < bd) { bd = a; b = m; } } if (b) { l.aim = b; if (b.c < .5) { b.hit = l; } else b.block = l; } }
    }
    for (i = 0; i < L.length; i++) {
      l = L[i]; if (l.lit) continue; l.w = K.w * (1 - l.c);
      if (l.hit) { l.g += dt / K.ign; l.from = l.hit; if (l.g >= 1) { l.lit = true; l.h = 1; l.e = 0; l.g = 0; if (ev) ev('lit', l, l.hit); } }
      else { if (l.g > .55 && !l.cut && ev) { l.cut = true; ev('cut', l, l.from); } l.g = Math.max(0, l.g - dt * 1.6); if (l.g <= 0) l.cut = false; }
    }
  }
  function won(s) { return s.L.every(function (l) { return l.ok ? l.lit : !l.lit; }); }
  /* لاعب آلي متوسط يتحقق من أن للموقف حلًا نظيفًا */
  function solve(o, maxT, hand) { // hand: سرعة اليد ومهلة التفكير
    hand = hand || { v: 8, re: .22 };
    var s = make(o), sh = { x: 0, y: 0, on: false }, dt = 1 / 20, next = 0, bad = false, goal = null; function ev(n, l) { if (n === 'lit' && !l.ok) bad = true; }
    while (s.t < maxT) {
      if (s.t >= next) {
        next = s.t + hand.re; var best = -1e9, c = Math.cos(s.th + s.om * .12), d = Math.sin(s.th + s.om * .12), L = s.L, cand = [null]; L.forEach(function (l) { if (l.lit || !l.ok) [.45, 1.1, 1.9].forEach(function (a) { [-.35, 0, .35].forEach(function (b) { cand.push([l.x - c * a - d * b, l.y - d * a + c * b]); }); }); });
        cand.forEach(function (q) {
          var sc = q ? -.12 : 0; if (q && sh.on) sc -= .06 * Math.hypot(q[0] - sh.x, q[1] - sh.y);
          L.forEach(function (l) {
            var cv = q ? WD.shelter(q[0], q[1], c, d, l.x, l.y, K.sz) : 0; if (!l.lit) return; var thr = 0, opp = 0;
            L.forEach(function (m) { if (m.lit || m === l) return; var D = Math.hypot(m.x - l.x, m.y - l.y); if (D > K.reach) return; var a = norm(Math.atan2(m.y - l.y, m.x - l.x) - s.th) * (s.om < 0 ? -1 : 1), near = a > -K.half - .04 && a < K.half + .26, cm = q ? WD.shelter(q[0], q[1], c, d, m.x, m.y, K.sz) : 0; if (!near) return; if (m.ok) opp = Math.max(opp, (1 - cm) * (1 + m.g)); else thr = Math.max(thr, (1 - cm) * (1 + 1.5 * m.g)); });
            sc += (1 - cv) * (opp * 1.1 - thr * 2.6); if (l.ok) sc += cv * (.25 * l.e + (l.h < .7 ? 1.4 : 0)); else sc -= cv * 1.2;
          });
          if (sc > best) { best = sc; goal = q; }
        });
      }
      if (goal) { if (!sh.on) { sh.on = true; sh.x = goal[0]; sh.y = goal[1]; } var vx = goal[0] - sh.x, vy = goal[1] - sh.y, D = Math.hypot(vx, vy), k = Math.min(1, hand.v * dt / (D + 1e-6)); sh.x += vx * k; sh.y += vy * k; } else sh.on = false;
      step(s, sh, dt, ev); if (bad) return 0; if (won(s)) return s.t;
    }
    return 0;
  }
  /* يعيد دالة تُستدعى مرة كل إطار حتى تجد توزيعًا له حل */
  function dealer(spots, kinds, o, rnd) {
    var best = null, tr = 0, n = kinds.length; return function () {
      if (tr++ > 260) { best.time = 0; return best; }
      var c = o.centres[Math.floor(rnd() * o.centres.length)], pick = [c], rest = spots.map(function (_, i) { return i; }).filter(function (i) { return i !== c; }), i;
      for (i = rest.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), q = rest[i]; rest[i] = rest[j]; rest[j] = q; }
      while (pick.length < n) { var f = -1; for (i = 0; i < rest.length; i++) if (pick.some(function (p) { return Math.hypot(spots[p][0] - spots[rest[i]][0], spots[p][1] - spots[rest[i]][1]) < K.reach; })) { f = i; break; } if (f < 0) break; pick.push(rest.splice(f, 1)[0]); }
      if (pick.length < n) return null; var kk = ['src'].concat(kinds.slice(1)); for (i = n - 1; i > 1; i--) { j = 1 + Math.floor(rnd() * i); q = pick[i]; pick[i] = pick[j]; pick[j] = q; }
      var op = { pts: pick.map(function (p) { return spots[p]; }), kind: kk, th: rnd() * 6.28 - 3.14, om: (rnd() < .5 ? -1 : 1) * o.om, pick: pick, tries: tr }, t = solve(op, o.maxT || 48, o.hand); if (t > (o.minT || 8)) { op.time = t; return op; } if (!best) best = op; return null;
    };
  }
  function deal(a, b, c, d) { var f = dealer(a, b, c, d), r; while (!(r = f())); return r; }
  return { K: K, make: make, step: step, won: won, solve: solve, deal: deal, dealer: dealer, cover: cover, norm: norm };
})();
