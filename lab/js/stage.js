/* ما تشترك فيه المستويات: القناديل، الغبار، الدخان، الكفّ، الرسم */
MR.Stage = (function () {
  var G = MR.GL, FX = MR.FX, UI = MR.UI, SC = MR.Scene, WD = MR.Wind, R = Math.random;
  var AMB = [.085, .125, .215];
  function create(scene, o) {
    var st = { S: scene, lamps: [], shields: [], dust: [], puffs: [], smoke: [], sparks: [], t: 0, wind: function () { return 0; }, dir: [1, 0], lull: 0, wakeK: 0, base: o.base || 1, flash: 0, wick: scene.meta.wick, area: o.area || [-8.1, 8.1, -5.4, 3.9], flags: o.flags || [], flagW: 0, texts: true, flameH: o.flameH || .62 * scene.meta.wick / 1.12, rain: 0, rx: 2.2, shake: 0 };
    var n = MR.quality.dust; for (var i = 0; i < n; i++) st.dust.push(mote(st, {})); for (i = 0; i < 64 * MR.quality.fx; i++) st.puffs.push(mote(st, { p: 1 }));
    st.ribs = []; for (i = 0; i < 22 * MR.quality.fx; i++) st.ribs.push({ h: [], off: i * .13, s: R() }); st.petals = []; for (i = 0; i < 34 * MR.quality.fx; i++) st.petals.push(mote(st, { p: 1, petal: 1, q: R() * 6, vq: 2 + R() * 6, tilt: R() * 6 }));
    return st;
  }
  function mote(st, d) { var a = st.area; d.x = a[0] + R() * (a[1] - a[0]); d.y = a[2] + R() * (a[3] - a[2]); d.z = d.p ? .2 + R() * 1.3 : .05 + R() * R() * 2.9; d.vx = d.vy = d.vz = 0; d.s = R(); d.a = 0; d.r = R() * 6.28; return d; }
  function lamp(spot, t, ok, why) { return { spot: spot, x: spot[0], y: spot[1], z0: spot[2] || 0, t: t, ok: ok, why: why, h: 0, k: 0, out: false, lit: false, smoky: 0, lx: 0, ly: 0, w: 0, seed: R() * 50, i: 0, la: 0, ember: 0, fl: 1 }; }
  /* ---------- تحديث */
  var F = [0, 0];
  function update(st, dt) {
    st.t += dt; var t = st.t, i, L = st.lamps;
    for (i = 0; i < L.length; i++) {
      var l = L[i], w = l.w, tgt = l.lit && !l.out ? (.42 + .58 * l.h) * (l.smoky ? 1.12 : 1) : 0; l.k += (tgt - l.k) * Math.min(1, dt * (tgt > l.k ? 5 : l.out ? 7 : 9));
      var n = Math.sin(t * 9.1 + l.seed) * .5 + Math.sin(t * 15.7 + l.seed * 2.1) * .3 + Math.sin(t * 27.3 + l.seed * 3.7) * .2, fl = 1 + n * (.045 + .30 * w); l.fl += (fl - l.fl) * Math.min(1, dt * 22);
      var d = l.dir || st.dir, a = SC.project(st.S, l.x, l.y, st.wick + l.z0), b = SC.project(st.S, l.x + d[0] * .5, l.y + d[1] * .5, st.wick + l.z0), sx = (b[0] - a[0]) / (a[2] * .5), sy = -(b[1] - a[1]) / (a[2] * .5), lw = w * (1.05 + .22 * Math.sin(t * 21 + l.seed) * w);
      l.lx += (sx * lw - l.lx) * Math.min(1, dt * 14); l.ly += (sy * lw * .8 - l.ly) * Math.min(1, dt * 14); l.sx = a[0]; l.sy = a[1]; l.sc = a[2];
      if (l.ember > 0) l.ember = Math.max(l.ember, 0);
      if (l.smoky && l.lit && !l.out && R() < dt * 9) puff(st, l, 1);
    }
    var B = st.band ? st.band() : null; if (B && !B.polar) st.gb = [B.dx, B.dy, B.f, B.band]; if (B && B.polar) st.gp = [B.f % 6.28318, B.rot, B.A, B.dbl ? 1 : 0]; st.gk = (st.gk || 0) + ((B ? 1 : 0) - (st.gk || 0)) * Math.min(1, dt * 2.2); // الموج على الماء يتبع مقدمة الهبّة ثم يهدأ
    dust(st, dt); ribbons(st, dt); parts(st, dt); if (st.rain > .01 || st.drops && st.drops.length) rain(st, dt); st.flash *= Math.exp(-dt * 5); st.shake *= Math.exp(-dt * 6);
    st.shields.forEach(function (s) { s.k += ((s.on ? 1 : 0) - s.k) * Math.min(1, dt * (s.on ? 16 : 11)); });
  }
  function dust(st, dt) {
    var a = st.area, sh = st.shields[0], W = a[1] - a[0], Y = a[3] - a[2], all = [st.dust, st.puffs, st.petals], B = st.band ? st.band() : null;
    for (var q = 0; q < 3; q++) for (var i = 0; i < all[q].length; i++) {
      var d = all[q][i], w = st.wind(d.x, d.y), dir = st.dirAt ? st.dirAt(d.x, d.y) : st.dir, on = sh && sh.on && sh.k > .3 ? sh : null, vm = (q ? 6.2 : 8.4) * (.72 + .56 * d.s);
      if (st.shields.length > 1 && on) { var s2 = st.shields[1]; if (s2.on && Math.hypot(d.x - s2.x, d.y - s2.y) < Math.hypot(d.x - sh.x, d.y - sh.y)) on = s2; }
      WD.flow(on && d.z < 2.1 ? on : null, dir[0], dir[1], d.x, d.y, w, F);
      var tb = Math.sin(st.t * 3 + d.r * 7 + d.x) * .5, vx = F[0] * vm + Math.sin(st.t * .5 + d.r) * .10 + (-dir[1]) * tb * w * 1.3, vy = F[1] * vm + Math.cos(st.t * .43 + d.r * 2) * .10 + dir[0] * tb * w * 1.3, k = Math.min(1, dt * 11);
      d.vx += (vx - d.vx) * k; d.vy += (vy - d.vy) * k; d.vz += (((d.p ? .7 : .9 + d.s) - d.z) * .25 * w + Math.sin(st.t * 2.3 + d.r * 5) * (.06 + .55 * w) - d.vz) * k;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.z < .04) d.z = .04;
      if (B && B.polar) { var rr = d.x * d.x + d.y * d.y; if (w < .25 && Math.hypot(d.vx, d.vy) > 1.6 || rr > 38 || rr < 1.5) rear(st, d, B); } else if (B) { var s = d.x * B.dx + d.y * B.dy; if (s > B.f - .25 && s < B.f + 1.2 && w < .6 && Math.hypot(d.vx, d.vy) > 1.2) rear(st, d, B); }
      if (q === 2) { d.q += dt * d.vq * (.2 + w); d.tilt += dt * d.vq * .8 * (.15 + w); }
      if (d.x < a[0]) { d.x += W; d.a = 0; } else if (d.x > a[1]) { d.x -= W; d.a = 0; } if (d.y < a[2]) { d.y += Y; d.a = 0; } else if (d.y > a[3]) { d.y -= Y; d.a = 0; }
      var sp = Math.hypot(d.vx, d.vy) / vm, ta = Math.min(1, w * .35 + sp * .9); d.a += (ta - d.a) * Math.min(1, dt * 7);
    }
  }
  /* ما يبلغ مقدمة الهبّة يعود إلى مؤخرتها، فلا يتكدس الغبار عند حدها */
  function rear(st, d, B) { var a = st.area; if (B.polar) { var ph = B.f - B.rot * B.A * (.25 + .75 * R()) + (B.dbl && R() < .5 ? Math.PI : 0), rr = 1.5 + 4.6 * Math.sqrt(R()); d.x = Math.cos(ph) * rr; d.y = Math.sin(ph) * rr; d.a = 0; d.vx = -Math.sin(ph) * B.rot * 6; d.vy = Math.cos(ph) * B.rot * 6; return; } for (var i = 0; i < 6; i++) { var s = B.f - B.band * (.55 + .45 * R()), c = (R() - .5) * 17; d.x = B.dx * s - B.dy * c; d.y = B.dy * s + B.dx * c; if (d.x > a[0] && d.x < a[1] && d.y > a[2] && d.y < a[3]) break; } d.a = 0; d.vx = B.dx * 6; d.vy = B.dy * 6; }
  function ribbons(st, dt) {
    var B = st.band ? st.band() : null, sh = st.shields[0], F2 = [0, 0]; st.ribs.forEach(function (r) {
      if (!r.on) { if (r.h.length) { r.h.shift(); r.h.shift(); } r.off -= dt; if (B && r.off <= 0) { var d = {}; r.h = []; rear(st, d, B); r.x = d.x; r.y = d.y; r.z = .25 + R() * 1.5; r.on = true; r.life = 0; r.max = .55 + R() * .5; r.ph = R() * 6; r.acc = 0; } return; }
      r.life += dt; r.acc += dt; var n = 2, w = 1, dir = st.dirAt ? st.dirAt(r.x, r.y) : st.dir; for (var i = 0; i < n; i++) { WD.flow(sh && sh.on && sh.k > .3 && r.z < 2.1 ? sh : null, dir[0], dir[1], r.x, r.y, w, F2); var wv = Math.sin(r.life * 9 + r.ph) * .10, v = 7.5 + 3 * r.s; r.x += (F2[0] * v - dir[1] * wv * v) * dt / n; r.y += (F2[1] * v + dir[0] * wv * v) * dt / n; }
      r.z += Math.cos(r.life * 7 + r.ph) * dt * .5; if (r.acc > .014) { r.acc = 0; r.h.push([r.x, r.y, r.z]); if (r.h.length > 20) r.h.shift(); }
      if (r.life > r.max || !B || (B.polar ? st.wind(r.x, r.y) < .2 : r.x * B.dx + r.y * B.dy > B.f + .2)) { r.on = false; r.off = R() * .35; }
    });
  }
  function rain(st, dt) {
    var a = st.area, D = st.drops || (st.drops = []), n = Math.round(330 * st.rain * MR.quality.fx), i, d; while (D.length < n) D.push({ x: a[0] * 1.3 + R() * (a[1] - a[0]) * 1.3, y: a[2] + R() * (a[3] - a[2]) * 1.2, z: R() * 6.5, s: R(), r: 0 }); if (D.length > n) D.length = n;
    for (i = 0; i < D.length; i++) { d = D[i]; if (d.r > 0) { d.r -= dt * 5; if (d.r <= 0) { d.z = 5.5 + R(); d.x = a[0] * 1.3 + R() * (a[1] - a[0]) * 1.3; d.y = a[2] + R() * (a[3] - a[2]) * 1.2; } continue; } d.z -= (13 + 4 * d.s) * dt; d.x += st.rx * dt; if (d.z <= 0) { d.z = 0; d.r = 1; } }
  }
  function puff(st, l, dark) { if (st.smoke.length > 130 * MR.quality.fx) return; st.smoke.push({ x: l.x + l.lx * .25, y: l.y, z: st.wick + l.z0 + (dark ? .55 : .15), vx: 0, vy: 0, vz: .5 + R() * .35, r: .07 + R() * .05, g: dark ? .30 : .20, life: 0, max: dark ? 2.2 : 2.6, dark: dark, s: R(), rot: R() * 6, a: dark ? .34 : .30 }); }
  function extinguish(st, l) { l.out = true; for (var i = 0; i < 16; i++) { puff(st, l, 0); var p = st.smoke[st.smoke.length - 1]; if (p) { p.delay = i * .07; p.a *= 1 - i * .035; } } }
  function sparks(st, x, y, z, n, v, col) { for (var i = 0; i < n * MR.quality.fx; i++) { var a = R() * 6.28, q = R() * v; st.sparks.push({ x: x, y: y, z: z, vx: Math.cos(a) * q, vy: Math.sin(a) * q, vz: .6 + R() * v * 1.1, life: 0, max: .5 + R() * .8, col: col || [1, .58, .18], g: 2.4 }); } }
  function parts(st, dt) {
    var a = st.smoke, i, p; for (i = a.length - 1; i >= 0; i--) {
      p = a[i]; if (p.delay > 0) { p.delay -= dt; continue; } p.life += dt; if (p.life > p.max) { a.splice(i, 1); continue; }
      var w = st.wind(p.x, p.y), dir = st.dirAt ? st.dirAt(p.x, p.y) : st.dir, k = Math.min(1, dt * 4); p.vx += (dir[0] * w * 4.5 + Math.sin(p.life * 2.4 + p.s * 9) * .12 - p.vx) * k; p.vy += (dir[1] * w * 4.5 - p.vy) * k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.g * dt; p.rot += dt * .5;
    }
    a = st.sparks; for (i = a.length - 1; i >= 0; i--) { p = a[i]; p.life += dt; if (p.life > p.max) { a.splice(i, 1); continue; } p.vz -= p.g * dt; if (p.to) { var q = p.life / p.max; p.x = p.fx + (p.to[0] - p.fx) * q; p.y = p.fy + (p.to[1] - p.fy) * q; p.z = p.fz + (p.to[2] - p.fz) * q + Math.sin(q * Math.PI) * p.arc; } else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } }
  }
  /* شرارة تطير من شعلة إلى قنديل */
  function fly(st, a, b, dur, arc, n) { for (var i = 0; i < (n || 7); i++) st.sparks.push({ x: a[0], y: a[1], z: a[2], fx: a[0] + (R() - .5) * .1, fy: a[1], fz: a[2] + (R() - .5) * .1, to: b, arc: (arc || .7) * (.8 + R() * .4), life: -i * .022, max: dur * (.95 + R() * .1), col: [1, .62, .22], vz: 0, g: 0, big: i === 0 }); }
  /* ---------- رسم */
  function light(st, x, y) { var r = 0, L = st.lamps; for (var i = 0; i < L.length; i++) if (L[i].k > .02) { var dx = x - L[i].x, dy = y - L[i].y; r += L[i].k * L[i].fl / (.42 + dx * dx + dy * dy); } return r; }
  function draw(st, W, H, o) {
    o = o || {}; var S = st.S, i, l, t = st.t, bw = FX.T.w, bh = FX.T.h, k = bw / W, L = st.lamps, win = S.win;
    S.L.fill(0); if (st.fix) for (i = 0; i < st.fix.length; i++) S.L[i] = st.fix[i]; var smo = 0; L.forEach(function (l) { if (l.smoky && l.lit && !l.out) smo++; });
    L.forEach(function (l) { l.i = l.k * l.fl * (l.smoky ? .62 : 1); S.L[l.si] = l.i * (o.lampGain || 1); if (l.ember > .01) S.L[l.si] += 0; });
    SC.fit(S, bw, bh); if (st.shake > .01 && !MR.still) { S.fit[0] += Math.sin(t * 71) * .0016 * st.shake; S.fit[1] += Math.sin(t * 93 + 1) * .0016 * st.shake; } var fw = st.flagW, d0 = SC.project(S, 0, 0, 2), d1 = SC.project(S, st.dir[0], st.dir[1], 2);
    var O = { base: st.base * (o.base || 1), time: t, flash: st.flash, moon: st.moon, dawn: st.dawn, sway: [(d1[0] - d0[0]) / bw * .10 * fw, -(d0[1] - d1[1]) / bh * .10 * fw - .004 * fw, .0016 + .0055 * fw, 0] };
    if (S.mir && MR.quality.mir !== 0) mirror(st, O);
    FX.begin(bw, bh); SC.draw(S, O);
    if (S.mir && MR.quality.mir !== 0) FX.wet(S, t, st.gb, st.gk, st.gp, st.rain);
    var M = SC.mat(S);
    if (st.flags.length) { st.flags.forEach(function (f, i) { FX.pennant(f.p, f.h, f.l, f.w, st.dir, Math.min(1.1, fw * 1.15 + .02), t + i * 1.7, f.c, Math.min(.9, light(st, f.p[0], f.p[1]) * .35) + .12); }); FX.flushTris(M); }
    if (st.under) st.under(M);
    st.shields.forEach(function (s) { if (s.ga === undefined) FX.wake(M, s, [s.dx, s.dy], s.k * (.45 + .75 * (s.w || 0)) * (st.wakeK === undefined ? 1 : st.wakeK)); });
    // هالات النور ثم الدخان ثم اللهب
    var P, q; for (i = 0; i < L.length; i++) { l = L[i]; if (l.i > .01) { P = SC.project(S, l.x, l.y, st.wick + l.z0 + .28); q = l.i; FX.sprite(P[0], P[1], P[2] * 2.3, [.30 * q, .125 * q, .032 * q, 0], 3); FX.sprite(P[0], P[1], P[2] * .75, [.34 * q, .19 * q, .07 * q, 0], 0); } if (l.ember > .01) { P = SC.project(S, l.x, l.y, st.wick + l.z0 + .08); q = l.ember * (.75 + .25 * Math.sin(t * 3 + l.seed)); FX.sprite(P[0], P[1], P[2] * .85, [.05 * q, .14 * q, .42 * q, 0], 3); FX.sprite(P[0], P[1], P[2] * .11, [.45 * q, .70 * q, 1.0 * q, .5 * q], 0); } }
    for (i = 0; i < st.smoke.length; i++) { q = st.smoke[i]; if (q.delay > 0) continue; P = SC.project(S, q.x, q.y, q.z); var f = q.life / q.max, a = q.a * Math.min(1, q.life * 6) * (1 - f) * (1 - f), g = Math.min(1.1, light(st, q.x, q.y)); if (q.dark) FX.sprite(P[0], P[1], P[2] * q.r * 1.25, [.05 * a + .10 * a * g, .035 * a + .05 * a * g, .035 * a + .02 * a * g, a], 1, q.s, q.rot); else FX.sprite(P[0], P[1], P[2] * q.r, [(.24 + .34 * g) * a, (.29 + .22 * g) * a, (.40 + .10 * g) * a, a * .62], 1, q.s, q.rot); }
    FX.flushSprites();
    for (i = 0; i < L.length; i++) { l = L[i]; if (l.k > .02) { P = SC.project(S, l.x, l.y, st.wick + l.z0 - .02); FX.flame(P[0], P[1], (l.vf === undefined ? 1 : l.vf) * P[2] * st.flameH * (.35 + .75 * l.k) * (1 + (l.fl - 1) * .8), l.lx, l.ly, Math.min(1, l.k * 1.7), l.seed, l.smoky * .8, l.w); } }
    FX.flushFlames(t); drawDust(st, k); FX.flushSprites();
    if (st.over) { st.over(M, k); FX.flushSprites(); }
    var sh = st.shields.filter(function (s) { return s.k > .02; });
    FX.shields(M, sh, S.meta.cam, L.filter(function (l) { return l.i > .03; }).map(function (l) { return { x: l.x, y: l.y, z: st.wick + l.z0 + .28, i: Math.min(1.2, l.i) }; }), t, S);
    SC.fit(S, W, H);
  }
  /* المشهد مرة ثانية كما تراه كاميرا مقلوبة تحت الأرض: البلدة من صورتها، واللهب والدخان والشرر والكفّ من مواضعها الآن */
  function mirror(st, o) {
    var S = st.S, R = S.mir, T = FX.mirrorOn(), L = st.lamps, t = st.t, i, l, P, q; R.L.set(S.L); R.win = S.win; R.fit = S.fit.slice(); R.W = T.w; R.H = T.h;
    var sw = [o.sway[0], -o.sway[1], o.sway[2], 0], O = { base: o.base, time: o.time, flash: o.flash, moon: o.moon, sway: sw }; SC.draw(R, O);
    for (i = 0; i < L.length; i++) { l = L[i]; if (l.i > .01) { P = SC.project(R, l.x, l.y, -(st.wick + l.z0 + .28)); q = l.i * .48; FX.sprite(P[0], P[1], P[2] * 1.7, [.30 * q, .125 * q, .032 * q, 0], 3); } if (l.ember > .01) { P = SC.project(R, l.x, l.y, -(st.wick + l.z0 + .08)); q = l.ember * .7; FX.sprite(P[0], P[1], P[2] * .85, [.05 * q, .14 * q, .42 * q, 0], 3); } }
    FX.flushSprites();
    for (i = 0; i < L.length; i++) { l = L[i]; if (l.k > .02) { P = SC.project(R, l.x, l.y, -(st.wick + l.z0 - .02)); FX.flame(P[0], P[1], (l.vf === undefined ? 1 : l.vf) * P[2] * st.flameH * (.35 + .75 * l.k) * (1 + (l.fl - 1) * .8), l.lx, -l.ly, Math.min(1, l.k * 1.7) * .56, l.seed, l.smoky * .8, l.w, true); } }
    FX.flushFlames(t); O.only = 1; SC.draw(R, O); // الصحن يحجب أصل الشعلة لمن ينظر من تحت
    for (i = 0; i < st.smoke.length; i++) { q = st.smoke[i]; if (q.delay > 0) continue; P = SC.project(R, q.x, q.y, -q.z); var f = q.life / q.max, a = q.a * Math.min(1, q.life * 6) * (1 - f) * (1 - f) * .8; FX.sprite(P[0], P[1], P[2] * q.r, q.dark ? [.06 * a, .04 * a, .035 * a, a] : [.30 * a, .33 * a, .42 * a, a * .62], 1, q.s, q.rot); }
    for (i = 0; i < st.sparks.length; i++) { q = st.sparks[i]; if (q.life < 0) continue; P = SC.project(R, q.x, q.y, -q.z); a = q.to ? 1 : 1 - q.life / q.max; FX.sprite(P[0], P[1], P[2] * (q.big ? .085 : .034), [q.col[0] * a, q.col[1] * a, q.col[2] * a, 0], 0); }
    FX.flushSprites();
    var M = SC.mat(R), c = S.meta.cam; for (i = 8; i < 12; i++) M[i] = -M[i];
    if (st.flags.length) { st.flags.forEach(function (f, i) { FX.pennant(f.p, f.h, f.l, f.w, st.dir, Math.min(1.1, st.flagW * 1.15 + .02), t + i * 1.7, f.c, .3); }); FX.flushTris(M); }
    FX.shields(M, st.shields.filter(function (s) { return s.k > .02; }), [c[0], c[1], -c[2]], L.filter(function (l) { return l.i > .03; }).map(function (l) { return { x: l.x, y: l.y, z: st.wick + l.z0 + .28, i: Math.min(1.2, l.i) }; }), t, S, true);
    FX.mirrorOff();
  }
  function drawDust(st, k) {
    var dk = st.dk || 1, S = st.S, i, d, P, Q, g, a; for (i = 0; i < st.puffs.length; i++) { d = st.puffs[i]; if (d.a < .03) continue; P = SC.project(S, d.x, d.y, d.z); g = Math.min(1.5, light(st, d.x, d.y)); a = d.a * .16 * (st.pk || 1); FX.sprite(P[0], P[1], P[2] * (.75 + .7 * d.s), [(AMB[0] * 2.0 + .62 * g) * a, (AMB[1] * 2.0 + .33 * g) * a, (AMB[2] * 2.0 + .10 * g) * a, a * .30], 1, d.s, d.r + st.t * .4); }
    for (i = 0; i < st.dust.length; i++) {
      d = st.dust[i]; g = Math.min(2.2, light(st, d.x, d.y)); a = d.a * .46 * dk + .055 * (.3 + g) * (d.s > .55 ? 1 : 0); if (a < .012) continue; P = SC.project(S, d.x, d.y, d.z);
      var c = [(AMB[0] * 2.3 + .80 * g) * a, (AMB[1] * 2.3 + .47 * g) * a, (AMB[2] * 2.3 + .17 * g) * a, 0], sp = Math.hypot(d.vx, d.vy);
      if (sp > .8) { Q = SC.project(S, d.x - d.vx * .060, d.y - d.vy * .060, d.z - d.vz * .060); FX.streak(Q[0], Q[1], P[0], P[1], Math.max(.55, k * (.6 + .75 * d.s)), c); } else FX.sprite(P[0], P[1], Math.max(1, P[2] * .016), c, 0);
    }
    if (st.drops) for (i = 0; i < st.drops.length; i++) { d = st.drops[i]; P = SC.project(S, d.x, d.y, d.z); if (d.r > 0) { if (Math.hypot(d.x, d.y) > (st.floor || 99)) continue; a = d.r * .30; FX.sprite(P[0], P[1], P[2] * .06 * (1.5 - d.r), [.30 * a, .38 * a, .50 * a, 0], 0); continue; } Q = SC.project(S, d.x - st.rx * .035, d.y, d.z + .52); g = Math.min(1.2, light(st, d.x, d.y)) * .5; a = .085 + .07 * d.s; FX.streak(Q[0], Q[1], P[0], P[1], Math.max(.6, k * .8), [(.60 + g) * a, (.72 + g * .6) * a, (.95 + g * .2) * a, 0]); }
    st.ribs.forEach(function (r) { if (r.h.length < 3) return; var p = r.h.map(function (h) { var q = SC.project(S, h[0], h[1], h[2]); return [q[0], q[1], 1]; }), m = r.h[r.h.length >> 1], g = Math.min(1.6, light(st, m[0], m[1])), a = .24 + .16 * r.s; FX.ribbon(p, k * (1.8 + 2.6 * r.s), [(.42 + .55 * g) * a, (.52 + .32 * g) * a, (.72 + .10 * g) * a, 0]); });
    st.petals.forEach(function (d) { var a = Math.min(1, d.a * 1.3) * (Math.hypot(d.vx, d.vy) > .5 ? 1 : .0); if (a < .03) return; var P = SC.project(S, d.x, d.y, d.z), g = Math.min(1.5, light(st, d.x, d.y)); FX.sprite(P[0], P[1], P[2] * (.045 + .03 * d.s), [.16 + .70 * g, .05 + .12 * g, .13 + .20 * g, a], 5, Math.abs(Math.cos(d.tilt)), d.q); });
    for (i = 0; i < st.sparks.length; i++) { d = st.sparks[i]; if (d.life < 0) continue; P = SC.project(S, d.x, d.y, d.z); a = d.to ? 1 : 1 - d.life / d.max; FX.sprite(P[0], P[1], P[2] * (d.big ? .085 : .034), [d.col[0] * a, d.col[1] * a, d.col[2] * a, 0], 0); if (d.big) FX.sprite(P[0], P[1], P[2] * .55, [.35 * a, .17 * a, .05 * a, 0], 3); }
  }
  /* اللوحات تحت القناديل */
  function labels(st) { // كل لوحة معلقة بسلسلتين تحت صحن قنديلها هي، فهما قطعة واحدة
    var S = st.S, u = UI.u, x = UI.x; st.lamps.slice().sort(function (a, b) { return b.y - a.y; }).forEach(function (l) {
      if (l.la <= .01 || !l.t) return; var top = st.wick + l.z0, P = SC.project(S, l.x, l.y, top - .13), Q = SC.project(S, l.x, l.y, top - .30), z = UI.labelSizeOf(l), y = Q[1], X = Math.max(z.w / 2 + 4 * u, Math.min(UI.W - z.w / 2 - 4 * u, P[0])), r = P[2] * .24;
      x.save(); x.globalAlpha = l.la; x.lineCap = 'round'; [-1, 1].forEach(function (s) { var a = P[0] + s * r * .92, b = X + s * Math.min(z.w * .30, r * 1.5); x.strokeStyle = 'rgba(15,8,3,.85)'; x.lineWidth = 5 * u; x.beginPath(); x.moveTo(a, P[1]); x.lineTo(b, y + 4 * u); x.stroke(); x.strokeStyle = l.out ? '#8a6a3c' : '#f0b860'; x.lineWidth = 2.4 * u; x.setLineDash([3.2 * u, 2.6 * u]); x.beginPath(); x.moveTo(a, P[1]); x.lineTo(b, y + 4 * u); x.stroke(); x.setLineDash([]); }); x.restore();
      var cv = l.out ? 0 : l.cv || 0; if (cv > .05) { x.save(); x.globalAlpha = l.la * cv; x.strokeStyle = '#fff0c4'; x.shadowColor = '#ffb347'; x.shadowBlur = 18 * u * UI.dpr; x.lineWidth = 3.4 * u; x.beginPath(); UI.round(X - z.w / 2 - 2 * u, y - 2 * u, z.w + 4 * u, z.h + 4 * u, 13 * u); x.stroke(); x.restore(); } // القنديل المستور تتوهج لوحته معه
      UI.label(l, X, y, { a: l.la, k: .92 + .08 * l.la + .05 * cv, dim: l.out && !l.ember, col: l.ember > .3 ? '#a9ccff' : null }); l.box = [X, y, z.w, z.h];
      if (l.note && l.na > .01) { var n = UI.tagSize(l.note); UI.tag(l.note, Math.max(n.w / 2 + 4 * u, Math.min(UI.W - n.w / 2 - 4 * u, X)), y + z.h + n.h / 2 - 1 * u, l.na * l.la, l.noteCol); }
    });
  }
  return { create: create, lamp: lamp, update: update, draw: draw, labels: labels, extinguish: extinguish, sparks: sparks, fly: fly, puff: puff, light: light };
})();
