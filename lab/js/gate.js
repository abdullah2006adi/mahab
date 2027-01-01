/* بداية الريح في كل المستويات: زر ظاهر، ونقرة في أي مكان مهما قصرت، ثم عدّ تنازلي ترى فيه من أين تأتي */
MR.Gate = function (game, o) {
  var UI = MR.UI, AU = MR.Audio, self = this, want = false, c = 0, st = 0, A = 0, t = 0, last = 9, side = null, lt = 0; o = o || {};
  this.reset = function (from) { want = false; st = 0; t = 0; last = 9; side = from === undefined ? null : from; };
  this.press = function () { if (st === 0 && !want) { want = true; AU.play('tap'); } };
  /* can: اكتمل ظهور القناديل. يعيد true لحظة هبوب الريح */
  this.update = function (dt, can) {
    t += dt; if (st === 0 && want && can) { st = 1; c = o.count || 3; } if (st === 1) { var n = Math.ceil(c); if (n !== last && n > 0) { last = n; AU.play('count', 0, 3 - n); } c -= dt; if (c <= 0) { st = 2; return true; } } return false;
  };
  this.k = function () { return st === 1 ? 1 - Math.max(0, c) / (o.count || 3) : st === 2 ? 1 : 0; };
  this.counting = function () { return st === 1; };
  this.ui = function (show, text) {
    var d = Math.min(.1, Math.max(0, game.time - lt)); lt = game.time; A += ((show && st < 1 ? 1 : 0) - A) * (1 - Math.exp(-d * 9)); var u = UI.u, W = UI.W, H = UI.H, x = UI.x, sm = UI.sm, by = o.y ? H * o.y : H - (sm ? 50 : 52) * u;
    if (A > .02) { var k = want ? 1 : 1 + .025 * Math.sin(t * 4); UI.cta('go', want && st === 0 ? 'تُضاء القناديل' : 'اضغط لتبدأ الرياح', W / 2, by, (sm ? 300 : 290) * u * k, self.press, A, want); say(text || o.text || 'اقرأ العبارات أولًا، ثم اضغط الزر', by - 60 * u, A * (want ? .4 : 1), '#ffe9c4', 19, 150); }
    if (side !== null && st < 2) arrow(side, .6 + .4 * (st === 1 ? 1 : 0));
    if (st === 1) { // العدّ في مكان الزر نفسه، حيث تنظر العين
      var f = c - Math.floor(c), n = Math.ceil(c), z = 1 + .5 * Math.pow(f, 5), r = (sm ? 43 : 50) * u, cy = o.y ? H * o.y : H - (sm ? 50 : 62) * u; x.save(); x.fillStyle = 'rgba(7,10,22,.72)'; x.beginPath(); x.arc(W / 2, cy, r, 0, 7); x.fill(); x.lineWidth = 6 * u; x.lineCap = 'round'; x.strokeStyle = 'rgba(200,225,255,.25)'; x.beginPath(); x.arc(W / 2, cy, r, 0, 7); x.stroke(); x.strokeStyle = '#d8e9ff'; x.shadowColor = '#6fb0ff'; x.shadowBlur = 16 * u * UI.dpr; x.beginPath(); x.arc(W / 2, cy, r, -Math.PI / 2, -Math.PI / 2 + f * 6.283); x.stroke(); x.restore();
      UI.text(String(n), W / 2, cy + 3 * u, (sm ? 50 : 56) * u * z, '#ffffff', 't', 700, 1, 'rgba(60,130,255,.8)'); say(side === null ? o.soon || 'الريح قادمة' : side > 0 ? 'الريح قادمة من اليمين' : 'الريح قادمة من اليسار', cy - r - 24 * u, 1, '#dcecff', 21, 56);
    }
  };
  /* السطر الشارح فوق الزر. وعلى الهاتف بجانبه، في الجهة التي لا تأتي منها الريح، لأن لوحات القناديل السفلى تصل إلى أعلى الزر */
  function say(t, y, a, col, big, half) { var u = UI.u; if (!UI.sm || o.y) { UI.tag(t, UI.W / 2, y, a, col, big); return; } var z = UI.tagSize(t, big, 330), s = side > 0 ? -1 : 1; UI.tag(t, UI.W / 2 + s * ((half + 18) * u + z.w / 2), UI.H - 50 * u, a, col, big, 330); }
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
