/* Makes the snow picture at the top of the Snow page live. The picture stays the picture: wind carries powder low across the slope and off the ridge,
   and the pointer carves a track in it that the wind slowly fills back in. With no pointer, a line carves itself now and then. */
(() => {
const cv = document.getElementById('snow'), gl = cv && cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'low-power'});
if (!gl) return;
const PW = 1600, PH = 900, FOCUS = [.5, .40]; /* the picture's size, and the part that stays in view (same as page.css) */
const HOLD = 3.5, FILL = 11; /* seconds a track stays sharp, then seconds the wind needs to fill it */
/* height of the ridge, every 50 px across the picture */
const RIDGE = [115, 119, 120, 116, 105, 97, 90, 86, 85, 90, 99, 100, 93, 88, 85, 79, 67, 57, 46, 37, 35, 42, 83, 133, 164, 182, 185, 194, 203, 217, 226, 232, 238];
const COMMON = `#version 300 es
precision highp float;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.3)*.29+vn(p*4.3+1.7)*.16;}
`;
const QUAD = `#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`;
const VIEW = COMMON + `uniform sampler2D uPic,uCut;uniform vec2 uRes,uOff,uFit;uniform float uT,uRidge[33];out vec4 o;
float ridge(float x){float f=clamp(x,0.,.9999)*32.;int i=int(f);return mix(uRidge[i],uRidge[i+1],smoothstep(0.,1.,fract(f)))/${PH}.;}
float cut(vec2 p){vec4 k=texture(uCut,p);float rag=(fb(p*vec2(70.,110.))-.5)*.75,left=clamp(k.r-(1.-k.b)*1.18+rag*(1.-k.b)*smoothstep(0.,.25,k.b),0.,1.);return -left+k.g*.42*k.b;}
void main(){
 vec2 uv=uOff+vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes*uFit;
 vec3 c=texture(uPic,uv).rgb;float rd=ridge(uv.x),on=smoothstep(rd,rd+.012,uv.y),y=.5*(uv.y-.083+sqrt((uv.y-.083)*(uv.y-.083)+.006)); /* never quite reaches the horizon */
 vec3 around=textureLod(uPic,uv,6.).rgb;float day=smoothstep(.56,.78,around.r); /* sunlit snow, or snow in shadow */
 /* tracks: light comes from the right, as it does in the picture */
 float w=.118*y*float(${PH})/float(${PW}),h=cut(uv);vec2 e=vec2(max(w*.10,.0011),0.);
 float sx=(cut(uv+e)-cut(uv-e))/(2.*e.x)*w,sy=(cut(uv+e.yx*1.2)-cut(uv-e.yx*1.2))/(2.4*e.x)*w*.5,lit=-sx*.75+sy*.35;
 float in_=clamp(-h,0.,1.);
 c=mix(c,mix(vec3(.50,.60,.71),vec3(.655,.735,.81),day),in_*.80*on);
 c=mix(c,mix(vec3(.70,.78,.86),vec3(.915,.925,.93),day),smoothstep(.10,1.5,lit)*.95*on);
 c=mix(c,mix(vec3(.42,.53,.66),vec3(.555,.655,.76),day),smoothstep(.10,1.7,-lit)*.85*on);
 /* where this pixel lies on the slope */
 float z=.30/y;vec2 g=vec2((uv.x-.5)*1.78*z,z);
 float gust=smoothstep(.30,.72,fb(vec2(g.x*.42-uT*.40,g.y*.55+uT*.05)));
 vec2 q=vec2(g.x-uT*1.05,g.y);
 q.y+=(vn(vec2(q.x*1.6,g.y*1.2+uT*.1))-.5)*.34+(vn(vec2(q.x*4.4+3.,g.y*3.-uT*.2))-.5)*.10; /* the streams snake */
 float px=z*z/.30*uFit.y/uRes.y,near=smoothstep(.02,.25,y);
 float st=smoothstep(.50,.86,fb(vec2(q.x*1.15,q.y*11.))+.05)*.75+smoothstep(.55,.9,fb(vec2(q.x*2.6+uT*-.5,q.y*30.)))*.6*exp(-px*px*900.);
 float veil=smoothstep(.35,.85,fb(vec2(q.x*.7+5.,q.y*2.6)));
 float pw=(st*(.16+.92*gust)+veil*gust*.24)*on*smoothstep(1.02,.55,uv.y*.55+.0*near);
 vec3 snow=mix(vec3(.735,.815,.895),vec3(.965,.972,.98),day);
 c*=1.-.10*smoothstep(.2,.7,st*gust)*day*on*(1.-smoothstep(.0,.5,veil)); /* thin shade between the streams */
 c=mix(c,snow,clamp(pw*.74,0.,.86));
 /* powder lifting off the ridge into the sky */
 float up=(rd-uv.y),sky=1.-on;
 float lift=fb(vec2(uv.x*7.-uT*.55,uT*.12)),low=exp(-max(up,0.)/(.006+.030*lift*lift))*(.25+.75*smoothstep(.35,.7,lift))*fb(vec2(uv.x*34.-uT*2.4,uv.y*60.+uT*.3));
 float u=uv.x-.625,cy=.036+u*.055+.012*sin(u*17.-uT*.8)*u*4.,th=.010+.13*max(u,0.),pl=exp(-pow((uv.y-cy)/th,2.))*smoothstep(-.02,.05,u)*exp(-max(u,0.)*5.2)*smoothstep(.30,.72,fb(vec2(u*13.-uT*1.15,(uv.y-cy)/th*1.3+uT*.17)))*(.45+.75*smoothstep(.3,.65,vn(vec2(uT*.33,2.))));
 c=mix(c,vec3(.93,.95,.97),clamp((low*.95+pl*.95)*sky+pl*.35*on,0.,.9));
 c+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.010;
 o=vec4(c,1.);}`;
