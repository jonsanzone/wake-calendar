/* Plays the breaking wave at the top of the Surf page and lets the pointer send rings across the water.
   wave.mp4 (or wave.webm) is a seamless loop, drawn from a real 3D wave. sheet.png holds where every pixel sits on that water, in meters,
   so rings wrap up the face and lie flat in the trough. Without WebGL the video simply plays; with Reduce Motion it stays a still picture. */
(() => {
const vid = document.getElementById('wave'), cv = document.getElementById('water');
if (!vid || !cv) return;
const calm = matchMedia('(prefers-reduced-motion:reduce)'), tall = matchMedia('(max-aspect-ratio:4/3)'), head = document.querySelector('header'), MAX = 14;
let vis = true, loaded = false, gl = null, start = () => {};

/* the video: fetched whole, so the loop never stutters */
const load = async () => { if (loaded || calm.matches) return; loaded = true; const src = vid.canPlayType('video/mp4; codecs="avc1.640028"') ? 'wave.mp4' : 'wave.webm';
  try { const r = await fetch(src); if (!r.ok) throw 0; const u = URL.createObjectURL(await r.blob()); vid.onerror = () => { vid.onerror = null; vid.src = src; play() }; vid.src = u } catch (e) { vid.src = src }
  play() };
const play = () => { if (loaded && vis && !document.hidden && !calm.matches) { const p = vid.play(); if (p) p.catch(() => {}) } else vid.pause() };
vid.addEventListener('playing', () => start());
new IntersectionObserver(e => { vis = e[0].isIntersecting; play() }).observe(cv);
document.addEventListener('visibilitychange', play);
calm.addEventListener('change', () => { load(); play(); if (calm.matches) cv.classList.remove('on') });
/* some phones hold video back until the first touch */
addEventListener('pointerdown', () => { if (vid.paused) play() }, {passive: true});
if (document.readyState === 'complete') load(); else addEventListener('load', load);

/* the rings */
const VS = `#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uVid,uSheet;uniform vec2 uRes,uOff,uFit;uniform float uT;uniform vec4 uDrop[${MAX}];out vec4 o;
void main(){
 vec2 uv=uOff+vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes*uFit;
 vec3 sh=texture(uSheet,uv).xyz;vec2 p=sh.xy,dx=dFdx(p),dy=dFdy(p);
 float px=max(length(dx),length(dy)); /* meters in one pixel */
 vec2 sl=vec2(0.);float on=smoothstep(.98,1.,sh.z)*(1.-smoothstep(.10,.30,px));
 if(on>0.)for(int i=0;i<${MAX};i++){vec4 D=uDrop[i];float s=uT-D.z;if(D.w==0.||s<0.||s>4.5)continue;
  vec2 v=p-D.xy;float r=length(v)+1e-4,e=r-s*.62,w=.07+s*.085,k=34./(1.+s*.30);
  float m=exp(-e*e/(w*w))*D.w*exp(-s*.75)/(1.+r*.5)*smoothstep(0.,.12,s)*exp(-px*px*k*k*.12);
  sl+=v/r*cos(e*k)*m;}
 sl*=on;
 /* slope on the water, turned into a shift on the screen */
 float det=dx.x*dy.y-dx.y*dy.x;vec2 q=abs(det)>1e-9?vec2(dy.y*sl.x-dy.x*sl.y,dx.x*sl.y-dx.y*sl.x)/det:vec2(0.);
 q*=.10;float l=length(q),cap=uRes.y*.03;if(l>cap)q*=cap/l;
 vec3 c=texture(uVid,uv+vec2(q.x,-q.y)/uRes*uFit).rgb;
 float up=sl.y+.35*sl.x,white=smoothstep(.55,.85,min(c.r,c.b));
 c*=1.-.42*smoothstep(.02,.75,-up)*(1.-white*.7);
 c+=vec3(.66,.90,.82)*(.24*smoothstep(.03,.5,up)+.45*smoothstep(.35,1.0,up))*(1.-c)*(1.-white);
 o=vec4(c,1.);}`;
const setup = async () => {
  gl = cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'low-power'}); if (!gl) return;
  const make = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x };
  const pr = gl.createProgram(), fs = make(gl.FRAGMENT_SHADER, FS); gl.attachShader(pr, make(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr)); return }
  /* unpack the sheet: two bytes per number, upper half x, lower half distance up the water */
  const im = new Image(); im.src = 'sheet.png'; await im.decode();
  const w = im.width, h = im.height / 2, c2 = document.createElement('canvas'); c2.width = w; c2.height = h * 2; const x2 = c2.getContext('2d', {willReadFrequently: true}); x2.drawImage(im, 0, 0);
  const b = x2.getImageData(0, 0, w, h * 2).data, map = new Float32Array(w * h * 4), val = i => ((b[i] << 8 | b[i + 1]) - 1) / 65534 * 128 - 64;
  for (let i = 0; i < w * h; i++) { const j = i * 4, hit = b[j] | b[j + 1]; map[j] = hit ? val(j) : 0; map[j + 1] = hit ? val(j + w * h * 4) : 0; map[j + 2] = hit ? 1 : 0; map[j + 3] = 1 }
  gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
  const tex = (unit, f) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); f() };
  tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, map)); tex(0, () => {});
  const U = n => gl.getUniformLocation(pr, n), uRes = U('uRes'), uOff = U('uOff'), uFit = U('uFit'), uT = U('uT'), uDrop = U('uDrop'), drops = new Float32Array(MAX * 4); gl.uniform1i(U('uSheet'), 1); gl.uniform1i(U('uVid'), 0);
  let next = 0, t = 10, last = 0, raf = 0, fit = [1, 1], off = [0, 0], scale = 1.5, slow = 0, lastX = -1e3, lastY = -1e3, seen = -1, busy = 0;
  /* same placement as object-fit: cover and object-position in page.css */
  const size = () => { const W = cv.clientWidth, H = cv.clientHeight, s = Math.min(devicePixelRatio || 1, scale, Math.sqrt(2.4e6 / Math.max(1, W * H))), a = Math.max(2, Math.round(W * s)), d = Math.max(2, Math.round(H * s)); if (cv.width !== a || cv.height !== d) { cv.width = a; cv.height = d; gl.viewport(0, 0, a, d) }
    const pw = Math.max(W, H * 16 / 9), ph = pw * 9 / 16, pos = tall.matches ? [.69, .5] : [.70, .38]; fit = [W / pw, H / ph]; off = [-(W - pw) * pos[0] / pw, -(H - ph) * pos[1] / ph] };
  const drop = (fx, fy, power) => { const x = Math.floor((off[0] + fx * fit[0]) * w), y = Math.floor((off[1] + fy * fit[1]) * h); if (x < 0 || y < 0 || x >= w || y >= h) return; const j = (y * w + x) * 4; if (!map[j + 2]) return; drops.set([map[j], map[j + 1], t, power], next * 4); next = (next + 1) % MAX; busy = t + 4.6 };
  const draw = () => { size(); if (vid.readyState >= 2 && vid.currentTime !== seen) { seen = vid.currentTime; gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, vid) }
    gl.uniform2f(uRes, cv.width, cv.height); gl.uniform2fv(uOff, off); gl.uniform2fv(uFit, fit); gl.uniform1f(uT, t); gl.uniform4fv(uDrop, drops); gl.drawArrays(gl.TRIANGLES, 0, 3) };
  const tick = now => { raf = 0; const real = now - last; last = now; t += Math.min(50, real || 16) / 1000;
    if (real > 30 && real < 300) { if (++slow > 25 && scale > .6) { scale *= .8; slow = 0 } } else slow = Math.max(0, slow - 1);
    if (t < busy || vid.currentTime !== seen) { draw(); cv.classList.add('on') } go() };
  const go = () => { if (!raf && gl && vis && !document.hidden && !calm.matches && !vid.paused) raf = requestAnimationFrame(tick) };
  start = go; if (!vid.paused) go();
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] };
  head.addEventListener('pointermove', e => { if (calm.matches || Math.hypot(e.clientX - lastX, e.clientY - lastY) < 48) return; lastX = e.clientX; lastY = e.clientY; drop(...at(e), .9) }, {passive: true});
  head.addEventListener('pointerdown', e => { if (!calm.matches) drop(...at(e), 1.8) }, {passive: true});
  addEventListener('resize', () => { if (cv.classList.contains('on')) draw() });
  cv.addEventListener('webglcontextlost', () => { gl = null; cv.classList.remove('on') });
  window.WAVE = {drop, draw, step: s => { t += s }}; /* for checking */
};
setup().catch(() => {});
})();
