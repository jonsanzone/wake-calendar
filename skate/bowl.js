/* The living picture at the top of the Skate page: down inside a concrete bowl. The sun's shadow slides across the walls while a board carves its line around the bowl.
   Left alone, the sun drifts back and forth. The pointer (or a finger) takes hold of it: the edge of the shadow follows you.
   hero.jpg is one moment of the same picture. It shows until this is ready, and when this can't run. Four pictures help:
   bowl-stone.jpg = the color of the concrete and tiles, bowl-sky.jpg = how the sky alone lights them, bowl-grain.jpg = how rough they are,
   bowl-bounce.jpg = light bouncing around the bowl for 7 x 7 sun positions. bowl-film.png = the film look. The board's shape is in board.js. */
(() => {
const cv = document.getElementById('bowl'), gl = cv && cv.getContext('webgl2', {alpha: false, antialias: true, powerPreference: 'low-power'});
if (!gl) return;
const VP = [0.206246, -0.9785, 4.19095e-08, 3.93266, -0.0739964, -0.0155967, 1.77617, 1.91203, 0.977654, 0.206067, 0.0425392, 6.27586, 0.977615, 0.206059, 0.0425375, 6.47561], EYE = [-7.09698, 2.52319, -1.35];
const DEPTH = 2.9, ROUND = 2.35, PIPE = .055, RATIO = 16 / 9;
const edge = t => 7.2 + 1.5 * Math.cos(2 * t + .3) + .75 * Math.sin(3 * t);
const VS = `#version 300 es
layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in float k;uniform mat4 uVP;uniform vec4 uCrop;out vec3 vP,vN;flat out float vK;
void main(){vP=a;vN=n;vK=k;if(k>2.5){gl_Position=vec4(a.xy,.9999,1.);return;}vec4 c=uVP*vec4(a,1.);c.xy=c.xy*uCrop.xy+uCrop.zw*c.w;gl_Position=c;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler3D;
in vec3 vP,vN;flat in float vK;uniform vec3 uL,uEye,uTint,uB0,uB1;uniform mat4 uSh;uniform highp sampler2DShadow uShade;uniform vec2 uRes,uAt;uniform vec4 uCrop;uniform sampler2D uSky,uStone,uGrain,uBounce;uniform sampler3D uFilm;out vec4 o;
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
 if(vK>2.5){vec3 d=normalize(vP);float h=clamp((uv.y-.02)/.46,0.,1.);o=vec4(mix(vec3(.47,.63,.80),vec3(.87,.905,.925),pow(h,.85)),1.);o.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;return;}
 vec3 sky=texture(uSky,uv).rgb;sky*=sky*.5;vec3 alb=texture(uStone,uv).rgb;alb*=alb;
 vec3 grain=(texture(uGrain,uv).rgb-128./255.)*.8;
 bool tile=vK<.5&&vP.z>-.39&&alb.b<alb.r*.45;if(tile)alb*=vec3(1.,.97,.14);
 vec3 g=normalize(vN),v=normalize(uEye-vP),n=vK>1.5?g:normalize(g+grain*(tile||vP.z>-.39?.3:1.)),h=normalize(uL+v);
 float nl=dot(n,uL),nv=max(dot(n,v),.02),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
 float ro=tile?.20:vK<.5?.55:vK<1.5?.65:.20;
 float vis=nl>0.?sunlight()*smoothstep(-.02,.06,dot(g,uL)):0.;
 /* the board's own shadow, and the dark under its wheels */
 float near=1.;if(vK<.5){vec3 q=(uSh*vec4(vP+g*.004,1.)).xyz*.5+.5;if(all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.)))){float s=0.,a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283;for(int i=0;i<10;i++){float w=float(i)*2.4+a;s+=texture(uShade,vec3(q.xy+vec2(cos(w),sin(w))*sqrt((float(i)+.5)/10.)*.005,q.z-.002));}vis*=s*.1;}
  vec3 d0=vP-uB0,d1=vP-uB1,ax=uB1-uB0;float t=clamp(dot(d0,ax)/dot(ax,ax),0.,1.);vec3 dm=vP-mix(uB0,uB1,t);near=(1.-.38*exp(-dot(d0,d0)*150.))*(1.-.38*exp(-dot(d1,d1)*150.))*(1.-.45*exp(-dot(dm,dm)*38.));}
 float a2=ro*ro*ro*ro,D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)),l=max(nl,0.);
 float G=.5/(l*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(l*l*(1.-a2)+a2)+1e-5);
 vec3 F0=vK>1.5?vec3(.78):vec3(.04),F=F0+(1.-F0)*pow(1.-vh,5.);
 vec3 c=sky*near+uTint*5.6*l*vis*((vK>1.5?vec3(0.):alb/3.14159*(1.-F.x))+F*D*G);
 {vec2 i=clamp(floor(uAt),0.,5.),f=clamp(uAt-i,0.,1.);vec3 b=mix(mix(cell(i,uv),cell(i+vec2(1,0),uv),f.x),mix(cell(i+vec2(0,1),uv),cell(i+vec2(1,1),uv),f.x),f.y);c+=(vK>1.5?vec3(dot(b,vec3(.3,.5,.2))):b)*uTint*near;}
 vec3 x=(log2(max(c,vec3(1e-5)))+9.)/13.;x=clamp(x,0.,1.);c=texture(uFilm,x*(31./32.)+.5/32.).rgb;if(tile)c=clamp(mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.18),0.,1.);
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`;
const HEAD = FS.slice(FS.indexOf('/* distance to the edge'), FS.indexOf('vec3 cell('));
const VB = `#version 300 es
layout(location=0)in vec3 a;layout(location=1)in vec3 an;layout(location=2)in vec3 ac;layout(location=3)in vec2 aw;uniform mat4 uVP,uM;uniform vec4 uCrop;uniform float uRoll;out vec3 vP,vN,vC;out vec2 vL;
void main(){vec3 p=a,n=an;vC=ac;if(ac.x>3.5&&ac.x<5.5)vC.y+=uRoll;vL=a.xz;vec4 P=uM*vec4(p,1.);vP=P.xyz;vN=mat3(uM)*n;vec4 c=uVP*P;c.xy=c.xy*uCrop.xy+uCrop.zw*c.w;gl_Position=c;}`;
const FB = `#version 300 es
precision highp float;precision highp sampler3D;
in vec3 vP,vN,vC;in vec2 vL;uniform vec3 uL,uEye,uTint,uUp;uniform sampler3D uFilm;out vec4 o;const float vK=0.;
${HEAD}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ring(float d,float w){float a=fwidth(d);return 1.-smoothstep(w-a,w+a,abs(d));}
/* what the board mirrors: blue sky above, pale concrete around it */
vec3 room(vec3 r,float ro){float h=dot(r,uUp);vec3 s=mix(vec3(.26,.30,.35),vec3(.17,.26,.40),clamp(r.z,0.,1.));return mix(vec3(.30,.295,.28),s,smoothstep(-.1-ro*.4,.25+ro*.4,r.z-.15));}
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;float m=vC.x,ro=.5,metal=0.,F0=.04;vec3 a=vec3(.5);
 if(m<.5){float px=length(fwidth(vL)),k=1.-smoothstep(.0004,.0016,px),s=hash(floor(vL*2200.));a=vec3(.030)*(1.+(s-.5)*k);ro=.8;float cx=vL.x-.150-vL.y*.42;float cg=max(ring(cx,.0032),ring(cx-.016,.0032));a=mix(a,vec3(.80,.50,.008),cg);}
 else if(m<1.5){a=vec3(.80,.50,.008);vec2 q=vC.yz;float lob=length(q-vec2(-.55,.12))-.62,lob2=length(q-vec2(.72,-.10))-.80,k=clamp(.5+.5*(lob2-lob)/.7,0.,1.),d=mix(lob2,lob,k)-.7*k*(1.-k),l=0.;for(int i=0;i<5;i++)l=max(l,ring(d+.13*float(i),.016+.004*float(i)));l=max(l,step(d,-.64));a=mix(a,vec3(.012),l*step(abs(q.x),2.2));ro=.25;}
 else if(m<2.5){a=mix(vC.y>.28&&vC.y<.72?vec3(.80,.50,.008):vec3(.03),vec3(.16,.11,.02),smoothstep(.2,.7,fwidth(vC.y)));ro=.5;}
 else if(m<3.5){a=vec3(.72,.73,.74);metal=1.;ro=.32;}
 else if(m<5.5){a=vec3(.78,.75,.68);ro=.42;if(m>4.5){float t=smoothstep(.565,.58,vC.z)*smoothstep(.79,.775,vC.z),w=fract(vC.y/6.2832*4.);t*=smoothstep(.0,.02,w)*smoothstep(.62,.60,w);a=mix(a,vec3(.02),t);}}
 else if(m<6.5){a=vC.z>.30?vec3(.02):vec3(.6);metal=.6;ro=.3;}
 else if(m<7.5){a=vec3(.80,.50,.008);ro=.4;}
 else{a=vec3(.12);metal=1.;ro=.35;}
 float s=sunlight(),l=max(dot(n,uL),0.)*s,nv=max(dot(n,v),.02);vec3 h=normalize(uL+v);float nh=max(dot(n,h),0.),a2=ro*ro*ro*ro,D=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.)),G=.5/(l*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(l*l*(1.-a2)+a2)+1e-5);
 vec3 f0=mix(vec3(F0),a,metal),F=f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.),Fe=f0+(1.-f0)*pow(1.-nv,5.)*(1.-ro*.8);
 float up=.5+.5*dot(n,uUp);vec3 amb=mix(vec3(.10,.10,.095)+.22*s,vec3(.24,.29,.36)+.08*s,up);
 vec3 c=uTint*5.6*l*(a/3.14159*(1.-metal)*(1.-F.x)+F*D*G)+a*amb*(1.-metal)+room(reflect(-v,n),ro)*Fe*mix(.6,1.,metal)*mix(.45,1.,up)*(.5+.7*s);
 vec3 x=clamp((log2(max(c,vec3(1e-5)))+9.)/13.,0.,1.);o=vec4(texture(uFilm,x*(31./32.)+.5/32.).rgb,1.);}`;
const make = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x };
const build = (v, f) => { const p = gl.createProgram(), S = [make(gl.VERTEX_SHADER, v), make(gl.FRAGMENT_SHADER, f)]; S.forEach(x => gl.attachShader(p, x)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p) + S.map(x => gl.getShaderInfoLog(x)).join('')); return null }
  const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n) } return {p, u} };
