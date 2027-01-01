/* طبقة الكتابة والواجهة فوق المشهد (Canvas 2D) */
MR.UI = (function () {
  var c, x, W = 0, H = 0, u = 1, dpr = 1, sm = false, img = {}, F = { t: '"MR Title"', b: '"MR Text"', q: '"MR Quran"', n: '"MR Naskh"' };
  function init(canvas) { c = canvas; x = c.getContext('2d'); }
  function resize(w, h, d) { W = w; H = h; dpr = d; slabs = {}; slabN = 0; tag.m = {}; c.width = Math.round(w * d); c.height = Math.round(h * d); sm = h < 480; u = sm ? Math.max(.5, Math.min(h / 608, w / 1240)) : Math.min(1.7, Math.max(.5, Math.min(h / 720, w / 1150))); }
  /* sm: شاشة هاتف بالعرض. الكتابة والأزرار فيها أكبر نسبةً إلى المشهد، لتُقرأ ويبلغها الإصبع */
  function load() { return Promise.all(['label', 'tablet', 'button', 'board', 'cta', 'title', 'pic_easy.jpg', 'pic_medium.jpg', 'pic_hard.jpg'].map(function (n) { return MR.platform.image('ui_' + n + (/\.jpg$/.test(n) ? '' : '.png')).then(function (i) { img[n] = i; }, function () { }); })); }
  function begin() { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha = 1; }
  function font(f, s, w) { x.font = (w || 600) + ' ' + s.toFixed(1) + 'px ' + F[f] + ', "Segoe UI", Tahoma, sans-serif'; }
  /* تسع قطع: تتمدد اللوحة دون أن تتشوه زواياها */
  function nine(im, dx, dy, dw, dh, cs, k) {
    if (!im) return; var w = im.width, h = im.height, a = cs, b = cs * k, X = [0, a, w - a, w], Y = [0, a, h - a, h], A = [dx, dx + b, dx + dw - b, dx + dw], B = [dy, dy + b, dy + dh - b, dy + dh];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) if (A[i + 1] - A[i] > .2 && B[j + 1] - B[j] > .2) x.drawImage(im, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], A[i] - (i ? .4 : 0), B[j] - (j ? .4 : 0), A[i + 1] - A[i] + (i ? .4 : 0), B[j + 1] - B[j] + (j ? .4 : 0));
  }
  /* تُركَّب القطع مرة واحدة في لوحة محفوظة، فلا يتكرر الظل عند مواصلها */
  var slabs = {}, slabN = 0;
  function slab(key, w, h, pad, paint) {
    var k = key + '|' + w.toFixed(1) + '|' + h.toFixed(1) + '|' + dpr, q = slabs[k]; if (q) return q; if (++slabN > 140) { slabs = {}; slabN = 1; }
    q = document.createElement('canvas'); q.width = Math.ceil((w + 2 * pad) * dpr); q.height = Math.ceil((h + 2 * pad) * dpr); var ox = x; x = q.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, (pad + w / 2) * dpr, (pad + h / 2) * dpr); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = x.lineJoin = 'round'; paint(); x = ox; return slabs[k] = q;
  }
  /* يرسم مرة، ثم يعيد نسخ الصورة كل إطار: أخف كثيرًا على الأجهزة اللوحية */
  function stamp(key, cx, cy, w, h, pad, a, k, paint) { if (a <= .005) return; var q = slab(key, w, h, pad, paint); k = k || 1; x.save(); x.globalAlpha *= a; x.drawImage(q, cx - (w / 2 + pad) * k, cy - (h / 2 + pad) * k, (w + 2 * pad) * k, (h + 2 * pad) * k); x.restore(); }
  function shadow(c, b, y) { x.shadowColor = c; x.shadowBlur = b * u * dpr; x.shadowOffsetY = y * u * dpr; }
  function flat() { x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; }
  function wrap(t, mw, maxLines) {
    var w = t.split(/\s+/), L = [], cur = ''; for (var i = 0; i < w.length; i++) { var q = cur ? cur + ' ' + w[i] : w[i]; if (x.measureText(q).width > mw && cur) { L.push(cur); cur = w[i]; } else cur = q; } if (cur) L.push(cur);
    if (L.length === 2 && maxLines !== 1) { // موازنة السطرين
      var best = 1e9, b = 1; for (i = 1; i < w.length; i++) { var a1 = x.measureText(w.slice(0, i).join(' ')).width, a2 = x.measureText(w.slice(i).join(' ')).width, m = Math.max(a1, a2); if (m < best) { best = m; b = i; } } L = [w.slice(0, b).join(' '), w.slice(b).join(' ')];
    } return L;
  }
  function fitText(t, f, mw, mh, s, w, min, lh) {
    var L; for (; s > (min || 9); s -= .5) { font(f, s, w); L = wrap(t, mw); var ok = L.length * s * (lh || 1.32) <= mh; for (var i = 0; i < L.length && ok; i++) if (x.measureText(L[i]).width > mw) ok = false; if (ok) break; }
    return { L: L, s: s, lh: (lh || 1.32) * s };
  }
  function lines(R, cx, cy, col, sh) { for (var i = 0; i < R.L.length; i++) { var y = cy + (i - (R.L.length - 1) / 2) * R.lh; if (sh) { x.fillStyle = sh; x.fillText(R.L[i], cx, y + Math.max(1, R.s * .055)); } x.fillStyle = col; x.fillText(R.L[i], cx, y); } }
  /* لوحة القنديل */
  function labelSize(t) { var s = (sm ? 27 : 25) * u, mw = (sm ? 226 : 214) * u, r = fitText(t, 'b', mw, 72 * u, s, 600, 12 * u, 1.28), w = 0; r.L.forEach(function (l) { w = Math.max(w, x.measureText(l).width); }); return { r: r, w: Math.max(96 * u, w + 38 * u), h: r.L.length * r.lh + 21 * u }; }
  function labelSizeOf(l) { if (!l._sz || l._szu !== u + '|' + W) { l._sz = labelSize(l.t); l._szu = u + '|' + W; } return l._sz; }
  function label(l, cx, ty, st) {
    var z = labelSizeOf(l); var col = st.dim ? 'rgba(150,146,150,.85)' : st.col || '#fff1d2';
    stamp('L' + l.t + col, cx, ty + z.h / 2, z.w, z.h, 18 * u, st.a, st.k, function () { shadow('rgba(0,0,0,.55)', 10, 4); var c = slab('label', z.w, z.h, 0, function () { nine(img.label, -z.w / 2, -z.h / 2, z.w, z.h, 58, .40 * u); }); x.drawImage(c, -z.w / 2, -z.h / 2, z.w, z.h); flat(); font('b', z.r.s, 600); lines(z.r, 0, u, col, 'rgba(0,0,0,.7)'); }); return z;
  }
  function tagSize(t, big, mw) { var s = (big ? big * (sm ? 1.14 : 1) : sm ? 19.5 : 16.5) * u, key = t + s.toFixed(1) + (mw || ''), m = tag.m[key]; if (!m) { font('b', s, 600); var L = wrap(t, mw ? mw * u : big ? Math.min(W * .9, 760 * u) : (sm ? 240 : 216) * u), w = 0; L.forEach(function (l) { w = Math.max(w, x.measureText(l).width); }); m = tag.m[key] = { L: L, w: w + 28 * u, h: L.length * s * 1.4 + 10 * u, s: s }; } return m; }
  function tag(t, cx, cy, a, col, big, mw) {
    var m = tagSize(t, big, mw), s = m.s, key = t + col + s.toFixed(1) + (mw || '');
    stamp('T' + key, cx, cy, m.w, m.h, 4 * u, a, 1, function () { pill(-m.w / 2, -m.h / 2, m.w, m.h, 'rgba(8,11,22,.78)', 'rgba(255,214,150,.22)'); font('b', s, 600); lines({ L: m.L, s: s, lh: s * 1.4 }, 0, u, col || '#ffe2ae'); });
  }
  tag.m = {};
  function pill(a, b, w, h, f, s, r) { r = Math.min(r || 12 * u, h / 2); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = 1.2 * u; x.stroke(); } }
  function round(a, b, w, h, r) { x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  /* اللوح الحجري */
  function tablet(q, board, a, slide) {
    var big = !!board, w = Math.min(W - (sm ? 340 : 272) * u, (big ? 940 : 800) * u), h = (big ? sm ? 130 : 146 : 104) * u, X = (W - w) / 2, Y = 6 * u - (1 - slide) * (h + 40 * u);
    stamp('B' + q + '|' + board, W / 2, Y + h / 2, w, h, 34 * u, a, 1, function () {
      shadow('rgba(0,0,0,.6)', 22, 8); var im = img.tablet, k = h / 246, cw = 232 * k; if (im) x.drawImage(slab('tablet', w, h, 0, function () { var ex = 18, ey = 15, cap = 232, sw = im.width, sh2 = im.height - 2 * ey, L = -w / 2, T = -h / 2; x.drawImage(im, ex + cap, ey, sw - 2 * ex - 2 * cap, sh2, L + cw - .5, T, w - 2 * cw + 1, h); x.drawImage(im, ex, ey, cap, sh2, L, T, cw, h); x.drawImage(im, sw - ex - cap, ey, cap, sh2, L + w - cw, T, cw, h); }), -w / 2, -h / 2, w, h);
      flat(); var cwid = w - cw * 2 - 6 * u, r;
      if (big) { r = fitText(board, 'q', cwid, h * .49, 28 * u, 400, 13 * u, 1.6); lines(r, 0, h * -.125, '#20140a', 'rgba(255,240,210,.35)'); r = fitText(q, 'n', cwid, h * .274, 25 * u, 700, 12 * u); lines(r, 0, h * .29, '#3b2412', 'rgba(255,240,210,.35)'); }
      else { r = fitText(q, 'n', cwid, h * .78, 37 * u, 700, 15 * u, 1.3); lines(r, 0, h * .015, '#23150a', 'rgba(255,240,210,.4)'); }
    }); return { x: X, y: Y, w: w, h: h };
  }
  function button(cx, cy, r, icon, a) { stamp('I' + icon, cx, cy, r * 2.3, r * 2.3, 14 * u, a === undefined ? 1 : a, 1, function () { buttonArt(0, 0, r, icon); }); }
  function buttonArt(cx, cy, r, icon) {
    x.save(); shadow('rgba(0,0,0,.5)', 10, 3); if (img.button) x.drawImage(img.button, cx - r * 1.12, cy - r * 1.12, r * 2.24, r * 2.24); x.shadowColor = 'transparent';
    x.fillStyle = x.strokeStyle = '#ffdca0'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = r * .13; var q = r * .34; x.beginPath();
    if (icon === 'pause') { x.fillRect(cx - q * .85, cy - q, q * .5, q * 2); x.fillRect(cx + q * .35, cy - q, q * .5, q * 2); }
    if (icon === 'play') { x.moveTo(cx - q * .6, cy - q); x.lineTo(cx + q, cy); x.lineTo(cx - q * .6, cy + q); x.closePath(); x.fill(); }
    if (icon === 'home') { x.moveTo(cx - q * 1.1, cy); x.lineTo(cx, cy - q); x.lineTo(cx + q * 1.1, cy); x.moveTo(cx - q * .75, cy); x.lineTo(cx - q * .75, cy + q); x.lineTo(cx + q * .75, cy + q); x.lineTo(cx + q * .75, cy); x.stroke(); }
    if (icon === 'again') { x.arc(cx, cy, q, -2.4, 2.3); x.stroke(); x.beginPath(); x.moveTo(cx - q * 1.35, cy - q * .25); x.lineTo(cx - q * .72, cy - q * .95); x.lineTo(cx - q * .30, cy - q * .10); x.closePath(); x.fill(); }
    if (icon === 'sound' || icon === 'mute') { x.moveTo(cx - q, cy - q * .4); x.lineTo(cx - q * .5, cy - q * .4); x.lineTo(cx, cy - q * .9); x.lineTo(cx, cy + q * .9); x.lineTo(cx - q * .5, cy + q * .4); x.lineTo(cx - q, cy + q * .4); x.closePath(); x.fill(); x.beginPath(); if (icon === 'sound') { x.arc(cx + q * .1, cy, q * .6, -.9, .9); x.stroke(); x.beginPath(); x.arc(cx + q * .1, cy, q * 1.08, -.9, .9); x.stroke(); } else { x.moveTo(cx + q * .4, cy - q * .4); x.lineTo(cx + q * 1.1, cy + q * .4); x.moveTo(cx + q * 1.1, cy - q * .4); x.lineTo(cx + q * .4, cy + q * .4); x.stroke(); } }
    if (icon === 'edit') { x.moveTo(cx - q, cy + q); x.lineTo(cx - q * .75, cy + q * .2); x.lineTo(cx + q * .55, cy - q * 1.05); x.lineTo(cx + q * 1.05, cy - q * .55); x.lineTo(cx - q * .2, cy + q * .75); x.closePath(); x.stroke(); }
    if (icon === 'full') { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) { x.moveTo(cx + s[0] * q * .3, cy + s[1] * q * .95); x.lineTo(cx + s[0] * q * .95, cy + s[1] * q * .95); x.lineTo(cx + s[0] * q * .95, cy + s[1] * q * .3); }); x.stroke(); }
    x.restore();
  }
  /* لوح خشبي، وزر نحاسي عريض، ورابط صغير، ووسام */
  function board(X, Y, w, h, a) { stamp('board', X + w / 2, Y + h / 2, w, h, 50 * u, a, 1, function () { var c = slab('board0', w, h, 0, function () { nine(img.board, -w / 2, -h / 2, w, h, 112, h / 820); }); shadow('rgba(0,0,0,.7)', 40, 14); x.drawImage(c, -w / 2, -h / 2, w, h); }); }
  function hotRect(id, X, Y, w, h, fn) { MR.game.hot.push({ id: id, x: X, y: Y, w: w, h: h, fn: fn }); }
  function cta(id, t, cx, cy, w, fn, a, quiet) {
    var h = w * .312, hv = MR.game.hover === id, ph = w * .2727;
    stamp('C' + t + (hv ? 1 : 0), cx, cy, w, h, 30 * u, a * (quiet && !hv ? .84 : 1), hv ? 1.045 : 1, function () {
      shadow(hv ? 'rgba(255,170,60,.65)' : 'rgba(0,0,0,.6)', hv ? 26 : 14, hv ? 0 : 5); if (img.cta) x.drawImage(img.cta, 23, 19, 594, 162, -w / 2, -h / 2, w, ph); flat();
      var s = h * .47; font('b', s, 600); var tw = x.measureText(t).width; if (tw > w * .8) { s *= w * .8 / tw; font('b', s, 600); } var ty = -h / 2 + ph / 2 + s * .04; x.fillStyle = 'rgba(255,232,180,.55)'; x.fillText(t, 0, ty + Math.max(1, s * .045)); x.fillStyle = '#1c0c02'; x.fillText(t, 0, ty);
    }); if (a > .6) hotRect(id, cx - w / 2, cy - h / 2, w, h, fn);
  }
  function link(id, t, cx, cy, fn, a) { var hv = MR.game.hover === id, s = (sm ? 23 : 19) * u; font('b', s, 600); var w = x.measureText(t).width + (sm ? 44 : 30) * u, h = (sm ? 54 : 38) * u; x.save(); x.globalAlpha = a === undefined ? 1 : a; pill(cx - w / 2, cy - h / 2, w, h, hv ? 'rgba(40,34,30,.85)' : 'rgba(8,11,22,.62)', 'rgba(255,214,150,' + (hv ? .7 : .3) + ')'); x.fillStyle = '#ffe6bd'; x.fillText(t, cx, cy + s * .05); x.restore(); hotRect(id, cx - w / 2, cy - h / 2, w, h, fn); }
  /* زر باسمه بجانب أزرار الأعلى، يبدأ من حافة معلومة إلى اليمين */
  function pillLink(id, t, left, cy, fn, a) { var hv = MR.game.hover === id, s = (sm ? 23 : 19) * u; font('b', s, 600); var w = x.measureText(t).width + (sm ? 42 : 36) * u, h = (sm ? 58 : 44) * u, cx = left + w / 2; x.save(); x.globalAlpha = a; pill(cx - w / 2, cy - h / 2, w, h, hv ? 'rgba(70,48,26,.92)' : 'rgba(36,23,16,.86)', hv ? '#ffd892' : '#b98544', h / 2); x.fillStyle = '#ffe6bd'; x.fillText(t, cx, cy + s * .05); x.restore(); hotRect(id, cx - w / 2, cy - h / 2, w, h, fn); }
  function logo(cx, cy, w, a) { if (!img.title) return; var h = w * img.title.height / img.title.width; stamp('logo', cx, cy, w, h, 44 * u, a, 1, function () { shadow('rgba(0,0,0,.75)', 26, 9); x.drawImage(img.title, -w / 2, -h / 2, w, h); }); }
  function title(t, cx, cy, s, a) {
    x.save(); x.globalAlpha = a; font('t', s, 700); x.shadowColor = 'rgba(255,140,40,.55)'; x.shadowBlur = s * .42 * dpr; var g = x.createLinearGradient(0, cy - s * .55, 0, cy + s * .55); g.addColorStop(0, '#fff6dc'); g.addColorStop(.48, '#ffd58a'); g.addColorStop(.56, '#d98f3a'); g.addColorStop(1, '#ffe0a0'); x.fillStyle = '#3a1c06'; x.fillText(t, cx, cy + s * .035); x.shadowColor = 'transparent'; x.fillStyle = g; x.fillText(t, cx, cy); x.restore();
  }
  function flameIcon(cx, cy, q) { x.beginPath(); x.moveTo(cx + q * .1, cy - q * 1.25); x.bezierCurveTo(cx + q * .15, cy - q * .55, cx + q * .95, cy - q * .15, cx + q * .75, cy + q * .5); x.bezierCurveTo(cx + q * .55, cy + q * 1.1, cx - q * .55, cy + q * 1.1, cx - q * .72, cy + q * .5); x.bezierCurveTo(cx - q * .9, cy - q * .05, cx - q * .35, cy - q * .3, cx - q * .32, cy - q * .65); x.bezierCurveTo(cx - q * .1, cy - q * .5, cx, cy - q * .7, cx + q * .1, cy - q * 1.25); x.fill(); }
  function medal(cx, cy, r, kind, on, a) {
    x.save(); x.globalAlpha = a * (on ? 1 : .38); if (on) { x.shadowColor = 'rgba(255,170,60,.9)'; x.shadowBlur = r * .8 * dpr; } if (img.button) x.drawImage(img.button, cx - r * 1.12, cy - r * 1.12, r * 2.24, r * 2.24); x.shadowColor = 'transparent'; var q = r * .46; x.fillStyle = x.strokeStyle = on ? '#ffd27a' : '#b8a488'; x.lineWidth = r * .10; x.lineCap = x.lineJoin = 'round'; x.beginPath();
    if (kind === 'flame') flameIcon(cx, cy, q);
    if (kind === 'hand') { [-.12, .78].forEach(function (d) { flameIcon(cx + q * d, cy + q * .12, q * .62); }); x.beginPath(); x.arc(cx + q * .62, cy, q * 1.75, Math.PI * .80, Math.PI * 1.20); x.stroke(); }
    if (kind === 'spark') { for (var i = 0; i < 8; i++) { var an = i * Math.PI / 4, rr = i % 2 ? q * .38 : q * 1.1; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); } x.closePath(); x.fill(); }
    x.restore();
  }
  function text(t, cx, cy, s, col, f, w, a, sh, align) { x.save(); x.globalAlpha = a === undefined ? 1 : a; font(f || 'b', s, w || 600); if (align) x.textAlign = align; if (sh) { x.shadowColor = sh; x.shadowBlur = s * .5 * dpr; } x.fillStyle = col; x.fillText(t, cx, cy); x.restore(); font(f || 'b', s, w || 600); return x.measureText(t).width; }
  return { init: init, resize: resize, load: load, begin: begin, font: font, nine: nine, fitText: fitText, lines: lines, round: round, label: label, labelSize: labelSize, labelSizeOf: labelSizeOf, tag: tag, tagSize: tagSize, pill: pill, tablet: tablet, button: button, board: board, cta: cta, link: link, pillLink: pillLink, logo: logo, title: title, medal: medal, text: text, wrap: wrap, img: img, stamp: stamp, slab: slab, shadow: shadow, flat: flat, get x() { return x; }, get u() { return u; }, get sm() { return sm; }, hand: function () { return sm ? Math.max(44 * u, 38) : 44 * u; },  get W() { return W; }, get H() { return H; }, get dpr() { return dpr; } };
})();
