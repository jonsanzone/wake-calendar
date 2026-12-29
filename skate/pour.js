/* Draws the concrete and the board in 3D (WebGL 2, no libraries). Without WebGL 2 the page shows a still picture instead. */
window.SkatePour = function (canvas, opts) {
'use strict';
const gl = canvas.getContext('webgl2', {antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance'}); if (!gl) return null;
const GR = window.SKATE_GROUND, GE = window.SKATE_GEAR, MV = window.SKATE_MOVES;
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)), BG = lin(opts.concrete), YEL = lin(opts.yellow);
const V = {sub: (a, b) => a.map((c, i) => c - b[i]), add: (a, b) => a.map((c, i) => c + b[i]), mul: (a, k) => a.map(c => c * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(...a) || 1; return a.map(c => c / l) }};
const mm = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o };
const look = (e, t) => { const f = V.norm(V.sub(t, e)), s = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(s, f); return new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -V.dot(s, e), -V.dot(u, e), V.dot(f, e), 1]) };
const persp = (fov, asp, n, f, ox, oy) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -ox, -oy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]) };
const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const quat = (q, p) => { const [x, y, z, w] = q; return new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, ...p, 1]) };
/* a sun from the right: long hard shadows across pale concrete */
const SUN = V.norm([.80, .84, .30]);

const LIB = `precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uEye,uSun,uBg,uYel;uniform mat4 uS0,uS1;uniform sampler2DShadow uM0,uM1;
float pcf(sampler2DShadow m,vec3 c,float r){float s=0.;float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283;mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));for(int i=0;i<12;i++){float w=float(i)*2.39996;s+=texture(m,vec3(c.xy+R*vec2(cos(w),sin(w))*sqrt((float(i)+.5)/12.)*r,c.z));}return s/12.;}
float sun(vec3 p,vec3 n){vec3 a=(uS1*vec4(p+n*.07,1.)).xyz*.5+.5;float e=max(abs(a.x-.5),abs(a.y-.5))*2.;float s=e<1.&&a.z<1.?mix(pcf(uM1,vec3(a.xy,a.z-.0008),.0011),1.,smoothstep(.9,1.,e)):1.;
 vec3 b=(uS0*vec4(p+n*.004,1.)).xyz*.5+.5;float f=max(abs(b.x-.5),abs(b.y-.5))*2.;if(f<1.&&b.z<1.&&b.z>0.)s=min(s,mix(pcf(uM0,vec3(b.xy,b.z-.0009),.0022),1.,smoothstep(.85,1.,f)));return s;}
vec3 room(vec3 r,float g){float w=mix(.04,.5,g);vec3 c=mix(vec3(.30,.29,.275),vec3(.62,.64,.67),smoothstep(-.25-w,.25+w,r.y));
 float box=smoothstep(.40-w,.40+w,r.y)*smoothstep(.75+w,.75-w,abs(r.x*.8-r.z*.6+.1))*smoothstep(.98+w,.9-w,r.y);float strip=smoothstep(.10+w*.5,.10-w*.5,abs(r.y-.18))*smoothstep(-.1-w,.3+w,r.z);
 float s=pow(max(dot(r,uSun),0.),mix(900.,18.,g))*mix(14.,1.4,g);return c*.8+vec3(1.,.985,.96)*(box*1.5+strip*.55+s)*(1.-g*.35)-vec3(.22)*smoothstep(.10,.0,abs(r.y+.03))*(1.-g);}
vec3 tone(vec3 c){vec3 x=max(c,0.);float m=max(x.r,max(x.g,x.b));float t=m<.78?m:.78+.22*(1.-exp(-(m-.78)/.22));vec3 y=x*(t/max(m,1e-4));y=mix(y,vec3(t),smoothstep(1.2,3.,m)*.8);return pow(y,vec3(1./2.2));}`;
const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/* the pour spreads out from under the board */
const FLOW = `uniform float uW;uniform vec3 uAt;uniform float uClock;
float flow(vec2 a,vec2 b){float d=length(mix(a,b,.5)-uAt.xz);float x=clamp(uW*1.75-min(d,14.)/14.*.75,0.,1.);return x*x*(3.-2.*x);}`;
const VG = `#version 300 es
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec3 an;layout(location=2)in vec3 ac;layout(location=3)in vec3 b;layout(location=4)in vec3 bn;layout(location=5)in vec3 bc;uniform mat4 uVP;out vec3 vP,vN,vA,vB;out float vF;${FLOW}
void main(){float f=flow(a.xz,b.xz);float wet=4.*f*(1.-f);vec3 p=mix(a,b,f);float d=length(p.xz-uAt.xz);p.y+=wet*.10*sin(d*3.2-uW*26.)*exp(-d*.14);
 vP=p;vN=mix(an,bn,f);vA=ac;vB=bc;vF=f;gl_Position=uVP*vec4(p,1.);}`;
