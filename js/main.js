/* التشغيل: الخطوط، ثم الصور، ثم الإدخال والحلقة الزمنية */
(function () {
  var $ = function (id) { return document.getElementById(id); }, glc = $('gl'), uic = $('ui'), still = 0, load = $('load'), bar = $('bar'), msg = $('msg'), tc = $('turn'), turn = MR.Turn ? new MR.Turn(tc) : null, game, last = 0, acc = 0, cnt = 0, slow = 0, ok = false;
  function fail(t, again) { dead = true; hold(); load.onclick = again ? function () { location.reload(); } : null; load.className = ''; load.style.display = ''; msg.textContent = t; msg.className = 'err'; }
  /* اللوحة تملأ الشاشة ما دامت نسبتها بين 4:3 و2.15:1، وإلا توسطتها حتى لا يخرج قنديل عن المشهد */
  var ox = 0, oy = 0, side = false, held = false, dead = false, t0 = 0, preview = /[?&]turn\b/.test(location.search); // preview: ?turn في آخر الرابط يعرض شاشة التدوير وحدها
  /* جهاز يُمسك باليد: هاتف أو لوحي. نافذة ضيقة على الكمبيوتر ليست هاتفًا */
  var small = Math.min(screen.width, screen.height), hand = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && small < 500);
  function upright() { if (preview) return true; return hand && window.innerHeight > window.innerWidth; }
  /* اللعب بالعرض فقط. الجهاز قائم: تغطي شاشة التدوير كل شيء، وتقف اللعبة والصوت حيث هما، وبعد التدوير تنتظر قائمة الاستراحة ضغطة «متابعة» */
  function hold() {
    var up = upright(); if (!up && side) side = false; var on = !!turn && up && !side && (!dead || preview); if (on === held) return; held = on; tc.hidden = !on; var ctx = MR.Audio.ctx;
    if (on) { if (game && ok) game.pause(true); if (ctx) ctx.suspend(); t0 = performance.now(); requestAnimationFrame(spin); } else { if (ctx && !document.hidden) ctx.resume(); last = performance.now(); acc = cnt = 0; }
  }
  function spin(t) { if (!held) return; requestAnimationFrame(spin); if (!document.hidden) turn.draw(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, Math.max(0, (t - t0) / 1000), small >= 600); }
  /* قفل التدوير مغلق على الجهاز: أندرويد يدير الشاشة بنفسه في ملء الشاشة، وغيره تُرسم له اللعبة على جنبها فيدير هاتفه ويلعب */
  function unlock() {
    function lie() { if (!held) return; side = true; hold(); size(); } var r = document.documentElement; if (preview || !r.requestFullscreen || !document.fullscreenEnabled) { lie(); return; }
    try { r.requestFullscreen().then(function () { var p = game && game.lock(); if (!p) lie(); else p.then(function () { setTimeout(lie, 900); }, lie); }, lie); } catch (e) { lie(); }
  }
  function settle() { hold(); if (game) size(); }
  function size() {
    var iw = window.innerWidth, ih = window.innerHeight, up = upright(), W = up ? Math.max(iw, ih) : iw, H = up ? Math.min(iw, ih) : ih, w = W, h = H; if (W < 2 || H < 2) return; // والجهاز قائم يبقى مقاس العرض، فلا يتغير شيء خلف الشاشة
    if (w / h < 1.33) h = Math.round(w / 1.33); if (w / h > 2.15) w = Math.round(h * 2.15);
    ox = Math.round((W - w) / 2); oy = Math.round((H - h) / 2);
    [glc, uic].forEach(function (c) { c.style.transform = side ? 'rotate(90deg)' : ''; c.style.left = (side ? iw - oy : ox) + 'px'; c.style.top = (side ? ox : oy) + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px'; });
    game.resize(w, h, window.devicePixelRatio || 1); document.body.className = !hand && H > W * 1.12 ? 'tall' : '';
  }
  function fonts() { if (!document.fonts || !document.fonts.load) return Promise.resolve(); return Promise.race([Promise.all(['700 40px "MR Title"', '600 20px "MR Text"', '400 20px "MR Quran"', '700 20px "MR Naskh"'].map(function (f) { return document.fonts.load(f, 'أبجد هوز 12'); })), new Promise(function (r) { setTimeout(r, 4000); })]).catch(function () { }); }
  function frame(t) {
    requestAnimationFrame(frame); var raw = (t - last) / 1000 || 0, dt = Math.min(.1, raw); last = t; if (document.hidden || held) return; still = game.modal ? still + 1 : 0; if (still > 3) return; /* واللوحة مفتوحة يبقى المشهد خلفها صورة واقفة */ game.update(dt); game.draw(); uic.style.cursor = game.hover ? 'pointer' : game.cur && game.cur.hud && !game.paused ? 'none' : 'default';
    // جهاز بطيء: تقل دقة الانعكاس ويُدمج التلوين في الخطوة التي قبله أولًا، ثم تقل الدقة والجسيمات بالتدريج، ولا تتقطع الحركة
    if (raw < .4) { acc += dt; cnt++; } // نافذة مغطاة يبطئها المتصفح ليست جهازًا بطيئًا
    if (acc > 1.6) { var ms = acc / cnt * 1000; acc = cnt = 0; if (ms > 25 && MR.quality.scale > .5) { if (++slow > 1) { slow = 0; var lite = window.GRADE && window.GRADE.on && MR.quality.grade !== 0; if (lite || MR.quality.mir > .3 && game.cur && game.cur.st.S.mir) { MR.quality.mir = Math.min(MR.quality.mir, .3); MR.quality.grade = 0; size(); return; } MR.quality.scale *= .8; MR.quality.fx = Math.max(.35, MR.quality.fx * .75); MR.quality.dust = Math.round(MR.quality.dust * .65); if (game.cur) game.cur.st.dust.length = Math.min(game.cur.st.dust.length, MR.quality.dust); size(); } } else slow = 0; }
  }
  function input() {
    var P = function (type) { return function (e) { if (e.button > 0) return; e.preventDefault(); if (type === 'down' && uic.setPointerCapture) try { uic.setPointerCapture(e.pointerId); } catch (x) { } if (held && type !== 'up') return; game.pointer(type, (side ? e.clientY : e.clientX) - ox, (side ? window.innerWidth - e.clientX : e.clientY) - oy, e.pointerType, e.pointerId + 1); }; };
    uic.addEventListener('pointerdown', P('down')); uic.addEventListener('pointermove', P('move')); uic.addEventListener('pointerup', P('up')); uic.addEventListener('pointercancel', P('up'));
    uic.addEventListener('contextmenu', function (e) { e.preventDefault(); }); uic.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    // مفتاح G بموضعه على اللوحة لا بحرفه، فيعمل والكتابة على العربية
    window.addEventListener('keydown', function (e) { if (held) return; if ((e.code ? e.code === 'KeyG' : /^[gGل]$/.test(e.key)) && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!game.modal && !e.repeat && window.GRADE) { window.GRADE.on = !window.GRADE.on; e.preventDefault(); } return; } if (!game.modal && !e.repeat && game.key(e.key, true)) e.preventDefault(); }); window.addEventListener('keyup', function (e) { game.key(e.key, false); });
    document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) game.unfull(); });
    window.addEventListener('resize', settle); window.addEventListener('orientationchange', function () { settle(); setTimeout(settle, 150); setTimeout(settle, 500); }); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', settle); document.addEventListener('visibilitychange', function () { if (document.hidden) { game.pause(true); if (MR.Audio.ctx) MR.Audio.ctx.suspend(); } else if (MR.Audio.ctx && !held) MR.Audio.ctx.resume(); last = performance.now(); });
    glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fail('توقف الرسم في المتصفح. اضغط هنا للمتابعة.', true); });
  }
  var edit = /[?&]edit\b/.test(location.search); // ?edit في آخر الرابط يفتح لوحة الأسئلة مباشرة
  function boot() {
    if (tc) { tc.addEventListener('click', function (e) { e.preventDefault(); if (turn.onButton(e.clientX, e.clientY)) unlock(); }); tc.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false }); } hold();
    game = window.MR.app = new MR.Game(glc, uic); if (!game.init()) { fail('هذا المتصفح لا يدعم الرسم المطلوب (WebGL). جرّب متصفحًا أحدث.'); if (edit) { var f0 = { setContent: function () { }, city: function () { } }; MR.Teacher({}, f0); f0.teacher(); } return; }
    if (MR.platform.store.get('mute')) MR.Audio.mute(true); size(); var text = MR.platform.store.get(MR.qKey()) || MR.QUESTIONS, flow = new MR.Flow(game); flow.setContent(MR.Content.parse(text), text); if (MR.Teacher) MR.Teacher(game, flow);
    Promise.all([fonts(), MR.UI.load(), flow.boot(function (p) { bar.style.transform = 'scaleX(' + p + ')'; })]).then(function () { ok = true; input(); if (window.matchMedia && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) game.lock(); settle(); game.fade = 1; game.fadeTo = 0; last = performance.now(); requestAnimationFrame(frame); setTimeout(function () { load.className = 'off'; }, 80); setTimeout(function () { load.style.display = 'none'; }, 900); if (edit) flow.teacher(); }, function (e) { fail(e && e.message || 'تعذر تحميل اللعبة. أعد المحاولة.'); });
  }
  /* المتصفح قد يحتفظ بنسخة قديمة من الصفحة، وعلى الجوال خاصة: إن كان في الموقع أحدث منها فُتح الأحدث مرة واحدة */
  function fresh() {
    if (MR.DATA || !MR.VER || typeof fetch === 'undefined') return; fetch('version.txt?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) {
      v = v.trim(); if (!/^[0-9a-f]{8}$/.test(v) || v === MR.VER || game && game.cur && game.cur.hud || game && game.modal) return; try { if (sessionStorage.getItem('mahabb.new') === v) return; sessionStorage.setItem('mahabb.new', v); } catch (e) { return; } location.replace(location.pathname + '?v=' + v);
    }).catch(function () { });
  }
  boot(); fresh(); document.addEventListener('visibilitychange', function () { if (!document.hidden) fresh(); });
})();
