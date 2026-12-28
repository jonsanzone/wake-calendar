/* Draws the wave and the boards (WebGL 2, no libraries).
   wave.js works out the shape. Here the water gets its light: the sun sits low behind the wave, so every point is lit through exactly as much water as stands in the way.
   Without WebGL 2 the page shows a still picture instead. */
window.SurfScene = function (canvas, opts) {
'use strict';
const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, powerPreference: 'high-performance'});
if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
const W = window.SURF_WAVE, B = window.SURF_BOARDS, small = !!opts.small, {NU, NX} = W;
const V = {sub: (a, b) => a.map((v, i) => v - b[i]), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }};
const mm = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o };

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const LIGHT = `uniform vec3 uSun,uSunC,uZen,uHor,uDeep,uEye;uniform vec4 uHol,uHolB;uniform float uExp;uniform vec3 uSig;
/* morning sky: one pale band, one low sun */
vec3 sky(vec3 r,float sharp){float e=max(r.y,0.);float m=max(dot(r,uSun),0.);float a=max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.);
 vec3 c=mix(uHor,uZen,1.-exp(-e*4.6));c+=uSunC*(pow(m,6.)*.05+pow(m,40.)*.12+pow(m,300.)*.5)+uSunC*pow(a,4.)*exp(-e*7.)*.07;c+=uSunC*sharp*smoothstep(.99955,.99985,m)*14.;
 return r.y<0.?mix(c,uDeep*3.,smoothstep(0.,-.25,r.y)):c;}
/* what light is left after t meters of green water */
vec3 thru(float t){return exp(-uSig*t);}
/* what a shiny surface sees from inside the wave: the bright way out, and green walls everywhere else */
vec3 room(vec3 p,vec3 r,float ins,float sharp){vec3 s=sky(vec3(r.x,abs(r.y)+.001,r.z),sharp);if(ins<.01)return s;
 vec2 o=p.zy-uHol.xy,d=vec2(r.z,r.y);float c=uHolB.x,n=uHolB.y;o=vec2(o.x*-c+o.y*n,o.x*n+o.y*c)/uHol.zw;d=vec2(d.x*-c+d.y*n,d.x*n+d.y*c)/uHol.zw;
 float a=dot(d,d)+1e-5,b=dot(o,d),q=dot(o,o)-1.;q=min(q,-.02);float t=(-b+sqrt(max(b*b-a*q,0.)))/a;vec3 h=p+r*t;
 float up=clamp((h.y-uHol.y)/max(uHol.z,uHol.w)*.62+.5,0.,1.);float fr=clamp((h.z-uHol.x)/uHol.z*.5+.5,0.,1.);
 float out_=smoothstep(uHolB.z*(-.10+.40*up),uHolB.z*(.70+.70*up),h.x);
 vec3 w=uSunC*thru(mix(3.6,.32,pow(up,1.6)*(.55+.45*fr)))*.16+uDeep*1.2;w*=.35+.65*smoothstep(-9.,1.,h.x);
 return mix(s,mix(w,s,out_),ins);}
`;
const TONE = `vec3 tone(vec3 c){c=max(c,0.);float l=max(c.r,max(c.g,c.b));c=mix(c,vec3(dot(c,vec3(.25,.6,.15))),smoothstep(1.2,7.,l)*.75);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const FULL = HEAD + `out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,.99999,1.);q=q*.5+.5;}`;
/* one tile of noise: height, its two slopes, and a web of thin lines for foam */
const F_NOISE = HEAD + `in vec2 q;out vec4 o;
float h2(vec2 p,float P){p=mod(p,P);return fract(sin(dot(p,vec2(127.1,311.7))+P)*43758.5453);}
vec2 h22(vec2 p,float P){p=mod(p,P);return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)))+P)*43758.5453);}
float vn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i,P),h2(i+vec2(1,0),P),f.x),mix(h2(i+vec2(0,1),P),h2(i+vec2(1,1),P),f.x),f.y);}
float A(vec2 p){float s=0.,a=.5,P=6.;for(int i=0;i<5;i++){s+=a*vn(p*P,P);P*=2.;a*=.48;}return s;}
float web(vec2 p,float P){vec2 i=floor(p*P),f=fract(p*P);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 d=g+h22(i+g,P)-f;float l=dot(d,d);if(l<a){b=a;a=l;}else if(l<b)b=l;}return 1.-smoothstep(0.,.32,sqrt(b)-sqrt(a));}
void main(){float e=1./1024.;float a=A(q);vec2 w=q+.02*vec2(vn(q*12.,12.),vn(q*12.+7.,12.));o=vec4(a,(A(q+vec2(e,0))-a)/e,(A(q+vec2(0,e))-a)/e,max(web(w,8.),max(web(w,19.)*.8,web(w,43.)*.62)));}`;
const SHAPE = `uniform sampler2D uA0,uB0,uA1,uB1,uN;uniform float uMix,uDist,uTime;uniform vec4 uSwell;
void get(ivec2 k,out vec4 a,out vec4 b){a=mix(texelFetch(uA0,k,0),texelFetch(uA1,k,0),uMix);b=mix(texelFetch(uB0,k,0),texelFetch(uB1,k,0),uMix);}
vec3 pos(vec4 a,vec4 b){return vec3(b.w,a.y,a.x);}
float roll(vec3 p){float k=uSwell.y,d=smoothstep(uSwell.z,uSwell.z+uSwell.w,abs(p.z))*smoothstep(400.,150.,abs(p.z));return uSwell.x*d*(pow(.5+.5*sin(p.z*k-uTime*.5+sin(p.x*.013)*1.3),2.4)-.32);}
`;
const V_SEA = HEAD + SHAPE + `layout(location=0)in vec2 g;uniform mat4 uVP;out vec3 vP,vN,vU;out vec4 vA,vB;out float vu;
void main(){ivec2 k=ivec2(g),hi=ivec2(${NU - 1},${NX - 1});vec4 a,b,c,d;get(k,a,b);vec3 p=pos(a,b);
 get(min(k+ivec2(1,0),hi),c,d);vec3 e=pos(c,d);get(max(k-ivec2(1,0),ivec2(0)),c,d);vec3 U=e-pos(c,d);get(min(k+ivec2(0,1),hi),c,d);e=pos(c,d);get(max(k-ivec2(0,1),ivec2(0)),c,d);vec3 X=e-pos(c,d);
 float r0=roll(p);p.y+=r0;U.y+=(roll(p+vec3(0,0,U.z))-r0);
 vec3 n=normalize(cross(X,U));
 float fm=clamp(b.x,0.,1.6);vec2 m=vec2(p.x+uDist,a.z*.8);float l1=textureLod(uN,m*.055+.3,0.).x,l2=textureLod(uN,m*vec2(.17,.19)+uTime*.012,0.).x,l3=textureLod(uN,m*.47-uTime*.02,0.).x;
 float bore=smoothstep(1.15,1.6,b.x);p+=n*bore*((l1-.45)*2.0+(l2-.45)*.95+(l3-.45)*.40)*uSwell.y*0.+n*bore*((l1-.45)*1.5+(l2-.45)*.55+(l3-.45)*.16)*clamp(a.y*.9,.10,1.6);
 float edge=smoothstep(.2,1.,b.x)*(1.-bore)*smoothstep(.02,.005,abs(g.x/${NU - 1}.-.652));p.y-=edge*(l2-.4)*.22;p.z+=edge*(l3-.45)*.12;
 vP=p;vN=n;vU=normalize(U);vA=a;vB=b;vu=g.x/${NU - 1}.;gl_Position=uVP*vec4(p,1.);}`;
const F_SEA = HEAD + LIGHT + `in vec3 vP,vN,vU;in vec4 vA,vB;in float vu;out vec4 o;uniform sampler2D uN;uniform float uDist,uTime,uGlass,uLace;uniform vec2 uFlow;uniform vec4 uTrk[2],uTr2[2];uniform vec4 uBrd,uBrX;uniform vec4 uCh;
void main(){vec3 E=uEye-vP;float D=length(E);vec3 v=E/D;vec3 n=normalize(vN);float side=dot(n,v);
 float s=vA.z,ins=vB.y,x=vP.x,wall=smoothstep(.1,.9,vA.z)*smoothstep(1.02,.55,abs(n.y))*smoothstep(${W.U.crest},${W.U.tip},vu);wall=max(wall,ins*.9);
 float far_=smoothstep(8.,110.,D);
 /* water keeps its own place while the wave passes: it slides back along the wave and is drawn up the wall */
 vec2 fd=normalize(uFlow);float psi=x*fd.y+s*fd.x,tau=-x*fd.x+s*fd.y-uDist*fd.x-uTime*uFlow.y*.35;
 vec4 k1=texture(uN,vec2(tau*.021,psi*.20)),k2=texture(uN,vec2(tau*.055+.3,psi*.62)),k3=texture(uN,vec2(tau*.13,psi*1.7+.6));
 float px=fwidth(psi)+fwidth(tau)*.12;float a1=smoothstep(.55,.12,px),a2=smoothstep(.17,.04,px),a3=smoothstep(.06,.012,px);vec4 k4=texture(uN,vec2(tau*.36,psi*4.6+.2));float str=((k1.x-.46)*.5+(k2.x-.46)*.32*a2+(k3.x-.46)*.2*a3+(k4.x-.46)*.10*a3);float gs=(k1.z*.20*.50*a1+k2.z*.62*.17*a2+k3.z*1.7*.055*a3+k4.z*4.6*.010*a3);float ga=(k1.y*.021*.5+k2.y*.055*.2);
 vec3 dp=normalize(vec3(1,0,0)*fd.y+vU*fd.x),dt=normalize(-vec3(1,0,0)*fd.x+vU*fd.y);
 vec2 mp=vec2(x+uDist,mix(s,vP.z,smoothstep(.6,-.4,s)));vec4 r1=texture(uN,mp*.045+uTime*.003),r2=texture(uN,mp.yx*.16-uTime*.006),r3=texture(uN,mp*.61+vec2(uTime*.02,0.)),r4=texture(uN,mp*.013);
 float nr=smoothstep(9.,1.5,D);vec4 r5=texture(uN,mp.yx*2.1+uTime*.03),r6=texture(uN,mp*5.7-uTime*.05);vec2 rg=r4.yz*.016+r1.yz*.030+r2.zy*.0125*(1.-far_*.8)+r3.yz*.0062*(1.-far_)+(r5.zy*.0030+r6.yz*.0011)*nr;float rip=uGlass*mix(1.,.30,wall);
 vec3 nn=normalize(n-(dp*gs*.34+dt*ga*.30)*wall*(1.-far_)-(vec3(1,0,0)*rg.x+normalize(vU+1e-5)*rg.y)*rip);
 if(side<0.){/* seen from within the water: only at the very edge of the lip */nn=-nn;}
 float nv=clamp(dot(nn,v),.02,1.);float F=.022+.978*pow(1.-nv,5.);vec3 r=reflect(-v,nn);if(ins<.3)r.y=mix(r.y,abs(r.y)+.002,1.-ins);
 float rough=far_*.30+(1.-ins)*.03;r=normalize(vec3(r.x,mix(r.y,abs(r.y)+rough,1.-ins),r.z));F*=mix(1.,.62,far_);vec3 rf=room(vP+n*.02,r,ins,1.-smoothstep(4.,60.,D));
 /* a softened second look, so the wall reads as satin where the water is torn */
 /* the sun through the water */
 float t=vA.w*(1.+wall*str*2.3)+.05;t=max(t,.035)+7.*smoothstep(.02,.26,dot(n,uSun))*smoothstep(.05,.45,n.y)*(1.-ins);float ph=.42+.58*pow(clamp(dot(-v,uSun)*.5+.5,0.,1.),2.2);
 vec3 body=uSunC*thru(t)*ph*mix(.26,.40,wall);
 float skyl=clamp(.5+.5*nn.y,0.,1.)*(1.-ins*.82);body+=uDeep*(.55+1.5*skyl)*(1.+wall*str*1.4)+(uHor+uZen)*vec3(.004,.030,.022)*skyl*smoothstep(6.,1.,vA.w);
 body+=uSunC*vec3(.004,.050,.034)*ins*.10*(1.+str*2.);
 vec3 c=body*(1.-F)+rf*F;
 /* sunlight glancing off the surface */
 vec3 hv=normalize(v+uSun);float lit=exp(-vA.w*2.2);vec3 ng=normalize(nn+(vec3(1,0,0)*(r3.y+r2.z)+vU*(r3.z+r2.y))*.010*(1.-far_));c+=uSunC*pow(max(dot(ng,hv),0.),mix(900.,160.,far_))*mix(3.2,.7,far_)*lit*(1.-ins*.6);
 /* foam: thrown at the lip, left behind on the wall as a web that stretches, heaped where it broke */
 float fm=vB.x;vec2 wp=vec2(tau*.5,psi);float w1=texture(uN,vec2(tau*.045,psi*.13)).w,w2=texture(uN,vec2(tau*.14+.4,psi*.34)).w,cl=texture(uN,vec2(tau*.017+.2,psi*.045)).x;
 vec2 fp=mix(mp,vec2(tau,psi),wall);float q1=texture(uN,mp*.37+.1).w,q2=texture(uN,mp*.83+.3).w,q3=texture(uN,mp*1.3).x,q4=texture(uN,mp*.09).x;
float tear=smoothstep(.40,.62,texture(uN,mp*.11+.37).x);
 /* old foam lies on the water like marbling, and the wall pulls it into threads */
 float m1=texture(uN,vec2(tau*.10,psi*.30)+.17).x,m2=texture(uN,vec2(tau*.26,psi*.8)+.61).x,m3=texture(uN,mp*.21+.13).x,m4=texture(uN,mp*.57+.71).x;
 float lace=max(smoothstep(.030,.0,abs(m1-.47)),.7*smoothstep(.040,.0,abs(m2-.47)))*smoothstep(.40,.62,cl)*smoothstep(-2.5,.4,s)*(1.-smoothstep(.75,1.,vu));
 float flatf=max(smoothstep(.026,.0,abs(m3-.47)),.7*smoothstep(.034,.0,abs(m4-.47)))*smoothstep(.45,.60,q4)*smoothstep(.5,-1.5,s)*smoothstep(30.,6.,vP.z);
 float bore=smoothstep(1.0,1.55,fm);float f=max(lace*(.35+.65*tear),flatf*tear)*uLace*1.5*smoothstep(26.,7.,D);f=max(f,smoothstep(.25,1.,fm*(.55+.9*q3)+(q2-.5)*.35)*step(.04,fm));f=max(f,bore);
 for(int i=0;i<2;i++){vec4 a=uTrk[i],b=uTr2[i];if(b.w<.01)continue;float back=a.x-x;if(back>0.&&vu<.66){float sc=a.y+a.z*back+a.w*back*back;float wd=b.x*(1.-exp(-back*3.))*(.35+back*b.y);float dd=(s-sc)/wd;float ag=exp(-back/b.z);float n0=texture(uN,vec2(tau*.35,(s-sc)*.9)).w,n1=texture(uN,vec2(tau*.95,(s-sc)*2.2)).x;float g=exp(-dd*dd*1.6);f=max(f,b.w*smoothstep(.30,.85,g*(.30+.85*ag+.55*n0*(1.-ag))+(n1-.5)*.9)*smoothstep(0.,.12,ag));c+=uSunC*vec3(.05,.12,.095)*g*ag*b.w*.35;}}
 if(uBrd.w>.01){vec3 d=vP-uBrd.xyz;vec3 ax=vec3(uCh.xyz);float bx=dot(d,ax);float lz=length(d-ax*bx);float tn=texture(uN,vec2(bx*.9+uTime*.35,lz*1.6)).x;float back=smoothstep(uBrX.x*.30,-uBrX.x*.30,bx);float rim=smoothstep(uBrX.y*.30,uBrX.y*.55,lz)*smoothstep(uBrX.y*(.72+.45*back),uBrX.y*.55,lz)*smoothstep(uBrX.x*.40,uBrX.x*.22,bx)*smoothstep(-uBrX.x*.72,-uBrX.x*.40,bx);f=max(f,uBrd.w*rim*smoothstep(.36,.62,tn+back*.16));}
 if(f>.002){vec4 b1=texture(uN,fp*.72),b2=texture(uN,fp*2.1);vec3 nf=normalize(n+(vec3(1,0,0)*(b1.y+b2.y*.5)+vU*(b1.z+b2.z*.5))*mix(.035,.085,bore));if(dot(n,v)<0.)nf=-nf;
  float dl=max(dot(nf,uSun),0.),wrap=clamp(dot(nf,uSun)*.5+.5,0.,1.);float ao=mix(1.,smoothstep(.12,.75,b1.x*.6+q3*.4),.35+.35*bore);
  vec3 lt=uSunC*thru(min(vA.w,6.)*mix(1.,.28,bore))*(.16*wrap+.62*dl)*mix(1.,.55,ins)+mix((uHor*.62+uZen*.42),uSunC*vec3(.10,.26,.20)*.65,ins)*(.55+.45*nf.y);
  vec3 fc=vec3(.90,.95,.93)*lt*ao;if(bore>0.){float b3=texture(uN,mp*.30).x*.5+texture(uN,mp.yx*.9).x*.3+q3*.2;vec3 bc=vec3(.88,.93,.92)*((uHor*.75+uZen*.6)*(.55+.45*n.y)+uSunC*(.10+.16*max(dot(n,uSun),0.)))*mix(.62,1.12,smoothstep(.30,.62,b3));fc=mix(fc,bc,bore);}c=mix(c,fc,clamp(f,0.,1.)*mix(.86,1.,bore));}
 /* the shade of a board on the water */
 if(uBrd.w>.01){vec3 d=vP-uBrd.xyz;float bx=dot(d,vec3(uCh.x,0.,0.))+d.y*uCh.y+d.z*uCh.z;float r2_=dot(d,d)-bx*bx;c*=1.-.55*uBrd.w*exp(-r2_/(uBrX.y*uBrX.y))*smoothstep(uBrX.x*.62,uBrX.x*.40,abs(bx));}
 float hz=1.-exp(-max(D-14.,0.)*uCh.w);vec3 hc=sky(normalize(vec3(-v.x,.012,-v.z)),0.);c=mix(c,hc,hz*(1.-ins*.6));
 o=vec4(c*uExp,1.);}`;
const F_SKY = HEAD + LIGHT + `in vec2 q;out vec4 o;uniform mat4 uInv;void main(){vec4 a=uInv*vec4(q*2.-1.,1.,1.);vec3 r=normalize(a.xyz/a.w-uEye);o=vec4(sky(r,1.)*uExp,1.);}`;
const V_BRD = HEAD + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 m;uniform mat4 uVP,uM;out vec3 vP,vN,vL;out vec4 vM;void main(){vL=p;vM=m;vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*n;gl_Position=uVP*w;}`;
const F_BRD = HEAD + LIGHT + `in vec3 vP,vN,vL;in vec4 vM;out vec4 o;uniform sampler2D uN;uniform float uIns,uShade,uLen,uSub;
float st(float a,float b){float w=fwidth(b)*.75+1e-5;return smoothstep(a-w,a+w,b);}
float ln(float d,float w){return 1.-st(w,abs(d));}
const vec3 WH=vec3(.86,.865,.84),BK=vec3(.012,.013,.014),CO=vec3(.86,.170,.062),GN=vec3(.006,.105,.078),YL=vec3(.90,.40,.006),SG=vec3(.22,.50,.42),GY=vec3(.30,.33,.325);
/* molded foam grip */
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return r-length(max(d,0.))-min(max(d.x,d.y),0.);}
vec4 grip(vec4 c,vec2 p,float inn,int kind){float m=st(0.,inn);if(m<.002)return c;float g=kind==0?abs(fract(p.x*62.)-.5):max(abs(fract((p.x+p.y)*46.)-.5),abs(fract((p.x-p.y)*46.)-.5));float fine=smoothstep(.9,.25,fwidth(p.x*62.)*2.);float k=mix(.72,smoothstep(.12,.36,g),fine);return mix(c,vec4(mix(vec3(.075),vec3(.026)*(.5+.6*k),st(.004,inn)),.75),m);}
void main(){vec3 v=normalize(uEye-vP),n=normalize(vN);if(dot(n,v)<0.)n=-n;int k=int(vM.x+.5);float t=vM.y,q=vM.z,top=vM.w,x=vL.x,z=vL.z,az=abs(z);vec4 m=vec4(WH,.05);float ed=1.-abs(q);float T=x/uLen+.42;
 if(k==1){vec3 c=WH;if(top>.5){c=mix(c,BK*2.,ln(z,.0016)*st(.02,T));float w=st(.0,abs(q)-.56-(T-.02)*1.15)*(1.-st(.30,T+abs(q)*.0));c=mix(c,GN,w);c=mix(c,CO,ln(abs(q)-.56-(T-.02)*1.15,.018)*(1.-st(.30,T)));c=mix(c,CO,st(.955,T)*0.);m=vec4(c,.05);
   m=grip(m,vL.xz,min(box(vec2(x-uLen*(.095-.42),z),vec2(.135,.118),.03),max(az-.0022,-(abs(x-uLen*(.135-.42))-.0)*0.-1.+st(.0,az-.0022))),0);}
  else{c=mix(WH,GN,st(0.,T-.60-z*1.5));c=mix(c,CO,ln(T-.585-z*1.5,.006));m=vec4(c,.05);}}
 else if(k==2){vec3 c=mix(CO*vec3(.97,1.15,1.1),WH,st(.735,T));c=mix(c,vec3(.45,.075,.03),ln(T-.735,.0022));c=mix(c,BK*2.,ln(z,.0022));c=mix(c,vec3(.45,.075,.03),ln(ed-.085,.010)*top*(1.-st(.735,T)));m=vec4(c,.02);}
 else if(k==3){vec3 c=YL;float a=T-.31+z*0.;c=mix(c,BK*2.,ln(z,.0022)*top);c=mix(c,WH,st(.0,T-.845-abs(q)*.03));c=mix(c,BK,ln(T-.845-abs(q)*.03,.0042));if(top<.5)c=mix(c,WH,st(.0,.16-T));m=vec4(c,.03);if(top>.5)m=grip(m,vL.xz,box(vec2(x-uLen*(.075-.42),z),vec2(.15,.105),.03),0);}
 else if(k==4){if(top>.5&&ed>.07){vec3 c=BK*1.6;c=mix(c,GN*1.2,ln(abs(q)-.74,.022)*st(.10,T));m=vec4(c,.62);float s=texture(uN,vL.xz*6.).x;m.rgb*=.8+.5*s;}else if(ed<.22&&top>.5)m=vec4(WH,.4);else{vec3 c=mix(CO,CO*.8,st(0.,abs(fract(q*4.)-.5)-.44));c=mix(c,WH,ed<.12?1.:0.);m=vec4(c,.06);}}
 else if(k==5){vec3 c=WH;if(top>.5){float w=st(.0,T-.80+z*.55);c=mix(c,SG,w);c=mix(c,GN,ln(T-.80+z*.55,.005));c=mix(c,SG,1.-st(.10,T));m=vec4(c,.05);m=grip(m,vL.xz,box(vec2(x-uLen*(.36-.42),z),vec2(uLen*.24,.285-.10*pow(abs(T-.40)*2.,2.)),.05),1);}else m=vec4(mix(SG,WH,st(.12,ed)),.05);}
 else if(k==6){vec3 c=BK*1.2;if(top>.5){c=mix(WH,BK*1.2,st(0.,.80-T-z*.35));c=mix(c,CO,ln(.80-T-z*.35,.007));m=vec4(c,.05);m=grip(m,vL.xz,box(vec2(x-uLen*(.40-.42),z),vec2(uLen*.33,.185),.05),1);}else m=vec4(mix(WH,GN,st(.0,T-.5-z*.6)),.05);}
 else if(k==7){vec3 c=mix(GN*1.6,SG,st(.0,T-.52+q*.10));c=mix(c,WH,st(.0,T-.545+q*.10)*(1.-st(.0,T-.565+q*.10)));m=vec4(c,.04);if(top>.5){m=grip(m,vL.xz,box(vec2(x-uLen*(.60-.42),z),vec2(.20,.185),.06),1);m=grip(m,vL.xz,box(vec2(x-uLen*(.24-.42),z),vec2(.30,.15),.06),1);}}
 else if(k==10)m=t<.5?vec4(BK*1.4,.16):t<1.5?vec4(CO*vec3(.8,.9,.9),.05):vec4(BK,.07);
 float g=m.a;vec3 r=reflect(-v,n);float nv=max(dot(n,v),0.),f=pow(1.-nv,5.);
 vec3 gl=uSunC*thru(1.1)*.42;vec3 amb=mix((uHor*.95+uZen*.75)*(.55+.45*n.y),gl*(.55+.45*n.y)+uSunC*vec3(.16,.30,.25)*.42*max(n.x,0.)+uSunC*.10*(.5+.5*n.x),uIns);
 float sh=mix(1.,.16,uIns)*uShade;vec3 dif=uSunC*sh*max(dot(n,uSun),0.)*.85*mix(vec3(1.),vec3(.45,.9,.75),uIns)+amb;
 /* one soft light over the shoulder, so the boards read as objects */
 vec3 L2=normalize(uEye-vP+vec3(.4,2.6,1.2));dif+=(uHor*.5+uZen*.3)*max(dot(n,L2),0.)*.55;
 vec3 en=room(vP+n*.03,r,uIns*.9,0.);if(r.y<0.)en=mix(en,uSunC*thru(1.6)*.18+uDeep*2.,smoothstep(0.,-.4,r.y)*(1.-uIns));
 float Fr=(.045+.955*f)*(1.-g);vec3 c=m.rgb*dif+en*Fr*(1.-g*.8);c+=uSunC*pow(max(dot(r,uSun),0.),mix(700.,20.,min(1.,g*1.5)))*mix(6.,.15,min(1.,g*1.6))*sh;
 /* beads of water on the shiny parts */
 float be=smoothstep(.80,.88,texture(uN,vL.xz*3.1+vM.w*.3).w*texture(uN,vL.xz*1.3).x*1.65)*(1.-smoothstep(.2,.5,g))*smoothstep(7.,2.,length(uEye-vP));c+=be*en*.0;
 if(uSub>.5){if(vL.y>-.08)discard;float up=smoothstep(-.2,.9,abs(normalize(vN).y));c=mix(uDeep*1.1,uSunC*thru(.55)*.20+uDeep*4.,up*up);o=vec4(c*uExp*.88,.88);return;}
 o=vec4(c*uExp,1.);}`;
