/* Makes the water picture at the top of the Wake page move. The picture stays the picture: every pixel is placed on a flat lake seen in perspective,
   swells lift it, small ripples bend the light in it, and rings spread where a drop lands or the pointer passes. */
(() => {
const cv = document.getElementById('water'), gl = cv && cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'low-power'});
if (!gl) return;
const FOCUS = [.5, .78], RATIO = 3, MAX = 12; /* which part of the picture stays in view, its width / height, rings at once */
const VS = `#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uPic;uniform vec2 uRes,uOff,uFit;uniform float uT;uniform vec4 uDrop[${MAX}];out vec4 o;
const float HZ=.485;
/* one travelling wave: height and slope. Long waves run faster than short ones, as on a real lake */
vec3 wave(vec2 p,vec2 d,float k,float a,float ph){float f=dot(p,d)*k-sqrt(k*1.4)*uT+ph,s=sin(f),c=cos(f);return vec3(s,d*k*c)*a;}
void main(){
 vec2 uv=uOff+vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes*uFit;
 float y=max(uv.y-HZ,0.);
 vec3 pic=texture(uPic,uv).rgb;
 if(y<=0.){o=vec4(pic,1.);return;}
 /* where this pixel lies on the lake */
 float z=.30/(y+.012);vec2 p=vec2((uv.x-.5)*3.*z,z);
 float px=z*z/.30*uFit.y/uRes.y; /* how much lake one pixel covers, so far ripples fade instead of flickering */
 #define F(k) exp(-px*px*(k)*(k)*.12)
 vec3 sw=wave(p,vec2(.21,-.98),2.1,.030,0.)+wave(p,vec2(-.52,-.85),3.4,.019,1.7)+wave(p,vec2(.71,-.70),5.2,.011,4.1);
 vec3 rp=vec3(0.);
 vec2 q=p+.10*vec2(sin(p.y*1.7+uT*.21),sin(p.x*1.3-uT*.17))+.035*vec2(sin(p.y*5.3+p.x*2.1-uT*.3),sin(p.x*6.1-p.y*1.9+uT*.24))+.012*vec2(sin(p.y*14.7-p.x*5.),sin(p.x*17.3+p.y*4.));
 rp+=wave(q,vec2(.34,-.94),11.,.0066,.6)*F(11.);rp+=wave(q,vec2(-.63,-.78),16.,.0052,2.2)*F(16.);rp+=wave(q,vec2(.86,-.51),23.,.0038,5.3)*F(23.);rp+=wave(q,vec2(-.12,-.99),33.,.0027,3.9)*F(33.);rp+=wave(q,vec2(-.90,-.44),47.,.0017,1.1)*F(47.);rp+=wave(q,vec2(.55,-.83),66.,.0010,.3)*F(66.);
 rp+=wave(q,vec2(-.38,-.92),92.,.00085,2.9)*F(92.);rp+=wave(q,vec2(.24,-.97),131.,.00062,4.4)*F(131.);rp+=wave(q,vec2(-.77,-.64),187.,.00042,.9)*F(187.);
 rp*=.42+1.35*smoothstep(-.6,.9,sin(p.x*.9+uT*.13)*sin(p.y*1.3-uT*.19)); /* cat's paws: the breeze touches some water and not the rest */
 for(int i=0;i<${MAX};i++){vec4 d=uDrop[i];float a=uT-d.z;if(d.w<=0.||a<0.||a>7.)continue;vec2 v=p-d.xy;float r=length(v)+1e-4,e=r-a*.17,w=.034+a*.026,g=exp(-e*e/(w*w))*d.w*exp(-a*.42)/(1.+r*.5)*smoothstep(0.,.25,a),k=120./(1.+a*.25);rp+=vec3(sin(e*k),v/r*k*cos(e*k))*g*F(k);}
 float near=smoothstep(0.,.10,y);
 vec2 sl=sw.yz*.35+rp.yz;
 vec2 at=uv;
 at.y+=sw.x*y*1.55*near;            /* swell lifts the surface */
 at.x+=sw.y*y*.10*near;
 at+=vec2(sl.x*.055,sl.y*.075)*min(y,.22)*near*1.15; /* ripples bend what it reflects */
 at.y=max(at.y,HZ);
 vec3 c=texture(uPic,at).rgb;
 /* ripples catch the light where the water is already lit */
 float lit=dot(textureLod(uPic,at+vec2(0.,-.006),4.5).rgb,vec3(.333))+.35*dot(textureLod(uPic,at,6.).rgb,vec3(.333));
 float up=rp.z+.35*rp.y,face=smoothstep(.04,.34,up),edge=smoothstep(.22,.50,up);
 float dusk=smoothstep(0.,.05,y)*(1.-.45*smoothstep(.25,.50,y)); /* a little light everywhere, or the ripples between the bright crests would not show */
 vec3 add=vec3(.93,.97,1.)*(face*(.050*dusk+lit*.60)+edge*(.105*dusk+lit*1.1))*near;
 c*=1.-.55*smoothstep(.02,.22,-up)*near;
 c+=add*(1.-min(c,vec3(1.)));
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
 o=vec4(c,1.);}`;
