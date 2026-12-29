/* Makes the wave at the top of the Surf page move. The picture stays the picture (wave.jpg is hero.jpg at full sharpness).
   It was drawn from a real 3D tube and a flat trough, so this file knows where every pixel sits on the water: the wall draws water up,
   over and down again, slow swells roll through the tube, and the pointer sends rings along whichever surface it touches. */
(() => {
const cv = document.getElementById('water'), gl = cv && cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'low-power'});
if (!gl) return;
const MAX = 14; /* rings at once */
const VS = `#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uPic;uniform vec2 uRes,uOff,uFit;uniform float uT;uniform vec4 uDrop[${MAX}];uniform vec3 uC,uF,uR,uU;out vec4 o;
const float END=46.,FLOOR=-2.55,LIP=3.55; /* the wall ends in a falling lip on the left; past it lies open water */
float rad(float y){return 3.1+1.3*smoothstep(8.,46.,y);}
vec2 proj(vec3 p){vec3 d=p-uC;float z=max(dot(d,uF),.05);return vec2(.5+dot(d,uR)/z/1.8,.5-dot(d,uU)/z/1.0125);}
vec3 tube(float a,float y){float R=rad(y),b=a+.012*y;return vec3(1.28*R*cos(b)+.05*y,y,.98*R*sin(b));}
/* the swell passing through: how far the wall breathes in and out, and the trough lifts */
float roll(float a,float y){return smoothstep(LIP,LIP-1.1,a)*(.085*sin(y*.55+uT*.80+a*.7)+.045*sin(y*1.15+uT*1.23-a*1.1+2.)+.022*sin(y*2.4+uT*1.9+a*1.7));}
float lift(vec2 p){return .050*sin(p.y*.62+uT*.95+p.x*.25)+.026*sin(p.y*1.35+uT*1.45-p.x*.6+1.3)+.012*sin(p.y*2.7+p.x*1.3+uT*2.1);}
vec3 wave(vec2 p,vec2 d,float k,float a,float w,float ph){float f=dot(p,d)*k-w*uT+ph;return vec3(sin(f),d*k*cos(f))*a;}
vec3 far(vec2 uv){return texture(uPic,vec2(.5555,.50)+(uv-vec2(.5555,.50))*.86).rgb;}
/* soft light of the picture, without its fine detail */
vec3 soft(vec2 uv){vec2 e=vec2(.011,.0195);return (textureLod(uPic,uv,4.5).rgb*2.+textureLod(uPic,uv+e,4.5).rgb+textureLod(uPic,uv-e,4.5).rgb+textureLod(uPic,uv+vec2(e.x,-e.y),4.5).rgb+textureLod(uPic,uv+vec2(-e.x,e.y),4.5).rgb)/6.;}
void main(){
 vec2 uv=uOff+vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes*uFit;
 if(uv.y>1.){o=vec4(.00784,.1373,.1059,1.);return;}
 vec3 d=uF+uR*(uv.x-.5)*1.8+uU*(.5-uv.y)*1.0125;
 /* where the line of sight meets the wall */
 float t=3.,y=0.,a=0.,R=3.1;
 for(int i=0;i<6;i++){y=uC.y+d.y*t;R=rad(min(y,END))+roll(a,min(y,END));vec2 m=vec2((d.x-.05*d.y)/1.28,d.z/.98),c=vec2((uC.x-.05*uC.y)/1.28,uC.z/.98);float A=dot(m,m),B=dot(m,c),C=dot(c,c)-R*R;t=(-B+sqrt(max(B*B-A*C,0.)))/A;t=min(t,80.);vec2 q=c+m*t;a=atan(q.y,q.x);if(a<-1.95)a+=6.28318;a-=.012*min(y,END);}
 y=uC.y+d.y*t;a=atan(d.z*t/.98+uC.z/.98,(uC.x+d.x*t-.05*y)/1.28);if(a<-1.95)a+=6.28318;a-=.012*y;
 /* and the trough */
 float tf=1e5;vec2 g=vec2(0.);if(d.z<-1e-4){tf=(FLOOR-uC.z)/d.z;g=uC.xy+d.xy*tf;float f=exp(-g.y*.05);tf=(FLOOR+lift(g)*f-uC.z)/d.z;g=uC.xy+d.xy*tf;}
 float gone=d.z<-1e-4?0.:clamp((y-END)/max(fwidth(y),1e-3)+.5,0.,1.); /* a clean edge around the opening */
 bool past=a>LIP&&d.z<-1e-4;float free=past?smoothstep(.0,.30,a-LIP):1.;
 if(past){tf=(FLOOR-uC.z)/d.z;g=uC.xy+d.xy*tf;tf=(FLOOR+lift(g)*exp(-abs(g.y)*.05)*free-uC.z)/d.z;g=uC.xy+d.xy*tf;}
 bool floorHit=past||tf<t||(d.z<-1e-4&&y>END);
 if(!floorHit&&gone>=1.){o=vec4(far(uv),1.);return;}
 vec2 p=floorHit?g:vec2((a+.012*y)*3.6,y); /* meters along the surface */
 float dist=floorHit?tf:t,px=dist*1.0125*uFit.y/uRes.y; if(floorHit)px*=clamp(dist/1.7,1.,30.)*.5;else px*=clamp(dist/3.4,1.,12.)*.5;
 #define K(k) exp(-px*px*(k)*(k)*.10)
 vec3 rp=vec3(0.);
 if(floorHit){vec2 q=p+.10*vec2(sin(p.y*1.7+uT*.31),sin(p.x*1.9-uT*.27))+.03*vec2(sin(p.y*5.3+p.x*2.1-uT*.4),sin(p.x*6.1-p.y*1.9+uT*.3));
  rp+=wave(q,vec2(.24,-.97),5.,.0100,2.6,.6)*K(5.);rp+=wave(q,vec2(-.43,-.90),8.,.0066,3.3,2.2)*K(8.);rp+=wave(q,vec2(.66,-.75),13.,.0040,4.3,5.3)*K(13.);rp+=wave(q,vec2(-.12,-.99),21.,.0024,5.4,3.9)*K(21.);rp+=wave(q,vec2(.80,-.60),34.,.0013,6.9,1.1)*K(34.);
 }else{/* on the wall the ripples are drawn out into long threads that run up and over */
  vec2 q=vec2(p.x-uT*.95,p.y+uT*.25);q.y+=.16*sin(q.x*1.1)+.07*sin(q.x*2.7+q.y*1.3)+.03*sin(q.x*5.1-q.y*3.1);
  rp+=wave(q,vec2(.16,.98),9.,.0034,.3,.6)*K(9.);rp+=wave(q,vec2(-.11,.99),15.,.0026,.5,2.2)*K(15.);rp+=wave(q,vec2(.08,.99),25.,.0018,-.4,5.3)*K(25.);rp+=wave(q,vec2(-.19,.98),41.,.0012,.6,3.9)*K(41.);
  rp*=.35+1.5*smoothstep(-.5,.9,sin(q.x*1.3+q.y*.4)*sin(q.y*1.1-q.x*.35+1.));}
 vec3 rg=vec3(0.);
 for(int i=0;i<${MAX};i++){vec4 D=uDrop[i];float s=uT-abs(D.z);if(D.w==0.||s<0.||s>6.||(D.w>0.)!=floorHit)continue;vec2 v=p-D.xy;float r=length(v)+1e-4,e=r-s*.85,w=.13+s*.11,m=exp(-e*e/(w*w))*abs(D.w)*2.6*exp(-s*.55)/(1.+r*.35)*smoothstep(0.,.18,s),k=26./(1.+s*.22);rg+=vec3(sin(e*k),v/r*k*cos(e*k))*m*K(k);}
 rp+=rg;
 vec2 sl=rp.yz;float hold=1./(1.+dist*dist/900.);
 /* the picture carried along by the water: two copies half a beat apart, each fading out before it stretches */
 float beat=uT/3.4+.5*sin(p.y*.7+p.x*.5)*.35+.12*sin(p.x*1.9-p.y*.4);vec3 det=vec3(0.);vec2 uv0;
 vec2 vel=floorHit?vec2(.30,-.55):vec2(.44,-.42);
 float top=floorHit?0.:asin(clamp(FLOOR/(.98*rad(y)),-1.,1.));
 for(int i=0;i<3;i++){float f=i<2?fract(beat+float(i)*.5):.5,w=i<2?1.-abs(2.*f-1.):0.;vec2 s=p-(f-.5)*3.4*vel*(i<2?1.:0.);
  vec2 at;
  if(floorHit){s=mix(p,s,free*hold)-sl*.55*min(1.,3./dist)*free;if(s.y<END&&!past){float hw=1.28*sqrt(max(rad(s.y)*rad(s.y)-6.77,0.))-.16;s.x=min(s.x-.05*s.y,hw)+.05*s.y;}at=proj(vec3(s,FLOOR));at.y=max(at.y,.5512);}
  else{s-=sl*vec2(.5,.55);float b=clamp(s.x/3.6,top+.07,LIP-.04+.012*y);s.y=clamp(s.y,uC.y+.4,END-.4);at=proj(tube(b-.012*s.y,s.y));}
  at=clamp(at,vec2(.001),vec2(.999));
  vec2 gx=dFdx(uv),gy=dFdy(uv),hx=dFdx(at),hy=dFdy(at);gx=length(hx)<3.*length(gx)?hx:gx;gy=length(hy)<3.*length(gy)?hy:gy;
  if(i==2)uv0=at;else det+=w*(textureGrad(uPic,at,gx*1.15,gy*1.15).rgb-soft(at));}
 vec3 base=soft(uv0),c=base+det*1.12;
 /* ripples catch the light already in the picture */
 float lum=dot(base,vec3(.3,.5,.2)),up=floorHit?sl.y+.35*sl.x:sl.y*.8-sl.x*.6;
 float face=smoothstep(.03,.30,up),edge=smoothstep(.20,.46,up);
 c*=1.-(floorHit?.30:.16)*smoothstep(.02,.30,-up);
 c+=(vec3(.80,.93,.87)*(face*.16+edge*.34)*(.18+lum))*(1.-min(c,vec3(1.)));
 float ed=smoothstep(END-6.,END,y)*(floorHit?0.:1.);c=mix(c,textureLod(uPic,uv0,0.).rgb,ed*.6);
 if(!floorHit)c=mix(c,far(uv),gone);
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
 o=vec4(max(c,0.),1.);}`;
