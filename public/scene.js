/* Коза-Оракул: оживлений рендер. Шари: тунель (код) -> карти (3D) -> Коза oracle.webp з маскою mask.webp, зони якої деформує шейдер.
   API: Oracle.init(canvas) -> {set(state), voice(fn 0..1), look(x,y)}; стани: sleep | wake | idle | think | speak
   voice - рот слухає звук у будь-якому стані, крім sleep; gesture(ім'я, сила) - короткий рух; focus({x,y}|null) - дивитися в точку, сильніше за look;
   calm(true) - спокійний режим для важких питань. opt.fx 0..1 - межа паранормального в think (?fx=0 вимикає)
   Усі координати в шейдері - пікселі картинки 2100 x 1750. Нова картинка = нові координати очей, рота, кулі, свічок. */
(() => {
'use strict';
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const HEAD=`#version 300 es
precision highp float;out vec4 o;uniform vec2 uRes,uOff;uniform float uSc,uT;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float el(vec2 p,vec2 c,vec2 r,float s){return 1.-smoothstep(1.,1.+s,length((p-c)/r));}
`;
/* Тунель: окремий шар. Його час uT іде рівно і НЕ залежить від стану Оракула.
   Лінії - ізолінії поля висот, що рівномірно течуть з глибини; один цикл = LOOP секунд, без шва. */
const LOOP=9;
const BG=HEAD+`
float sn(vec2 x){return ns(x)*.68+ns(mat2(.8,.6,-.6,.8)*x*1.9+17.)*.24+ns(mat2(.6,.8,-.8,.6)*x*3.9+5.)*.08;}
float field(vec2 v){vec2 a=abs(v);float r=max(a.x,a.y)+.0001,z=-log(r);
  // чотири стіни, кожна зі своїм рельєфом; на ребрах рельєфи плавно зустрічаються
  vec2 f=v/r;float sd=smoothstep(-.10,.10,(a.x-a.y)/r);
  float wx=sn(vec2(f.y*1.15+sign(v.x)*9.,z*1.55+sign(v.x)*4.)),wy=sn(vec2(f.x*1.15+sign(v.y)*21.,z*1.55+sign(v.y)*13.));
  return z*7.5+mix(wy,wx,sd)*11.5;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uSc-uOff,v=(p-vec2(1042.,800.))/vec2(1000.,880.);
  float r=max(abs(v.x),abs(v.y))+.0001;             // 1 - ближній край, 0 - глибина тунелю
  float H=field(v),dl=2.;                           // нахил поля -> рівна товщина ліній у пікселях
  vec2 k=vec2(dl/1000.,dl/880.);vec2 G=vec2(field(v+vec2(k.x,0))-field(v-vec2(k.x,0)),field(v+vec2(0,k.y))-field(v-vec2(0,k.y)))/(2.*dl);
  float gr=length(G)+.0011;
  float ph=H+uT/${LOOP}.*4.;                        // рівний потік до глядача, цикл без шва
  float d=abs(fract(ph)-.5)/gr;                     // відстань до ізолінії в пікселях картинки
  float id=mod(floor(ph),2.),depth=smoothstep(.08,1.0,r);
  float width=mix(1.0,4.6,depth)*(1.+.45*id),aa=.7/uSc+width*.35;
  float core=1.-smoothstep(width-aa*.5,width+aa,d),glow=exp(-d/mix(4.,15.,depth));
  float dens=1.-smoothstep(.09,.22,gr);core*=mix(.35,1.,dens);glow*=dens;
  float hue=ns(v*1.6+4.);vec3 col=mix(vec3(.80,.016,.022),vec3(.24,.014,.050),smoothstep(.38,.62,hue));col=mix(col,vec3(1.1,.045,.022),smoothstep(.62,.78,hue)*.8);
  vec3 c=vec3(.010,.0014,.004);c+=col*(core*.80+glow*.16)*mix(.12,1.,depth);
  // темрява за спиною Кози
  vec2 g=(p-vec2(1042,760))/vec2(620,820);c*=mix(.05,1.,smoothstep(.50,1.45,length(g)));
  c*=mix(1.,.45,smoothstep(1250.,1650.,p.y));
  float hz=fb(vec2(p.x*.0022-uT*.05,p.y*.0040+uT*.07)+fb(p*.0018+uT*.03));
  o=vec4(c,smoothstep(.42,.85,hz)*smoothstep(500.,1600.,p.y));
}`;
const FS=HEAD+`
uniform sampler2D uImg,uMask,uBg,uCards;uniform vec2 uLid,uEar;uniform float uFx,uFire;uniform float uJaw,uGlow,uDark,uShade,uBr;
uniform vec4 uHead;   // x зсув, y зсув, нахил, поворот
uniform vec4 uSw;     // сережки: ліва, права, (вільне), ніс вниз; вуха окремо в uEar
uniform vec2 uGaze;
uniform vec4 uMode;   // дим у кулі, ваги: сон, спокій, вихор (думає), спіраль (говорить)
uniform vec4 uPh;     // власні фази диму: дрейф, вихор, спіраль; w - наскільки дим заплив у кулю
const vec2 SZ=vec2(2100.,1750.);
const vec2 BALL=vec2(1034.,1468.);
float lid(inout vec2 q,vec2 c,float slope,float L){ // верхня повіка тягне шкіру з-під брови
  float t=(q.x-c.x)/23.;if(abs(t)>=1.)return 0.;float b=c.y+slope*(q.x-c.x),k=1.-t*t,top=b-15.5*k,bot=b+18.*k,e=mix(top,bot,L),y0=c.y-42.;
  if(q.y>y0&&q.y<e){q.y=y0+(q.y-y0)*(top-y0)/(e-y0);return smoothstep(top-6.,e,q.y)*L;}
  if(q.y>=e&&q.y<bot){vec2 r=(q-c)/vec2(21.,16.);q-=uGaze*vec2(5.,3.)*max(1.-dot(r,r),0.);}return 0.;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uSc-uOff,q=p;
  float over=max(p.x-SZ.x,0.);if(p.x>SZ.x)q.x=SZ.x-530.+abs(mod(over,1060.)-530.); // праворуч повторюється лише стіл зі свічками
  // дихання
  float body=el(q,vec2(1042,1420),vec2(430,330),.6)*(1.-smoothstep(1560.,1640.,q.y));
  q-=vec2((q.x-1042.)*.010,-5.)*uBr*body*(1.-el(q,BALL,vec2(200),.15));
  // голова: маска, нахил, зсув, псевдооб'єм
  float hd=max(max(el(q,vec2(1042,760),vec2(165,250),.75),el(q,vec2(1042,560),vec2(320,110),.5)),max(el(q,vec2(1042,250),vec2(280,270),.5),el(q,vec2(1042,790),vec2(265,170),.45)));
  hd*=1.-smoothstep(930.,1060.,q.y);
  vec2 d=q-vec2(1042,1010);float a=uHead.z*hd;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;q=vec2(1042,1010)+d-uHead.xy*hd;
  float nose=el(q,vec2(1042,860),vec2(55,60),1.5)*hd,brow=el(q,vec2(1042,640),vec2(90,60),1.2)*hd;
  q.x-=uHead.w*(26.*nose+9.*brow-10.*el(q,vec2(1042,300),vec2(250,220),.6));q.y-=uSw.w*(20.*nose-8.*brow);
  // вуха
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;float w=smoothstep(105.,290.,(q.x-1042.)*s)*el(q,vec2(1042.+s*215.,548.),vec2(95.,65.),.6);q.y+=(i==0?uEar.x:uEar.y)*w*26.;}
  // сережки
  for(int i=0;i<2;i++){float cx=i==0?862.:1216.,sw=i==0?uSw.x:uSw.y;float w=(1.-smoothstep(62.,92.,abs(q.x-cx)))*(1.-smoothstep(935.,985.,q.y))*smoothstep(612.,630.,q.y);q.x-=sw*(q.y-612.)*w;}
  // очі
  float ls=lid(q,vec2(945,656.5),.36,uLid.x)+lid(q,vec2(1139.5,661.5),-.36,uLid.y);
  // рот
  float mx=(q.x-1041.)/42.,mk=max(1.-mx*mx,0.),line=961.-9.*mx*mx,gap=uJaw*23.*pow(mk,.5),mouth=0.,my=0.;
  float upl=uJaw*4.*mk*smoothstep(880.,950.,q.y);
  if(q.y>line-upl&&q.y<1110.){float y=q.y-line+upl;gap+=upl;
    if(y<gap){mouth=smoothstep(0.,4.,y)*smoothstep(0.,3.,gap-y);my=y/max(gap,.01);q.y=y<gap*.5?line-.5:line+1.;}
    else {float s=gap;q.y=q.y+upl-s*(1.-smoothstep(985.,1110.,q.y));q.y=max(q.y,line+.5);}
  }else if(q.y>880.&&q.y<=line)q.y+=upl;
  // полум'я
  for(int i=0;i<5;i++){vec2 c=i==0?vec2(471,1480):i==1?vec2(276,1636):i==2?vec2(567,1735):i==3?vec2(1617,1578):vec2(1733,1440);vec2 e=q-c;
    float hF=1.+.55*uFx,w=(1.-smoothstep(14.,34.,abs(e.x)/(1.+.25*uFx)))*smoothstep(0.,-90.,e.y)*smoothstep(-135.*hF,-95.*hF,e.y);float t=uFire*3.+float(i)*4.;
    q.x+=w*(5.*sin(t*1.9)+3.*sin(t*4.3))*(1.+.8*uFx);q.y+=w*7.*sin(t*2.7);
    if(abs(e.x)<40.&&e.y<0.&&e.y>-150.*hF){float g=(1.-smoothstep(26.,40.,abs(e.x)))*(1.-smoothstep(-120.*hF,-150.*hF,e.y));q.y+=g*(-e.y)*(1.-1./hF);}} // язик полум'я тягнеться вгору від ґнота
  // куля: лінза ледь пливе
  vec2 bd=(q-BALL)/190.;float br=length(bd),in_=1.-smoothstep(.93,.985,br);
  if(br<1.){float a=.10*sin(uT*.5)*(1.-br);q+=in_*(1.-br)*vec2(sin(uT*.6+bd.y*4.),cos(uT*.5+bd.x*4.))*6.;}
  vec2 uv=clamp(q,vec2(1),SZ-1.)/SZ;vec3 c=texture(uImg,uv).rgb;c=pow(c,vec3(2.2));float m=texture(uMask,uv).r;vec2 suv=gl_FragCoord.xy/uRes;vec4 B=texture(uBg,suv);
  c*=1.-.35*ls;
  if(mouth>0.){vec3 k=mix(vec3(.010,.002,.003),vec3(.030,.005,.008),my);float tg=smoothstep(1.,.3,length(vec2(mx/.66,(my-1.05)/.55)));k=mix(k,vec3(.17,.035,.042)*(.35+.65*my),tg);c=mix(c,k,mouth);}
  // куля: дим має власні фази і не знає про голос; стани м'яко перетікають один в один
  vec3 tint=mix(vec3(.30,.55,.80),vec3(.70,.025,.022),uMode.z);tint=mix(tint,vec3(.62,.76,.88),uMode.w);
  if(br<1.){
    float lum=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(.50,.012,.016)*lum*1.05+c*.07,in_*uMode.z*.88);  // у вихорі скло червоніє
    c*=1.-in_*.30*uMode.w*(1.-br*br);
    vec2 s=bd*(1.+.55*br*br*br);float ang=atan(bd.y,bd.x),lr=log(br+.10);
    // космос: повільний сталий дрейф, однаковий у всіх станах
    for(int k=0;k<2;k++){float z=k==0?9.:15.;vec2 sp=(s+vec2(uT*.010,uT*.016)*(k==0?1.:.6))*z+float(k)*7.3;vec2 id=floor(sp);float e=h(id);
      if(e>.90){vec2 of=(vec2(h(id+2.),h(id+5.))-.5)*.5;c+=in_*mix(vec3(1.,.95,.85),vec3(1.,.55,.45),uMode.z)*smoothstep(.16,.0,length(fract(sp)-.5-of))*(.55+.45*sin(uT*.7+e*900.))*(k==0?1.1:.6)*mix(1.,.45,uMode.x);}}
    // спокій: клуби, що ліниво перетікають
    // перехід: новий дим проростає крізь старий по м'якому шуму, а клуби поступово втягуються в обертання
    float dn=smoothstep(.25,.75,fb(s*1.3+vec2(uPh.x*.4,9.)));vec4 md=smoothstep(0.,1.,uMode*1.5-.5*dn);md/=max(md.x+md.y+md.z+md.w,.001);
    float tw=(uMode.z+uMode.w)*2.8*(1.-br*.75);vec2 st=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*s;
    vec2 q0=st*1.55+vec2(uPh.x*.55,-uPh.x*.35);float w0=fb(q0),cm=fb(q0*1.5+vec2(w0*1.9+uPh.x*.3,w0*1.4));
    float calm=smoothstep(.34,.74,cm);
    calm*=smoothstep(0.,.40,uPh.w*1.75-(1.-br)*1.0-w0*.55);                // запливає від країв до центру
    // сон: туман розходиться й тане
    vec2 q1=s*(1.9-.9*(1.-uPh.w))+vec2(-uPh.x*.25,uPh.x*.5);float fog=smoothstep(.40,.95,fb(q1+fb(q1*.8)*1.2))*mix(.30,1.,uPh.w)*(.55+.45*smoothstep(-.6,.8,bd.y));
    // вихор: закручена воронка з темним оком
    float th=ang+lr*2.6+uPh.y;vec2 cd=vec2(cos(th),sin(th));float v1=fb(cd*1.35+vec2(lr*1.5+uPh.y*.22,-lr*.9)),v2=fb(cd*3.1+vec2(lr*3.+uPh.y*.3,v1*2.));
    float vor=smoothstep(.34,.68,v1*.55+v2*.45)*smoothstep(.06,.30,br);
    // спіраль: два рівні рукави зі сталим кроком
    float sw=.5+.5*cos(2.*ang-br*13.+uPh.z+(fb(s*3.+uPh.x*.4)-.5)*1.1);float sa=ang-br*6.5+uPh.z*.5;vec2 sd=vec2(cos(sa),sin(sa));float wisp=fb(sd*1.6+vec2(br*7.,uPh.x*.8))*.6+fb(sd*3.4+vec2(br*17.-uPh.x,3.))*.4;float spi=smoothstep(.22,1.05,sw)*smoothstep(.22,.66,wisp+.22*sw)*smoothstep(1.,.80,br);spi=mix(spi,.9,smoothstep(.22,.0,br)*.7);
    vec3 m0=mix(vec3(.12,.32,.62),vec3(.80,.93,1.),calm)*calm*.62*(1.15-br*.6);
    vec3 m1=vec3(.30,.40,.50)*fog*.62;
    vec3 m2=mix(vec3(.45,.008,.012),vec3(1.25,.075,.035),vor*vor)*vor*.95;
    vec3 m3=vec3(.93,.96,1.)*spi*.88;
    c+=in_*(m0*md.y+m1*md.x+m2*md.z+m3*md.w);
    c+=in_*tint*uGlow*.26*exp(-br*br*4.);
  }
  float bl=exp(-max(br-1.,0.)*2.1)*step(1.,br);c+=bl*tint*.56*uGlow*(.12+c*1.9)*m;
  // свічки мерехтять
  float cl=0.;for(int i=0;i<5;i++){vec2 e=i==0?vec2(471,1432):i==1?vec2(276,1590):i==2?vec2(567,1690):i==3?vec2(1617,1532):vec2(1733,1392);float t=uFire*5.+float(i)*9.;cl+=(.5*sin(t*1.7)+.3*sin(t*3.1)+.3*sin(t*5.3))*exp(-dot(p-e,p-e)/26000.);}
  c*=1.+(.20+.22*uFx)*cl;
  float dk=1.-.42*uDark*(1.-.45*exp(-dot(p-vec2(1042,1250),p-vec2(1042,1250))/500000.));c*=dk;
  // шари: тунель -> карти позаду -> коза
  vec4 K=texture(uCards,suv);vec3 bk=B.rgb*(1.-K.a)+pow(K.rgb/max(K.a,.001),vec3(2.2))*K.a;bk*=1.-.45*uFx;c=mix(bk,c,m);
  for(int i=0;i<5;i++){vec2 e=p-(i==0?vec2(471,1432):i==1?vec2(276,1590):i==2?vec2(567,1690):i==3?vec2(1617,1532):vec2(1733,1392));float d2=dot(e,e);c+=vec3(1.,.36,.07)*(1.+1.1*uFx)*(1.+.8*cl)*(.16*exp(-d2/2600.)+.045*exp(-d2/22000.))*(1.-.55*m);}
  c+=B.a*vec3(.12,.030,.040)*(1.-.7*m);
  c=pow(max(c,0.),vec3(1./2.2));c=mix(c,1.-exp(-c*1.6),smoothstep(.85,1.4,max(c.r,max(c.g,c.b))));
  float x=gl_FragCoord.x/uRes.x;float sh=smoothstep(.50,.70,x)*uShade;c=mix(c,vec3(.085,.012,.026),sh*.38);
  c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.012;o=vec4(c,1);
}`;
/* Карти: справжні прямокутники в 3D з перспективою. uM - обертання, uP - центр (px картинки) і масштаб, uB - розмиття. */
const CV=`#version 300 es
uniform vec2 uRes,uOff;uniform float uSc;uniform mat3 uM;uniform vec3 uP;out vec2 vU;out vec3 vN;out vec3 vQ;
void main(){vec2 q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;vU=q*1.12;vec3 l=uM*vec3(vU*vec2(80.,128.),0.)*uP.z;vN=uM*vec3(0,0,1);
  float w=1.-l.z/900.;vec2 p=uP.xy+l.xy/w;vQ=l;vec2 s=(p+uOff)*uSc/uRes*2.-1.;gl_Position=vec4(vec2(s.x,-s.y)*w,0,w);}`;
const CF=`#version 300 es
precision highp float;in vec2 vU;in vec3 vN,vQ;out vec4 o;uniform sampler2D uTex;uniform float uB,uL,uShade;uniform vec2 uRes;
void main(){vec2 q=abs(vU)*vec2(80.,128.),b=q-vec2(80.,128.)+9.;float d=length(max(b,0.))+min(max(b.x,b.y),0.)-9.;
  float e=max(length(vec2(dFdx(d),dFdy(d)))*.75,uB*7.);float a=1.-smoothstep(-e,uB>.0?e*.6:e*.35,d);if(a<.004)discard;
  vec3 t=texture(uTex,vU*.5/1.0+.5,uB*4.2).rgb;vec3 n=normalize(vN);if(n.z<0.)n=-n;
  float k=.30+.75*max(dot(n,normalize(vec3(-.45,-.55,.75))),0.);float ln=smoothstep(.30,.75,t.g+t.b*.3);
  vec3 h=normalize(normalize(vec3(-.4,-.7,.6))+vec3(0,0,1));float s=pow(max(dot(n,h),0.),26.);
  vec3 c=t*k*vec3(1.,.93,.95)+ln*s*vec3(.95,.88,.85)*.75+s*vec3(.16,.05,.06);
  float ed=1.-smoothstep(0.,3.2,-d);c=mix(c,vec3(.62,.20,.20)*(k+.4*s),ed*.75);c+=vec3(.30,.02,.03)*pow(1.-n.z,2.)*.8;
  c*=uL;float x=gl_FragCoord.x/uRes.x;a*=1.-.92*smoothstep(.50,.66,x)*uShade;o=vec4(c*a,a);}`;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
// сорочка карти: малюється один раз у високій роздільності
function cardBack(){
  const W=640,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),T=6.28318;
  const bg=g.createRadialGradient(W/2,H/2,40,W/2,H/2,620);bg.addColorStop(0,'#7a1428');bg.addColorStop(1,'#4a0a18');g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.strokeStyle=g.fillStyle='#c3d3dd';g.lineCap=g.lineJoin='round';
  const box=(m,w,r)=>{g.lineWidth=w;g.beginPath();g.roundRect(m,m,W-2*m,H-2*m,r);g.stroke()};box(26,7,26);box(42,2.5,16);box(78,3,8);
  for(let i=0;i<26;i++)for(const y of[60,H-60]){g.beginPath();g.arc(70+i*20,y,i%2?3:5.5,0,T);g.fill()}
  for(let i=1;i<45;i++)for(const x of[60,W-60]){g.beginPath();g.arc(x,60+i*20.2,i%2?3:5.5,0,T);g.fill()}
  const scroll=(x,y,r,d,a)=>{g.beginPath();for(let i=0;i<=70;i++){const t=i/70,q=r*(1-t*.9),b=a+d*t*9.5;g.lineTo(x+q*Math.cos(b),y+q*Math.sin(b))}g.stroke();g.beginPath();g.arc(x+r*.1*Math.cos(a+d*9.5),y+r*.1*Math.sin(a+d*9.5),4.5,0,T);g.fill()};
  const leaf=(x,y,a,l,w)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,-l*.5,0,-l);g.quadraticCurveTo(-w,-l*.5,0,0);g.fill();g.restore()};
  for(const sx of[1,-1])for(const sy of[1,-1]){g.save();g.translate(W/2,H/2);g.scale(sx,sy);g.lineWidth=5;
    scroll(150,-330,68,1,2.4);scroll(205,-210,44,-1,1.2);scroll(62,-262,40,-1,-.4);scroll(196,-88,34,1,3.6);scroll(70,-376,30,1,.6);
    g.beginPath();g.moveTo(0,-206);g.bezierCurveTo(60,-190,90,-270,110,-300);g.stroke();g.beginPath();g.moveTo(222,0);g.bezierCurveTo(236,-60,200,-140,226,-250);g.stroke();
    g.lineWidth=3;for(let i=0;i<7;i++){const a=i/6*1.5708;g.beginPath();g.moveTo(236-34*Math.cos(a),-428+34*Math.sin(a));g.lineTo(236-82*Math.cos(a),-428+82*Math.sin(a));g.stroke()}g.beginPath();g.arc(236,-428,92,1.5708,3.1416);g.stroke();
    for(const[x,y,a,l]of[[112,-298,.9,40],[96,-250,2.2,34],[226,-250,-.3,42],[214,-160,-1.1,34],[222,-150,1.0,26],[40,-330,-.5,34],[150,-420,1.57,38],[118,-196,2.6,36],[172,-150,-2.4,34]])leaf(x,y,a,l,13);g.restore()}
  g.save();g.translate(W/2,H/2);for(const[r,w]of[[178,6],[166,2.5],[112,3],[42,4]]){g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,T);g.stroke()}
  for(let i=0;i<48;i++){g.beginPath();g.arc(192*Math.cos(i/48*T),192*Math.sin(i/48*T),i%4?2.6:5.5,0,T);g.fill()}
  for(let i=0;i<16;i++){g.save();g.rotate(i/16*T);leaf(0,-46,0,i%2?58:64,i%2?9:17);g.lineWidth=2.6;g.beginPath();g.moveTo(0,-116);g.quadraticCurveTo(24,-138,0,-162);g.quadraticCurveTo(-24,-138,0,-116);g.stroke();g.beginPath();g.arc(0,-139,5,0,T);g.fill();g.restore()}
  g.lineWidth=4;g.beginPath();g.moveTo(-32,0);g.quadraticCurveTo(0,-32,32,0);g.quadraticCurveTo(0,32,-32,0);g.stroke();g.beginPath();g.arc(0,0,9,0,T);g.fill();g.restore();return c;
}
// вільний політ: довгі незалежні траєкторії, перекиди навколо трьох осей, частина карт пролітає за спиною Кози
const rng=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
const CARDS=[...Array(17)].map((_,i)=>{const r=k=>rng(i*31+k*1.7),front=i>=13;return{front,z:front?1.3+r(1)*.4:.72+r(1)*.66,
  x0:front?(i%2?60:1900):(i+.5)/13*2100,ax:front?90:190+r(3)*230,wx:.07+r(4)*.09,px:r(5)*6.28,
  v:(24+r(6)*34)*(r(7)<.35?-1:1),y0:r(8)*2300,ay:40+r(9)*70,wy:.25+r(10)*.3,
  s:[(.22+r(11)*.42)*(r(12)<.5?-1:1),(.25+r(13)*.5)*(r(14)<.5?-1:1),(.08+r(15)*.2)*(r(16)<.5?-1:1)],p:[r(17)*6.28,r(18)*6.28,r(19)*6.28]}}).sort((a,b)=>a.z-b.z);
