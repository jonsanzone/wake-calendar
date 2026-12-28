/* Draws the lake, the boards and the lines they leave (WebGL 2, no libraries).
   The shape of the water and the white line behind each board are worked out on every frame, then lit like polished black paint.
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

/* the piece of lake that gets a computed shape, in meters: uW holds its back, its front and its half width. It moves in close with the camera, so the water stays sharp */
const HW = small ? 896 : 1536, HH = small ? 384 : 640, TWX = small ? 1536 : 2560, TWZ = small ? 640 : 1088;

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
/* the lake at first light: black sky, a low band of cold light, a tree line, and the words standing on the horizon */
const SKY = `uniform sampler2D uTxt;uniform vec4 uNum;uniform vec3 uFw;uniform float uGlow;uniform vec3 uSun;float soft=.0014;const vec3 WARM=vec3(1.,.74,.47);
float hash1(float n){return fract(sin(n)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash1(i),hash1(i+1.),f);}
vec3 sky(vec3 r,float refl){float e=max(r.y,0.);float az=atan(r.z,r.x);vec2 fh=normalize(uFw.xz);
 float lobe=.42+.58*pow(max(0.,.5+.5*dot(normalize(r.xz+1e-5),fh)),2.);
 float mu=max(dot(normalize(vec3(r.x,e,r.z)),uSun),0.),ma=max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.);
 vec3 c=vec3(.0030,.0036,.0048)+vec3(.36,.45,.58)*uGlow*lobe*(exp(-e*16.)*.17+exp(-e*4.5)*.040);
 c+=WARM*(pow(ma,9.)*exp(-e*15.)*.50+pow(ma,3.)*exp(-e*9.)*.075+pow(mu,22.)*.075+pow(mu,180.)*.42);c+=vec3(1.,.90,.74)*pow(mu,mix(5200.,900.,smoothstep(.0014,.03,soft)))*mix(9.,4.,smoothstep(.0014,.03,soft));
 float t=.0105+.017*n1(az*5.+3.)+.009*n1(az*23.)+.0042*n1(az*120.)+.0022*n1(az*330.);
 float tr=smoothstep(t+soft,t-soft,e);c=mix(c,vec3(.0055,.0060,.0070)+(vec3(.030,.034,.040)+WARM*.16*pow(ma,24.))*uGlow*exp(-e*130.),tr);
 float fw=dot(r.xz,fh);if(uNum.w>.001&&fw>.05){vec2 rt=vec2(-fh.y,fh.x);vec2 q=vec2(dot(r.xz,rt)/fw-uNum.x,e/fw);vec2 uv=vec2(q.x/uNum.y+.5,q.y/uNum.z);
  if(uv.x>0.&&uv.x<1.&&uv.y<1.){float a=texture(uTxt,uv).r*uNum.w;c=mix(c,mix(vec3(.95,.93,.90)*.85,vec3(.62,.66,.72)*.34,smoothstep(0.,1.,uv.y)),a);}}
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
const F_WATER = HEAD + `in vec2 q;out vec4 o;uniform sampler2D uN,uT;uniform vec3 uW;uniform float uDist,uTime;uniform vec4 uTr,uV,uS,uF;
vec2 water(vec2 p){float d=-p.x,D=max(d,0.),foam=0.,h=0.;float on=smoothstep(-.2,.9,d);
 vec4 nA=texture(uN,vec2(p.x+uDist,p.y)*.105+uTime*.004),nB=texture(uN,vec2(p.x+uDist,p.y)*.031),nC=texture(uN,vec2(p.x+uDist*.93,p.y)*.31+uTime*.01);
 /* waves that follow the boat: their length depends only on speed */
 h+=uTr.x*cos(uTr.y*(d-uTr.w))*exp(-D/uTr.z)*exp(-pow(p.y/(1.9+.20*D),2.))*on;
 /* A wake for a rope. The two sheets of water off the hull close behind the boat in a thin white seam, burst upward where they meet (uF.w meters back),
    and open again as two ramps: glassy inside, white and peeling along the top. Outside them run the paler bands the hull pushes aside */
 float k0=1.-uS.z,bk=uF.w;if(k0>.01){
  float w=uV.x+uV.y*D+.12*(nB.x-.45)*min(D*.12,1.),a=abs(p.y)-w,I=uS.x,O=uS.y;float cr=a<0.?exp(-pow(-a/I,1.4)):exp(-pow(a/O,2.));cr-=.45*exp(-pow((a+2.2*I)/(1.4*I),2.));
  float env=smoothstep(bk*.25,bk*1.15,d)*exp(-max(d-bk,0.)/uV.w);float peel=smoothstep(.36,.60,nA.x+.10*sin(D*1.1+p.y));h+=k0*uV.z*cr*env*(1.+.10*(nC.x-.5));
  float an=max(a,0.);h+=k0*uV.z*.17*sin(an*2.2-D*.55-1.2)*exp(-an/3.4)*smoothstep(.5,1.8,an)*smoothstep(1.,6.,d)*exp(-D/(uV.w*1.6));
  foam+=k0*uF.z*env*(1.15*smoothstep(-.16,.02,a)*smoothstep(.30+.75*peel,.02,a)+.40*smoothstep(-.1,.3,a)*smoothstep(2.0,.4,a)*exp(-D/24.));
  float q=abs(p.y)-(w+1.7+.085*D);foam+=k0*uF.x*.95*exp(-q*q/(.10+.030*D))*smoothstep(1.,14.,d+3.*nA.x)*exp(-D/20.);h+=k0*uF.x*.10*exp(-q*q/.35)*(nA.x+nC.x)*exp(-D/16.);
  float seam=mix(.07,.36,clamp(d/bk,0.,1.)),bu=exp(-pow((d-bk)/(bk*.34),2.));foam+=k0*uF.x*1.2*exp(-pow(p.y/seam,2.))*smoothstep(.0,3.,d)*smoothstep(bk*1.5,bk,d);foam+=k0*uF.x*1.3*bu*exp(-pow(p.y/(.40+uF.y*.6),2.));
  h+=k0*uF.x*uF.y*bu*exp(-pow(p.y/.42,2.))*(.55+.75*nA.x+.5*nC.x)-k0*uF.x*uF.y*.55*exp(-pow((d-bk*.45)/(bk*.33),2.))*exp(-pow((abs(p.y)-.75)/.6,2.));
  foam+=k0*uF.x*.36*exp(-pow(p.y/(w*.42+.1),2.))*smoothstep(bk,bk*1.5,d)*exp(-(D-bk)/9.);}
 /* A wave for surfing. Its top runs just off the middle: white wash is heaped behind it, and in front the water falls away in one clean, hollow wall.
    Farther back the wall bends outward and breaks */
 if(uS.z>.01){float g=.42-.045*D-.050*pow(clamp(d-4.4,0.,4.6),2.)-.46*max(d-9.,0.);float e=p.y+g*-1.+.10*(nB.x-.45);float I=uS.x*(1.+.05*D);
  float body=e>0.?exp(-pow(e/I,1.55)):.62+.38*exp(-e*e/.8);body*=e>0.?1.:exp(-pow(max(-e-.5,0.)/2.3,2.));body-=.36*exp(-pow((e-2.15*I)/(1.1*I),2.));
  float env=smoothstep(-.4,2.5,d)*exp(-pow(max(d-5.,0.)/uV.w,1.4)),br=smoothstep(bk-.4,bk+2.0,d);h+=uS.z*uV.z*body*env;
  float edge=.05*sin(d*2.3)+.16*(nA.x-.5)+.10*(nC.x-.5);foam+=uS.z*1.25*smoothstep(.10,-.22,e+edge)*smoothstep(-4.6,-2.4,e)*smoothstep(-.1,.7,d)*exp(-D/20.);h+=uS.z*.36*(nA.x*.7+nC.x*.5-.62)*smoothstep(.0,-.6,e)*smoothstep(-4.2,-2.4,e)*exp(-D/13.);
  foam+=uS.z*br*1.35*smoothstep(1.55+.10*D,.75,e+edge*3.)*smoothstep(-.6,.1,e)*exp(-max(d-bk-3.,0.)/9.);h+=uS.z*br*(.55*nA.x+.35*nC.x-.30)*exp(-pow((e-.35)/.8,2.))*exp(-max(d-bk,0.)/7.);
  foam+=uS.z*.66*smoothstep(1.9,2.7,e)*smoothstep(6.4,3.6,e)*smoothstep(-.2,2.,d)*exp(-D/16.)*(.55+.9*nA.x);h+=uS.z*.07*(nC.x-.5)*smoothstep(1.6,2.6,e)*smoothstep(6.,4.,e)*exp(-D/14.);
  float an=max(e-3.,0.);h+=uS.z*.12*sin(an*1.9-D*.6)*exp(-an/3.)*smoothstep(0.,1.4,an)*smoothstep(1.,6.,d)*exp(-D/22.);}
 /* the groove and ridges of the line drawn by the board */
 h+=texture(uT,(p-vec2(uW.x,-uW.z))/vec2(uW.y-uW.x,2.*uW.z)).g;
 h+=(nB.x-.45)*.08;
 return vec2(h,foam);}