const make = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x };
const pr = gl.createProgram(); gl.attachShader(pr, make(gl.VERTEX_SHADER, VS)); const fs = make(gl.FRAGMENT_SHADER, FS); gl.attachShader(pr, fs); gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr)); return }
gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
/* the camera the picture was made with */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l) }, C = [.35, -1.6, -.9], F = norm([-1.25, 21.6, 1]), Rt = norm([F[1], -F[0], 0]), Up = [Rt[1] * F[2] - Rt[2] * F[1], Rt[2] * F[0] - Rt[0] * F[2], Rt[0] * F[1] - Rt[1] * F[0]];
const U = n => gl.getUniformLocation(pr, n), uRes = U('uRes'), uOff = U('uOff'), uFit = U('uFit'), uT = U('uT'), uDrop = U('uDrop');
gl.uniform3fv(U('uC'), C); gl.uniform3fv(U('uF'), F); gl.uniform3fv(U('uR'), Rt); gl.uniform3fv(U('uU'), Up);
const calm = matchMedia('(prefers-reduced-motion:reduce)'), wide = matchMedia('(min-aspect-ratio:4/3)'), head = cv.parentNode, drops = new Float32Array(MAX * 4);
let next = 0, t = 20, last = 0, raf = 0, vis = true, ready = false, fit = [1, 1], off = [0, 0], scale = 1.5, slow = 0, rain = 1.6, lastX = -1e3, lastY = -1e3;
/* place the picture exactly where page.css places the still one */
const size = () => { const w = cv.clientWidth, h = cv.clientHeight, s = Math.min(devicePixelRatio || 1, scale, Math.sqrt(2.4e6 / Math.max(1, w * h))), W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H) }
  const pw = wide.matches ? Math.max(1.16 * innerWidth, 2.06 * innerHeight, 1280) : 1.18 * h * 16 / 9, ph = pw * 9 / 16, x = (w - pw) * (wide.matches ? .35 : .56), y = wide.matches ? (h - ph) * .45 : h - ph - .12 * innerHeight; fit = [w / pw, h / ph]; off = [-x / pw, -y / ph] };
