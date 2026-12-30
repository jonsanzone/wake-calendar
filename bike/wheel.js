/* The wheel at the top of the Bike page. A real 32 spoke, 3 cross wheel turns in front of a yellow studio wall. Its spokes flash as they pass
   the lamps, and its shadow turns with it on the wall.
   Moving the pointer around it pushes it; let go and it coasts back down. Every bike discipline has wheels, so none is left out. */
(() => {
const cv = document.getElementById('wheel'), head = cv.parentNode;
const gl = cv.getContext('webgl2', {alpha: false, antialias: false, depth: false, powerPreference: 'low-power'});
const still = () => { cv.style.display = 'none'; head.classList.add('still') }; /* page.css then shows hero.jpg */
if (!gl) return still();
gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');

/* ---------- light: a yellow wall behind, a dark studio in front, and white softboxes. The wheel shows them in what it reflects ---------- */
const LIGHT = `
uniform vec3 uEye;
const vec3 WALL=vec3(.87,.42,.006);
vec3 unit(vec3 a){return a/max(length(a),1e-6);}
float box(vec3 d,vec3 c,vec3 up,vec2 h,float s){c=unit(c);float z=dot(d,c);if(z<=.02)return 0.;vec3 u=unit(cross(up,c)),v=cross(c,u);vec2 p=vec2(dot(d,u),dot(d,v))/z;
 vec2 e=smoothstep(vec2(0.),vec2(1.),(h-abs(p))/s+.5);vec2 k=h/(h+s*.6);return e.x*e.y*k.x*k.y*smoothstep(.02,.2,z);}
vec3 env(vec3 d,float r){float s=.03+r*1.3;
 return vec3(1.,.985,.95)*4.6*box(d,vec3(.80,.62,.72),vec3(.2,1.,0.),vec2(.16,1.0),s)
  +vec3(1.,.98,.94)*2.6*box(d,vec3(-.95,.25,.45),vec3(0.,1.,0.),vec2(.10,1.3),s)
  +vec3(1.)*2.4*box(d,vec3(.0,1.,.28),vec3(0.,0.,1.),vec2(1.1,.18),s)
  +WALL*mix(.05,.95,smoothstep(.30+r*.5,-.35-r*.5,d.z))+vec3(.016,.014,.012);}`;

/* ---------- round parts: tire, rim, hub ---------- */
const TREAD = 84;
const SOLID_V = `#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aM; /* aM: material, tread, across, around */
uniform mat4 uVP;uniform mat3 uTilt;uniform float uSpin,uKnob;out vec3 vP,vN,vL;out vec3 vM;
void main(){float c=cos(uSpin),s=sin(uSpin);mat3 r=mat3(c,s,0.,-s,c,0.,0.,0.,1.);
 vec3 p=aP+aN*aM.y*uKnob;vL=vec3(aM.w,aM.z,length(p.xy));p=uTilt*r*p;vP=p;vN=uTilt*r*aN;vM=vec3(aM.x,aM.y,aM.z);gl_Position=uVP*vec4(p,1.);}`;
const SOLID_F = `#version 300 es
precision highp float;in vec3 vP,vN,vL;in vec3 vM;out vec4 o;uniform float uKnob,uShade;${LIGHT}
void main(){if(uShade>.5){o=vec4(1.);return;}
 vec3 V=unit(uEye-vP),N=unit(vN);
 if(vM.x<.5&&vM.y>.02&&uKnob>.0){vec3 g=unit(cross(dFdx(vP),dFdy(vP)));if(dot(g,N)<0.)g=-g;N=unit(mix(N,g,.85*min(1.,uKnob/.02)));}
 if(dot(N,V)<0.)N=unit(N-V*dot(N,V)*1.02);
 vec3 R=reflect(-V,N);float f=pow(1.-clamp(dot(N,V),0.,1.),5.);vec3 c;
 if(vM.x<.5){ /* rubber */
  float groove=mix(1.,.38+.62*smoothstep(.0,.8,vM.y),step(.001,vM.z)*min(1.,uKnob/.02));
  c=env(N,1.)*.034*groove+env(R,.34)*(.045+.13*f)*groove;
 }else if(vM.x<1.5){ /* black anodized rim */
  float in_=smoothstep(.80,.765,vL.z);
  c=env(N,1.)*.012+env(R,.035)*(.085+.45*f)*(1.-.35*in_)+env(R,.30)*(.05+.09*in_)+env(N,1.)*.03*in_;
 }else{ /* polished hub */
  c=env(R,.10)*(vec3(.30,.305,.32)+.55*f)+env(R,.45)*.16+env(N,1.)*.02;
 }
 o=vec4(min(c,vec3(6.)),1.);}`;

/* ---------- spokes, nipples, valve: thin rods, added up over the time the shutter is open so a fast wheel blurs as in a photo ---------- */
const ROD_V = `#version 300 es
layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec2 aR; /* ends, radius, material */
uniform mat4 uVP;uniform mat3 uTilt;uniform float uSpin,uOpen,uPx;uniform int uSubs;
out vec3 vP,vT;out vec3 vS;flat out float vM;
void main(){int sub=gl_InstanceID%uSubs;float a=uSpin-uOpen*(float(sub)+.5)/float(uSubs),c=cos(a),s=sin(a);mat3 r=uTilt*mat3(c,s,0.,-s,c,0.,0.,0.,1.);
 vec3 A=r*aA,B=r*aB,p=mix(A,B,float(gl_VertexID&1)),T=normalize(B-A);vec4 q=uVP*vec4(p,1.);float px=uPx/q.w; /* pixels per unit here */
 float w=aR.x*px,k=max(w,.62),side=float(gl_VertexID>>1)*2.-1.;
 vec4 q2=uVP*vec4(p+T*.01,1.);vec2 d=(q2.xy/q2.w-q.xy/q.w)*vec2(ASPECT,1.),n=normalize(vec2(-d.y,d.x));
 float e=k+1.;gl_Position=q+vec4(n*vec2(1./ASPECT,1.)*side*e*2./uH*q.w,0.,0.);
 vP=p;vT=T;vS=vec3(side*e,k,w/k);vM=aR.y;}`;
const ROD_F = `#version 300 es
precision highp float;precision highp int;in vec3 vP,vT,vS;flat in float vM;out vec4 o;uniform int uSubs;uniform float uShade;${LIGHT}
void main(){float cov=clamp(vS.y-abs(vS.x)+.5,0.,1.)*vS.z;if(cov<=0.)discard;
 vec3 V=unit(uEye-vP),T=unit(vT),B=unit(cross(T,V)),N0=cross(B,T);vec3 c=vec3(0.);float w=0.;
 float x=clamp(vS.x/vS.y,-1.,1.); /* all the light the rod's round face gathers, then shaded across its width */
 for(int j=0;j<9;j++){float f=(float(j)/8.-.5)*2.6,k=cos(f);c+=env(reflect(-V,N0*k+B*sin(f)),.09)*k;w+=k;}
 c*=1.12-.72*x*x*smoothstep(.8,2.2,vS.y);
 c/=w;vec3 tint=vM<.5?vec3(1.55,1.52,1.42):vM<1.5?vec3(.75,.76,.78):vec3(.10);
 c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.30)*tint+.004; /* steel stays silver in a yellow room */
 if(uShade>.5)c=vec3(1.);o=vec4(min(c,vec3(8.)),1.)*cov/float(uSubs);}`;

/* ---------- the wall, and the wheel's shadow on it ---------- */
const GAP = .92, SUN = [.50, .62, .90], SPAN = 2.1, SHIFT = [-SUN[0] / SUN[2] * GAP, -SUN[1] / SUN[2] * GAP], DARK = 1024; /* how far behind the wheel the wall is, where the lamp stands */
const WALL_F = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec4 uView;uniform vec2 uShift;uniform float uSpan;
void main(){vec2 p=(uv*2.-1.-uView.xy)*uView.zw,q=(p-uShift)/uSpan*.5+.5;float sh=0.,w=0.;
 float far=clamp(.5-.5*(p.x-uShift.x)*1.1,0.,1.),soft=mix(.007,.024,far); /* the side of the wheel turned away from the wall throws a softer shadow */
 for(int i=0;i<24;i++){float a=float(i)*2.39996,d=sqrt((float(i)+.5)/24.);sh+=textureLod(uT,q+vec2(cos(a),sin(a))*d*soft,mix(1.,2.3,far)).r;}
 sh/=24.;
 float pool=exp(-dot(p-vec2(.35,.35),p-vec2(.35,.35))*.075); /* the lamp's light falls off across the wall */
 float lit=(.22+.78*(1.-sh))*mix(.70,1.06,pool);
 vec3 c=mix(vec3(.33,.105,.0),vec3(.90,.445,.004),smoothstep(.0,1.,lit))+vec3(.10,.085,.004)*smoothstep(.90,1.06,lit);
 c=mix(vec3(.887,.440,.0037),c,smoothstep(.0,.14,uv.y)); /* meets the page below without a seam */
 o=vec4(c,1.);}`;

/* ---------- lens: glow around the flashes, then film ---------- */
const FULL_V = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FILM_F = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uRes;
vec3 soft(float l){vec2 s=exp2(l)/uRes*.75;vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=textureLod(uT,uv+vec2(i,j)*s,l).rgb*float((2-abs(i))*(2-abs(j)));return c/16.;}
void main(){vec3 c=texelFetch(uT,ivec2(gl_FragCoord.xy),0).rgb;vec3 g=soft(3.);c+=max(g-1.,0.)*.5+max(soft(5.)-1.,0.)*.4;
 float m=max(c.r,max(c.g,c.b));c*=m>.8?(.8+.2*(1.-exp(-(m-.8)*2.)))/m:1.;c=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031,c)); /* bright spots roll off, the yellow stays the yellow */
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`;

const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(x)) }
  gl.linkProgram(p); const u = {}; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); return null } for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n) } return {p, u} };