void main(){vec2 p=vec2(mix(uW.x,uW.y,q.x),mix(-uW.z,uW.z,q.y));float e=(uW.y-uW.x)/1500.;vec2 a=water(p),b=water(p+vec2(e,0)),c=water(p+vec2(0,e));
 vec2 m=smoothstep(vec2(0.),vec2(.12,.10),q)*smoothstep(vec2(0.),vec2(.06,.10),1.-q);float k=m.x*m.y;o=vec4(a.x*k,(b.x-a.x)/e*k,(c.x-a.x)/e*k,clamp(a.y,0.,1.6)*k);}`;
/* the white line: a ribbon laid along the rider's path. r foam, g shape, b bubbles under the surface */
const V_TRAIL = HEAD + `uniform vec3 uW;layout(location=0)in vec2 p;layout(location=1)in vec4 a;layout(location=2)in float w;out vec4 vA;out float vW;void main(){vA=a;vW=w;gl_Position=vec4((p.x-uW.x)/(uW.y-uW.x)*2.-1.,p.y/uW.z,0.,1.);}`;
const F_TRAIL = HEAD + `in vec4 vA;in float vW;out vec4 o;uniform sampler2D uN;
void main(){float k=vA.x,d=vA.y,s=vA.z,v=vA.w,W=max(vW,.02);float u=clamp(abs(v)/W,0.,1.);float sg=sign(v);
 float age=clamp(d/46.,0.,1.);float n1=texture(uN,vec2(s*.055+abs(v)*.05,v*.05+sg*.31)).w,n2=texture(uN,vec2(s*.21+abs(v)*.17,v*.10+sg*.13)).w,n3=texture(uN,vec2(s*.61,v*.55)+.4).w;
 float n=n1*.36+n2*.38+n3*.26;float body=1.-pow(u,1.5);float den=body*(1.12-.80*pow(age,.55))+exp(-d*.55)*.5*(1.-u);
 float f=clamp(den-(1.-n)*1.02+.16,0.,1.2);float edge=exp(-pow((u-.80)/.12,2.))*(1.-age)*.45*smoothstep(.35,.7,n2);f=max(f,edge)*smoothstep(1.,.80,u);
 float core=exp(-pow(v/(.10+.35*W),2.));float rid=exp(-pow((abs(v)-W*.75)/(W*.28+.04),2.));float g=(-.075*core+.05*rid)*exp(-d/16.)*min(1.,W*2.5);
 o=vec4(f*k*(1.-age*age),g*k,body*k*exp(-d/15.),1.);}`;
const UVF = `uniform vec3 uW;uniform vec4 uL;float lip(float d){return uL.x*smoothstep(uL.y-3.2,uL.y-.4,d)*(1.-smoothstep(uL.y+1.2,uL.y+3.6,d));}vec2 huv(vec2 p){return vec2((p.x-uW.x)/(uW.y-uW.x),(p.y+uW.z)/(2.*uW.z));}`;
const V_LAKE = HEAD + `layout(location=0)in vec4 g;uniform sampler2D uH;uniform mat4 uVP;out vec3 vP;out vec2 vQ;${UVF}
void main(){vec2 p=vec2(mix(uW.x,uW.y,g.x)+g.z,mix(-uW.z,uW.z,g.y)+g.w);vec2 u=huv(p);float h=(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)?textureLod(uH,u,0.).x:0.;vQ=p;float up=max(h,0.);vP=vec3(p.x,h-.10*lip(-p.x)*smoothstep(uL.z*.75,uL.z,h),p.y+lip(-p.x)*up*up);gl_Position=uVP*vec4(vP,1.);}`;
const F_LAKE = HEAD + SKY + `in vec3 vP;in vec2 vQ;out vec4 o;uniform sampler2D uH,uN,uRef,uT;uniform vec3 uEye;uniform vec2 uRes;uniform vec4 uF0;uniform vec2 uF2;uniform float uDist,uTime,uRip;${UVF}
void main(){vec2 u=huv(vQ);vec4 h=texture(uH,u),tr=texture(uT,u);float hill=smoothstep(.03,.25,length(h.yz));if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){h=vec4(0.);tr=vec4(0.);}else tr*=smoothstep(0.,.12,u.x);
 vec3 E=uEye-vP;float D=length(E);soft=mix(.012,.055,smoothstep(6.,90.,D));vec3 v=E/D;vec2 w=vec2(vQ.x+uDist,vQ.y);{float j=1.+2.*lip(-vQ.x)*max(h.x,0.)*h.z;h.z/=abs(j)<.12?(j<0.?-.12:.12):j;}h.yz=clamp(h.yz,-6.,6.);
 vec4 a=texture(uN,w*.017+vec2(uTime*.0012,uTime*.0009)),b=texture(uN,w.yx*.083-vec2(uTime*.004,0.)),c=texture(uN,w*.33+vec2(0.,uTime*.012));
 vec2 s=h.yz+(a.yz*.0085+b.zy*.0042*(.35+uRip)+c.yz*.0060*uRip)*mix(1.,.16,smoothstep(14.,120.,D));
 float fc=smoothstep(.25,1.1,abs(h.z))*(1.-smoothstep(.1,.5,h.w));vec4 k1=texture(uN,vec2(w.x*.020,w.y*.42+w.x*.05));s.y+=(k1.z*.012)*fc;s+=(b.yz*.004)*fc;
 vec3 n=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(n,v),0.02);vec3 r=reflect(-v,n);r.y=abs(r.y)+.0005;soft+=.07*hill;
 float F=.035+.965*pow(1.-nv,5.);vec3 c0=sky(r,.16)*F;c0+=vec3(.36,.42,.50)*uF2.y*exp(-r.y*4.6)*(.5+.5*dot(normalize(r.xz+1e-5),normalize(uFw.xz)))*.05;
 vec2 fh=normalize(uFw.xz),rt=vec2(-fh.y,fh.x);vec2 off=vec2(dot(s,rt),dot(s,fh))*vec2(.16,.30)*clamp(9./D,.15,1.);vec4 m=texture(uRef,gl_FragCoord.xy/uRes+off);c0=c0*(1.-m.a)+m.rgb*F*1.05;
 /* a wave this clean lets a little light through near its top */
 /* the sun is behind the wave: near the top, where the water is thin, light comes straight through it */
 float thru=pow(max(dot(-v,uSun),0.),2.5),thin=smoothstep(.10,1.10,vP.y)*smoothstep(.25,1.3,length(h.yz));c0+=(vec3(.006,.062,.060)+vec3(.16,.23,.15)*pow(thin,3.5))*pow(thin,2.6)*(.16+1.5*thru)*(1.-F);
 /* glitter */
 vec3 hv=normalize(v+uSun);vec4 d1=texture(uN,w*.95+uTime*.03),d2=texture(uN,w.yx*2.3-uTime*.02);vec3 ng=normalize(n+vec3(-(d1.y+d2.y*.6),0.,-(d1.z+d2.z*.6))*mix(.030,.012,smoothstep(8.,70.,D)));c0+=vec3(1.,.82,.58)*pow(max(dot(ng,hv),0.),mix(1500.,240.,smoothstep(6.,70.,D)))*mix(7.,1.4,smoothstep(6.,70.,D))*(1.-smoothstep(.05,.5,h.w));
 /* a standing wave is stretched glass: water runs up it in long threads, and it holds a soft light along its shoulder */
 {float wall=smoothstep(.18,.95,length(h.yz))*(1.-smoothstep(.05,.45,h.w));vec2 fl=vec2(w.x*.030+vQ.y*.05,vQ.y*1.05-vQ.x*.10);float th=texture(uN,fl+a.x*.05).w*.6+texture(uN,fl*vec2(2.6,2.4)+.3).w*.4;
  float hi=smoothstep(-.25,1.05,vP.y);c0+=wall*vec3(.020,.030,.032)*(.05+.95*hi*hi*hi)*(.12+1.25*smoothstep(.46,.84,th))*(.35+.65*smoothstep(-.6,.5,n.x+.25));}
 /* the name of the sport, lying on the water as light. It bends with every ripple */
 if(uF2.x>.001){vec2 q=vP.xz-uF0.xy;vec2 t=vec2(dot(q,rt),dot(q,fh))+vec2(dot(s,rt),dot(s,fh))*vec2(.7,1.5);vec2 uv=vec2(t.x/uF0.z+.5,t.y/uF0.w);if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){float a=texture(uTxt,uv).r*uF2.x;float sh=.55+.45*uv.y;c0=mix(c0,vec3(.60,.62,.65)*sh*(1.-clamp(-dot(s,fh)*1.6,-.35,.6)),a*.92);}}
 /* bubbles under the surface, then foam on top */
 c0+=vec3(.12,.135,.15)*tr.b*.55;
 if(tr.r>.003){vec3 cw=c0,c1;float g=texture(uN,w*vec2(1.7,2.1)).w*.6+texture(uN,w*vec2(.5,.7)).w*.4;float l=.40+.55*max(dot(n,normalize(vec3(-.35,.75,.45))),0.);c0=mix(c0,(vec3(.42,.49,.58)*.42*l+vec3(1.,.87,.70)*(.16+.75*pow(max(dot(n,normalize(vec3(uSun.x,.55,uSun.z))),0.),2.)))*(.40+.80*g),1.);c1=c0;float fine=texture(uN,w*vec2(.9,1.15)+.2).w*.62+texture(uN,w*vec2(3.1,3.6)).w*.38;c0=mix(cw,c0,smoothstep(.0,.30,tr.r*1.30-(1.-fine)*.86));}
 float f=h.w;if(f>.003){vec2 wp=w+vec2(b.x,c.x)*.5-.25;float n1=texture(uN,wp*vec2(.10,.24)).w,n2=texture(uN,wp*vec2(.34,.62)+.3).w,n3=texture(uN,wp*vec2(1.3,1.7)+.7).w,n4=texture(uN,wp*vec2(3.7,4.1)).w;float g=n1*.34+n2*.32+n3*.22+n4*.12;
  float k=smoothstep(.98-f*.78,1.22-f*.60,g+.22)*smoothstep(.04,.38,f),thick=smoothstep(.55,1.15,f);vec4 bu=texture(uN,wp*.9),bv=texture(uN,wp*2.7);vec3 nf=normalize(vec3(-s.x-bu.y*.085-bv.y*.040,1.,-s.y-bu.z*.085-bv.z*.040));
  float l=.20+.62*max(dot(nf,normalize(vec3(-.35,.70,.50))),0.);l*=.50+.62*mix(n3*.5+n4*.5,1.,.25);c0+=vec3(.10,.125,.135)*smoothstep(0.,.7,f)*.45*(1.-k);c0=mix(c0,(vec3(.40,.47,.56)*(.16+.34*l)+vec3(1.,.86,.68)*(.10+1.25*pow(max(dot(nf,normalize(vec3(uSun.x,.42,uSun.z))),0.),2.2))*(.35+.75*n3)+vec3(1.,.80,.56)*.55*pow(max(dot(ng,hv),0.),40.))*(.62+.38*thick)*mix(.55,1.,smoothstep(.35,.75,n2*.6+n3*.4)),k*(.80+.18*thick));}
 o=vec4(tone(c0),1.);}`;
const F_SKY = HEAD + SKY + `in vec2 q;out vec4 o;uniform mat4 uInv;uniform vec3 uEye;void main(){vec4 a=uInv*vec4(q*2.-1.,1.,1.);vec3 r=normalize(a.xyz/a.w-uEye);vec3 c=tone(sky(r,0.));o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.);}`;
const V_OBJ = HEAD + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 m;layout(location=3)in vec3 p2;layout(location=4)in vec3 n2;layout(location=5)in vec4 m2;
uniform mat4 uVP,uM;uniform float uMix,uFlip;out vec3 vP,vN,vR;out vec4 vM;void main(){vR=p;vec4 a=uM*vec4(mix(p,p2,uMix),1.);vP=a.xyz;vN=mat3(uM)*mix(n,n2,uMix);vM=mix(m,m2,uMix);gl_Position=uVP*vec4(a.x,a.y*uFlip,a.z,1.);}`;
/* finishes. vM.a above 2 means a painted board: x is tail to nose, y is side to side, z is top (1) or base (0) */
const F_OBJ = HEAD + SKY + `in vec3 vP,vN,vR;in vec4 vM;out vec4 o;uniform sampler2D uN;uniform vec3 uEye;uniform float uFlip,uRaw;
float ln(float d,float w){float a=fwidth(d)*.8+1e-5;return smoothstep(w+a,w-a,abs(d));}
float st(float a,float b){float w=fwidth(b)*.8+1e-5;return smoothstep(a-w,a+w,b);}
/* molded foam grip: fine grooves with a soft bevel around each pad */
float box(float a,float b){float R=.028;return min(min(a,b),R-length(max(R-vec2(a,b),0.)));}
vec4 pad(vec4 c,vec2 p,float inn,float dir){float m=st(0.,inn);if(m<.002)return c;float g=dir<.5?abs(fract(p.x*58.)-.5):dir<1.5?abs(fract((p.x+abs(p.y)*.75)*50.)-.5):max(abs(fract((p.x+p.y)*36.)-.5),abs(fract((p.x-p.y)*36.)-.5));
 float fine=smoothstep(.9,.25,fwidth(p.x*58.)*2.),gr=mix(.72,smoothstep(.10,.34,g),fine);vec3 k=vec3(.030,.031,.034)*(.45+.55*gr);k=mix(k,vec3(.060),smoothstep(.009,.0,inn));return mix(c,vec4(k,.82),m);}
float bars(float x,float n,float w){float a=min(fwidth(x*n)*.8+1e-4,.25);return smoothstep(w+a,w-a,abs(fract(x*n)-.5));}
vec4 paint(int k,float t,float e,float top,vec3 p){vec3 W=vec3(.60,.60,.595),B=vec3(.0085,.0090,.0105),G=vec3(.17,.18,.195),T=vec3(.012,.40,.37),R=vec3(.72,.030,.012),C=vec3(.008,.050,.52),I=vec3(.10,.46,.90);float hw=(abs(p.z)+2e-6)/(abs(e)+1e-5),ed=hw-abs(p.z),z=abs(p.z);vec4 o=vec4(W,.04);vec3 c=W;
 float near=smoothstep(.0035,.0012,fwidth(p.x));
 if(k==3){ /* wake surf: white deck, two big grip pads with a white arch between them, teal wings beside the front one */
  if(top>.5){float f=min(t-.395-.05*cos(min(1.,z/.20)*1.57)+.03,.755-t-z*z*3.4),r=min(t-.035,.330-t-z*z*2.3);
   float wing=st(.0,min(min(t-.455,.725-t-z*.10),ed-.014));c=mix(c,T,wing*st(.0,z-.10));c=mix(c,W,ln(ed-.014,.002));c=mix(c,G,st(.0,min(.20-t,ed-.012)));c=mix(c,B,1.-st(.0065,ed));o=vec4(c,.04);
   float a=box(f*1.47,ed-.030-.05*smoothstep(.52,.80,t)),b=box(r*1.47,ed-.030);o=pad(o,p.xz,a,0.);o=pad(o,p.xz,b,0.);float in2=st(.012,max(a,b));
   o=mix(o,vec4(T,.6),in2*bars(p.x,34.,.20)*(1.-st(.020,z))*near);vec2 g=fract(vec2(p.x*34.,p.z*34.))-.5;o=mix(o,vec4(W*.8,.6),in2*(1.-st(.13,length(g)))*st(.044,z)*(1.-st(.132,z))*near);}
  else{float q=p.z*7.+sin(p.x*4.2)*1.2+sin(p.x*9.+p.z*8.)*.35;c=mix(c,T,bars(q,.62,.17));c=mix(c,vec3(.10,.62,.58),bars(q+.12,.62,.05));c=mix(c,B,1.-st(.030,z));c=mix(c,B,1.-st(.006,ed));o=vec4(c,.04);}}
 else if(k==4){ /* wakeboard: pearl white, graphite tips cut on the diagonal, one red pinline; signal red underneath with a black spine */
  float x=abs(p.x),sx=p.x<0.?-1.:1.,dg=x+sx*p.z*.55;
  if(top>.5){float sm1=texture(uN,p.xz*vec2(.35,.8)+.3).w,sm2=texture(uN,p.xz*vec2(.30,.95)+sm1*.30).w;c=mix(W,vec3(.50,.52,.55),.55*smoothstep(.40,.70,sm2));float sl=abs(p.x+p.z*.85);c=mix(c,vec3(.050,.053,.060),st(.0,.052-sl));c=mix(c,R,ln(sl-.066,.0042));c=mix(c,vec3(.050,.053,.060),ln(sl-.084,.0016));c=mix(c,B,st(.485,dg));c=mix(c,vec3(.050,.053,.060),st(.0,.018-abs(dg-.600)));c=mix(c,R,ln(dg-.470,.0042));c=mix(c,B,ln(ed-.040,.0011)*st(.0,.485-dg)*.55);c=mix(c,B,1.-st(.0065,ed));o=vec4(c,.05);}
  else{c=vec3(.62,.020,.010);c=mix(c,B,st(.0,.046+.030*smoothstep(.10,.62,x)-z));c=mix(c,W,ln(z-.062-.030*smoothstep(.10,.62,x),.0034));c=mix(c,B,st(.600,dg));c=mix(c,W,ln(dg-.588,.0040));c=mix(c,B,1.-st(.006,ed));o=vec4(c,.05);}}
 else if(k==6){ /* boot: t = height, e = along the foot, top = across it, all in meters */
  float y=t,u=e;vec3 K=vec3(.016,.0165,.018),L=vec3(.70,.70,.69);float wv=.5+.5*sin(y*2600.)*sin((u+top)*2600.);c=K*(.8+.5*wv*near);float gl=.80;
  float cap=st(.0,min(u-.098+.25*(y-.04),.090-y));c=mix(c,vec3(.040,.042,.047),cap);gl=mix(gl,.35,cap);
  float ot=min(min(y-.060,.236-y),min(.030-.55*abs(y-.150)-u,1.));ot=min(ot,.115+u+.2*(y-.15));float win=st(.017,ot),pan=st(.0,ot)*(1.-win);
  c=mix(c,mix(vec3(.024,.025,.028),vec3(.060,.062,.068),bars(y+u*.7,72.,.16)*near),win);
  float rd=.050+.016*smoothstep(.02,.16,u)+.018*smoothstep(-.06,-.13,u);float ra=st(.0,rd-y);c=mix(c,vec3(.135,.138,.146),pan);c=mix(c,L,ra);gl=mix(gl,.34,max(pan,ra));
  c*=1.-.75*max(ln(rd-y,.0009),max(ln(ot,.0009),ln(ot-.017,.0009)));c=mix(c,vec3(.55,.022,.012),ln(y-rd+.013,.0016)*ra);
  o=vec4(c,gl);}
 else if(k==5){ /* slalom: white, with one black contour that pinches in behind the feet; charcoal base */
  if(top>.5){float w=hw*mix(.70,.30,smoothstep(.40,.30,t)*smoothstep(.16,.26,t))*smoothstep(.02,.05,t);float a=ln(z-w,.0017)*st(.0,.76-t)*st(.05,t);c=mix(c,vec3(.52,.54,.57),st(.0,w-z)*st(.0,.76-t));c=mix(c,B,a);c=mix(c,B,ln(t-.76,.0011)*(1.-st(hw*.70,z)));c=mix(c,R,st(.0,t-.925-z*.3));c=mix(c,B,1.-st(.0035,ed));o=vec4(c,.05);}
  else{c=mix(vec3(.020,.022,.026),vec3(.050,.053,.060),t);c=mix(c,mix(C,I,smoothstep(.50,.95,t)),st(.0,min(t-.46,.90-t))*bars(p.x,30.,.10+.38*smoothstep(.46,.86,t)));c=mix(c,W,ln(z-hw*.66,.0016));o=vec4(c,.05);}}
 else if(k==7){ /* jump: black, with a cobalt fade broken into fine lines */
  vec3 em=mix(C,I,smoothstep(.42,.85,t));if(top>.5){c=mix(B,em,st(.0,min(t-.44,.80-t))*bars(p.x,26.,.06+.44*smoothstep(.44,.72,t)));c=mix(c,W,ln(t-.815,.003));c=mix(c,G,1.-st(.005,ed));o=vec4(c,.05);}else{c=mix(B,em,bars(p.x,26.,.05+.46*smoothstep(.30,.78,t))*st(.24,t));c=mix(c,W,st(.86,t));o=vec4(c,.04);}}
 else if(k==8){if(top>.5){c=mix(c,B,ln(z-hw*.62,.0017)*st(.0,.80-t));c=mix(c,T,st(.80,t));c=mix(c,B,ln(t-.80,.003));c=mix(c,B,1.-st(.0035,ed));o=vec4(c,.04);}else{c=mix(T,B,1.-st(.55,t));o=vec4(c,.04);}}
 else{ /* foil: black grip from end to end, two white arches, white rail */
  if(top>.5){c=mix(B,W,1.-st(.022,ed));c=mix(c,T,ln(ed-.024,.0022));o=vec4(c,.05);o=pad(o,p.xz,box(min(t-.045,.86-t-z*z*1.3)*1.24,ed-.034),2.);float a=abs(t-.47-z*.42),b=abs(t-.36-z*.42);float in2=st(.010,min(min(t-.045,.86-t-z*z*1.3)*1.24,ed-.034));o=mix(o,vec4(W,.35),in2*max(1.-st(.017,a),1.-st(.007,b)));}
  else{c=mix(W,B,1.-st(.085,z));c=mix(c,T,ln(z-.105,.0028));c=mix(c,B,1.-st(.010,ed));o=vec4(c,.04);}}
 return o;}
/* the light a polished surface sees: the lake at dawn, one long lamp above and one low behind the camera */
vec3 studio(vec3 r,float g){vec3 c=r.y>=0.?sky(r,0.):sky(vec3(r.x,-r.y,r.z),0.)*(.10+.5*pow(1.-min(1.,-r.y),5.));float s=.03+g*.5;
 vec3 L=normalize(vec3(-.25,.78,.18));vec3 u=normalize(cross(L,vec3(0,0,1))),w=cross(u,L);vec2 q=vec2(dot(r,u),dot(r,w));float f=step(0.,dot(r,L));
 c+=vec3(1.,.985,.96)*2.3*f*smoothstep(.62+s,.62-s,abs(q.x))*smoothstep(.13+s,.13-s,abs(q.y));
 vec3 K=normalize(vec3(.62,.34,.70));c+=vec3(.80,.88,1.)*.8*smoothstep(.90-s*.4,.90+s*.4+.02,dot(r,K));
 return c;}
void main(){if(uFlip<0.&&vP.y<-.02)discard;vec3 e=vec3(uEye.x,uEye.y*uFlip,uEye.z);vec3 n=normalize(vN),v=normalize(e-vP);if(dot(n,v)<0.)n=-n;vec4 m=vM;if(m.a>2.)m=paint(int(m.a+.5),m.x,m.y,m.z,vR);vec3 a=m.rgb;float g=m.a;
 float nv=max(dot(n,v),0.);vec3 r=reflect(-v,n);float f=pow(1.-nv,5.);bool metal=g<.03||(g>.2&&g<.24);
 vec3 en=studio(r,g);en=mix(en,dot(en,vec3(.3,.59,.11))*vec3(.92,.98,1.07),.78);float key=max(dot(n,normalize(vec3(-.25,.78,.18))),0.),fill=max(dot(n,normalize(vec3(.62,.34,.70))),0.);
 vec3 d=a*(key*.92+fill*.42+.10+.12*(.5+.5*n.y));float F=.045+.955*f;
 vec3 c=metal?a*en*1.1+f*en*.25:d+en*F*(1.-g*.9);c*=.80;c+=vec3(1.,.93,.84)*(pow(max(dot(r,uSun),0.),mix(420.,30.,min(1.,g*1.2)))*mix(5.,.12,min(1.,g*1.2))+f*pow(max(dot(-v,uSun),0.),3.)*1.0*(1.-min(1.,g*1.15)));if(uFlip<0.)c*=.72;
 /* water beads and a wet line near the surface */
 o=vec4(uRaw>.5?c:tone(c),1.);}`;
