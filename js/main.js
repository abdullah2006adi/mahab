/* التشغيل: الخطوط، ثم الصور، ثم الإدخال والحلقة الزمنية */
(function () {
  var $ = function (id) { return document.getElementById(id); }, glc = $('gl'), uic = $('ui'), load = $('load'), bar = $('bar'), msg = $('msg'), game, last = 0, acc = 0, cnt = 0, slow = 0, ok = false;
  function fail(t) { load.className = ''; load.style.display = ''; msg.textContent = t; msg.className = 'err'; }
  /* اللوحة تملأ الشاشة ما دامت نسبتها بين 4:3 و2.15:1، وإلا توسطتها حتى لا يخرج قنديل عن المشهد */
  var ox = 0, oy = 0;
  function size() {
    var W = window.innerWidth, H = window.innerHeight, w = W, h = H; if (W < 2 || H < 2) return;
    if (w / h < 1.33) h = Math.round(w / 1.33); if (w / h > 2.15) w = Math.round(h * 2.15);
    ox = Math.round((W - w) / 2); oy = Math.round((H - h) / 2);
    [glc, uic].forEach(function (c) { c.style.left = ox + 'px'; c.style.top = oy + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px'; });
    game.resize(w, h, window.devicePixelRatio || 1); document.body.className = H > W * 1.12 ? 'tall' : '';
  }
  function fonts() { if (!document.fonts || !document.fonts.load) return Promise.resolve(); return Promise.race([Promise.all(['700 40px "MR Title"', '600 20px "MR Text"', '400 20px "MR Quran"', '700 20px "MR Naskh"'].map(function (f) { return document.fonts.load(f, 'أبجد هوز 12'); })), new Promise(function (r) { setTimeout(r, 4000); })]).catch(function () { }); }
  function frame(t) {
    requestAnimationFrame(frame); var raw = (t - last) / 1000 || 0, dt = Math.min(.1, raw); last = t; if (document.hidden) return; game.update(dt); game.draw(); uic.style.cursor = game.hover ? 'pointer' : game.cur && game.cur.hud && !game.paused ? 'none' : 'default';
    // جهاز بطيء: تقل دقة الانعكاس ويُدمج التلوين في الخطوة التي قبله أولًا، ثم تقل الدقة والجسيمات بالتدريج، ولا تتقطع الحركة
    if (raw < .4) { acc += dt; cnt++; } // نافذة مغطاة يبطئها المتصفح ليست جهازًا بطيئًا
    if (acc > 1.6) { var ms = acc / cnt * 1000; acc = cnt = 0; if (ms > 25 && MR.quality.scale > .5) { if (++slow > 1) { slow = 0; var lite = window.GRADE && window.GRADE.on && MR.quality.grade !== 0; if (lite || MR.quality.mir > .3 && game.cur && game.cur.st.S.mir) { MR.quality.mir = Math.min(MR.quality.mir, .3); MR.quality.grade = 0; size(); return; } MR.quality.scale *= .8; MR.quality.fx = Math.max(.35, MR.quality.fx * .75); MR.quality.dust = Math.round(MR.quality.dust * .65); if (game.cur) game.cur.st.dust.length = Math.min(game.cur.st.dust.length, MR.quality.dust); size(); } } else slow = 0; }
  }
  function input() {
    var P = function (type) { return function (e) { if (e.button > 0) return; e.preventDefault(); if (type === 'down' && uic.setPointerCapture) try { uic.setPointerCapture(e.pointerId); } catch (x) { } game.pointer(type, e.clientX - ox, e.clientY - oy, e.pointerType, e.pointerId + 1); }; };
    uic.addEventListener('pointerdown', P('down')); uic.addEventListener('pointermove', P('move')); uic.addEventListener('pointerup', P('up')); uic.addEventListener('pointercancel', P('up'));
    uic.addEventListener('contextmenu', function (e) { e.preventDefault(); }); uic.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    // مفتاح G بموضعه على اللوحة لا بحرفه، فيعمل والكتابة على العربية
    window.addEventListener('keydown', function (e) { if ((e.code ? e.code === 'KeyG' : /^[gGل]$/.test(e.key)) && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!game.modal && !e.repeat && window.GRADE) { window.GRADE.on = !window.GRADE.on; e.preventDefault(); } return; } if (!game.modal && !e.repeat && game.key(e.key, true)) e.preventDefault(); }); window.addEventListener('keyup', function (e) { game.key(e.key, false); });
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) game.unfull(); });
    window.addEventListener('resize', size); document.addEventListener('visibilitychange', function () { if (document.hidden) { game.pause(true); if (MR.Audio.ctx) MR.Audio.ctx.suspend(); } else if (MR.Audio.ctx) MR.Audio.ctx.resume(); last = performance.now(); });
    glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fail('توقف الرسم في المتصفح. أعد تحميل الصفحة للمتابعة.'); });
  }
  function boot() {
    game = window.MR.app = new MR.Game(glc, uic); if (!game.init()) { fail('هذا المتصفح لا يدعم الرسم المطلوب (WebGL). جرّب متصفحًا أحدث.'); return; }
    if (MR.platform.store.get('mute')) MR.Audio.mute(true); size(); var text = MR.platform.store.get(MR.qKey()) || MR.QUESTIONS, flow = new MR.Flow(game); flow.setContent(MR.Content.parse(text), text); if (MR.Teacher) MR.Teacher(game, flow);
    Promise.all([fonts(), MR.UI.load(), flow.boot(function (p) { bar.style.transform = 'scaleX(' + p + ')'; })]).then(function () { input(); game.fade = 1; game.fadeTo = 0; last = performance.now(); requestAnimationFrame(frame); setTimeout(function () { load.className = 'off'; }, 80); setTimeout(function () { load.style.display = 'none'; }, 900); }, function (e) { fail(e && e.message || 'تعذر تحميل اللعبة. أعد المحاولة.'); });
  }
  boot();
})();