const solid = program(SOLID_V, SOLID_F), rod = program(ROD_V.replace('uniform int uSubs;', 'uniform int uSubs;uniform float uAsp,uH;').replaceAll('ASPECT', 'uAsp'), ROD_F), film = program(FULL_V, FILM_F), wall = program(FULL_V, WALL_F);
if (!solid || !rod || !film || !wall) return still();

/* ---------- build the wheel. The tire's outside radius is 1 ---------- */
const TAU = Math.PI * 2, V = [], I = [];
/* spins a profile of [radius, z] around the axle; corners sharper than about 45 degrees stay sharp, and a small bevel bends toward the big face beside it */
function lathe(pts, mat, around, closed, tread) {
  const n = pts.length, segN = i => { const a = pts[i], b = pts[(i + 1) % n], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l, l] };
  const segs = closed ? n : n - 1, meet = (i, j) => { const a = segN(i); if (j < 0 || j >= segs) { if (!closed) return a; j = (j + segs) % segs } const b = segN(j); if (a[0] * b[0] + a[1] * b[1] < .70) return a; const wa = a[2] ** 3, wb = b[2] ** 3, x = a[0] * wa + b[0] * wb, y = a[1] * wa + b[1] * wb, l = Math.hypot(x, y); return [x / l, y / l] };
  for (let i = 0; i < segs; i++) { const q = [[pts[i], meet(i, i - 1), i / n], [pts[(i + 1) % n], meet(i, i + 1), (i + 1) / n]], base = V.length / 10;
    for (let k = 0; k <= around; k++) { const t = k / around * TAU, c = Math.cos(t), s = Math.sin(t); for (const [p, m, f] of q) V.push(p[0] * c, p[0] * s, p[1], m[0] * c, m[0] * s, m[1], mat, tread ? tread(f, k) : 0, tread ? 1 : 0, t) }
    for (let k = 0; k < around; k++) { const a = base + k * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
}
{ /* tire: round section, low blocks on the crown in staggered rows, moulded ribs on the sides */
  const M = 128, P = [], c = .906, w = .094; for (let i = 0; i < M; i++) { const f = i / M * TAU; const a = f > Math.PI ? TAU - f : f, rib = q => Math.exp(-(((a - q) / .035) ** 2)), k = w + .0030 * (rib(1.52) + rib(1.98)) + .0016 * rib(1.76); P.push([c + k * Math.cos(f), k * 1.02 * Math.sin(f)]) }
  const PER = 8, row = [[0, .30, 0], [.42, .74, .5], [.86, 1.14, 0]];
  lathe(P, 0, TREAD * PER, true, (f, k) => { let a = f * TAU; if (a > Math.PI) a -= TAU; const s = a < 0 ? .5 : 0; a = Math.abs(a); for (const [lo, hi, st] of row) if (a >= lo - .02 && a <= hi + .02) { const g = (k / PER + st + (lo ? s : 0)) % 1; return g > .08 && g < .72 ? 1 : 0 } return 0 });
  /* rim: a box section with soft corners */
  const R = []; for (let i = 0; i < 64; i++) { const f = i / 64 * TAU, e = 2 / 3.6, x = Math.cos(f), y = Math.sin(f); R.push([.803 + .041 * Math.sign(x) * Math.abs(x) ** e, .050 * Math.sign(y) * Math.abs(y) ** e]) }
  lathe(R, 1, 220, true);
  /* hub: axle, locknut, flange, waist */
  const half = [[0, .186], [.011, .186], [.011, .200], [.013, .203], [.026, .203], [.029, .200], [.029, .172], [.031, .170], [.044, .170], [.047, .167], [.047, .150], [.050, .147], [.058, .147], [.060, .145], [.060, .116], [.062, .112], [.067, .106], [.075, .101], [.084, .098], [.087, .096], [.088, .092], [.088, .086], [.087, .083], [.084, .081], [.072, .078], [.060, .072], [.051, .062], [.045, .049], [.042, .034], [.041, .017], [.0408, 0]];
  lathe([...half, ...half.slice(0, -1).reverse().map(p => [p[0], -p[1]])].reverse(), 2, 120, false);
}
const RODS = [], add = (a, b, r, m) => RODS.push(...a, ...b, r, m), N = 32;
for (let i = 0; i < N; i++) { const side = i % 2 ? -1 : 1, lead = (i >> 1) % 2 ? 1 : -1, t = i / N * TAU, h = t + lead * 3 * TAU / 16;
  const A = [.077 * Math.cos(h), .077 * Math.sin(h), side * (.088 + lead * .008)], B = [.766 * Math.cos(t), .766 * Math.sin(t), side * .010], d = B.map((x, k) => x - A[k]), at = f => A.map((x, k) => x + d[k] * f);
  add(A, at(.965), .0031, 0); add(at(.945), B, .0068, 1); add(A, [A[0], A[1], A[2] - lead * side * .012], .0062, 1) }
{ const t = TAU / 64, p = r => [r * Math.cos(t), r * Math.sin(t), 0]; add(p(.766), p(.700), .0080, 1); add(p(.703), p(.655), .0098, 2) } /* valve and its cap */
const rods = RODS.length / 8;

const buf = (t, d) => { gl.bindBuffer(t, gl.createBuffer()); gl.bufferData(t, d, gl.STATIC_DRAW) };
const vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS); buf(gl.ARRAY_BUFFER, new Float32Array(V)); [[3, 0], [3, 12], [4, 24]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o) }); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I));
const vaoR = gl.createVertexArray(); gl.bindVertexArray(vaoR); buf(gl.ARRAY_BUFFER, new Float32Array(RODS)); [[3, 0], [3, 12], [2, 24]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o) });
const vaoF = gl.createVertexArray();

