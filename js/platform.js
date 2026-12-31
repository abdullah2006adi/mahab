/* الجسر مع المتصفح: تحميل الصور من المجلد أو من داخل الملف نفسه */
var MR = window.MR = window.MR || {};
MR.platform = MR.platform || {
  image: function (name) {
    return new Promise(function (ok, no) {
      (function go(left) { // شبكة الهاتف قد تنقطع لحظة: ثلاث محاولات قبل الاستسلام
        var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { if (left && !MR.DATA) setTimeout(function () { go(left - 1); }, left > 1 ? 700 : 2200); else no(new Error('تعذر تحميل ' + name)); };
        im.src = (MR.DATA && MR.DATA[name]) || 'assets/' + name + (MR.VER ? '?v=' + MR.VER : '');
      })(2);
    });
  },
  texImage: function (gl, im) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); },
  store: { get: function (k) { try { return JSON.parse(localStorage.getItem('mahabb.' + k)); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem('mahabb.' + k, JSON.stringify(v)); } catch (e) { } } }
};
/* مفتاح حفظ الأسئلة المعدلة: لكل نسخة من اللعبة مفتاحها، فلا تختلط نسختان على جهاز واحد */
MR.qKey = function () { var t = MR.QUESTIONS.trim(), h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return 'questions.' + h.toString(36); };
MR.still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
MR.quality = MR.quality || { dust: 1250, fx: 1, scale: 1, mir: window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? .4 : .5 }; // mir: دقة الانعكاس على الأرض المبتلة، نصف الشاشة وأقل على اللوحي