/* start a ring where a point of the screen touches the water */
const drop = (fx, fy, power) => { const u = off[0] + fx * fit[0], v = off[1] + fy * fit[1], d = F.map((f, i) => f + Rt[i] * (u - .5) * 1.8 + Up[i] * (.5 - v) * 1.0125); let T = 3, R = 3.1; const m = [(d[0] - .05 * d[1]) / 1.28, d[2] / .98], c = [(C[0] - .05 * C[1]) / 1.28, C[2] / .98], A = m[0] * m[0] + m[1] * m[1], B = m[0] * c[0] + m[1] * c[1];
  for (let i = 0; i < 6; i++) { const y = Math.min(46, C[1] + d[1] * T), k = Math.max(0, Math.min(1, (y - 8) / 38)); R = 3.1 + 1.3 * k * k * (3 - 2 * k); T = Math.min(80, (-B + Math.sqrt(Math.max(0, B * B - A * (c[0] * c[0] + c[1] * c[1] - R * R)))) / A) }
  const y = C[1] + d[1] * T, tf = d[2] < -1e-4 ? (-2.55 - C[2]) / d[2] : 1e5; let a = Math.atan2(c[1] + m[1] * T, c[0] + m[0] * T); if (a < -1.95) a += 2 * Math.PI; if (tf < T || (tf < 90 && a - .012 * y > 3.55)) drops.set([C[0] + d[0] * tf, C[1] + d[1] * tf, t, power], next * 4); else if (y < 40) drops.set([a * 3.6, y, t, -power], next * 4); else return; next = (next + 1) % MAX };
