/* شاشة «أدر هاتفك»: تغطي اللعبة كلها ما دام الهاتف أو اللوحي قائمًا. ترسم نفسها ولا تعرف شيئًا عن اللعبة */
MR.Turn = function (cv) {
  var x = cv.getContext('2d'), pic = null, mist = null, self = this, B = null, W = 1, H = 1, FT = '"MR Title", "Segoe UI", sans-serif', FB = '"MR Text", "Segoe UI", Tahoma, sans-serif';
  MR.platform.image('ui_pic_easy.jpg').then(function (im) { pic = im; }, function () { });
  function ease(q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }
  function box(a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function gold(y, s) { var g = x.createLinearGradient(0, y - s * .6, 0, y + s * .6); g.addColorStop(0, '#fff6dc'); g.addColorStop(.48, '#ffd58a'); g.addColorStop(.58, '#e09a42'); g.addColorStop(1, '#ffe0a0'); return g; }
  /* الهاتف نائمًا على جنبه، وكاميرته إلى اليسار */
  function phone(w, h, s, glow) {
    var r = h * .17, b = 7 * s; x.save(); x.shadowColor = 'rgba(255,150,50,' + (.25 + .45 * glow) + ')'; x.shadowBlur = (18 + 34 * glow) * s * self.d; var g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#ffe3a6'); g.addColorStop(.35, '#b67a34'); g.addColorStop(.7, '#7c4a1c'); g.addColorStop(1, '#e2ad62'); x.fillStyle = g; box(-w / 2, -h / 2, w, h, r); x.fill(); x.restore();
    x.fillStyle = '#0a0c16'; box(-w / 2 + b * .55, -h / 2 + b * .55, w - b * 1.1, h - b * 1.1, r - b * .5); x.fill();
    x.save(); box(-w / 2 + b * 1.5, -h / 2 + b * 1.5, w - b * 3, h - b * 3, r - b * 1.3); x.clip(); if (pic) { var iw = w - b * 3, ih = h - b * 3, z = Math.max(iw / pic.width, ih / pic.height), sw = iw / z, sh = ih / z; x.drawImage(pic, (pic.width - sw) / 2, (pic.height - sh) / 2, sw, sh, -iw / 2, -ih / 2, iw, ih); } else { x.fillStyle = '#2a1c12'; x.fillRect(-w, -h, 2 * w, 2 * h); }
    g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(.35, 'rgba(255,255,255,.03)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h); x.restore();
    x.fillStyle = '#05070d'; box(-w / 2 + b * 2.4, -17 * s, 8 * s, 34 * s, 4 * s); x.fill();
  }
  /* سهمان مقوّسان في جهة الدوران */
  function arrows(R, s, a) {
    x.save(); x.globalAlpha = a; x.strokeStyle = x.fillStyle = '#ffcf80'; x.lineWidth = 6 * s; x.lineCap = 'round'; x.shadowColor = '#ff9a34'; x.shadowBlur = 12 * s * self.d;
    [0, Math.PI].forEach(function (o) { var p = o - .28 * Math.PI, q = o - .46 * Math.PI, e = q - .07; x.beginPath(); x.arc(0, 0, R, p, q, true); x.stroke(); x.beginPath(); x.moveTo(Math.cos(e) * R, Math.sin(e) * R); x.lineTo(Math.cos(q) * (R + 13 * s), Math.sin(q) * (R + 13 * s)); x.lineTo(Math.cos(q) * (R - 13 * s), Math.sin(q) * (R - 13 * s)); x.closePath(); x.fill(); }); x.restore();
  }
  this.draw = function (w, h, d, t, tablet) {
    W = w; H = h; self.d = d = Math.min(d || 1, 2); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    var s = Math.min(w / 390, h / 760), cx = w / 2, cy = h * .37, pw = 262 * s, ph = 130 * s, q = MR.still ? 2 : t % 4.2, k = MR.still ? 1 : ease((q - .6) / .9), out = MR.still ? 1 : Math.min(1, q * 4) * (1 - ease((q - 3.8) / .4)), g;
    x.setTransform(d, 0, 0, d, 0, 0); x.globalAlpha = 1; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.fillStyle = '#070a14'; x.fillRect(0, 0, w, h);
    if (pic) { // المشهد نفسه خلفها كأنه خلف ضباب: يُصغّر ثم يُكبّر
      if (!mist) { mist = document.createElement('canvas'); mist.width = 24; mist.height = 14; mist.getContext('2d').drawImage(pic, 0, 0, 24, 14); } var z = Math.max(w / 20, h / 12); x.imageSmoothingEnabled = true; x.globalAlpha = .75; x.drawImage(mist, 1, 1, 22, 12, cx - 11 * z, h / 2 - 6 * z, 22 * z, 12 * z); x.globalAlpha = 1;
    }
    g = x.createRadialGradient(cx, cy, 20 * s, cx, cy, h * .62); g.addColorStop(0, 'rgba(30,20,22,.12)'); g.addColorStop(.6, 'rgba(6,8,18,.58)'); g.addColorStop(1, 'rgba(4,5,12,.86)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.save(); x.translate(cx, cy); x.save(); x.rotate(Math.PI / 2); x.setLineDash([9 * s, 9 * s]); x.lineWidth = 2.4 * s; x.strokeStyle = 'rgba(255,214,150,.42)'; box(-pw / 2, -ph / 2, pw, ph, ph * .17); x.stroke(); x.restore(); x.setLineDash([]);
    arrows(160 * s, s, .45 + .5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (q - .3) / 1.6)))); x.save(); x.globalAlpha = out; x.rotate((1 - k) * Math.PI / 2); phone(pw, ph, s, k); x.restore(); x.restore();
    var y = cy + 236 * s, f = 64 * s; x.font = '700 ' + f.toFixed(1) + 'px ' + FT; x.shadowColor = 'rgba(255,140,40,.6)'; x.shadowBlur = 26 * s * d; x.fillStyle = '#3a1c06'; var a = tablet ? 'أدر جهازك' : 'أدر هاتفك'; x.fillText(a, cx, y + f * .04); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.fillStyle = gold(y, f); x.fillText(a, cx, y);
    x.font = '600 ' + (31 * s).toFixed(1) + 'px ' + FB; x.fillStyle = '#ffe9c4'; x.fillText('لتبدأ اللعب', cx, y + 66 * s);
    x.font = '600 ' + (18.5 * s).toFixed(1) + 'px ' + FB; var bw = x.measureText('الشاشة لا تدور؟ اضغط هنا').width + 44 * s, bh = Math.max(46, 48 * s), by = h - 46 * s - bh; B = { x: cx - bw / 2, y: by, w: bw, h: bh }; box(B.x, by, bw, bh, 13 * s); x.fillStyle = 'rgba(8,11,22,.66)'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = 'rgba(255,214,150,.38)'; x.stroke(); x.fillStyle = '#ffe2ae'; x.fillText('الشاشة لا تدور؟ اضغط هنا', cx, by + bh / 2 + s);
  };
  /* هل وقعت اللمسة على الزر الأسفل؟ */
  this.onButton = function (a, b) { return !!B && a > B.x - 8 && a < B.x + B.w + 8 && b > B.y - 8 && b < B.y + B.h + 8; };
};