/* the wall of water off an edge: every drop leaves the ski at the same moment and flies its own arc, so the wall is one thin sheet of threads */
const V_FAN = HEAD + `uniform mat4 uVP;uniform float uFlip;layout(location=0)in vec3 p;layout(location=1)in vec4 a;out vec4 vA;out vec3 vP;void main(){vA=a;vP=vec3(p.x,p.y*uFlip,p.z);gl_Position=uVP*vec4(vP,1.);}`;
const F_FAN = HEAD + `in vec4 vA;in vec3 vP;out vec4 o;uniform sampler2D uN;uniform float uFlip,uRaw;void main(){float s=vA.x,t=vA.y,T=vA.z,k=vA.w;if(k<.01||vP.y*uFlip<-.05)discard;
 float th=texture(uN,vec2(s*.33+t*.10,t*.10+.2)).w*.55+texture(uN,vec2(s*1.15+t*.32,t*.26)).w*.45,be=texture(uN,vec2(s*.8,t*1.9+s*.3)).w*.5+texture(uN,vec2(s*2.4,t*4.2)).w*.5;
 float thin=clamp(T*1.15,0.,1.);float a=mix(.96,.16+.80*smoothstep(.36+.20*t,.80,mix(th,be,thin*.60+.30*t)),smoothstep(.05,.45,thin));a*=smoothstep(1.,.86-.30*thin,t)*smoothstep(1.45,.75,T)*smoothstep(0.,.35,k);
 float rim=smoothstep(.55,.95,t)*.35;vec3 c=mix(vec3(.17,.22,.29),vec3(.92,.72,.50),smoothstep(.30,.95,be*.55+t*.50))*(.30+.75*th+rim*1.5);c=c*1.15;c=pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(1./2.2));if(uRaw>.5)c=c*c*.6;o=vec4(c*a,a);}`;
