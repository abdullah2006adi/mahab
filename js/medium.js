/* المستوى المتوسط: الأسطح. الشعلة تميل مع الريح فتشعل ما تميل إليه: افتح لها طريق الصواب، وسُدّ عنها طريق الخطأ */
MR.Medium = function (game, scene, qs) {
  var ST = MR.Stage, WD = MR.Wind, SC = MR.Scene, UI = MR.UI, AU = MR.Audio, SP = scene.meta.spots, FX = MR.FX, SR = MR.Spread, self = this;
  var st = this.st = ST.create(scene, { base: scene.meta.env ? 1.2 : 1.25, area: [-8.4, 8.4, -5.2, 4.6], flags: scene.meta.env ? [] : [{ p: [-2.70, 5.30, 2.35], h: 1.15, l: 1.5, w: .5, c: [.92, .30, .16] }, { p: [3.25, 4.12, 2.65], h: 1.15, l: 1.5, w: .5, c: [.92, .30, .16] }] });
  var sh = { x: 0, y: -1.2, dx: 1, dy: 0, k: 0, on: false, w: 0, sz: SR.K.sz }; st.shields = [sh]; st.dk = .5;
  var idx = 0, phase = '', pt = 0, S = null, dl = null, tab = { q: '', a: 0, s: 0 }, slow = 0, pw = 0, order = 0, hintA = 0, hint = '', LIM = 60, cast = null, gate = this.gate = new MR.Gate(game, { text: 'اقرأ الموقف والعبارات، ثم انقر لتهب الريح' }), hold = 0, twin = 0, tips = 0, pend = null, winK = 0;
  this.hud = true; if (scene.meta.env) this.vig = .42; this.count = qs.length; this.index = function () { return idx; }; this.score = { sum: 0, total: 0, rescue: 0, twin: 0, right: [], review: [], g: [] };
  function set(p) { phase = self.phase = p; pt = 0; }
  /* توزيع القناديل يُحسب محاولة واحدة في كل إطار، فلا تتوقف الحركة */
  function plan(i) { var q = qs[i], f = qs.length > 1 ? i / (qs.length - 1) : 0; cast = MR.some(q.items, i === 0 ? 4 : 5); return SR.dealer(SP, ['src'].concat(cast.map(function (x) { return x.ok ? 'ok' : 'no'; })), { centres: [0, 1, 4, 5], om: .19 + .05 * f, hand: { v: 2.6, re: .55 } }, Math.random); }
  this.start = function () { idx = 0; pend = plan(0); set('deal'); tab = { q: qs[0].q, board: qs[0].board, a: 0, s: 0 }; };
  function next() {
    var q = qs[idx], d = dl, items = [{ t: '', ok: true, src: true }].concat(cast); st.lamps.forEach(function (l) { l.gone = true; l.note = ''; });
    S = SR.make(d); S.L.forEach(function (m, i) { var x = items[i], l = ST.lamp(SP[d.pick[i]], x.t, x.ok, x.why); l.si = d.pick[i]; l.m = m; m.v = l; l.src = !!x.src; l.wait = x.src ? .5 : 0; l.h = 1; l.min = 1; l.del = .7 + i * .12; st.lamps.push(l); });
    st.dir = [Math.cos(S.th), Math.sin(S.th)]; tab = { q: q.q, board: q.board, a: 0, s: 0 }; order = 0; hold = 0; gate.reset(); set('calm');
  }
  var live = this.live = function () { return st.lamps.filter(function (l) { return !l.gone; }); };
  st.wind = function (x) { return pw * (SR.K.w + .10 * Math.sin(st.t * 1.7 + x * .5)) + .06; };
  st.band = function () { return pw > .4 ? { dx: st.dir[0], dy: st.dir[1], f: 9.5, band: 17 } : null; };
  function ev(n, m, from) {
    var l = m.v; if (n === 'lit') { l.lit = true; l.out = false; l.ember = 0; l.smoky = m.ok ? 0 : 1; if (!m.ok) l.bad = true; AU.play('ignite', l.x / 6); if (m.ok) AU.play('good', l.x / 6, order++); else AU.play('smoky', l.x / 6); ST.sparks(st, l.x, l.y, st.wick + .2, m.ok ? 16 : 10, 1, m.ok ? null : [1, .3, .08]); if (!m.ok) { l.note = l.why || 'هذا خطأ'; l.noteCol = '#ffb089'; l.nt = 4.2; } }
    if (n === 'dead') { l.out = true; l.lit = false; ST.extinguish(st, l); AU.play(m.ok ? 'ember' : 'out', l.x / 6); if (m.ok) l.ember = .7; l.smoky = 0; l.out = false; }
    if (n === 'cut' && !m.ok && m.c > .5 || n === 'cut' && !m.ok && from && from.c > .5) { self.score.rescue++; slow = .45; AU.play('rescue', l.x / 6); }
  }
  this.update = function (dt) {
    var real = dt; if (slow > 0) { slow -= real; dt *= .38; } pt += dt; tab.s += (1 - tab.s) * Math.min(1, dt * 4); tab.a = Math.min(1, tab.a + dt * 2.5); hint = '';
    if (pend) { var r = pend(); if (r) { dl = r; pend = null; } }
    st.lamps = st.lamps.filter(function (l) { if (!l.gone) return true; l.la = Math.max(0, l.la - dt * 3); l.lit = false; l.ember *= Math.exp(-dt * 3); return l.la > 0 || l.k > .02 || l.ember > .02; });
    var L = live(); L.forEach(function (l) { if (l.wait > 0) { l.wait -= dt; if (l.wait <= 0) { l.lit = true; AU.play('ignite', l.x / 6); ST.sparks(st, l.x, l.y, st.wick + .2, 14, 1); } } if (l.del > 0) l.del -= dt; else if (l.la < 1) l.la = Math.min(1, l.la + dt * 3.2); if (l.nt > 0) { l.nt -= dt; if (l.nt <= 0 && phase === 'wind') l.note = ''; } l.na = Math.max(0, Math.min(1, (l.na || 0) + (l.note ? dt * 4 : -dt * 4))); });
    var want = phase === 'wind' ? 1 : 0; pw += (want - pw) * Math.min(1, dt * (want ? 1.4 : .9)); self.pw = pw;
    if (phase === 'deal' && dl && !pend && pt > .4) next();
    else if (phase === 'calm') {
      pw = Math.max(pw, gate.k() * .35); if (gate.update(dt, pt > 1.6)) { set('wind'); tips = idx === 0 ? 0 : 9; }
    } else if (phase === 'wind') {
      if (game.kb) sh.on = !game.down; // بلوحة المفاتيح: المسافة ترفع الكفّ ما دامت مضغوطة
      if (pw > .5) SR.step(S, sh, dt, ev); st.dir = [Math.cos(S.th), Math.sin(S.th)]; sh.dx = st.dir[0]; sh.dy = st.dir[1]; sh.w = pw * .8;
      S.L.forEach(function (m) { var l = m.v; l.w = (m.lit ? m.w || 0 : 0) * pw; l.h = m.lit ? .35 + .65 * m.h : l.h; l.g = m.g; if (m.hit && Math.random() < dt * (16 + 26 * m.g)) { var f = m.hit; ST.fly(st, [f.x + st.dir[0] * .35, f.y + st.dir[1] * .35, st.wick + .32], [m.x, m.y, st.wick + .08], .34, .22, 1); } });
      var cov = S.L.filter(function (m) { return m.c > .6 && (m.lit || m.from); }).length; if (cov > 1) { twin += dt; if (twin > .5 && !S.tw) { S.tw = 1; self.score.twin++; } } else twin = 0;
      if (idx === 0) hint = pt < 1.2 ? '' : pt < 7.5 ? 'الشعلة تميل مع الريح، فتشعل ما تميل إليه' : pt < 15 ? 'افتح لها طريق الصواب، واسترها إذا مالت إلى الخطأ' : '';
      var w = SR.won(S); hold = w ? hold + dt : 0; if (hold > .9 || pt > LIM) finish();
    } else if (phase === 'after') {
      L.forEach(function (l, i) { l.w *= .9; }); if (pt > 5.2) { idx++; if (idx >= qs.length) { set('end'); game.levelDone(self); } else set('deal'); }
    }
    AU.V.flame = Math.min(1, L.reduce(function (a, l) { return a + l.k * l.w; }, 0) * .35); AU.V.wind = pw * .62; AU.V.pan = -st.dir[0] * .7; AU.V.sea = .25;
    st.flagW += ((.12 + pw * .8) - st.flagW) * Math.min(1, dt * 3); winK += ((phase === 'after' ? .85 : .5) - winK) * Math.min(1, dt); for (var wi = 0; wi < 4; wi++) scene.win[wi] = winK;
    hintA += ((hint ? 1 : 0) - hintA) * Math.min(1, real * 6); if (hint) self._h = hint; if (S) S.L.forEach(function (m) { var l = m.v, c = phase === 'wind' && m.lit && SR.cover(S, sh, m) > .5 ? 1 : 0; if (l) l.cv = (l.cv || 0) + (c - (l.cv || 0)) * Math.min(1, dt * 12); }); ST.update(st, dt);
  };
  function finish() {
    var sc = self.score, g = [0, 0]; S.L.forEach(function (m) { var l = m.v; if (m.src) return; g[1]++; sc.total++; var v = m.ok ? (m.lit ? 1 : 0) : m.lit ? 0 : l.bad ? .5 : 1; sc.sum += v; g[0] += v; if (v === 1) sc.right.push(l.t); else sc.review.push([l.t, l.why, l.ok]); if (l.why) { l.note = l.why; l.noteCol = l.ok ? '#ffe2ae' : '#ffc6a3'; l.nt = 0; } }); sc.g[idx] = g; set('after'); AU.play(g[0] === g[1] ? 'win' : 'good', 0, 2); if (idx + 1 < qs.length) { dl = null; pend = plan(idx + 1); }
    if (g[0] === g[1]) S.L.forEach(function (m) { if (m.lit) ST.sparks(st, m.x, m.y, st.wick + .3, 14, 1.2); });
  }
  this.press = function () { if (phase === 'calm') gate.press(); };
  this.idle = function (dt) { pw *= .97; ST.update(st, dt); };
  this.pointer = function (x, y, on) { var P = SC.unproject(scene, x, y - (game.touch ? 44 * UI.u : 0), .95), a = st.area; sh.x = WD.clamp(P[0], a[0], a[1]); sh.y = WD.clamp(P[1], a[2], a[3]); sh.on = on && (phase === 'wind' || phase === 'calm'); };
  this.key = function (dx, dy) {
    var d = st.dir, b = null, bs = 1e9, cx = sh.x + d[0], cy = sh.y + d[1]; live().forEach(function (l) { var x = l.x - cx, y = l.y - cy, f = x * dx + y * dy; if (f < .35) return; var s = f + Math.abs(x * dy - y * dx) * 1.7; if (s < bs) { bs = s; b = l; } }); if (b) { sh.x = b.x - d[0]; sh.y = b.y - d[1]; sh.on = true; }
  };
  /* مروحة ضوء على السطح تبين إلى أين تميل كل شعلة، وظل باهت يسبقها إلى حيث ستدور */
  st.under = function (M) {
    var pw = Math.max(self.pw || 0, phase === 'calm' ? .8 * Math.min(1, Math.max(0, pt - .8)) + .2 * gate.k() : 0); if (pw < .05 || !S) return; S.L.forEach(function (m) { // قبل الهبوب تُرى الجهة التي ستميل إليها الشعلة أولًا
      if (!m.lit || m.v.k < .2) return; var o = (1 - m.c) * pw, bad = !m.ok, R = SR.K.reach * (.55 + .45 * o), sg = S.om < 0 ? -1 : 1, hot = m.aim ? .5 + .5 * m.aim.g : 0, c0 = bad ? [.85, .16, .05] : [.95, .46, .13], n = 8, z = .035, a0 = S.th - SR.K.half, k = o * (.40 + .34 * hot);
      function P(a, r) { return [m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, z]; } function C(f) { return [c0[0] * k * f, c0[1] * k * f, c0[2] * k * f, 0]; }
      for (var i = 0; i < n; i++) { var a = a0 + SR.K.half * 2 * i / n, b = a0 + SR.K.half * 2 * (i + 1) / n, ea = 1 - Math.pow(Math.abs(i / n * 2 - 1), 3) * .75, eb = 1 - Math.pow(Math.abs((i + 1) / n * 2 - 1), 3) * .75; FX.tri(P(a, .3), P(a, R * .72), P(b, .3), C(ea), C(.62 * ea), C(eb)); FX.tri(P(a, R * .72), P(b, R * .72), P(b, .3), C(.62 * ea), C(.62 * eb), C(eb)); FX.tri(P(a, R * .72), P(a, R), P(b, R * .72), C(.62 * ea), C(0), C(.62 * eb)); FX.tri(P(a, R), P(b, R), P(b, R * .72), C(0), C(0), C(.62 * eb)); }
      var q = pw * .13, e = S.th + sg * SR.K.half; for (i = 0; i < 5; i++) { var A = e + sg * .5 * i / 5, B = e + sg * .5 * (i + 1) / 5, f = 1 - i / 5, g = 1 - (i + 1) / 5; FX.tri(P(A, .4), P(A, R * .9), P(B, .4), [q * f, q * f * .8, q * f * .9, 0], [0, 0, 0, 0], [q * g, q * g * .8, q * g * .9, 0]); FX.tri(P(A, R * .9), P(B, R * .9), P(B, .4), [0, 0, 0, 0], [0, 0, 0, 0], [q * g, q * g * .8, q * g * .9, 0]); }
    }); FX.flushTris(M);
  };
  this.draw = function (W, H) { if (phase !== 'wind' && phase !== 'calm') sh.on = false; ST.draw(st, W, H, {}); };
  this.ui = function () {
    ST.labels(st); var x = UI.x; if (S && phase === 'wind') S.L.forEach(function (m) { if (m.lit || m.g < .04) return; var l = m.v, P = SC.project(scene, l.x, l.y, st.wick + .12), r = 21 * UI.u; x.save(); x.lineCap = 'round'; x.lineWidth = 4 * UI.u; x.strokeStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(P[0], P[1], r, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,190,90,.95)'; x.beginPath(); x.arc(P[0], P[1], r, -Math.PI / 2, -Math.PI / 2 + m.g * 6.283); x.stroke(); x.restore(); });
    UI.tablet(tab.q, tab.board, tab.a, tab.s); gate.ui(phase === 'calm' && pt > .3, idx === 0 ? 'الريح تنقل الشعلة من قنديل إلى آخر، فافتح لها طريق الصواب. انقر لتبدأ' : ''); if (hintA > .02) UI.tag(self._h, UI.W / 2, UI.H - 34 * UI.u, hintA, '#ffe9c4', 19);
  };
  this.debug = function () { return { phase: phase, pt: pt, idx: idx, S: S, sh: sh, dl: dl }; };
};