/* ---------- picture buffers ---------- */
const fbA = gl.createFramebuffer(), fbB = gl.createFramebuffer(), rbC = gl.createRenderbuffer(), rbD = gl.createRenderbuffer(); let tex = null, W = 0, H = 0, scale = 2;
function size() {
  const w = cv.clientWidth, h = cv.clientHeight, s = Math.min(devicePixelRatio || 1, scale, Math.sqrt(3.4e6 / Math.max(1, w * h))), a = Math.max(2, Math.round(w * s)), b = Math.max(2, Math.round(h * s)); if (a === W && b === H) return true;
  W = cv.width = a; H = cv.height = b; const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  gl.bindRenderbuffer(gl.RENDERBUFFER, rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, W, H); gl.bindRenderbuffer(gl.RENDERBUFFER, rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbA); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rbC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rbD);
  let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(W, H))) + 1, gl.RGBA16F, W, H);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); ok = ok && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; return ok;
}

const fbS = gl.createFramebuffer(), shade = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shade); gl.texStorage2D(gl.TEXTURE_2D, 6, gl.RGBA16F, DARK, DARK);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
gl.bindFramebuffer(gl.FRAMEBUFFER, fbS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shade, 0);
/* flattens the wheel onto the wall along the light */
const FLAT = (() => { const k = 1 / SPAN, a = -SUN[0] / SUN[2], b = -SUN[1] / SUN[2]; return new Float32Array([k, 0, 0, 0, 0, k, 0, 0, a * k, b * k, 0, 0, (a * GAP - SHIFT[0]) * k, (b * GAP - SHIFT[1]) * k, 0, 1]) })();

