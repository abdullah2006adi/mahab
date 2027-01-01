/* لوحة «تعديل الأسئلة»: سطر لكل سؤال، فيه السؤال ثم إجاباته الصحيحة ثم غير الصحيحة، وإدراج قائمة من إكسل */
MR.Teacher = function (game, flow) {
  var $ = function (id) { return document.getElementById(id); }, box = $('edit'), body = $('qbody'), list = $('qlist'), P = MR.platform.store, CT = MR.Content, SH = MR.Sheet, ORIG = MR.QUESTIONS.trim(), M = null, tab = 'easy', was = '', timer = 0, pend = null, undo = null, warned = false, fresh = {};
  if (!box) return;
  var KS = ['easy', 'medium', 'hard'], NAME = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' }, HINT = { easy: '', medium: '', hard: 'في الصعب تبقى القناديل نفسها ويتغير السؤال عليها. أضئ تحت كل إجابة رقم السؤال الذي تصح فيه.' };
  function esc(s) { return String(s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nq(n) { return n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n < 11 ? n + ' أسئلة' : n + ' سؤالًا'; }
  function has(s) { return !!CT.one(s); }
  function full(a) { return a.filter(function (x) { return has(x.t); }); }
  function read(t) { return CT.model(CT.parse(t)); }
  function saved() { return P.get(MR.qKey()) || ORIG; }
  function dkey() { return 'draft.' + MR.qKey(); }

  /* ـــ الرسم ـــ */
  var MIN = 3; // خانات كل جهة: ثلاث صحيحة وثلاث غير صحيحة على سطر واحد، وما زاد ينزل تحتها
  function tip(t) { return CT.words(t) > 6 ? 'أطول من ست كلمات' : /[﴿﴾]/.test(t) ? 'الآية مكانها اللوح' : ''; }
  function spare(k, g) { return k === 'hard' ? { t: '', g: g === 'ok' ? [1] : [] } : { t: '', w: '' }; }
  function pad(k, q) { ['ok', 'no'].forEach(function (g) { var a = q[g]; while (a.length > MIN && !has(a[a.length - 1].t)) a.pop(); while (a.length < MIN) a.push(spare(k, g)); }); return q; }
  function field(p, v, ph, al, cls) { return '<textarea rows="1" data-p="' + p + '"' + (cls ? ' class="' + cls + '"' : '') + ' placeholder="' + ph + '" aria-label="' + al + '" enterkeyhint="next" autocomplete="off">' + esc(v) + '</textarea>'; }
  function answer(g, j, x, nc) {
    var ok = g === 'ok', t = tip(x.t), h = '<label class="a ' + g + '" data-g="' + g + '" data-j="' + j + '">' + field(g + '.' + j + '.t', x.t, ok ? 'صحيحة' : 'غير صحيحة', (ok ? 'إجابة صحيحة ' : 'إجابة غير صحيحة ') + (j + 1));
    if (ok && nc > 1) { h += '<span class="tgs">'; for (var k = 1; k <= nc; k++) { var on = !!(x.g && x.g.indexOf(k) >= 0); h += '<button type="button" class="tg' + (on ? ' on' : '') + '" data-a="tag" data-k="' + k + '" aria-pressed="' + on + '" aria-label="تصح في السؤال ' + k + '">' + k + '</button>'; } h += '</span>'; }
    return h + '<small' + (t ? '' : ' hidden') + '>' + t + '</small></label>';
  }
  /* ما يُفتح تحت السطر بزر النقاط: خانات زائدة، واللوح، وسبب كل إجابة */
  function more(q) {
    var b = function (a, t, g) { return '<button type="button" data-a="' + a + '"' + (g ? ' data-g="' + g + '"' : '') + '>' + t + '</button>'; }, h = '<div class="bs">' + b('add', '+ إجابة صحيحة', 'ok') + b('add', '+ إجابة غير صحيحة', 'no'); if (q.c) return h + (q.c.length < 4 ? b('addc', '+ سؤال آخر على الإجابات نفسها') : '') + '</div>';
    h += (q.sb || has(q.b) ? '' : b('board', '+ آية أو حديث على اللوح')) + '</div>'; var L = ''; ['ok', 'no'].forEach(function (g) { q[g].forEach(function (x, j) { if (has(x.t) || has(x.w)) L += '<label class="why ' + g + '"><span>' + esc(CT.one(x.t)) + '</span><input data-p="' + g + '.' + j + '.w" value="' + esc(x.w) + '" placeholder="السبب: سطر قصير يظهر بعد الهبّة" autocomplete="off"></label>'; }); }); return h + (L ? '<div class="whys">' + L + '</div>' : '<p>اكتب الإجابات أولًا، ثم اكتب هنا سبب كل واحدة إن شئت.</p>');
  }
  function extra(q) { return q.ok.concat(q.no).some(function (x) { return has(x.w); }); }
  function card(i) {
    var q = M[tab][i], nc = q.c ? q.c.length : 0, h = '<section class="q' + (q.bad ? ' bad' : '') + (fresh[i] ? ' new' : '') + (!q.c && q.ok.length < 4 && q.no.length < 4 ? ' one' : '') + '" data-i="' + i + '"><b class="n">' + (i + 1) + '</b><div class="ask">';
    if (q.c) q.c.forEach(function (c, j) { h += '<label class="cr">' + (nc > 1 ? '<i>' + (j + 1) + '</i>' : '') + field('c.' + j, c, j ? 'سؤال آخر على الإجابات نفسها' : 'السؤال، مثل: ركن من أركان الصلاة', 'السؤال ' + (j + 1)) + (nc > 1 ? '<button type="button" class="x" data-a="delc" data-k="' + j + '" aria-label="احذف السؤال ' + (j + 1) + '">×</button>' : '') + '</label>'; });
    else { h += '<label class="cr">' + field('q', q.q, 'اكتب السؤال هنا', 'السؤال ' + (i + 1)) + '</label>'; if (q.sb || has(q.b)) h += '<label class="cr">' + field('b', q.b, 'آية أو حديث على اللوح', 'آية أو حديث على اللوح', 'bd') + '</label>'; }
    h += '</div><div class="ans">'; ['ok', 'no'].forEach(function (g) { h += '<div class="g ' + g + '">' + q[g].map(function (x, j) { return answer(g, j, x, nc); }).join('') + '</div>'; });
    return h + '</div><div class="act"><button type="button" class="dots' + (extra(q) ? ' on' : '') + '" data-a="open" aria-expanded="' + !!q.op + '" title="السبب، والآية أو الحديث، وخانات أكثر" aria-label="السبب، والآية أو الحديث، وخانات أكثر"><u></u><u></u><u></u></button><button type="button" class="x" data-a="delq" title="احذف السؤال" aria-label="' + (nc > 1 ? 'احذف المجموعة ' : 'احذف السؤال ') + (i + 1) + '">×</button></div>' + (q.op ? '<div class="det">' + more(q) + '</div>' : '') + '</section>';
  }
  /* الخانة تطول مع نصها فلا يُقطع منه شيء */
  var auto = false; try { auto = window.CSS && CSS.supports('field-sizing', 'content'); } catch (e) { }
  function grow(E) { if (auto) return; E = [].slice.call(E); E.forEach(function (e) { e.style.height = 'auto'; }); E.map(function (e) { return e.scrollHeight; }).forEach(function (h, i) { E[i].style.height = h ? h + 'px' : ''; }); }
  function tabs() { [].forEach.call($('qtabs').children, function (b) { var k = b.getAttribute('data-k'); b.className = k === tab ? 'on' : ''; b.setAttribute('aria-selected', k === tab); b.innerHTML = NAME[k] + ' <i>' + M[k].length + '</i>'; }); }
  function render() { tabs(); $('qhint').textContent = HINT[tab]; $('qhint').hidden = !HINT[tab]; if (document.activeElement !== $('qtitle')) $('qtitle').value = M.title; list.innerHTML = M[tab].map(function (q, i) { return card(i); }).join('') || '<p class="none">لا أسئلة في هذا المستوى بعد. اضغط + لتضيف سؤالًا.</p>'; $('qcols').hidden = !M[tab].length; grow(list.querySelectorAll('textarea')); }
  function redo(i, sel) { var o = list.children[i], d = document.createElement('div'); d.innerHTML = card(i); list.replaceChild(d.firstChild, o); grow(list.children[i].querySelectorAll('textarea')); if (sel) focus(list.children[i].querySelector(sel)); }
  function focus(e) { if (!e) return; e.focus(); if (e.scrollIntoView) e.scrollIntoView({ block: 'center' }); }
  function say(html, kind) { var m = $('qmsg'); m.hidden = !html; m.className = 'msg ' + (kind || ''); m.innerHTML = html || ''; }

  /* ـــ المسودة: ما تكتبه يُحفظ لحظة كتابته، فلا يضيع بإغلاق اللوحة أو الصفحة ـــ */
  function plain() { return JSON.parse(JSON.stringify(M, function (k, v) { return k === 'op' || k === 'sb' || k === 'bad' ? undefined : v; })); }
  function touch(now) { clearTimeout(timer); warned = false; timer = setTimeout(keep, now ? 0 : 400); }
  function keep() { clearTimeout(timer); if (!M) return; P.set(dkey(), JSON.stringify(plain()) === was ? null : plain()); }

  function padded(m) { KS.forEach(function (k) { m[k].forEach(function (q) { pad(k, q); }); }); return m; }
  function blank(k) { return pad(k, k === 'hard' ? { n: '', c: ['', ''], ok: [{ t: '', g: [1] }, { t: '', g: [1] }, { t: '', g: [2] }], no: [] } : { q: '', b: '', ok: [], no: [] }); }
  function empty(q) { return !has(q.q) && !has(q.b) && !(q.c || []).some(has) && !full(q.ok).length && !full(q.no).length; }
  /* ما ينقص السؤال حتى يُلعب، أو نص فارغ */
  function lack(k, q) {
    if (k !== 'hard') return !has(q.q) ? 'ينقصه نص السؤال' : !full(q.ok).length ? 'تنقصه إجابة صحيحة' : !full(q.no).length ? 'تنقصه إجابة غير صحيحة' : '';
    var n = q.c.filter(has).length; if (!n) return 'ينقصه نص السؤال'; var A = full(q.ok).concat(full(q.no)); for (var j = 0; j < q.c.length; j++) if (has(q.c[j])) { var h = A.filter(function (x) { return x.g && x.g.indexOf(j + 1) >= 0; }).length, w = n > 1 ? 'السؤال ' + (j + 1) + ' منه ' : ''; if (!h) return w ? w + 'بلا إجابة صحيحة' : 'تنقصه إجابة صحيحة'; if (h === A.length) return w ? w + 'بلا إجابة غير صحيحة' : 'تنقصه إجابة غير صحيحة'; } return '';
  }

  list.addEventListener('input', function (e) {
    var s = e.target.closest('.q'), p = e.target.getAttribute('data-p'); if (!s || !p) return; var q = M[tab][+s.getAttribute('data-i')], v = e.target.value.replace(/\s*\n\s*/g, ' '), a = p.split('.'); if (a.length === 1) q[p] = v; else if (a[0] === 'c') q.c[+a[1]] = v; else { var x = q[a[0]][+a[1]]; x[a[2]] = v; if (a[2] === 't') { var m = e.target.closest('.a').querySelector('small'), t = tip(v), d = s.querySelector('.det'); m.textContent = t; m.hidden = !t; if (d) d.innerHTML = more(q); } s.querySelector('.dots').classList.toggle('on', !q.c && extra(q)); } if (e.target.tagName === 'TEXTAREA') grow([e.target]); touch();
  });
  list.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'), s = e.target.closest('.q'); if (!b || !s) return; var i = +s.getAttribute('data-i'), q = M[tab][i], a = b.getAttribute('data-a'), w = b.closest('.a'), g = w ? w.getAttribute('data-g') : b.getAttribute('data-g'), j = w ? +w.getAttribute('data-j') : 0, k = +b.getAttribute('data-k');
    e.preventDefault(); if (a === 'add') add(i, g); if (a === 'open') { q.op = !q.op; redo(i); }
    if (a === 'board') { q.sb = true; redo(i, '[data-p="b"]'); }
    if (a === 'tag') { var T = q[g][j].g || (q[g][j].g = []), at = T.indexOf(k); if (at < 0) T.push(k); else T.splice(at, 1); T.sort(); b.className = 'tg' + (at < 0 ? ' on' : ''); b.setAttribute('aria-pressed', at < 0); }
    if (a === 'addc') { q.c.push(''); redo(i, '[data-p="c.' + (q.c.length - 1) + '"]'); }
    if (a === 'delc') { q.c.splice(k, 1); q.ok.forEach(function (x) { x.g = x.g.filter(function (t) { return t !== k + 1; }).map(function (t) { return t > k + 1 ? t - 1 : t; }); if (q.c.length === 1) x.g = [1]; }); redo(i); }
    if (a === 'delq') { undo = { k: tab, i: i, q: q }; M[tab].splice(i, 1); fresh = {}; render(); say(empty(q) ? '' : 'حُذف السؤال ' + (i + 1) + '. <button type="button" data-m="undo">تراجع</button>'); }
    touch(true);
  });
  function add(i, g) { var q = M[tab][i]; q[g].push(spare(tab, g)); redo(i, '[data-p="' + g + '.' + (q[g].length - 1) + '.t"]'); }
  /* زر الإدخال ينقل إلى الخانة التالية، ومن آخر خانة إلى السؤال التالي، ومن آخر سؤال يفتح سؤالًا جديدًا */
  list.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.isComposing || !e.target.getAttribute('data-p')) return; e.preventDefault(); var t = e.target.tagName, d = e.target.closest('.det'), F = [].slice.call((d || list).querySelectorAll(d ? 'input' : 'textarea')), n = F[F.indexOf(e.target) + 1]; if (n) focus(n); else if (!d && t === 'TEXTAREA' && !empty(M[tab][M[tab].length - 1])) $('qadd').onclick();
  });
  $('qtitle').addEventListener('input', function () { M.title = $('qtitle').value; touch(); });
  $('qtabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.getAttribute('data-k'); fresh = {}; say(''); render(); body.scrollTop = 0; });
  $('qadd').onclick = function () { M[tab].push(blank(tab)); fresh = {}; render(); touch(true); focus(list.lastElementChild.querySelector('textarea')); };
  $('qmsg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var a = b.getAttribute('data-m'); if (a === 'col') { var S = pend.src, j = +b.getAttribute('data-j'); S.cols[j] = S.cols[j] === 'ok' ? 'no' : 'ok'; offer([S], pend.from); var again = $('qmsg').querySelector('[data-j="' + j + '"]'); if (again) again.focus(); return; } if (a === 'undo' && undo) { tab = undo.k; if (undo.all) M[tab] = undo.all; else M[tab].splice(undo.i, 0, undo.q); undo = null; say(''); render(); touch(true); } if (a === 'last') { load(saved()); P.set(dkey(), null); say(''); render(); } if (a === 'go') { var i = +b.getAttribute('data-i'); tab = b.getAttribute('data-k'); render(); focus(list.children[i] && list.children[i].querySelector('textarea,input')); } if (a === 'add' || a === 'rep') insert(a === 'rep'); if (a === 'no') { pend = null; say(''); }
  });

  /* ـــ إكسل ـــ */
  function level(s) { return /سهل|easy/i.test(s) ? 'easy' : /متوسط|medium/i.test(s) ? 'medium' : /صعب|hard/i.test(s) ? 'hard' : ''; }
  /* أسطر متتالية على العبارات نفسها تصير مجموعة واحدة في الصعب، وغيرها سؤال قائم بنفسه */
  function groups(Q) {
    var out = [], last = null; Q.forEach(function (x) { var all = x.ok.concat(x.no).map(function (a) { return a.t; }).sort().join('\n'); if (last && last.all === all && x.ok.length && last.c.length < 4) { last.c.push(x.q); var n = last.c.length; last.L.forEach(function (a) { if (x.ok.some(function (o) { return o.t === a.t; })) a.g.push(n); }); } else { last = { all: all, c: [x.q], L: x.ok.map(function (a) { return { t: a.t, g: [1] }; }).concat(x.no.map(function (a) { return { t: a.t, g: [] }; })) }; out.push(last); } });
    return out.map(function (o) { return { n: '', c: o.c, ok: o.L.filter(function (a) { return a.g.length; }), no: o.L.filter(function (a) { return !a.g.length; }).map(function (a) { return { t: a.t }; }) }; });
  }
  function offer(sheets, from) {
    var W = sheets.filter(function (s) { return level(s.name); }), use = W.length ? W : sheets.filter(function (s) { return s.rows.some(function (r) { return r.some(has); }); }).slice(0, 1), put = { easy: [], medium: [], hard: [] }, bad = [], long = 0, n = 0, bare = 0, cols = null;
    use.forEach(function (s) { var R = SH.questions(s.rows, s.cols), base = level(s.name) || tab; if (use.length === 1) { s.cols = R.cols; cols = R.cols && R.cols.filter(Boolean).length > 2 ? s : null; } R.bad.forEach(function (r) { bad.push(W.length > 1 ? r + ' من ورقة ' + s.name : r); }); R.qs.forEach(function (x) { put[level(x.level) || base].push(x); n++; if (!x.ok.length && !x.no.length) bare++; x.ok.concat(x.no).forEach(function (a) { if (CT.words(a.t) > 6) long++; }); }); });
    if (!n) { say('لم أجد أسئلة في ' + esc(from) + '.', 'warn'); return; } show(put, n, from, bare === n ? 0 : bad, long, cols); body.scrollTop = 0;
  }
  function show(put, n, from, bad, long, cols) {
    var at = KS.filter(function (k) { return put[k].length; }), t = ''; pend = put; pend.from = from; pend.src = cols; $('qimp').hidden = true;
    if (cols) { // الأعمدة كما فُهمت، وبضغطة تنقلب من صحيحة إلى غير صحيحة
      var R = cols.rows.filter(function (r) { return r.some(has); }).slice(0, 3), C = cols.cols; t = '<div class="tb"><table><tr>' + C.map(function (c, j) { return !c ? '' : c === 'q' ? '<th>السؤال</th>' : '<th class="' + c + '"><button type="button" data-m="col" data-j="' + j + '">' + (c === 'ok' ? 'صحيحة' : 'غير صحيحة') + '</button></th>'; }).join('') + '</tr>' + R.map(function (r) { return '<tr>' + C.map(function (c, j) { return c ? '<td>' + esc(CT.one(r[j])) + '</td>' : ''; }).join('') + '</tr>'; }).join('') + '</table></div><p>إن كان في جدولك أكثر من إجابة صحيحة، فاضغط «غير صحيحة» فوق عمودها لتصير «صحيحة».</p>';
    }
    say('وجدتُ ' + (n === 1 ? 'سؤالًا واحدًا' : n === 2 ? 'سؤالين' : nq(n)) + ' في ' + esc(from) + '، ' + (at.length > 1 ? at.map(function (k) { return NAME[k] + ' ' + put[k].length; }).join('، ') : 'وتدخل في المستوى ' + { easy: 'السهل', medium: 'المتوسط', hard: 'الصعب' }[at[0]]) + '.' + (bad === 0 ? ' وهي بلا إجابات، فتكتب إجاباتها في القائمة بعد إضافتها.' : bad.length ? ' السطر الناقص يظهر بإطار أحمر لتكمله: ' + esc(bad.slice(0, 8).join('، ')) + (bad.length > 8 ? '…' : '') + '.' : '') + (long ? ' وفيها إجابات أطول من ست كلمات، فتصغر كتابتها على القناديل.' : '') + t + '<div class="bs"><button type="button" class="main" data-m="add">أضفها إلى القائمة</button><button type="button" data-m="rep">استبدل بها القائمة</button><button type="button" data-m="no">إلغاء</button></div>');
  }
  function insert(rep) {
    var first = KS.filter(function (k) { return pend[k].length; })[0]; fresh = {}; KS.forEach(function (k) { if (!pend[k].length) return; var N = pend[k][0].c ? pend[k] : k === 'hard' ? groups(pend[k]) : pend[k].map(function (x) { var f = function (a) { return { t: a.t, w: a.why || a.w || '' }; }; return { q: x.q, b: x.board || x.b || '', ok: x.ok.map(f), no: x.no.map(f) }; }); N.forEach(function (q) { pad(k, q); q.bad = !!lack(k, q); }); var A = rep ? [] : M[k].filter(function (q) { return !empty(q); }); if (k === first) N.forEach(function (q, i) { fresh[A.length + i] = 1; }); M[k] = A.concat(N); });
    pend = null; tab = first; say(''); render(); touch(true); var s = list.querySelector('.new'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' });
  }
  function file(f) {
    if (!f) return; var r = new FileReader(); r.onload = function () { try { offer(SH.read(r.result, f.name), 'الملف «' + f.name + '»'); } catch (e) { $('qimp').hidden = true; say(e && e.message === 'xls' ? 'هذا ملف إكسل قديم. افتحه في إكسل واحفظه بصيغة xlsx، ثم أعد المحاولة.' : 'تعذرت قراءة الملف. احفظه من إكسل بصيغة xlsx، ثم أعد المحاولة.', 'warn'); } }; r.onerror = function () { say('تعذر فتح الملف.', 'warn'); }; r.readAsArrayBuffer(f);
  }
  var touchy = false; try { touchy = matchMedia('(pointer: coarse)').matches; } catch (e) { } var board = null; try { board = navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard : null; } catch (e) { }
  $('qpaste').placeholder = touchy ? 'انسخ الخلايا من إكسل، ثم اضغط «لصق»' : 'انسخ الخلايا من إكسل، ثم الصقها هنا: Ctrl + V'; $('qput').hidden = !board;
  $('qxl').onclick = function () { var m = $('qimp'); m.hidden = !m.hidden; if (!m.hidden) { say(''); body.scrollTop = 0; $('qpaste').value = ''; if (!touchy) $('qpaste').focus(); } };
  /* ما يُلصق: جدول من إكسل، أو عمود واحد منه، أو نص الأسئلة القديم */
  function grid(t, html) {
    if (t.indexOf('\t') < 0 && /<table/i.test(html || '')) try { var d = new DOMParser().parseFromString(html, 'text/html'), R = [].map.call(d.querySelectorAll('tr'), function (r) { return [].map.call(r.children, function (c) { return c.textContent; }); }).filter(function (r) { return r.some(has); }); if (R.length) return R; } catch (e) { }
    return SH.delimited(t, '\t');
  }
  function old(t) { if (!/(^|\n)\s*(السؤال|الموقف|المجموعة)\s*:/.test(t) || !/(^|\n)\s*(صحيح|عبارة)\s*:/.test(t)) return false; var N = read(/(^|\n)\s*==/.test(t) ? t : '== ' + NAME[tab] + ' ==\n' + t), n = N.easy.length + N.medium.length + N.hard.length; if (n) show(N, n, 'النص الملصق', [], 0); return !!n; }
  function take(t, html) { if (!has(t)) { say('لا شيء منسوخ. انسخ الخلايا من إكسل أولًا.', 'warn'); return; } if (!old(t)) offer([{ name: '', rows: grid(t, html) }], 'ما لصقته'); $('qpaste').value = ''; }
  $('qput').onclick = function () { board.readText().then(function (t) { take(t); }, function () { say(touchy ? 'لم يسمح المتصفح للزر. اضغط مطولًا داخل الخانة واختر «لصق».' : 'لم يسمح المتصفح للزر. اضغط داخل الخانة ثم Ctrl + V.', 'warn'); $('qpaste').focus(); }); };
  var len = 0; $('qpaste').addEventListener('input', function (e) { var v = $('qpaste').value, d = v.length - len; len = v.length; if (/Paste|Drop/.test(e.inputType || '') || d > 5 || v.indexOf('\t') >= 0) { len = 0; take(v); } }); // لصق لوحة مفاتيح الهاتف يصل كتابةً
  $('qpick').onclick = function () { $('qfin').click(); }; $('qfin').addEventListener('change', function () { var f = $('qfin').files[0]; file(f); $('qfin').value = ''; }); $('qimpx').onclick = function () { $('qimp').hidden = true; };
  box.addEventListener('dragover', function (e) { e.preventDefault(); }); box.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) file(e.dataTransfer.files[0]); });
  /* اللصق في أي مكان من اللوحة: جدول يُعرض للإضافة، وعمود واحد ينزل من الخانة إلى ما تحتها كما في إكسل */
  function paste(e) {
    if (!M) return; var c = e.clipboardData, t = c && c.getData('text/plain') || '', html = c && c.getData('text/html') || ''; if (!t) return; var f = e.target, p = f.getAttribute && f.getAttribute('data-p'), field = /^(INPUT|TEXTAREA)$/.test(f.tagName || '') && f.id !== 'qpaste';
    if (!field || t.indexOf('\t') >= 0 || /(^|\n)\s*(صحيح|عبارة)\s*:/.test(t) && /(^|\n)\s*(السؤال|الموقف|المجموعة)\s*:/.test(t)) { e.preventDefault(); e.stopPropagation(); take(t, html); return; }
    if (!p || !f.closest('.q') || f.closest('.det') || !/<table/i.test(html)) return; var R = grid(t, html).map(function (r) { return CT.one(r[0]); }).filter(Boolean); if (R.length < 2) return; e.preventDefault(); e.stopPropagation();
    var i = +f.closest('.q').getAttribute('data-i'), a = p.split('.'), L = M[tab]; undo = { k: tab, all: JSON.parse(JSON.stringify(L)) }; R.forEach(function (v, n) { var q = L[i + n] || (L[i + n] = blank(tab)); if (a.length === 1) q[p] = v; else if (a[0] === 'c') q.c[+a[1]] = v; else { while (q[a[0]].length <= +a[1]) q[a[0]].push(spare(tab, a[0])); q[a[0]][+a[1]].t = v; } }); render(); touch(true); say('نزلت ' + R.length + ' خلايا في العمود، من السؤال ' + (i + 1) + ' إلى السؤال ' + (i + R.length) + '. <button type="button" data-m="undo">تراجع</button>');
  }
  box.addEventListener('paste', paste); document.addEventListener('paste', function (e) { if (!box.contains(e.target)) paste(e); });
  function sheets() {
    var qa = function (k) { var a = Math.max.apply(null, [2].concat(M[k].map(function (q) { return full(q.ok).length; }))), b = Math.max.apply(null, [3].concat(M[k].map(function (q) { return full(q.no).length; }))), H = ['السؤال'], i; for (i = 0; i < a; i++) H.push('إجابة صحيحة'); for (i = 0; i < b; i++) H.push('إجابة غير صحيحة'); H.push('آية أو حديث على اللوح'); var c = function (x) { return CT.one(x.t) + (has(x.w) ? ' = ' + CT.one(x.w) : ''); }, pad = function (L, n) { L = full(L).map(c); while (L.length < n) L.push(''); return L; }; return [H].concat(M[k].filter(function (q) { return !empty(q); }).map(function (q) { return [CT.one(q.q)].concat(pad(q.ok, a), pad(q.no, b), [CT.one(q.b)]); })); };
    var R = [], a = 3, b = 3; M.hard.forEach(function (q) { var A = full(q.ok).concat(full(q.no)); q.c.forEach(function (c, j) { if (!has(c)) return; var y = A.filter(function (x) { return x.g && x.g.indexOf(j + 1) >= 0; }), z = A.filter(function (x) { return y.indexOf(x) < 0; }); a = Math.max(a, y.length); b = Math.max(b, z.length); R.push([CT.one(c), y, z]); }); }); var H = ['السؤال'], i; for (i = 0; i < a; i++) H.push('إجابة صحيحة'); for (i = 0; i < b; i++) H.push('إجابة غير صحيحة');
    var row = function (L, n) { L = L.map(function (x) { return CT.one(x.t); }); while (L.length < n) L.push(''); return L; }; return [{ name: NAME.easy, rows: qa('easy') }, { name: NAME.medium, rows: qa('medium') }, { name: NAME.hard, rows: [H].concat(R.map(function (r) { return [r[0]].concat(row(r[1], a), row(r[2], b)); })) }];
  }

  /* ـــ الحفظ ـــ */
  function good() { var T = { title: M.title, easy: [], medium: [], hard: [] }; KS.forEach(function (k) { T[k] = M[k].filter(function (q) { return !empty(q) && !lack(k, q); }); }); return T; }
  function text() { var t = CT.write(good()); return t === CT.write(read(ORIG)) ? ORIG : t; }
  function check() { // ما ينقص يُطلب إكماله مرة، ثم يُترك خارج اللعب ولا يُحذف من القائمة
    var L = []; KS.forEach(function (k) { M[k].forEach(function (q, i) { var w = empty(q) ? '' : lack(k, q); q.bad = !!w; if (w) L.push([k, i, w]); }); }); var T = good(), n = T.easy.length + T.medium.length + T.hard.length; if (!n) { render(); say('اكتب سؤالًا واحدًا كاملًا على الأقل: نصه، وإجابة صحيحة، وإجابة غير صحيحة.', 'warn'); return false; }
    if (L.length && !warned) { render(); say((L.length === 1 ? 'سؤال واحد لم يكتمل: ' : nq(L.length) + ' لم تكتمل: ') + L.slice(0, 5).map(function (l) { return '<button type="button" data-m="go" data-k="' + l[0] + '" data-i="' + l[1] + '">' + NAME[l[0]] + ' ' + (l[1] + 1) + ': ' + l[2] + '</button>'; }).join(' ') + '<p>أكملها، أو اضغط الزر مرة أخرى لتلعب بما اكتمل.</p>', 'warn'); warned = true; return false; } warned = false; return true;
  }
  $('qsave').onclick = function () { if (!check()) return; var t = text(), left = KS.some(function (k) { return M[k].some(function (q) { return !empty(q) && lack(k, q); }); }); clearTimeout(timer); P.set(MR.qKey(), t === ORIG ? null : t); P.set(dkey(), left ? plain() : null); flow.setContent(CT.parse(t), t); close(true); flow.city(); };

  /* نسخة كاملة من هذا الملف وفيها الأسئلة الجديدة، تعمل على أي جهاز */
  function safe(t) { return t.replace(/\\/g, '').replace(/`/g, "'").replace(/\$\{/g, '{').replace(/<\/script/gi, ''); }
  function copyOfGame(t) {
    var d = document.documentElement.cloneNode(true), S = d.querySelectorAll('script'), done = false; t = safe(t); for (var i = 0; i < S.length && !done; i++) if (/^\s*(\/\*[\s\S]*?\*\/\s*)?MR\.QUESTIONS = `/.test(S[i].textContent)) { S[i].textContent = S[i].textContent.replace(/MR\.QUESTIONS = `[\s\S]*`;/, function () { return 'MR.QUESTIONS = `\n' + t + '\n`;'; }); done = true; }
    if (!done) return null; var q = function (s) { return d.querySelector(s); }; ['#load', '#bar', '#gl', '#ui', '#turn', '#edit'].forEach(function (s) { var e = q(s); if (!e) return; e.removeAttribute('style'); if (s === '#gl' || s === '#ui' || s === '#turn') { e.removeAttribute('width'); e.removeAttribute('height'); } }); q('#load').className = ''; q('#edit').className = ''; q('#edit').setAttribute('hidden', ''); q('#qimp').setAttribute('hidden', ''); q('#qmsg').setAttribute('hidden', ''); ['#qlist', '#qmsg', '#qhint'].forEach(function (s) { q(s).textContent = ''; }); q('body').className = ''; var z = q('#qskin'); if (z) z.remove(); return '<!DOCTYPE html>\n' + d.outerHTML;
  }
  // التنزيل متاح في الموقع والملف المستقل، وتمنعه بعض صفحات العرض
  var alone = false; try { alone = window.top === window; } catch (e) { } var site = !MR.DATA; ['qfile', 'qout', 'qtpl'].forEach(function (k) { $(k).hidden = !alone; });
  $('qfile').textContent = site ? 'نزّل ملف الأسئلة' : 'نزّل نسخة من اللعبة بأسئلتي'; $('qwho').textContent = site ? 'ما تحفظه هنا يبقى على هذا الجهاز وحده. وليظهر عند كل من يفتح الرابط، يوضع ملف الأسئلة في مستودع اللعبة مكان القديم.' : alone ? 'ما تحفظه هنا يبقى على هذا الجهاز وحده. وللآخرين نزّل نسخة من اللعبة بأسئلتك، وأرسلها لهم.' : 'ما تحفظه هنا يبقى على هذا الجهاز وحده.';
  function give(parts, type, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 20000); }
  var XT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; $('qout').onclick = function () { give(SH.write(sheets()), XT, 'أسئلة صراع الرياح.xlsx'); };
  $('qtpl').onclick = function () { give(SH.write([{ name: 'الأسئلة', rows: [['السؤال', 'إجابة صحيحة', 'إجابة صحيحة', 'إجابة غير صحيحة', 'إجابة غير صحيحة', 'إجابة غير صحيحة'], ['أيّها من أركان الإسلام؟', 'إقام الصلاة', 'حج البيت', 'الإيمان بالرسل', 'الإيمان بالكتب', '']] }]), XT, 'قالب الأسئلة.xlsx'); };
  $('qfile').onclick = function () {
    if (!check()) return; var t = text(); if (site) { give(['/*  ملف الأسئلة. يُعدّل من زر «تعديل الأسئلة» في اللعبة، أو يُكتب هنا بين العلامتين ` ` فقط.  */\nMR.QUESTIONS = `\n' + safe(t) + '\n`;\n'], 'text/javascript;charset=utf-8', 'questions.js'); say('نُزّل ملف الأسئلة questions.js.'); return; }
    var h = copyOfGame(t); if (!h) { say('تعذر إعداد النسخة.', 'warn'); return; } give([h], 'text/html;charset=utf-8', 'صراع الرياح - ' + (CT.one(M.title) || 'درس جديد').replace(/[\\/:*?"<>|]/g, ' ') + '.html'); say('نُزّلت النسخة. أرسلها كما هي، فهي تعمل بنقرتين.');
  };
  $('qcopy').onclick = function () { var t = CT.write(M), ok = function () { say('نُسخت القائمة. الصقها في أي خانة هنا على الجهاز الآخر.'); }; try { navigator.clipboard.writeText(t).then(ok, old); } catch (e) { old(); } function old() { var a = document.createElement('textarea'); a.value = t; box.appendChild(a); a.select(); var y = false; try { y = document.execCommand('copy'); } catch (e) { } a.remove(); if (y) ok(); else say('منع المتصفح النسخ.', 'warn'); } };
  $('qorig').onclick = function () { load(ORIG); render(); touch(true); say('عادت الأسئلة الأصلية. اضغط «احفظ والعب» لاعتمادها.'); };

  /* ـــ الفتح والإغلاق، ومقاس الشاشة حين تظهر لوحة المفاتيح ـــ */
  /* خشب اللعبة ونحاسها وحجرها نفسها على اللوحة */
  function skin() {
    if ($('qskin')) return; var u = function (n) { return 'url("' + ((MR.DATA && MR.DATA['ui_' + n + '.png']) || 'assets/ui_' + n + '.png' + (MR.VER ? '?v=' + MR.VER : '')) + '")'; }, e = document.createElement('style'); e.id = 'qskin';
    e.textContent = '#edit .sheet{border-image:' + u('board') + ' 112 fill stretch}#edit .cr{background-image:' + u('tablet') + '}#edit .a,#edit .g0{background-image:' + u('label') + '}#edit .n{background-image:' + u('button') + '}#edit button.main,#edit #qadd b{background-image:' + u('cta') + '}'; document.head.appendChild(e);
  }
  function load(t) { M = padded(read(t)); was = JSON.stringify(plain()); fresh = {}; }
  function open() {
    load(saved()); var d = P.get(dkey()), back = d && d.easy && d.medium && d.hard; if (back) M = padded(d); tab = M[tab].length || !KS.some(function (k) { return M[k].length; }) ? tab : KS.filter(function (k) { return M[k].length; })[0]; warned = false; pend = undo = null; $('qimp').hidden = true; say(''); skin(); box.hidden = false; game.modal = true; fit(); render(); body.scrollTop = 0;
    if (back) say('هذه تعديلاتك الأخيرة، ولم تحفظها بعد. <button type="button" data-m="last">عد إلى ما حفظته</button>');
  }
  function close(done) { if (done !== true) keep(); M = null; box.hidden = true; game.modal = false; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  var low = +(/[?&]edit=(\d+)/.exec(location.search) || [])[1]; // ?edit=360 : معاينة اللوحة على ارتفاع هاتف
  function fit(e) { if (box.hidden) return; var v = window.visualViewport, z = v && v.scale < 1.05, h = low || (z ? v.height : window.innerHeight); box.style.height = h + 'px'; box.style.top = (z && !low ? v.offsetTop : 0) + 'px'; box.className = (h < 480 ? 'low' : '') + (h < 250 ? ' kbd' : '') + (window.innerWidth < 640 ? ' thin' : window.innerWidth < 1060 ? ' mid' : ''); var a = document.activeElement; if (!(e && e.type === 'scroll') && a && body.contains(a) && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' }); if (!(e && e.type === 'scroll')) grow(list.querySelectorAll('textarea')); }
  window.addEventListener('resize', fit); if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
  window.addEventListener('pagehide', function () { if (M) keep(); });
  $('qclose').onclick = close; box.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') close(); });
  flow.teacher = open;
};