/* tracks seen as a picture of their own: r how deep, g the raised edge, b how fresh */
const CUTV = `#version 300 es
layout(location=0) in vec4 a;out float u,f;void main(){u=a.z;f=a.w;gl_Position=vec4(a.x*2.-1.,a.y*2.-1.,0.,1.);}`;
const CUTF = `#version 300 es
precision highp float;in float u,f;out vec4 o;void main(){float a=abs(u)*1.75;o=vec4(1.-smoothstep(.55,1.05,a),smoothstep(.85,1.12,a)*(1.-smoothstep(1.18,1.75,a)),f*(1.-smoothstep(1.6,1.75,a)),1.);}`;
/* flying grains and puffs */
const BITV = `#version 300 es
layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec2 uOff,uFit;out vec2 q;out float al;void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;q=c;al=b.w;float l=length(a.zw)+1e-6;vec2 d=a.zw/l,n=vec2(-d.y,d.x);vec2 p=a.xy+d*c.x*(b.x+l)+n*c.y*b.x;p=(p/vec2(${PW}.,${PH}.)-uOff)/uFit;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
const BITF = `#version 300 es
precision highp float;in vec2 q;in float al;out vec4 o;void main(){float r=dot(q,q);if(r>1.)discard;o=vec4(.975,.98,.99,al*(1.-r));}`;
const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x) } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p), gl.getAttachedShaders(p).map(x => gl.getShaderInfoLog(x)).join()); return null } return {p, u: n => gl.getUniformLocation(p, n)} };
const pv = prog(QUAD, VIEW), pc = prog(CUTV, CUTF), pb = prog(BITV, BITF); if (!pv || !pc || !pb) return;
const U = {}; for (const n of ['uRes', 'uOff', 'uFit', 'uT', 'uRidge', 'uPic', 'uCut']) U[n] = pv.u(n); const bo = pb.u('uOff'), bf = pb.u('uFit');
const small = Math.min(innerWidth, innerHeight) < 700, CW = small ? 1024 : 1600, CH = CW * PH / PW;
const cutT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, cutT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, CW, CH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
const cutF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, cutF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cutT, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
const none = gl.createVertexArray(), va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
const GR = small ? 260 : 620, PUFF = 420, bits = new Float32Array((GR + PUFF) * 8), ba = gl.createVertexArray(), bb = gl.createBuffer(); gl.bindVertexArray(ba); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, bits.byteLength, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1) }

const calm = matchMedia('(prefers-reduced-motion:reduce)'), head = cv.parentNode, {min, max, sin, cos, PI, exp, hypot, random} = Math, clamp = (v, a, b) => max(a, min(b, v));
let t = 40, last = 0, raf = 0, vis = true, ready = false, fit = [1, 1], off = [0, 0], scale = 1.5, slow = 0, lines = [], pen = null, still = 0, auto = null, wait = 1.2, turn = 0;
const ridgeAt = x => { const f = clamp(x / PW, 0, .9999) * 32, i = f | 0; return RIDGE[i] + (RIDGE[i + 1] - RIDGE[i]) * (f - i) }, wide = y => max(3, .118 * (y - 75));
const size = () => { const w = cv.clientWidth, h = cv.clientHeight, s = min(devicePixelRatio || 1, scale, Math.sqrt(2.4e6 / max(1, w * h))), W = max(2, Math.round(w * s)), H = max(2, Math.round(h * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
  const r = w / h, R = PW / PH; fit = r > R ? [1, R / r] : [r / R, 1]; off = [(1 - fit[0]) * FOCUS[0], (1 - fit[1]) * FOCUS[1]] };

/* ---------- carving ---------- */
const puffs = []; let pn = 0;
const puff = (x, y, dx, dy, n) => { const w = wide(y); for (let i = 0; i < n; i++) { const big = random() < .3; puffs[pn] = {x: x + (random() - .5) * w * .8, y: y - random() * w * .1, vx: w * (.25 + random() * 1.1) + dx * .10, vy: -w * (.25 + random() * .95) + dy * .05, w, born: t, life: .7 + random() * 1.3, r: big ? w * (.07 + random() * .12) : w * (.010 + random() * .016) + .5, a: big ? .16 + random() * .12 : .9, big}; pn = (pn + 1) % PUFF } };
/* p is in picture pixels. Points are pulled toward the pointer, so the line turns smoothly like a board would */
const carve = (L, x, y) => { if (y < ridgeAt(x) + 8) { L.end = true; return } const p = L.pts, q = p[p.length - 1]; if (!q) { p.push({x, y, t}); return } const d = hypot(x - q.x, y - q.y), step = max(2.2, wide(y) * .09); if (d < step) return; const n = Math.ceil(d / step); for (let i = 1; i <= n; i++) p.push({x: q.x + (x - q.x) * i / n, y: q.y + (y - q.y) * i / n, t}); if (random() < d / wide(y) * 1.6) puff(x, y, x - q.x, y - q.y, min(9, 2 + d / 7 | 0)) };
const track = () => { const L = {pts: []}; lines.push(L); return L };
const mesh = () => { const v = []; for (const L of lines) { const p = L.pts, n = p.length; if (n < 4) continue; let first = true; const at = (i, k) => { let s = 0, c = 0; for (let j = max(0, i - 5); j <= min(n - 1, i + 5); j++) { s += p[j][k]; c++ } return s / c }, X = p.map((_, i) => at(i, 'x')), Y = p.map((_, i) => at(i, 'y'));
    for (let i = 0; i < n; i++) { const a = max(0, i - 2), b = min(n - 1, i + 2), dx = X[b] - X[a], dy = (Y[b] - Y[a]) / .42, l = hypot(dx, dy) || 1, tip = min(1, (i + .3) / 7, (n - 1 - i + .3) / 5), w = wide(Y[i]) * .5 * 1.75 * (.35 + .65 * tip), nx = -dy / l * w, ny = dx / l * w * .42, f = 1 - clamp((t - p[i].t - HOLD) / FILL, 0, 1), q = [[X[i] + nx, Y[i] + ny, 1, f], [X[i] - nx, Y[i] - ny, -1, f]].map(r => [r[0] / PW, r[1] / PH, r[2], r[3]]); if (first) { if (v.length) v.push(...v.slice(-4), ...q[0]); first = false } v.push(...q[0], ...q[1]) } } return new Float32Array(v) };
const age = () => { for (const L of lines) while (L.pts.length && t - L.pts[0].t > HOLD + FILL) L.pts.shift(); lines = lines.filter(L => L.pts.length || L === pen || L === auto?.L) };
/* a line that carves itself down the open slope on the left */
const PHONE = {x0: 625, y0: 104, x1: 690, y1: 330, a: 1.2, n: 2.4}, ROUTES = [{x0: 470, y0: 98, x1: 640, y1: 392, a: 1.9, n: 3.4}, {x0: 240, y0: 124, x1: 470, y1: 372, a: 2, n: 3}, {x0: 1330, y0: 200, x1: 1330, y1: 620, a: 1.6, n: 3}];
const self = dt => { if (!auto) { if ((wait -= dt) > 0) return; auto = {r: cv.clientWidth < 700 ? PHONE : ROUTES[turn++ % 3], v: 0, L: track()} } const r = auto.r; auto.v += dt / 5.2; const v = auto.v, k = v * v * .35 + v * .65, y = r.y0 + (r.y1 - r.y0) * k, w = wide(y), x = r.x0 + (r.x1 - r.x0) * k + sin(Math.pow(v, .85) * r.n * PI * 2) * w * r.a * min(1, v * 5); if (y > ridgeAt(x) + 9) carve(auto.L, x, y); if (v >= 1) { auto = null; wait = 7 } };

/* ---------- grains ---------- */
const seed = Array.from({length: GR}, () => [random(), random(), random(), random(), random()]);
function grains() { let k = 0; const put = (x, y, dx, dy, r, a) => { bits.set([x, y, dx, dy, r, 0, 0, a], k * 8); k++ };
  for (const s of seed) { const y0 = 130 + Math.pow(s[1], 1.5) * 800, w = wide(y0), sp = w * (2.0 + s[2] * 2.6), gust = .35 + .65 * (.5 + .5 * sin(t * .5 + s[1] * 5 + sin(t * .23) * 2)), x = ((s[0] * 2000 + t * sp) % 2000) - 200, hop = Math.abs(sin(x / w * (.8 + s[3]) + s[4] * 9)), y = y0 - hop * w * (.05 + .35 * s[3] * s[3]); if (y < ridgeAt(x) - 6) continue; put(x, y, sp * .010, cos(x / w * (.8 + s[3]) + s[4] * 9) * -w * .01, w * (.005 + .008 * s[4]) + .22, (.25 + .75 * s[4]) * gust * .85) }
  for (const p of puffs) { const a = t - p.born; if (a > p.life || a < 0) continue; const f = a / p.life, d = (1 - exp(-2.2 * a)) / 2.2, wd = p.w * 1.5 * a * a * .8, x = p.x + p.vx * d + wd, y = p.y + p.vy * d + p.w * .55 * a * a * (p.big ? .35 : 1); put(x, y, p.big ? 0 : (p.vx * .02 + p.w * .02), 0, p.big ? p.r * (1 + 2.6 * f) : p.r, p.a * (1 - f) * min(1, a * 12)) }
  return k }

/* ---------- each frame ---------- */
function draw() { size(); age(); const v = mesh();
  gl.bindFramebuffer(gl.FRAMEBUFFER, cutF); gl.viewport(0, 0, CW, CH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (v.length) { gl.useProgram(pc.p); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, v.length / 4); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND) }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(pv.p); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cutT); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.uPic, 0); gl.uniform1i(U.uCut, 1); gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2fv(U.uOff, off); gl.uniform2fv(U.uFit, fit); gl.uniform1f(U.uT, t); gl.uniform1fv(U.uRidge, RIDGE); gl.bindTexture(gl.TEXTURE_2D, picT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const n = grains(); gl.useProgram(pb.p); gl.uniform2fv(bo, off); gl.uniform2fv(bf, fit); gl.bindVertexArray(ba); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bits.subarray(0, n * 8)); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND) }
let want = null;
const step = dt => { t += dt; if (want) { if (!pen) { pen = track(); pen.x = want[0]; pen.y = want[1] } const k = 1 - exp(-dt * 11); pen.x += (want[0] - pen.x) * k; pen.y += (want[1] - pen.y) * k; carve(pen, pen.x, pen.y); if (pen.end || (still += dt) > .8) { pen = null; want = null } wait = max(wait, 5) } if (!want || auto) self(dt) };
const tick = now => { raf = 0; const real = now - last; last = now; step(min(50, real || 16) / 1000);
  if (real > 28 && real < 300) { if (++slow > 25 && scale > .6) { scale *= .8; slow = 0 } } else slow = max(0, slow - 1);
  draw(); go() };
const go = () => { if (!raf && ready && vis && !document.hidden && !calm.matches) raf = requestAnimationFrame(tick) };
const toPic = e => { const r = cv.getBoundingClientRect(); return [(off[0] + (e.clientX - r.left) / r.width * fit[0]) * PW, (off[1] + (e.clientY - r.top) / r.height * fit[1]) * PH] };
head.addEventListener('pointermove', e => { if (calm.matches) return; want = toPic(e); still = 0 }, {passive: true});
for (const k of ['pointerleave', 'pointercancel']) head.addEventListener(k, () => { want = null; pen = null });
head.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { want = null; pen = null } });
head.addEventListener('pointerdown', e => { if (calm.matches) return; const p = toPic(e); if (p[1] > ridgeAt(p[0]) + 8) puff(p[0], p[1], 0, 0, 26) }, {passive: true});
let picT = null; const pic = new Image(); pic.onload = () => { picT = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); ready = true; if (calm.matches) return; draw(); cv.classList.add('on'); last = performance.now(); go() }; pic.src = 'hero.jpg';
new IntersectionObserver(e => { vis = e[0].isIntersecting; last = performance.now(); go() }).observe(cv);
document.addEventListener('visibilitychange', () => { last = performance.now(); go() }); calm.addEventListener('change', () => { cv.classList.toggle('on', !calm.matches && ready); go() });
addEventListener('resize', () => { if (ready && !calm.matches) draw() });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; cv.classList.remove('on') });
/* for checking one moment: runs s seconds at once, following a list of screen points [second, x, y] */
window.SNOW_AT = (s, path = []) => { cancelAnimationFrame(raf); raf = 1; size(); for (let i = 0; i < s * 60; i++) { const n = i / 60, k = path.findIndex(p => p[0] > n); if (k > 0) { const a = path[k - 1], b = path[k], f = (n - a[0]) / (b[0] - a[0]); want = toPic({clientX: a[1] + (b[1] - a[1]) * f, clientY: a[2] + (b[2] - a[2]) * f}); still = 0 } step(1 / 60) } draw() };
})();