/* ---------- camera: where the wheel sits on the screen ---------- */
const FOV = 26 * Math.PI / 180, YAW = -.66, LEAN = .10, TILT = (() => { const a = Math.cos(YAW), b = Math.sin(YAW), c = Math.cos(LEAN), d = Math.sin(LEAN); return new Float32Array([a, d * b, -c * b, 0, c, d, b, -d * a, c * a]) })();
/* the wheel hangs clear of the words: beside them on a wide screen, between the menu and the headline on a phone */
const mid = {x: .5, y: -.1, r: .8};
function place() {
  const c = head.getBoundingClientRect(), at = q => head.querySelector(q)?.getBoundingClientRect(), nav = at('.top'), h1 = at('h1'); if (!nav || !h1 || !c.height) return;
  const tall = c.width < 1000, top = nav.bottom - c.top + (tall ? 14 : 26), low = tall ? h1.top - c.top + (c.width < 760 ? 4 : -20) : c.height - 34, R = Math.max(70, Math.min((low - top) / 2, c.width * (tall ? .46 : .27))), cy = tall ? low - R : (top + low) / 2;
  const cx = tall ? c.width - R * (c.width < 760 ? .72 : 1.05) : Math.min(c.width - R * .78, Math.max(c.width * .75, 0)); mid.x = cx / c.width * 2 - 1; mid.y = 1 - cy / c.height * 2; mid.r = R / c.height * 2 / 1.045;
}
let centre = [0, 0];
function draw(angle, open) {
  if (!size()) return false; const at = mid, t = 1 / Math.tan(FOV / 2), D = t / at.r, n = .5, f = 30, asp = W / H; centre = [(at.x + 1) / 2, (1 - at.y) / 2];
  /* the lens is shifted, not turned, so the wheel keeps its shape wherever it sits */
  const vp = new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -at.x, -at.y, (f + n) / (n - f), -1, at.x * D, at.y * D, 2 * f * n / (n - f) - (f + n) / (n - f) * D, D]);
  const knob = .016 * Math.max(0, 1 - Math.abs(open) / (TAU / TREAD * .9)), subs = Math.max(1, Math.min(40, Math.ceil(Math.abs(open) * .8 / .0034)));
  const parts = (m, a, px, h, sh) => { for (const g of [solid, rod]) { gl.useProgram(g.p); gl.uniformMatrix4fv(g.u.uVP, false, m); gl.uniformMatrix3fv(g.u.uTilt, false, TILT); gl.uniform1f(g.u.uSpin, angle); gl.uniform3f(g.u.uEye, 0, 0, D); gl.uniform1f(g.u.uShade, sh);
    if (g === solid) { gl.uniform1f(g.u.uKnob, knob); gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_INT, 0) }
    else { gl.uniform1f(g.u.uOpen, open); gl.uniform1i(g.u.uSubs, subs); gl.uniform1f(g.u.uPx, px); gl.uniform1f(g.u.uAsp, a); gl.uniform1f(g.u.uH, h); gl.bindVertexArray(vaoR); for (let i = 0; i < 3; i++) gl.vertexAttribDivisor(i, subs);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rods * subs); gl.disable(gl.BLEND); gl.depthMask(true) } } };
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbS); gl.viewport(0, 0, DARK, DARK); gl.clear(gl.COLOR_BUFFER_BIT); parts(FLAT, 1, DARK / 2 / SPAN, DARK, 1); gl.bindTexture(gl.TEXTURE_2D, shade); gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbA); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(wall.p); gl.uniform4f(wall.u.uView, at.x, at.y, (D + GAP) * asp / t, (D + GAP) / t); gl.uniform2f(wall.u.uShift, ...SHIFT); gl.uniform1f(wall.u.uSpan, SPAN); gl.bindVertexArray(vaoF); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindTexture(gl.TEXTURE_2D, null); gl.enable(gl.DEPTH_TEST); parts(vp, asp, t * H / 2, H, 0);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbA); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbB); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); gl.useProgram(film.p); gl.uniform2f(film.u.uRes, W, H); gl.bindVertexArray(vaoF); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
}