const FG = `#version 300 es
${LIB}${NOISE}
in vec3 vP,vN,vA,vB;in float vF;uniform vec2 uKind;uniform vec3 uFade,uFoc,uC0,uC1;uniform vec4 uTxA,uTxB;uniform vec2 uTd,uTs;uniform sampler2D uText;uniform float uDamp,uSlide;out vec4 o;
float line(float x,float w){float a=fwidth(x)+1e-5;return 1.-smoothstep(w-a*.5,w+a*.5,abs(x));}
/* yellow paint: bowl and vert get none, street gets its ledge edges, downhill its center lines */
vec2 paint(float k,vec2 c){if(k>4.5)return vec2(max(line(abs(c.x)-.10,.045),0.),line(abs(abs(c.x)-2.94),.04));if(k>.5&&k<1.5)return vec2(line(c.x-.03,.05)*step(c.x,50.),0.);return vec2(0.);}
void main(){vec3 g=normalize(cross(dFdx(vP),dFdy(vP)));vec3 v=normalize(uEye-vP);if(dot(g,v)<0.)g=-g;vec3 n=normalize(vN);if(dot(n,g)<0.)n=-n;n=normalize(mix(n,g,smoothstep(.985,.90,dot(n,g))*(1.-smoothstep(.0,.30,4.*vF*(1.-vF)))));
 float ao=mix(vA.x,vB.x,vF),wet=4.*vF*(1.-vF),damp=max(wet,uDamp*(.30+.55*ns(vP*.5+3.)));
 /* troweled surface */
 float m=ns(vP*.55)*.5+ns(vP*vec3(2.1,2.1,1.6)+7.)*.3+ns(vP*vec3(9.,9.,5.))*.2;float px=length(fwidth(vP));float grit=(ns(vP*160.)-.5)*(1.-smoothstep(.002,.012,px));float pit=smoothstep(.78,.90,ns(vP*70.))*(1.-smoothstep(.002,.010,px));
 vec3 bn=n+.05*(vec3(ns(vP*7.),ns(vP*7.+31.),ns(vP*7.+57.))-.5)*(1.-smoothstep(.01,.06,px));bn=normalize(bn+wet*.25*(vec3(ns(vP*3.+uTd.x*9.),0.,ns(vP*3.+19.+uTd.x*9.))-.5));
 vec3 alb=uBg*(1.+(m-.5)*.16+grit*.14-pit*.10);
 float flatK=smoothstep(.93,.99,n.y)*(1.-wet);vec2 j=abs(fract(vP.xz/3.05+vec2(.37,.13))-.5)*3.05;float jw=fwidth(vP.x)+fwidth(vP.z);float jn=max(1.-smoothstep(.004,.006+jw,abs(j.x-1.525)),1.-smoothstep(.004,.006+jw,abs(j.y-1.525)));alb*=1.-.45*jn*flatK*clamp(.012/jw,.0,1.);
 vec2 pt=mix(paint(uKind.x,vA.yz),paint(uKind.y,vB.yz),step(.5,vF))*(1.-smoothstep(.0,.6,wet));float worn=smoothstep(.18,.42,ns(vP*23.)*.6+ns(vP*6.)*.4);alb=mix(alb,uYel*.92,pt.x*mix(.75,1.,worn));alb=mix(alb,vec3(.80),pt.y*.8*worn);
 /* the slide leaves its marks on the road */
 if(uSlide>-90.&&uKind.y>4.5){float s=vB.z,u=vB.y;float a=smoothstep(-5.2,-3.,s)*step(s,uSlide);float w0=mix(1.5,-.1,smoothstep(-6.5,-.65,s));float r=0.;for(int i=0;i<4;i++){float e=float(i)-1.5;r+=line(u-w0-e*.17-.06*sin(s*.8),.021);}alb*=1.-.60*clamp(r,0.,1.)*a*vF*(.6+.4*ns(vec3(u*60.,s*2.,1.)));}
 /* the name, pressed into the slab while it was wet */
 vec2 q=vec2(dot(vP.xz-uTxB.xy,uTxB.zw),dot(vP.xz-uTxB.xy,vec2(-uTxB.w,uTxB.z)))/uTs+.5;float inside=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);float tx=0.;
 {vec2 dx=dFdx(q),dy=dFdy(q);float c=textureGrad(uText,q,dx,dy).r*inside*uTd.y;vec2 e=vec2(.0016,.0016*uTs.x/uTs.y);float gx=(textureGrad(uText,q+vec2(e.x,0.),dx*2.,dy*2.).r-textureGrad(uText,q-vec2(e.x,0.),dx*2.,dy*2.).r),gy=(textureGrad(uText,q+vec2(0.,e.y),dx*2.,dy*2.).r-textureGrad(uText,q-vec2(0.,e.y),dx*2.,dy*2.).r);vec2 gw=(uTxB.zw*gx+vec2(-uTxB.w,uTxB.z)*gy)*inside*uTd.y*smoothstep(.9,.97,n.y);tx=c*smoothstep(.9,.97,n.y);bn=normalize(bn+vec3(gw.x,0.,gw.y)*1.1);if(uKind.y>4.5)alb=mix(alb,vec3(.82),tx*.85*worn);else{alb*=1.-.34*tx;}}
 alb*=1.-.42*damp;
 float sh=sun(vP,g);float kd=max(dot(bn,uSun),0.)/uSun.y*sh;
 float c0=length((vP-uC0)*vec3(1.,1.6,1.)),c1=length((vP-uC1)*vec3(1.,1.6,1.));float ct=(1.-.55*exp(-c0*c0*190.))*(1.-.55*exp(-c1*c1*190.));
 vec3 sky=mix(vec3(.86,.94,1.06),vec3(1.05,1.,.94),.35);float up=.55+.45*n.y;float am=mix(ao*ao,ao,.35);vec3 L=vec3(1.04,1.,.94)*kd*.55+sky*.47*am*up*ct+vec3(1.02,.97,.90)*.11*(1.-ao);
 vec3 c=alb*L;float f=pow(1.-max(dot(bn,v),0.),5.);vec3 r=reflect(-v,bn);float gl=mix(.75,.22,damp);c+=room(r,gl)*(mix(.004,.030,damp)+mix(.05,.5,damp)*f)*ao*(.35+.65*sh);
 float dist=length(vP.xz-uFoc.xz);float al=1.-smoothstep(uFade.x,uFade.y,dist);vec3 t=tone(c);o=vec4(t*al,al);}`;
