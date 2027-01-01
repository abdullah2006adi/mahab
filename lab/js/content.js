/* قراءة ملف الأسئلة النصي وفحصه */
MR.Content = (function () {
  function clean(s) { return (s || '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim(); }
  /* علامة = وحدها تفصل السبب، و== تعني علامة يساوي داخل العبارة نفسها */
  function split(s) { var m = /(^|[^=])=(?!=)/.exec(s), i = m ? m.index + m[1].length : -1, u = function (x) { return clean(x).replace(/==/g, '='); }; return i < 0 ? [u(s), ''] : [u(s.slice(0, i)), u(s.slice(i + 1))]; }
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
  /* قائمة الخانات في لوحة التعديل: كل سؤال له إجابات صحيحة وأخرى غير صحيحة. وفي الصعب أسئلة تتبدل على العبارات نفسها، ومع كل إجابة أرقام ما تصح فيه */
  function model(C) {
    function qa(q) { var pick = function (ok) { return q.items.filter(function (x) { return x.ok === ok; }).map(function (x) { return { t: x.t, w: x.why || '' }; }); }; return { q: q.q, b: q.board || '', ok: pick(true), no: pick(false) }; }
    return { title: C.title, easy: C.easy.map(qa), medium: C.medium.map(qa), hard: C.hard.map(function (q) { var ok = [], no = []; q.items.forEach(function (x) { var g = x.tags.filter(function (t) { return t > 0 && t <= q.criteria.length; }); if (g.length) ok.push({ t: x.t, g: g }); else no.push({ t: x.t }); }); return { n: q.q, c: q.criteria.slice(), ok: ok, no: no }; }) };
  }
  function one(s) { return clean(String(s || '').replace(/\s+/g, ' ')); }
  /* من الخانات إلى نص ملف الأسئلة نفسه؛ الفارغ يُترك */
  function write(M) {
    var L = ['العنوان: ' + one(M.title)], eq = function (s) { return one(s).replace(/=/g, '=='); }, put = function (k, a) { a.forEach(function (x) { if (one(x.t)) L.push(k + ': ' + eq(x.t) + (one(x.w) ? ' = ' + eq(x.w) : '')); }); };
    [['easy', 'سهل', 'السؤال'], ['medium', 'متوسط', 'الموقف']].forEach(function (V) { if (M[V[0]].length) L.push('', '== ' + V[1] + ' =='); M[V[0]].forEach(function (q) { L.push(''); if (one(q.b)) L.push('اللوح: ' + one(q.b)); L.push(V[2] + ': ' + one(q.q)); put('صحيح', q.ok); put('خطأ', q.no); }); });
    if (M.hard.length) L.push('', '== صعب =='); M.hard.forEach(function (q, i) { var at = {}, n = 0; q.c.forEach(function (c, j) { if (one(c)) at[j + 1] = ++n; }); L.push('', 'المجموعة: ' + (one(q.n) || 'مجموعة ' + (i + 1))); q.c.forEach(function (c) { if (one(c)) L.push('معيار: ' + one(c)); }); q.ok.concat(q.no).forEach(function (x) { var g = (x.g || []).map(function (t) { return at[t]; }).filter(Boolean).sort(); if (one(x.t)) L.push('عبارة: ' + eq(x.t) + ' = ' + (g.length ? g.join('، ') : 0)); }); });
    return L.join('\n');
  }
  return { parse: parse, words: words, model: model, write: write, one: one };
})();