/* ---------- spin ---------- */
const calm = matchMedia('(prefers-reduced-motion:reduce)'), REST = .20, TOP = 13; /* radians a second */
let angle = .09, speed = -REST, last = 0, raf = 0, vis = true, slow = 0, px = null, py = null, pt = 0, dead = false;
const go = () => { if (!raf && vis && !dead && !document.hidden && !calm.matches) raf = requestAnimationFrame(tick) };
function tick(now) {
  raf = 0; const real = now - last, dt = Math.min(50, real || 16) / 1000; last = now;
  const rest = speed < 0 ? -REST : REST; speed = rest + (speed - rest) * Math.exp(-dt * .42); angle += speed * dt; if (Math.abs(angle) > TAU * 8) angle %= TAU;
  if (real > 28 && real < 300) { if (++slow > 25 && scale > .8) { scale *= .8; slow = 0 } } else slow = Math.max(0, slow - 1);
  draw(angle, speed * dt * .9); go();
}
/* a hand on the tire: the part of the movement that runs around the wheel pushes it that way, the rest just adds a little */
function push(x, y) {
  const r = cv.getBoundingClientRect(), now = performance.now(); if (px !== null && now - pt < 120 && !calm.matches) { const dx = (x - px) / r.height, dy = (y - py) / r.height, ox = (x - r.left) / r.width - centre[0], oy = (y - r.top) / r.height - centre[1], X = ox * r.width / r.height, l = Math.hypot(X, oy) + .12;
    const round = (oy * dx - X * dy) / l; speed = Math.max(-TOP, Math.min(TOP, speed + round * 15 + Math.sign(speed) * Math.hypot(dx, dy) * 2.5)) }
  px = x; py = y; pt = now;
}
head.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') push(e.clientX, e.clientY) }, {passive: true});
head.addEventListener('touchmove', e => push(e.touches[0].clientX, e.touches[0].clientY), {passive: true});
new IntersectionObserver(e => { vis = e[0].isIntersecting; last = performance.now(); go() }).observe(cv);
document.addEventListener('visibilitychange', () => { last = performance.now(); go() });
calm.addEventListener('change', () => { last = performance.now(); go() });
const lay = () => { place(); if (!dead && !raf) draw(angle, 0) };
new ResizeObserver(lay).observe(cv); document.fonts?.ready.then(lay); addEventListener('load', lay); document.addEventListener('DOMContentLoaded', lay);
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; cancelAnimationFrame(raf); still() });
if (!draw(angle, 0)) { dead = true; return still() }
window.WHEEL = {at(a, o) { cancelAnimationFrame(raf); raf = 1; draw(a, o || 0) }, get speed() { return speed }, get centre() { return centre }}; /* for checking one moment */
go();
})();
