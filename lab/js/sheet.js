/* ملفات إكسل دون مكتبة: قراءة xlsx وcsv والخلايا الملصوقة، وكتابة ملف xlsx من ورقة أو أكثر */
MR.Sheet = (function () {
  /* فك ضغط deflate، فيعمل في كل متصفح ولو كان قديمًا */
  function inflate(src) {
    var p = 0, bit = 0, nb = 0, out = [], LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    function bits(n) { while (nb < n) { if (p >= src.length) throw new Error('zip'); bit |= src[p++] << nb; nb += 8; } var v = bit & (1 << n) - 1; bit >>>= n; nb -= n; return v; }
    function tree(len) { var cnt = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(len.length), i; for (i = 0; i < len.length; i++) cnt[len[i]]++; cnt[0] = 0; for (i = 1; i < 16; i++) off[i] = off[i - 1] + cnt[i - 1]; for (i = 0; i < len.length; i++) if (len[i]) sym[off[len[i]]++] = i; return { c: cnt, s: sym }; }
    function read(T) { var code = 0, first = 0, idx = 0; for (var l = 1; l < 16; l++) { code |= bits(1); var n = T.c[l]; if (code - n < first) return T.s[idx + (code - first)]; idx += n; first = first + n << 1; code <<= 1; } throw new Error('zip'); }
    var fixL = null, fixD = null, last, type, i;
    do {
      last = bits(1); type = bits(2);
      if (type === 0) { bit = nb = 0; var n = src[p] | src[p + 1] << 8; p += 4; for (i = 0; i < n; i++) out.push(src[p++]); continue; }
      var TL, TD; if (type === 1) { if (!fixL) { var a = []; for (i = 0; i < 288; i++) a.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); fixL = tree(a); a = []; for (i = 0; i < 30; i++) a.push(5); fixD = tree(a); } TL = fixL; TD = fixD; }
      else if (type === 2) { var hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19), O = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]; for (i = 0; i < hc; i++) cl[O[i]] = bits(3); var ct = tree(cl), L = []; while (L.length < hl + hd) { var s = read(ct), r, v; if (s < 16) { L.push(s); continue; } if (s === 16) { v = L[L.length - 1]; r = 3 + bits(2); } else if (s === 17) { v = 0; r = 3 + bits(3); } else { v = 0; r = 11 + bits(7); } while (r--) L.push(v); } TL = tree(L.slice(0, hl)); TD = tree(L.slice(hl)); }
      else throw new Error('zip');
      for (; ;) { var q = read(TL); if (q < 256) out.push(q); else if (q === 256) break; else { q -= 257; var len = LB[q] + bits(LX[q]), d = read(TD), dist = DB[d] + bits(DX[d]), from = out.length - dist; if (from < 0) throw new Error('zip'); for (i = 0; i < len; i++) out.push(out[from + i]); } }
    } while (!last); return new Uint8Array(out);
  }
  function unzip(buf) {
    var u = new Uint8Array(buf), d = new DataView(u.buffer, u.byteOffset, u.byteLength), e = -1, i, F = {}, T = new TextDecoder(); for (i = u.length - 22; i >= Math.max(0, u.length - 65600); i--) if (d.getUint32(i, true) === 0x06054b50) { e = i; break; } if (e < 0) throw new Error('zip');
    var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true); for (i = 0; i < n && d.getUint32(p, true) === 0x02014b50; i++) { var nl = d.getUint16(p + 28, true); F[T.decode(u.subarray(p + 46, p + 46 + nl))] = { m: d.getUint16(p + 10, true), n: d.getUint32(p + 20, true), o: d.getUint32(p + 42, true) }; p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); }
    return { names: Object.keys(F), get: function (k) { var f = F[k]; if (!f) return ''; var s = f.o + 30 + d.getUint16(f.o + 26, true) + d.getUint16(f.o + 28, true), raw = u.subarray(s, s + f.n); return T.decode(f.m === 0 ? raw : inflate(raw)); } };
  }
  function ent(s) { return s.replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, function (m, e) { return e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e.toLowerCase()]; }).replace(/_x000D_/g, ''); }
  function texts(x) { var t = '', R = /<(?:\w+:)?t\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?t>)/g, m; x = x.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, ''); while (m = R.exec(x)) t += m[1] || ''; return ent(t); }
  function num(v) { var x = Number(v); return v === '' || !isFinite(x) ? v : String(parseFloat(x.toPrecision(12))); }
  function each(x, tag, fn) { var R = new RegExp('<(?:\\w+:)?' + tag + '\\b([^>]*?)(?:/>|>([\\s\\S]*?)</(?:\\w+:)?' + tag + '>)', 'g'), m; while (m = R.exec(x)) fn(m[1], m[2] || ''); }
  function attr(a, k) { var m = new RegExp('(?:^|\\s)' + k + '="([^"]*)"').exec(a); return m ? ent(m[1]) : ''; }
  /* كل الأوراق الظاهرة بترتيبها: [{name, rows}] */
  function xlsx(buf) {
    var z = unzip(buf), ss = [], rel = {}, out = []; each(z.get('xl/sharedStrings.xml'), 'si', function (a, b) { ss.push(texts(b)); });
    each(z.get('xl/_rels/workbook.xml.rels'), 'Relationship', function (a) { var t = attr(a, 'Target'); rel[attr(a, 'Id')] = t[0] === '/' ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''); });
    each(z.get('xl/workbook.xml'), 'sheet', function (a) { if (/hidden/i.test(attr(a, 'state'))) return; var p = rel[attr(a, 'r:id') || attr(a, 'd3p1:id')]; if (p && z.names.indexOf(p) >= 0 && /worksheets\//.test(p)) out.push({ name: attr(a, 'name'), path: p }); });
    if (!out.length) out = z.names.filter(function (n) { return /^xl\/worksheets\/[^/]+\.xml$/.test(n); }).sort().map(function (n) { return { name: '', path: n }; }); if (!out.length) throw new Error('sheet');
    return out.map(function (s) {
      var rows = []; each(z.get(s.path), 'row', function (ra, rb) {
        var rn = +attr(ra, 'r'), ri = rn ? rn - 1 : rows.length, row = [], ci = 0; each(rb, 'c', function (a, b) {
          var ref = /^([A-Z]+)\d+$/i.exec(attr(a, 'r')), t = attr(a, 't') || 'n', v = null, val = ''; if (ref) { ci = 0; ref[1].toUpperCase().split('').forEach(function (c) { ci = ci * 26 + c.charCodeAt(0) - 64; }); ci--; }
          each(b, 'v', function (x, y) { v = y; }); if (t === 's') val = v === null ? '' : ss[+v] || ''; else if (t === 'inlineStr') val = texts(b); else if (t === 'b') val = v === '1' ? 'صح' : 'خطأ'; else if (t === 'e') val = ''; else if (t === 'str') val = v === null ? '' : ent(v); else val = v === null ? '' : num(ent(v)); row[ci++] = val;
        }); if (ri < 20000) rows[ri] = Array.from(row, function (x) { return x === undefined ? '' : x; });
      }); return { name: s.name, rows: Array.from(rows, function (r) { return r || []; }) };
    });
  }
  /* ملف csv من إكسل العربي قد يكون بترميز ويندوز القديم */
  function decode(buf) { var u = new Uint8Array(buf); if (u[0] === 255 && u[1] === 254) return new TextDecoder('utf-16le').decode(u.subarray(2)); if (u[0] === 254 && u[1] === 255) return new TextDecoder('utf-16be').decode(u.subarray(2)); try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (e) { return new TextDecoder('windows-1256').decode(u); } }
  function delimited(t, dl) {
    t = t.replace(/^\uFEFF/, ''); if (!dl) { var f = t.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, ''), n = function (c) { return f.split(c).length; }; dl = n('\t') > 1 ? '\t' : n(';') > n(',') ? ';' : ','; }
    var rows = [], row = [], c = '', q = false, i = 0; while (i < t.length) { var h = t[i]; if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i += 2; continue; } q = false; } else c += h; i++; continue; } if (h === '"' && c === '') q = true; else if (h === dl) { row.push(c); c = ''; } else if (h === '\r' || h === '\n') { row.push(c); rows.push(row); row = []; c = ''; if (h === '\r' && t[i + 1] === '\n') i++; } else c += h; i++; } if (c !== '' || row.length) { row.push(c); rows.push(row); } return rows;
  }
  function read(buf, name) { var u = new Uint8Array(buf); if (u[0] === 0xD0 && u[1] === 0xCF) throw new Error('xls'); return u[0] === 0x50 && u[1] === 0x4B ? xlsx(buf) : [{ name: '', rows: delimited(decode(buf)) }]; }

  /* الأسطر إلى أسئلة: [{q, board, level, ok:[{t,why}], no:[...], row}] . بلا عناوين: السؤال، ثم الصحيحة، ثم كل ما بعدها غير صحيح */
  function kind(c) { return /غير\s*(ال)?صحيح|خاط[ئي]|خط[أا]|wrong|incorrect|distract/i.test(c) ? 'no' : /لوح|آية|اية|الآيه|حديث|board/i.test(c) ? 'board' : /مستوى|level/i.test(c) ? 'level' : /صحيح|صواب|correct|^(ال)?(إجابة|اجابة|جواب)$/i.test(c) ? 'ok' : /خيار|اختيار|بديل|option|^answer\s*\d|^(ال)?(إجابة|اجابة)\s*\d|^[أابجدهـ]$|^[a-f]$/i.test(c) ? 'opt' : /سؤال|أسئلة|اسئلة|موقف|معيار|question/i.test(c) ? 'q' : ''; }
  function one(s) { return String(s === undefined || s === null ? '' : s).replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim(); }
  function many(s) { return String(s || '').split(/\s*(?:\r?\n|\||؛|;)\s*/).map(one).filter(Boolean).map(function (x) { var i = x.indexOf(' = '); return i < 0 ? { t: x, why: '' } : { t: one(x.slice(0, i)), why: one(x.slice(i + 3)) }; }).filter(function (x) { return x.t; }); }
  /* أعمدة بلا عناوين: أول عمود فيه كلام هو السؤال (وما قبله فارغ أو ترقيم)، ثم الصحيحة، ثم غير الصحيحة */
  function guess(rows) {
    var n = 0, K = [], q = -1; rows.forEach(function (r) { n = Math.max(n, r.length); }); for (var j = 0; j < n; j++) { var V = rows.map(function (r) { return one(r[j]); }).filter(Boolean); if (!V.length) { K.push(''); continue; } if (q < 0) { var num = V.every(function (v) { return /^[\d٠-٩]{1,3}[.)\-]?$/.test(v); }); if (num && n > 1) { K.push(''); continue; } q = j; K.push('q'); } else K.push(K.indexOf('ok') < 0 ? 'ok' : 'no'); } return K;
  }
  function questions(rows, cols) {
    var R = { qs: [], bad: [], header: false, cols: null }, at = -1, K = null, i; for (i = 0; i < rows.length; i++) if (rows[i].some(function (c) { return one(c); })) { at = i; break; } if (at < 0) return R;
    var H = rows[at].map(one), k = H.map(kind), sane = H.every(function (c) { return c.length < 40 && !/[؟?]/.test(c); }); if (sane && k.indexOf('q') >= 0 && H[k.indexOf('q')].length < 23 && k.filter(Boolean).length > 1) { K = k; R.header = true; for (i = 1; i < 60; i++) if (!K[i] && !H[i] && (K[i - 1] === 'no' || K[i - 1] === 'ok')) K[i] = K[i - 1]; }
    if (!K) K = R.cols = cols || guess(rows);
    for (i = R.header ? at + 1 : at; i < rows.length; i++) {
      var r = rows[i]; if (!r.some(function (c) { return one(c); })) continue; var x = { q: '', board: '', level: '', ok: [], no: [], row: i + 1 }, opt = [], key = [];
      r.forEach(function (c, j) { var g = K[j]; if (g === 'q') x.q = x.q || one(c); else if (g === 'board') x.board = one(c); else if (g === 'level') x.level = one(c); else if (g === 'ok' && K.indexOf('opt') >= 0) key.push(one(c)); else if (g === 'ok' || g === 'no') x[g] = x[g].concat(many(c)); else if (g === 'opt') opt.push(one(c)); });
      if (opt.length) { // جدول اختيارات وعمود فيه رقم الصحيح أو حرفه أو نصه
        var want = key.join('،').split(/[،,;؛|\n]/).map(one).filter(Boolean), good = {}; want.forEach(function (w) { var n = -1; opt.forEach(function (o, j) { if (o && o === w) n = j; }); if (n < 0 && /^[\d٠-٩]$/.test(w)) n = '٠١٢٣٤٥٦٧٨٩'.indexOf(w) >= 0 ? '٠١٢٣٤٥٦٧٨٩'.indexOf(w) - 1 : +w - 1; if (n < 0) n = 'أبجده'.indexOf(w.replace(/[اإآ]/, 'أ').replace(/^هـ$/, 'ه')); if (n < 0 && /^[a-f]$/i.test(w)) n = w.toLowerCase().charCodeAt(0) - 97; if (n >= 0) good[n] = 1; }); opt.forEach(function (o, j) { if (o) x[good[j] ? 'ok' : 'no'].push({ t: o, why: '' }); });
      }
      if (!x.q || !x.ok.length || !x.no.length) R.bad.push(i + 1); R.qs.push(x);
    } return R;
  }

  /* كتابة ملف إكسل: أوراق من اليمين إلى اليسار، وأول سطر فيها عناوين */
  var CRC = null; function crc(u) { if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; CRC[n] = c >>> 0; } } var r = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) r = CRC[(r ^ u[i]) & 255] ^ r >>> 8; return (r ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var E = new TextEncoder(), P = [], C = [], off = 0, cs = 0; function head(sig, f, extra) { var b = new Uint8Array((extra ? 46 : 30) + f.n.length), d = new DataView(b.buffer), o = extra ? 2 : 0; d.setUint32(0, sig, true); d.setUint16(4, 20, true); if (extra) d.setUint16(6, 20, true); d.setUint16(6 + o, 0x0800, true); d.setUint16(12 + o, 0x21, true); d.setUint32(14 + o, f.c, true); d.setUint32(18 + o, f.d.length, true); d.setUint32(22 + o, f.d.length, true); d.setUint16(26 + o, f.n.length, true); if (extra) d.setUint32(42, f.o, true); b.set(f.n, extra ? 46 : 30); return b; }
    files.forEach(function (x) { var f = { n: E.encode(x[0]), d: E.encode(x[1]), o: off }; f.c = crc(f.d); var h = head(0x04034b50, f); P.push(h, f.d); off += h.length + f.d.length; h = head(0x02014b50, f, true); C.push(h); cs += h.length; }); var e = new Uint8Array(22), d = new DataView(e.buffer); d.setUint32(0, 0x06054b50, true); d.setUint16(8, files.length, true); d.setUint16(10, files.length, true); d.setUint32(12, cs, true); d.setUint32(16, off, true); return P.concat(C, [e]);
  }
  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function col(i) { var s = ''; i++; while (i) { s = String.fromCharCode(65 + (i - 1) % 26) + s; i = Math.floor((i - 1) / 26); } return s; }
  function write(sheets) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/', f = [];
    f.push(['[Content_Types].xml', X + '<Types xmlns="' + M + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>']);
    f.push(['_rels/.rels', X + '<Relationships xmlns="' + M + 'package/2006/relationships"><Relationship Id="rId1" Type="' + M + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
    f.push(['xl/workbook.xml', X + '<workbook xmlns="' + M + 'spreadsheetml/2006/main" xmlns:r="' + M + 'officeDocument/2006/relationships"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>']);
    f.push(['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + M + 'package/2006/relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + M + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + M + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>']);
    f.push(['xl/styles.xml', X + '<styleSheet xmlns="' + M + 'spreadsheetml/2006/main"><fonts count="2"><font><sz val="12"/><name val="Arial"/></font><font><b/><sz val="12"/><name val="Arial"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE3B0"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD5EBD0"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF6D5CB"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/></xf>' + [0, 2, 3, 4].map(function (b) { return '<xf numFmtId="0" fontId="1" fillId="' + b + '" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" readingOrder="2"/></xf>'; }).join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
    sheets.forEach(function (s, i) { var n = Math.max.apply(null, s.rows.map(function (r) { return r.length; }).concat(1)); f.push(['xl/worksheets/sheet' + (i + 1) + '.xml', X + '<worksheet xmlns="' + M + 'spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="46" customWidth="1"/><col min="2" max="' + Math.max(2, n) + '" width="26" customWidth="1"/></cols><sheetData>' + s.rows.map(function (r, y) { return '<row r="' + (y + 1) + '">' + r.map(function (c, j) { if (!c && y) return ''; var st = y ? 0 : { q: 2, ok: 3, no: 4 }[kind(c)] || 1; return '<c r="' + col(j) + (y + 1) + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + esc(c) + '</t></is></c>'; }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>']); });
    return zip(f);
  }
  return { read: read, delimited: delimited, questions: questions, write: write, inflate: inflate, one: one };
})();
