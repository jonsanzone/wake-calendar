/* Plays the powder scene at the top of the Snow page and lets the pointer carve its own line in the snow.
   run.mp4 (run-tall.mp4 on phones) is a seamless loop, drawn from a real 3D mountain and 46 million grains of powder. The strip under the
   picture in the video says how much powder hangs in front of each spot, so a carved line hides behind the cloud. sheet.png holds how far away
   the snow is, so the line narrows with distance. With Reduce Motion, or without WebGL, the page keeps the still picture. */
(() => {
const cv = document.getElementById('snow'), head = document.querySelector('header'); if (!cv || !head) return;
const calm = matchMedia('(prefers-reduced-motion:reduce)'), tall = matchMedia('(max-aspect-ratio:4/5)');
/* the camera the scene was drawn with, and the sun */
const CAM = {yaw: 8 * Math.PI / 180, pitch: 9.6 * Math.PI / 180, tf: Math.tan(28 * Math.PI / 180), az: 58 * Math.PI / 180, el: 23 * Math.PI / 180};
const sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw), sp = Math.sin(CAM.pitch), cp = Math.cos(CAM.pitch), F = [sy * cp, cy * cp, sp], R = [cy, -sy, 0], U = [-sy * sp, -cy * sp, cp], ASP = 1.6;
const SUN = [Math.sin(CAM.az) * Math.cos(CAM.el), Math.cos(CAM.az) * Math.cos(CAM.el), Math.sin(CAM.el)];
const TALL = [.40, .383]; /* the phone picture: where it starts across the full picture, and how wide it is */
const vid = document.createElement('video'); Object.assign(vid, {muted: true, loop: true, playsInline: true, preload: 'none'}); vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
let gl = null, vis = true, cut = false, src = '', raf = 0, dead = false;
const load = async () => { const want = tall.matches ? 'run-tall.mp4' : 'run.mp4'; if (calm.matches || dead || src === want) return; src = want;
  try { const r = await fetch(want); if (!r.ok) throw 0; const u = URL.createObjectURL(await r.blob()); if (src !== want) return; vid.onerror = () => { vid.onerror = null; vid.src = want; play() }; vid.src = u } catch (e) { vid.src = want }
  cut = want !== 'run.mp4'; play() };
const play = () => { if (vid.src && vis && !document.hidden && !calm.matches) { const p = vid.play(); if (p) p.catch(() => {}) } else vid.pause(); go() };
let go = () => {};

const VS = `#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`;
/* uv runs over the full wide picture, left to right and top to bottom; pos() gives meters on the snow */
const LIB = `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D uSheet;
const vec3 F=vec3(${F}),R=vec3(${R}),U=vec3(${U});
vec4 pos(vec2 uv){vec4 s=texture(uSheet,uv);vec3 d=normalize(F+R*(uv.x*2.-1.)*${CAM.tf}-U*(uv.y*2.-1.)*${CAM.tf / ASP});return vec4(d*s.x+d*s.y,s.z);}`;
/* one stroke of the pointer, pressed into the snow */
const CARVE = LIB + `uniform vec2 uA,uB,uSz;uniform float uP;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec4 p=pos(gl_FragCoord.xy/uSz);if(p.w<.9)discard;vec2 v=uB-uA,q=p.xy-uA;float l=dot(v,v),t=l>1e-6?clamp(dot(q,v)/l,0.,1.):0.;q-=v*t;
 float r=length(q)*(1.+.22*(n(p.xy*5.)-.5)+.12*(n(p.xy*17.)-.5));if(r>.9)discard;
 float c=1.-smoothstep(.15,.33,r),b=exp(-pow((r-.40)/.13,2.))*(.55+.8*n(p.xy*7.));o=vec4(c,b,0.,1.)*uP;}`;
const FADE = `#version 300 es
precision highp float;uniform sampler2D uT;uniform float uK;out vec4 o;void main(){o=max(texelFetch(uT,ivec2(gl_FragCoord.xy),0)*uK-.0004,0.);}`;
const SHOW = LIB + `uniform sampler2D uVid,uTr;uniform vec2 uRes,uOff,uFit,uCut;out vec4 o;
float ht(vec2 uv){vec2 t=texture(uTr,uv).rg;return -.34*t.r+.17*t.g*(1.-t.r);}
void main(){vec2 uv=uOff+vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes*uFit,k=vec2((uv.x-uCut.x)/uCut.y,uv.y);
 vec3 c=texture(uVid,vec2(k.x,k.y*${1200 / 1440})).rgb;
 vec2 e=1./vec2(textureSize(uTr,0));vec2 any=texture(uTr,uv).rg;
 if(any.r+any.g>.004){vec4 p=pos(uv);float clear=texture(uVid,vec2(clamp(k.x,.004,.996)*.2,(1200.+clamp(k.y,.006,.994)*240.)/1440.)).g;
  vec3 a=pos(uv+vec2(e.x,0.)).xyz-pos(uv-vec2(e.x,0.)).xyz,b=pos(uv+vec2(0.,e.y)).xyz-pos(uv-vec2(0.,e.y)).xyz;
  float ha=ht(uv+vec2(e.x,0.))-ht(uv-vec2(e.x,0.)),hb=ht(uv+vec2(0.,e.y))-ht(uv-vec2(0.,e.y)),det=a.x*b.y-a.y*b.x;
  vec2 g=abs(det)>1e-8?vec2(ha*b.y-hb*a.y,a.x*hb-b.x*ha)/det:vec2(0.);float sl=length(g);if(sl>1.6)g*=1.6/sl;
  vec3 S=vec3(${SUN});float f=(S.z-dot(S.xy,g))/S.z/sqrt(1.+dot(g,g));f-=any.r*.35;
  float sunny=smoothstep(.30,.75,c.r);float am=smoothstep(.02,.95,clear)*p.w;
  vec3 dk=c*mix(vec3(1.),vec3(.36,.50,.74),clamp(1.-f,0.,1.)*mix(.45,1.,sunny));vec3 lt=c+(vec3(1.)-c)*clamp(f-1.,0.,1.)*.75;
  c=mix(c,f<1.?dk:lt,am);}
 o=vec4(c,1.);}`;
/* powder kicked up by the pointer */
const PV = `#version 300 es
precision highp float;layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform vec2 uRes,uOff,uFit;out vec4 v;
const vec3 F=vec3(${F}),R=vec3(${R}),U=vec3(${U});
void main(){float z=dot(a.xyz,F);vec2 uv=vec2(dot(a.xyz,R)/z/${CAM.tf}*.5+.5,.5-dot(a.xyz,U)/z/${CAM.tf / ASP}*.5);vec2 q=(uv-uOff)/uFit;
 gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);gl_PointSize=clamp(a.w/z/${CAM.tf}*.5/uFit.x*uRes.x,1.2,uRes.x*.4);v=b;}`;
const PF = `#version 300 es
precision highp float;in vec4 v;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(v.y>.5){float a=v.x*(1.-smoothstep(.35,1.,r));o=vec4(vec3(1.,.985,.96)*a,a);return;}
 vec2 q=p*1.4+v.zw*37.;float m=n(q*1.3)*.5+n(q*2.9)*.28+n(q*6.3)*.22;float d=max(0.,1.-r*r-(1.-m)*.95);float a=v.x*smoothstep(0.,.55,d);
 vec3 c=mix(vec3(.78,.83,.90),vec3(.975,.968,.955),clamp(.55+p.x*.5-p.y*.35+(m-.5)*.8,0.,1.));o=vec4(c*a,a);}`;

const setup = async () => {
  gl = cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'low-power'}); if (!gl) { dead = true; return }
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x) } gl.linkProgram(p); const c = {}; return {p, u: n => c[n] ?? (c[n] = gl.getUniformLocation(p, n))} };
  const float = gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float');
  const im = new Image(); im.src = 'sheet.png'; await im.decode();
  const w = im.width, h = im.height, c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const x2 = c2.getContext('2d', {willReadFrequently: true}); x2.drawImage(im, 0, 0);
  const px = x2.getImageData(0, 0, w, h).data, far = new Float32Array(w * h * 2), split = new Float32Array(w * h * 4); for (let i = 0; i < w * h; i++) { const j = i * 4, q = px[j] << 8 | px[j + 1]; far[i * 2] = q ? Math.exp(q / 65535 * 5) : 90; far[i * 2 + 1] = q ? 1 : 0; /* whole part and remainder kept apart, so distances stay exact */ const c = Math.round(far[i * 2] * 8) / 8; split[j] = c; split[j + 1] = far[i * 2] - c; split[j + 2] = q ? 1 : 0 }
  const show = prog(VS, SHOW), carve = prog(VS, CARVE), fade = prog(VS, FADE), puff = prog(PV, PF), none = gl.createVertexArray();
  const tex = (f, wrap) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); f(); return t };
  const sheet = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, split)), film = tex(() => {});
  const TW = 1440, TH = 900, mk = () => { const t = tex(() => float ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, TW, TH, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return {t, f} };
  let A = mk(), B = mk();
  const N = 1400, P = Array.from({length: N}, () => ({l: 0})), buf = new Float32Array(N * 8), vbo = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16) }
  let nextP = 0, marks = 0, seen = -1, last = 0, fit = [1, 1], off = [0, 0], scale = 1.5, slow = 0, prev = null, ready = false; const strokes = [];
  const bind = (u, t, unit, p) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(u), unit) };
  const size = () => { const W = cv.clientWidth, H = cv.clientHeight, s = Math.min(devicePixelRatio || 1, scale, Math.sqrt(2.6e6 / Math.max(1, W * H))), a = Math.max(2, Math.round(W * s)), d = Math.max(2, Math.round(H * s)); if (cv.width !== a || cv.height !== d) { cv.width = a; cv.height = d }
    /* fills the header the way background-size: cover does */
    const x0 = cut ? TALL[0] : 0, xw = cut ? TALL[1] : 1, asp = ASP * xw, pw = Math.max(W, H * asp), ph = pw / asp; fit = [W / pw * xw, H / ph]; off = [x0 + (1 - W / pw) * .62 * xw, (1 - H / ph) * .42] };
  const ground = (fx, fy) => { const u = off[0] + fx * fit[0], v = off[1] + fy * fit[1], x = Math.floor(u * w), y = Math.floor(v * h); if (x < 0 || y < 0 || x >= w || y >= h) return null; const j = (y * w + x) * 2; if (!far[j + 1]) return null;
    const a = (u * 2 - 1) * CAM.tf, b = -(v * 2 - 1) * CAM.tf / ASP, d = [0, 1, 2].map(i => F[i] + R[i] * a + U[i] * b), l = far[j] / Math.hypot(...d); return d.map(q => q * l) };
  const spray = (p, v, power) => { const sp_ = Math.min(1, Math.hypot(v[0], v[1]) / 9) * power; for (let i = 0; i < 4 + 9 * sp_; i++) { const grain = i % 3 > 0, a = Math.random(), s = (.5 + 2.6 * sp_ * a), th = Math.random() * 6.28;
      P[nextP] = {x: p[0] + (Math.random() - .5) * .3, y: p[1] + (Math.random() - .5) * .3, z: p[2] + .04, vx: v[0] * .16 * a + Math.cos(th) * s * .55, vy: v[1] * .16 * a + Math.sin(th) * s * .55, vz: (grain ? 1.5 : .9) * s + .4, l: 1, t: 0, d: grain ? .7 + .5 * Math.random() : 0.7 + .9 * Math.random(), r: grain ? .014 + .026 * Math.random() ** 3 : .07 + .15 * sp_ * Math.random(), g: grain, a: Math.random(), b: Math.random()}; nextP = (nextP + 1) % N } };
  /* x and y from 0 to 1 across the header, dt in seconds since the last point */
  const touch = (fx, fy, dt, power) => { const g = ground(fx, fy); if (!g) { prev = null; return }
    if (prev && dt < .25 && Math.hypot(g[0] - prev[0], g[1] - prev[1]) < 7) { const v = [(g[0] - prev[0]) / Math.max(.012, dt), (g[1] - prev[1]) / Math.max(.012, dt)], q = Math.hypot(...v), c = q > 14 ? 14 / q : 1; strokes.push([prev, g, power]); const n = Math.min(5, 1 + Math.floor(Math.hypot(g[0] - prev[0], g[1] - prev[1]) / .3)); for (let i = 1; i <= n; i++) { const t = i / n; spray([0, 1, 2].map(j => prev[j] + (g[j] - prev[j]) * t), [v[0] * c, v[1] * c], power) } }
    else if (power > 1) { strokes.push([g, g, 1]); for (let i = 0; i < 4; i++) spray(g, [5, 0], 1) }
    prev = g };
  const draw = dt => { size();
    if (vid.readyState >= 2 && vid.currentTime !== seen) { seen = vid.currentTime; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, film); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, vid); ready = true }
    if (!ready) return; gl.bindVertexArray(none); gl.disable(gl.BLEND);
    if (marks > 0 || strokes.length) { marks -= dt; gl.viewport(0, 0, TW, TH);
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.useProgram(fade.p); bind('uT', A.t, 0, fade); gl.uniform1f(fade.u('uK'), Math.exp(-dt / 4.2)); gl.drawArrays(gl.TRIANGLES, 0, 3); [A, B] = [B, A];
      if (strokes.length) { gl.useProgram(carve.p); bind('uSheet', sheet, 0, carve); gl.uniform2f(carve.u('uSz'), TW, TH); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
        for (const [a, b, p] of strokes.splice(0, 24)) { gl.uniform2f(carve.u('uA'), a[0], a[1]); gl.uniform2f(carve.u('uB'), b[0], b[1]); gl.uniform1f(carve.u('uP'), Math.min(1, p)); gl.drawArrays(gl.TRIANGLES, 0, 3) } gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); marks = 24 } gl.bindFramebuffer(gl.FRAMEBUFFER, null) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(show.p); bind('uVid', film, 0, show); bind('uSheet', sheet, 1, show); bind('uTr', A.t, 2, show); gl.uniform2f(show.u('uRes'), cv.width, cv.height); gl.uniform2fv(show.u('uOff'), off); gl.uniform2fv(show.u('uFit'), fit); gl.uniform2f(show.u('uCut'), cut ? TALL[0] : 0, cut ? TALL[1] : 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    let n = 0; for (const p of P) { if (p.l <= 0) continue; p.t += dt; p.l = 1 - p.t / p.d; if (p.l <= 0) continue; const k = Math.exp(-dt * (p.g ? 1.1 : 2.6)); p.vx = p.vx * k + (p.g ? 0 : .5 * dt); p.vy *= k; p.vz = p.vz * k - (p.g ? 7.5 : .9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const o = n++ * 8, up = Math.min(1, p.t / .07);
      buf[o] = p.x; buf[o + 1] = p.y; buf[o + 2] = p.z; buf[o + 3] = p.g ? p.r : p.r * (1 + 2.4 * p.t) * 2; buf[o + 4] = up * (p.g ? .95 * Math.min(1, p.l * 3) : .40 * p.l * p.l); buf[o + 5] = p.g ? 1 : 0; buf[o + 6] = p.a; buf[o + 7] = p.b }
    if (n) { gl.useProgram(puff.p); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, n * 8)); gl.uniform2f(puff.u('uRes'), cv.width, cv.height); gl.uniform2fv(puff.u('uOff'), off); gl.uniform2fv(puff.u('uFit'), fit); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND) }
    cv.classList.add('on'); return n };
  let live = 0; const tick = now => { raf = 0; const real = now - last; last = now; if (real > 30 && real < 300) { if (++slow > 25 && scale > .6) { scale *= .8; slow = 0 } } else slow = Math.max(0, slow - 1);
    if (vid.currentTime !== seen || live || marks > 0 || strokes.length) live = draw(Math.min(50, real || 16) / 1000); go() };
  go = () => { if (!raf && vis && !dead && !document.hidden && !calm.matches) raf = requestAnimationFrame(tick) };
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] }; let when = 0;
  head.addEventListener('pointermove', e => { if (calm.matches || !ready) return; const dt = (e.timeStamp - when) / 1000; if (dt < .012) return; when = e.timeStamp; touch(...at(e), dt, 1) }, {passive: true});
  head.addEventListener('pointerdown', e => { if (vid.paused) play(); if (calm.matches || !ready || e.target.closest('a,button')) return; when = e.timeStamp; prev = null; touch(...at(e), 1, 1.5) }, {passive: true});
  head.addEventListener('pointerleave', () => { prev = null });
  addEventListener('resize', () => { if (ready) draw(0) });
  cv.addEventListener('webglcontextlost', () => { dead = true; vid.pause(); cv.classList.remove('on') });
  window.RUN = {touch, draw, vid, ground}; /* for checking */
  load();
};
new IntersectionObserver(e => { vis = e[0].isIntersecting; play() }).observe(cv);
document.addEventListener('visibilitychange', () => play());
tall.addEventListener('change', load);
calm.addEventListener('change', () => { if (calm.matches) cv.classList.remove('on'); load(); play() });
const start = () => setup().catch(e => { dead = true; console.warn(e) });
if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