/* drops and mist: born along the lip or where it lands, then left to fall */
const V_DROP = HEAD + SHAPE + `uniform mat4 uVP;uniform float uPx,uKind,uAmt,uH;uniform vec4 uSrc;uniform vec3 uE;out float vA;out vec2 vR;
vec4 h4(float n){return fract(sin(vec4(n,n+17.3,n+41.7,n+73.1))*vec4(43758.5453,22578.1459,19642.349,31415.926));}
void main(){float id=float(gl_VertexID);vec4 a=h4(id*1.37+uKind*51.);float life=uKind<.5?mix(.5,1.1,a.w):uKind<1.5?mix(1.2,2.6,a.w):uKind<2.5?mix(1.,2.2,a.w):mix(.5,1.2,a.w);float ph=uTime*.6/life+a.x,cy=floor(ph),l=fract(ph),t=l*life;vec4 b=h4(id*2.11+cy*7.77+3.),c=h4(id*3.7+cy*3.33+5.);vA=0.;vR=b.xy;gl_Position=vec4(2,2,2,1);gl_PointSize=1.;if(a.z>uAmt)return;
 float x=mix(uSrc.x,uSrc.y,b.x);float r=0.;/* find the row of the wave at x */int lo=0,hi=${NX - 1};for(int i=0;i<8;i++){int m=(lo+hi)/2;float xx=mix(texelFetch(uB0,ivec2(0,m),0).w,texelFetch(uB1,ivec2(0,m),0).w,uMix);if(xx<x)lo=m;else hi=m;}
 vec3 p,v;float sz;vec4 A,Bv;
 if(uKind<.5||uKind>2.5){get(ivec2(${Math.round(W.U.tip * (NU - 1)) + 2},lo),A,Bv);if(Bv.z<.10)return;p=pos(A,Bv);v=vec3(-1.2+(c.x-.5)*1.4,(c.y-.35)*1.5,.9+(c.z-.3)*1.8);p+=v*t+vec3(0,-4.9*t*t,0);sz=mix(.0035,.013,pow(c.w,6.));vA=.62*(1.-l*l);if(p.y<0.)return;}
 else if(uKind<1.5){/* the burst where the lip lands */get(ivec2(${Math.round(W.U.tip * (NU - 1)) + 2},lo),A,Bv);p=pos(A,Bv);if(Bv.z<.72)return;p.y=.05;p.z+=uH*.22;v=vec3(-.9+(c.x-.5)*.9,(.7+1.9*c.y*c.y)*sqrt(uH/2.),(.35+c.z*1.7));p+=v*t+vec3(0,-1.55*t*t,0);sz=uH*mix(.10,.26,c.w)*(1.+l*2.);vA=.34*sin(l*3.1416)*(1.-l*.5);if(p.y<-.3)return;}
 else{/* offshore wind lifting the crest back over */get(ivec2(${Math.round(.70 * (NU - 1))},lo),A,Bv);if(Bv.z<.06||Bv.x>1.1)return;p=pos(A,Bv);v=vec3(-.7+(c.x-.5)*.4,.35+.8*c.y,-1.6-1.5*c.z);p+=v*t*sqrt(uH/2.)+vec3(0,-.45*t*t,0);sz=uH*mix(.05,.16,c.w)*(1.+l*3.);vA=.16*sin(l*3.1416);}
 vec4 g=uVP*vec4(p,1.);if(g.w<.35)return;float px=sz*uPx/g.w;vA*=min(1.,px*px/1.4)*smoothstep(.4,2.2,g.w);gl_PointSize=clamp(px,1.1,${small ? 220 : 420}.);gl_Position=g;}`;
