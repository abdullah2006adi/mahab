/* المشهد: صورة أساس لضوء القمر، وصورة مستقلة لنور كل قنديل، تُجمع لحظيًا */
MR.Scene = (function () {
  var G = MR.GL, comp, pack;
  var VS = 'attribute vec2 q; varying vec2 v; void main(){ v=q; gl_Position=vec4(q*2.-1.,0.,1.); }';
  function shaders() {
    if (comp) return;
    pack = G.program(VS, 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,v).g); }');
    comp = G.program(VS, [
      'varying vec2 v; uniform sampler2D tB,tT,t0,t1,t2,tM; uniform vec4 uFit; uniform vec4 uL0,uL1,uL2; uniform vec3 uS; uniform float uBase,uTime,uFlash,uDawn; uniform vec4 uWin; uniform vec4 uWinX; uniform vec4 uSway; uniform vec3 uMoon; uniform vec2 uPx; uniform sampler2D tD; uniform vec4 uCity; uniform float uOnly;',
      'float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }',
      'vec3 aces(vec3 a){ return clamp(a*(2.51*a+.03)/(a*(2.43*a+.59)+.14),0.,1.); }',
      'void main(){',
      ' vec2 u=uFit.xy+(v-.5)*uFit.zw; u.y=1.-u.y;',
      ' vec3 mk=texture2D(tM,u).rgb; float sw=mk.r;',
      ' if(uCity.y>0.&&mk.g>.5){ float d=smoothstep(.70,1.,u.y); u.y+=(sin(u.y*mix(900.,330.,d)+uTime*1.9+u.x*37.)+sin(u.y*mix(620.,210.,d)-uTime*1.3-u.x*61.))*mix(.0006,.0022,d)*uCity.y; u.x+=sin(u.y*150.+uTime*1.1)*.0009*uCity.y; if(texture2D(tM,u).g<.5) u=uFit.xy*vec2(1.,-1.)+vec2(0.,1.)+(v-.5)*uFit.zw*vec2(1.,-1.); }',
      ' if(sw>.01){ float n=sin(uTime*2.1+u.x*38.+u.y*21.)*.5+sin(uTime*3.7+u.x*17.-u.y*44.)*.35+sin(uTime*7.3+u.x*90.)*.15; vec2 o=sw*(uSway.xy*(1.+.45*n)+vec2(n*uSway.z,n*uSway.z*.4)); vec2 u2=u-o; float s2=texture2D(tM,u2).r; u=mix(u,u2,step(.01,max(s2,sw))); }',
      ' vec3 b=texture2D(tB,u).rgb; b=b*b*uS.x*uBase*(1.+uFlash*vec3(5.,6.,8.)); b*=uMoon;',
      ' vec3 tint=texture2D(tT,u).rgb*3.; vec4 a=texture2D(t0,u),c=texture2D(t1,u),d=texture2D(t2,u); vec3 m=texture2D(tM,u).rgb; if(uOnly>.5&&m.g<.5) discard;',
      ' float L=(dot(a*a,uL0)+dot(c*c,uL1)+dot(d*d,uL2))*uS.y;',
      ' vec4 wx=exp(-pow((vec4(u.x)-uWinX)*7.,vec4(2.))); float w=m.b*m.b*uS.z*dot(uWin,wx); w=w/(1.+.42*w); vec3 wc=mix(tint,vec3(1.40,.62,.17),.55);',
      ' if(uCity.y>0.) w=0.; vec3 col=b+tint*L*(1.-.75*uCity.x)+wc*w;',
      ' if(uCity.y>0.){ float sk=smoothstep(.5,.95,texture2D(tM,u).b); vec2 g=u*vec2(190.,119.),c0=floor(g); float r=h(c0); vec2 o=vec2(h(c0+3.1),h(c0+7.7))*.7+.15; float st=step(.90,r)*smoothstep(.13,.0,length(fract(g)-o))*(.35+.65*h(c0+1.7))*(.75+.25*sin(uTime*(1.+3.*h(c0+9.))+r*80.)); col+=vec3(.55,.66,.9)*st*sk*(1.-uCity.x)*smoothstep(.45,.05,u.y)*.55; vec3 dn=texture2D(tD,u).rgb; dn=dn*dn*uCity.z; col=mix(col,dn,smoothstep(0.,1.,uCity.x)); }',
      ' col=aces(col); col=pow(col,vec3(1./2.2));',
      ' col+=(h(v*917.+fract(uTime))-.5)/255.*1.6;',
      ' gl_FragColor=vec4(col,1.); }'].join('\n'));
  }
  function load(name, meta, onProg) {
    shaders();
    var n = meta.spots.length, files = ['base', 'tint', 'mask'], i; for (i = 0; i < n; i++) files.push('l' + i); if (meta.dawn) files.push('dawn'); if (meta.env) files.push('env'); if (meta.wet) files.push('wet');
    var got = 0, imgs = {};
    return Promise.all(files.map(function (f) {
      return MR.platform.image(name + '_' + f + (f === 'mask' ? '.png' : '.jpg')).then(function (im) { imgs[f] = im; got++; if (onProg) onProg(got / files.length); });
    })).then(function () {
      var gl = G.gl, S = { name: name, meta: meta, n: n }, w = imgs.l0.width, h = imgs.l0.height, k, j;
      S.base = G.tex(0, 0, imgs.base); S.tint = G.tex(0, 0, imgs.tint); S.mask = G.tex(0, 0, imgs.mask); S.pk = []; if (imgs.dawn) S.dawn = G.tex(0, 0, imgs.dawn); if (imgs.env) S.env = G.tex(0, 0, imgs.env); if (imgs.wet) S.wet = G.tex(0, 0, imgs.wet);
      G.blend('none');
      for (k = 0; k < 3; k++) {
        var T = k * 4 < n ? G.target(w, h) : G.target(2, 2); G.to(T); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        for (j = 0; j < 4 && k * 4 + j < n; j++) {
          var im = imgs['l' + (k * 4 + j)], t = G.tex(0, 0, im); gl.colorMask(j === 0, j === 1, j === 2, j === 3);
          G.use(pack, { t: t }); G.quad(pack); G.free(t);
        }
        gl.colorMask(true, true, true, true); S.pk.push(T);
      }
      G.to(null, 1, 1);
      S.vp = meta.vp; S.fit = [.5, .5, 1, 1]; S.W = 1600; S.H = 1000; S.L = new Float32Array(12); S.win = [0, 0, 0, 0]; S.hom = hom(meta.vp);
      // صورة المشهد مقلوبًا تحت مستوى الأرض، للأرض المبتلة
      return meta.mir ? load(meta.mir, MR.SCENES[meta.mir]).then(function (R) { S.mir = R; return S; }) : S;
    });
  }
  /* من الصورة إلى الأرض: معكوس إسقاط المستوى ع = 0 */
  function hom(m) {
    var a = m[0][0], b = m[0][1], c = m[0][3], d = m[1][0], e = m[1][1], f = m[1][3], g = m[3][0], h = m[3][1], i = m[3][3];
    return [[e * i - f * h, c * h - b * i, b * f - c * e], [f * g - d * i, a * i - c * g, c * d - a * f], [d * h - e * g, b * g - a * h, a * e - b * d]];
  }
  function free(S) { if (!S) return; free(S.mir); [S.base, S.tint, S.mask, S.dawn, S.env, S.wet].concat(S.pk).forEach(G.free); }
  /* fit: كيف تُقص الصورة لتملأ أي شاشة */
  function fit(S, W, H) {
    var a = W / H, A = S.meta.w / S.meta.h, f = S.meta.focus || [.5, .5], kx = 1, ky = 1;
    if (a > A) ky = A / a; else kx = a / A;
    var fx = Math.min(Math.max(f[0], kx / 2), 1 - kx / 2), fy = Math.min(Math.max(1 - f[1], ky / 2), 1 - ky / 2);
    if (S.zoom && S.zoom.m > .001) { var z = S.zoom, q = 1 + (z.k - 1) * z.m; kx /= q; ky /= q; fx = Math.min(Math.max(fx + (z.x - fx) * z.m, kx / 2), 1 - kx / 2); fy = Math.min(Math.max(fy + (1 - z.y - fy) * z.m, ky / 2), 1 - ky / 2); }
    S.fit = [fx, fy, kx, ky]; S.W = W; S.H = H;
    return S.fit;
  }
  /* نقطة من العالم إلى الشاشة: [x,y,scale px/m] */
  function project(S, x, y, z) {
    var m = S.vp, w = m[3][0] * x + m[3][1] * y + m[3][2] * z + m[3][3];
    var u = (m[0][0] * x + m[0][1] * y + m[0][2] * z + m[0][3]) / w * .5 + .5, v = (m[1][0] * x + m[1][1] * y + m[1][2] * z + m[1][3]) / w * .5 + .5;
    var f = S.fit, sx = ((u - f[0]) / f[2] + .5) * S.W, sy = (1 - ((v - f[1]) / f[3] + .5)) * S.H;
    return [sx, sy, m[0][0] * .5 / f[2] * S.W / w, w];
  }
  /* من الشاشة إلى مستوى أفقي في العالم */
  function unproject(S, px, py, z) {
    var f = S.fit, u = (px / S.W - .5) * f[2] + f[0], v = (1 - py / S.H - .5) * f[3] + f[1], X = u * 2 - 1, Y = v * 2 - 1, m = S.vp;
    var a1 = m[0][0] - X * m[3][0], b1 = m[0][1] - X * m[3][1], c1 = -(m[0][2] * z + m[0][3] - X * (m[3][2] * z + m[3][3]));
    var a2 = m[1][0] - Y * m[3][0], b2 = m[1][1] - Y * m[3][1], c2 = -(m[1][2] * z + m[1][3] - Y * (m[3][2] * z + m[3][3]));
    var D = a1 * b2 - a2 * b1; return [(c1 * b2 - c2 * b1) / D, (a1 * c2 - a2 * c1) / D];
  }
  function draw(S, st) {
    var L = S.L, sc = S.meta.scale;
    G.blend('none');
    G.use(comp, { tB: S.base, tT: S.tint, t0: S.pk[0], t1: S.pk[1], t2: S.pk[2], tM: S.mask, uFit: S.fit, uL0: L.subarray(0, 4), uL1: L.subarray(4, 8), uL2: L.subarray(8, 12), uS: sc, uBase: st.base, uTime: st.time % 1000, uFlash: st.flash || 0, uDawn: 0, uWin: S.win, uWinX: S.meta.winx || [0, 0, 0, 0], uSway: st.sway || [0, 0, .0012, 0], uMoon: st.moon || [1, 1, 1], uPx: [1 / S.W, 1 / S.H], tD: S.dawn || S.base, uOnly: st.only || 0, uCity: [st.dawn || 0, S.dawn ? 1 : 0, (S.meta.dawn || 1) * .56, 0] });
    G.quad(comp);
  }
  /* مصفوفة العرض للرؤوس (تُطبّق في المظلل) */
  function mat(S) {
    var m = S.vp, f = S.fit, o = new Float32Array(16), i;
    for (i = 0; i < 4; i++) {
      var X = m[0][i], Y = m[1][i], Z = m[2][i], w = m[3][i];
      o[i * 4] = (X * .5 + w * .5 - f[0] * w) / f[2] * 2; o[i * 4 + 1] = (Y * .5 + w * .5 - f[1] * w) / f[3] * 2; o[i * 4 + 2] = 0 * Z; o[i * 4 + 3] = w;
    }
    return o;
  }
  return { load: load, free: free, fit: fit, project: project, unproject: unproject, draw: draw, mat: mat, VS: VS };
})();
