/* Draws the lake, the riders and the lines they leave (WebGL 2, no libraries).
   The shape of the water and the white line behind each rider are worked out on every frame, then lit like polished black paint.
   Without WebGL 2 the page shows a still picture instead. */
window.WakeScene = function (canvas, opts) {
'use strict';
const gl = canvas.getContext('webgl2', {antialias: true, alpha: false, powerPreference: 'high-performance'});
if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
const K = window.WAKE_KIT, small = !!opts.small;
const V = {sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }};
const mm = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o };
const look = (e, t) => { const f = V.norm(V.sub(t, e)), s = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(s, f); return new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -V.dot(s, e), -V.dot(u, e), V.dot(f, e), 1]) };
const persp = (fov, asp, n, f, ox, oy) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -ox, -oy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]) };
const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), RX = a => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]), RY = a => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]), RZ = a => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/* the piece of lake that gets a computed shape, in meters */
const X0 = -88, X1 = 2, Z1 = 17, HW = small ? 896 : 1536, HH = small ? 384 : 640, TWX = small ? 1536 : 2560, TWZ = small ? 640 : 1088;

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
/* the lake at first light: black sky, a low band of cold light, a tree line, and the words standing on the horizon */
const SKY = `uniform sampler2D uTxt;uniform vec4 uNum;uniform vec3 uFw;uniform float uGlow;
float hash1(float n){return fract(sin(n)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash1(i),hash1(i+1.),f);}
vec3 sky(vec3 r,float refl){float e=max(r.y,0.);float az=atan(r.z,r.x);vec2 fh=normalize(uFw.xz);
 float lobe=.42+.58*pow(max(0.,.5+.5*dot(normalize(r.xz+1e-5),fh)),2.);
 vec3 c=vec3(.0035,.0037,.0042)+vec3(.50,.53,.57)*uGlow*lobe*(exp(-e*20.)*.36+exp(-e*7.)*.022);
 float t=.0105+.017*n1(az*5.+3.)+.009*n1(az*23.)+.0042*n1(az*120.)+.0022*n1(az*330.);
 float tr=smoothstep(t+.0014,t-.0014,e);c=mix(c,vec3(.010,.0105,.0115)+vec3(.055)*uGlow*exp(-e*160.),tr);
 float fw=dot(r.xz,fh);if(uNum.w>.001&&fw>.05){vec2 rt=vec2(-fh.y,fh.x);vec2 q=vec2(dot(r.xz,rt)/fw-uNum.x,e/fw);vec2 uv=vec2(q.x/uNum.y+.5,q.y/uNum.z);
  if(uv.x>0.&&uv.x<1.&&uv.y<1.){float a=texture(uTxt,uv).r*uNum.w;c=mix(c,vec3(.80,.82,.85)*mix(.60,.07,smoothstep(0.,1.,uv.y)),a);}}
 if(refl>0.){float top=smoothstep(.34,.20,abs(r.z+.22))*smoothstep(.40,.72,r.y);c+=vec3(1.,.985,.96)*top*refl;}
 if(refl>1.){float b=smoothstep(.02,.07,e)*smoothstep(.46,.26,e);c+=vec3(.95,.97,1.)*b*(.22+1.15*smoothstep(.35,-.8,dot(normalize(r.xz+1e-5),fh)))*refl*.42;}
 return c;}
vec3 tone(vec3 c){c*=1.15;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
const FULL = HEAD + `out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,1.,1.);q=q*.5+.5;}`;
/* one tile of noise: height, its two slopes, and a finer grain for foam */
const F_NOISE = HEAD + `in vec2 q;out vec4 o;
float h2(vec2 p,float P){p=mod(p,P);return fract(sin(dot(p,vec2(127.1,311.7))+P)*43758.5453);}
float vn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i,P),h2(i+vec2(1,0),P),f.x),mix(h2(i+vec2(0,1),P),h2(i+vec2(1,1),P),f.x),f.y);}
float A(vec2 p){float s=0.,a=.5,P=6.;for(int i=0;i<4;i++){s+=a*vn(p*P,P);P*=2.;a*=.42;}return s;}
float B(vec2 p){float s=0.,a=.5,P=14.;for(int i=0;i<5;i++){float n=vn(p*P+float(i)*3.,P);s+=a*(1.-abs(n*2.-1.));P*=2.;a*=.62;}return s;}
void main(){float e=1./512.;float a=A(q);o=vec4(a,(A(q+vec2(e,0))-a)/e,(A(q+vec2(0,e))-a)/e,B(q));}`;
/* the shape of the water behind a boat, from its speed */
const F_WATER = HEAD + `in vec2 q;out vec4 o;uniform sampler2D uN,uT;uniform float uDist,uTime;uniform vec4 uTr,uV,uS,uF;
vec2 water(vec2 p){float d=-p.x,az=abs(p.y),foam=0.,h=0.;float on=smoothstep(-.2,.9,d);
 vec4 nA=texture(uN,vec2(p.x+uDist,p.y)*.105+uTime*.004),nB=texture(uN,vec2(p.x+uDist,p.y)*.031);
 /* waves that follow the boat: their length depends only on speed */
 h+=uTr.x*cos(uTr.y*(d-uTr.w))*exp(-max(d,0.)/uTr.z)*exp(-pow(p.y/(1.9+.20*max(d,0.)),2.))*on;
 /* the two arms of the wake */
 float s=sign(p.y);float w=uV.x+uV.y*max(d,0.)+.10*(nB.x-.45)*min(max(d,0.)*.12,1.);float side=mix(1.,s<0.?1.9:.22,uS.z);
 float a=az-w;float I=uS.x*mix(1.,.8,uS.z*step(0.,-s)),O=uS.y;float cr=a<0.?exp(-a*a/(I*I)):exp(-a*a/(O*O));cr-=.42*exp(-pow((a+2.1*I)/(1.5*I),2.));
 float env=smoothstep(-.3,2.4+uS.z*1.8,d)*exp(-max(d,0.)/uV.w);h+=uV.z*side*cr*env;
 float an=max(a,0.);h+=uV.z*.17*side*sin(an*2.35-1.2)*exp(-an/3.6)*smoothstep(.4,1.6,an)*smoothstep(0.,5.,d)*exp(-max(d,0.)/(uV.w*1.4));
 foam+=uF.z*side*exp(-pow((a+.05)/(I*.75),2.))*smoothstep(.2,1.4,d)*exp(-max(d,0.)/(uV.w*.26));
 /* the surf wave breaking behind the rider */
 foam+=uS.w*step(p.y,0.)*exp(-pow((a+.15)/(.42+.030*max(d-26.,0.)),2.))*smoothstep(26.2,30.,d)*exp(-max(d-26.,0.)/22.)*1.5;h+=uS.w*step(p.y,0.)*.16*(nA.x-.4)*exp(-pow(a/.8,2.))*smoothstep(26.,30.,d);
 /* the groove and ridges of the line drawn by the rider */
 h+=texture(uT,(p-vec2(${X0}.,-${Z1}.))/vec2(${X1 - X0}.,${2 * Z1}.)).g;
 h+=(nB.x-.45)*.10;
 return vec2(h,foam);}