const F_DROP = HEAD + `in float vA;in vec2 vR;out vec4 o;uniform sampler2D uN;uniform float uKind,uExp;uniform vec3 uC0,uC1;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a;vec3 c;if(uKind<.5||uKind>2.5){a=vA*(1.-r*.5);c=mix(uC0,uC1,.4+.6*(1.-gl_PointCoord.y))*1.2;}else{float n=texture(uN,gl_PointCoord*.24+vR).x,n2=texture(uN,gl_PointCoord*.7+vR.yx).x;a=vA*smoothstep(.22,.95,(1.-r)*.9+(n-.5)*1.7+(n2-.5)*1.1)*smoothstep(1.,.45,r);c=mix(uC0,uC1,clamp((1.-gl_PointCoord.y)*.8+(n-.45)*1.2,0.,1.));}o=vec4(c*uExp*a,a);}`;
const F_LENS = HEAD + TONE + `in vec2 q;out vec4 o;uniform sampler2D uC;uniform vec2 uRes;uniform float uTime,uVig;
vec3 glow(float l){vec3 c=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854+l;c+=min(textureLod(uC,q+vec2(cos(a),sin(a))*exp2(l)*1.2/uRes,l).rgb,vec3(6.));}return max(c/8.-.55,0.);}
void main(){vec3 c=texture(uC,q).rgb;c+=glow(3.)*.10+glow(4.6)*.10+glow(6.)*.09;vec2 v=q-.5;c*=1.-dot(v,v)*uVig;c=tone(c);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*1.5;o=vec4(c,1.);}`;