const draw = () => { size(); gl.uniform2f(uRes, cv.width, cv.height); gl.uniform2fv(uOff, off); gl.uniform2fv(uFit, fit); gl.uniform1f(uT, t); gl.uniform4fv(uDrop, drops); gl.drawArrays(gl.TRIANGLES, 0, 3) };
const tick = now => { raf = 0; const real = now - last; last = now; t += Math.min(50, real || 16) / 1000;
  if ((rain -= Math.min(50, real) / 1000) < 0) { rain = 1.8 + Math.random() * 2.4; drop(.05 + Math.random() * .9, .5 + Math.random() * .45, .010) }
  if (real > 28 && real < 300) { if (++slow > 25 && scale > .6) { scale *= .8; slow = 0 } } else slow = Math.max(0, slow - 1);
  draw(); go() };
const go = () => { if (!raf && ready && vis && !document.hidden && !calm.matches) raf = requestAnimationFrame(tick) };
const pic = new Image(); pic.onload = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); ready = true; draw(); cv.classList.add('on'); go() }; pic.src = 'wave.jpg';
head.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); if (calm.matches || Math.hypot(e.clientX - lastX, e.clientY - lastY) < 54) return; lastX = e.clientX; lastY = e.clientY; drop((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, .011) }, {passive: true});
head.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); if (!calm.matches) drop((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, .024) }, {passive: true});
new IntersectionObserver(e => { vis = e[0].isIntersecting; last = performance.now(); go() }).observe(cv);
document.addEventListener('visibilitychange', () => { last = performance.now(); go() }); calm.addEventListener('change', go);
addEventListener('resize', () => { if (ready) draw() });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; cv.classList.remove('on') });
window.ROLL_AT = (s, d) => { cancelAnimationFrame(raf); raf = 1; size(); drops.fill(0); (d || []).forEach(x => { t = s - x[3]; drop(x[0], x[1], x[2]) }); t = s; draw() }; /* for checking one moment */
})();
