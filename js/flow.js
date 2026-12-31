/* ترتيب الشاشات: الافتتاح، ثم البلدة، ثم المستويات، ثم النتيجة والفجر */
MR.Flow = function (game) {
  var P = MR.platform.store, self = this, C = null, cur = null, key = '', taught = !!P.get('seen'); // taught: عرف اللاعب اللعبة، ويبقى في الذاكرة ولو منع المتصفح الحفظ
  var LV = this.levels = {
    easy: { scene: 'court', mark: 'court', name: 'الفناء', kind: 'سهل', hint: 'استر أو اترك', make: function () { return MR.Easy; }, good: 'عرفتَ ما تستر وما تترك' },
    medium: { scene: 'roof', mark: 'roof', name: 'الأسطح', kind: 'متوسط', hint: 'وجّه الشعلة', make: function () { return MR.Medium; }, good: 'سار النور إلى حيث أردتَ' },
    hard: { scene: 'fanar', mark: 'fanar', name: 'الفنار', kind: 'صعب', hint: 'المعيار يتغير', make: function () { return MR.Hard; }, good: 'ثبتَّ والعاصفة تدور' }
  }, ORDER = this.order = ['easy', 'medium', 'hard'];
  this.ready = function (k) { return !!(LV[k].make() && MR.SCENES[LV[k].scene] && self.content && self.content[k].length); };
  this.save = {};
  /* لكل درس تقدمه المحفوظ على هذا الجهاز */
  this.setContent = function (content, text) { C = self.content = content; var h = 7; for (var i = 0; i < (text || '').length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0; key = 'save.' + h.toString(36); self.save = P.get(key) || {}; };
  function best(k) { return self.save[k] ? self.save[k].best : 0; }
  this.passed = function (k) { return best(k) >= .7; };
  this.complete = function () { var r = ORDER.filter(self.ready); return r.length > 0 && r.every(self.passed); };
  /* نور البلدة: ثلاث مجموعات نوافذ، ثم الأسطح، ثم الفناء، ثم الفنار */
  this.lights = function () { var r = ORDER.filter(self.ready), s = 0; r.forEach(function (k) { s += best(k); }); s = 3 * s / Math.max(1, r.length); function f(v) { return .10 + .95 * Math.max(0, Math.min(1, v)); } return [f(s), f(s - 1), f(s - 2), f(best('medium') * 1.2), f(best('easy') * 1.2), .25 + .85 * Math.min(1, best('hard') * 1.2)]; };
  this.boot = function (prog) {
    game.flow = self; game.levelDone = done; game.pauseFn = pauseMenu;
    return game.scene('court', prog).then(function (S) { opening(S); });
  };
  /* الافتتاح، ثم اختيار المستوى دائمًا. ودرس الشعلة يسبق السهل في المرة الأولى، ويُفتح من «كيف ألعب؟» متى شاء */
  function opening(S, lesson) { cur = lesson ? 'easy' : null; game.cur = new MR.Opening(game, S, { sub: C.title || 'لعبة ختام الدرس', seen: !!MR.SCENES.city, lesson: lesson === true, tools: true, start: self.city, done: function (hero) { taught = true; P.set('seen', 1); self.play('easy', hero); } }); game.fadeTo = 0; if (MR.SCENES.city) game.scene('city').catch(function () { }); }
  this.opening = function () { game.go(function () { wait('court').then(function (S) { opening(S); }); }); };
  function wait(name) { return new Promise(function (ok) { (function run() { game.loading = true; game.scene(name).then(function (S) { game.loading = false; ok(S); }, function () { game.loading = false; game.retry = run; }); })(); }); } // إن تعذر التحميل يبقى الطلب قائمًا إلى أن يعيد اللاعب المحاولة
  /* شاشة اختيار المستوى */
  this.city = function () { cur = null; if (!MR.SCENES.city) { self.opening(); return; } game.go(function () { wait('city').then(function (S) { game.cur = new MR.City(game, S, { flow: self, select: true, dawnFrom: self.complete() ? 1 : undefined }); game.fadeTo = 0; }); }); };
  /* يبدأ مستوى؛ hero شعلة قادمة من الافتتاح فلا يحتاج إلى انتقال معتم */
  this.play = function (k, hero) {
    cur = k; if (hero) { begin(game.cur.st.S, hero); return; }
    game.go(function () { wait(LV[k].scene).then(function (S) { if (cur !== k) return; if (k === 'easy' && !taught) { opening(S, true); return; } begin(S); game.fadeTo = 0; }); }); // طلب أحدث ألغى هذا
  };
  function begin(S, hero) { var lv = new (LV[cur].make())(game, S, C[cur]); lv.name = LV[cur].name; game.cur = lv; lv.start(hero); }
  function done(lv) {
    var k = cur, before = self.lights(), was = self.complete(), sc = lv.score, pct = sc.total ? sc.sum / sc.total : 0, old = self.save[k] || { best: 0, marks: [0, 0, 0] }, mk = [pct >= .9, sc.twin > 0, sc.rescue > 0];
    self.save[k] = { best: Math.max(old.best, pct), marks: old.marks.map(function (m, i) { return m || mk[i] ? 1 : 0; }) }; P.set(key, self.save);
    var dawn = !!MR.SCENES.city && self.complete() && !was, opt = { score: sc, good: LV[k].good, buttons: buttons(k, pct), dawn: dawn, delay: dawn ? 6 : 2.7 };
    if (!MR.SCENES.city) { opt.delay = 0; game.cur = new MR.Result(game, lv, opt); return; }
    game.go(function () { wait('city').then(function (S) { game.cur = new MR.Result(game, new MR.City(game, S, { flow: self, from: k, before: before, dawnFrom: dawn ? 0 : self.complete() ? 1 : undefined }), opt); game.fadeTo = 0; }); });
  }
  function buttons(k, pct) {
    var i = ORDER.indexOf(k), n = ORDER[i + 1], again = ['مرة أخرى', function () { self.play(k); }], home = [MR.SCENES.city ? 'المستويات' : 'البداية', function () { self.city(); }];
    if (n && self.ready(n) && pct >= .7) return [[LV[n].kind + ': ' + LV[n].name, function () { self.play(n); }], again, home]; return pct >= .7 && k === 'hard' ? [home, again] : [again, home];
  }
  this.reset = function () { self.save = {}; P.set(key, {}); self.city(); };
  this.where = function () { return cur ? 'المستوى ' + { easy: 'السهل', medium: 'المتوسط', hard: 'الصعب' }[cur] + ': ' + LV[cur].name : ''; };
  function pauseMenu() {
    return [['متابعة', function () { game.paused = false; }], ['من جديد', function () { game.paused = false; if (cur) self.play(cur); else self.opening(); }], [MR.SCENES.city ? 'المستويات' : 'البداية', function () { game.paused = false; self.city(); }]];
  }
};
