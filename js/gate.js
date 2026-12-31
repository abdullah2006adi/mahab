/* كم ثانية تُعدّ قبل كل هبّة. رقم واحد للمستويات الثلاثة */
MR.COUNT = 5;
/* بداية الريح في كل المستويات: تُضاء القناديل، ثم يُعدّ تنازليًا أمام اللاعب، ثم تهب الريح وحدها بلا ضغط */
MR.Gate = function (game, o) {
  var UI = MR.UI, AU = MR.Audio, st = 0, c = MR.COUNT, A = 0, t = 0, last = 0, side = null, lt = 0, LAST = 3; o = o || {}; // آخر ثلاث ثوانٍ يبدأ فيها النسيم والأسهم
  this.reset = function (from) { st = 0; c = o.count || MR.COUNT; t = 0; last = 0; side = from === undefined ? null : from; };
  /* can: اكتمل ظهور القناديل. يعيد true لحظة هبوب الريح. ولا يتقدم العدّ إلا حين يتقدم اللعب، فيقف مع الاستراحة ويكمل من رقمه */
  this.update = function (dt, can) {
    t += dt; if (st === 0 && can) st = 1; if (st === 1) { var n = Math.ceil(c); if (n !== last && n > 0) { last = n; AU.play('count', 0, Math.max(0, 3 - n)); } c -= dt; if (c <= 0) { st = 2; return true; } } return false;
  };
  this.k = function () { return st === 1 ? 1 - Math.min(LAST, Math.max(0, c)) / LAST : st === 2 ? 1 : 0; };
  this.counting = function () { return st === 1 && c <= LAST; };
  this.left = function () { return c; }; this.running = function () { return st === 1; };
  this.ui = function (show, text) {
    var d = Math.min(.1, Math.max(0, game.time - lt)); lt = game.time; A += ((show && st < 2 ? 1 : 0) - A) * (1 - Math.exp(-d * 9)); var u = UI.u, W = UI.W, H = UI.H, cy = o.y ? H * o.y : H - 50 * u;
    if (side !== null && st < 2) arrow(side, .6 + .4 * (st === 1 ? 1 : 0));
    if (A < .02) return; var near = st === 1 && c <= LAST, T = o.name || 'هبوب الرياح بعد:', E = 'ثانية', S = 25, a = UI.tagSize(T, S).w - 28 * u, b = UI.tagSize(E, S).w - 28 * u, r = 30 * u, gap = 13 * u, h = 82 * u, w = a + b + 2 * r + 2 * gap + 52 * u, R = W / 2 + w / 2 - 26 * u, x = UI.x;
    UI.tag(near && side !== null ? side > 0 ? 'الريح قادمة من اليمين' : 'الريح قادمة من اليسار' : text || o.text || 'اقرأ العبارات قبل أن تهب الريح', W / 2, cy - 58 * u, A, near ? '#dcecff' : '#ffe9c4', 19);
    UI.stamp('G' + T, W / 2, cy, w, h, 26 * u, A, 1, function () { // لوحة نحاسية تُقرأ ولا تُضغط
      UI.shadow('rgba(0,0,0,.65)', 14, 5); var q = UI.slab('gate' + T, w, h, 0, function () { UI.nine(UI.img.label, -w / 2, -h / 2, w, h, 58, .46 * u); }); UI.x.drawImage(q, -w / 2, -h / 2, w, h); UI.flat();
      UI.text(T, w / 2 - 26 * u - a / 2, 1 * u, S * u, '#ffe6bd', 'b', 600, 1); UI.text(E, -w / 2 + 26 * u + b / 2, 1 * u, S * u, '#ffe6bd', 'b', 600, 1);
    });
    var X = R - a - gap - r, n = Math.max(1, Math.ceil(c)), f = st === 1 ? c - Math.floor(c) : 1, z = 1 + .42 * Math.pow(f, 6) * (st === 1 ? 1 : 0); if (st === 2) { n = 0; f = 0; }
    x.save(); x.globalAlpha = A; x.fillStyle = 'rgba(7,10,22,.80)'; x.beginPath(); x.arc(X, cy, r, 0, 7); x.fill(); x.lineWidth = 4 * u; x.lineCap = 'round'; x.strokeStyle = 'rgba(200,225,255,.22)'; x.beginPath(); x.arc(X, cy, r, 0, 7); x.stroke(); if (f > .01) { x.strokeStyle = near ? '#d8e9ff' : '#ffcf83'; x.shadowColor = near ? '#6fb0ff' : '#ff9d2e'; x.shadowBlur = 12 * u * UI.dpr; x.beginPath(); x.arc(X, cy, r, -Math.PI / 2, -Math.PI / 2 + f * 6.283); x.stroke(); } x.restore();
    UI.text(String(n), X, cy + 5 * u, 43 * u * z, '#ffffff', 't', 700, A, near ? 'rgba(60,130,255,.85)' : 'rgba(255,150,40,.7)');
  };
  /* أسهم عند الجهة التي تأتي منها الريح */
  function arrow(s, a) {
    var u = UI.u, x = UI.x, X = s > 0 ? UI.W - 66 * u : 66 * u, Y = UI.H * .80; x.save(); x.lineCap = x.lineJoin = 'round'; x.shadowColor = 'rgba(70,140,255,.9)'; x.shadowBlur = 14 * u * UI.dpr;
    for (var i = 0; i < 3; i++) { var q = ((t * .9 + i / 3) % 1), cx = X - s * (q - .5) * 84 * u, al = Math.sin(q * Math.PI) * a; x.globalAlpha = al; x.strokeStyle = '#e4f1ff'; x.lineWidth = 7 * u; x.beginPath(); x.moveTo(cx + s * 10 * u, Y - 20 * u); x.lineTo(cx - s * 10 * u, Y); x.lineTo(cx + s * 10 * u, Y + 20 * u); x.stroke(); } x.restore();
    UI.tag('الريح من هنا', s > 0 ? UI.W - 76 * u : 76 * u, Y + 44 * u, a, '#dcecff', 17);
  }
};
/* عينة عشوائية من عبارات السؤال، فيها صحيح وخطأ، فتتجدد الجولة عند الإعادة */
MR.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), q = a[i]; a[i] = a[j]; a[j] = q; } return a; };
MR.some = function (items, n) {
  if (items.length <= n) return MR.shuffle(items); var a = MR.shuffle(items.filter(function (x) { return x.ok; })), b = MR.shuffle(items.filter(function (x) { return !x.ok; })), k = Math.min(b.length, Math.max(1, Math.floor(n * .45))), m = Math.min(a.length, n - k); k = Math.min(b.length, n - m); return MR.shuffle(a.slice(0, m).concat(b.slice(0, k)));
};
