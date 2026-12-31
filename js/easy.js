/* المستوى السهل: الفناء. استر الصحيح، واترك الخطأ للريح */
MR.Easy = function (game, scene, qs) {
  var ST = MR.Stage, WD = MR.Wind, SC = MR.Scene, UI = MR.UI, AU = MR.Audio, SP = scene.meta.spots, self = this;
  var ANG = [0, Math.PI], SZ = 1.4, SLOW = 2.0; // الريح من اليمين أو من اليسار فقط، والكفّ عريض، وكل توزيع تكفيه يد بطيئة تعرف الجواب
  var st = this.st = ST.create(scene, { base: 1.55, flags: MR.courtFlags() });
  var sh = { x: 0, y: -1.2, dx: 1, dy: 0, k: 0, on: false, w: 0, sz: SZ }; st.shields = [sh]; var gate = this.gate = new MR.Gate(game); if (scene.meta.env) this.vig = .42;
  var K = { die: .95, rec: 1.3 }, idx = 0, phase = '', pt = 0, g = null, plan = null, tab = { q: '', a: 0, s: 0 }, slow = 0, press = 0, breeze = 0, revive = null, order = 0, hintA = 0, hint = '', wn = [0, 0, 0, 0]; scene.win = [0, 0, 0, 0];
  this.hud = true; this.index = function () { return idx; }; this.score = { sum: 0, total: 0, rescue: 0, twin: 0, right: [], review: [], g: [] }; this.count = qs.length;
  /* تبدأ بثلاثة قناديل وريح بطيئة، ثم يزيد كل منهما قليلًا */
  function pace(i) { var f = qs.length > 1 ? i / (qs.length - 1) : 0; return { v: 1.35 + .35 * f, band: 3.0, die: 1.55 - .22 * f, n: i === 0 ? 3 : i < qs.length - 1 || i < 3 ? 4 : 5 }; }
  function set(p) { phase = self.phase = p; pt = 0; }
  this.start = function (hero) { idx = 0; if (hero) st.lamps = [hero]; next(); };
  this.idle = function (dt) { breeze *= .98; AU.V.wind *= .95; ST.update(st, dt); };
  function next() {
    var q = qs[idx], keep = st.lamps.filter(function (l) { return l.smoky && l.lit && !l.out; }).slice(0, 1), P = pace(idx), items = MR.some(q.items, P.n); K.die = P.die;
    keep.forEach(function (l) { items.push({ t: l.t, ok: false, why: l.why, old: l }); });
    var truth = items.map(function (x) { return x.ok; }), kp = keep.map(function (l, i) { return [items.length - keep.length + i, l.si]; });
    plan = WD.deal(SP, truth, { angles: ANG, jit: .22, v: P.v, band: P.band, sz: SZ, slow: SLOW, margin: .06 }, K, Math.random, kp); g = WD.gust(plan);
    var from = st.lamps.filter(function (l) { return l.lit && !l.out; }), old = st.lamps;
    st.lamps = old.filter(function (l) { return keep.indexOf(l) < 0; }).map(function (l) { l.gone = true; l.note = ''; return l; });
    items.forEach(function (x, i) {
      var l = x.old; if (!l) { l = ST.lamp(SP[plan.pick[i]], x.t, x.ok, x.why); l.si = plan.pick[i]; l.wait = .55 + i * .20; var s = from.length ? from[i % from.length] : null; if (s) l.src = [s.x, s.y, st.wick + .5]; } else { l.fresh = true; }
      l.note = ''; l.na = 0; l.min = 1; l.done = false; l.gone = false; st.lamps.push(l);
    });
    st.dir = [g.dx, g.dy]; sh.dx = g.dx; sh.dy = g.dy; tab = { q: q.q, board: q.board, a: 0, s: 0 }; order = 0; set('calm'); breeze = 0; gate.reset(-g.dx);
  }
  var live = this.live = function () { return st.lamps.filter(function (l) { return !l.gone; }); };
  st.wind = function (x, y) { if (phase === 'calm' && gate.counting() && x * g.dx + y * g.dy < g.s0 + 1.2 * gate.k()) return .55 + .4 * gate.k(); var b = Math.min(1.2, breeze) * (.10 + .05 * Math.sin(st.t * 1.3 + x)); return phase === 'gust' ? Math.max(b, WD.strength(g, pt, x, y)) : b; };
  st.band = function () { return phase === 'calm' && gate.counting() ? { dx: g.dx, dy: g.dy, f: g.s0 + 1.2 * gate.k(), band: 4.5 } : phase === 'gust' ? { dx: g.dx, dy: g.dy, f: WD.front(g, pt), band: g.band } : null; };
  this.update = function (dt) {
    var real = dt; if (slow > 0) { slow -= real; dt *= .30 + .70 * Math.max(0, 1 - slow / .5) * .6; }
    pt += dt; var L = live(), i, l;
    tab.s += (1 - tab.s) * Math.min(1, dt * 4); tab.a = Math.min(1, tab.a + dt * 2.5);
    st.lamps = st.lamps.filter(function (l) { if (!l.gone) return true; l.la = Math.max(0, l.la - dt * 3); if (l.lit && !l.out && pt > 1.1) { l.lit = false; } l.ember *= Math.exp(-dt * 3); return l.la > 0 || l.k > .02 || l.ember > .02; });
    L.forEach(function (l) {
      if (l.wait > 0) { l.wait -= dt; if (l.src && l.wait < .45 && !l.fly) { l.fly = 1; ST.fly(st, l.src, [l.x, l.y, st.wick + .2], .45, 1.1); } if (l.wait <= 0) { l.lit = true; l.h = 1; AU.play('ignite', l.x / 6); ST.sparks(st, l.x, l.y, st.wick + .2, 8, .7); } return; }
      if (l.la < 1) l.la = Math.min(1, l.la + dt * 3.2);
      l.na = Math.max(0, Math.min(1, (l.na || 0) + (l.note ? dt * 4 : -dt * 4)));
    });
    var ready = L.every(function (l) { return !(l.wait > 0) && l.la > .9; });
    sh.w += ((phase === 'gust' ? WD.strength(g, pt, sh.x - g.dx * .1, sh.y - g.dy * .1) : 0) - sh.w) * Math.min(1, dt * 10);
    hint = phase === 'gust' && idx === 0 && pt < 4.5 ? 'انقل الكفّ إلى القنديل الصحيح قبل أن تصله الريح' : hint; var fw = phase === 'gust' ? .35 + .75 * Math.max(WD.strength(g, pt, -4, 3.5), WD.strength(g, pt, 4, 3.5)) : breeze * .34; st.flagW += (fw - st.flagW) * Math.min(1, dt * 3.5);
    AU.V.flame = Math.min(1, L.reduce(function (a, l) { return a + l.k * l.w; }, 0) * .5);
    if (phase === 'calm') {
      if (pt > .8) breeze += (1 - breeze) * Math.min(1, dt * 1.2);
      L.forEach(function (l) { l.w = .10 * breeze * (1 - cover(l)); });
      AU.V.wind = .10 * breeze; AU.V.pan = -g.dx; hint = ''; if (gate.counting()) breeze = 1 + gate.k() * 1.6; AU.V.wind += gate.k() * .45;
      if (gate.update(dt, ready && pt > 1.2)) { set('gust'); breeze = 1; }
    } else if (phase === 'gust') {
      var mx = 0, both = 0; L.forEach(function (l) {
        var raw = WD.strength(g, pt, l.x, l.y), c = cover(l), w = raw * (1 - c); l.w = w; mx = Math.max(mx, raw); if (l.out) return;
        if (l.ok && raw > .5 && c > .6) both++;
        if (l.h < .30 && raw > .4 && c > .55 && !l.saved && l.ok) { l.saved = true; self.score.rescue++; slow = .55; AU.play('rescue', l.x / 6); ST.sparks(st, l.x, l.y, st.wick + .3, 14, 1.0); }
        WD.step(l, w, dt, K); if (l.out) { ST.extinguish(st, l); AU.play(l.ok ? 'ember' : 'out', l.x / 6); if (l.ok) { l.ember = 1; l.why && (l.note = l.why, l.noteCol = '#bcd8ff'); } else if (l.why) { l.note = l.why; l.noteCol = '#ffe2ae'; } }
      });
      if (both > 1) { if (!g.twin) { g.twin = true; self.score.twin++; } }
      AU.V.wind = Math.max(mx, .25) * .95; AU.V.pan = -g.dx * (1 - 2 * Math.min(1, pt / g.end));
      if (pt > g.end) { set('after'); breeze = .35; L.forEach(function (l) { l.w = 0; }); }
    } else if (phase === 'after') {
      AU.V.wind *= Math.exp(-dt * 2.5); breeze *= Math.exp(-dt * 2); L.forEach(function (l, i) {
        l.w *= .9; if (l.done || pt < .35 + i * .16) return; l.done = true; var good = l.ok ? !l.out : l.out; self.score.total++; var gg = self.score.g[idx] = self.score.g[idx] || [0, L.length]; if (good) { gg[0]++; self.score.sum++; self.score.right.push(l.t); } else self.score.review.push([l.t, l.why, l.ok]);
        if (l.ok && !l.out) { AU.play('good', l.x / 6, order++); ST.sparks(st, l.x, l.y, st.wick + .3, 6, .8); l.h = 1; } if (!l.ok && !l.out) { l.smoky = 1; AU.play('smoky', l.x / 6); l.note = idx < qs.length - 1 ? 'اتركه للريح القادمة' : l.why || 'هذه عبارة خاطئة'; l.noteCol = '#ffb089'; } if (!l.ok && l.out && !l.smoky && l.why) { l.note = l.why; }
      });
      var em = L.filter(function (l) { return l.ember > .3 && l.out && l.ok; }); hint = em.length && pt > 1.2 ? 'أبقِ إصبعك على الجمرة الزرقاء لتحييها' : ''; if (em.length) reviveStep(em, dt);
      if (pt > (em.length ? 7.5 : L.some(function (l) { return l.note; }) ? 4.4 : 2.8)) { idx++; if (idx >= qs.length) { set('end'); hint = ''; game.levelDone(self); } else next(); }
    } else if (phase === 'end') { breeze *= .98; AU.V.wind *= .95; }
    // نافذتا الرواق تضيئان شيئًا فشيئًا مع كل قرار صائب
    var pr = self.score.total ? self.score.sum / self.score.total * self.score.g.length / qs.length * 4.2 : 0; [0, 2, 1, 3].map(function (o) { return Math.min(1, Math.max(0, pr - o)); }).forEach(function (v, i) { wn[i] += (v * 1.1 - wn[i]) * Math.min(1, dt * 1.4); scene.win[i] = wn[i] * (1 + .05 * Math.sin(st.t * 3 + i * 2)); });
    hintA += ((hint ? 1 : 0) - hintA) * Math.min(1, real * 6); if (hint) self._h = hint;
    st.lamps.forEach(function (l) { var c = (phase === 'calm' || phase === 'gust') && cover(l) > .5 ? 1 : 0; l.cv = (l.cv || 0) + (c - (l.cv || 0)) * Math.min(1, dt * 12); }); ST.update(st, dt);
  };
  function cover(l) { return sh.on ? WD.shelter(sh.x, sh.y, g.dx, g.dy, l.x, l.y, SZ) : 0; }
  this.press = function () { if (phase === 'calm') gate.press(); };
  function reviveStep(em, dt) {
    var best = null, bd = 58 * UI.u; em.forEach(function (l) { var d = Math.hypot(game.px - l.sx / scale(), game.py - l.sy / scale()); if (d < bd) { bd = d; best = l; } });
    if (best && (game.down || !game.touch)) { best.rv = (best.rv || 0) + dt; pt = Math.min(pt, 5); if (best.rv > 1.1) { best.out = false; best.h = .7; best.ember = 0; best.lit = true; self.score.sum += .5; AU.play('ignite', best.x / 6); ST.sparks(st, best.x, best.y, st.wick + .2, 12, .9); if (!em.filter(function (l) { return l !== best; }).length) pt = Math.max(pt, 5.9); } }
    em.forEach(function (l) { if (l !== best) l.rv = Math.max(0, (l.rv || 0) - dt); });
  }
  function scale() { return 1; }
  this.pointer = function (x, y, on) {
    var P = SC.unproject(scene, x, y - (game.touch ? UI.hand() : 0), .95), a = st.area; sh.x = WD.clamp(P[0], a[0], a[1]); sh.y = WD.clamp(P[1], a[2], a[3]); sh.on = on && (phase === 'gust' || phase === 'calm');
  };
  this.key = function (dx, dy) { // لوحة المفاتيح: ينتقل بين القناديل
    var L = live(), b = null, bs = 1e9, cx = sh.x + g.dx * .8 * SZ, cy = sh.y + g.dy * .8 * SZ; L.forEach(function (l) { var x = l.x - cx, y = l.y - cy, f = x * dx + y * dy; if (f < .35) return; var s = f + Math.abs(x * dy - y * dx) * 1.7; if (s < bs) { bs = s; b = l; } }); if (b) { sh.x = b.x - g.dx * .8 * SZ; sh.y = b.y - g.dy * .8 * SZ; sh.on = true; var p = SC.project(scene, sh.x, sh.y, .95); game.px = p[0]; game.py = p[1]; }
  };
  this.draw = function (W, H) { if (phase !== 'gust' && phase !== 'calm') sh.on = false; ST.draw(st, W, H, {}); };
  this.ui = function () {
    if (phase === 'gust') live().forEach(function (l) { // حلقة تضيق حول القنديل: كم بقي على وصول الريح إليه
      if (l.out) return; var eta = (l.x * g.dx + l.y * g.dy - WD.front(g, pt)) / g.v; if (eta < 0 || eta > 2.6) return; var P = SC.project(scene, l.x, l.y, st.wick + .24), x = UI.x, q = eta / 2.6; x.save(); x.globalAlpha = Math.min(1, (1 - q) * 3) * .9; x.strokeStyle = '#d6e8ff'; x.shadowColor = '#5aa0ff'; x.shadowBlur = 10 * UI.u * UI.dpr; x.lineWidth = 3.4 * UI.u; x.beginPath(); x.arc(P[0], P[1], (30 + 34 * q) * UI.u, 0, 7); x.stroke(); x.restore();
    });
    ST.labels(st); st.lamps.forEach(function (l) { if (l.rv > 0 && l.ember > .3) { var P = SC.project(scene, l.x, l.y, st.wick + .1), x = UI.x; x.save(); x.strokeStyle = 'rgba(150,200,255,.95)'; x.lineWidth = 4 * UI.u; x.lineCap = 'round'; x.beginPath(); x.arc(P[0], P[1], 24 * UI.u, -Math.PI / 2, -Math.PI / 2 + Math.min(1, l.rv / 1.1) * 6.283); x.stroke(); x.restore(); } });
    UI.tablet(tab.q, tab.board, tab.a, tab.s); gate.ui(phase === 'calm' && pt > .3); if (hintA > .02) UI.tag(self._h, UI.W / 2, UI.H - (UI.sm ? 27 : 34) * UI.u, hintA, '#ffe9c4', 18.5);
  };
  /* ستارة الريح على الأرض: ترى أين وصلت */
  st.under = function (M) {
    var f, k, w; if (phase === 'gust') { f = WD.front(g, pt); w = g.band; k = 1; } else if (phase === 'calm' && gate.counting()) { f = g.s0 + 1.2 * gate.k(); w = 4.5; k = gate.k(); } else return;
    var nx = g.dx > 0 ? -g.dy : g.dy, ny = g.dx > 0 ? g.dx : -g.dx, n = 10; function P(s, c) { return [g.dx * s + nx * c, g.dy * s + ny * c, .035]; } function C(u) { var v = (.10 + .52 * Math.pow(u, 3)) * k; return [.17 * v, .27 * v, .44 * v, 0]; }
    for (var i = 0; i < n; i++) { var a = f - w * (1 - i / n), b = f - w * (1 - (i + 1) / n), A = C(i / n), B = C((i + 1) / n); if (i === 0) A = [0, 0, 0, 0]; MR.FX.tri(P(a, -7.5), P(b, -7.5), P(a, 4.0), A, B, A); MR.FX.tri(P(b, -7.5), P(b, 4.0), P(a, 4.0), B, B, A); }
    MR.FX.tri(P(f, -7.5), P(f + .22, -7.5), P(f, 4.0), C(1), [0, 0, 0, 0], C(1)); MR.FX.tri(P(f + .22, -7.5), P(f + .22, 4.0), P(f, 4.0), [0, 0, 0, 0], [0, 0, 0, 0], C(1)); MR.FX.flushTris(M);
  };
  this.debug = function () { return { phase: phase, pt: pt, idx: idx, g: g, plan: plan, sh: sh, next: next, set: set }; };
};
