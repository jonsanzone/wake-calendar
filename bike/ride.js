/* Draws the course and the bike in 3D (WebGL 2, no libraries).
   The bike is rebuilt from its measurements on every frame, which is how it changes from a street BMX to a downhill bike.
   Without WebGL 2 the page shows a still picture instead. */
window.BikeRide = function (canvas, opts) {
'use strict';
const C = window.BIKE_COURSE, gl = canvas.getContext('webgl2', {antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance'});
if (!gl) return null;
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const PAINT = lin(opts.paint), W = 1.55, DROP = 34;

/* ---------- small math ---------- */
const V = {sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]};
const mm = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o };
const look = (e, t) => { const f = V.norm(V.sub(t, e)), s = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(s, f); return new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -V.dot(s, e), -V.dot(u, e), V.dot(f, e), 1]) };
const persp = (fov, asp, n, f, ox, oy) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -ox, -oy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]) };
const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
/* turn a point around a line */
const turn = (p, o, k, t) => { if (!t) return p; const v = V.sub(p, o), c = Math.cos(t), s = Math.sin(t), d = V.dot(k, v), x = V.cross(k, v); return [0, 1, 2].map(i => o[i] + v[i] * c + x[i] * s + k[i] * d * (1 - c)) };

/* ---------- shaders ---------- */
const LIGHT = V.norm([-.42, .80, .52]);
const LIB = `precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uPaint,uEye,uSun,uDark;uniform mat4 uShM;uniform sampler2DShadow uSh;uniform vec3 uFocus;
float shade(vec3 p,vec3 n){vec4 q=uShM*vec4(p+n*.012,1.);vec3 c=q.xyz*.5+.5;c.z-=.0006;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return 1.;
 float s=0.;float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));
 for(int i=0;i<14;i++){float t=(float(i)+.5)/14.;float w=float(i)*2.39996;vec2 o=r*vec2(cos(w),sin(w))*sqrt(t)*.0021;s+=texture(uSh,vec3(c.xy+o,c.z));}
 float e=max(abs(c.x-.5),abs(c.y-.5))*2.;return mix(s/14.,1.,smoothstep(.8,1.,e));}
/* the studio: painted room, one long softbox overhead, one strip behind the camera */
vec3 room(vec3 r,float g){vec3 c=uPaint*mix(.10,.62,smoothstep(-.35,.9,r.y));
 float w=mix(.05,.5,g);
 float top=smoothstep(.46-w,.46+w,r.y)*smoothstep(.62+w,.62-w,abs(r.x+.15));float side=smoothstep(.26+w*.5,.26-w*.5,abs(r.y-.22))*smoothstep(.55-w,.55+w,r.z)*smoothstep(.8+w,.8-w,abs(r.x+.35));
 float rim=smoothstep(.10+w*.4,.10-w*.4,abs(r.y-.40))*smoothstep(.3-w,.3+w,-r.z);
 return c+vec3(1.,.985,.96)*(top*3.2+side*1.25+rim*1.6)*(1.-g*.45);}
vec3 tone(vec3 c){c*=1.02;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
/* paint keeps its own hue as it gets brighter, instead of drifting */
vec3 paintTone(vec3 c){float m=max(c.r,max(c.g,c.b));float t=m<.72?m:.72+.28*(1.-exp(-(m-.72)/.28));vec3 h=c*(t/max(m,1e-4));return pow(h,vec3(1./2.2));}`;
const VG = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 d;uniform mat4 uVP;out vec3 vP,vN,vD;void main(){vP=p;vN=n;vD=d;gl_Position=uVP*vec4(p,1.);}`;
const FG = `#version 300 es
${LIB}
in vec3 vP,vN,vD;uniform vec3 uW0,uW1;uniform vec2 uFade;out vec4 o;
void main(){vec3 n=normalize(vN);vec3 v=normalize(uEye-vP);float ao=vD.x;float sh=shade(vP,n);
 float kd=max(dot(n,uSun),0.)*sh;
 /* the wheels darken the ground they touch */
 float c0=length((vP-uW0)*vec3(1.,1.,2.1)),c1=length((vP-uW1)*vec3(1.,1.,2.1));float ct=(1.-.72*exp(-c0*c0*26.))*(1.-.72*exp(-c1*c1*26.));
 vec3 a=uPaint;vec3 mb=max(vec3(ao),((ao*(2.0404*a-.3324)-(4.7951*a-.6417))*ao+(2.7552*a+.6903))*ao);
 vec3 L=vec3(1.,.985,.96)*kd*.62+mb*ct*(.30+.22*n.y);
 vec3 c=a*L;
 float f=pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);c+=room(r,.85)*(.007+.10*f)*ao*(.45+.55*sh);
 if(vD.y>0.){ /* the cut face: same paint, falling into shade */
  float k=exp(-vD.y*.62);vec3 deep=uDark;c=mix(deep,c*.62,k);c+=uPaint*.10*exp(-vD.y*5.);}
 else if(vD.z>-1e3){ /* panel joints, every 8 feet along the line */
  float s=abs(fract(vD.z/2.44)-.5)*2.44;float w=fwidth(vD.z);float j=1.-smoothstep(.004,.004+w*1.2,abs(s-1.22));c*=1.-.38*j*clamp(.012/w,0.,1.);}
 float lit=clamp(max(c.r,max(c.g,c.b))/max(uPaint.r,max(uPaint.g,uPaint.b)),0.,1.);c*=mix(vec3(1.06,.74,.42),vec3(1.),smoothstep(.1,.95,lit));
 float dist=abs(vP.x-uFocus.x);float al=1.-smoothstep(uFade.x,uFade.y,dist);
 o=vec4(paintTone(c)*al,al);}`;
const VB = `#version 300 es
layout(location=0)in vec4 q;layout(location=1)in vec4 A;layout(location=2)in vec4 B;layout(location=3)in vec4 M;layout(location=4)in vec4 X;
uniform mat4 uVP,uBike;uniform int uKind;out vec3 vP,vN;out vec4 vM;out vec4 vT;
void main(){vec3 p,n;vT=vec4(0.);
 if(uKind==0){vec3 d=B.xyz-A.xyz;float l=length(d);vec3 w=l>1e-6?d/l:vec3(0,1,0);vec3 u=normalize(abs(w.z)<.9?cross(w,vec3(0,0,1)):cross(w,vec3(1,0,0)));vec3 k=cross(w,u);
  float r=mix(A.w,B.w,q.z);vec3 rd=u*q.x+k*q.y;if(q.w>.5){p=A.xyz+d*q.z;n=q.w>1.5?w:-w;p+=rd*(length(q.xy)>.5?r:0.);}else{p=A.xyz+d*q.z+rd*r;n=normalize(rd+w*(A.w-B.w)/max(l,1e-5));}}
 else if(uKind==1){p=A.xyz+q.xyz*A.w*B.xyz;n=normalize(q.xyz/B.xyz);}
 else{float th=q.x+X.x,ph=q.y;vec3 w=B.xyz;vec3 u=normalize(abs(w.y)<.9?cross(vec3(0,1,0),w):cross(vec3(1,0,0),w));vec3 k=cross(w,u);vec3 e=u*cos(th)+k*sin(th);
  float cp=cos(ph),sp=sin(ph);vec2 s=vec2(sign(cp)*pow(abs(cp),X.w),sign(sp)*pow(abs(sp),X.w));p=A.xyz+e*(A.w+B.w*s.x)+w*(B.w*X.z*s.y);n=normalize(e*sign(cp)*pow(abs(cp),2.-X.w)+w*sign(sp)*pow(abs(sp),2.-X.w)/X.z);vT=vec4(q.x*A.w,ph,X.y,1.);}
 vec4 P=uBike*vec4(p,1.);vP=P.xyz;vN=mat3(uBike)*n;vM=M;gl_Position=uVP*P;}`;
const FB = `#version 300 es
${LIB}
in vec3 vP,vN;in vec4 vM;in vec4 vT;out vec4 o;
void main(){vec3 n=normalize(vN);vec3 v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;vec3 a=vM.rgb;float g=vM.a;/* 0 mirror, .3 gloss, 1 matte */
 float sh=shade(vP,n);float dk=1.;
 if(vT.w>.5&&vT.z>0.){ /* tire tread: blocks across the crown, side knobs beyond it */
  float ph=vT.y;float side=step(.62,abs(ph));float pitch=mix(.030,.034,side);float u=vT.x/pitch+(side>.5?.5:0.)+(ph>0.?.5:0.)*(1.-side);float w=fwidth(u);
  float b=smoothstep(.0,.12+w,abs(fract(u)-.5)-.16);float c=side>.5?smoothstep(.60,.66,abs(ph))*smoothstep(1.12,1.02,abs(ph)):smoothstep(.02,.08,abs(ph));
  float t=(side>.5?mix(1.,b,step(abs(ph),1.15)):b*c);dk=mix(1.,mix(.35,1.35,t),vT.z*(1.-smoothstep(.25,.7,w)));if(abs(ph)>1.2)dk=mix(dk,.8,.6);}
 float nv=max(dot(n,v),0.);vec3 r=reflect(-v,n);float f=pow(1.-nv,5.);vec3 c;
 if(g<.2){vec3 e=room(r,g);c=a*e*1.15*(.35+.65*sh)+e*f*.3;}
 else{float kd=max(dot(n,uSun),0.)*sh;c=a*dk*(kd*1.5+.35+.30*n.y+uPaint*.35*max(-n.y,0.));c+=room(r,g)*(g<.6?.055+.75*f:.014+.16*f)*dk*(.5+.5*sh);}
 o=vec4(tone(c),1.);}`;
const FD = `#version 300 es
precision highp float;void main(){}`;
function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) } return {p, u} }
let PG, PB, PGD, PBD;
try { PG = prog(VG, FG); PB = prog(VB, FB); PGD = prog(VG, FD); PBD = prog(VB, FD) } catch (e) { console.error(e); return null }

/* ---------- the ground ---------- */
const buf = (data, t = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, data, use); return b };
const ground = (() => {
  const S = []; const g = C.G; let run = 0;
  for (let i = 1; i < g.length; i++) { const p = g[i - 1], q = g[i], l = Math.hypot(q.x - p.x, q.y - p.y); if (l < 1e-5) continue; S.push({p, q, l, n: [-(q.y - p.y) / l, (q.x - p.x) / l], s: run}); run += l }
  /* how much of the overhead light each spot can see, worked out from the shape of the line */
  const see = (px, py, n) => { let sum = 0, w = 0; const near = S.filter(o => Math.min(o.p.x, o.q.x) < px + 7 && Math.max(o.p.x, o.q.x) > px - 7);
    for (let k = 0; k < 22; k++) { const t = (k + .5) / 22 * Math.PI, dx = Math.cos(t), dy = Math.sin(t), c = dx * n[0] + dy * n[1]; if (c <= 0) continue; const e = c * (.35 + .65 * dy); w += c * .8; let hit = false;
      for (const o of near) { const ex = o.q.x - o.p.x, ey = o.q.y - o.p.y, d = dx * ey - dy * ex; if (Math.abs(d) < 1e-9) continue; const ax = o.p.x - px, ay = o.p.y - py, tt = (ax * ey - ay * ex) / d, uu = (ax * dy - ay * dx) / d; if (tt > .004 && tt < 7 && uu >= 0 && uu <= 1) { hit = true; break } } if (!hit) sum += e } return w ? Math.min(1, sum / w) : 0 };
  const D = [], I = []; let vc = 0; const add = (p, n, d) => { D.push(...p, ...n, ...d); return vc++ };
  const quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
  const nm = (i, end) => { const a = S[i], b = S[i + (end ? 1 : -1)]; if (!b) return a.n; const c = a.n[0] * b.n[0] + a.n[1] * b.n[1]; if (c < .955) return a.n; const x = a.n[0] + b.n[0], y = a.n[1] + b.n[1], l = Math.hypot(x, y); return [x / l, y / l] };
  const BV = .022, r2 = Math.SQRT1_2;
  S.forEach((o, i) => { const n0 = nm(i, 0), n1 = nm(i, 1), m = .18, e = .004;
    const a0 = see(o.p.x + (o.q.x - o.p.x) * m + n0[0] * e, o.p.y + (o.q.y - o.p.y) * m + n0[1] * e, n0), a1 = see(o.q.x + (o.p.x - o.q.x) * m + n1[0] * e, o.q.y + (o.p.y - o.q.y) * m + n1[1] * e, n1);
    const zf = W - BV, s0 = o.s, s1 = o.s + o.l;
    quad(add([o.p.x, o.p.y, zf], [...n0, 0], [a0, 0, s0]), add([o.q.x, o.q.y, zf], [...n1, 0], [a1, 0, s1]), add([o.q.x, o.q.y, -W], [...n1, 0], [a1, 0, s1]), add([o.p.x, o.p.y, -W], [...n0, 0], [a0, 0, s0]));
    const b0 = [o.p.x - n0[0] * BV, o.p.y - n0[1] * BV, W], b1 = [o.q.x - n1[0] * BV, o.q.y - n1[1] * BV, W];
    quad(add(b0, [n0[0] * r2, n0[1] * r2, r2], [1, 0, -1e4]), add(b1, [n1[0] * r2, n1[1] * r2, r2], [1, 0, -1e4]), add([o.q.x, o.q.y, zf], [n1[0] * r2, n1[1] * r2, r2], [1, 0, -1e4]), add([o.p.x, o.p.y, zf], [n0[0] * r2, n0[1] * r2, r2], [1, 0, -1e4]));
    if (o.q.x - o.p.x > 1e-5) { const f = [0, 0, 1];
      const x0 = o.p.x, x1 = o.q.x, y0 = o.p.y - .010, y1 = o.q.y - .010, z = W - .002;
      for (const [t, b] of [[0, 1.2], [1.2, 5], [5, DROP]]) quad(add([x0, y0 - t, z], f, [1, t + 1e-4, 0]), add([x0, y0 - b, z], f, [1, b, 0]), add([x1, y1 - b, z], f, [1, b, 0]), add([x1, y1 - t, z], f, [1, t + 1e-4, 0])) } });
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(new Float32Array(D)); for (const [l, o] of [[0, 0], [1, 12], [2, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, o) }
  buf(new Uint32Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return {vao, n: I.length};
})();

/* ---------- bike parts: tubes, balls and rings ---------- */
function mesh(verts, idx, stride) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(new Float32Array(verts)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, stride, gl.FLOAT, false, stride * 4, 0);
  const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i + 1, 1) }
  buf(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return {vao, inst, n: idx.length} }
const TUBE = (() => { const v = [], x = [], N = 20; for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); v.push(c, s, 0, 0, c, s, 1, 0, c, s, 0, 1, c, s, 1, 2) } const c0 = v.length / 4; v.push(0, 0, 0, 1, 0, 0, 1, 2);
  for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; x.push(a, b, b + 1, a, b + 1, a + 1, a + 2, b + 2, c0, a + 3, b + 3, c0 + 1) } return mesh(v, x, 4) })();
const BALL = (() => { const v = [], x = [], N = 18, M = 12; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, p = j / M * Math.PI; v.push(Math.sin(p) * Math.cos(t), Math.cos(p), Math.sin(p) * Math.sin(t), 0) } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; x.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1) } return mesh(v, x, 4) })();
const RING = (() => { const v = [], x = [], N = 128, M = 22; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) v.push(i / N * 2 * Math.PI, (j / M * 2 - 1) * Math.PI, 0, 0); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; x.push(a, a + 1, a + M + 2, a, a + M + 2, a + M + 1) } return mesh(v, x, 4) })();
const BLACK = [.012, .012, .013, .32], SATIN = [.020, .020, .021, .7], RUBBER = [.022, .021, .020, 1], CHROME = [.86, .87, .88, .04], STEEL = [.50, .51, .53, .14], GOLD = [.62, .62, .64, .02], TINT = [...PAINT, .34];

function parts(b, pose) {
  const T = [], O = [], K = [], t = pose.t;
  const tube = (g, a, c, r0, r1, m) => T.push([g, a, r0, c, r1 ?? r0, m]), ball = (g, a, r, m, s) => O.push([g, a, r, s || [1, 1, 1], m]), ring = (g, a, R, w, r, m, spin = 0, tread = 0, z = 1, sq = 1) => K.push([g, a, R, w, r, m, spin, tread, z, sq]);
  const rad = Math.PI / 180, Z = [0, 0, 1], ha = b.ha * rad, up = [-Math.cos(ha), Math.sin(ha), 0], fw = [Math.sin(ha), Math.cos(ha), 0];
  const RA = [0, 0, 0], BB = [Math.sqrt(b.cs * b.cs - (b.bb - b.R) ** 2), b.bb - b.R, 0], FA = [b.wb, 0, 0];
  const CR = V.add(V.add(FA, V.mul(up, Math.sqrt(b.ac * b.ac - b.off * b.off))), V.mul(fw, -b.off)), HB = V.add(CR, V.mul(up, .012)), HT = V.add(HB, V.mul(up, b.ht));
  const sa = b.sa * rad, ST = V.add(BB, [-Math.cos(sa) * b.st, Math.sin(sa) * b.st, 0]), SP = V.add(BB, [-Math.cos(sa) * (b.st + b.post), Math.sin(sa) * (b.st + b.post), 0]);
  const F = 'f', H = 'h', q = b.tube, sus = b.sus, sh = b.shock, big = Math.max(0, (q - .0175) / .008);
  /* frame */
  const dt = V.add(HB, V.mul(up, q * 1.05)), tt = V.add(HT, V.mul(up, -q * 1.0));
  tube(F, HB, HT, q * 1.12 + .002, q * 1.05 + .002, BLACK); for (const p of [HB, HT]) tube(F, V.add(p, V.mul(up, -.006)), V.add(p, V.mul(up, .006)), q * 1.12 + .005, null, STEEL);
  tube(F, dt, BB, q * (1.12 + big * .3), q * (1.05 + big * .45), BLACK); tube(F, tt, ST, q * (.98 + big * .1), q * (.90 - big * .05), BLACK); tube(F, BB, ST, q * .92, q * .86, BLACK); ball(F, ST, q * .98, BLACK); ball(F, BB, q * (1.1 + big * .4), BLACK);
  const gus = V.mix(dt, BB, .16); tube(F, V.mix(tt, ST, .10), gus, q * .5, q * .5, BLACK);
  tube(F, V.add(BB, [0, 0, -.042]), V.add(BB, [0, 0, .042]), .0225, null, STEEL);
  const pv = V.add(BB, [.012 * sh, .055 * sh, 0]), top = V.mix(ST, V.add(ST, [-.02, -.10, 0]), sh), hz = .058;
  for (const z of [-1, 1]) { const ax = [RA[0], RA[1], z * hz], y1 = V.add(V.mix(pv, RA, .20 + .03 * sh), [0, 0, z * .040]), y2 = V.add(V.mix(top, RA, .16), [0, 0, z * .034]), rs = .0088 + sh * .0055;
    tube(F, V.add(pv, [0, 0, z * .016]), y1, rs * 1.15, rs * 1.1, BLACK); tube(F, y1, ax, rs * 1.1, rs * .8, BLACK); ball(F, y1, rs * 1.1, BLACK);
    tube(F, V.add(top, [0, 0, z * .012]), y2, rs * .95, rs * .9, BLACK); tube(F, y2, ax, rs * .9, rs * .75, BLACK); ball(F, y2, rs * .92, BLACK);
    tube(F, V.add(ax, [0, 0, -z * .007]), V.add(ax, [0, 0, z * .012]), .016, .013, STEEL); tube(F, V.add(ax, [0, 0, z * .010]), V.add(ax, [0, 0, z * .018]), .0085, null, CHROME) }
  if (sh > .02) { const r0 = V.add(V.mix(BB, ST, .60), [.03, 0, 0]), s0 = V.mix(tt, V.mix(dt, BB, .52), .52), s1 = V.mix(s0, r0, .5 + .02); const k = sh;
    for (const z of [-1, 1]) { tube(F, V.add(top, [0, 0, z * .022]), V.add(r0, [0, 0, z * .020]), .010 * k, .010 * k, STEEL) }
    tube(F, s0, s1, .019 * k, .019 * k, BLACK); tube(F, s1, r0, .0075 * k, .0075 * k, CHROME); const n = 9, ck = b.coil; if (ck > .02) for (let i = 0; i < n; i++) ring(F, V.mix(s0, r0, .18 + .64 * i / (n - 1)), .0245 * ck, V.norm(V.sub(r0, s0)), .0046 * ck, TINT) }
  tube(F, ST, SP, .0132, null, SATIN); tube(F, V.add(ST, V.mul(V.norm(V.sub(SP, ST)), -.004)), V.add(ST, V.mul(V.norm(V.sub(SP, ST)), .012)), q * .98, null, STEEL);
  /* saddle */
  { const c = V.add(SP, [.012, .030, 0]), tilt = (1 - sus) * .20, P = (x, y, z) => { const a = Math.cos(tilt), s = Math.sin(tilt); return V.add(c, [x * a - y * s, x * s + y * a, z]) };
    tube(F, SP, P(0, -.012, 0), .012, .012, SATIN); for (const z of [-1, 0, 1]) { tube(F, P(.125, -.004, 0), P(-.02, 0, z * .016), .0145, .019, SATIN); tube(F, P(-.02, 0, z * .016), P(-.115, .010, z * .048), .019, .021, SATIN); ball(F, P(-.115, .010, z * .048), .0212, SATIN); ball(F, P(-.02, 0, z * .016), .0191, SATIN) } ball(F, P(.125, -.004, 0), .0146, SATIN) }
  /* cranks, chain, pedals */
  const cl = .172, ca = pose.crank, ch = .030 + .008 * sus + (1 - sus) * .012, cz = .052;
  ring(F, V.add(BB, [0, 0, cz - .006]), ch * 1.35, Z, .0045, BLACK, 0, 0, .9); for (let i = 0; i < 5; i++) { const w = ca + i * 2 * Math.PI / 5; tube(F, V.add(BB, [0, 0, cz - .006]), V.add(BB, [Math.cos(w) * ch * 1.33, Math.sin(w) * ch * 1.33, cz - .006]), .0055, .0042, BLACK) }
  const cog = .020 + .016 * sh + .004 * sus; ring(F, [0, 0, cz - .008], cog, Z, .0038, STEEL); { const d = V.norm(V.sub(BB, RA)), n = [-d[1], d[0], 0]; for (const s of [-1, 1]) tube(F, V.add(V.mul(n, s * cog), [0, 0, cz - .008]), V.add(V.add(BB, V.mul(n, s * ch * 1.35)), [0, 0, cz - .006]), .0033, null, STEEL) }
  for (const s of [-1, 1]) { const w = ca + (s < 0 ? Math.PI : 0), e = V.add(BB, [Math.cos(w) * cl, Math.sin(w) * cl, s * (cz + .026)]), o = V.add(BB, [0, 0, s * (cz + .008)]); tube(F, V.add(BB, [0, 0, s * .035]), V.add(BB, [0, 0, s * (cz + .018)]), .013, null, SATIN); tube(F, o, e, .0128, .0098, BLACK); ball(F, e, .0125, BLACK); ball(F, o, .0135, BLACK);
    const pc = V.add(e, [0, 0, s * .062]), pa = pose.pedal; tube(F, e, V.add(e, [0, 0, s * .108]), .0065, null, STEEL);
    const pt = (x, z) => V.add(pc, [Math.cos(pa) * x, Math.sin(pa) * x, z]); for (const x of [-.047, -.016, .016, .047]) tube(F, pt(x, -.048), pt(x, .048), .0068, null, BLACK); for (const z of [-.048, .048]) tube(F, pt(-.047, z), pt(.047, z), .0068, null, BLACK) }
  /* fork */
  const fz = .054 + .012 * sus, sr = .0125 + .0045 * sus, mid = V.add(V.mix(CR, FA, .44), V.mul(fw, .020 * sus));
  tube(H, V.add(CR, [0, 0, -fz]), V.add(CR, [0, 0, fz]), .0135 + .006 * sus, null, BLACK); for (const z of [-1, 1]) ball(H, V.add(CR, [0, 0, z * fz]), .0137 + .006 * sus, BLACK); tube(H, CR, HT, .014, null, BLACK);
  for (const z of [-1, 1]) { const c = V.add(CR, [0, 0, z * fz]), m = V.add(mid, [0, 0, z * fz]), a = V.add(FA, [0, 0, z * (fz + .004)]);
    if (sus > .02) { tube(H, c, m, sr, sr, GOLD); tube(H, m, V.add(a, V.mul(up, .035)), sr + .0055 * sus, sr + .004 * sus, BLACK); tube(H, V.add(m, V.mul(up, .012)), m, sr + .008 * sus, null, SATIN); tube(H, V.add(a, V.mul(up, .037)), a, .014, .013, BLACK) }
    else { tube(H, c, a, .0145, .0095, BLACK) }
    if (b.dual > .02) { const u = V.add(V.add(HT, V.mul(up, .018)), [0, 0, z * fz]); tube(H, c, u, sr * b.dual, null, GOLD); tube(H, V.add(HT, V.mul(up, .018)), u, .015 * b.dual, null, BLACK); tube(H, V.add(u, V.mul(up, -.014)), V.add(u, V.mul(up, .020)), .0225 * b.dual, null, BLACK) }
    tube(H, a, V.add(a, [0, 0, z * .016]), .012, .010, STEEL) }
  if (sus > .02) { const B0 = V.add(V.add(mid, V.mul(up, -.01)), V.mul(fw, .010 + .02 * sus)); tube(H, V.add(B0, [0, 0, -fz]), V.add(B0, [0, 0, fz]), .011 * sus, null, BLACK) }
  /* stem, bars, grips: tall four piece bars become a flat wide bar */
  const S0 = V.add(HT, V.mul(up, .020 + .018 * b.dual)), S1 = V.add(S0, V.mul(fw, b.stem)); tube(H, HT, V.add(S0, V.mul(up, .016)), .0195, null, SATIN); tube(H, S0, S1, .020, .021, SATIN); tube(H, V.add(S1, [0, 0, -.026]), V.add(S1, [0, 0, .026]), .0215, null, SATIN); tube(H, V.add(S0, V.mul(up, .015)), V.add(S0, V.mul(up, .019)), .013, null, CHROME);
  const bmx = 1 - sus, dir = V.norm(V.add(V.mul(up, 1), [-.06, 0, 0])), bp = (r, z, k = 0) => V.add(V.add(S1, V.mul(dir, b.rise * r)), [-k * b.back, 0, z]), br = .0112 + .002 * sus;
  tube(H, bp(0, -.05), bp(0, .05), br + .002 * sus, null, BLACK);
  for (const s of [-1, 1]) { const p0 = bp(0, s * .05), p1 = bp(1, s * (.05 + .155 * bmx + .10 * sus)), p2 = bp(1.03, s * b.bw, 1); tube(H, p0, p1, br, null, BLACK); ball(H, p1, br, BLACK); ball(H, p0, br, BLACK); tube(H, p1, p2, br, null, BLACK);
    const g0 = V.mix(p2, p1, .62 - .18 * sus); tube(H, g0, p2, .0158, .0158, RUBBER); tube(H, V.mix(p2, p1, .0), V.add(p2, [0, 0, s * .010]), .0172, .0165, BLACK); tube(H, V.mix(g0, p2, .02), V.mix(g0, p2, .07), .019, null, sus > .5 ? STEEL : RUBBER);
    if (sus > .02) { const l0 = V.mix(p1, p2, .34), l1 = V.add(l0, [.05 * sus, -.018 * sus, s * .02]), l2 = V.add(l1, [.004, -.004, s * .085 * sus]); tube(H, l0, l1, .0085 * sus, .007 * sus, BLACK); tube(H, l1, l2, .0055 * sus, .004 * sus, STEEL) } }
  if (bmx > .02) { const w = .05 + .155 * .78; tube(H, bp(.78, -w), bp(.78, w), .0088 * bmx + .001, null, BLACK) }
  /* wheels */
  for (const [g, a, n] of [[F, RA, 1], [H, FA, 0]]) { const rot = -pose.roll, Rm = b.R - b.tr * 2 - .004, rw = .0125 + .002 * sus;
    ring(g, a, b.R - b.tr, Z, b.tr, RUBBER, rot, b.knob, 1.0, .92); ring(g, a, Rm + .004, Z, .0115, BLACK, rot, 0, 1.25, .55); ring(g, a, Rm + .0125, Z, .0022, STEEL, rot, 0, 6.2, .8);
    const hub = .0165 + .006 * sus * n + .003 * n, hw = .034; tube(g, V.add(a, [0, 0, -hw]), V.add(a, [0, 0, hw]), hub * .74, null, BLACK); for (const s of [-1, 1]) tube(g, V.add(a, [0, 0, s * hw - .002]), V.add(a, [0, 0, s * hw + .002]), hub * 1.32, null, STEEL);
    const N = 36; for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, d = (i >> 1) % 2 ? 1 : -1, wr = rot + i / N * 2 * Math.PI, wh = wr + d * 1.12; tube(g, V.add(a, [Math.cos(wh) * hub * 1.2, Math.sin(wh) * hub * 1.2, s * hw]), V.add(a, [Math.cos(wr) * (Rm - .004), Math.sin(wr) * (Rm - .004), s * .004]), .00115, .00115, CHROME) }
    if (b.disc > .02) { const dz = -(hw + .012), dr = (.080 + .020 * sh) * b.disc; ring(g, V.add(a, [0, 0, dz]), dr - .009, Z, .009, STEEL, rot, 0, .12, .7); for (let i = 0; i < 6; i++) { const w = rot + i * Math.PI / 3; tube(g, V.add(a, [Math.cos(w + .5) * .02, Math.sin(w + .5) * .02, dz]), V.add(a, [Math.cos(w) * (dr - .014), Math.sin(w) * (dr - .014), dz]), .004 * b.disc, .003 * b.disc, STEEL) }
      const cw = n ? 2.2 : Math.PI - .55, cp = V.add(a, [Math.cos(cw) * (dr - .008), Math.sin(cw) * (dr - .008), dz]); tube(g === H ? H : F, V.add(cp, [0, 0, -.016]), V.add(cp, [0, 0, .014]), .021 * b.disc, null, BLACK) }
    if (b.pegs > .02) for (const s of [-1, 1]) tube(g, V.add(a, [0, 0, s * .070]), V.add(a, [0, 0, s * (.070 + .105 * b.pegs)]), .0185 * b.pegs, null, SATIN) }
  /* barspin turns the front end, tailwhip turns the frame around it */
  const rb = t.bar, rw = t.whip, mv = (g, p) => g === H ? turn(p, HB, up, rb) : turn(p, HB, up, rw), md = (g, d) => g === H ? turn(d, [0, 0, 0], up, rb) : turn(d, [0, 0, 0], up, rw);
  const t0 = new Float32Array(T.length * 16), o0 = new Float32Array(O.length * 16), k0 = new Float32Array(K.length * 16);
  T.forEach(([g, a, r0, c, r1, m], i) => t0.set([...mv(g, a), r0, ...mv(g, c), r1, ...m, 0, 0, 0, 0], i * 16));
  O.forEach(([g, a, r, s, m], i) => o0.set([...mv(g, a), r, ...s, 0, ...m, 0, 0, 0, 0], i * 16));
  K.forEach(([g, a, R, w, r, m, spin, tread, z, sq], i) => k0.set([...mv(g, a), R, ...md(g, w), r, ...m, spin, tread, z, sq], i * 16));
  return {T: t0, O: o0, K: k0, com: [b.wb * .47, .30 + (b.bb - b.R)], FA, up};
}
/* steel that belongs to the course: coping and the stair rail */
const fixed = (() => { const T = []; for (const c of C.coping) T.push([c.x, c.y - .012, -W, .030, c.x, c.y - .012, W + .012, .030, ...CHROME, 0, 0, 0, 0]);
  for (const [x0, y0, x1, y1] of C.rails) { const z = -.95, n = 4, r = .024; T.push([x0 - .25, y0, z, r, x0, y0, z, r, ...CHROME, 0, 0, 0, 0], [x0, y0, z, r, x1, y1, z, r, ...CHROME, 0, 0, 0, 0], [x1, y1, z, r, x1 + .3, y1, z, r, ...CHROME, 0, 0, 0, 0]); for (let i = 0; i < n; i++) { const t = i / (n - 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; T.push([x, y - 1.05, z, r * .8, x, y, z, r * .8, ...CHROME, 0, 0, 0, 0]) } }
  return new Float32Array(T.flat()) })();
const ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/* ---------- shadow ---------- */
const SM = opts.small ? 1536 : 2560, shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
const shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

const inst = (m, kind, data, n, P) => { gl.uniform1i(P.u.uKind, kind); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n) };
const DARK = lin(opts.dark);
let last = null;

function draw(s, view) {
  const po = C.pose(s), b = po.spec; po.crank = po.inAir > .02 ? .06 : .06 - Math.max(0, view.pedal || 0) * po.roll * .42; po.pedal = -.04;
  const M = parts(b, po), t = po.t, cx = M.com[0], cy = M.com[1];
  /* place the bike on the line, then turn it for the trick */
  const tr = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), rz = a => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), ry = a => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]), rx = a => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
  let B = mm(tr(po.x, po.y, 0), rz(po.ang + t.manual * .20)); B = mm(B, tr(cx, cy, 0)); if (t.flip) B = mm(B, rz(t.flip)); if (t.spin) B = mm(B, ry(t.spin)); if (t.table) B = mm(B, mm(ry(t.table * .55), rx(-t.table * .95))); B = mm(B, tr(-cx, -cy, 0));
  const foc = [B[0] * cx + B[4] * cy + B[12], B[1] * cx + B[5] * cy + B[13], 0];
  const ax = p => [B[0] * p[0] + B[4] * p[1] + B[8] * p[2] + B[12], B[1] * p[0] + B[5] * p[1] + B[9] * p[2] + B[13], B[2] * p[0] + B[6] * p[1] + B[10] * p[2] + B[14]], w0 = ax([0, 0, 0]), w1 = ax([b.wb, 0, 0]);
  const cam = view.cam(po, foc); const eye = V.add(cam.at, [Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, Math.sin(cam.pitch) * cam.dist, Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist]);
  const VP = mm(persp(cam.fov, canvas.width / canvas.height, .3, 160, cam.ox, cam.oy), look(eye, cam.at));
  const rng = 9, sc = [foc[0] + 1.5, foc[1] - .8, 0], shV = mm(ortho(rng, 1, 60), look(V.add(sc, V.mul(LIGHT, 30)), sc));
  const down = p => [p[0], p[1] - b.R, p[2]];
  const n0 = M.T.length / 16, scene = (G, Bk, vp) => {
    gl.useProgram(G.p); gl.uniformMatrix4fv(G.u.uVP, false, vp); common(G); gl.bindVertexArray(ground.vao); gl.drawElements(gl.TRIANGLES, ground.n, gl.UNSIGNED_INT, 0);
    gl.useProgram(Bk.p); gl.uniformMatrix4fv(Bk.u.uVP, false, vp); common(Bk); gl.uniformMatrix4fv(Bk.u.uBike, false, B); inst(TUBE, 0, M.T, n0, Bk); inst(BALL, 1, M.O, M.O.length / 16, Bk); inst(RING, 2, M.K, M.K.length / 16, Bk);
    gl.uniformMatrix4fv(Bk.u.uBike, false, ID); inst(TUBE, 0, fixed, fixed.length / 16, Bk) };
  const common = P => { const u = P.u; if (u.uPaint) gl.uniform3fv(u.uPaint, PAINT); if (u.uDark) gl.uniform3fv(u.uDark, DARK); if (u.uEye) gl.uniform3fv(u.uEye, eye); if (u.uSun) gl.uniform3fv(u.uSun, LIGHT); if (u.uShM) gl.uniformMatrix4fv(u.uShM, false, shV); if (u.uSh) gl.uniform1i(u.uSh, 0); if (u.uFocus) gl.uniform3fv(u.uFocus, foc); if (u.uW0) { gl.uniform3fv(u.uW0, down(w0)); gl.uniform3fv(u.uW1, down(w1)) } if (u.uFade) gl.uniform2f(u.uFade, cam.fade[0], cam.fade[1]) };
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); scene(PGD, PBD, shV); gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); scene(PG, PB, VP);
  last = po; return po;
}
return {draw, get last() { return last }};
};
