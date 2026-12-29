/* Brings the bowl picture at the top of the Skate page to life. The concrete stays the concrete: the sun moves, and its shadow slides around the bowl.
   Left alone, the sun circles slowly. The pointer (or a finger) takes hold of it: the sun stands wherever you point.
   The bowl is drawn from the same shape and camera as hero.jpg. Three pictures help:
   sun-sky.jpg = the concrete lit by the sky alone, sun-grain.jpg = how rough it is, sun-bounce.jpg = light bouncing inside the bowl for 7 x 7 sun positions. */
(() => {
const cv = document.getElementById('sun'), gl = cv && cv.getContext('webgl2', {alpha: false, antialias: true, powerPreference: 'low-power'});
if (!gl) return;
const VP = [1.0862966, -.6007106, -.1432951, 2.6111755, .8377821, 1.0342990, 1.7248704, 5.5427103, .5252206, .6484205, -.5511572, 13.7228804, .5251996, .6483945, -.5511352, 13.9223261], EYE = [-7.2, -10.2, 6.4];
const DEPTH = 2.9, ROUND = 2.35, PIPE = .055, RATIO = 16 / 9;
const edge = t => 7.2 + 1.5 * Math.cos(2 * t + .3) + .75 * Math.sin(3 * t);
const VS = `#version 300 es
layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in float k;uniform mat4 uVP;uniform vec4 uCrop;out vec3 vP,vN;flat out float vK;
void main(){vP=a;vN=n;vK=k;vec4 c=uVP*vec4(a,1.);c.xy=c.xy*uCrop.xy+uCrop.zw*c.w;gl_Position=c;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler3D;
in vec3 vP,vN;flat in float vK;uniform vec3 uL,uEye,uTint;uniform vec2 uRes,uAt;uniform vec4 uCrop;uniform sampler2D uSky,uGrain,uBounce;uniform sampler3D uFilm;out vec4 o;
/* distance to the edge of the bowl (below zero inside) and the direction pointing out of it */
vec3 rim(vec2 p){float r=length(p)+1e-5,t=atan(p.y,p.x),e=7.2+1.5*cos(2.*t+.3)+.75*sin(3.*t),d=-3.*sin(2.*t+.3)+2.25*cos(3.*t),s=d/max(r,3.5);vec2 u=p/r,g=u-vec2(-u.y,u.x)*s;float l=length(g);return vec3((r-e)/l,g/l);}
/* the curve of the wall: how far it has come in at this depth */
float inset(float z){float s=clamp((-z-${DEPTH - ROUND})/${ROUND},0.,1.);return ${ROUND}*(1.-sqrt(max(0.,1.-s*s)));}
/* how much of the sun's disc gets past the steel edge */
float pipe(vec3 q,float far){vec3 e=rim(q.xy);float ln=dot(uL.xy,e.yz),l=length(vec2(ln,uL.z));float d=(-e.x*uL.z+(.015-q.z)*ln)/l;float w=.0045*far+fwidth(d)*.6+.002;return smoothstep(-w,w,d-${PIPE});}
float sunlight(){
 if(vK<.5){float far=-vP.z/uL.z;vec3 q=vP+uL*far;float v=pipe(q,far);
  for(int i=1;i<9;i++){float s=float(i)/9.;vec3 p=vP+uL*far*s;float w=.0045*far*s+.02;v=min(v,smoothstep(-w,w,-rim(p.xy).x-inset(p.z)+.03));}return v;}
 if(vK<1.5){vec3 e=rim(vP.xy);float ln=dot(uL.xy,e.yz);if(ln>=0.)return 1.;float l=length(vec2(ln,uL.z)),d=abs(e.x*uL.z+.015*ln)/l,w=fwidth(d)*.6+.003;return smoothstep(-w,w,d-${PIPE});}
 return 1.;}
vec3 cell(vec2 c,vec2 uv){vec2 q=clamp(uv*vec2(320.,180.),vec2(.5),vec2(319.5,179.5))+c*vec2(320.,184.);vec3 b=texture(uBounce,q/vec2(2240.,1288.)).rgb;return b*b*.6;}
void main(){
 vec2 ndc=gl_FragCoord.xy/uRes*2.-1.;ndc=(ndc-uCrop.zw)/uCrop.xy;vec2 uv=vec2(ndc.x*.5+.5,.5-ndc.y*.5);
 vec3 sky=texture(uSky,uv).rgb;sky*=sky*.5;
 vec3 grain=(texture(uGrain,uv).rgb-128./255.)*.8;
 vec3 g=normalize(vN),v=normalize(uEye-vP),n=vK>1.5?g:normalize(g+grain),h=normalize(uL+v);
 float nl=dot(n,uL),nv=max(dot(n,v),.02),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
 vec3 alb=vK<.5?vec3(.36,.355,.345):vec3(.40,.395,.385);if(vK<.5)alb*=1.+.22*(1.-smoothstep(.012,.012+fwidth(vP.z)*1.2,abs(vP.z+.55))); /* the seam under the edge */
 float ro=vK<.5?.62:vK<1.5?.7:.22;
 float vis=nl>0.?sunlight()*smoothstep(-.02,.06,dot(g,uL)):0.;
 float a2=ro*ro*ro*ro,D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)),l=max(nl,0.);
 float G=.5/(l*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(l*l*(1.-a2)+a2)+1e-5);
 vec3 F0=vK>1.5?vec3(.75):vec3(.04),F=F0+(1.-F0)*pow(1.-vh,5.);
 vec3 c=sky+uTint*5.4*l*vis*((vK>1.5?vec3(0.):alb/3.14159*(1.-F.x))+F*D*G);
 if(vK<.5||vK>1.5){vec2 i=clamp(floor(uAt),0.,5.),f=clamp(uAt-i,0.,1.);vec3 b=mix(mix(cell(i,uv),cell(i+vec2(1,0),uv),f.x),mix(cell(i+vec2(0,1),uv),cell(i+vec2(1,1),uv),f.x),f.y);c+=b*uTint*(vK>1.5?.6:1.);}
 vec3 x=(log2(max(c,vec3(1e-5)))+9.)/13.;x=clamp(x,0.,1.);c=texture(uFilm,x*(31./32.)+.5/32.).rgb;
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`;
const make = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x };
const pr = gl.createProgram(); gl.attachShader(pr, make(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr) + gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join('')); return }
gl.useProgram(pr); const U = n => gl.getUniformLocation(pr, n);