const VB = `#version 300 es
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec3 an;layout(location=2)in vec3 ac;layout(location=6)in vec2 aw;layout(location=3)in vec3 b;layout(location=4)in vec3 bn;layout(location=5)in vec3 bc;layout(location=7)in vec2 bw;
uniform mat4 uVP,uB;uniform float uG,uRoll;out vec3 vP,vN;out vec3 vC;out vec2 vL;void main(){vec3 p=mix(a,b,uG);vN=mat3(uB)*mix(an,bn,uG);vC=vec3(ac.x,mix(ac.yz,bc.yz,uG));if(ac.x>3.5&&ac.x<5.5)vC.y+=uRoll;vL=p.xz;vec4 P=uB*vec4(p,1.);vP=P.xyz;gl_Position=uVP*P;}`;
const FB = `#version 300 es
${LIB}${NOISE}
in vec3 vP,vN,vC;in vec2 vL;uniform float uSoft;out vec4 o;
float ring(float d,float w){float a=fwidth(d);return 1.-smoothstep(w-a,w+a,abs(d));}
void main(){vec3 n=normalize(vN);vec3 v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;float m=vC.x;vec3 a=vec3(.5);float g=.5,metal=0.,coat=.05;
 if(m<.5){float s=h3(floor(vec3(vL*2600.,1.)));float px=length(fwidth(vL));float k=1.-smoothstep(.0003,.0012,px);a=vec3(.026,.026,.027)*(1.+(s-.5)*1.1*k);n=normalize(n+.35*k*(vec3(s,h3(floor(vec3(vL*2600.,5.))),h3(floor(vec3(vL*2600.,9.))))-.5));g=.85;coat=.035;/* the cut line in the grip: two thin gaps with the deck showing through */float cx=vL.x-.150-vL.y*.42;float cg=max(ring(cx,.0026),ring(cx-.013,.0026));a=mix(a,uYel*.95,cg);coat=mix(coat,.05,cg);}
 else if(m<1.5){a=uYel;vec2 q=vC.yz;/* the bowl, drawn as contour lines */float lob=length(q-vec2(-.55,.12))-.62;float lob2=length(q-vec2(.72,-.10))-.80;float k=clamp(.5+.5*(lob2-lob)/.7,0.,1.);float d=mix(lob2,lob,k)-.7*k*(1.-k);float l=0.;for(int i=0;i<5;i++)l=max(l,ring(d+.13*float(i),.016+.004*float(i)));l=max(l,step(d,-.64));l*=step(abs(q.x),2.2);a=mix(a,vec3(.012),l);g=.12;coat=.055;}
 else if(m<2.5){float f=vC.y;float b=floor(clamp(f,0.,.999)*7.);a=b==1.||b==5.?uYel*.9:b==3.?vec3(.75):vec3(.03);a=mix(a,vec3(.14,.12,.05),smoothstep(.10,.30,fwidth(f)));g=.45;}
 else if(m<3.5){a=vec3(.70,.71,.72);metal=1.;g=.30;}
 else if(m<4.5){a=mix(vec3(.80,.77,.70),uYel*.95,uSoft);g=.42;coat=.045;}
 else if(m<5.5){a=mix(vec3(.80,.77,.70),uYel*.95,uSoft);float r=vC.z;float t=smoothstep(.565,.58,r)*smoothstep(.79,.775,r);float w=fract(vC.y/6.2832*4.);t*=smoothstep(.0,.02,w)*smoothstep(.62,.60,w);a=mix(a,vec3(.015),t);g=.4;}
 else if(m<6.5){a=vC.z>.30?vec3(.02):vec3(.6);metal=.6;g=.3;}
 else if(m<7.5){a=uYel;g=.3;coat=.05;}
 else{a=vec3(.10);metal=1.;g=.3;}
 float sh=sun(vP,n);vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.),f=pow(1.-nv,5.);vec3 e=room(r,g)*(.45+.55*sh);
 float kd=max(dot(n,uSun),0.)*sh;vec3 amb=mix(uBg*.62,vec3(.78,.82,.88),.5+.5*n.y)*.62;
 float flash=nv*nv*.42;vec3 c=a*(vec3(1.05,1.,.94)*kd*.95+amb*.85+flash)*(1.-metal)+e*mix(vec3(coat+(1.-coat)*f*(1.-g*.8)),a+(1.-a)*f,metal)*mix(1.,1.05,metal);o=vec4(tone(c),1.);}`;