function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = [gl.getUniformLocation(p, a.name), a.type] } return {p, u} }
let P; try { P = {noise: prog(FULL, F_NOISE), sea: prog(V_SEA, F_SEA), sky: prog(FULL, F_SKY), brd: prog(V_BRD, F_BRD), drop: prog(V_DROP, F_DROP), lens: prog(FULL, F_LENS)} } catch (e) { console.error(e); return null }
const set = (pr, o) => { for (const k in o) { const l = pr.u[k]; if (!l) continue; const v = o[k]; switch (l[1]) { case gl.FLOAT: gl.uniform1f(l[0], v); break; case gl.SAMPLER_2D: gl.uniform1i(l[0], v); break; case gl.FLOAT_VEC2: gl.uniform2fv(l[0], v); break; case gl.FLOAT_VEC3: gl.uniform3fv(l[0], v); break; case gl.FLOAT_VEC4: gl.uniform4fv(l[0], v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(l[0], false, v) } } };
const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) };
const none = gl.createVertexArray(), full = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3) };

/* noise */
const NS = small ? 512 : 1024, tN = gl.createTexture(); { bind(0, tN); gl.texStorage2D(gl.TEXTURE_2D, Math.log2(NS) + 1, gl.RGBA16F, NS, NS); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, small ? 4 : 8);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tN, 0); gl.viewport(0, 0, NS, NS); gl.useProgram(P.noise.p); full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind(0, tN); gl.generateMipmap(gl.TEXTURE_2D) }
/* the wave's mesh: a sheet of points, bent by the tables */
const sea = gl.createVertexArray(); let seaN; { gl.bindVertexArray(sea); const g = new Float32Array(NU * NX * 2), ix = new Uint32Array((NU - 1) * (NX - 1) * 6); for (let j = 0, k = 0; j < NX; j++) for (let i = 0; i < NU; i++) { g[k++] = i; g[k++] = j } let k = 0; for (let j = 0; j + 1 < NX; j++) for (let i = 0; i + 1 < NU; i++) { const a = j * NU + i; ix.set([a, a + 1, a + NU, a + NU, a + 1, a + NU + 1], k); k += 6 } seaN = k;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, g, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null) }
const upload = T => { if (T.tA) return; for (const k of ['A', 'B']) { const t = T['t' + k] = gl.createTexture(); bind(0, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NU, NX, 0, gl.RGBA, gl.FLOAT, T[k]); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b) } };
const boards = {}; const board = k => { if (boards[k]) return boards[k]; const b = B.build(k), a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b.v, gl.STATIC_DRAW); for (const [l, n, o] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o) } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.i, gl.STATIC_DRAW); gl.bindVertexArray(null); return boards[k] = {a, n: b.i.length, len: b.len, hw: b.hw} };
/* the picture is drawn in full light first, then developed */
let F = null; const MS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); function frame(w, h) { if (F && F.w === w && F.h === h) return F; if (F) { gl.deleteFramebuffer(F.m); gl.deleteFramebuffer(F.f); gl.deleteRenderbuffer(F.c); gl.deleteRenderbuffer(F.d); gl.deleteTexture(F.t) }
  const m = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), f = gl.createFramebuffer(), t = gl.createTexture(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, gl.RGBA16F, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MS, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, m); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  bind(0, t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA16F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return F = {w, h, m, c, d, f, t} }