/* the lens: a soft bloom around the light, a little falloff to the corners */
const F_LENS = HEAD + `in vec2 q;out vec4 o;uniform sampler2D uN;uniform vec2 uRes;vec3 hot(float l){vec3 c=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854+l;c+=textureLod(uN,q+vec2(cos(a),sin(a))*exp2(l)*1.1/uRes,l).rgb;}c/=8.;return c*c*c;}
void main(){vec3 b=hot(3.)*.20+hot(4.5)*.17+hot(6.)*.15;vec2 v=q-.5;float g=1.-dot(v,v)*.42;o=vec4(b*vec3(1.,.88,.72)*.62,1.-g);}`;
const V_ROPE = HEAD + `uniform mat4 uVP;uniform vec3 uA,uB2;uniform vec2 uRes;uniform vec3 uC,uE2;uniform float uCurve,uPx,uSag,uFlip;out float vA;vec3 bz(float t){float k=1.-t;return k*k*k*uA+3.*k*k*t*uB2+3.*k*t*t*uC+t*t*t*uE2;}void main(){float t=float(gl_VertexID/2)/24.;vec3 p=mix(uA,uB2,t),q=mix(uA,uB2,t+.02);if(uCurve>.5){t*=t;p=bz(t);q=bz(t+.004);}p.y-=uSag*4.*t*(1.-t);q.y-=uSag*4.*(t+.02)*(.98-t);p.y*=uFlip;q.y*=uFlip;vec4 a=uVP*vec4(p,1.),b=uVP*vec4(q,1.);vec2 d=normalize((b.xy/b.w-a.xy/a.w)*uRes+1e-6);float w=max(uPx,.016*uRes.y/a.w*1.8);float s=float(gl_VertexID%2)*2.-1.;a.xy+=vec2(-d.y,d.x)*s*w/uRes*a.w;vA=s;gl_Position=a;}`;
const F_ROPE = HEAD + `in float vA;out vec4 o;uniform float uK,uRaw;void main(){float e=smoothstep(1.,.35,abs(vA));vec3 c=uRaw>.5?vec3(.60,.012,.03):vec3(.86,.075,.135);o=vec4(c*uK*e,uK*e);}`;
/* spray: every drop is thrown from a point and falls */
const V_DROP = HEAD + `uniform mat4 uVP;uniform vec4 uE[8];uniform vec4 uD[8];uniform vec4 uG[8];uniform float uTime,uFlow,uPx,uMist;uniform vec2 uRes;out float vA;out float vS;
vec4 h4(float n){return fract(sin(vec4(n,n+17.3,n+41.7,n+73.1))*vec4(43758.5453,22578.1459,19642.349,31415.926));}
void main(){int k=gl_VertexID%8;float id=float(gl_VertexID/8);vec4 E=uE[k],D=uD[k],G=uG[k];vec4 a=h4(id*1.37+float(k)*91.7);float life=G.y*(.45+.55*a.w);float ph=uTime/life+a.x;float cyc=floor(ph);float t=fract(ph)*life;vec4 b=h4(id*2.11+cyc*7.77+float(k)*13.1),c=h4(id*3.7+cyc*3.33+5.);
 vA=0.;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vS=uMist;if(E.w<=.001||a.z>min(1.,E.w))return;
 vec3 u=vec3(b.x+b.w-1.,b.y,c.x+c.y-1.);vec3 v=D.xyz*(.35+.75*b.z)+u*D.w;vec3 p=E.xyz+vec3((c.z-.5)*G.w,0.,(c.w-.5)*G.z)+v*t+vec3(-uFlow*t*.62,-4.905*t*t,0.);if(p.y<-.02)return;
 vec4 q=uVP*vec4(p,1.);if(q.w<.3)return;float l=t/life;float s=mix(.006+.017*pow(a.y,4.),.10+.30*a.y,uMist)*(1.+uMist*l*2.);float px=s*uPx/q.w;gl_PointSize=clamp(px,1.3,uMist>.5?150.:14.);vA=min(1.,px*px/1.7)*mix(.85*(1.-l*l),.030*sin(l*3.14),uMist)*min(1.,E.w);gl_Position=q;}`;