/* ---------- the bowl, the deck around it and the steel edge, as one mesh ---------- */
const V = [], I = [], TAU = Math.PI * 2;
const sheet = (rows, cols, kind, at, turn) => { const P = [], b = V.length / 7, q = (i, j) => P[((i + rows) % rows) * cols + Math.max(0, Math.min(cols - 1, j))];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) P.push(at(i, j));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const p = q(i, j); let n = turn && turn(i, j, p); if (!n) { const a = q(i + 1, j).map((c, k) => c - q(i - 1, j)[k]), d = q(i, j + 1).map((c, k) => c - q(i, j - 1)[k]); n = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]]; const l = Math.hypot(...n) || 1; n = n.map(c => c / l) }
    V.push(...p, ...n, kind); if (j < cols - 1) { const u = b + i * cols + j, w = b + ((i + 1) % rows) * cols + j; I.push(u, w, w + 1, u, w + 1, u + 1) } } };
{ const N = 900, E = [...Array(N)].map((_, i) => { const t = i / N * TAU, r = edge(t); return [r * Math.cos(t), r * Math.sin(t)] });
  const IN = E.map((_, i) => { const a = E[(i + N - 1) % N], b = E[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] });
  const prof = []; for (let i = 0; i < 6; i++) prof.push([0, -(DEPTH - ROUND) * i / 6, 0]); for (let i = 0; i <= 60; i++) { const q = i / 60 * Math.PI / 2; prof.push([ROUND * (1 - Math.cos(q)), -(DEPTH - ROUND) - ROUND * Math.sin(q), q]) }
  sheet(N, prof.length + 14, 0, (i, j) => { const w = prof[Math.min(j, prof.length - 1)], x = E[i][0] + IN[i][0] * w[0], y = E[i][1] + IN[i][1] * w[0]; if (j < prof.length) return [x, y, w[1]]; const t = (j - prof.length + 1) / 14; return [x * (1 - t), y * (1 - t), -DEPTH - .12 * t] },
    (i, j) => { const q = j < prof.length ? prof[j][2] : Math.PI / 2, c = Math.cos(q); return [IN[i][0] * c, IN[i][1] * c, Math.sin(q)] });
  sheet(N, 24, 1, (i, j) => { const k = 1 + (j / 23) ** 2 * 40 / 7.2; return [E[i][0] * k, E[i][1] * k, 0] }, () => [0, 0, 1]);
  sheet(N, 15, 2, (i, j) => { const a = j / 14 * TAU, c = Math.cos(a) * PIPE; return [E[i][0] + IN[i][0] * c, E[i][1] + IN[i][1] * c, .015 + Math.sin(a) * PIPE] }, (i, j) => { const a = j / 14 * TAU; return [IN[i][0] * Math.cos(a), IN[i][1] * Math.cos(a), Math.sin(a)] }) }
gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW);
[[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([l, n, at]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, at) });
gl.enable(gl.DEPTH_TEST); gl.uniformMatrix4fv(U('uVP'), true, VP); gl.uniform3fv(U('uEye'), EYE); ['uSky', 'uGrain', 'uBounce', 'uFilm'].forEach((n, i) => gl.uniform1i(U(n), i));
const uL = U('uL'), uAt = U('uAt'), uRes = U('uRes'), uCrop = U('uCrop'), uTint = U('uTint');

