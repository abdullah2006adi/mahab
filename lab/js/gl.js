/* صراع الرياح: أدوات الرسم على كرت الشاشة (WebGL1) */
var MR = window.MR = window.MR || {};
MR.GL = (function () {
  var gl, quad, cur = null;
  function init(canvas) {
    var o = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
    gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o);
    if (!gl) return null;
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    return gl;
  }
  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, 'precision highp float;\n' + src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src);
    return s;
  }
  function program(vs, fs) {
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var P = { p: p, u: {}, a: {} }, i, n, inf;
    n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (i = 0; i < n; i++) { inf = gl.getActiveUniform(p, i); P.u[inf.name.replace('[0]', '')] = { l: gl.getUniformLocation(p, inf.name), t: inf.type, s: inf.size }; }
    n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (i = 0; i < n; i++) { inf = gl.getActiveAttrib(p, i); P.a[inf.name] = gl.getAttribLocation(p, inf.name); }
    return P;
  }
  function use(P, U) { if (cur !== P) { gl.useProgram(P.p); cur = P; } if (U) set(P, U); }
  function set(P, U) {
    var unit = 0;
    for (var k in U) {
      var u = P.u[k], v = U[k]; if (!u) continue;
      switch (u.t) {
        case gl.FLOAT: v.length !== undefined ? gl.uniform1fv(u.l, v) : gl.uniform1f(u.l, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break;
        case gl.INT: gl.uniform1i(u.l, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v ? (v.tex || v) : null); gl.uniform1i(u.l, unit++); break;
      }
    }
  }
  function tex(w, h, data, o) {
    o = o || {}; var t = gl.createTexture(), f = o.nearest ? gl.NEAREST : gl.LINEAR, wr = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
    if (data && data.width !== undefined) { MR.platform.texImage(gl, data); w = data.width; h = data.height; }
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data || null);
    if (o.mip) gl.generateMipmap(gl.TEXTURE_2D);
    return { tex: t, w: w, h: h };
  }
  function target(w, h) {
    var t = tex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); t.fbo = f; return t;
  }
  function free(t) { if (!t) return; if (t.fbo) gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex); }
  function to(t, W, H) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null); gl.viewport(0, 0, t ? t.w : W, t ? t.h : H); }
  function drawQuad(P) {
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(P.a.q); gl.vertexAttribPointer(P.a.q, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /* دفعة رؤوس ديناميكية: layout = [[name,size],...] */
  function batch(layout, max) {
    var stride = 0; layout.forEach(function (l) { stride += l[1]; });
    var B = { d: new Float32Array(max * stride), n: 0, stride: stride, max: max, buf: gl.createBuffer() };
    gl.bindBuffer(gl.ARRAY_BUFFER, B.buf); gl.bufferData(gl.ARRAY_BUFFER, B.d.byteLength, gl.DYNAMIC_DRAW);
    B.draw = function (P, mode) {
      if (!B.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, B.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, B.d.subarray(0, B.n * stride));
      var o = 0; layout.forEach(function (l) { var a = P.a[l[0]]; if (a !== undefined) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, l[1], gl.FLOAT, false, stride * 4, o * 4); } o += l[1]; });
      gl.drawArrays(mode === undefined ? gl.TRIANGLES : mode, 0, B.n); B.n = 0;
    };
    return B;
  }
  function blend(m) {
    if (m === 'none') { gl.disable(gl.BLEND); return; }
    gl.enable(gl.BLEND);
    if (m === 'add') gl.blendFunc(gl.ONE, gl.ONE); else if (m === 'screen') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  return { init: init, program: program, use: use, set: set, tex: tex, target: target, free: free, to: to, quad: drawQuad, batch: batch, blend: blend, get gl() { return gl; } };
})();