const F_DROP = HEAD + `in float vA,vS;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=vA*(vS>.5?pow(1.-r,2.):1.-r*.6);o=vec4(vec3(1.,.88,.72)*a*.8,0.);}`;

function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h) + s.slice(0, 200)); gl.attachShader(p, h) }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name) } return {p, u} }
let P;
try { P = {noise: prog(FULL, F_NOISE), water: prog(FULL, F_WATER), lake: prog(V_LAKE, F_LAKE), sky: prog(FULL, F_SKY), obj: prog(V_OBJ, F_OBJ), trail: prog(V_TRAIL, F_TRAIL), fan: prog(V_FAN, F_FAN), lens: prog(FULL, F_LENS), rope: prog(V_ROPE, F_ROPE), drop: prog(V_DROP, F_DROP)} } catch (e) { console.error(e); return null }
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
const lake = (() => { const far = [6, 20, 60, 160, 420, 1200], ax = n => [...far.map(f => [0, -f]).reverse(), ...Array.from({length: n + 1}, (_, i) => [i / n, 0]), ...far.map(f => [1, f])], xs = ax(small ? 320 : 560), zs = ax(small ? 160 : 280), v = new Float32Array(xs.length * zs.length * 4), I = new Uint32Array((xs.length - 1) * (zs.length - 1) * 6); let n = 0, k = 0;
  for (const x of xs) for (const z of zs) { v[n++] = x[0]; v[n++] = z[0]; v[n++] = x[1]; v[n++] = z[1] } const W = zs.length; for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < W; j++) { const a = i * W + j; I.set([a, a + 1, a + W, a + 1, a + W + 1, a + W], k); k += 6 }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); buf(I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return {vao, n: I.length} })();