const VT = `#version 300 es
precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec3 an;layout(location=2)in vec2 r;uniform mat4 uVP;uniform float uT;out vec3 vP,vN;void main(){vP=a+an*r.x*uT-vec3(0.,(1.-uT)*.25,0.);vN=an;gl_Position=uVP*vec4(vP,1.);}`;
const FT = `#version 300 es
${LIB}
in vec3 vP,vN;uniform vec3 uFade,uFoc;out vec4 o;void main(){vec3 n=normalize(vN),v=normalize(uEye-vP);float sh=sun(vP,n);vec3 r=reflect(-v,n);vec3 a=vec3(.64,.65,.66);vec3 c=a*room(r,.16)*(.45+.55*sh)+a*max(dot(n,uSun),0.)*sh*.25;float al=1.-smoothstep(uFade.x,uFade.y,length(vP.xz-uFoc.xz));o=vec4(tone(c)*al,al);}`;
const FD = `#version 300 es
precision highp float;void main(){}`;
function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) } return {p, u} }
let PG, PB, PT, DG, DB, DT; try { PG = prog(VG, FG); PB = prog(VB, FB); PT = prog(VT, FT); DG = prog(VG, FD); DB = prog(VB, FD); DT = prog(VT, FD) } catch (e) { console.error(e); return null }