void main(){vec2 p=vec2(mix(${X0}.,${X1}.,q.x),mix(-${Z1}.,${Z1}.,q.y));float e=.045;vec2 a=water(p),b=water(p+vec2(e,0)),c=water(p+vec2(0,e));
 vec2 m=smoothstep(vec2(0.),vec2(.12,.10),q)*smoothstep(vec2(0.),vec2(.06,.10),1.-q);float k=m.x*m.y;o=vec4(a.x*k,(b.x-a.x)/e*k,(c.x-a.x)/e*k,clamp(a.y,0.,1.6)*k);}`;
/* the white line: a ribbon laid along the rider's path. r foam, g shape, b bubbles under the surface */
const V_TRAIL = HEAD + `layout(location=0)in vec2 p;layout(location=1)in vec4 a;layout(location=2)in float w;out vec4 vA;out float vW;void main(){vA=a;vW=w;gl_Position=vec4((p.x-(${X0}.))/${X1 - X0}.*2.-1.,p.y/${Z1}.,0.,1.);}`;
const F_TRAIL = HEAD + `in vec4 vA;in float vW;out vec4 o;uniform sampler2D uN;
void main(){float k=vA.x,d=vA.y,s=vA.z,v=vA.w,W=max(vW,.02);float u=clamp(abs(v)/W,0.,1.);float sg=sign(v);
 float age=clamp(d/46.,0.,1.);float n1=texture(uN,vec2(s*.055+abs(v)*.05,v*.05+sg*.31)).w,n2=texture(uN,vec2(s*.21+abs(v)*.17,v*.10+sg*.13)).w,n3=texture(uN,vec2(s*.61,v*.55)+.4).w;
 float n=n1*.36+n2*.38+n3*.26;float body=1.-pow(u,1.5);float den=body*(1.12-.80*pow(age,.55))+exp(-d*.55)*.5*(1.-u);
 float f=clamp(den-(1.-n)*1.02+.16,0.,1.2);float edge=exp(-pow((u-.80)/.12,2.))*(1.-age)*.45*smoothstep(.35,.7,n2);f=max(f,edge)*smoothstep(1.,.80,u);
 float core=exp(-pow(v/(.10+.35*W),2.));float rid=exp(-pow((abs(v)-W*.75)/(W*.28+.04),2.));float g=(-.075*core+.05*rid)*exp(-d/16.)*min(1.,W*2.5);
 o=vec4(f*k*(1.-age*age),g*k,body*k*exp(-d/15.),1.);}`;
const UVF = `vec2 huv(vec2 p){return vec2((p.x-(${X0}.))/${X1 - X0}.,(p.y+${Z1}.)/${2 * Z1}.);}`;
const V_LAKE = HEAD + `layout(location=0)in vec2 p;uniform sampler2D uH;uniform mat4 uVP;out vec3 vP;${UVF}
void main(){vec2 u=huv(p);float h=(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)?textureLod(uH,u,0.).x:0.;vP=vec3(p.x,h,p.y);gl_Position=uVP*vec4(vP,1.);}`;
const F_LAKE = HEAD + SKY + `in vec3 vP;out vec4 o;uniform sampler2D uH,uN,uRef,uT;uniform vec3 uEye;uniform vec2 uRes;uniform vec4 uF0;uniform vec2 uF2;uniform float uDist,uTime,uRip;${UVF}
void main(){vec2 u=huv(vP.xz);vec4 h=texture(uH,u),tr=texture(uT,u);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){h=vec4(0.);tr=vec4(0.);}else tr*=smoothstep(0.,.12,u.x);
 vec3 E=uEye-vP;float D=length(E);vec3 v=E/D;vec2 w=vec2(vP.x+uDist,vP.z);
 vec4 a=texture(uN,w*.017+vec2(uTime*.0012,uTime*.0009)),b=texture(uN,w.yx*.083-vec2(uTime*.004,0.)),c=texture(uN,w*.33+vec2(0.,uTime*.012));
 vec2 s=h.yz+(a.yz*.0085+b.zy*.0042*(.35+uRip)+c.yz*.0060*uRip)*mix(1.,.42,smoothstep(25.,160.,D));
 vec3 n=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(n,v),0.02);vec3 r=reflect(-v,n);r.y=abs(r.y)+.0005;
 float F=.035+.965*pow(1.-nv,5.);vec3 c0=sky(r,.16)*F;c0+=vec3(.50,.53,.57)*uF2.y*exp(-r.y*4.6)*(.5+.5*dot(normalize(r.xz+1e-5),normalize(uFw.xz)))*.11;
 vec2 fh=normalize(uFw.xz),rt=vec2(-fh.y,fh.x);vec2 off=vec2(dot(s,rt),dot(s,fh))*vec2(.16,.30)*clamp(9./D,.15,1.);vec4 m=texture(uRef,gl_FragCoord.xy/uRes+off);c0=c0*(1.-m.a)+m.rgb*F*1.05;
 /* a wave this clean lets a little light through near its top */
 c0+=vec3(.010,.014,.016)*smoothstep(.15,.85,vP.y)*(1.-F);
 /* the name of the sport, lying on the water as light. It bends with every ripple */
 if(uF2.x>.001){vec2 q=vP.xz-uF0.xy;vec2 t=vec2(dot(q,rt),dot(q,fh))+vec2(dot(s,rt),dot(s,fh))*vec2(.7,1.5);vec2 uv=vec2(t.x/uF0.z+.5,t.y/uF0.w);if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){float a=texture(uTxt,uv).r*uF2.x;float sh=.55+.45*uv.y;c0=mix(c0,vec3(.60,.62,.65)*sh*(1.-clamp(-dot(s,fh)*1.6,-.35,.6)),a*.92);}}
 /* bubbles under the surface, then foam on top */
 c0+=vec3(.12,.135,.15)*tr.b*.55;
 if(tr.r>.003){vec3 cw=c0,c1;float g=texture(uN,w*vec2(1.7,2.1)).w*.6+texture(uN,w*vec2(.5,.7)).w*.4;float l=.40+.55*max(dot(n,normalize(vec3(-.35,.75,.45))),0.);c0=mix(c0,vec3(.90,.94,1.)*l*(.45+.65*g),1.);c1=c0;float fine=texture(uN,w*vec2(.9,1.15)+.2).w*.62+texture(uN,w*vec2(3.1,3.6)).w*.38;c0=mix(cw,c0,smoothstep(.0,.30,tr.r*1.35-(1.-fine)*.62));}
 float f=h.w;if(f>.003){float g=texture(uN,w*vec2(.13,.42)).w*.50+texture(uN,w*vec2(.42,1.05)+.3).w*.32+texture(uN,w*vec2(1.9,2.6)).w*.18;float k=smoothstep(1.02-f*.80,1.36-f*.62,g+.20)*smoothstep(0.,.12,f);float l=.30+.42*max(dot(n,normalize(vec3(-.3,.75,.45))),0.);c0=mix(c0,vec3(.90,.94,1.)*l*(.30+.75*g),k*.90);}
 o=vec4(tone(c0),1.);}`;
const F_SKY = HEAD + SKY + `in vec2 q;out vec4 o;uniform mat4 uInv;uniform vec3 uEye;void main(){vec4 a=uInv*vec4(q*2.-1.,1.,1.);vec3 r=normalize(a.xyz/a.w-uEye);vec3 c=tone(sky(r,0.));o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.);}`;
const V_OBJ = HEAD + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 m;layout(location=3)in vec3 p2;layout(location=4)in vec3 n2;layout(location=5)in vec4 m2;
uniform mat4 uVP,uM;uniform float uMix,uFlip;out vec3 vP,vN;out vec4 vM;void main(){vec4 a=uM*vec4(mix(p,p2,uMix),1.);vP=a.xyz;vN=mat3(uM)*mix(n,n2,uMix);vM=mix(m,m2,uMix);gl_Position=uVP*vec4(a.x,a.y*uFlip,a.z,1.);}`;
const F_OBJ = HEAD + SKY + `in vec3 vP,vN;in vec4 vM;out vec4 o;uniform vec3 uEye;uniform float uFlip,uRaw;
void main(){if(uFlip<0.&&vP.y<-.02)discard;vec3 e=vec3(uEye.x,uEye.y*uFlip,uEye.z);vec3 n=normalize(vN),v=normalize(e-vP);if(dot(n,v)<0.)n=-n;vec3 a=vM.rgb;float g=vM.a;
 float nv=max(dot(n,v),0.);vec3 r=reflect(-v,n);float f=pow(1.-nv,5.);
 vec3 en=r.y>=0.?sky(r,2.6*(1.-g*.8)):sky(vec3(r.x,-r.y,r.z),2.6*(1.-g*.8))*(.07+.50*pow(1.-min(1.,-r.y),5.));en=mix(en,vec3(.10,.105,.11)*(.5+.5*r.y),g*.85);if(g>.40&&g<.44)en=vec3(.115,.122,.135)*pow(.5+.5*r.y,2.);
 float kd=max(dot(n,normalize(vec3(-.30,.80,.50))),0.);vec3 d=a*(kd*1.05+.16+.22*max(n.y,0.)+.10*max(dot(n,v),0.));
 float F0=max(a.r,max(a.g,a.b))>.35&&g<.1?1.:.045;if(uFlip<0.&&F0>.5)en*=.35;vec3 c=F0>.5?a*en*1.25+f*en*.3:d+en*(F0+(1.-F0)*f)*(1.-g*.45)*1.6;if(g>.40&&g<.44)c+=vec3(.55,.60,.68)*pow(1.-nv,2.6)*(.35+.65*smoothstep(-.4,.8,n.y))*(uFlip<0.?.3:.62);
 o=vec4(uRaw>.5?c:tone(c),1.);}`;