/* the sheet that shows a wall of water: along the line, and up */
const FA = 120, FB = 14, fanV = new Float32Array(FA * FB * 7), fanB = gl.createBuffer(), fanA = gl.createVertexArray(), fanN = (FA - 1) * (FB - 1) * 6;
{ const I = new Uint16Array(fanN); let k = 0; for (let i = 0; i + 1 < FA; i++) for (let j = 0; j + 1 < FB; j++) { const a = i * FB + j; I.set([a, a + 1, a + FB, a + 1, a + FB + 1, a + FB], k); k += 6 }
  gl.bindVertexArray(fanA); gl.bindBuffer(gl.ARRAY_BUFFER, fanB); gl.bufferData(gl.ARRAY_BUFFER, fanV.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); buf(I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null) }
function fanSheet(f) { let k = 0; const a = f.pts; for (let i = 0; i < FA; i++) { const p = a[i], q = a[Math.min(FA - 1, i + 1)], r = a[Math.max(0, i - 1)], dx = r[0] - q[0], dz = r[1] - q[1], L = Math.hypot(dx, dz) || 1, m = Math.abs(p[2]), g = Math.sign(p[2]) || 1, T = p[3] / f.v;
    for (let j = 0; j < FB; j++) { const u = j / (FB - 1), y = Math.max(-.06, p[5] + u * f.up * m * T - 4.9 * T * T), o = u * f.out * m * T * g; fanV.set([p[0] - dz / L * o - dx / L * u * .35 * T, y, p[1] + dx / L * o - dz / L * u * .35 * T, p[4] % 4000, u, T, m * f.k], k); k += 7 } }
  gl.bindBuffer(gl.ARRAY_BUFFER, fanB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fanV) }