const A = build(VS, FS), B = build(VB, FB), C = build(VB, `#version 300 es
precision highp float;void main(){}`); if (!A || !B || !C) return;

/* ---------- the bowl, the deck around it, the steel edge and the sky, as one mesh ---------- */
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
{ const b = V.length / 7; for (const [x, y] of [[-1, -1], [3, -1], [-1, 3]]) V.push(x, y, 0, 0, 0, 1, 3); I.push(b, b + 1, b + 2) }
const pack = (D, X, stride, list) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, X, gl.STATIC_DRAW); list.forEach(([l, n, at]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, at) }); return {v, n: X.length} };
const bowl = pack(new Float32Array(V), new Uint32Array(I), 28, [[0, 3, 0], [1, 3, 12], [2, 1, 24]]), BD = window.SKATE_BOARD, board = pack(BD.V, BD.I, 44, [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]]);
gl.enable(gl.DEPTH_TEST);
/* the board's shadow: a small map that follows it */
const SZ = 1024, shade = gl.createTexture(), shadeTo = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, shade); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
gl.bindFramebuffer(gl.FRAMEBUFFER, shadeTo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

/* ---------- the line the board takes: how far down from the steel edge it rides, going around the bowl ---------- */
const nz = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* the wall is unrolled flat here, so one smooth curve can run from the wall across the floor and back up. On = [angle, meters down from the edge] */
const ST = DEPTH - ROUND, ARC = ROUND * Math.PI / 2, FLAT = ST + ARC - ROUND, On = (t, a) => { const r = edge(t) + FLAT - a; return [r * Math.cos(t), r * Math.sin(t)] };
const spot = ([X, Y]) => { const t = Math.atan2(Y, X), r = edge(t), a = r + FLAT - Math.hypot(X, Y), d = -3 * Math.sin(2 * t + .3) + 2.25 * Math.cos(3 * t), c = Math.cos(t), s = Math.sin(t), g = nz([c + s * d / r, s - c * d / r, 0]), q = Math.max(0, Math.min(1, (a - ST) / ARC)) * Math.PI / 2, e = ROUND * (1 - Math.cos(q)), k = Math.max(0, a - ST - ARC) / (r - ROUND);
  return {p: [(r * c - g[0] * e) * (1 - k), (r * s - g[1] * e) * (1 - k), -Math.min(a, ST) - ROUND * Math.sin(q) - .12 * k], n: [-g[0] * Math.cos(q), -g[1] * Math.cos(q), Math.sin(q)]} };
/* in from the right, high through the shade, down into the sun, and out past you */
const PATH = [On(-1.25, 1.15), On(-.75, .95), On(-.25, .95), On(.2, 1.05), On(.55, 1.5), On(.8, 2.5), On(.98, 3.9), [1.2, 2.3], [-.1, .8], [-1.2, -.8], [-2.1, -2.5], On(-2.05, 2.6), On(-1.75, 1.6)];
const LINE = (() => { const n = PATH.length, m = 110, T = [], L = [0]; let time = 0;
  for (let i = 0; i < n * m; i++) { const j = Math.floor(i / m), u = i / m - j, [a, b, c, d] = [0, 1, 2, 3].map(k => PATH[(j + k + n - 1) % n]); T.push(a.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3))) }
  const N = T.length, soft = (R, k) => { for (; k--;) { const o = R.map((p, i) => p.map((c, j) => .5 * c + .25 * (R[(i + N - 1) % N][j] + R[(i + 1) % N][j]))); R.splice(0, N, ...o) } return R };
  soft(T, 400); const S = T.map(spot), P = S.map(q => q.p), M = soft(S.map(q => q.n), 200); P.push(P[0]); M.push(M[0]);
  for (let i = 1; i <= N; i++) { const d = Math.hypot(...P[i].map((c, k) => c - P[i - 1][k])); time += d / Math.sqrt(Math.max(6, 34 + 12 * (-P[i][2] - DEPTH))); L.push(time) } /* faster down low, slower up high */
  return {T: P.map((p, i) => ({p, n: M[i]})), L, total: time, N} })();
