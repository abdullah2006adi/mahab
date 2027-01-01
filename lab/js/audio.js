/* أصوات من الطبيعة والمكان، تُولَّد لحظيًا: ريح وبحر ومطر ولهب ونحاس وحجر. لا آلات موسيقية */
MR.Audio = (function () {
  var A = null, out, fx, nb, bed = {}, on = true, V = { wind: 0, pan: 0, flame: 0, sea: 0, rain: 0, calm: .25 };
  function noise(sec, brown) { var n = A.sampleRate * sec, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0), l = 0, i; for (i = 0; i < n; i++) { var w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.4; } else d[i] = w; } var f = Math.floor(A.sampleRate * .25); for (i = 0; i < f; i++) { var k = i / f; d[i] = d[i] * Math.sqrt(k) + d[n - f + i] * Math.sqrt(1 - k); } return { b: b, end: (n - f) / A.sampleRate }; }
  function src(N, rate) { var s = A.createBufferSource(); s.buffer = N.b; s.loop = true; s.loopEnd = N.end; s.playbackRate.value = rate || 1; return s; }
  function flt(type, f, q) { var x = A.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; return x; }
  function gain(v) { var g = A.createGain(); g.gain.value = v; return g; }
  function pan(v) { if (A.createStereoPanner) { var p = A.createStereoPanner(); p.pan.value = v; return p; } return gain(1); }
  function chain() { for (var i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); return arguments[arguments.length - 1]; }
  function start(ctx) {
    if (A) { if (A.state === 'suspended' && A.resume) A.resume(); return; }
    var C = window.AudioContext || window.webkitAudioContext; if (!ctx && !C) return;
    try { A = ctx || new C(); } catch (e) { return; }
    out = gain(on ? .9 : 0); var cmp = A.createDynamicsCompressor(); cmp.threshold.value = -16; cmp.ratio.value = 3; chain(out, cmp, A.destination); fx = gain(1.75); fx.connect(out);
    nb = { w: noise(5, 0), b: noise(7, 1) };
    var p = bed.pan = pan(0); p.connect(out);
    // جسم الريح، ثم صفيرها، ثم همسها في السعف
    function layer(n, r, f, g, to) { var s = src(n, r); f.reduce(function (a, b) { a.connect(b); return b; }, s).connect(g); g.connect(to); s.start(); return g; }
    bed.f1 = flt('bandpass', 260, .7); bed.g1 = layer(nb.b, 1, [bed.f1], gain(0), p);
    bed.f2 = flt('bandpass', 620, 7); bed.g2 = layer(nb.w, .9, [bed.f2], gain(0), p);
    bed.g3 = layer(nb.w, 1.1, [flt('highpass', 2600), flt('lowpass', 7200)], gain(0), p);
    bed.fl = layer(nb.b, 1.7, [flt('bandpass', 420, .8)], gain(0), out);
    bed.sea = layer(nb.w, .8, [flt('lowpass', 620, .3)], gain(0), out); bed.rain = layer(nb.w, 1.3, [flt('highpass', 1700), flt('lowpass', 9000)], gain(0), out); bed.rain2 = layer(nb.b, 2.1, [flt('lowpass', 900)], gain(0), out);
  }
  function to(p, v, tc) { p.setTargetAtTime(v, A.currentTime, tc || .08); }
  var ph = 0;
  function update(dt) {
    if (!A) return; ph += dt; var g = V.wind, lf = .5 + .5 * Math.sin(ph * 1.7) * Math.sin(ph * .61 + 1);
    to(bed.g1.gain, .05 + V.calm * .22 * (.6 + .4 * lf) + g * 1.15, .12); to(bed.f1.frequency, 200 + g * 330 + lf * 60, .15); to(bed.g2.gain, g * g * .20 + V.calm * .012 * lf, .14); to(bed.f2.frequency, 480 + g * 420 + Math.sin(ph * 2.3) * 70, .18); to(bed.g3.gain, g * .040 + V.calm * .006 * lf, .12);
    if (bed.pan.pan) to(bed.pan.pan, V.pan * (.25 + .6 * Math.min(1, g * 1.4)), .15);
    to(bed.fl.gain, V.flame * (.10 + .10 * Math.abs(Math.sin(ph * 23) * Math.sin(ph * 37))), .02); to(bed.sea.gain, V.sea * (.10 + .12 * Math.pow(.5 + .5 * Math.sin(ph * .55), 2)), .3); to(bed.rain.gain, V.rain * .055, .3); to(bed.rain2.gain, V.rain * .30, .3);
  }
  function burst(o) { if (!A || !on) return; var t = A.currentTime + (o.at || 0), s = src(o.brown ? nb.b : nb.w, o.rate || 1), f = flt(o.type || 'bandpass', o.f0, o.q || .8), g = gain(0), p = pan(o.pan || 0); f.frequency.setValueAtTime(o.f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1 || o.f0), t + o.d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.g, t + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + o.d); chain(s, f, g, p, fx); s.start(t, Math.random() * 3); s.stop(t + o.d + .05); }
  /* رنين النحاس: ترددات وعاء معدني غير توافقية */
  function brass(f, g, d, pn, at) { if (!A || !on) return; var t = A.currentTime + (at || 0), p = pan(pn || 0); p.connect(fx); [[1, 1, 1], [2.76, .5, .62], [5.4, .26, .4], [8.93, .12, .22], [1.006, .5, .9]].forEach(function (m) { var o = A.createOscillator(), q = gain(0); o.frequency.value = f * m[0]; q.gain.setValueAtTime(.0001, t); q.gain.linearRampToValueAtTime(g * m[1], t + .004); q.gain.exponentialRampToValueAtTime(.0001, t + d * m[2]); chain(o, q, p); o.start(t); o.stop(t + d * m[2] + .05); }); burst({ f0: 3200, f1: 1800, d: .05, g: g * .8, a: .001, pan: pn, at: at }); }
  var S = {
    out: function (p) { burst({ f0: 900, f1: 240, d: .42, g: .62, a: .02, pan: p }); burst({ f0: 2600, f1: 900, d: .9, g: .05, a: .1, pan: p }); },
    ignite: function (p) { burst({ f0: 260, f1: 1100, d: .38, g: .8, a: .09, pan: p, brown: 1, rate: 2 }); burst({ f0: 1800, f1: 3400, d: .3, g: .06, a: .05, pan: p }); },
    rescue: function (p) { brass(523, .13, 2.2, p); brass(784, .07, 1.8, p, .06); },
    good: function (p, i) { brass([392, 440, 523, 587, 659, 784][(i || 0) % 6], .085, 1.7, p); },
    ember: function (p) { burst({ f0: 420, f1: 110, d: .7, g: .9, a: .03, pan: p, brown: 1 }); },
    smoky: function (p) { burst({ f0: 180, f1: 420, d: .7, g: .5, a: .16, pan: p, brown: 1, rate: 1.4 }); for (var i = 0; i < 5; i++) burst({ f0: 2400 + Math.random() * 1500, d: .03, g: .11, a: .001, pan: p, at: .1 + Math.random() * .6 }); },
    count: function (p, i) { brass([330, 392, 494][i || 0] || 392, .11, .8, 0); burst({ f0: 300, f1: 700 + 200 * (i || 0), d: .7, g: .22 + .10 * (i || 0), a: .3, brown: 1, rate: 1.5 }); },
    tap: function () { brass(880, .05, .35, 0); burst({ f0: 700, f1: 300, d: .08, g: .16, a: .002 }); },
    stone: function () { for (var i = 0; i < 9; i++) burst({ f0: 210 + Math.random() * 160, f1: 120, d: .16, g: .7, a: .02, brown: 1, rate: 1.6, at: i * .085 }); burst({ f0: 95, f1: 60, d: .4, g: 1.5, a: .005, brown: 1, at: .82 }); },
    thunder: function () { for (var i = 0; i < 6; i++) burst({ f0: 130 - i * 9, f1: 48, d: 1.7 + i * .35, g: 1.7 - i * .16, a: .02 + i * .1, brown: 1, at: i * .16, pan: (Math.random() - .5) * .8 }); burst({ f0: 1400, f1: 200, d: .5, g: .22, a: .004 }); },
    win: function () { [392, 523, 659, 784].forEach(function (f, i) { brass(f, .09, 2.8, (i - 1.5) * .3, i * .22); }); }
  };
  function play(n, a, b) { if (A && on && S[n]) try { S[n](a, b); } catch (e) { } }
  function mute(m) { on = !m; if (A) to(out.gain, on ? .9 : 0, .05); }
  return { start: start, update: update, play: play, mute: mute, V: V, get on() { return on; }, get ctx() { return A; } };
})();