const rotM=(a,b,c)=>{const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
  return[cc*cb,sc*cb,-sb,cc*sb*sa-sc*ca,sc*sb*sa+cc*ca,cb*sa,cc*sb*ca+sc*sa,sc*sb*ca-cc*sa,cb*ca]};
function init(cv,opt={}){
  const gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:!!opt.test});if(!gl)throw Error('webgl2');
  const half=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');
  const prog=(v,f)=>{const p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return{p,L:{}}};
  const PB=prog(VS,BG),PM=prog(VS,FS),PC=prog(CV,CF);let cur;
  const use=q=>{cur=q;gl.useProgram(q.p)},loc=n=>cur.L[n]??=gl.getUniformLocation(cur.p,n),u=(n,...v)=>gl['uniform'+v.length+'f'](loc(n),...v);
  gl.bindVertexArray(gl.createVertexArray());let ready=0;
  const an=gl.getExtension('EXT_texture_filter_anisotropic');
  const load=(i,src)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8)};
  load(2,cardBack());
  ['oracle.webp','mask.webp'].forEach((src,i)=>{const im=new Image();im.onload=()=>{load(i,im);if(++ready===2&&opt.onready)opt.onready()};im.onerror=()=>opt.onerror&&opt.onerror();im.src=src});
  const target=(unit,hf)=>{const t=gl.createTexture(),f=gl.createFramebuffer();let w=0,h=0;return{f,size(W,H){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);if(w!==W||h!==H){w=W;h=H;gl.texImage2D(gl.TEXTURE_2D,0,hf?gl.RGBA16F:gl.RGBA8,W,H,0,gl.RGBA,hf?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)}gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,W,H)}}};
  const tB=target(3,half),tC=target(4,false);
  let state='sleep',since=0,now=0,gx=0,gy=0,vf=null,scale=opt.scale||Math.min(devicePixelRatio||1,2),bgK=.8,blink=5,tw=6;
  const A={x:0,y:26,r:.035,yaw:.1,nod:1,lid:1,glow:.02,dark:1,ear:-.7,gx:0,gy:0};const M=[1,0,0,0],M2=[1,0,0,0],P=[0,0,0,0];let cardT=0,fireT=0,fl=0,fx=0; // власні годинники: швидкість міняється, а картки й полум'я не стрибають
  const FX=clamp(opt.fx??1);let lear=0,nextAct=0,look=0,slow=0,quiet=0,lastAcc=0,pose=0,phrases=0,ball=0;let jaw=0,foc=null,quietMode=false,sw=[0,0],sv=[0,0],px=0,pr=0;
  // ---------- жести: короткі зміщення поверх пози ----------
  const LEN={accent:.5,wink:.45,snort:.6,shake:.8,nod:.5,perk:.4,tilt:1.2},acts=[];
  const G={x:0,y:0,r:0,yaw:0,nod:0,ear:0},R={...G};let gjaw=0,wink=0;
  const LIM={x:[-26,26],y:[-14,30],r:[-.06,.06],yaw:[-.5,.5],nod:[-.5,1.1],ear:[-1.2,1.2]}; // yaw гне морду окремо від шиї: понад .5 обличчя кривиться, тож повертаємо голову через x та r
  function gesture(n,power=1){
    if(!LEN[n]||state==='sleep'||quietMode&&(n==='snort'||n==='shake'||n==='wink'))return;
    const i=acts.findIndex(a=>a.n===n);if(i>=0)acts.splice(i,1);else if(acts.length>1)acts.shift();
    acts.push({n,t0:now,p:power*(quietMode?.5:1),side:Math.random()<.5?-1:1});
  }
  // пози мовця: Коза переходить між ними в кінці речень
  const POSE=[{x:-9,yaw:-.18,r:-.016,nod:0},{x:9,yaw:.18,r:.016,nod:0},{x:0,yaw:0,r:0,nod:.2},{x:4,yaw:.08,r:.024,nod:0}];
  const pick=(...w)=>{let q=Math.random();for(const[n,p]of w){if((q-=p)<0)return n}return w[0][0]};
  function gestures(dt){
    const g={x:0,y:0,r:0,yaw:0,nod:0,ear:0};gjaw=0;wink=0;let le=0; // le - різниця між вухами
    for(let i=acts.length;i--;){const a=acts[i],s=now-a.t0,u=s/LEN[a.n],p=a.p;if(u>=1){acts.splice(i,1);continue}const e=Math.sin(u*Math.PI);
      if(a.n==='wink'){wink=ss(0,.09,s)*ss(.42,.30,s);g.r-=.018*e*p;g.y+=3*e*p}
      if(a.n==='snort'){gjaw=.35*Math.abs(Math.sin(28*s))*(1-u)*p;g.nod+=.45*e*p;g.y+=7*e*p;g.ear-=.8*e*p}
      if(a.n==='shake'){const w=x=>x>0?Math.sin(x*18)*Math.max(0,1-x/.8)*ss(0,.08,x):0;g.yaw+=.35*w(s)*a.side*p;g.x+=8*w(s)*a.side*p;g.r+=.012*w(s)*a.side*p;g.ear+=.9*w(s-.08)*p}
      if(a.n==='accent'){g.nod+=.15*e*p;g.y+=4*e*p;g.x+=2.5*e*a.side*p;g.r+=.007*e*a.side*p;g.ear+=.3*e*p;le+=.4*e*a.side*p} // наголошене слово
      if(a.n==='nod'){g.nod+=.5*e*p;g.y+=8*e*p}
      if(a.n==='perk'){g.ear+=.9*e*p;g.y-=6*e*p;g.nod-=.15*e*p}
      if(a.n==='tilt'){const h=ss(0,.35,s)*ss(1.2,.8,s);g.r+=.03*h*a.side*p;g.x+=4*h*a.side*p;g.ear+=.35*h*p}}
    for(const n in G)G[n]+=(g[n]-G[n])*(1-Math.exp(-dt*26)); // перерваний жест не смикає
    lear+=(le-lear)*(1-Math.exp(-dt*26));if(state==='think'&&!quietMode){G.x+=.35*Math.sin(now*21);G.r+=.0012*Math.sin(now*17)} // дрібне тремтіння
    for(const n in R)R[n]=clamp(A[n]+G[n],...LIM[n]);
  }
  function set(n){if(n===state&&n!=='wake')return;state=n;since=now;nextAct=now+1.2;look=now+3;ball=slow=quiet=phrases=0;api.onstate&&api.onstate(n)}
  function animate(dt){
    const t=now,s=t-since,lx=foc?foc.x:gx,ly=foc?foc.y:gy,v=vf&&state!=='sleep'?clamp(vf(t)):null,T={x:5*Math.sin(t*.43)+lx*(foc?20:5),y:3*Math.sin(t*.61),r:.010*Math.sin(t*.37)+(foc?lx*.028:0),yaw:lx*.38+.1*Math.sin(t*.31),nod:-ly*(foc?.6:.25),lid:.10,glow:.42,dark:0,ear:.12*Math.sin(t*.5),gx:lx,gy:-ly};let k=3;
    if(state==='sleep'){Object.assign(T,{x:0,y:26+4*Math.sin(t*.95),r:.035,yaw:.1,nod:1.1,lid:1,glow:.02,dark:1,ear:-.7,gx:0,gy:0});k=1.3}
    if(state==='wake'){const q=ss(.2,2,s);Object.assign(T,{y:mix(26,-9,q),r:mix(.035,0,q)+.022*Math.sin(s*9)*ss(1,1.2,s)*ss(2.2,1.6,s),nod:mix(1,-.5,q),lid:s<.6?.7:s<.95?1:s<1.5?.45:0,glow:.05+.40*q,dark:1-q,ear:s>.8&&s<1.9?.9*Math.sin(s*17):.3});k=7;if(s>3)set('idle')}
    const soft=quietMode?.5:1,loud=v!==null&&v>.05;
    if(state==='think'){ // голова кружляє над кулею
      Object.assign(T,{x:14*Math.sin(t*.95),y:18+6*Math.cos(t*.95),r:.02*Math.sin(t*.6),yaw:.3*Math.sin(t*.95+.6),nod:.72+.12*Math.sin(t*1.3),lid:.42,glow:1,dark:mix(.35,.8,fx),ear:-.25+.2*Math.sin(t*1.7),gx:0,gy:1});k=2.6;
      if(t>look+.5)look=t+3+Math.random();
      if(foc||t>look&&!quietMode)Object.assign(T,{y:foc?6:12,nod:foc?.3:.5,lid:.14,gx:lx*(foc?1:0),gy:foc?-ly:0},foc&&{x:6*Math.sin(t*.95),yaw:lx*.3+.12*Math.sin(t*.95)}); // погляд на гостя
      if(t>nextAct){nextAct=t+(quietMode?5:1.5+Math.random()*1.5);gesture(quietMode?'tilt':loud?pick(['tilt',.5],['nod',.3],['perk',.2]):pick(['snort',.3],['shake',.3],['tilt',.25],['perk',.15]))}}
    if(state==='speak'){ // рух іде за голосом: наголос штовхає голову, пауза міняє позу
      const m=v!==null?v:clamp(.5+.5*Math.sin(t*13)*Math.sin(t*3.1+1)+.25*Math.sin(t*21))*ss(-.75,-.3,Math.sin(t*1.25));
      slow+=(m-slow)*(1-Math.exp(-dt*2.5));
      if(m>slow+.22&&t-lastAcc>.9){lastAcc=t;gesture('accent')}
      const was=quiet;quiet=m<.04?quiet+dt:0;
      if(was<=.35&&quiet>.35){pose=(pose+1+(Math.random()*3|0))%4;if(Math.random()<.4)gesture('perk');if(++phrases>=2+(Math.random()*2|0)){phrases=0;ball=t+.8}}
      const o=POSE[pose];
      Object.assign(T,{x:o.x+lx*3+3*Math.sin(t*.7),y:4*Math.sin(t*.9)-m*3,r:o.r+.008*Math.sin(t*.63),yaw:o.yaw+lx*.12+.08*Math.sin(t*.47),nod:o.nod+.12*Math.sin(t*1.1)-m*.12,lid:.13+.08*Math.sin(t*.8),glow:.7,ear:.3*Math.sin(t*1.6)+.2*Math.sin(t*3.7)});k=2.2;
      if(foc)Object.assign(T,{x:0,yaw:0,nod:.05,gx:lx,gy:-ly});else if(t<ball&&!quietMode)Object.assign(T,{y:9,nod:.4,lid:.35,gx:0,gy:1}); // погляд у кулю
      if(v===null)jaw+=(m-jaw)*Math.min(1,dt*20)}
    if(quietMode&&(state==='think'||state==='speak'))for(const n of['x','r','yaw','ear'])T[n]*=soft;
    if(v!==null)jaw+=(clamp(v*(state==='think'?1.3:1))-jaw)*Math.min(1,dt*20); // голос рухає ротом у будь-якому стані
    else if(state!=='speak')jaw+=((state==='wake'&&s>.95&&s<2?Math.sin((s-.95)/1.05*3.14):0)-jaw)*Math.min(1,dt*8);
    if(state!=='sleep'&&state!=='wake'){if(t>blink+.17)blink=t+2.4+Math.random()*3.6;if(t>blink)T.lid=1;if(t>tw+.35)tw=t+4+Math.random()*5;if(t>tw)T.ear+=.8*Math.sin((t-tw)*36)}
    for(const n in T)A[n]+=(T[n]-A[n])*(1-Math.exp(-dt*(n==='lid'&&state!=='sleep'?24:n==='ear'?14:n==='glow'?1.1:k)));
    gestures(dt);
    // паранормальне: наростає за .9 с, згасає за 1.4 с
    fl+=clamp((state==='think'?Math.min(FX,quietMode?.2:1):0)-fl,-dt/1.4,dt/.9);fx=FX*ss(0,FX||1,fl);
    cardT+=dt*(1+2.6*fx);fireT+=dt*(1+.5*fx);
    // дим у кулі: швидкості постійні, переходи між станами плавні
    const want={sleep:0,wake:1,idle:1,think:2,speak:3}[state];const kr=1-Math.exp(-dt*(want===0?.9:1.15));for(let i=0;i<4;i++){M2[i]+=((i===want?1:0)-M2[i])*kr;M[i]+=(M2[i]-M[i])*kr} // подвійне згладжування: м'який старт і м'який фініш
    P[0]+=dt*.16;P[1]=(P[1]-dt*2.1*(.25+.75*M[2]));P[2]=(P[2]-dt*1.15*(.35+.65*M[3]))%12.56637;P[3]+=((state==='sleep'?0:1)-P[3])*(1-Math.exp(-dt*(state==='sleep'?.30:.75)));
    const vx=(R.x-px)/Math.max(dt,.004),vr=(R.r-pr)/Math.max(dt,.004);px=R.x;pr=R.r;
    for(let i=0;i<2;i++){sv[i]+=((R.r*.9-sw[i])*30-sv[i]*1.5-vx*.028-vr*3+(i?.05:.06)*Math.sin(t*(1.3+i*.17)))*Math.min(dt,.033);sw[i]=clamp(sw[i]+sv[i]*Math.min(dt,.033),-.14,.14)}
  }
  function drawCards(front,W,H,ox,oy,sc,wide){
    use(PC);gl.uniform1i(loc('uTex'),2);u('uRes',W,H);u('uOff',ox,oy);u('uSc',sc);u('uShade',front&&wide?1:0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for(const c of CARDS){if(c.front!==front)continue;const t=cardT;
      const y=((c.y0+c.v*t)%2300+2300)%2300-280+c.ay*Math.sin(t*c.wy+c.px),x=c.x0+c.ax*Math.sin(t*c.wx*2+c.px)+60*Math.sin(t*c.wx*5.3+c.p[0]);
      if(front&&wide&&x>1500)continue;
      gl.uniformMatrix3fv(loc('uM'),false,rotM(c.p[0]+t*c.s[0]+.5*Math.sin(t*.6+c.px),c.p[1]+t*c.s[1],c.p[2]+t*c.s[2]));
      const b=front?.75:Math.max(0,(.84-c.z)*2);u('uP',x,y,c.z);u('uB',b);u('uL',front?.62*(1-.45*fx):.75+.75*ss(.7,1.25,c.z));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
    gl.disable(gl.BLEND);
  }
  function draw(){
    if(ready<2)return;const W=Math.round(cv.clientWidth*scale),H=Math.round(cv.clientHeight*scale);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    const wide=innerWidth/innerHeight>1.15,sc=Math.max(H/1750,wide?W*.60/2100:W/2100);
    let ox=(wide?.33:.5)*W/sc-1042;ox=wide?Math.min(0,ox):clamp(ox,W/sc-2100,0);const oy=-(1750-H/sc)*.35;
    const bw=Math.round(W*bgK),bh=Math.round(H*bgK);tB.size(bw,bh);use(PB);u('uRes',bw,bh);u('uOff',ox,oy);u('uSc',sc*bgK);u('uT',now);gl.drawArrays(gl.TRIANGLES,0,3);
    tC.size(W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);drawCards(false,W,H,ox,oy,sc,wide);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);use(PM);['uImg','uMask',,'uBg','uCards'].forEach((n,i)=>gl.uniform1i(loc(n),i));
    u('uRes',W,H);u('uOff',ox,oy);u('uSc',sc);u('uT',now);u('uJaw',clamp(Math.max(jaw,gjaw)));u('uLid',clamp(A.lid),clamp(Math.max(A.lid,wink)));u('uGlow',A.glow);u('uDark',A.dark);u('uShade',wide?1:0);u('uBr',Math.sin(now*(state==='sleep'?1:1.5)));
    u('uHead',R.x,R.y,R.r,R.yaw);u('uSw',sw[0],sw[1],0,R.nod);u('uEar',clamp(R.ear+lear,-1.2,1.2),clamp(R.ear-lear,-1.2,1.2));u('uFx',fx);u('uFire',fireT);u('uGaze',A.gx,A.gy);u('uMode',...M);u('uPh',...P);gl.drawArrays(gl.TRIANGLES,0,3);
    drawCards(true,W,H,ox,oy,sc,wide);
  }
  const api={onstate:null,get state(){return state},get ready(){return ready===2},set,voice:f=>vf=f,look:(x,y)=>{gx=x;gy=y},gesture,focus:p=>foc=p,calm:b=>quietMode=!!b,get dbg(){return{...R,fx,cardT,jaw:Math.max(jaw,gjaw)}},step(_,n=1,dt=.016){for(let i=0;i<n;i++){now+=dt;animate(dt)}},draw};
  if(!opt.test){let last=0,acc=0,c=0;const f=ms=>{requestAnimationFrame(f);const raw=last?(ms-last)/1000:.016;last=ms;now+=Math.min(raw,.05);animate(Math.min(raw,.05));draw();if(raw<.5){acc+=raw;if(++c===45){if(acc/c>.026){if(bgK>.45)bgK*=.75;else if(scale>1.25)scale=Math.max(1.25,scale*.88)}acc=c=0}}};requestAnimationFrame(f)}
  return api;
}
window.Oracle={init,cardBack};
})();