const ride = t => { t = ((t % LINE.total) + LINE.total) % LINE.total; let a = 0, b = LINE.L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; LINE.L[m] > t ? b = m : a = m } const u = (t - LINE.L[a]) / (LINE.L[b] - LINE.L[a]), P = LINE.T[a], Q = LINE.T[b], mix = (x, y) => x.map((c, i) => c + (y[i] - c) * u), p = mix(P.p, Q.p), n = nz(mix(P.n, Q.n)), W = LINE.T, N = LINE.N, i0 = (a + N - 5) % N, i1 = (a + 6) % N, x = nz(W[i1].p.map((c, i) => c - W[i0].p[i])), y = nz(n.map((c, i) => c - x[i] * (n[0] * x[0] + n[1] * x[1] + n[2] * x[2]))), z = cross(x, y); return {p, x, y, z, M: [...x, 0, ...y, 0, ...z, 0, ...p, 1]} };

/* ---------- where the sun stands: a point on a disc seen from above ---------- */
const HOME = [.733, -.458], calmT = 5.4; /* the sun and the board in the still picture */
/* the sun swings between two places, so the concrete behind the words is always lit */
const swing = k => { const a = -1.3 + .74 * Math.cos(k), r = .86 - .16 * (.5 - .5 * Math.cos(k * 1.7)); return [Math.cos(a) * r, Math.sin(a) * r] };
const calm = matchMedia('(prefers-reduced-motion:reduce)'), head = cv.parentNode;
let sun = HOME.slice(), aim = HOME.slice(), clock = 0, board0 = calmT, rolled = 0, held = -1e9, last = 0, raf = 0, vis = true, ready = false, scale = 2, slow = 0;
const size = () => { const w = cv.clientWidth, h = cv.clientHeight, s = Math.min(devicePixelRatio || 1, scale, Math.sqrt(4e6 / Math.max(1, w * h))), W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
  /* fill the box like background-size: cover */ const r = w / h, x = Math.max(1, RATIO / r), y = Math.max(1, r / RATIO), f = parseFloat(getComputedStyle(cv).getPropertyValue('--focus')) || .5; crop = [x, y, (x - 1) * (1 - 2 * f), 0] };
