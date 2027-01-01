/* الافتتاح: فناء مضاء كله، تهب الريح فتطفئه إلا شعلة، واللاعب يسترها بنفسه فيفهم اللعبة */
MR.Opening = function (game, scene, o) {
  var ST = MR.Stage, WD = MR.Wind, SC = MR.Scene, UI = MR.UI, AU = MR.Audio, SP = scene.meta.spots, self = this, D = [1, 0];
  var st = this.st = ST.create(scene, { base: 1.5, flags: MR.courtFlags() });
  st.lamps = SP.map(function (s, i) { var l = ST.lamp(s, '', true); l.si = i; l.lit = true; l.h = 1; l.k = 1; return l; });
  var hero = st.lamps.slice().sort(function (a, b) { return Math.hypot(a.x, a.y + 1) - Math.hypot(b.x, b.y + 1); })[0], SZ = 1.4, sh = { x: -4, y: -3, dx: 1, dy: 0, k: 0, on: false, w: 0, sz: SZ }, gh = { x: hero.x - 1.12, y: hero.y, dx: 1, dy: 0, k: 0, on: false, w: 0, ga: 0, sz: SZ }, phase = 'title', pt = 0, g = null, held = 0, A = 0, moved = false, gust = 0, txt = '', ta = 0;
  st.shields = [sh, gh]; st.dir = D; this.vig = scene.meta.env ? .62 : .95;
  st.wind = function (x, y) { var b = .10 + .05 * Math.sin(st.t * 1.1 + x * .7); return phase === 'blow' ? Math.max(b, WD.strength(g, pt, x, y)) : Math.max(b, gust); };
  st.band = function () { return phase === 'blow' ? { dx: 1, dy: 0, f: WD.front(g, pt), band: g.band } : gust > .3 ? { dx: 1, dy: 0, f: 9.5, band: 17 } : null; };
  function set(p) { phase = self.phase = p; pt = 0; } set('title'); if (o.lesson) A = 0;
  this.blow = function () { if (phase !== 'title') return; AU.start(); g = WD.gust({ ang: 0, v: 4.6, band: 6, pts: SP }); set('blow'); };
  this.skip = function () { if (self.gone) return; self.gone = true; o.done(null); };
  function cover() { return sh.on && moved ? WD.shelter(sh.x, sh.y, 1, 0, hero.x, hero.y, SZ) : 0; }
  this.update = function (dt) {
    pt += dt; A += ((phase === 'title' ? 1 : 0) - A) * Math.min(1, dt * (phase === 'title' ? 1.6 : 5)); var want = ''; st.lamps.forEach(function (l) { var P = SC.project(scene, l.x, l.y, st.wick); l.vf = Math.abs(P[0] - UI.W / 2) < 300 * UI.u && P[1] < UI.H * .46 ? Math.max(.001, 1 - A) : 1; }); // لا تمر شعلة خلف العنوان
    st.lamps.forEach(function (l) {
      var w = st.wind(l.x, l.y); if (l === hero) w *= 1 - cover(); l.w = w; if (l.out) return;
      if (phase !== 'title' && l !== hero && (w > .4 || phase !== 'blow')) { l.h -= dt / .55; if (l.h <= 0) { ST.extinguish(st, l); AU.play('out', l.x / 6); } }
    });
    if (o.lesson && phase === 'title') { A = 0; if (pt > .7) self.blow(); }
    if (phase === 'title') { gust = 0; st.flagW += (.16 - st.flagW) * dt; AU.V.wind = .08; }
    if (phase === 'blow') { hero.h = Math.max(.14, hero.h - (hero.w > .4 ? dt * 1.2 : 0)); AU.V.wind = .95; st.flagW += (1 - st.flagW) * Math.min(1, dt * 3); if (WD.front(g, pt) > 6.2) { gust = .8; set('teach'); } }
    if (phase === 'teach') {
      hero.h = .15 + .05 * Math.sin(pt * 5); AU.V.wind = .6; gh.on = pt > .5 && cover() < .5; gh.ga = .50 + .25 * Math.sin(pt * 3.4); if (pt > .4) want = game.touch ? 'بقيت شعلة واحدة. ضع إصبعك أمامها في وجه الريح' : 'بقيت شعلة واحدة. ضع الكفّ أمامها في وجه الريح';
      if (cover() > .6) { held += dt; hero.h = Math.min(1, .2 + held); } else held = Math.max(0, held - dt * 2);
      if (held > .65) { set('kept'); AU.play('rescue', 0); ST.sparks(st, hero.x, hero.y, st.wick + .3, 16, 1); }
    }
    if (phase === 'kept') { gh.on = false; hero.h = Math.min(1, hero.h + dt * 2); gust *= Math.exp(-dt * .8); AU.V.wind = .5 * gust; want = 'الكفّ يحمي ما خلفه من الريح'; if (pt > 1.9) set('rule'); }
    if (phase === 'rule') { gust *= Math.exp(-dt * 2); AU.V.wind = .3 * gust; if (pt > 3.6 && !self.gone) { self.gone = true; o.done(hero); } }
    if (phase !== 'title' && phase !== 'blow') st.flagW += (gust * .9 + .1 - st.flagW) * Math.min(1, dt * 2);
    if (want && want !== txt) { if (ta < .05 || !txt) { txt = want; } else ta -= dt * 5; } else ta += ((want ? 1 : 0) - ta) * Math.min(1, dt * 6); if (ta < 0) ta = 0;
    var wv = phase === 'title' ? 1 : phase === 'blow' ? Math.max(0, 1 - pt * .6) : 0; for (var wi = 0; wi < 4; wi++) scene.win[wi] = wv; AU.V.pan = -.6; ST.update(st, dt);
  };
  this.pointer = function (x, y, on) {
    var P = SC.unproject(scene, x, y - (game.touch ? UI.hand() : 0), .95), a = st.area; sh.x = WD.clamp(P[0], a[0], a[1]); sh.y = WD.clamp(P[1], a[2], a[3]); sh.on = on && phase !== 'title' && phase !== 'blow' && phase !== 'rule'; if (phase === 'teach') moved = true;
  };
  this.key = function () { if (phase === 'title') return; sh.x = gh.x; sh.y = gh.y; sh.on = moved = true; };
  this.draw = function (W, H) { if (phase === 'title' || phase === 'blow' || phase === 'rule') sh.on = false; self.dk = [.5, .68, .62, A]; ST.draw(st, W, H, { base: 1 - .12 * A, lampGain: 1 - .38 * A }); };
  this.ui = function () {
    var u = UI.u, W = UI.W, H = UI.H, x = UI.x;
    if (A > .01) {
      var sm = UI.sm, y = H * (sm ? .255 : .285), by = H * (sm ? .635 : .70); UI.logo(W / 2, y - 6 * u, 520 * u, A); UI.text(o.sub, W / 2, y + 106 * u, 27 * u, '#ffe6bd', 'b', 600, A, 'rgba(0,0,0,.8)');
      UI.cta('start', 'ابدأ', W / 2, by, (sm ? 300 : 250) * u, function () { if (o.seen) o.start(); else self.blow(); }, A); if (o.seen && A > .5) UI.link('how', 'كيف ألعب؟', W / 2, by + (sm ? 172 : 156) * u, self.blow, A);
      // ما دامت شاشة البلدة غائبة، فأزرارها هنا: الصوت، وتعديل الأسئلة، وملء الشاشة
      if (o.tools && A > .5) { game.tool('sound', 0, MR.Audio.on ? 'sound' : 'mute', game.sound, A); if (game.flow.teacher) UI.cta('edit', 'تعديل الأسئلة', W / 2, by + (sm ? 91 : 86) * u, (sm ? 262 : 230) * u, game.flow.teacher, A, true); if (game.canFull) game.tool('full', -1, 'full', game.full, A); }
    }
    if (phase === 'teach' && gh.on) { // أثر الإصبع
      var T = SC.project(scene, gh.x, gh.y, .95), f = (pt * .55) % 1, e = f < .7 ? WD.sst(0, .7, f) : 1, sx = T[0] - 250 * u, sy = T[1] + 170 * u, fx = sx + (T[0] - sx) * e, fy = sy + (T[1] - sy) * e - Math.sin(e * Math.PI) * 26 * u + (game.touch ? UI.hand() : 0), al = Math.min(1, f * 8) * Math.min(1, (1 - f) * 5);
      x.save(); x.globalCompositeOperation = 'lighter'; for (var i = 0; i < 12; i++) { var q = Math.max(0, e - i * .035), qx = sx + (T[0] - sx) * q, qy = sy + (T[1] - sy) * q - Math.sin(q * Math.PI) * 26 * u + (game.touch ? UI.hand() : 0); x.fillStyle = 'rgba(150,200,255,' + .10 * al * (1 - i / 12) + ')'; x.beginPath(); x.arc(qx, qy, (15 - i * .8) * u, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(215,235,255,' + .95 * al + ')'; x.lineWidth = 2.6 * u; x.beginPath(); x.arc(fx, fy, 17 * u, 0, 7); x.stroke(); x.fillStyle = 'rgba(215,235,255,' + .35 * al + ')'; x.fill(); x.restore();
    }
    if (ta > .02 && txt) UI.tag(txt, W / 2, H - 62 * u, ta, '#ffe9c4', 23);
    if (phase === 'rule') { var s = WD.sst(0, .5, pt); UI.tablet('استر الصحيح، واترك الخطأ للريح', null, s, s); }
    if (phase !== 'title' && phase !== 'rule') UI.link('skip', 'تخطَّ', 62 * u, (UI.sm ? 46 : 40) * u, self.skip);
  };
  this.debug = function () { return { phase: phase, pt: pt, hero: hero, gh: gh, sh: sh }; };
};
MR.courtFlags = function () { return []; }; // الأقمشة والنخيل تتحرك مع الريح بدل الرايات
