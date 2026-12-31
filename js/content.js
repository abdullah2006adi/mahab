/* قراءة ملف الأسئلة النصي وفحصه */
MR.Content = (function () {
  function clean(s) { return (s || '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim(); }
  function split(s) { var i = s.indexOf('='); return i < 0 ? [clean(s), ''] : [clean(s.slice(0, i)), clean(s.slice(i + 1))]; }
  var AR = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };
  function words(s) { return s.split(/\s+/).filter(Boolean).length; }
  function parse(txt) {
    var C = { title: '', easy: [], medium: [], hard: [], notes: [] }, lvl = null, cur = null;
    function note(n, m) { C.notes.push({ line: n, text: m }); }
    txt.replace(/\r/g, '').split('\n').forEach(function (raw, i) {
      var s = clean(raw), n = i + 1; if (!s || s[0] === '#' || s.slice(0, 2) === '//') return;
      if (/^=+/.test(s)) { cur = null; lvl = /سهل/.test(s) ? 'easy' : /متوسط/.test(s) ? 'medium' : /صعب/.test(s) ? 'hard' : null; if (!lvl) note(n, 'عنوان مستوى غير معروف. اكتب سهل أو متوسط أو صعب'); return; }
      var c = s.indexOf(':'); if (c < 0) { note(n, 'السطر بلا نقطتين (:) بعد الكلمة الأولى'); return; }
      var k = clean(s.slice(0, c)), v = clean(s.slice(c + 1)), p;
      if (k === 'العنوان') { C.title = v; return; }
      if (!lvl) { note(n, 'هذا السطر قبل عنوان أي مستوى'); return; }
      if (k === 'اللوح') { C._board = v; return; }
      if (k === 'السؤال' || k === 'الموقف' || k === 'المجموعة') { cur = { q: v, board: C._board || '', items: [], line: n, criteria: [] }; C._board = ''; C[lvl].push(cur); return; }
      if (!cur) { note(n, 'ابدأ بسطر السؤال أو الموقف أو المجموعة قبل هذا السطر'); return; }
      if (k === 'صحيح' || k === 'خطأ' || k === 'خطا') { p = split(v); check(n, p[0]); cur.items.push({ t: p[0], ok: k === 'صحيح', why: p[1] }); return; }
      if (k === 'معيار') { cur.criteria.push(v); return; }
      if (k === 'عبارة') { p = split(v); check(n, p[0]); var tags = (p[1].replace(/[٠-٩]/g, function (d) { return AR[d]; }).match(/\d+/g) || []).map(Number); cur.items.push({ t: p[0], tags: tags }); return; }
      note(n, 'كلمة غير معروفة في أول السطر: ' + k);
    });
    function check(n, t) { if (words(t) > 6) note(n, 'العبارة أطول من 6 كلمات، فقد يصعب قراءتها: ' + t); if (/[﴿﴾]/.test(t)) note(n, 'لا توضع آية على قنديل. ضعها في سطر اللوح'); }
    ['easy', 'medium'].forEach(function (L) { C[L].forEach(function (q) { var a = q.items.filter(function (x) { return x.ok; }).length, b = q.items.length - a; if (!a) note(q.line, 'لا توجد عبارة صحيحة في هذا السؤال'); if (!b) note(q.line, 'لا توجد عبارة خاطئة في هذا السؤال'); }); });
    C.hard.forEach(function (q) { if (q.criteria.length < 2) note(q.line, 'تحتاج المجموعة إلى معيارين على الأقل'); if (q.items.length < 5) note(q.line, 'تحتاج المجموعة إلى 5 عبارات على الأقل'); q.criteria.forEach(function (c, i) { var h = q.items.filter(function (x) { return x.tags.indexOf(i + 1) >= 0; }).length; if (!h || h === q.items.length) note(q.line, 'المعيار «' + c + '» ينطبق على كل العبارات أو لا ينطبق على شيء'); }); });
    delete C._board; return C;
  }
  return { parse: parse, words: words };
})();
