/* المستوى الصعب: الفنار. ذراع ريح تدور، والمعيار يتغير، فما تركته قبل قليل قد تحميه الآن */
MR.Hard = function (game, scene, qs) {
  var ST = MR.Stage, WD = MR.Wind, SC = MR.Scene, UI = MR.UI, AU = MR.Audio, FX = MR.FX, SM = MR.Storm, SP = scene.meta.spots, self = this;
  var st = this.st = ST.create(scene, { base: scene.meta.env ? 1.12 : 1.7, area: [-6.1, 6.1, -5.8, 5.6], flags: [] }); st.floor = 5.95; st.rain = .4; st.dk = scene.meta.env ? .36 : .8; st.pk = scene.meta.env ? .20 : 1;
  var sh = { x: 0, y: -4.4, dx: 1, dy: 0, k: 0, on: false, w: 0, sz: SM.K.sz }, s2 = { x: 0, y: 4.4, dx: -1, dy: 0, k: 0, on: false, w: 0, sz: SM.K.sz }; st.shields = [sh, s2];
  var turns = []; qs.forEach(function (q, i) { q.criteria.forEach(function (c, j) { turns.push({ q: q, qi: i, c: j, text: c, first: j === 0, last: j === q.criteria.length - 1 }); }); });
  var idx = 0, phase = '', pt = 0, S = null, dl = null, pend = null, tab = { q: '', a: 0, s: 0 }, slow = 0, cast = null, gate = this.gate = new MR.Gate(game, { y: .60, text: 'اقرأ المعيار والعبارات، ثم اضغط الزر', soon: 'العاصفة قادمة' }), order = 0, hintA = 0, hint = '', beam = 0, bk = 0, bolt = 5, lens = .8, twin = 0, lampsOf = -1;
  this.hud = true; this.count = turns.length; this.index = function () { return idx; }; this.score = { sum: 0, total: 0, rescue: 0, twin: 0, right: [], review: [], g: [] }; this.vig = scene.meta.env ? .55 : .95;
  function set(p) { phase = self.phase = p; pt = 0; }
  function plan(i) { var q = qs[i]; cast = SM.cast(q.items, q.criteria.length, SP.length); return SM.dealer(SP, cast, q.criteria.length, Math.random); }
  this.start = function () { idx = 0; pend = plan(0); set('deal'); };
  var live = this.live = function () { return st.lamps.filter(function (l) { return !l.gone; }); };
  function begin() {
    var T = turns[idx]; if (lampsOf !== T.qi) { st.lamps.forEach(function (l) { l.gone = true; l.note = ''; }); dl.cast.forEach(function (x, i) { var l = ST.lamp(SP[dl.pos[i]], x.t, true, ''); l.si = dl.pos[i]; l.tags = x.tags; l.h = 0; l.min = 1; st.lamps.push(l); }); lampsOf = T.qi; }
    var o = dl.turns[T.c]; S = SM.make(o); live().forEach(function (l, i) { l.ok = o.truth[i]; l.note = ''; l.saved = false; l.done = false; l.lk = false; });
    tab = { q: asks(T.text) ? T.text : 'استر: ' + T.text, a: 0, s: 0 }; order = 0; beam = -.9; gate.reset(); set('beam'); if (idx > 0) AU.play('stone');
  }
  st.wind = function (x, y) { return phase === 'storm' ? Math.max(.10, SM.arm(S, x, y)) : .10; };
  st.dirAt = function (x, y) { if (S && phase === 'storm') return SM.dir(S, x, y); var r = Math.hypot(x, y) || 1; return [-y / r, x / r]; };
  st.band = function () { return phase === 'storm' && S.pw > .2 ? { polar: true, f: SM.front(S), rot: S.rot, A: SM.K.A, dbl: S.dbl } : null; };
  function asks(t) { return /[؟?]\s*$/.test(t); } // كُتب سؤالًا لا وصفًا، فلا يُقال «هذا ما أركان الصلاة؟»
  function why(l) { var T = turns[idx]; if (asks(T.text)) return l.ok ? 'هذه إجابة صحيحة' : 'ليست إجابة هذا السؤال'; var k = l.tags.filter(function (t) { return t > 0 && t !== T.c + 1; })[0]; return l.ok ? 'هذا ' + T.text : k ? 'هذا ' + T.q.criteria[k - 1] : 'ليس ' + T.text; }
  this.update = function (dt) {
    var real = dt; if (slow > 0) { slow -= real; dt *= .40; } pt += dt; hint = ''; tab.s += (1 - tab.s) * Math.min(1, dt * 4); tab.a = Math.min(1, tab.a + dt * 2.5);
    if (pend) { var r = pend(); if (r) { dl = r; dl.cast = cast; pend = null; } }
    st.lamps = st.lamps.filter(function (l) { if (!l.gone) return true; l.la = Math.max(0, l.la - dt * 3); l.lit = false; l.ember *= Math.exp(-dt * 3); return l.la > 0 || l.k > .02 || l.ember > .02; });
    var L = live(), T = turns[idx]; L.forEach(function (l) { if (phase !== 'beam' && l.la < 1) l.la = Math.min(1, l.la + dt * 3); l.na = Math.max(0, Math.min(1, (l.na || 0) + (l.note ? dt * 4 : -dt * 4))); l.dir = st.dirAt(l.x, l.y); });
    if (phase === 'deal' && dl && !pend && pt > .5) begin();
    else if (phase === 'beam') { // شعاع الفنار يمر على القناديل فيضيئها
      bk += (1 - bk) * Math.min(1, dt * 4); beam += dt * 3.0; gate.update(dt, false); L.forEach(function (l) { var a = Math.atan2(l.y, l.x); if (a < 0) a += 6.283; if (!l.lk && beam > a) { l.lk = true; if (!l.lit || l.out) { AU.play('ignite', l.x / 6); ST.sparks(st, l.x, l.y, st.wick + .2, 10, .9); } l.lit = true; l.out = false; l.h = 1; l.ember = 0; } if (l.lk) l.la = Math.min(1, l.la + dt * 3); }); if (beam > 6.6) set('calm');
    } else if (phase === 'calm') {
      L.forEach(function (l) { l.w = .06; }); hint = T.first ? '' : S.dbl ? 'العاصفة ذراعان الآن، ومعك كفّ ثانٍ في الجهة المقابلة' : 'تغيّر المعيار: قنديل تركته قد تحميه الآن'; if (gate.update(dt, true)) { set('storm'); AU.play('thunder'); st.flash = .5; st.shake = 1; }
    } else if (phase === 'storm') {
      var fin = SM.step(S, sh, dt, function (i) { var l = L[i]; l.out = true; ST.extinguish(st, l); AU.play(l.ok ? 'ember' : 'out', l.x / 6); if (l.ok) { l.ember = 1; l.note = why(l); l.noteCol = '#bcd8ff'; } }), both = 0;
      S.L.forEach(function (m, i) { var l = L[i]; l.w = m.w; l.h = m.h; if (l.ok && m.raw > .5 && m.c > .6) both++; if (!m.out && m.h < .32 && m.raw > .4 && m.c > .55 && !l.saved && l.ok) { l.saved = true; self.score.rescue++; slow = .45; AU.play('rescue', l.x / 6); ST.sparks(st, l.x, l.y, st.wick + .3, 14, 1); } });
      if (both > 1) { twin += dt; if (twin > .3 && !S.tw) { S.tw = 1; self.score.twin++; } } else twin = 0; bolt -= dt; if (bolt < 0) { bolt = 7 + Math.random() * 5; st.flash = .42; AU.play('thunder'); st.shake = .7; } if (fin) { set('after'); L.forEach(function (l) { l.w = 0; }); }
    } else if (phase === 'after') {
      L.forEach(function (l, i) { if (l.done || pt < .3 + i * .10) return; l.done = true; var good = l.ok ? !l.out : l.out; self.score.total++; var g = self.score.g[idx] = self.score.g[idx] || [0, L.length]; if (good) { g[0]++; self.score.sum++; self.score.right.push(l.t); if (l.ok) { AU.play('good', l.x / 6, order++); ST.sparks(st, l.x, l.y, st.wick + .3, 6, .8); } } else { self.score.review.push([l.t, why(l), l.ok]); l.note = why(l); l.noteCol = l.ok ? '#bcd8ff' : '#ffb089'; } });
      if (pt > (L.some(function (l) { return l.note; }) ? 4.2 : 2.6)) { idx++; if (idx >= turns.length) { set('end'); game.levelDone(self); } else if (turns[idx].qi !== lampsOf) { set('deal'); } else begin(); }
      if (T.last && pt < dt * 1.5 && turns[idx + 1]) { dl = null; pend = plan(turns[idx + 1].qi); }
    }
    var storm = phase === 'storm' ? 1 : 0; if (phase !== 'beam') bk += ((phase === 'calm' ? .55 : .22) - bk) * Math.min(1, dt * 2), beam += dt * .5;
    sh.dx = 0; var d = S ? SM.dir(S, sh.x, sh.y) : [1, 0]; sh.dx = d[0]; sh.dy = d[1]; sh.w = S && storm ? SM.arm(S, sh.x, sh.y) : 0; s2.x = -sh.x; s2.y = -sh.y; s2.dx = -d[0]; s2.dy = -d[1]; s2.on = sh.on && S && S.dbl && (phase === 'storm' || phase === 'calm'); s2.w = sh.w;
    st.rain += ((storm ? 1 : .45) - st.rain) * Math.min(1, dt * .8); AU.V.rain = st.rain * .8; AU.V.sea = .8; AU.V.wind = storm ? .55 + .4 * Math.max.apply(null, S.L.map(function (m) { return m.raw || 0; })) : .22; AU.V.pan = storm ? Math.cos(SM.front(S)) * .8 : 0; AU.V.flame = 0;
    lens += ((phase === 'beam' ? 1.25 : .85) - lens) * Math.min(1, dt * 3); scene.win[0] = lens * (1 + .04 * Math.sin(st.t * 2.2)); hintA += ((hint ? 1 : 0) - hintA) * Math.min(1, real * 6); if (hint) self._h = hint; L.forEach(function (l) { var c = S && (phase === 'storm' || phase === 'calm') && SM.cover(S, sh, l.x, l.y) > .5 ? 1 : 0; l.cv = (l.cv || 0) + (c - (l.cv || 0)) * Math.min(1, dt * 12); }); ST.update(st, dt);
  };
  this.press = function () { if (phase === 'calm' || phase === 'beam') gate.press(); };
  this.idle = function (dt) { st.rain = Math.max(.2, st.rain - dt * .3); AU.V.wind *= .97; AU.V.rain *= .98; beam += dt * .5; ST.update(st, dt); };
  this.pointer = function (x, y, on) { var P = SC.unproject(scene, x, y - (game.touch ? UI.hand() : 0), .95), r = Math.hypot(P[0], P[1]); if (r > 5.6) { P[0] *= 5.6 / r; P[1] *= 5.6 / r; } if (r < 1.6) { P[0] *= 1.6 / (r || 1); P[1] *= 1.6 / (r || 1); } sh.x = P[0]; sh.y = P[1]; sh.on = on && (phase === 'storm' || phase === 'calm'); };
  this.key = function (dx, dy) { // يمين ويسار حول الحلقة
    var L = live(), a = Math.atan2(sh.y, sh.x), front = Math.sin(a) < 0 ? 1 : -1, sg = dx ? dx * front : dy * (Math.cos(a) > 0 ? 1 : -1), b = null, bd = 9; L.forEach(function (l) { var d = SM.dir(S, l.x, l.y), t = Math.atan2(l.y - d[1] * 1.0, l.x - d[0] * 1.0), g = SM.norm(t - a) * sg; if (g > .12 && g < bd) { bd = g; b = [l.x - d[0] * 1.0, l.y - d[1] * 1.0]; } }); if (b) { sh.x = b[0]; sh.y = b[1]; sh.on = true; }
  };
  /* ذراع الريح على الأرض، ثم شعاع الفنار فوق الجميع */
  st.under = function (M) {
    if (phase === 'calm' && S) { // قبل الهبوب: أين تبدأ العاصفة وفي أي اتجاه تدور
      var gk = .30 + .5 * gate.k(), z; for (z = 0; z < (S.dbl ? 2 : 1); z++) for (var v = 0; v < 5; v++) { var ph = (st.t * .55 + v / 5) % 1, c0 = SM.front(S) + z * Math.PI + S.rot * (ph * 1.0 - .55), al = Math.sin(ph * Math.PI) * gk, w0 = S.rot * .11; chev(c0, w0, al); }
      FX.flushTris(M); return;
    }
    if (phase !== 'storm' || S.pw < .02) return; var A = SM.K.A, n = 12; for (var q = 0; q < (S.dbl ? 2 : 1); q++) { var f = SM.front(S) + q * Math.PI; for (var i = -3; i < n; i++) { var a = f - S.rot * A * i / n, b = f - S.rot * A * (i + 1) / n, ka = K(i / n) * S.pw, kb = K((i + 1) / n) * S.pw; quad(M, a, b, 1.5, 6.0, scene.meta.env ? [.13, .20, .30] : [.20, .30, .46], ka, kb); } } FX.flushTris(M);
    function K(u) { return u < 0 ? .10 * Math.max(0, 1 + u * 4) : (.80 * Math.pow(1 - u, 1.5) + .12) * (u > .98 ? 0 : 1); }
  };
  function chev(a, w, k) { // سهم مقوّس على حافة الحلقة
    function P(t, r) { return [Math.cos(t) * r, Math.sin(t) * r * .93, .04]; } var C = [.50 * k, .74 * k, 1.05 * k, 0], m = 5.0, h = .55, g = w * .62; [-1, 1].forEach(function (s) { FX.tri(P(a, m + s * h), P(a + g, m + s * h), P(a + w, m), C, C, C); FX.tri(P(a + g, m + s * h), P(a + w + g, m), P(a + w, m), C, C, C); });
  }
  function quad(M, a, b, r0, r1, c, ka, kb, z) { z = z || .035; function P(t, r) { return [Math.cos(t) * r, Math.sin(t) * r, z]; } function C(k) { return [c[0] * k, c[1] * k, c[2] * k, 0]; } var m = (r0 + r1) / 2; FX.tri(P(a, r0), P(a, m), P(b, r0), C(ka * .25), C(ka), C(kb * .25)); FX.tri(P(a, m), P(b, m), P(b, r0), C(ka), C(kb), C(kb * .25)); FX.tri(P(a, m), P(a, r1), P(b, m), C(ka), C(ka * .35), C(kb)); FX.tri(P(a, r1), P(b, r1), P(b, m), C(ka * .35), C(kb * .35), C(kb)); }
  st.over = function (M) { // شعاعان متقابلان من العدسة
    if (bk < .02) return; for (var q = 0; q < 2; q++) for (var i = -9; i < 9; i++) { var w = .021, a = beam + q * Math.PI + i * w, b = a + w, ka = .5 + .5 * Math.cos(i / 9 * Math.PI), kb = .5 + .5 * Math.cos((i + 1) / 9 * Math.PI), k = .34 * bk, R1 = 13; function P(t, r, z) { return [Math.cos(t) * r, Math.sin(t) * r, z]; } function C(v) { return [1.0 * v * k, .80 * v * k, .50 * v * k, 0]; } FX.tri(P(a, .5, 1.4), P(a, R1, 1.9), P(b, .5, 1.4), C(ka), C(0), C(kb)); FX.tri(P(a, R1, 1.9), P(b, R1, 1.9), P(b, .5, 1.4), C(0), C(0), C(kb)); } FX.flushTris(M);
  };
  this.draw = function (W, H) { if (phase !== 'storm' && phase !== 'calm') sh.on = false; ST.draw(st, W, H, { lampGain: .82 }); };
  this.ui = function () { ST.labels(st); if (tab.q) UI.tablet(tab.q, null, tab.a, tab.s); gate.ui(phase === 'beam' && pt > .4 || phase === 'calm', phase === 'calm' && !turns[idx].first ? self._h : ''); };
  this.debug = function () { return { phase: phase, pt: pt, idx: idx, S: S, sh: sh, dl: dl, turns: turns }; };
};
