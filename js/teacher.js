/* لوحة الأسئلة: لصق النص، وفحصه فورًا، وحفظه على الجهاز، وتنزيل نسخة جاهزة من اللعبة */
MR.Teacher = function (game, flow) {
  var $ = function (id) { return document.getElementById(id); }, box = $('edit'), txt = $('qtext'), P = MR.platform.store, ORIG = MR.QUESTIONS.trim(), timer = 0, C = null;
  if (!box) return;
  function count(n, one, two, few, many) { return n === 0 ? '' : n === 1 ? one : n === 2 ? two : n < 11 ? n + ' ' + few : n + ' ' + many; }
  function check() {
    C = MR.Content.parse(txt.value); var s = [count(C.easy.length, 'سؤال سهل واحد', 'سؤالان سهلان', 'أسئلة سهلة', 'سؤالًا سهلًا'), count(C.medium.length, 'موقف متوسط واحد', 'موقفان متوسطان', 'مواقف متوسطة', 'موقفًا متوسطًا'), count(C.hard.length, 'مجموعة صعبة واحدة', 'مجموعتان صعبتان', 'مجموعات صعبة', 'مجموعة صعبة')].filter(Boolean);
    $('qsum').textContent = s.length ? 'في النص: ' + s.join('، ') + '.' : 'لا توجد أسئلة بعد.'; var U = $('qnotes'); U.textContent = '';
    if (!C.notes.length && s.length) { var ok = document.createElement('li'); ok.className = 'ok'; ok.textContent = 'النص سليم وجاهز للعب.'; U.appendChild(ok); }
    C.notes.slice(0, 12).forEach(function (n) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = 'السطر ' + n.line + ': ' + n.text; b.onclick = function () { jump(n.line); }; li.appendChild(b); U.appendChild(li); });
    $('qsave').disabled = !playable(C);
  }
  function playable(c) { return ['easy', 'medium', 'hard'].some(function (k) { return c[k].length; }) && c.easy.concat(c.medium).every(function (q) { return q.items.length > 1; }) && c.hard.every(function (q) { return q.items.length > 3 && q.criteria.length; }); }
  function jump(n) { var L = txt.value.split('\n'), a = 0; for (var i = 0; i < n - 1 && i < L.length; i++) a += L[i].length + 1; txt.focus(); txt.setSelectionRange(a, a + (L[n - 1] || '').length); txt.scrollTop = Math.max(0, (n - 4) * txt.scrollHeight / Math.max(1, L.length)); }
  function say(t) { $('qmsg').textContent = t; }
  function open() { txt.value = P.get(MR.qKey()) || ORIG; say(''); check(); box.hidden = false; game.modal = true; setTimeout(function () { txt.focus(); txt.setSelectionRange(0, 0); txt.scrollTop = 0; }, 30); }
  function close() { box.hidden = true; game.modal = false; }
  /* نسخة كاملة من هذا الملف وفيها الأسئلة الجديدة، تعمل على أي جهاز */
  function copyOfGame() {
    var d = document.documentElement.cloneNode(true), S = d.querySelectorAll('script'), t = txt.value.replace(/\\/g, '').replace(/`/g, "'").replace(/\$\{/g, '{').replace(/<\/script/gi, ''), done = false; for (var i = 0; i < S.length; i++) if (/MR\.QUESTIONS = `/.test(S[i].textContent)) { S[i].textContent = S[i].textContent.replace(/MR\.QUESTIONS = `[\s\S]*`;/, function () { return 'MR.QUESTIONS = `\n' + t + '\n`;'; }); done = true; }
    if (!done) return null; var q = function (s) { return d.querySelector(s); }; q('#load').className = ''; q('#load').removeAttribute('style'); q('#bar').removeAttribute('style'); q('#edit').setAttribute('hidden', ''); q('#qnotes').textContent = ''; q('#qsum').textContent = ''; q('body').className = ''; ['#gl', '#ui'].forEach(function (s) { q(s).removeAttribute('style'); q(s).removeAttribute('width'); q(s).removeAttribute('height'); }); return '<!DOCTYPE html>\n' + d.outerHTML;
  }
  txt.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(check, 250); });
  $('qsave').onclick = function () { check(); if (!playable(C)) { say('أكمل ما في الملاحظات أولًا.'); return; } var t = txt.value.trim(); P.set(MR.qKey(), t === ORIG ? null : t); flow.setContent(C, t); close(); flow.city(); };
  $('qorig').onclick = function () { txt.value = ORIG; check(); say('عادت الأسئلة الأصلية. اضغط «احفظ والعب» لاعتمادها.'); };
  $('qclose').onclick = close; box.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') close(); });
  $('qcopy').onclick = function () { var ok = function () { say('نُسخ النص.'); }; try { navigator.clipboard.writeText(txt.value).then(ok, old); } catch (e) { old(); } function old() { txt.focus(); txt.select(); try { if (document.execCommand('copy')) { ok(); return; } } catch (e) { } say('النص محدد، فانسخه بنفسك.'); } };
  // التنزيل متاح في الملف المستقل، وتمنعه بعض صفحات العرض
  var alone = false; try { alone = window.top === window; } catch (e) { } $('qfile').hidden = !alone; var site = !MR.DATA; if (site) $('qfile').textContent = 'نزّل ملف الأسئلة'; // في الموقع: ملف questions.js جاهزًا للرفع إلى المستودع
  function give(text, type, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 20000); }
  $('qfile').onclick = function () { check(); if (!playable(C)) { say('أكمل ما في الملاحظات أولًا.'); return; } if (site) { give('/*  ملف الأسئلة. اكتب بين العلامتين ` ` فقط. الصيغة مشروحة في اقرأني.  */\nMR.QUESTIONS = `\n' + txt.value.trim().replace(/\\/g, '').replace(/`/g, "'").replace(/\$\{/g, '{') + '\n`;\n', 'text/javascript', 'questions.js'); say('نُزّل questions.js. ارفعه إلى مستودع اللعبة مكان الملف القديم، فتتغير الأسئلة عند كل من يفتح الرابط.'); return; } var h = copyOfGame(); if (!h) { say('تعذر إعداد النسخة.'); return; } give(h, 'text/html', 'صراع الرياح - ' + (C.title || 'درس جديد').replace(/[\\/:*?"<>|]/g, ' ') + '.html'); say('نُزّلت النسخة. أرسلها كما هي، فهي تعمل بنقرتين.'); };
  flow.teacher = open;
};