let crop = [1, 1, 0, 0];
const draw = () => { size(); const r2 = sun[0] ** 2 + sun[1] ** 2, z = Math.sqrt(1 - r2), low = Math.max(0, (r2 - .45) / .28), L = [sun[0], sun[1], z], w = ride(board0), mid = w.p.map((c, i) => c + w.y[i] * .06);
  /* look at the board from the sun */ const s = nz(cross([0, 0, 1], L)), u = cross(L, s), k = 1 / .62, dt = v => v[0] * mid[0] + v[1] * mid[1] + v[2] * mid[2], SH = [s[0] * k, u[0] * k, -L[0] * .4, 0, s[1] * k, u[1] * k, -L[1] * .4, 0, s[2] * k, u[2] * k, -L[2] * .4, 0, -dt(s) * k, -dt(u) * k, dt(L) * .4, 1];
  const tint = [1, .965 - .015 * low, .91 - .04 * low], U = q => { gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uM ?? null, false, w.M); gl.uniform3fv(q.u.uL ?? null, L); gl.uniform3fv(q.u.uEye ?? null, EYE); gl.uniform3fv(q.u.uTint ?? null, tint); gl.uniform4fv(q.u.uCrop ?? null, crop); gl.uniformMatrix4fv(q.u.uVP ?? null, true, VP); gl.uniform1i(q.u.uFilm ?? null, 4) };
  U(C); gl.uniformMatrix4fv(C.u.uVP, false, SH); gl.uniform4f(C.u.uCrop, 1, 1, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, shadeTo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(board.v); gl.drawElements(gl.TRIANGLES, board.n, gl.UNSIGNED_INT, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  U(B); gl.uniform3fv(B.u.uUp, w.y); gl.uniform1f(B.u.uRoll ?? null, rolled); gl.drawElements(gl.TRIANGLES, board.n, gl.UNSIGNED_INT, 0);
  U(A); const wb = BD.s.wb / 2, at = q => w.p.map((c, i) => c + w.x[i] * q + w.y[i] * .01); gl.uniform3fv(A.u.uB0, at(-wb)); gl.uniform3fv(A.u.uB1, at(wb)); gl.uniformMatrix4fv(A.u.uSh, false, SH); gl.uniform2f(A.u.uAt, sun[0] / .28 + 3, sun[1] / .28 + 3); gl.uniform2f(A.u.uRes, cv.width, cv.height); ['uSky', 'uStone', 'uGrain', 'uBounce'].forEach((n, i) => gl.uniform1i(A.u[n], i)); gl.uniform1i(A.u.uShade, 5);
  gl.bindVertexArray(bowl.v); gl.drawElements(gl.TRIANGLES, bowl.n, gl.UNSIGNED_INT, 0) };
const tick = now => { raf = 0; const real = now - last, dt = Math.min(60, real || 16) / 1000; last = now;
  clock += dt; board0 += dt; rolled -= dt * 5 / BD.s.wr; if (now - held > 2500) aim = swing(clock * TAU / 46);
  const k = 1 - Math.exp(-dt / (now - held > 2500 ? 1.2 : .28)); sun = sun.map((c, i) => c + (aim[i] - c) * k);
  if (real > 30 && real < 300) { if (++slow > 25 && scale > .8) { scale *= .8; slow = 0 } } else slow = Math.max(0, slow - 1);
  draw(); go() };
const go = () => { if (!raf && ready && vis && !document.hidden && !calm.matches) raf = requestAnimationFrame(tick) };
const point = e => { if (calm.matches) return; const r = cv.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)), a = -.5 - 1.75 * Math.max(0, Math.min(1, (x - .45) / .45)), q = .62 + .24 * y; aim = [Math.cos(a) * q, Math.sin(a) * q]; held = performance.now() };
head.addEventListener('pointermove', point, {passive: true}); head.addEventListener('pointerdown', point, {passive: true});
new IntersectionObserver(e => { vis = e[0].isIntersecting; last = performance.now(); go() }).observe(cv);
document.addEventListener('visibilitychange', () => { last = performance.now(); go() }); calm.addEventListener('change', go); addEventListener('resize', () => { if (ready) draw() });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; cv.classList.remove('on') });