/* the riders: each point follows up to four bones. Suit, vest, hair and skin are painted by where a point sits on the standing body */
const V_BODY = HEAD + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 b;layout(location=3)in vec4 w;uniform mat4 uB[13];uniform mat4 uVP,uM;uniform float uFlip;out vec3 vP,vN,vR;
void main(){mat4 m=uB[int(b.x)]*w.x+uB[int(b.y)]*w.y+uB[int(b.z)]*w.z+uB[int(b.w)]*w.w;vec4 a=uM*(m*vec4(p,1.));vP=a.xyz;vN=mat3(uM)*(mat3(m)*n);vR=p;gl_Position=uVP*vec4(a.x,a.y*uFlip,a.z,1.);}`;
const F_BODY = HEAD + SKY + `in vec3 vP,vN,vR;out vec4 o;uniform vec3 uEye;uniform float uFlip,uRaw,uSkin,uHelm;
void main(){if(uFlip<0.&&vP.y<-.02)discard;vec3 e=vec3(uEye.x,uEye.y*uFlip,uEye.z);vec3 n=normalize(vN),v=normalize(e-vP);if(dot(n,v)<0.)n=-n;vec3 R=vR;float z=abs(R.z);
 float aw=fwidth(R.y)+.002;float arm=smoothstep(.0,.012,z-.19-max(0.,1.42-R.y)*.10)*step(.75,R.y);
 float alongArm=dot(vec2(z-.178,1.415-R.y),vec2(.6,.8));
 float skin=max(max(arm*smoothstep(.15,.15+aw,alongArm),smoothstep(.40+aw,.40,R.y)),smoothstep(1.500,1.500+aw,R.y));
 float hair=smoothstep(0.,.006,max(R.y-1.700-max(0.,.05-R.x)*.55,min(R.y-1.60,.004-R.x+(R.y-1.64)*.35)))*step(1.5,R.y);hair*=1.-step(.074,z)*step(R.y,1.672)*step(-.035,R.x);hair=max(hair,uHelm*step(1.5,R.y)*smoothstep(0.,.006,max(R.y-1.672,.030-R.x)));
 float vest=(1.-arm)*smoothstep(1.000,1.000+aw,R.y)*smoothstep(1.462,1.462-aw,R.y)*smoothstep(.150,.144,z*step(1.30,R.y)+0.);
 float seam=0.;for(int i=0;i<3;i++)seam+=smoothstep(.006+aw,.002,abs(R.y-1.09-float(i)*.095));seam+=smoothstep(.007,.003,z)*step(0.,R.x);
 vec3 a=mix(vec3(.0115,.012,.0135),vec3(.060,.062,.066),vest*(1.-.75*clamp(seam,0.,1.)));a=mix(a,vec3(uSkin)*vec3(1.02,1.,.975),skin);a=mix(a,mix(vec3(.018),vec3(.50),uHelm),hair);
 float wet=mix(mix(.55,.35,vest),.42,skin);float nv=max(dot(n,v),0.);vec3 r=reflect(-v,n);
 float key=max(dot(n,normalize(vec3(-.35,.62,.70))),0.),fill=max(dot(n,normalize(vec3(.8,.15,.4))),0.);float hemi=.5+.5*n.y;
 vec3 c=a*(key*1.55+fill*.30+hemi*.34+.05);
 float sp=pow(max(dot(r,normalize(vec3(-.35,.62,.70))),0.),18.);c+=vec3(.75,.80,.88)*(sp*.16*wet+pow(1.-nv,3.2)*(.14+.42*hemi)*mix(1.,.55,skin));
 if(uFlip<0.)c*=.75;o=vec4(uRaw>.5?c:tone(c),1.);}`;
const V_ROPE = HEAD + `uniform mat4 uVP;uniform vec3 uA,uB2;uniform vec2 uRes;uniform vec3 uC,uE2;uniform float uCurve,uPx,uSag,uFlip;out float vA;vec3 bz(float t){float k=1.-t;return k*k*k*uA+3.*k*k*t*uB2+3.*k*t*t*uC+t*t*t*uE2;}void main(){float t=float(gl_VertexID/2)/24.;vec3 p=mix(uA,uB2,t),q=mix(uA,uB2,t+.02);if(uCurve>.5){t*=t;p=bz(t);q=bz(t+.004);}p.y-=uSag*4.*t*(1.-t);q.y-=uSag*4.*(t+.02)*(.98-t);p.y*=uFlip;q.y*=uFlip;vec4 a=uVP*vec4(p,1.),b=uVP*vec4(q,1.);vec2 d=normalize((b.xy/b.w-a.xy/a.w)*uRes+1e-6);float w=max(uPx,.016*uRes.y/a.w*1.8);float s=float(gl_VertexID%2)*2.-1.;a.xy+=vec2(-d.y,d.x)*s*w/uRes*a.w;vA=s;gl_Position=a;}`;
const F_ROPE = HEAD + `in float vA;out vec4 o;uniform float uK,uRaw;void main(){float e=smoothstep(1.,.35,abs(vA));vec3 c=uRaw>.5?vec3(.60,.012,.03):vec3(.86,.075,.135);o=vec4(c*uK*e,uK*e);}`;
/* spray: every drop is thrown from a point and falls */
const V_DROP = HEAD + `uniform mat4 uVP;uniform vec4 uE[8];uniform vec4 uD[8];uniform vec4 uG[8];uniform float uTime,uFlow,uPx,uMist;uniform vec2 uRes;out float vA;out float vS;
vec4 h4(float n){return fract(sin(vec4(n,n+17.3,n+41.7,n+73.1))*vec4(43758.5453,22578.1459,19642.349,31415.926));}
void main(){int k=gl_VertexID%8;float id=float(gl_VertexID/8);vec4 E=uE[k],D=uD[k],G=uG[k];vec4 a=h4(id*1.37+float(k)*91.7);float life=G.y*(.45+.55*a.w);float ph=uTime/life+a.x;float cyc=floor(ph);float t=fract(ph)*life;vec4 b=h4(id*2.11+cyc*7.77+float(k)*13.1),c=h4(id*3.7+cyc*3.33+5.);
 vA=0.;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vS=uMist;if(E.w<=.001||a.z>min(1.,E.w))return;
 vec3 u=vec3(b.x+b.w-1.,b.y,c.x+c.y-1.);vec3 v=D.xyz*(.35+.75*b.z)+u*D.w;vec3 p=E.xyz+vec3((c.z-.5)*G.w,0.,(c.w-.5)*G.z)+v*t+vec3(-uFlow*t*.62,-4.905*t*t,0.);if(p.y<-.02)return;
 vec4 q=uVP*vec4(p,1.);if(q.w<.3)return;float l=t/life;float s=mix(.006+.017*pow(a.y,4.),.10+.30*a.y,uMist)*(1.+uMist*l*2.);float px=s*uPx/q.w;gl_PointSize=clamp(px,1.3,uMist>.5?150.:14.);vA=min(1.,px*px/1.7)*mix(.85*(1.-l*l),.030*sin(l*3.14),uMist)*min(1.,E.w);gl_Position=q;}`;
const F_DROP = HEAD + `in float vA,vS;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=vA*(vS>.5?pow(1.-r,2.):1.-r*.6);o=vec4(vec3(.90,.94,1.)*a,0.);}`;

function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h) + s.slice(0, 200)); gl.attachShader(p, h) }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name) } return {p, u} }
let P;
try { P = {noise: prog(FULL, F_NOISE), water: prog(FULL, F_WATER), lake: prog(V_LAKE, F_LAKE), sky: prog(FULL, F_SKY), obj: prog(V_OBJ, F_OBJ), trail: prog(V_TRAIL, F_TRAIL), body: prog(V_BODY, F_BODY), rope: prog(V_ROPE, F_ROPE), drop: prog(V_DROP, F_DROP)} } catch (e) { console.error(e); return null }
const none = gl.createVertexArray();
/* uniforms by name; numbers, vectors and matrices */
const set = (pr, o) => { for (const k in o) { const l = pr.u[k], v = o[k]; if (l == null) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 16 && k[1] !== 'E' && k[1] !== 'D' && k[1] !== 'G') gl.uniformMatrix4fv(l, false, v); else if (v.length >= 32) gl.uniform4fv(l, v); else gl['uniform' + v.length + 'fv'](l, v) } };
const tex = (w, h, inf, mip, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, inf, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t };
const MS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rbuf = (f, at, w, h) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return r };
const fbo = (t, w, h, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); f.r = r } gl.bindFramebuffer(gl.FRAMEBUFFER, null); return f };
const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) };
const sam = (pr, m) => { for (const k in m) if (pr.u[k] != null) gl.uniform1i(pr.u[k], m[k]) };
const full = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3) };

const tN = tex(512, 512, gl.RGBA16F, true, gl.REPEAT); { const f = fbo(tN, 512, 512); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, 512, 512); gl.useProgram(P.noise.p); full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind(0, tN); gl.generateMipmap(gl.TEXTURE_2D) }
const tH = tex(HW, HH, gl.RGBA16F, true), fH = fbo(tH, HW, HH), tL = tex(TWX, TWZ, gl.RGBA16F, true), fL = fbo(tL, TWX, TWZ);
/* the ribbon: two edges and a middle per point, seven numbers each */
const RN = 260, RB = new Float32Array(RN * 3 * 7), rVao = gl.createVertexArray(), rBuf = gl.createBuffer(); { gl.bindVertexArray(rVao); gl.bindBuffer(gl.ARRAY_BUFFER, rBuf); gl.bufferData(gl.ARRAY_BUFFER, RB.byteLength, gl.DYNAMIC_DRAW); for (const [l, n, o] of [[0, 2, 0], [1, 4, 8], [2, 1, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, o) } const I = []; for (let i = 0; i + 1 < RN; i++) for (const j of [0, 1]) { const a = i * 3 + j, b = a + 3; I.push(a, a + 1, b, a + 1, b + 1, b) } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null) }
let tR, fR, fM, rw = 0, rh = 0; const refSize = (w, h) => { if (w === rw && h === rh) return; if (tR) { gl.deleteTexture(tR); gl.deleteFramebuffer(fR); fM.r.forEach(r => gl.deleteRenderbuffer(r)); gl.deleteFramebuffer(fM) } rw = w; rh = h; tR = tex(w, h, gl.RGBA8, false); fR = fbo(tR, w, h); fM = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fM); fM.r = [rbuf(gl.RGBA8, gl.COLOR_ATTACHMENT0, w, h), rbuf(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT, w, h)]; gl.bindFramebuffer(gl.FRAMEBUFFER, null) };
/* words on the horizon */
const TW = small ? 1024 : 2048, TH = TW / 4, tT = gl.createTexture(), cv = document.createElement('canvas'), cx = cv.getContext('2d'); cv.width = TW; cv.height = TH; let word = null, wide = 1;
bind(0, tT); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
function setWord(t, again) { if (t === word && !again) return; word = t; cx.fillStyle = '#000'; cx.fillRect(0, 0, TW, TH); cx.fillStyle = '#fff'; let s = TH * 1.30; const f = () => { cx.font = `600 expanded ${s}px Archivo, "Helvetica Neue", Arial, sans-serif`; try { cx.letterSpacing = (-s * .035) + 'px' } catch (e) { } }; f(); cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; const w = cx.measureText(t).width; if (w > TW * .98) { s *= TW * .98 / w; f() } wide = Math.min(1, cx.measureText(t).width / TW); cx.fillText(t, TW / 2, TH * .998);
  bind(0, tT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false) }

/* ---------- shapes ---------- */
const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b };
const attr = (b, o) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [l, n, f] of [[o, 3, 0], [o + 1, 3, 12], [o + 2, 4, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, f) } };
const vaoOf = (a, b, ib) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(a, 0); attr(b, 3); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return v };
/* shapes are made one at a time, just before they are needed */
const rigs = {}, make = k => { if (rigs[k]) return; const g = K.RIGS[k](); gl.bindVertexArray(null); const b = buf(g.v), i = buf(g.i, gl.ELEMENT_ARRAY_BUFFER); rigs[k] = {vao: vaoOf(b, b, i), n: g.i.length} }
let rider = null; const makeRider = () => { if (rider) return; const g = window.WAKE_BODY.model(), v = gl.createVertexArray(); gl.bindVertexArray(v); buf(g.v); for (const [l, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 4, 40]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 56, o) } buf(g.i, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); rider = {vao: v, n: g.i.length} };
const lake = (() => { const ax = (a, b, n, far) => { const o = far.map(f => a - f).reverse(); for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); return o.concat(far.map(f => b + f)) }; const far = [6, 20, 60, 160, 420, 1200], xs = ax(X0, X1, small ? 300 : 520, far), zs = ax(-Z1, Z1, small ? 150 : 260, far), v = new Float32Array(xs.length * zs.length * 2), I = new Uint32Array((xs.length - 1) * (zs.length - 1) * 6); let n = 0, k = 0;
  for (const x of xs) for (const z of zs) { v[n++] = x; v[n++] = z } const W = zs.length; for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < W; j++) { const a = i * W + j; I.set([a, a + 1, a + W, a + 1, a + W + 1, a + W], k); k += 6 }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); buf(I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return {vao, n: I.length} })();
const invert = m => { const a = Array.from(m), n = 4, r = Array.from({length: 4}, (_, i) => Array.from({length: 8}, (_, j) => j < 4 ? a[j * 4 + i] : +(j - 4 === i))); for (let i = 0; i < n; i++) { let p = i; for (let k = i; k < n; k++) if (Math.abs(r[k][i]) > Math.abs(r[p][i])) p = k; [r[i], r[p]] = [r[p], r[i]]; const d = r[i][i]; r[i] = r[i].map(v => v / d); for (let k = 0; k < n; k++) if (k !== i) { const f = r[k][i]; r[k] = r[k].map((v, j) => v - f * r[i][j]) } } const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[j * 4 + i] = r[i][j + 4]; return o };

function draw(S) {
  const W = canvas.width, H = canvas.height, c = S.cam, D = Math.PI / 180;
  const eye = V.add(c.at, V.mul([Math.sin(c.yaw * D) * Math.cos(c.pitch * D), Math.sin(c.pitch * D), Math.cos(c.yaw * D) * Math.cos(c.pitch * D)], c.dist)); eye[1] = Math.max(eye[1], .32);
  const fw = V.norm(V.sub(c.at, eye)), pr = persp(c.fov * D, W / H, .3, 2500, c.ox, c.oy), VP = mm(pr, look(eye, c.at));
  setWord(S.word);
  /* 1. the lines, then the shape of the water */
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, fL); gl.viewport(0, 0, TWX, TWZ); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  if (S.trails.length) { gl.useProgram(P.trail.p); bind(1, tN); sam(P.trail, {uN: 1}); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.bindVertexArray(rVao); gl.bindBuffer(gl.ARRAY_BUFFER, rBuf);
    for (const t of S.trails) { let k = 0; const a = t.pts; for (let i = 0; i < RN; i++) { const p = a[i], b = a[Math.min(RN - 1, i + 1)], c = a[Math.max(0, i - 1)]; let nx = -(c[1] - b[1]), nz = c[0] - b[0]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const g = .010 * p[5] + .10 * (1 - Math.exp(-p[5] / 4)), l = p[2] * Math.min(1, .35 + p[5] / 2.5) + g, r = p[3] * Math.min(1, .35 + p[5] / 2.5) + g;
        for (const [o, w] of [[-l, l], [0, 0], [r, r]]) { RB.set([p[0] + nx * o, p[1] + nz * o + t.off, p[4], p[5], p[6] % 4000 + t.off * 7, o, o ? w : (l + r) / 2], k); k += 7 } } gl.bufferSubData(gl.ARRAY_BUFFER, 0, RB); gl.drawElements(gl.TRIANGLES, (RN - 1) * 12, gl.UNSIGNED_SHORT, 0) } gl.blendEquation(gl.FUNC_ADD) }
  bind(4, tL); gl.generateMipmap(gl.TEXTURE_2D); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fH); gl.viewport(0, 0, HW, HH); gl.useProgram(P.water.p); bind(1, tN); bind(4, tL); sam(P.water, {uN: 1, uT: 4}); set(P.water, S.water); full(); bind(0, tH); gl.generateMipmap(gl.TEXTURE_2D);
  const half = Math.tan(c.fov * D / 2), nh = Math.min(c.word[1], c.wmax * W / H / 4 / wide) * half * 2, nw = nh * 4, common = {uVP: VP, uEye: eye, uFw: fw, uGlow: S.glow, uNum: [c.word[0] * half * 2 * W / H, nw, nh, S.flat ? 0 : S.wordA], uRes: [W, H], uDist: S.water.uDist, uTime: S.water.uTime, uRip: S.rip};
  const things = (flip, raw) => {
    gl.useProgram(P.obj.p); bind(2, tT); sam(P.obj, {uTxt: 2}); set(P.obj, {...common, uNum: flip < 0 ? [0, 1, 1, 0] : common.uNum, uFlip: flip, uRaw: raw});
    const go = (o, M, mix = 0) => { set(P.obj, {uM: M, uMix: mix}); gl.bindVertexArray(o.vao); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0) };
    for (const r of S.rigs) make(r.key); gl.useProgram(P.obj.p); for (const r of S.rigs) go(rigs[r.key], mm(T(...r.pos), mm(RY(r.yaw || 0), mm(RZ(r.pitch || 0), RX(r.roll || 0)))));
    if (S.people.length) { makeRider(); gl.useProgram(P.body.p); bind(2, tT); sam(P.body, {uTxt: 2}); set(P.body, {...common, uFlip: flip, uRaw: raw}); gl.bindVertexArray(rider.vao);
      for (const r of S.people) { const k = r.size || 1, z = new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]); gl.uniformMatrix4fv(P.body.u.uB, false, r.bones); set(P.body, {uM: mm(mm(T(...r.pos), mm(RY(r.yaw || 0), mm(RZ(r.pitch || 0), RX(r.roll || 0)))), z), uSkin: r.skin, uHelm: r.helm || 0}); gl.drawElements(gl.TRIANGLES, rider.n, gl.UNSIGNED_INT, 0) } }
    gl.useProgram(P.rope.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(none); set(P.rope, {uVP: VP, uRes: [W, H], uFlip: flip, uPx: Math.max(1.2, H / 620), uRaw: raw});
    for (const r of S.ropes) { set(P.rope, {uA: r.a, uB2: r.b, uC: r.c || r.a, uE2: r.d || r.a, uCurve: r.c ? 1 : 0, uSag: r.sag, uK: r.k}); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 50) } gl.disable(gl.BLEND) };
  /* 2. the reflection */
  refSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); gl.bindFramebuffer(gl.FRAMEBUFFER, fM); gl.viewport(0, 0, rw, rh); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); things(-1, 1); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fM); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fR); gl.blitFramebuffer(0, 0, rw, rh, 0, 0, rw, rh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  /* 3. the picture */
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.useProgram(P.sky.p); bind(2, tT); sam(P.sky, {uTxt: 2}); set(P.sky, {...common, uInv: invert(VP)}); full();
  gl.enable(gl.DEPTH_TEST); gl.useProgram(P.lake.p); bind(0, tH); bind(1, tN); bind(2, tT); bind(3, tR); bind(4, tL); sam(P.lake, {uH: 0, uN: 1, uTxt: 2, uRef: 3, uT: 4}); set(P.lake, common);
  { /* the name fills the width of the picture at the distance where it lies */ const fh = V.norm([fw[0], 0, fw[2]]), g = V.add(V.add([c.at[0], 0, c.at[2]], V.mul(fh, S.off)), V.mul([-fh[2], 0, fh[0]], W < H ? -.05 * S.off - .3 : S.side)), far = V.dot(V.sub(g, eye), fw), ww = 2 * far * half * W / H * (W < H ? .76 : S.size) / wide, tall = ww / 4 / Math.max(.30, Math.sin(Math.atan2(eye[1], far)));
    const cap = far * half * 1.1 / Math.max(.30, Math.sin(Math.atan2(eye[1], far))), k = Math.min(1, cap / tall); set(P.lake, {uF0: [g[0], g[2], ww * k, tall * k], uF2: [S.flat ? S.wordA : 0, S.flat]}) }
   gl.bindVertexArray(lake.vao); gl.drawElements(gl.TRIANGLES, lake.n, gl.UNSIGNED_INT, 0);
  things(1, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.useProgram(P.drop.p); gl.bindVertexArray(none); const E = new Float32Array(32), Dd = new Float32Array(32), G = new Float32Array(32); S.spray.slice(0, 8).forEach((e, i) => { E.set([...e.at, e.k], i * 4); Dd.set([...e.v, e.spread], i * 4); G.set([0, e.life, e.wide || .1, e.long || .1], i * 4) });
  set(P.drop, {uVP: VP, uE: E, uD: Dd, uG: G, uTime: S.water.uTime, uFlow: S.flow, uPx: H / 2 / half, uRes: [W, H], uMist: 0}); gl.drawArrays(gl.POINTS, 0, small ? 9000 : 20000); set(P.drop, {uMist: 1}); gl.drawArrays(gl.POINTS, 0, small ? 500 : 1000);
  gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
return {draw, prepare: () => { if (!rider) { makeRider(); return true } const k = Object.keys(K.RIGS).find(k => !rigs[k]); if (k) make(k); return !!k }, refresh: () => { const w = word; if (w != null) setWord(w, true) }, get wide() { return wide }};
};
