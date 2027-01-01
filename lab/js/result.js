/* نتيجة المستوى: لوح خشبي فوق المشهد، ما أتقنته وما تراجعه */
MR.Result = function (game, lv, o) {
  var UI = MR.UI, AU = MR.Audio, S = o.score || lv.score, self = this, t = -(o.delay || 0), pct = S.total ? S.sum / S.total : 0, shown = 0, st = this.st = o.st || lv.st, rung = {}; this.vig = 1.0; this.sat = .9; this.pct = pct;
  function uniq(a, f) { var q = {}, r = []; a.forEach(function (x) { var k = f(x); if (!q[k]) { q[k] = 1; r.push(x); } }); return r; }
  var rev = uniq(S.review, function (x) { return x[0]; }), good = uniq(S.right, function (x) { return x; }).filter(function (x) { return !rev.some(function (r) { return r[0] === x; }); });
  var marks = this.marks = [['flame', 'النور', pct >= .9, 'أصبتَ في تسعة من كل عشرة'], ['hand', 'اليد الهادئة', S.twin > 0, 'سترتَ قنديلين بوقفة واحدة'], ['spark', 'الومضة الأخيرة', S.rescue > 0, 'أنقذتَ شعلة قبل أن تنطفئ']];
  var head = o.dawn ? 'طلع الفجر' : pct >= .9 ? 'ليلة مضيئة' : pct >= .7 ? 'نور ثابت' : 'الريح قوية الليلة', sub = o.dawn ? 'أضأتَ البلدة كلها، وصمد النور حتى الصباح' : pct >= .7 ? o.good || 'عرفتَ ما تحمي وما تترك' : 'راجع ما فاتك، ثم أعدها';
  this.update = function (dt) { t += dt; if (lv.idle) lv.idle(dt); else lv.update(dt); var q = MR.Wind.sst(.7, 1.9, t); shown = pct * q; [0, 1, 2].forEach(function (i) { if (t > 2.0 + i * .28 && !rung[i]) { rung[i] = 1; if (marks[i][2]) AU.play('good', 0, i + 1); } }); if (t > .28 && !rung.s) { rung.s = 1; AU.play('stone'); } if (t > 1.9 && !rung.w) { rung.w = 1; if (pct >= .7) AU.play('win'); } };
  this.draw = function (W, H) { if (lv.paint) { lv.paint(W, H, MR.Wind.sst(-.1, .5, t)); self.dk = lv.dk; self.vig = lv.vig === undefined ? .8 : lv.vig + .15; self.sat = 1; } else MR.Stage.draw(st, W, H, { base: .62, lampGain: .55 }); };
  this.key = function () { };
  function ease(a) { a = Math.max(0, Math.min(1, a)); return 1 - Math.pow(1 - a, 3); }
  this.press = function () { if (t < -.4 && t > -(o.delay || 0) + .6) t = -.4; };
  this.ui = function () {
    if (t < 0) return;
    var u = UI.u, W = UI.W, H = UI.H, x = UI.x, sm = UI.sm, z = sm ? 1.32 : 1, h = sm ? H * .975 : Math.min(H * .90, 640 * u), w = Math.min(W * (sm ? .985 : .95), h * (sm ? 1.95 : 1.55)), e = ease(t / .55), cx = W / 2, cy = H / 2 - (1 - e) * H * .9 + Math.sin(Math.min(1, Math.max(0, (t - .5) / .4)) * Math.PI) * 7 * u, L = cx - w / 2, T = cy - h / 2, k = h / 640, p = 74 * k, NG = sm ? 5 : 7, NR = sm ? 3 : 4;
    UI.board(L, T, w, h, 1); function a(d) { return Math.max(0, Math.min(1, (t - d) * 3)); }
    // العنوان والنسبة
    var ry = T + 118 * k, rx = L + w - p - 58 * k; ring(rx, ry, 52 * k, shown, a(.5), k);
    UI.text(head, rx - 78 * k, ry - 17 * k, 40 * k * (sm ? 1.12 : 1), '#ffe2ae', 't', 600, a(.55), 'rgba(0,0,0,.8)', 'right'); UI.text(sub, rx - 78 * k, ry + 28 * k, 20 * k * (sm ? 1.2 : 1), '#e9d6bb', 'b', 600, a(.7), null, 'right');
    var mw = (sm ? 128 : 92) * k; marks.forEach(function (m, i) { var mx = L + p + (sm ? 58 : 46) * k + (2 - i) * mw, on = m[2] && t > 2.0 + i * .28, zz = on ? 1 + .35 * Math.max(0, 1 - (t - 2.0 - i * .28) * 4) : 1; UI.medal(mx, ry - 10 * k, (sm ? 34 : 30) * k * zz, m[0], on, a(.8 + i * .1)); UI.text(m[1], mx, ry + (sm ? 42 : 38) * k, 15 * k * z, on ? '#ffe2ae' : 'rgba(226,205,176,.6)', 'b', 600, a(.8 + i * .1)); });
    x.save(); x.globalAlpha = a(.8); x.fillStyle = 'rgba(255,205,130,.30)'; x.fillRect(L + p, T + 192 * k, w - 2 * p, 1.4 * k); x.restore();
    x.save(); x.globalAlpha = a(.85) * .5; [[cx + 12 * k, L + w - p + 14 * k], [L + p - 14 * k, cx - 12 * k]].forEach(function (q) { UI.pill(q[0], T + 203 * k, q[1] - q[0], h - 324 * k, '#140a05', null, 10 * k); }); x.restore();
    var cw = w / 2 - p - 22 * k, y0 = T + 222 * k, bh = h - 222 * k - 128 * k;
    UI.text('ما أتقنته', L + w - p - 4 * k, y0 + (sm ? 3 * k : 0), 23 * k * (sm ? 1.16 : 1), '#ffd48a', 'b', 600, a(1), null, 'right'); UI.text('ما تراجعه', cx - 22 * k, y0 + (sm ? 3 * k : 0), 23 * k * (sm ? 1.16 : 1), '#bcd8ff', 'b', 600, a(1), null, 'right');
    var n = Math.min(good.length, NG), i, rh = Math.min(36 * k * z, (bh - 22 * k) / Math.max(n, 1)); for (i = 0; i < n; i++) { var yy = y0 + (sm ? 46 : 36) * k + i * rh, more = i === NG - 1 && good.length > NG; dot(L + w - p - 9 * k, yy, 5.5 * k, '#ffb347', a(1.1 + i * .06)); fit(more ? 'و' + (good.length - NG + 1) + ' غيرها' : good[i], L + w - p - 28 * k, yy, cw - 30 * k, 21.5 * k * z, '#fff0d4', a(1.1 + i * .06)); }
    if (!good.length) UI.text('ستظهر هنا بعد المحاولة القادمة', L + w - p - 4 * k, y0 + 38 * k, 18 * k * z, 'rgba(240,222,196,.75)', 'b', 600, a(1.1), null, 'right');
    n = Math.min(rev.length, NR); rh = Math.min(62 * k * z, (bh - 22 * k) / Math.max(n, 1)); for (i = 0; i < n; i++) { yy = y0 + (sm ? 46 : 36) * k + i * rh; dot(cx - 27 * k, yy, 5.5 * k, '#8fc0ff', a(1.15 + i * .08)); fit(rev[i][0], cx - 46 * k, yy, cw - 30 * k, 21.5 * k * z, '#fff0d4', a(1.15 + i * .08)); if (rev[i][1]) fit(rev[i][1], cx - 46 * k, yy + 26 * k * z, cw - 30 * k, 17.5 * k * z, '#bcd3f2', a(1.2 + i * .08)); }
    if (!rev.length) UI.text('لا شيء، أصبتَ في كل ما مرّ بك', cx - 26 * k, y0 + 38 * k, 18 * k * z, 'rgba(240,222,196,.85)', 'b', 600, a(1.1), null, 'right');
    var B = o.buttons, bw = (sm ? 300 : 212) * k, by = T + h - (sm ? 78 : 80) * k; B.forEach(function (b, i) { UI.cta('r' + i, b[0], cx + ((B.length - 1) / 2 - i) * (bw + 14 * k), by, bw, b[1], a(1.4 + i * .1), i > 0); });
  };
  function dot(cx, cy, r, c, a) { var x = UI.x; x.save(); x.globalAlpha = a; x.fillStyle = c; x.shadowColor = c; x.shadowBlur = r * 3 * UI.dpr; x.beginPath(); x.arc(cx, cy, r * .72, 0, 7); x.fill(); x.restore(); }
  function fit(t, rx, y, mw, s, c, a) { var x = UI.x; UI.font('b', s, 600); var w = x.measureText(t).width; if (w > mw) s *= mw / w; UI.text(t, rx, y, s, c, 'b', 600, a, null, 'right'); }
  function ring(cx, cy, r, v, a, k) {
    var x = UI.x; x.save(); x.globalAlpha = a; x.lineCap = 'round'; x.lineWidth = 9 * k; x.strokeStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); if (v > .005) { var g = x.createLinearGradient(cx - r, cy + r, cx + r, cy - r); g.addColorStop(0, '#ff8a1f'); g.addColorStop(1, '#ffe08a'); x.strokeStyle = g; x.shadowColor = '#ff9a2a'; x.shadowBlur = 16 * k * UI.dpr; x.lineWidth = 7 * k; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + v * 6.2832); x.stroke(); } x.restore();
    UI.text(Math.round(v * 100) + '%', cx, cy + 2 * k, 30 * k, '#fff0d0', 'b', 600, a);
  }
};