/* ---------- where the sun stands: a point on a disc seen from above, 0,0 is straight overhead ---------- */
const HOME = [.726, -.436], FAR = .85, RIGHT = [.779, -.627], AWAY = [.627, .779], LAP = 96; /* seconds for one slow lap */
const calm = matchMedia('(prefers-reduced-motion:reduce)'), head = cv.parentNode;
let sun = HOME.slice(), aim = HOME.slice(), held = -1e9, last = 0, raf = 0, vis = true, ready = false, scale = 2, slow = 0;
const size = () => { const w = cv.clientWidth, h = cv.clientHeight, s = Math.min(devicePixelRatio || 1, scale, Math.sqrt(4e6 / Math.max(1, w * h))), W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
  /* fill the box like background-size: cover */ const r = w / h, x = Math.max(1, RATIO / r), y = Math.max(1, r / RATIO), f = parseFloat(getComputedStyle(cv).getPropertyValue('--focus')) || .5; crop = [x, y, (x - 1) * (1 - 2 * f), 0] };
let crop = [1, 1, 0, 0];
const draw = () => { size(); gl.viewport(0, 0, cv.width, cv.height); const r2 = sun[0] ** 2 + sun[1] ** 2, z = Math.sqrt(1 - r2), low = Math.max(0, (r2 - .45) / .28);
  gl.uniform3f(uL, sun[0], sun[1], z); gl.uniform2f(uAt, sun[0] / .28 + 3, sun[1] / .28 + 3); gl.uniform2f(uRes, cv.width, cv.height); gl.uniform4fv(uCrop, crop); gl.uniform3f(uTint, 1, .965 - .015 * low, .91 - .04 * low); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_INT, 0) };
const tick = now => { raf = 0; const real = now - last, dt = Math.min(60, real || 16) / 1000; last = now;
  if (now - held > 2500) { const a = Math.atan2(aim[1], aim[0]) + dt * TAU / LAP, r = Math.hypot(...aim), q = r + (.80 - r) * (1 - Math.exp(-dt / 3)); aim = [Math.cos(a) * q, Math.sin(a) * q] }
  const k = 1 - Math.exp(-dt / .28); sun = sun.map((c, i) => c + (aim[i] - c) * k);
  if (real > 30 && real < 300) { if (++slow > 25 && scale > .8) { scale *= .8; slow = 0 } } else slow = Math.max(0, slow - 1);
  draw(); go() };
const go = () => { if (!raf && ready && vis && !document.hidden && !calm.matches) raf = requestAnimationFrame(tick) };
const point = e => { if (calm.matches) return; const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - .5) * 2, y = (.42 - (e.clientY - r.top) / r.height) * 2, X = Math.max(-1, Math.min(1, x)), Y = Math.max(-1, Math.min(1, y)); let p = [0, 1].map(i => RIGHT[i] * X * .95 + AWAY[i] * Y * .95); const l = Math.hypot(...p); if (l > FAR) p = p.map(c => c * FAR / l); aim = p; held = performance.now() };
head.addEventListener('pointermove', point, {passive: true}); head.addEventListener('pointerdown', point, {passive: true});
new IntersectionObserver(e => { vis = e[0].isIntersecting; last = performance.now(); go() }).observe(cv);
document.addEventListener('visibilitychange', () => { last = performance.now(); go() }); calm.addEventListener('change', go); addEventListener('resize', () => { if (ready) draw() });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; cv.classList.remove('on') });

/* ---------- the pictures ---------- */
const load = src => new Promise((ok, no) => { const p = new Image(); p.onload = () => ok(p); p.onerror = no; p.src = src });
const flat = (slot, p, mip) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, p); if (mip) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v) };
/* sun-film.png holds the same film look the picture was developed with: 32 squares of 32 x 32 */
const film = p => { const c = document.createElement('canvas'); c.width = 1024; c.height = 32; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(p, 0, 0); const d = x.getImageData(0, 0, 1024, 32).data, o = new Uint8Array(32 ** 3 * 4); for (let b = 0; b < 32; b++) for (let g = 0; g < 32; g++) for (let r = 0; r < 32; r++) { const s = ((31 - g) * 1024 + b * 32 + r) * 4, t = ((b * 32 + g) * 32 + r) * 4; for (let i = 0; i < 4; i++) o[t + i] = d[s + i] }
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 32, 32, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, o); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE) };
Promise.all(['sun-sky.jpg', 'sun-grain.jpg', 'sun-bounce.jpg', 'sun-film.png'].map(load)).then(([a, b, c, d]) => { flat(0, a, true); flat(1, b, true); flat(2, c); film(d); ready = true; draw(); cv.classList.add('on'); last = performance.now(); go() }).catch(() => {});
window.SUN_AT = (x, y) => { cancelAnimationFrame(raf); raf = 1; sun = [x, y]; draw() }; /* for checking one moment */
})();
