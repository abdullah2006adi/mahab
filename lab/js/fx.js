/* المؤثرات الحية: اللهب والغبار والدخان والشرر والزجاج والرايات والتوهج */
MR.FX = (function () {
  var G = MR.GL, pf, ps, pg, pr, pc, pb, pblur, pfin, pcopy, pw, pk, pgd, pgl, last = null, bf, bs, bc, shG, shF, T = {}, R = Math.random;
  var NOISE = 'float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }';
  function init() {
    pf = G.program('attribute vec2 a_p,a_l; attribute vec4 a_k,a_b; varying vec2 p; varying vec4 k,b; void main(){ p=a_l; k=a_k; b=a_b; gl_Position=vec4(a_p,0.,1.); }',
      NOISE + ['varying vec2 p; varying vec4 k,b; uniform float uT;',
        'float w(float s){ return .335*pow(s+.03,.45)*pow(max(1.-s,0.),.78)+.004; }',
        'void main(){ float seed=k.y,t=uT; vec2 P=p; float up=clamp(length(p)*1.1,0.,1.);',
        ' float n1=ns(vec2(p.x*2.6+seed,p.y*2.3-t*3.2)),n2=ns(p*6.5+vec2(seed*3.,-t*6.1));',
        ' P.x+=((n1-.5)*.30+(n2-.5)*.13)*up*up*(1.+k.w*.6); P.y+=(n2-.5)*.10*up;',
        ' float best=9.,bs=0.; vec2 A=vec2(0.);',
        ' for(int i=1;i<=9;i++){ float s=float(i)/9.; vec2 B=2.*(1.-s)*s*b.xy+s*s*b.zw; vec2 e=B-A; float h=clamp(dot(P-A,e)/max(dot(e,e),1e-5),0.,1.); float ss=(float(i)-1.+h)/9.; float d=length(P-A-e*h)/w(ss); if(d<best){ best=d; bs=ss; } A=B; }',
        ' float x=1.-best; float body=smoothstep(-.06,.34,x),core=smoothstep(.18,.86,x)*(1.-bs*.45);',
        ' vec3 c=mix(vec3(1.,.25,.03),vec3(1.,.58,.13),smoothstep(0.,.55,x)); c=mix(c,vec3(1.,.95,.72),core);',
        ' float bl=smoothstep(.24,.0,bs)*(1.-core*.55); c=mix(c,vec3(.20,.36,1.)*.85,bl*.75); body*=mix(1.,.62,bl);',
        ' if(k.z>.0){ c=mix(c,vec3(.95,.20,.04)*(0.35+x),k.z*.75); }',
        ' float g=exp(-max(best-1.,0.)*1.35)*.22*(1.-smoothstep(.9,1.35,length(p-vec2(0.,.45))));',
        ' float i=k.x; gl_FragColor=vec4((c*body*1.12+vec3(1.,.42,.09)*g)*i,body*.86*i); }'].join('\n'));
    bf = G.batch([['a_p', 2], ['a_l', 2], ['a_k', 4], ['a_b', 4]], 6 * 40);
    ps = G.program('attribute vec2 a_p,a_l; attribute vec4 a_c; attribute vec2 a_t; varying vec2 l; varying vec4 c; varying vec2 t; void main(){ l=a_l; c=a_c; t=a_t; gl_Position=vec4(a_p,0.,1.); }',
      NOISE + ['varying vec2 l,t; varying vec4 c; void main(){ float r=length(l),a=0.;',
        ' if(t.x<.5){ a=max(1.-r*r,0.); a=a*a*a; }',
        ' else if(t.x<1.5){ float n=ns(l*1.7+t.y*17.)*.62+ns(l*4.1+t.y*31.)*.38; a=max(1.-r,0.); a=smoothstep(.0,.75,a)*smoothstep(.22,.72,n+a*.28); }',
        ' else if(t.x<2.5){ a=max(1.-l.y*l.y,0.)*smoothstep(-1.,.55,l.x)*smoothstep(1.,.86,l.x); }',
        ' else if(t.x<3.5){ a=exp(-r*r*7.)+max(0.,1.-r)*.10; a*=smoothstep(1.,.8,r); }',
        ' else if(t.x<4.5){ a=max(1.-l.y*l.y,0.); a=(a*a*.55+pow(a,9.)*.6)*t.y; }',
        ' else { vec2 q=vec2(l.x,l.y/max(t.y,.08)); float e=length(q*vec2(1.,1.25+.55*q.x)); a=smoothstep(1.,.82,e); gl_FragColor=vec4(c.rgb*(.62+.38*q.y+.35*exp(-q.y*q.y*60.))*a*c.a,a*c.a); return; }',
        ' gl_FragColor=c*a; }'].join('\n'));
    bs = G.batch([['a_p', 2], ['a_l', 2], ['a_c', 4], ['a_t', 2]], 6 * 5200);
    var vw = 'attribute vec3 a_p; attribute vec3 a_n; attribute vec2 a_uv; uniform mat4 uM; uniform vec4 uS; uniform vec3 uD; varying vec3 w,n; varying vec2 uv; void main(){ vec3 q=a_p; q.xy*=uS.w; w=vec3(uS.x+uD.x*q.x-uD.y*q.y,uS.y+uD.y*q.x+uD.x*q.y,uS.z+q.z*mix(.25,1.,uS.w)); n=vec3(uD.x*a_n.x-uD.y*a_n.y,uD.y*a_n.x+uD.x*a_n.y,a_n.z); uv=a_uv; gl_Position=uM*vec4(w,1.); gl_Position.z=0.; }';
    /* البلدة منعكسة: صورة دائرية كاملة، حادة في نصفها الأعلى ومموّهة في الأسفل */
    var LP = 'uniform vec4 uLp[6]; uniform vec3 uCam; uniform sampler2D uEv; uniform float uE; vec3 env(vec3 r,float b){ vec2 q=vec2(.5-atan(r.y,r.x)/6.28318,clamp(.5-asin(clamp(r.z,-1.,1.))/3.14159,.004,.996)*.5); return texture2D(uEv,vec2(q.x,q.y+(b>.5?.5:0.))).rgb; } ';
    pg = G.program(vw, NOISE + LP + ['varying vec3 w,n; varying vec2 uv; uniform sampler2D uTx; uniform vec2 uRes; uniform float uT,uW,uA;',
      'void main(){ vec3 V=normalize(uCam-w),N=normalize(n); if(dot(N,V)<0.) N=-N; float F=pow(1.-dot(N,V),2.6); vec2 s=gl_FragCoord.xy/uRes;',
      ' float e=abs(uv.x*2.-1.); vec2 o=vec2(n.x,n.z+n.y*.55)*(.010+.030*pow(e,4.)); float rp=ns(vec2(uv.x*7.+uT*3.,uv.y*22.+uT*7.*uW))-.5; o+=rp*.004*uW;',
      ' vec3 c=vec3(texture2D(uTx,s+o*.86).r,texture2D(uTx,s+o).g,texture2D(uTx,s+o*1.16).b)*vec3(.92,.97,1.);',
      ' vec3 r=reflect(-V,N); float sky=smoothstep(-.2,.9,r.z); vec3 add=vec3(.26,.40,.66)*F*(.55+sky)*(1.-uE);',
      ' if(uE>.0){ vec3 rr=normalize(r+vec3(0.,0.,rp*.05*uW)); vec3 ev=env(rr,0.); add+=ev*vec3(1.,.985,.96)*(.12+.55*F)*uE; float h1l=0.; vec2 sq=vec2(uv.x*34.,uv.y*9.); for(int k=0;k<3;k++){ float a=float(k)*1.7+.35; vec2 z=mat2(cos(a),-sin(a),sin(a),cos(a))*sq; vec2 c0=floor(z*vec2(.16,1.6)); vec2 f0=fract(z*vec2(.16,1.6)); float on=step(.80,h1(c0+float(k)*7.)); h1l+=on*smoothstep(.035,.0,abs(f0.y-.5-(f0.x-.5)*.35*(h1(c0+2.)-.5)))*smoothstep(.5,.2,abs(f0.x-.5)); } add+=(ev*.5+.10)*h1l*(.20+.8*F)*uE; }',
      ' for(int i=0;i<6;i++){ vec3 L=uLp[i].xyz-w; float d=length(L); L/=d; float q=max(dot(r,L),0.); add+=vec3(1.,.62,.25)*uLp[i].w*(pow(q,42.)*.85+pow(max(dot(-V,L),0.),30.)*.10)/(1.+d*.18); }',
      ' add+=mix(vec3(.55,.70,.95),vec3(.62,.68,.74),uE)*(smoothstep(.93,1.,uv.y)*.30+pow(e,14.)*.35);',
      ' vec2 fq=vec2(fract(uv.x*11.)-.5,(uv.y-.845)*7.2); float fd=min(abs(length(fq)-.36),min(abs(length(fq-vec2(.5,0.))-.36),abs(length(fq+vec2(.5,0.))-.36))); float fg=smoothstep(.075,.035,fd)*step(abs(fq.y),.5); fg=max(fg,smoothstep(.05,.02,abs(abs(fq.y)-.52)));',
      ' add+=mix(vec3(.030,.055,.095),vec3(.016,.024,.034),uE)*(1.+1.6*e); float st=smoothstep(.52,.0,abs(fract(uv.x*1.0+uv.y*.22-.18)-.12)*5.)*.06; add+=vec3(.7,.85,1.)*st;',
      ' add+=vec3(.75,.80,.9)*max(rp,0.)*uW*.16;',
      ' vec3 br=vec3(.055,.045,.045); for(int i=0;i<6;i++){ vec3 L=uLp[i].xyz-w; float d=length(L); br+=vec3(.92,.55,.20)*uLp[i].w*(.35+.65*abs(dot(N,L/d)))/(.7+d*.8); } c=mix(c+add,br/(1.+br*.4),fg*.92);',
      ' gl_FragColor=vec4(c*uA,uA); }'].join('\n'));
    pr = G.program(vw, NOISE + LP + ['varying vec3 w,n; varying vec2 uv; uniform float uA; void main(){ vec3 V=normalize(uCam-w),N=normalize(n); if(dot(N,V)<-.02) discard; float sc=0.,pt=0.; if(uE>.0){ float a=ns(vec2(uv.y*46.+uv.x*3.,uv.x*30.)),b=ns(vec2(uv.y*150.,uv.x*5.)+9.),m=ns(vec2(uv.y*70.,uv.x*4.)+31.); sc=smoothstep(.72,.86,a)*smoothstep(.45,.65,b); pt=smoothstep(.50,.80,m); N=normalize(N+vec3(a-.5,b-.5,m-.5)*.05); } vec3 B=vec3(.86,.55,.21); vec3 r=reflect(-V,N);',
      ' vec3 c=B*(vec3(.05,.07,.13)*(1.+N.z)+vec3(.22,.32,.55)*pow(max(r.z,0.),3.))*(1.-uE); if(uE>.0){ vec3 ev=env(r,1.),es=env(r,0.); ev=mix(ev,es,.35); c+=B*ev*ev*(1.9-.9*pt)*uE; } for(int i=0;i<6;i++){ vec3 L=uLp[i].xyz-w; float d=length(L); L/=d; c+=B*vec3(1.,.66,.32)*uLp[i].w*(max(dot(N,L),0.)*.55+pow(max(dot(r,L),0.),14.)*1.9)/(.45+d*.42); }',
      ' c=c/(1.+c*.55); c=pow(c,vec3(.62)); c=mix(c,c*vec3(.80,.86,.80),pt*.7*uE); c=mix(c,c*1.2+.12,sc*.6*uE); gl_FragColor=vec4(c*uA,uA); }'].join('\n'));
    pc = G.program('attribute vec3 a_p; attribute vec4 a_c; uniform mat4 uM; varying vec4 c; void main(){ c=a_c; gl_Position=uM*vec4(a_p,1.); gl_Position.z=0.; }', 'varying vec4 c; void main(){ gl_FragColor=c; }');
    bc = G.batch([['a_p', 3], ['a_c', 4]], 3000);
    var Q = MR.Scene.VS;
    pb = G.program(Q, 'varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=(texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px).rgb)*.25; float l=dot(c,vec3(.35,.5,.15)); gl_FragColor=vec4(c*smoothstep(.62,1.,l),1.); }');
    pblur = G.program(Q, 'varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,v).rgb*.227; c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316; c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }');
    var FIN = NOISE + 'varying vec2 v; uniform sampler2D t,b1,b2; uniform float uV,uT,uDim,uSat; uniform vec3 uTint; uniform vec2 px; uniform vec4 uDk; float lm(vec3 c){ return dot(c,vec3(.3,.59,.11)); } vec3 aa(vec2 p){ vec3 m=texture2D(t,p).rgb; float a=lm(texture2D(t,p+px*vec2(-1.,-1.)).rgb),b=lm(texture2D(t,p+px*vec2(1.,-1.)).rgb),c=lm(texture2D(t,p+px*vec2(-1.,1.)).rgb),d=lm(texture2D(t,p+px).rgb),e=lm(m); float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d))); if(hi-lo<max(.07,hi*.22)) return m; vec2 q=vec2(-((a+b)-(c+d)),((a+c)-(b+d))); float k=1./(min(abs(q.x),abs(q.y))+max((a+b+c+d)*.03125,.0078)); q=clamp(q*k,-6.,6.)*px; vec3 A=.5*(texture2D(t,p-q*.1667).rgb+texture2D(t,p+q*.1667).rgb),B=A*.5+.25*(texture2D(t,p-q*.5).rgb+texture2D(t,p+q*.5).rgb); float lb=lm(B); return lb<lo||lb>hi?A:B; } void main(){ vec3 c=aa(v); c+=texture2D(b1,v).rgb*.34+texture2D(b2,v).rgb*.42; vec2 q=v-.5; float vg=1.-dot(q,q)*uV; c*=vg; float dk=uDk.w*smoothstep(1.,0.,length((v-uDk.xy)*vec2(px.y/px.x,1.))/max(uDk.z,.01)); c*=mix(vec3(1.),vec3(.46,.27,.19),dk); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat); c=mix(c,c*uTint,1.); c=c*(1.-uDim); c+=(h1(v*913.+fract(uT))-.5)*.018; gl_FragColor=vec4(c,1.); }'; pfin = G.program(Q, FIN);
    /* التلوين السينمائي: آخر خطوة على ألوان الصورة النهائية. قيمه كلها في GRADE أول الملف */
    pk = G.program(vw, 'uniform float uA; void main(){ gl_FragColor=vec4(uA); }');
    var GU = 'uniform sampler2D tK; uniform vec4 uGa,uGv; uniform vec3 uGs,uGh; uniform float uGo,uGt,uGz,uGd; ',
      GF = 'float hg(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float gm(vec3 c){ return dot(c,vec3(.30,.59,.11)); } vec3 grade(vec3 c,vec2 v,float m){ c=clamp(c,0.,1.); float l=gm(c),p=uGo,e=1.+uGa.z;' +
        ' float s=l<p?p*pow(max(l,.0001)/p,e):1.-(1.-p)*pow((1.-l)/(1.-p),e); s=mix(s,l,.18); float hi=max(c.r,max(c.g,c.b)),sa=(hi-min(c.r,min(c.g,c.b)))/max(hi,.02); s=mix(s,min(s,l),smoothstep(.30,.55,sa)*(1.-smoothstep(.70,.88,l))); c*=s/max(l,.004);' + // التباين على الإضاءة وحدها فلا يتغير اللون نفسه، ولا يزيد لمعان النحاس المطفأ فيبدو مضاءً
        ' float k=1.-m*uGv.w,a=uGa.x*k*(1.-smoothstep(.14,.56,s))*(1.-.72*smoothstep(.25,.75,sa)),b=uGa.y*k*smoothstep(.44,.86,s)*(1.-.55*smoothstep(.90,1.,s)); c*=mix(vec3(1.),uGs,a)*mix(vec3(1.),uGh,b);' +
        ' float d=1.-s; c+=mix(vec3(1.),uGs,.7*k)*uGa.w*d*d*d; vec2 q=v-.5; c*=1.-uGv.x*pow(dot(q,q)*2.,1.25);' +
        ' vec2 g=floor(gl_FragCoord.xy/uGz); float n=hg(g+uGt*vec2(17.,43.))+hg(g.yx+uGt*vec2(71.,29.)+901.)-1.; c+=n*uGv.z*(.30+.70*(1.-abs(2.*s-1.))); return c*(1.-uGd); } ';
    pgd = G.program(Q, NOISE + 'varying vec2 v; uniform sampler2D t; uniform vec2 px; ' + GU + GF + 'void main(){ float m=texture2D(tK,v).r; vec3 c=texture2D(t,v).rgb; vec2 q=v-.5; float r=length(q),e=smoothstep(.34,.72,r)*uGv.y*(1.-m); if(e>.02){ vec2 d=q/r*e*px; c.r=texture2D(t,v+d).r; c.b=texture2D(t,v-d).b; } gl_FragColor=vec4(grade(c,v,m),1.); }');
    // الإعداد الأخف: التلوين نفسه داخل الخطوة السابقة، بلا مرور إضافي ولا انفصال ألوان
    pgl = G.program(Q, FIN.replace('void main(){ vec3 c=aa(v);', GU + GF + 'void main(){ vec3 c=aa(v);').replace('gl_FragColor=vec4(c,1.); }', 'gl_FragColor=vec4(grade(c,v,texture2D(tK,v).r),1.); }'));
    /* الأرض المبتلة: برك حادة ومواضع رطبة باهتة، تموّجها الريح حيث تمر */
    pw = G.program(Q, NOISE + ['varying vec2 v; uniform sampler2D tW,tR,tS; uniform vec4 uFit,uG; uniform vec3 uH0,uH1,uH2,uCam; uniform float uT,uGk,uK,uRn; uniform vec4 uP;',
      'void main(){ vec2 u=uFit.xy*vec2(1.,-1.)+vec2(0.,1.)+(v-.5)*uFit.zw*vec2(1.,-1.); vec3 w=texture2D(tW,u).rgb; if(w.r<.04) discard;',
      ' vec3 I=vec3(u.x*2.-1.,1.-u.y*2.,1.); float pz=dot(uH2,I); vec2 p=vec2(dot(uH0,I),dot(uH1,I))/pz; float D=length(uCam-vec3(p,0.)),c=uCam.z/D;',
      ' float fr=.42+.74*pow(1.-c,1.3),pud=smoothstep(.545,.625,w.r),damp=smoothstep(.15,.52,w.r); vec2 n=(w.gb*2.-1.);',
      ' vec2 gd=uG.xy; float s,g,s2; if(uP.y!=0.){ float an=atan(p.y,p.x),rr=max(length(p),.4),pr=uP.w>.5?3.14159:6.28318,ph=mod((uP.x-an)*uP.y,pr); gd=uP.y*vec2(-p.y,p.x)/rr; s=an*uP.y*4.; s2=an*uP.y*(200./58.)+.5*rr; g=smoothstep(0.,.10,ph)*smoothstep(uP.z,uP.z*.55,ph)*uGk; } else { s=dot(p,gd); s2=dot(p,gd*.86+vec2(-gd.y,gd.x)*.5); g=smoothstep(uG.z+.1,uG.z-.6,s)*smoothstep(uG.z-uG.w-1.6,uG.z-uG.w+.4,s)*uGk; }',
      ' vec2 q=p*3.4-gd*uT*.35; vec2 r=vec2(ns(q+vec2(0.,uT*.31))-.5,ns(q*1.13+vec2(19.,-uT*.27))-.5)+.55*vec2(ns(q*2.7-gd*uT*.9)-.5,ns(q*2.7+vec2(7.,uT*.6))-.5);',
      ' float cr=(sin(s*37.-uT*19.+(ns(p*2.6+uT*.5)-.5)*9.)*.55+sin(s2*58.-uT*26.+(ns(p*4.1-uT*.3)-.5)*8.)*.45)*(.35+1.1*ns(p*1.3-gd*uT*1.1)); r=r*(.16+.62*g)+vec2(.35,1.)*cr*.17*g;',
      ' if(uRn>.01) for(int k=0;k<2;k++){ float f=k==0?1.7:2.6; vec2 z=p*f+float(k)*7.3,c0=floor(z); float h=h1(c0+float(k)*3.1),tt=uT*(1.1+.5*h)+h*9.,n0=floor(tt),e=fract(tt); if(h1(c0+n0*.37)<uRn*.85){ vec2 o0=vec2(h1(c0+n0*1.7),h1(c0+n0*2.3+4.))*.5+.25,dv=z-c0-o0; float dl=length(dv)+1e-4,R0=e*.42; r+=dv/dl*sin((dl-R0)*46.)*exp(-pow((dl-R0)*11.,2.))*(1.-e)*.85*smoothstep(.5,.40,dl); } }', // حلقات قطر المطر في البرك
      ' vec2 o=r*vec2(.0085,.0150)*(15./D)+n*vec2(.010,.016)*(1.-pud)*(15./D)+n*.0010;',
      ' vec3 a=texture2D(tR,v+o).rgb,b=texture2D(tS,v+o*1.4).rgb; vec3 e=mix(b,a,pud*(1.-.35*g)); float k=min(.94,fr*(pud*1.02+(1.-pud)*damp*.36))*uK;',
      ' float rim=smoothstep(.47,.55,w.r)*(1.-pud),dk=damp*.30+pud*.20+rim*.08; e*=1.-.10*pud; e*=1.+(cr*.17*g+r.y*.26)*pud; e+=vec3(.80,.88,1.)*pow(max(cr,0.),4.)*.10*g*pud; gl_FragColor=vec4(e*k,1.-(1.-dk)*(1.-k)); }'].join('\n'));
    pcopy = G.program(Q, 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,1.); }');
    buildShield(); T.e0 = G.tex(1, 1, new Uint8Array([120, 125, 130, 255]));
  }
  /* الكفّ: زجاج مقوّس في إطار نحاسي */
  function buildShield() {
    var gl = G.gl, phi = 1.08, Rr = MR.Wind.SH.hw / Math.sin(phi), nx = 30, nz = 6, v = [], i, j, z0 = .34, z1 = 1.92;
    function P(a, z) { return [Rr * (1 - Math.cos(a)), Rr * Math.sin(a), z]; }
    function top(a) { var u = a / phi; return z1 + .16 * Math.cos(u * 1.35); }
    function pt(i, j) { var a = -phi + 2 * phi * i / nx, u = j / nz; return P(a, z0 + (top(a) - z0) * u).concat([-Math.cos(a), Math.sin(a), 0, i / nx, u]); }
    for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) { var A = pt(i, j), B = pt(i + 1, j), C = pt(i, j + 1), D = pt(i + 1, j + 1); v = v.concat(A, B, C, B, D, C); }
    shG = { n: v.length / 8, b: gl.createBuffer() }; gl.bindBuffer(gl.ARRAY_BUFFER, shG.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    var path = [], k, rr = .046; v = [];
    for (i = 0; i <= 28; i++) path.push(P(-phi + 2 * phi * i / 28, z0)); for (i = 1; i < 8; i++) path.push(P(phi, z0 + (top(phi) - z0) * i / 8));
    for (i = 0; i <= 28; i++) { var a = phi - 2 * phi * i / 28; path.push(P(a, top(a))); } for (i = 7; i > 0; i--) path.push(P(-phi, z0 + (top(phi) - z0) * i / 8));
    function ring(i) {
      var n = path.length, p = path[(i + n) % n], q = path[(i + 1) % n], o = path[(i - 1 + n) % n], t = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(t[0], t[1], t[2]); t = t.map(function (x) { return x / l; });
      var u = Math.abs(t[2]) > .7 ? [1, 0, 0] : [0, 0, 1], s = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; l = Math.hypot(s[0], s[1], s[2]); s = s.map(function (x) { return x / l; });
      var w = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], out = [];
      for (var k = 0; k <= 8; k++) { var c = Math.cos(k * Math.PI / 4), d = Math.sin(k * Math.PI / 4), nn = [s[0] * c + w[0] * d, s[1] * c + w[1] * d, s[2] * c + w[2] * d]; out.push([p[0] + nn[0] * rr, p[1] + nn[1] * rr, p[2] + nn[2] * rr, nn[0], nn[1], nn[2], k / 8, (i + n) % n / n]); }
      return out;
    }
    for (i = 0; i < path.length; i++) { var a1 = ring(i), a2 = ring(i + 1); for (k = 0; k < 8; k++) v = v.concat(a1[k], a2[k], a1[k + 1], a2[k], a2[k + 1], a1[k + 1]); }
    // ثلاث كرات نحاسية تزين الإطار
    [P(0, top(0) + .05), P(-phi, top(phi) + .03), P(phi, top(phi) + .03)].forEach(function (c, q) {
      var r = q ? .072 : .095, N = 10, M = 6;
      function s(i, j) { var a = i / N * 6.2832, b = j / M * Math.PI, n = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)]; return [c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r, n[0], n[1], n[2], 0, 0]; }
      for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) v = v.concat(s(i, j), s(i + 1, j), s(i, j + 1), s(i + 1, j), s(i + 1, j + 1), s(i, j + 1));
    });
    shF = { n: v.length / 8, b: gl.createBuffer() }; gl.bindBuffer(gl.ARRAY_BUFFER, shF.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  }
  function drawMesh(P, m) {
    var gl = G.gl; gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
    [['a_p', 3, 0], ['a_n', 3, 12], ['a_uv', 2, 24]].forEach(function (a) { var l = P.a[a[0]]; if (l !== undefined) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, 32, a[2]); } });
    gl.drawArrays(gl.TRIANGLES, 0, m.n);
  }
  function resize(w, h) { ['a', 'b', 'b1', 'b1t', 'b2', 'b2t', 'm', 'm2', 's', 'st', 'f', 'k'].forEach(function (k) { G.free(T[k]); }); T.w = w; T.h = h; T.a = G.target(w, h); T.b = G.target(w, h); var q = Math.max(2, w >> 2), r = Math.max(2, h >> 2); T.b1 = G.target(q, r); T.b1t = G.target(q, r); T.b2 = G.target(Math.max(2, q >> 1), Math.max(2, r >> 1)); T.b2t = G.target(Math.max(2, q >> 1), Math.max(2, r >> 1)); T.m = T.m2 = T.s = T.st = T.f = T.k = null; }
  /* هدف الانعكاس بنصف الدقة، وأقل منه على الأجهزة البطيئة */
  function mirrorOn() { var k = MR.quality.mir === undefined ? .5 : MR.quality.mir; if (!T.m) { var w = Math.max(2, Math.round(T.w * k)), h = Math.max(2, Math.round(T.h * k)), q = Math.max(2, Math.round(w * .4)), r = Math.max(2, Math.round(h * .4)); T.m = G.target(w, h); T.m2 = G.target(w, h); T.s = G.target(q, r); T.st = G.target(q, r); } T.cw = T.m.w; T.ch = T.m.h; G.to(T.m); return T.m; }
  function mirrorOff() { // نسخة مموّهة ممدودة عموديًا للمواضع الرطبة
    G.blend('none'); G.to(T.s); G.use(pcopy, { t: T.m }); G.quad(pcopy); for (var i = 0; i < 2; i++) { G.to(T.st); G.use(pblur, { t: T.s, d: [.9 / T.s.w, 0] }); G.quad(pblur); G.to(T.s); G.use(pblur, { t: T.st, d: [0, (i ? 3.4 : 1.7) / T.s.h] }); G.quad(pblur); } T.cw = T.w; T.ch = T.h; G.to(T.a); }
  function wet(S, t, g, k, pl, rn) { var R = S.mir, h = S.hom; G.blend('over'); G.use(pw, { tW: R.wet, tR: T.m, tS: T.s, uFit: S.fit, uG: g || [1, 0, -99, 1], uGk: k || 0, uH0: h[0], uH1: h[1], uH2: h[2], uCam: S.meta.cam, uT: t % 600, uK: 1, uP: pl || [0, 0, 1, 0], uRn: rn || 0 }); G.quad(pw); }
  /* ---- مجمّع اللوحات الصغيرة (بكسل الشاشة) */
  function push(B, x, y, l, c, t) { var d = B.d, i = B.n * B.stride; d[i] = x / T.cw * 2 - 1; d[i + 1] = 1 - y / T.ch * 2; d[i + 2] = l[0]; d[i + 3] = l[1]; d[i + 4] = c[0]; d[i + 5] = c[1]; d[i + 6] = c[2]; d[i + 7] = c[3]; d[i + 8] = t[0]; d[i + 9] = t[1]; B.n++; }
  function sprite(x, y, r, c, type, seed, rot) {
    if (bs.n + 6 > bs.max) return; var a = rot || 0, ca = Math.cos(a) * r, sa = Math.sin(a) * r, t = [type || 0, seed || 0];
    var p = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]; for (var i = 0; i < 6; i++) push(bs, x + p[i][0] * ca - p[i][1] * sa, y + p[i][0] * sa + p[i][1] * ca, p[i], c, t);
  }
  function streak(x0, y0, x1, y1, w, c) {
    if (bs.n + 6 > bs.max) return; var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w; if (l < w * 2) { x0 = x1 - dx / l * w * 2; y0 = y1 - dy / l * w * 2; }
    var t = [2, 0], q = [[x0 + nx, y0 + ny, -1, 1], [x1 + nx, y1 + ny, 1, 1], [x0 - nx, y0 - ny, -1, -1], [x1 + nx, y1 + ny, 1, 1], [x1 - nx, y1 - ny, 1, -1], [x0 - nx, y0 - ny, -1, -1]];
    for (var i = 0; i < 6; i++) push(bs, q[i][0], q[i][1], [q[i][2], q[i][3]], c, t);
  }
  /* شريط هواء: نقاط على الشاشة [x,y,قوة] يستدق عند طرفيه */
  function ribbon(p, w, c) {
    var n = p.length, i, a, b, L = []; if (n < 3 || bs.n + 6 * n > bs.max) return;
    for (i = 0; i < n; i++) { a = p[Math.max(0, i - 1)]; b = p[Math.min(n - 1, i + 1)]; var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), h = w * (.25 + .75 * Math.sin(Math.PI * Math.min(1, u * 1.02))); L.push([p[i][0] - dy / l * h, p[i][1] + dx / l * h, p[i][0] + dy / l * h, p[i][1] - dx / l * h, p[i][2] * Math.pow(Math.sin(Math.PI * u), .8)]); }
    for (i = 0; i < n - 1; i++) { a = L[i]; b = L[i + 1]; push(bs, a[0], a[1], [0, 1], c, [4, a[4]]); push(bs, b[0], b[1], [0, 1], c, [4, b[4]]); push(bs, a[2], a[3], [0, -1], c, [4, a[4]]); push(bs, b[0], b[1], [0, 1], c, [4, b[4]]); push(bs, b[2], b[3], [0, -1], c, [4, b[4]]); push(bs, a[2], a[3], [0, -1], c, [4, a[4]]); }
  }
  function flushSprites() { G.blend('over'); G.use(ps); bs.draw(ps); }
  /* لهب: موضع القاعدة، ارتفاعه بالبكسل، الميل في الشاشة، الحياة */
  function flame(x, y, H, lx, ly, inten, seed, smoky, gust, dn) { // dn: مقلوب في الماء
    var L = Math.min(1.25, Math.hypot(lx, ly)), k = L > 0 ? L / Math.hypot(lx, ly) : 0; lx *= k; ly *= k;
    var ty = 1 - .62 * Math.min(1, L) + ly * .42, tx = lx * .92, cx = lx * .16, cy = .46 - .18 * Math.min(1, L), e = 1.35, q = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]], d = bf.d;
    if (bf.n + 6 > bf.max) return;
    for (var i = 0; i < 6; i++) {
      var ax = q[i][0] * e, ay = q[i][1] * e + .38, j = bf.n * bf.stride; d[j] = (x + ax * H) / T.cw * 2 - 1; d[j + 1] = 1 - (y - (dn ? -ay : ay) * H) / T.ch * 2; d[j + 2] = ax; d[j + 3] = ay; d[j + 4] = inten; d[j + 5] = seed; d[j + 6] = smoky || 0; d[j + 7] = gust || 0; d[j + 8] = cx; d[j + 9] = cy; d[j + 10] = tx; d[j + 11] = ty; bf.n++;
    }
  }
  function flushFlames(t) { G.blend('over'); G.use(pf, { uT: t % 600 }); bf.draw(pf); }
  function tri(a, b, c, ca, cb, cc) { [[a, ca], [b, cb], [c, cc]].forEach(function (q) { var d = bc.d, i = bc.n * 7; if (bc.n >= bc.max) return; d[i] = q[0][0]; d[i + 1] = q[0][1]; d[i + 2] = q[0][2]; d[i + 3] = q[1][0]; d[i + 4] = q[1][1]; d[i + 5] = q[1][2]; d[i + 6] = q[1][3]; bc.n++; }); }
  function flushTris(M) { G.blend('over'); G.use(pc, { uM: M }); bc.draw(pc); }
  /* ظل الريح على الأرض */
  function wake(M, s, d, k) {
    if (k < .01) return; var Z = s.sz || 1, W = { len: MR.Wind.SH.len * (.5 + .5 * Z), hw: MR.Wind.SH.hw * Z }, n = 10, i, z = .03;
    function P(a, b) { return [s.x + d[0] * a - d[1] * b, s.y + d[1] * a + d[0] * b, z]; }
    function C(a, e) { var f = (1 - a / W.len); f = f * f * k * (a < .3 ? a / .3 : 1); return [.16 * f * e, .27 * f * e, .46 * f * e, .10 * f * e]; }
    for (i = 0; i < n; i++) { var a = W.len * i / n, b = W.len * (i + 1) / n, wa = W.hw * (1 - a / (2 * W.len)), wb = W.hw * (1 - b / (2 * W.len)); for (var s1 = -1; s1 < 2; s1 += 2) { tri(P(a, 0), P(b, 0), P(a, wa * s1), C(a, .55), C(b, .55), C(a, 1)); tri(P(b, 0), P(b, wb * s1), P(a, wa * s1), C(b, .55), C(b, 1), C(a, 1)); tri(P(a, wa * s1), P(b, wb * s1), P(a, (wa + .13) * s1), C(a, 1), C(b, 1), C(a, 0)); tri(P(b, wb * s1), P(b, (wb + .13) * s1), P(a, (wa + .13) * s1), C(b, 1), C(b, 0), C(a, 0)); } }
    flushTris(M);
  }
  /* راية تتبع الريح */
  function pennant(base, h, len, wd, dir, w, t, col, lit) {
    var n = 16, i, p = [base[0], base[1], base[2] + h], dx = dir[0] * w, dy = dir[1] * w, dz = -(1 - Math.min(1, w)) - .10, l = Math.hypot(dx, dy, dz), st = len / n, up = [0, 0, 1], prev, sx = -dir[1], sy = dir[0];
    dx /= l; dy /= l; dz /= l; var ux = -dx * dz, uy = -dy * dz, uz = 1 - dz * dz, ul = Math.hypot(ux, uy, uz); if (ul < .15) { ux = dir[0]; uy = dir[1]; uz = 0; ul = 1; } ux /= ul; uy /= ul; uz /= ul;
    // السارية
    var pw = .035, b = base, tz = base[2] + h + .12, c1 = [.10 + lit * .10, .09 + lit * .07, .10 + lit * .03, 1], c2 = [.22 + lit * .25, .20 + lit * .15, .20 + lit * .05, 1];
    tri([b[0] - pw, b[1], b[2]], [b[0] + pw, b[1], b[2]], [b[0] - pw, b[1], tz], c1, c2, c1); tri([b[0] + pw, b[1], b[2]], [b[0] + pw, b[1], tz], [b[0] - pw, b[1], tz], c2, c2, c1);
    for (i = 0; i <= n; i++) {
      var u = i / n, a = Math.sin(t * (5 + 7 * w) - u * 7.5) * .13 * u * (.35 + w) + Math.sin(t * 3.1 - u * 4) * .05 * u, slope = Math.cos(t * (5 + 7 * w) - u * 7.5) * (.35 + w), hw = wd * (1 - u * .96) * .5;
      var x = p[0] + dx * len * u + sx * a, y = p[1] + dy * len * u + sy * a, z = p[2] - wd * .5 + dz * len * u, sh = (.42 + .30 * slope * .8) * (.55 + lit), cc = [col[0] * sh, col[1] * sh, col[2] * (sh * .8 + .12), 1], cur = [[x + ux * hw, y + uy * hw, z + uz * hw], [x - ux * hw, y - uy * hw, z - uz * hw], cc];
      if (prev) { tri(prev[0], cur[0], prev[1], prev[2], cur[2], prev[2]); tri(cur[0], cur[1], prev[1], cur[2], cur[2], prev[2]); } prev = cur;
    }
  }
  function begin(cw, ch) { T.cw = cw; T.ch = ch; G.to(T.a); }
  /* ينسخ اللوحة ثم يرسم الزجاج فوقها بانكسار حقيقي لما وراءه */
  function shields(M, list, cam, lamps, t, st, mir) {
    var ka = mir ? 'm' : 'a', kb = mir ? 'm2' : 'b';
    if (!mir) last = { M: M, list: list }; if (!list.length) return; var gl = G.gl, lp = new Float32Array(24), i;
    list.forEach(function (s) {
      G.to(T[kb]); G.blend('none'); G.use(pcopy, { t: T[ka] }); G.quad(pcopy);
      var near = lamps.map(function (l) { return [Math.hypot(l.x - s.x, l.y - s.y), l]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 6); for (i = 0; i < 24; i++) lp[i] = 0;
      near.forEach(function (q, i) { lp[i * 4] = q[1].x; lp[i * 4 + 1] = q[1].y; lp[i * 4 + 2] = q[1].z; lp[i * 4 + 3] = q[1].i; });
      G.blend('over'); var U = { uM: M, uS: [s.x, s.y, s.z || 0, s.k * (s.sz || 1)], uD: [s.dx, s.dy, 0], uLp: lp, uCam: cam, uT: t % 600, uW: s.w || 0, uRes: [T[ka].w, T[ka].h], uTx: T[ka], uEv: (st && st.env) || T.e0, uE: st && st.env ? 1 : 0, uA: Math.min(1, s.k * 1.3) * (s.ga === undefined ? 1 : s.ga) };
      G.use(pg, U); drawMesh(pg, shG); G.use(pr, U); drawMesh(pr, shF);
      var x = T[ka]; T[ka] = T[kb]; T[kb] = x; G.to(T[ka]);
    });
  }
  /* قيم GRADE كما هي في هذه اللحظة، والقيمة الناقصة أو غير الرقمية تعود إلى أصلها */
  var DEF = { shadows: .34, highlights: .34, contrast: .32, middle: .34, blacks: .016, vignette: .28, aberration: 1.5, grain: .05, player: 1 }, MAX = { contrast: 1.5, middle: .8, blacks: .2, aberration: 12, grain: .5 };
  function num(g, k) { var x = +g[k]; if (g[k] === null || g[k] === '' || x !== x || g[k] === undefined) x = DEF[k]; return Math.max(k === 'middle' ? .05 : 0, Math.min(MAX[k] || 1, x)); }
  function tone(h, d) { var m = /^#?([0-9a-f]{6})$/i.exec(String(h || '').trim()), n = parseInt(m ? m[1] : d, 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255], l = Math.max(8, c[0] * .30 + c[1] * .59 + c[2] * .11); return [c[0] / l, c[1] / l, c[2] / l]; }
  // المشهد الليلي (الأسطح والفنار) أغمق أصلًا، فيخف عليه التباين حتى لا يضيع شيء في السواد
  function gradeOf(o, W, H) { // موضع الكفّ يُرسم في لوحة صغيرة، فيبقى لونه خارج الميل إلى الأخضر والأصفر
    var g = window.GRADE; if (!g || !g.on) return null; if (!T.k) T.k = G.target(Math.max(2, W >> 1), Math.max(2, H >> 1));
    G.to(T.k); G.gl.clearColor(0, 0, 0, 0); G.gl.clear(G.gl.COLOR_BUFFER_BIT); if (last && num(g, 'player') > 0) { G.blend('over'); last.list.forEach(function (s) { G.use(pk, { uM: last.M, uS: [s.x, s.y, s.z || 0, s.k * (s.sz || 1)], uD: [s.dx, s.dy, 0], uA: Math.min(1, s.k * 1.3) * (s.ga === undefined ? 1 : s.ga) }); drawMesh(pk, shG); drawMesh(pk, shF); }); G.blend('none'); }
    return { tK: T.k, uGa: [num(g, 'shadows'), num(g, 'highlights'), num(g, 'contrast') * (o.dark ? .65 : 1), num(g, 'blacks')], uGv: [num(g, 'vignette'), num(g, 'aberration') * H / 1080, num(g, 'grain'), num(g, 'player')], uGs: tone(g.shadowColor, '1d8a94'), uGh: tone(g.highlightColor, 'ffd27a'), uGo: num(g, 'middle') * (o.dark ? .7 : 1), uGt: MR.still ? 1 : Math.floor(o.t * 24) % 97 + 1, uGz: Math.max(1, Math.round(H / 1080)), uGd: o.dim || 0 };
  }
  function finish(W, H, o) {
    var g = gradeOf(o, W, H), full = g && MR.quality.grade !== 0, k, vg = o.vig === undefined ? .75 : o.vig; last = null; if (g) vg = Math.max(0, vg - 2 * g.uGv[0]); if (full && !T.f) T.f = G.target(W, H);
    G.blend('none');
    G.to(T.b1); G.use(pb, { t: T.a, px: [1 / T.w, 1 / T.h] }); G.quad(pb);
    function bl(a, b, n) { for (var i = 0; i < n; i++) { G.to(b); G.use(pblur, { t: a, d: [1 / a.w, 0] }); G.quad(pblur); G.to(a); G.use(pblur, { t: b, d: [0, 1 / a.h] }); G.quad(pblur); } }
    bl(T.b1, T.b1t, 2); G.to(T.b2); G.use(pcopy, { t: T.b1 }); G.quad(pcopy); bl(T.b2, T.b2t, 3);
    var U = { px: [1 / T.w, 1 / T.h], t: T.a, b1: T.b1, b2: T.b2, uV: vg, uT: o.t % 100, uDim: g ? 0 : o.dim || 0, uSat: o.sat === undefined ? 1.06 : o.sat, uTint: o.tint || [1, 1, 1], uDk: o.dk || [0, 0, 1, 0] }, P = g && !full ? pgl : pfin;
    if (P === pgl) for (k in g) U[k] = g[k]; G.to(full ? T.f : null, W, H); G.use(P, U); G.quad(P);
    if (full) { g.t = T.f; g.px = [1 / W, 1 / H]; G.to(null, W, H); G.use(pgd, g); G.quad(pgd); }
  }
  return { init: init, resize: resize, begin: begin, sprite: sprite, streak: streak, ribbon: ribbon, flushSprites: flushSprites, flame: flame, flushFlames: flushFlames, tri: tri, flushTris: flushTris, wake: wake, pennant: pennant, shields: shields, mirrorOn: mirrorOn, mirrorOff: mirrorOff, wet: wet, finish: finish, T: T, NOISE: NOISE };
})();