const tB = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tB); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
const invert = m => { const a = Array.from(m), n = 4, r = Array.from({length: 4}, (_, i) => Array.from({length: 8}, (_, j) => j < 4 ? a[j * 4 + i] : +(j - 4 === i))); for (let i = 0; i < n; i++) { let p = i; for (let k = i; k < n; k++) if (Math.abs(r[k][i]) > Math.abs(r[p][i])) p = k; [r[i], r[p]] = [r[p], r[i]]; const d = r[i][i]; r[i] = r[i].map(v => v / d); for (let k = 0; k < n; k++) if (k !== i) { const f = r[k][i]; r[k] = r[k].map((v, j) => v - f * r[i][j]) } } const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[j * 4 + i] = r[i][j + 4]; return o };

function draw(S) {
  const W = canvas.width, H = canvas.height, c = S.cam, D = Math.PI / 180;
  const eye = V.add(c.at, V.mul([Math.sin(c.yaw * D) * Math.cos(c.pitch * D), Math.sin(c.pitch * D), Math.cos(c.yaw * D) * Math.cos(c.pitch * D)], c.dist)); eye[1] = Math.max(eye[1], .32);
  const fw = V.norm(V.sub(c.at, eye)), pr = persp(c.fov * D, W / H, .12, 2500, c.ox, c.oy), VP = mm(pr, look(eye, c.at));
  const sa = Math.atan2(fw[2], fw[0]) - (W < H ? (S.flat ? .13 : .155) : S.flat ? .30 : .45), sun = V.norm([Math.cos(sa), .075, Math.sin(sa)]);
  setWord(S.word); if (S.fan) fanSheet(S.fan);
  /* 1. the lines, then the shape of the water */
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, fL); gl.viewport(0, 0, TWX, TWZ); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  if (S.trails.length) { gl.useProgram(P.trail.p); bind(1, tN); sam(P.trail, {uN: 1}); set(P.trail, {uW: S.win}); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.bindVertexArray(rVao); gl.bindBuffer(gl.ARRAY_BUFFER, rBuf);
    for (const t of S.trails) { let k = 0; const a = t.pts; for (let i = 0; i < RN; i++) { const p = a[i], b = a[Math.min(RN - 1, i + 1)], c = a[Math.max(0, i - 1)]; let nx = -(c[1] - b[1]), nz = c[0] - b[0]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const g = .010 * p[5] + .10 * (1 - Math.exp(-p[5] / 4)), l = p[2] * Math.min(1, .35 + p[5] / 2.5) + g, r = p[3] * Math.min(1, .35 + p[5] / 2.5) + g;
        for (const [o, w] of [[-l, l], [0, 0], [r, r]]) { RB.set([p[0] + nx * o, p[1] + nz * o + t.off, p[4], p[5], p[6] % 4000 + t.off * 7, o, o ? w : (l + r) / 2], k); k += 7 } } gl.bufferSubData(gl.ARRAY_BUFFER, 0, RB); gl.drawElements(gl.TRIANGLES, (RN - 1) * 12, gl.UNSIGNED_SHORT, 0) } gl.blendEquation(gl.FUNC_ADD) }
  bind(4, tL); gl.generateMipmap(gl.TEXTURE_2D); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fH); gl.viewport(0, 0, HW, HH); gl.useProgram(P.water.p); bind(1, tN); bind(4, tL); sam(P.water, {uN: 1, uT: 4}); set(P.water, {uW: S.win}); set(P.water, S.water); full(); bind(0, tH); gl.generateMipmap(gl.TEXTURE_2D);
  const half = Math.tan(c.fov * D / 2), nh = Math.min(c.word[1], c.wmax * W / H / 4 / wide) * half * 2, nw = nh * 4, common = {uVP: VP, uEye: eye, uFw: fw, uGlow: S.glow, uSun: sun, uNum: [c.word[0] * half * 2 * W / H, nw, nh, S.flat ? 0 : S.wordA], uRes: [W, H], uDist: S.water.uDist, uTime: S.water.uTime, uRip: S.rip, uW: S.win, uL: S.lip};
  const things = (flip, raw) => {
    gl.useProgram(P.obj.p); bind(2, tT); bind(1, tN); sam(P.obj, {uTxt: 2, uN: 1}); set(P.obj, {...common, uNum: flip < 0 ? [0, 1, 1, 0] : common.uNum, uFlip: flip, uRaw: raw});
    const go = (o, M, mix = 0) => { set(P.obj, {uM: M, uMix: mix}); gl.bindVertexArray(o.vao); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0) };
    for (const r of S.rigs) make(r.key); gl.useProgram(P.obj.p); for (const r of S.rigs) go(rigs[r.key], mm(T(...r.pos), mm(RY(r.yaw || 0), mm(RZ(r.pitch || 0), RX(r.roll || 0)))));
    if (S.fan) { gl.useProgram(P.fan.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); bind(1, tN); sam(P.fan, {uN: 1}); set(P.fan, {uVP: VP, uFlip: flip, uRaw: raw}); gl.bindVertexArray(fanA); gl.drawElements(gl.TRIANGLES, fanN, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); gl.disable(gl.BLEND) }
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
  gl.disable(gl.DEPTH_TEST); bind(5, tB); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0); gl.generateMipmap(gl.TEXTURE_2D); gl.useProgram(P.lens.p); sam(P.lens, {uN: 5}); set(P.lens, {uRes: [W, H]}); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); full();
  gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
return {draw, prepare: () => { const k = Object.keys(K.RIGS).find(k => !rigs[k]); if (k) make(k); return !!k }, refresh: () => { const w = word; if (w != null) setWord(w, true) }, get wide() { return wide }};
};