const make = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x };
const pr = gl.createProgram(); gl.attachShader(pr, make(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return }
gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
const U = n => gl.getUniformLocation(pr, n), uRes = U('uRes'), uOff = U('uOff'), uFit = U('uFit'), uT = U('uT'), uDrop = U('uDrop');
const calm = matchMedia('(prefers-reduced-motion:reduce)'), head = cv.parentNode, drops = new Float32Array(MAX * 4);
let next = 0, t = 20, last = 0, raf = 0, vis = true, ready = false, fit = [1, 1], off = [0, 0], scale = 1.5, slow = 0, rain = 1.2, lastX = -1e3, lastY = -1e3;
const size = () => { const w = cv.clientWidth, h = cv.clientHeight, s = Math.min(devicePixelRatio || 1, scale, Math.sqrt(2.6e6 / Math.max(1, w * h))), W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H) }
  const r = w / h; fit = r > RATIO ? [1, RATIO / r] : [r / RATIO, 1]; off = [(1 - fit[0]) * FOCUS[0], (1 - fit[1]) * FOCUS[1]] };
/* a ring at a point of the screen, if that point is on the water */
const drop = (fx, fy, power) => { const u = off[0] + fx * fit[0], v = off[1] + fy * fit[1] - .485; if (v < .03) return; const z = .30 / (v + .012); drops.set([(u - .5) * 3 * z, z, t, power], next * 4); next = (next + 1) % MAX };
const draw = () => { size(); gl.uniform2f(uRes, cv.width, cv.height); gl.uniform2fv(uOff, off); gl.uniform2fv(uFit, fit); gl.uniform1f(uT, t); gl.uniform4fv(uDrop, drops); gl.drawArrays(gl.TRIANGLES, 0, 3) };
const tick = now => { raf = 0; const real = now - last; last = now; t += Math.min(50, real || 16) / 1000;
  if ((rain -= Math.min(50, real) / 1000) < 0) { rain = 1.4 + Math.random() * 2; drop(.04 + Math.random() * .92, .64 + Math.random() * .32, .016) }
  if (real > 28 && real < 300) { if (++slow > 25 && scale > .6) { scale *= .8; slow = 0 } } else slow = Math.max(0, slow - 1);
  draw(); go() };
const go = () => { if (!raf && ready && vis && !document.hidden && !calm.matches) raf = requestAnimationFrame(tick) };
const pic = new Image(); pic.onload = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); ready = true; draw(); cv.classList.add('on'); go() }; pic.src = 'water.jpg';
head.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); if (calm.matches || Math.hypot(e.clientX - lastX, e.clientY - lastY) < 46) return; lastX = e.clientX; lastY = e.clientY; drop((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, .013) }, {passive: true});
head.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); if (!calm.matches) drop((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, .026) }, {passive: true});
new IntersectionObserver(e => { vis = e[0].isIntersecting; last = performance.now(); go() }).observe(cv);
document.addEventListener('visibilitychange', () => { last = performance.now(); go() }); calm.addEventListener('change', go);
addEventListener('resize', () => { if (ready) draw() });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; cv.classList.remove('on') });
window.WATER_AT = (s, d) => { ready && cancelAnimationFrame(raf); raf = 1; t = s; drops.fill(0); (d || []).forEach(x => { t = s - x[3]; drop(x[0], x[1], x[2]) }); t = s; draw() }; /* for checking one moment */
})();
