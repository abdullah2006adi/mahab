/* مدير اللعبة: الشاشات والإدخال والحلقة الزمنية */
MR.Game = function (glc, uic) {
  var G = MR.GL, FX = MR.FX, UI = MR.UI, SC = MR.Scene, AU = MR.Audio, self = this, W = 1, H = 1, dpr = 1, RW = 1, RH = 1;
  MR.game = this; this.touch = false; this.down = false; this.px = 0; this.py = 0; this.cur = null; this.fade = 1; this.fadeTo = 0; this.hot = []; this.content = null; this.time = 0;
  var scenes = {}, after = null, coming = {};
  this.init = function () { if (!G.init(glc)) return false; FX.init(); UI.init(uic); return true; };
  this.resize = function (w, h, d) {
    W = w; H = h; dpr = Math.min(d || 1, 2); var k = Math.min(dpr, 1920 / w, 1200 / h) * MR.quality.scale; RW = Math.max(2, Math.round(w * k)); RH = Math.max(2, Math.round(h * k)); glc.width = RW; glc.height = RH; FX.resize(RW, RH); UI.resize(w, h, dpr); if (self.cur && self.cur.resize) self.cur.resize();
  };
  this.scene = function (name, prog) { // يبقي مشهدًا واحدًا في الذاكرة مع مشهد المدينة
    if (scenes[name]) return Promise.resolve(scenes[name]); if (coming[name]) return coming[name];
    return coming[name] = SC.load(name, MR.SCENES[name], prog).then(function (S) { delete coming[name]; if (name !== 'city') for (var k in scenes) if (k !== name && k !== 'city') { SC.free(scenes[k]); delete scenes[k]; } scenes[name] = S; return S; }, function (e) { delete coming[name]; throw e; });
  };
  /* انتقال معتم قصير بين الشاشات */
  this.go = function (fn) { self.fadeTo = 1; after = fn; };
  this.update = function (dt) {
    dt = Math.min(dt, 1 / 20); self.time += dt; self.fade += (self.fadeTo > self.fade ? 1 : -1) * Math.min(Math.abs(self.fadeTo - self.fade), dt * 2.6);
    if (after && self.fade >= .999) { var f = after; after = null; f(); }
    if (self.cur && !self.paused && !(self.modal && self.cur.hud) && self.cur.update) { SC.fit(self.cur.st.S, W, H); var n = dt > 1 / 45 ? 2 : 1; for (var i = 0; i < n; i++) self.cur.update(dt / n); }
    AU.update(dt);
  };
  this.draw = function () {
    if (!self.cur) return; SC.fit(self.cur.st.S, W, H); self.cur.draw(W, H); self.wait = self.loading ? (self.wait || 0) + 1 : 0;
    FX.finish(RW, RH, { t: self.time, dim: Math.max(self.fade, self.paused ? .55 : 0), vig: self.cur.vig, sat: self.cur.sat, tint: self.cur.tint, dk: self.cur.dk, dark: !(self.cur.st && (self.cur.st.S.meta.env || self.cur.st.S.meta.day)) });
    SC.fit(self.cur.st.S, W, H); UI.begin(); self.hot = []; if (self.fade < .98) { UI.x.globalAlpha = 1; if ((self.pa || 0) < .5) self.cur.ui(); self.hud(); if (self.fade > .02) { UI.x.save(); UI.x.globalCompositeOperation = 'destination-out'; UI.x.globalAlpha = self.fade; UI.x.fillStyle = '#000'; UI.x.fillRect(0, 0, W, H); UI.x.restore(); } }
    if (self.retry) trouble(); else if (self.wait > 12) loading();
  };
  /* تعذر تحميل مشهد: لا شاشة سوداء، بل رسالة وزر */
  function trouble() { var u = UI.u; UI.x.globalAlpha = 1; UI.text('لم تكتمل صور هذا المشهد', W / 2, H * .36, 34 * u, '#ffe2ae', 't', 700, 1); UI.text('تأكد من اتصال الإنترنت، ثم أعد المحاولة', W / 2, H * .36 + 48 * u, 22 * u, '#e8cf9f', 'b', 600, 1); UI.cta('go', 'أعد المحاولة', W / 2, H * .66, 290 * u, function () { var f = self.retry; self.retry = null; f(); }, 1); }
  function loading() { var u = UI.u, x = UI.x, t = self.time * 3; UI.text('تُضاء القناديل', W / 2, H / 2 + 34 * u, 22 * u, '#e8cf9f', 'b', 600, 1); for (var i = 0; i < 3; i++) { var a = .35 + .65 * Math.max(0, Math.sin(t - i * .9)); x.save(); x.globalAlpha = a; x.fillStyle = '#ffb347'; x.shadowColor = '#ff8a22'; x.shadowBlur = 16 * u * UI.dpr; x.beginPath(); x.arc(W / 2 + (1 - i) * 26 * u, H / 2 - 12 * u, 6 * u, 0, 7); x.fill(); x.restore(); } }
  /* أزرار الأعلى ومؤشر الهبّات */
  this.hud = function () {
    var u = UI.u, c = self.cur, y = 40 * u; self.pa = (self.pa || 0) + ((self.paused ? 1 : 0) - (self.pa || 0)) * .25;
    if (c.hud && !self.paused) {
      self.tool('pause', 0, 'pause', function () { self.pause(true); }); self.tool('sound', 1, AU.on ? 'sound' : 'mute', sound);
      var n = c.count, i, g = c.score.g, gap = Math.min((UI.sm ? 28 : 24) * u, (UI.sm ? 124 : 92) * u / n); for (i = 0; i < n; i++) pip(W - 34 * u - i * gap, y, Math.min((UI.sm ? 10.5 : 8.5) * u, gap * .40), i < c.index() || c.phase === 'after' && g[i] ? (g[i] ? g[i][0] / g[i][1] : 0) : -1, i === c.index());
    }
    if (self.pa > .02 && UI.sm) { // الهاتف: الأزرار الثلاثة في صف واحد تحت الإبهام
      var R = self.pauseFn ? self.pauseFn() : [], rw = Math.min(330 * u, W * .29), wr = self.flow && self.flow.where ? self.flow.where() : ''; UI.title('استراحة', W / 2, H * .24, 88 * u, self.pa); if (wr) UI.tag(wr, W / 2, H * .24 + 78 * u, self.pa, '#ffe9c4', 22);
      R.forEach(function (b, i) { UI.cta('p' + i, b[0], W / 2 + ((R.length - 1) / 2 - i) * (rw + 18 * u), H * .60, rw, b[1], self.pa, i > 0); }); self.btn('sound', W / 2, H * .86, 34 * u, AU.on ? 'sound' : 'mute', sound, self.pa);
    } else if (self.pa > .02) { var B = self.pauseFn ? self.pauseFn() : []; UI.title('استراحة', W / 2, H * .22, 74 * u, self.pa); var wh = self.flow && self.flow.where ? self.flow.where() : ''; if (wh) UI.tag(wh, W / 2, H * .22 + 62 * u, self.pa, '#ffe9c4', 20); B.forEach(function (b, i) { UI.cta('p' + i, b[0], W / 2, H * .43 + i * 92 * u, 250 * u, b[1], self.pa, i > 0); }); self.btn('sound', W / 2, H * .43 + B.length * 92 * u + 8 * u, 27 * u, AU.on ? 'sound' : 'mute', sound, self.pa); }
  };
  this.sound = sound; this.canFull = !!(typeof document !== 'undefined' && document.documentElement && document.documentElement.requestFullscreen && document.fullscreenEnabled);
  this.full = function () { if (self.touch) self.lift = full; else full(); }; // اللمس لا يأذن بملء الشاشة إلا عند رفع الإصبع
  function full() { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().then(self.lock, function () { }); } catch (e) { } }
  /* العرض إجباري حيث يسمح المتصفح: أندرويد في ملء الشاشة أو بعد التثبيت. والآيفون لا يسمح، فتكفيه شاشة التدوير */
  this.lock = function () { try { var p = screen.orientation.lock('landscape'); if (p && p.catch) p.catch(function () { }); return p; } catch (e) { return null; } };
  /* في ملء الشاشة يأخذ المتصفح مفتاح Esc لنفسه، فنعرف الخروج من ملء الشاشة ونفتح القائمة معه */
  this.unfull = function () { if (!self.modal) self.pause(true); };
  function sound() { AU.mute(AU.on); MR.platform.store.set('mute', !AU.on); }
  function pip(cx, cy, r, v, now) {
    var x = UI.x; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = 'rgba(8,10,20,.72)'; x.fill(); if (v > 0) { x.shadowColor = '#ff9d2e'; x.shadowBlur = r * 2.2 * v * UI.dpr; var g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,244,205,' + v + ')'); g.addColorStop(.6, 'rgba(255,176,64,' + v + ')'); g.addColorStop(1, 'rgba(230,110,20,' + v * .85 + ')'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * .86, 0, 7); x.fill(); x.shadowColor = 'transparent'; }
    x.lineWidth = Math.max(1, r * .22); x.strokeStyle = now ? '#ffe2a8' : 'rgba(214,164,92,.75)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.restore();
  }
  this.pause = function (on) { if (on && !(self.cur && self.cur.hud) || self.fadeTo) return; self.paused = on; self.down = false; if (on) { AU.V.wind = 0; } };
  this.btn = function (id, cx, cy, r, icon, fn, a) { UI.button(cx, cy, r * (self.hover === id ? 1.07 : 1), icon, a); self.hot.push({ id: id, x: cx, y: cy, r: r * 1.15, fn: fn }); };
  /* أزرار الأعلى: 0 و1 من اليسار، و-1 من اليمين */
  this.tool = function (id, i, icon, fn, a) { var u = UI.u, s = UI.sm, d = s ? 46 * u + i * 76 * u : 42 * u + i * 56 * u; self.btn(id, i < 0 ? W - (s ? 46 : 42) * u : d, (s ? 44 : 40) * u, (s ? 32 : 24) * u, icon, fn, a); };
  /* الإصبع أعرض من الزر الصغير: إن لم يقع على زر، فأقرب زر على بعد إصبع منه */
  function hit(x, y) { return exact(x, y) || (self.touch ? near(x, y) : null); }
  function near(x, y) { var b = null, m = 1e9; self.hot.forEach(function (h) { var w = h.r ? h.r * 2 : h.w, k = h.r ? h.r * 2 : h.h, cx = h.r ? h.x : h.x + w / 2, cy = h.r ? h.y : h.y + k / 2, dx = Math.max(0, Math.abs(x - cx) - Math.max(w / 2, 23)), dy = Math.max(0, Math.abs(y - cy) - Math.max(k / 2, 23)), d = Math.hypot(x - cx, y - cy); if (!dx && !dy && d < m) { m = d; b = h; } }); return b; }
  function exact(x, y) { for (var i = self.hot.length - 1; i >= 0; i--) { var h = self.hot[i]; if (h.r ? Math.hypot(x - h.x, y - h.y) < h.r : x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h) return h; } return null; }
  this.pointer = function (type, x, y, kind, id) {
    self.touch = kind === 'touch' || kind === 'pen'; self.kb = false; if (id && self.pid && id !== self.pid && self.cur && self.cur.pointer2) { self.cur.pointer2(type, x, y); return; }
    if (type === 'down') { AU.start(); if (self.fadeTo && !self.retry) return; var h = hit(x, y); if (h) { AU.play('tap'); h.fn(); return; } self.pid = id; self.down = true; }
    if (type === 'up') { AU.start(); if (self.lift) { var lf = self.lift; self.lift = null; lf(); } if (id && self.pid && id !== self.pid) return; self.down = false; self.pid = null; if (self.touch && self.cur && self.cur.pointer) self.cur.pointer(self.px, self.py, false); return; }
    self.px = x; self.py = y; var q = hit(x, y); self.hover = q ? q.id : null; if (self.cur && self.cur.pointer && !self.paused) self.cur.pointer(x, y, self.touch ? self.down : true); if (type === 'down' && self.cur && self.cur.press && !self.paused) self.cur.press(x, y);
  };
  this.key = function (k, on) {
    var D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }; if (on && D[k] && self.cur && self.cur.key) { self.touch = false; self.kb = true; AU.start(); self.cur.key(D[k][0], D[k][1]); return true; }
    if (on && (k === 'Escape' || k === 'p' || k === 'P' || k === 'ح')) { self.pause(!self.paused); return true; }
    if (on && (k === ' ' || k === 'Enter')) { var c = self.hot.filter(function (h) { return /^(start|go|r0|p0|lveasy)$/.test(h.id); })[0]; if (c) { AU.start(); AU.play('tap'); c.fn(); return true; } if (self.cur && self.cur.press && !self.paused && !self.fadeTo) self.cur.press(); }
    if (k === ' ' || k === 'Enter') { AU.start(); self.down = on; return true; } return false;
  };
  this.levelDone = function (lv) { };
  Object.defineProperty(this, 'W', { get: function () { return W; } }); Object.defineProperty(this, 'H', { get: function () { return H; } });
};