const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b };
gl.bindVertexArray(null); const gIdx = buf(GR.idx, gl.ELEMENT_ARRAY_BUFFER), gBuf = [], gVao = {}, tubes = [];
const ground = k => gBuf[k] || (gBuf[k] = buf(GR.get(k).D));
const gPair = (a, b) => { const key = a + ',' + b; if (gVao[key]) return gVao[key]; const A = ground(a), B = ground(b), v = gl.createVertexArray(); gl.bindVertexArray(v); [[A, 0], [B, 3]].forEach(([bf, o]) => { gl.bindBuffer(gl.ARRAY_BUFFER, bf); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(o + i); gl.vertexAttribPointer(o + i, 3, gl.FLOAT, false, 36, i * 12) } }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gIdx); gl.bindVertexArray(null); return gVao[key] = v };
const names = Object.keys(GE), bIdx = buf(GE.street.I, gl.ELEMENT_ARRAY_BUFFER), bBuf = {}, bVao = {}; for (const n of names) bBuf[n] = buf(GE[n].V);
const bPair = (a, b) => { const key = a + b; if (bVao[key]) return bVao[key]; const v = gl.createVertexArray(); gl.bindVertexArray(v); [[a, 0, 6], [b, 3, 7]].forEach(([n, o, w]) => { gl.bindBuffer(gl.ARRAY_BUFFER, bBuf[n]); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(o + i); gl.vertexAttribPointer(o + i, 3, gl.FLOAT, false, 44, i * 12) } gl.enableVertexAttribArray(w); gl.vertexAttribPointer(w, 2, gl.FLOAT, false, 44, 36) }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bindVertexArray(null); return bVao[key] = v };
function steel(k) { if (tubes[k]) return tubes[k]; const D = [], I = [], M = 14; for (const {r, pts} of GR.S[GR.ORDER[k]].steel) { let u = null; pts.forEach((p, i) => { const d = V.norm(V.sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])); u = V.norm(u ? V.sub(u, V.mul(d, V.dot(u, d))) : V.cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])); const w = V.cross(d, u), b = D.length / 8; for (let j = 0; j <= M; j++) { const t = j / M * 2 * Math.PI, n = V.add(V.mul(u, Math.cos(t)), V.mul(w, Math.sin(t))); D.push(...p, ...n, r, 0); if (i && j < M) { const a = b + j, c = a - M - 1; I.push(a, a + 1, c, c, a + 1, c + 1) } } }) }
  const v = gl.createVertexArray(); gl.bindVertexArray(v); buf(new Float32Array(D)); for (const [l, n, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o) } buf(new Uint32Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return tubes[k] = {v, n: I.length} }

/* ---------- the names ---------- */
const TW = 2048, TH = 512, texts = {}; const label = k => { if (texts[k]) return texts[k]; const c = document.createElement('canvas'); c.width = TW; c.height = TH; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, TW, TH); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.fontStretch = 'expanded' } catch (_) {} let s = 400; const f = () => { x.font = `800 ${s}px Archivo,"Helvetica Neue",Arial,sans-serif` }; f(); const w = x.measureText(opts.names[k]).width; s = Math.min(400, s * (TW * .94) / w); f(); x.fillText(opts.names[k], TW / 2, TH / 2 + s * .03);
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return texts[k] = t };

/* ---------- shadows ---------- */
const shadow = sz => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, sz, sz); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return {t, f, sz} };
const S0 = shadow(opts.small ? 1024 : 1536), S1 = shadow(opts.small ? 1536 : 2560);