/* ---------- the pictures ---------- */
const load = src => new Promise((ok, no) => { const p = new Image(); p.onload = () => ok(p); p.onerror = no; p.src = src });
const flat = (slot, p, mip) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, p); if (mip) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v) };
/* bowl-film.png holds the same film look the picture was developed with: 32 squares of 32 x 32 */
const film = p => { const c = document.createElement('canvas'); c.width = 1024; c.height = 32; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(p, 0, 0); const d = x.getImageData(0, 0, 1024, 32).data, o = new Uint8Array(32 ** 3 * 4); for (let b = 0; b < 32; b++) for (let g = 0; g < 32; g++) for (let r = 0; r < 32; r++) { const s = ((31 - g) * 1024 + b * 32 + r) * 4, t = ((b * 32 + g) * 32 + r) * 4; for (let i = 0; i < 4; i++) o[t + i] = d[s + i] }
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 32, 32, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, o); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE) };
Promise.all(['bowl-sky.jpg', 'bowl-stone.jpg', 'bowl-grain.jpg', 'bowl-bounce.jpg', 'bowl-film.png'].map(load)).then(([a, b, c, d, e]) => { flat(0, a, true); flat(1, b, true); flat(2, c, true); flat(3, d); film(e); ready = true; draw(); cv.classList.add('on'); last = performance.now(); go() }).catch(() => {});
window.BOWL_AT = (x, y, t) => { cancelAnimationFrame(raf); raf = 1; sun = [x, y]; board0 = t; rolled = t * 150; draw() }; /* for checking one moment */
})();