function inv(m) { /* rotation and projection are simple here, so solve with plain elimination */ const a = []; for (let r = 0; r < 4; r++) { a.push([0, 1, 2, 3].map(c => m[c * 4 + r]).concat([0, 1, 2, 3].map(c => c === r ? 1 : 0))) } for (let i = 0; i < 4; i++) { let p = i; for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; a[i] = a[i].map(v => v / d); for (let r = 0; r < 4; r++) if (r !== i) { const k = a[r][i]; a[r] = a[r].map((v, j) => v - k * a[i][j]) } } const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o }

function draw(s) {
  const w = canvas.width, h = canvas.height, f = frame(w, h), asp = w / h, eye = s.eye, dir = [Math.cos(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.sin(s.yaw) * Math.cos(s.pitch)], sd = V.norm(V.cross(dir, [0, 1, 0])), up0 = V.cross(sd, dir), cr = Math.cos(s.roll || 0), sr = Math.sin(s.roll || 0), S = sd.map((v, i) => v * cr + up0[i] * sr), Up = up0.map((v, i) => v * cr - sd[i] * sr);
  const view = new Float32Array([S[0], Up[0], -dir[0], 0, S[1], Up[1], -dir[1], 0, S[2], Up[2], -dir[2], 0, -V.dot(S, eye), -V.dot(Up, eye), V.dot(dir, eye), 1]), t = 1 / Math.tan(s.fov * Math.PI / 360), n = .06, fr = 900, pr = new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, s.ox || 0, s.oy || 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]), VP = mm(pr, view);
  upload(s.T0); upload(s.T1); const mx = (a, b) => a + (b - a) * s.mix, h0 = s.T0.hollow, h1 = s.T1.hollow, th = mx(h0.t, h1.t), L = s.light, Hh = mx(s.T0.w.H, s.T1.w.H);
  const com = {uSun: L.sun, uSunC: L.sunC, uZen: L.zen, uHor: L.hor, uDeep: L.deep, uSig: L.sig, uEye: eye, uExp: L.exp, uHol: [mx(h0.z, h1.z), mx(h0.y, h1.y), mx(h0.a, h1.a) * 1.02, mx(h0.b, h1.b) * 1.06], uHolB: [Math.cos(th), Math.sin(th), mx(s.T0.mouth, s.T1.mouth), 0], uN: 0, uA0: 1, uB0: 2, uA1: 3, uB1: 4, uMix: s.mix, uDist: s.dist, uTime: s.time, uSwell: s.swell, uVP: VP, uH: Hh};
  bind(0, tN); bind(1, s.T0.tA); bind(2, s.T0.tB); bind(3, s.T1.tA); bind(4, s.T1.tB);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f.m); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const bs = s.boards, main = bs[0], M = main && main.m;
  for (const b of bs) { const k = board(b.key); gl.useProgram(P.brd.p); set(P.brd, com); set(P.brd, {uM: b.m, uIns: b.ins, uShade: b.shade ?? 1, uLen: k.len, uSub: 0}); gl.bindVertexArray(k.a); gl.drawElements(gl.TRIANGLES, k.n, gl.UNSIGNED_SHORT, 0) }
  gl.useProgram(P.sea.p); set(P.sea, com); const tr = s.tracks; set(P.sea, {uGlass: s.glass, uLace: s.lace, uFlow: s.flow, uTrk: new Float32Array([...tr[0].a, ...tr[1].a]), uTr2: new Float32Array([...tr[0].b, ...tr[1].b]), uBrd: main ? [M[12], M[13], M[14], main.k ?? 1] : [0, 0, 0, 0], uBrX: main ? [board(main.key).len, board(main.key).hw * 1.5, 0, 0] : [1, 1, 0, 0], uCh: main ? [M[0], M[1], M[2], L.haze] : [1, 0, 0, L.haze]}); gl.bindVertexArray(sea); gl.drawElements(gl.TRIANGLES, seaN, gl.UNSIGNED_INT, 0);
  for (const b of bs) if (b.sub) { /* what hangs under the board, seen through the water */ const k = board(b.key); gl.depthMask(false); gl.depthFunc(gl.GREATER); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.useProgram(P.brd.p); set(P.brd, com); set(P.brd, {uM: b.m, uIns: 0, uShade: .5, uLen: k.len, uSub: 1}); gl.bindVertexArray(k.a); gl.drawElements(gl.TRIANGLES, k.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthFunc(gl.LEQUAL) }
  gl.depthMask(false); gl.useProgram(P.sky.p); set(P.sky, com); set(P.sky, {uInv: inv(VP)}); full();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.drop.p); gl.bindVertexArray(none); const c0 = L.hor.map((v, i) => v * .30 + L.zen[i] * .25 + L.deep[i] * 2), c1 = L.sunC.map((v, i) => v * .26 + L.hor[i] * .55), tu = -mx(s.T0.w.tube * s.T0.w.H, s.T1.w.tube * s.T1.w.H), mo = mx(s.T0.mouth, s.T1.mouth);
  for (const [k, cnt, amt, src] of [[1, small ? 260 : 620, s.burst, [tu * 1.3, mo * .5]], [2, small ? 200 : 480, s.spray, [tu, mo * 1.1]], [0, small ? 700 : 1800, s.drops, [-.8, mo]]]) if (amt > .01) { set(P.drop, com); set(P.drop, {uKind: k, uAmt: amt, uSrc: [...src, 0, 0], uPx: h * t * 1, uC0: c0, uC1: c1}); gl.drawArrays(gl.POINTS, 0, cnt) }
  gl.depthMask(true); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f.m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, w, h); bind(5, f.t); gl.generateMipmap(gl.TEXTURE_2D); gl.useProgram(P.lens.p); set(P.lens, {uC: 5, uRes: [w, h], uTime: s.time, uVig: .42}); full();
}
return {draw, warm: k => board(k), upload};
};