let rollA = 0, last = null;
function draw(t, view) {
  const b = MV.board(t), k = b.k, prev = b.m < 1 ? Math.max(0, k - 1) : k, w = b.m, gA = MV.GEAR[prev], gB = MV.GEAR[k];
  if (last) { const d = Math.hypot(...V.sub(b.p, last)); if (d < 1 && !(b.air > 0)) rollA -= d / GE[gB].s.wr } last = b.p;
  /* extra turn from a flick, around the middle of the board */
  const hop = view.hop || {y: 0, Q: [0, 0, 0, 1]}, c = MV.C; const M = mm(mm(quat(b.Q, [b.p[0], b.p[1] + hop.y, b.p[2]]), quat(hop.Q, [0, 0, 0])), quat([0, 0, 0, 1], [0, -c, 0]));
  const pt = p => [0, 1, 2].map(i => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]), mid = pt([0, c, 0]), wb = GE[gB].s.wb / 2;
  const cam = view.cam({...MV.camera(t, {p: b.p}, view.phone), b: b.p}); const eye = V.add(cam.at, [Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, Math.sin(cam.pitch) * cam.dist, Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist]);
  const VP = mm(persp(cam.fov, canvas.width / canvas.height, .12, 120, cam.ox, cam.oy), look(eye, cam.at));
  const sm = (r, at) => mm(ortho(r, 1, 60), look(V.add(at, V.mul(SUN, 32)), at)), V0 = sm(.95, mid), V1 = sm(10.5, [cam.at[0] * .55, -.8, cam.at[2] * .55]);
  const st = steel(k), sp = steel(prev), tk = MV.sm(.86, 1, w), tp = MV.sm(.10, 0, w), txt = view.text[k];
  const common = P => { const u = P.u; if (u.uEye) gl.uniform3fv(u.uEye, eye); if (u.uSun) gl.uniform3fv(u.uSun, SUN); if (u.uBg) gl.uniform3fv(u.uBg, BG); if (u.uYel) gl.uniform3fv(u.uYel, YEL); if (u.uS0) gl.uniformMatrix4fv(u.uS0, false, V0); if (u.uS1) gl.uniformMatrix4fv(u.uS1, false, V1); if (u.uM0) gl.uniform1i(u.uM0, 0); if (u.uM1) gl.uniform1i(u.uM1, 1); if (u.uFade) gl.uniform3f(u.uFade, cam.fade[0], cam.fade[1], 0); if (u.uFoc) gl.uniform3fv(u.uFoc, cam.at) };
  const pour = (P, vp) => { gl.useProgram(P.p); common(P); const u = P.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1f(u.uW, w); gl.uniform3fv(u.uAt, mid);
    if (u.uKind) { gl.uniform2f(u.uKind, prev, k); gl.uniform3fv(u.uC0, pt([-wb, 0, 0])); gl.uniform3fv(u.uC1, pt([wb, 0, 0])); gl.uniform4f(u.uTxB, txt.at[0], txt.at[1], Math.cos(txt.a), Math.sin(txt.a)); gl.uniform2f(u.uTs, txt.w, txt.w * TH / TW); gl.uniform2f(u.uTd, t, MV.sm(.80, .97, w)); gl.uniform1f(u.uDamp, w < 1 ? 1 - .0 : b.q != null && k ? 1 - MV.sm(0, .45, b.q) : k && b.air != null ? 1 : 0); gl.uniform1f(u.uSlide, b.s != null ? b.s : -99); gl.uniform1i(u.uText, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, label(k)); gl.activeTexture(gl.TEXTURE0) }
    gl.bindVertexArray(gPair(prev, k)); gl.drawElements(gl.TRIANGLES, GR.idx.length, gl.UNSIGNED_INT, 0) };
  const metal = (P, vp) => { gl.useProgram(P.p); common(P); gl.uniformMatrix4fv(P.u.uVP, false, vp); for (const [s, a] of [[st, tk], [sp, tp]]) if (a > .01 && s.n) { gl.uniform1f(P.u.uT, a); gl.bindVertexArray(s.v); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_INT, 0) } };
  const bd = (P, vp) => { gl.useProgram(P.p); common(P); const u = P.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uB, false, M); gl.uniform1f(u.uG, w); if (u.uRoll) gl.uniform1f(u.uRoll, rollA); if (u.uSoft) gl.uniform1f(u.uSoft, MV.mix(gA === 'downhill' ? 1 : 0, gB === 'downhill' ? 1 : 0, w)); gl.bindVertexArray(bPair(gA, gB)); gl.drawElements(gl.TRIANGLES, GE.street.I.length, gl.UNSIGNED_INT, 0) };
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); for (const i of [1, 0]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null) } gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, S0.f); gl.viewport(0, 0, S0.sz, S0.sz); gl.clear(gl.DEPTH_BUFFER_BIT); bd(DB, V0); metal(DT, V0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, S1.f); gl.viewport(0, 0, S1.sz, S1.sz); gl.clear(gl.DEPTH_BUFFER_BIT); pour(DG, V1); metal(DT, V1); bd(DB, V1); gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S1.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S0.t);
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pour(PG, VP); metal(PT, VP); bd(PB, VP); return b;
}
return {draw, warm: () => { for (let k = 0; k < 6; k++) if (!gBuf[k]) { ground(k); return true } return false }};
};
