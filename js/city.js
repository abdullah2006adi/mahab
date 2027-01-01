/* البلدة من البحر: منها تختار المستوى، وفيها ترى نوافذها تضيء بما أصبت، ثم يطلع عليها الفجر */
MR.City = function (game, S, o) {
  var ST = MR.Stage, SC = MR.Scene, UI = MR.UI, AU = MR.Audio, WD = MR.Wind, F = o.flow, self = this, K = F.order, t = 0, go = null, A = 0;
  var st = this.st = ST.create(S, { base: S.meta.day ? 1.4 : 2.0 }); st.dust = []; st.puffs = []; st.petals = []; st.ribs = []; st.dawn = o.dawnFrom || 0; st.fix = [0, 0, 0, 0, 0, 0]; this.vig = S.meta.day ? .45 : .7; this.sat = 1.04;
  var M = S.meta.marks, L0 = o.before || F.lights(), L1 = F.lights(), D1 = F.complete() ? 1 : 0, rung = {};
  function uv(k) { var z = S.zoom; S.zoom = null; SC.fit(S, 1000, 1000 * S.meta.h / S.meta.w); var f = S.fit; S.fit = [.5, .5, 1, 1]; var p = SC.project(S, M[k][0], M[k][1], M[k][2]); S.fit = f; S.zoom = z; return [p[0] / 1000, p[1] / S.H]; }
  var spot = { easy: uv('court'), medium: uv('roof'), hard: uv('fanar') }; if (o.from) S.zoom = { x: spot[o.from][0], y: spot[o.from][1], k: 2.7, m: 1 }; else S.zoom = null;
  this.idle = this.update = function (dt) {
    t += dt; A += ((o.select && !go ? 1 : 0) - A) * Math.min(1, dt * 4); if (S.zoom) { if (go) { S.zoom.m = Math.min(1, S.zoom.m + dt * 1.25); } else S.zoom.m = 1 - WD.sst(.35, 2.5, t); }
    for (var i = 0; i < 6; i++) { var q = o.from ? WD.sst(1.3 + i * .16, 2.2 + i * .16, t) : 1, v = L0[i] + (L1[i] - L0[i]) * q; st.fix[i] = v * 1.5 * (1 + .03 * Math.sin(st.t * 2 + i * 3)); if (o.from && q > .5 && !rung[i] && L1[i] > L0[i] + .05) { rung[i] = 1; AU.play('good', (i - 3) / 4, i); } }
    if (D1) { st.dawn += (1 - st.dawn) * (o.dawnFrom === 0 ? (t > 2.4 ? Math.min(1, dt * .75) : 0) : 1); if (t > 2.6 && o.dawnFrom === 0 && !rung.w) { rung.w = 1; AU.play('win'); } } else st.dawn = 0;
    AU.V.sea = .9; AU.V.wind = .12; AU.V.rain = 0; AU.V.pan = 0; AU.V.flame = 0; st.t += dt;
  };
  this.paint = function (W, H, dim) { var k = dim ? 1 - .45 * dim : 1; ST.draw(st, W, H, { base: k }); self.dk = dim ? [.5, .5, 1.3, dim * .55] : null; };
  this.draw = function (W, H) { self.paint(W, H, 0); };
  this.enter = function (k) { if (go || t < .45) return; // ضغطة متكررة على «ابدأ» لا تفتح المستوى الذي ظهر تحت الإصبع
    go = k; S.zoom = { x: spot[k][0], y: spot[k][1], k: 2.7, m: 0 }; F.play(k); };
  this.key = function () { };
  this.ui = function () {
    if (!o.select) return; if (UI.sm) { small(); return; } var u = UI.u, W = UI.W, H = UI.H, x = UI.x, c = st.dawn > .5, bw = Math.min(262 * u, W * .30), bh = bw * .54, y = H - bh / 2 - 22 * u;
    UI.logo(W / 2, 74 * u, 300 * u, A); UI.tag(c ? 'طلع الفجر، وأضأتَ البلدة كلها' : F.content.title, W / 2, 146 * u, A, '#ffe9c4', 21);
    K.forEach(function (k, i) {
      if (!F.ready(k)) return; var cx = W / 2 + (1 - i) * Math.min(bw + 46 * u, W * .325), P = SC.project(S, M[F.levels[k].mark][0], M[F.levels[k].mark][1], M[F.levels[k].mark][2]), hv = game.hover === 'lv' + k, q = (t * .7 + i * .33) % 1;
      x.save(); x.globalAlpha = A * (hv ? .95 : .5); x.strokeStyle = c ? '#5a2c0c' : '#ffd48a'; x.lineWidth = 1.6 * u; x.beginPath(); x.moveTo(cx, y - bh / 2); x.lineTo(cx, y - bh / 2 - 16 * u); x.lineTo(P[0], P[1] + 12 * u); x.stroke(); x.beginPath(); x.arc(P[0], P[1], 6 * u, 0, 7); x.fillStyle = x.strokeStyle; x.fill(); x.globalAlpha *= 1 - q; x.beginPath(); x.arc(P[0], P[1], (6 + 20 * q) * u, 0, 7); x.stroke(); x.restore();
      card(k, cx, y, bw, bh, hv); game.hot.push({ id: 'lv' + k, x: cx - bw / 2, y: y - bh / 2, w: bw, h: bh, fn: function () { self.enter(k); } });
    });
    tools();
    if (!c) UI.tag('اختر المستوى', W / 2, 194 * u, A, '#ffe9c4', 19);
    if (c) UI.link('night', 'ليلة جديدة', W / 2, 192 * u, F.reset, A);
  };
  function tools() { game.tool('sound', 0, AU.on ? 'sound' : 'mute', game.sound, A); if (F.teacher) { var ed = UI.sm ? [84, 44] : [74, 40]; UI.pillLink('edit', 'تعديل الأسئلة', ed[0] * UI.u, ed[1] * UI.u, F.teacher, A); } if (game.canFull) game.tool('full', -1, 'full', game.full, A); }
  /* الهاتف: ثلاث بطاقات كبيرة، على كل واحدة صورة مشهدها، فتُعرف المستويات الثلاثة من أول نظرة */
  function small() {
    var u = UI.u, W = UI.W, H = UI.H, c = st.dawn > .5, R = K.filter(F.ready), gap = 22 * u, bw = Math.min(388 * u, (W - 40 * u - 2 * gap) / 3), bh = Math.min(H - 168 * u, bw * 1.06), y = H - bh / 2 - 16 * u;
    UI.logo(W / 2, 48 * u, 210 * u, A); if (c) UI.link('night', 'ليلة جديدة', W / 2, 121 * u, F.reset, A); else UI.tag('اختر المستوى', W / 2, 121 * u, A, '#ffe9c4', 23);
    R.forEach(function (k, i) { var cx = W / 2 + ((R.length - 1) / 2 - i) * (bw + gap); picture(k, cx, y, bw, bh, game.hover === 'lv' + k && !game.touch); game.hot.push({ id: 'lv' + k, x: cx - bw / 2, y: y - bh / 2, w: bw, h: bh, fn: function () { self.enter(k); } }); }); tools();
  }
  function picture(k, cx, cy, w, h, hv) {
    var s = F.save[k], u = UI.u, lv = F.levels[k], im = UI.img['pic_' + k + '.jpg']; UI.stamp('P' + k + (im ? 1 : 0) + (s ? Math.round(s.best * 100) + s.marks.join('') : '') + (hv ? 1 : 0), cx, cy, w, h, 30 * u, A, hv ? 1.03 : 1, function () {
      var X = UI.x, b = 13 * u, T = 158 * u, pw = w - 2 * b, ph = h - T - b; UI.shadow(hv ? 'rgba(255,170,60,.7)' : 'rgba(0,0,0,.7)', hv ? 24 : 16, hv ? 0 : 5); var c = UI.slab('picbg', w, h, 0, function () { UI.nine(UI.img.label, -w / 2, -h / 2, w, h, 58, .56 * u); }); X.drawImage(c, -w / 2, -h / 2, w, h); UI.flat();
      X.save(); X.beginPath(); UI.round(-pw / 2, -h / 2 + b, pw, ph, 12 * u); X.clip(); X.fillStyle = '#0b0f1c'; X.fillRect(-pw / 2, -h / 2 + b, pw, ph); if (im) { var z = Math.max(pw / im.width, ph / im.height), iw = pw / z, ih = ph / z; X.drawImage(im, (im.width - iw) / 2, (im.height - ih) / 2, iw, ih, -pw / 2, -h / 2 + b, pw, ph); } X.restore();
      X.beginPath(); UI.round(-pw / 2, -h / 2 + b, pw, ph, 12 * u); X.lineWidth = 1.6 * u; X.strokeStyle = 'rgba(255,206,130,.55)'; X.stroke();
      UI.text(lv.kind, 0, h / 2 - 118 * u, 54 * u, '#ffe0a4', 't', 700, 1); UI.text(lv.name + ': ' + lv.hint, 0, h / 2 - 66 * u, 24 * u, '#f0dfc3', 'b', 600, 1);
      ['flame', 'hand', 'spark'].forEach(function (m, i) { UI.medal((s ? 44 * u : 0) + (1 - i) * 44 * u, h / 2 - 28 * u, 17 * u, m, !!(s && s.marks[i]), 1); }); if (s) UI.text(Math.round(s.best * 100) + '%', -74 * u, h / 2 - 27 * u, 27 * u, '#ffce7a', 'b', 600, 1);
    });
  }
  function card(k, cx, cy, w, h, hv) {
    var s = F.save[k], u = UI.u, lv = F.levels[k]; UI.stamp('K' + k + (s ? Math.round(s.best * 100) + s.marks.join('') : '') + (hv ? 1 : 0), cx, cy, w, h, 30 * u, A, hv ? 1.04 : 1, function () {
      var X = UI.x; UI.shadow(hv ? 'rgba(255,170,60,.7)' : 'rgba(0,0,0,.65)', hv ? 24 : 14, hv ? 0 : 5); var c = UI.slab('cardbg', w, h, 0, function () { UI.nine(UI.img.label, -w / 2, -h / 2, w, h, 58, .56 * u); }); X.drawImage(c, -w / 2, -h / 2, w, h); UI.flat();
      UI.text(lv.kind, 0, -h * .23, h * .29, '#ffe0a4', 't', 700, 1); UI.text(lv.name + ': ' + lv.hint, 0, h * .055, h * .125, '#e8d6ba', 'b', 600, 1); var my = h * .285; ['flame', 'hand', 'spark'].forEach(function (m, i) { UI.medal((s ? w * .10 : 0) + (1 - i) * h * .24, my, h * .10, m, !!(s && s.marks[i]), 1); }); if (s) UI.text(Math.round(s.best * 100) + '%', -w * .27, my, h * .17, '#ffce7a', 'b', 600, 1);
    });
  }
};
