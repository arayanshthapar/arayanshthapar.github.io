/* The tower. A brick building where every window is a real room you can look into, and every room dances to the song.
   One picture per frame, worked out on the graphics chip. Tower(canvas) gives back {draw, size, song, close}, or null where the phone can't do it. */
self.Tower=async function(cv,base=''){
const gl=cv.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'high-performance'});if(!gl)return null;
const CW=3,CH=3.3,N=64,ROWS=64,HC=32,HR=40; // bay width and height in metres; the grid; the first window
/* ---------- programs ---------- */
const VS=`#version 300 es
out vec2 v;void main(){v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,0.,1.);}`;
const FS=smear=>`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
in vec2 v;out vec4 o;
uniform vec3 uPos,uAir;uniform mat3 uR;uniform vec2 uA,uMove;uniform float uPx,uT,uAmb,uSnow,uOut,uFog,uOnce;uniform vec3 uEdge;uniform vec3 uTint[8];
uniform sampler2D uWall,uMask,uRoom,uWho,uCell,uGlow;
const float CW=3.,CH=3.3,OW=2.1,OH=2.3,OZ=.35,DP=.2;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 sky(float y){return mix(vec3(.030,.042,.078),vec3(.005,.009,.024),smoothstep(-.1,.8,y));}
vec4 rect(int k){return k==0?vec4(0.,0.,.5,2./3.):k<5?vec4(.5+.25*float((k-1)&1),(1./3.)*float((k-1)>>1),.25,1./3.):vec4(.25*float(k-5),2./3.,.25,1./3.);}
vec4 who(vec2 p,int w,float fw,float soft){ // a dancer: p is metres from the middle of the floor
  vec2 u=vec2((p.x+1.25)/2.5,1.-(p.y+.12)/2.5);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);
  float m=float(textureSize(uWho,0).x)/4.,l=max(0.,log2(max(fw*m/2.5,1e-4)))+soft,e=.5*exp2(l)/m;u=clamp(u,e,1.-e);
  return textureLod(uWho,(vec2(float(w&3),float(w>>2))+u)/vec2(4.,3.),l);}
vec3 home(vec3 a,vec3 r,int k,int w,int cur,float fw,vec3 T,float tinted,float I,float sd){ // looking into a flat: a is where the look goes in, r how it slants, third number is depth
  float sx=(r.x>0.?1.8:-1.8)-a.x,sy=(r.y>0.?2.95:0.)-a.y,s=min(3.8,min(abs(r.x)<1e-4?9.:sx/r.x,abs(r.y)<1e-4?9.:sy/r.y));vec3 h=a+r*s;
  float z=5./(5.+s),px=(k==0?1536.:768.)/3.*z,l=max(0.,log2(max(fw*px,1e-4)));vec2 p=vec2(h.x,h.y-1.5)*z/1.5;vec4 R=rect(k);float e=.5*exp2(l)/(k==0?1536.:768.);
  vec2 u=clamp(p*vec2(.5,-.5)+.5,e,1.-e);vec3 C=textureLod(uRoom,R.xy+u*R.zw,l).rgb;C*=1.+1.1*smoothstep(2.,5.5,l);float Y=dot(C,vec3(.3,.55,.15));C=mix(C,vec3(Y*2.1+.02),tinted);
  float dx=(sd-.5)*.5;vec4 D=vec4(0.);float rim=0.;
  if(w>=0){vec2 q=(a+r*1.05).xy;D=who(vec2(q.x-dx,q.y)*.87,w,fw,0.);rim=clamp(D.r-who(vec2(q.x-dx,q.y)*.87+vec2(.020,.015),w,fw,.6).r,0.,1.);if(r.y<0.&&s<3.79&&abs(h.y)<.01){vec2 g=vec2(h.x-dx,(s-1.05)*1.4);C*=1.-.62*exp(-dot(g,g)*7.);}} // their shadow on the floor
  vec3 F=C*T*I;vec3 B=vec3(.026,.016,.016)*T*I+D.b*(1.-D.g*.35)*vec3(.34,.13,.035)*T*I*1.2+rim*(Y*1.1+.05)*T*I*vec3(1.,.80,.60);F=mix(F,B,D.r);
  if(cur==1){ // a thin curtain: the light comes through it, and so does whoever is dancing
    vec2 q=(a+r*.22).xy;float f=sin(q.x*31.+sin(q.y*1.7+sd*9.)*1.1+sd*20.),g=sin(q.x*13.+sd*40.);float c=.30+.10*f+.05*g+.20*exp(-pow(length((q-vec2(dx*2.,1.75))/vec2(1.2,1.3)),2.));
    float sh=0.;if(w>=0){vec2 q2=(a+r*.75).xy;sh=who(vec2(q2.x-dx,q2.y)*.87,w,fw,1.4).r;}vec3 W=mix(vec3(1.,.80,.56),vec3(1.),tinted);F=W*T*I*c*1.55*(1.-.86*sh);}
  else if(cur==2){vec2 q=(a+r*.12).xy;if(q.y>1.45+sd*.7){float y=fract(q.y*26.),vis=clamp(1.-fw*30.,0.,1.);float b=mix(.42,.18+.6*smoothstep(.15,.5,y)*(1.-smoothstep(.85,1.,y)),vis);F=mix(vec3(1.,.78,.52),vec3(1.),tinted)*T*I*b*.62;}}
  return F+C*vec3(.018,.026,.050);}
float cov=1.;
vec3 look(vec3 ro,vec3 d){
  if(d.z>-.03)return sky(d.y);float t=ro.z/-d.z;vec2 P=ro.xy+d.xy*t;float fw=t*uPx/max(.3,-d.z);if(uFog>0.){vec2 a=clamp(vec2(P.x-uEdge.x*CW,uEdge.y*CW-P.x)/fw+.5,0.,1.);cov=a.x*a.y*clamp((uEdge.z*CH-P.y)/fw+.5,0.,1.);if(cov<=0.)return vec3(0.);}if(P.y>${ROWS}.*CH)return sky(d.y);
  vec2 G=vec2(CW,CH),c=floor(P/G),L=P-c*G;ivec2 ci=ivec2(c)&63;vec4 s=texelFetch(uCell,ci,0);float again=uOnce>.5&&max(abs(c.x-32.),abs(c.y-40.))>30.5?1.:0.;if(again>0.)s.r=min(s.r,.05);float I=s.r*s.r*2.5;int tn=int(s.g*255.+.5),b=int(s.b*255.+.5),w=int(s.a*255.+.5)-1;
  vec3 T=uTint[tn&7],lit=T*I;float tinted=tn==0?0.:1.,sd=h1(c+3.),vr=floor(h1(c+17.)*4.);if(ci==ivec2(${HC},${HR}))vr=0.;
  vec3 gl=texture(uGlow,P/G/64.).rgb*(1.-again);vec2 wu=vec2((vr+L.x/CW)/4.,1.-L.y/CH);float lw=max(0.,log2(max(fw*256.,1e-4)));
  vec3 W=textureLod(uWall,wu,lw).rgb;float S=textureLod(uMask,vec2(wu.x,wu.y*.496),lw).r;S*=S;
  vec2 h=vec2(OW,OH)*.5,q=L-vec2(CW*.5,OZ+OH*.5),e=abs(q)-h;float in_=(1.-smoothstep(-fw*.6,fw*.6,e.x))*(1.-smoothstep(-fw*.6,fw*.6,e.y));
  float near_=exp(-length(max(e,0.))*3.4);vec3 col=W*(uAmb+gl*.85+lit*near_*.36)+S*lit*.75+lit*exp(-length(max(e,0.))*7.)*.028+gl*.010;
  if(in_>.002){
    vec2 k=d.xy/-d.z,q1=q+k*DP,e1=abs(q1)-h;vec3 f;
    if(e1.x>0.||e1.y>0.){vec2 a=(h-sign(k)*q)/(abs(k)+1e-5)/DP;float dep=clamp(min(a.x,a.y),0.,1.);f=vec3(.10,.050,.038)*(uAmb*.8+gl)+vec3(.42,.25,.18)*lit*(.06+.55*dep*dep);}
    else{vec2 L1=q1+vec2(CW*.5,OZ+OH*.5),u=vec2((vr+L1.x/CW)/4.,1.-L1.y/CH);float M=textureLod(uMask,vec2(u.x,.504+u.y*.496),lw).r,S1=textureLod(uMask,vec2(u.x,u.y*.496),lw).r;
      vec3 fr=textureLod(uWall,u,lw).rgb*(uAmb+gl*.8)+S1*S1*lit*.6;float mir=sd>.5?1.:-1.;if(ci==ivec2(${HC},${HR}))mir=1.;
      vec3 a=vec3(q1.x*mir,q1.y+OZ+OH*.5,0.),r=vec3(k.x*mir,k.y,1.);vec3 g=home(a,r,b&15,w,b>>4,fw,T,tinted,I,ci==ivec2(${HC},${HR})?.5:sd);
      float fz=.05+.5*pow(1.-min(1.,-d.z),3.);vec3 rf=sky(-d.y*.6+.25)*1.5+uAir*.10;rf*=.7+.6*smoothstep(.35,.65,h1(floor(vec2(q1.x*1.43+1.5,q1.y*1.74+2.))+c));g+=rf*fz*3.;f=mix(fr,g,M);}
    col=mix(col,f,in_);}
  if(uFog>0.)return mix(col,vec3(.034,.052,.105)+uAir*.05,uFog*(1.25-.5*smoothstep(26.,46.,P.y/CH)));float far=1.-exp(-t*.0036);return mix(col,uAir*.055+vec3(.008,.012,.026),far*.7);}
float flakes(vec2 p,float k,float sp){p.y+=uT*sp;p.x+=sin(uT*.5+p.y*1.1+k*4.)*.16;vec2 g=floor(p),f=p-g-.5;float r=h1(g+k*17.);if(r<.5)return 0.;vec2 q=vec2(h1(g+k*3.1),h1(g+k*5.7+9.))-.5;return smoothstep(.022+.040*r*r,.0,length(f-q*.7));}
void main(){
  vec3 d=normalize(uR*vec3(v*uA,-1.)),c=vec3(0.);
  ${smear?`float j=h1(gl_FragCoord.xy);for(int i=0;i<6;i++){c+=look(uPos+vec3(uMove*((float(i)+j)/6.-.5),0.),d);}c/=6.;`:'c=look(uPos,d);'}
  if(uSnow>0.){vec2 p=v*uA/uA.y;vec2 m=uPos.xy*.09;float w=flakes(p*3.2+m*1.6,1.,1.15)*.8+flakes(p*6.+m*1.2,2.,1.5)*.6+flakes(p*11.+m*.8,3.,1.9)*.4;c+=w*uSnow*(vec3(.16,.19,.26)+uAir*1.5);}
  if(uFog<=0.)c*=1.-.42*pow(length(v*vec2(.62,.70)),2.6);c=max(c,0.);
  c=mix(c,.66+.34*(1.-exp(-(c-.66)/.34)),step(.66,c));c=pow(c,vec3(1./2.2));c+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022;
  o=vec4(clamp(c,0.,1.),1.)*uOut*cov;}`;
const BV=`#version 300 es
layout(location=0)in vec4 ab;layout(location=1)in vec4 rk;out vec2 p;flat out vec4 q;flat out vec4 r;out float u;
void main(){vec2 c=vec2(float((gl_VertexID&1)*2-1),float((gl_VertexID>>1)*2-1));q=ab;r=rk;u=0.;
  if(rk.w>1.5){float w=c.y*.5+.5;u=c.x*.5+.5;vec2 top=vec2(rk.x+c.x*.10,rk.y+.10);p=mix(mix(ab.xy,ab.zw,u),top,w);}
  else{vec2 a=ab.xy,b=ab.zw,m=(a+b)*.5,x=b-a;float l=length(x);x=l<1e-4?vec2(1.,0.):x/l;float e=max(rk.x,rk.y)+.02;p=m+x*c.x*(l*.5+e)+vec2(-x.y,x.x)*c.y*e;}
  float cell=rk.z;vec2 g=vec2(mod(cell,4.),floor(cell/4.)),n=(g+vec2((p.x+1.25)/2.5,1.-(p.y+.12)/2.5))/vec2(4.,3.);gl_Position=vec4(n*2.-1.,0.,1.);}`;
const BF=`#version 300 es
precision highp float;in vec2 p;flat in vec4 q;flat in vec4 r;in float u;out vec4 o;uniform float uE;
void main(){if(abs(p.x)>1.245||p.y<-.115||p.y>2.375)discard;
  if(r.w>1.5){float w=clamp((r.y-p.y)/max(.1,r.y-min(q.y,q.w)),0.,1.);o=vec4(1.,1.-.80*pow(abs(sin(u*13.+.6)),7.)*w,0.,1.);return;}
  vec2 a=q.xy,b=q.zw-q.xy,m=p-a;float t=clamp(dot(m,b)/max(dot(b,b),1e-6),0.,1.);vec2 n=m-b*t;float R=mix(r.x,r.y,t),d=length(n)-R,c=smoothstep(uE,-uE,d);if(c<=0.)discard;
  o=vec4(c,clamp(-d/.09,0.,1.),r.w>.5?c:0.,1.);}`;
function prog(vs,fs){const p=gl.createProgram();for(const [t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p,u}}
const main=prog(VS,FS(false)),fast=prog(VS,FS(true)),body=prog(BV,BF);
/* ---------- pictures ---------- */
const tex=(unit,min,mag,wrap=gl.CLAMP_TO_EDGE)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v]of[[gl.TEXTURE_MIN_FILTER,min],[gl.TEXTURE_MAG_FILTER,mag],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
const sure=async(f,n=0)=>{try{return await f()}catch(e){if(n>3)throw e;await new Promise(r=>setTimeout(r,400*2**n));return sure(f,n+1)}};
const pic=async(unit,src,fmt)=>{const i=await sure(async()=>{const q=new Image();q.src=base+src;await q.decode();return q});tex(unit,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);const M=gl.getParameter(gl.MAX_TEXTURE_SIZE);let s=i;if(Math.max(i.naturalWidth,i.naturalHeight)>M){const k=M/Math.max(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas');c.width=i.naturalWidth*k;c.height=i.naturalHeight*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);s=c}gl.texImage2D(gl.TEXTURE_2D,0,fmt[0],fmt[1],gl.UNSIGNED_BYTE,s);gl.generateMipmap(gl.TEXTURE_2D)};
const [D]=await Promise.all([sure(()=>fetch(base+'dance.json').then(r=>{if(!r.ok)throw r;return r.json()})),pic(0,'tower-wall.webp',[gl.SRGB8_ALPHA8,gl.RGBA]),pic(1,'tower-mask.webp',[gl.RGBA8,gl.RGBA]),pic(2,'tower-rooms.webp',[gl.SRGB8_ALPHA8,gl.RGBA])]);
const cells=new Uint8Array(N*N*4),air=new Uint8Array(N*N*4),cellT=tex(4,gl.NEAREST,gl.NEAREST),glowT=tex(5,gl.LINEAR,gl.LINEAR,gl.REPEAT);
const FB=[384,192].map(s=>{const t=tex(3,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);gl.texStorage2D(gl.TEXTURE_2D,6,gl.RGBA8,s*4,s*3);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{s,t,f}});gl.bindFramebuffer(gl.FRAMEBUFFER,null);
/* ---------- the dancers: a few points per frame become twenty-odd rounded shapes ---------- */
const raw=Uint8Array.from(atob(D.data),c=>c.charCodeAt(0)),Q=new Int16Array(raw.buffer),F=D.frames,PT=D.points,X=new Float32Array(PT*2),inst=new Float32Array(400*8),vb=gl.createBuffer(),va=gl.createVertexArray(),none=gl.createVertexArray();
gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,inst.byteLength,gl.DYNAMIC_DRAW);for(const l of[0,1]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,l*16);gl.vertexAttribDivisor(l,1)}gl.bindVertexArray(null);
function pose(d,ph,dip,K){ // where a dancer is at this moment, smoothly between frames; everybody dips a little on the beat
  const f=((ph%1)+1)%1*F,i=Math.floor(f),u=f-i,a=[(i+F-1)%F,i%F,(i+1)%F,(i+2)%F].map(k=>(d*F+k)*PT*2),u2=u*u,u3=u2*u,w=[-.5*u+u2-.5*u3,1-2.5*u2+1.5*u3,.5*u+2*u2-1.5*u3,-.5*u2+.5*u3];
  for(let j=0;j<PT*2;j++){let s=0;for(let k=0;k<4;k++)s+=w[k]*Q[a[k]+j];X[j]=s/4000}
  if(!/guitar|jump|bang/.test(D.cast[d].n))for(let j=1;j<PT*2;j+=2)X[j]*=1-dip*.055;
}
const P2=k=>[X[k*2],X[k*2+1]],mixP=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function spot(k){if(typeof k==='number')return P2(k);const n=P2(2),t=P2(4),l=Math.hypot(t[0]-n[0],t[1]-n[1])||1,u=[(t[0]-n[0])/l,(t[1]-n[1])/l],up=(p,m)=>[p[0]+u[0]*m,p[1]+u[1]*m],s=mixP(P2(5),P2(9),.5);return k==='h'?up(n,.115):k==='h0'?up(n,.085):k==='h1'?up(n,.17):k==='n0'?up(n,-.06):k==='c0'?up(s,-.05):mixP(P2(0),s,.55)}
let who=0;
function people(beat,dip,near){
  let n=0;const put=(ax,ay,bx,by,r0,r1,cell,kind)=>{inst.set([ax,ay,bx,by,r0,r1,cell,kind],n++*8)};
  D.cast.forEach((c,d)=>{const K=Math.max(2,Math.round(c.s/api.gap));pose(d,beat/K,dip,K);
    if(c.skirt){const h=P2(0);put(X[48],X[49],X[50],X[51],h[0],h[1],d,2)}
    for(const [a,b,r0,r1]of c.p){const p=spot(a),q=spot(b);put(p[0],p[1],q[0],q[1],r0,r1,d,0)}
    if(c.g){const g=P2(24),e=P2(25),m=P2(26),t=P2(27);put(g[0],g[1],g[0],g[1],.175,.175,d,1);put(m[0],m[1],m[0],m[1],.135,.135,d,1);put(g[0],g[1],e[0],e[1],.022,.020,d,1);put(e[0],e[1],t[0],t[1],.034,.034,d,1);const h=P2(11),x=P2(12);put(h[0],h[1],x[0],x[1],.036,.026,d,0);put(P2(7)[0],P2(7)[1],P2(8)[0],P2(8)[1],.034,.026,d,0)}
  });
  const f=FB[near?0:1];gl.bindFramebuffer(gl.FRAMEBUFFER,f.f);gl.viewport(0,0,f.s*4,f.s*3);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(body.p);gl.uniform1f(body.u.uE,2.5/f.s*.75);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);
  gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,inst.subarray(0,n*8));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.disable(gl.BLEND);gl.bindVertexArray(none);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,f.t);gl.generateMipmap(gl.TEXTURE_2D);
}
/* ---------- who lives where, and which lights are on ---------- */
const rnd=(c,r,s=0)=>{const v=Math.sin(c*127.1+r*311.7+s*74.7)*43758.5453;return v-Math.floor(v)},room=new Uint8Array(N*N),lives=new Uint8Array(N*N),cur=new Uint8Array(N*N),lum=new Float32Array(N*N),want=new Float32Array(N*N),tint=new Uint8Array(N*N),veil=new Uint8Array(N*N);
for(let r=0;r<N;r++)for(let c=0;c<N;c++){const i=r*N+c,k=rnd(c,r);room[i]=1+Math.floor(rnd(c,r,1)*8);lives[i]=2+Math.floor(rnd(c,r,2)*11);cur[i]=k<.26?1:k<.40?2:0;if(room[i]===5&&rnd(c,r,3)<.6)room[i]=3}
{const set=(dc,dr,rm,w,cu=0)=>{const i=(HR+dr)*N+HC+dc;room[i]=rm;lives[i]=w+1;cur[i]=cu}; // the people around the first window are cast by hand
 set(0,0,0,0);set(-1,0,3,1);set(1,0,7,4);set(0,1,4,5);set(0,-1,2,9);set(-1,1,6,2);set(1,1,1,6);set(-1,-1,8,3);set(1,-1,3,10);set(-2,0,1,8);set(2,0,6,1);set(0,2,3,9);set(0,-2,7,11)}
const TINTS=new Float32Array([1,1,1, 1,.80,.55, 1,.085,.045, 1,.52,.13, .92,.96,1, .16,.42,1, 1,.16,.50, .95,.20,.95]);
const GLYPH={A:'0110|1001|1001|1111|1001|1001|1001',B:'1110|1001|1001|1110|1001|1001|1110',C:'0111|1000|1000|1000|1000|1000|0111',D:'1110|1001|1001|1001|1001|1001|1110',E:'111|100|100|110|100|100|111',F:'111|100|100|110|100|100|100',G:'0111|1000|1000|1011|1001|1001|0111',H:'1001|1001|1001|1111|1001|1001|1001',I:'1|1|1|1|1|1|1',L:'100|100|100|100|100|100|111',M:'10001|11011|10101|10101|10001|10001|10001',N:'1001|1101|1101|1011|1011|1001|1001',O:'0110|1001|1001|1001|1001|1001|0110',P:'1110|1001|1001|1110|1000|1000|1000',R:'1110|1001|1001|1110|1010|1001|1001',S:'0111|1000|1000|0110|0001|0001|1110',T:'111|010|010|010|010|010|010',U:'1001|1001|1001|1001|1001|1001|0110',V:'101|101|101|101|101|101|010',W:'10001|10001|10001|10101|10101|11011|10001',Y:'101|101|101|010|010|010|010','.':'0|0|0|0|0|0|1',' ':'0|0|0|0|0|0|0',
  J:'0011|0001|0001|0001|0001|1001|0110',K:'1001|1001|1010|1100|1010|1001|1001',Q:'0110|1001|1001|1001|1011|0110|0001',X:'101|101|101|010|101|101|101',Z:'1111|0001|0010|0010|0100|1000|1111','?':'0110|1001|0001|0010|0100|0000|0100','!':'1|1|1|1|1|0|1',"'":'1|1|0|0|0|0|0',',':'00|00|00|00|00|01|10','-':'000|000|000|111|000|000|000',':':'0|0|1|0|1|0|0',
  0:'0110|1001|1001|1001|1001|1001|0110',1:'010|110|010|010|010|010|111',2:'0110|1001|0001|0010|0100|1000|1111',3:'1110|0001|0001|0110|0001|0001|1110',4:'1001|1001|1001|1111|0001|0001|0001',5:'1111|1000|1000|1110|0001|0001|1110',6:'0110|1000|1000|1110|1001|1001|0110',7:'1111|0001|0001|0010|0010|0100|0100',8:'0110|1001|1001|0110|1001|1001|0110',9:'0110|1001|1001|0111|0001|0001|0110'};
const words={},wide=l=>[...l].reduce((a,c)=>a+GLYPH[c].indexOf('|')+1,-1); // how many windows across a row of letters is
function word(lines,n=99){ // which windows spell the first n words of this, centred on the first window
  const k=n+'|'+lines.join('|');if(words[k])return words[k];const on=new Set(),H=lines.length*9-2;let nth=0;
  lines.forEach((l,j)=>{const g=[...l].map(c=>GLYPH[c].split('|')),w=g.reduce((a,x)=>a+x[0].length+1,-1);let x=-Math.floor(w/2);const y=Math.floor(H/2)-j*9;g.forEach((q,z)=>{if(l[z]===' ')nth++;if(nth<n)q.forEach((row,a)=>[...row].forEach((b,e)=>{if(b==='1')on.add((HR+y-a)*N+HC+x+e)}));x+=q[0].length+1});nth++});return words[k]=on;
}
/* patterns: how bright window (c,r) should be. b = beats so far, p = how far into this beat, L/M/H = lows, middles, highs from 0 to 1 */
const hit=p=>Math.exp(-p*3.2),PAT={
  none:()=>0,
  sleepy:(c,r)=>rnd(c,r,8)<.13?.42+.2*rnd(c,r,4):0,
  first:(c,r)=>c===HC&&r===HR?.86:0,
  few:(c,r,s)=>{const d=Math.hypot(c-HC,(r-HR)*1.1);return d<.5?.86:d<s.reach?(.62+.34*hit(s.p))*(rnd(c,r,s.n%7+20)<.86?1:.15):0},
  wake:(c,r,s)=>{const d=Math.hypot(c-HC,(r-HR)*1.1);return d<.5?.86:d<s.reach?(rnd(c,r,Math.floor(s.b/2)+30)<.55?.60+.38*hit(s.p):.10):0},
  all:(c,r,s)=>{const k=rnd(c,r,Math.floor(s.b/4)+3);return k<.80?.60+.40*hit(s.p)*(.55+.45*s.L):.12},
  full:(c,r,s)=>rnd(c,r,7)<.93?.86+.14*hit(s.p):.2,
  check:(c,r,s)=>((c+r+Math.floor(s.b))&1)?.92*(.45+.55*hit(s.p*.7)):.10,
  bars:(c,r,s)=>{const x=Math.abs(c-HC),v=.20+.80*(x<4?s.L:x<10?s.M:s.H),h=(v*.92+.10*rnd(c,Math.floor(s.b),1))*s.tall*(1-.012*x);return r-(HR-s.tall/2)<h?.62+.34*hit(s.p):.05},
  ring:(c,r,s)=>{const d=Math.hypot(c-HC,(r-HR)*1.1),a=s.since*s.tall*1.15,g=Math.abs(d-a);return Math.max(.10,g<2.2?.96:g<4?.55:0,.42*hit(s.p)*(rnd(c,r,6)<.45?1:0))},
  rows:(c,r,s)=>((r+Math.floor(s.b*2))%4===0?.95:((r+Math.floor(s.b*2))%4===1?.45:.08)),
  cols:(c,r,s)=>{const k=((c*7+Math.floor(s.b))%5);return k===0?.95:k===2?.62*hit(s.p):.08},
  rain:(c,r,s)=>{const v=3+4*rnd(c,0,9),y=(ROWS-((s.t*v*3+rnd(c,1,9)*ROWS)%ROWS)),d=r-y;return d>=0&&d<7?.95*(1-d/7):.06},
  pairs:(c,r,s)=>rnd(c>>1,r,Math.floor(s.b)+50)<.42?.95*(.5+.5*hit(s.p*.8)):.07,
  word:(c,r,s,i)=>s.word.has(i)?.97:rnd(c,r,5)<.05?.10:.035
};
const COLOR={plain:()=>0,warm:(c,r)=>rnd(c,r,11)<.3?3:1,party:(c,r,s)=>{const k=rnd(c,r,Math.floor(s.b/2)+12);return k<.52?0:k<.68?2:k<.80?3:k<.92?6:5},red:(c,r)=>rnd(c,r,13)<.82?2:0,white:()=>4,cool:(c,r)=>rnd(c,r,14)<.5?5:7,ink:(c,r,s)=>s.ink};
function lights(s,dt,look){
  const f=PAT[look.pat]||PAT.all,g=COLOR[look.col]||COLOR.plain,up=1-Math.exp(-dt*(look.up||30)),dn=1-Math.exp(-dt*(look.down||11)),c0=Math.max(0,Math.floor(s.x0)),c1=Math.min(N-1,Math.ceil(s.x1)),r0=Math.max(0,Math.floor(s.y0)),r1=Math.min(N-1,Math.ceil(s.y1));let sum=[0,0,0],n=0;
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){const i=r*N+c;let w=Math.min(1,f(c,r,s,i));if(s.touch){const x=c+.5-s.touch[0],y=(r+.5-s.touch[1])*1.1,q=x*x+y*y;if(q<16)w=Math.max(w,.95*Math.exp(-q/s.touch[3]))}if(w>lum[i]+.12||look.col==='ink'&&s.word.has(i))tint[i]=g(c,r,s);lum[i]+=(w-lum[i])*(w>lum[i]?up:dn);veil[i]=look.pat==='word'&&s.word.has(i)?1:cur[i];
    const j=i*4;cells[j]=Math.min(255,lum[i]*255);cells[j+1]=tint[i];cells[j+2]=room[i]|(veil[i]<<4);cells[j+3]=lives[i];
    if(c>=c0&&c<=c1&&r>=r0&&r<=r1){const v=lum[i]*lum[i],q=tint[i]*3;sum[0]+=v*TINTS[q];sum[1]+=v*TINTS[q+1]*.82;sum[2]+=v*TINTS[q+2]*.6;n++}}
  // the light in the air: a blurred copy of the windows
  const A=lights.a??=[0,1,2].map(()=>new Float32Array(N*N)),B=lights.b??=new Float32Array(N*N);
  for(let k=0;k<3;k++){const a=A[k],m=[1,.78,.52][k];for(let i=0;i<N*N;i++)a[i]=lum[i]*lum[i]*TINTS[tint[i]*3+k]*m;
    for(let r=0;r<N;r++)for(let c=0;c<N;c++){let v=0;for(let e=-2;e<=2;e++)v+=a[r*N+((c+e)&63)]*[.10,.22,.36,.22,.10][e+2];B[r*N+c]=v}
    for(let r=0;r<N;r++)for(let c=0;c<N;c++){let v=0;for(let e=-2;e<=2;e++)v+=B[((r+e)&63)*N+c]*[.10,.22,.36,.22,.10][e+2];air[(r*N+c)*4+k]=Math.min(255,v*150)}}
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,cellT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,cells);
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,glowT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,air);
  return sum.map(v=>n?v/n:0);
}
/* ---------- one frame ---------- */
let W=0,H=0,A=[.3,.6],sum=[0,0,0];
const api={
  gap:.46,ratio:1,HC,HR,CW,CH,rnd,
  size(scale=1){const w=Math.max(2,Math.round(cv.clientWidth*scale)),h=Math.max(2,Math.round(cv.clientHeight*scale));if(w!==W||h!==H){W=cv.width=w;H=cv.height=h}const k=Math.sqrt(W/H);A=[.42*k,.42/k];api.tall=H/W>1},
  word,wide,can:c=>c in GLYPH,get lost(){return gl.isContextLost()},get light(){return sum},
  // s: {beat, p, L, M, H, since, n, t}   cam: {cols, x, y, yaw, pitch}   look: {pat, col, word, amb, snow, out, move}
  draw(s,cam,look,dt){
    if(gl.isContextLost())return;const vw=cam.cols*CW,dist=vw/2/A[0],vh=vw*H/W,cx=(HC+.5+cam.x)*CW,cy=HR*CH+1.5+cam.y*CH,ya=cam.yaw||0,pi=cam.pitch||0;
    const cy_=Math.cos(ya),sy=Math.sin(ya),cp=Math.cos(pi),sp=Math.sin(pi),R=[cy_,0,-sy, sy*sp,cp,cy_*sp, sy*cp,-sp,cy_*cp]; // columns: right, up, back
    s={...s,b:s.beat,x0:(cx-vw/2)/CW,x1:(cx+vw/2)/CW,y0:(cy-vh/2)/CH,y1:(cy+vh/2)/CH,tall:vh/CH*.9,word:look.word?word(look.word,look.said):new Set(),ink:look.ink||0,reach:look.reach||2};
    api.m={R,p:[cx+R[6]*dist,cy+R[7]*dist,R[8]*dist]};if(s.touch)s.touch=[s.touch[0],s.touch[1],1,Math.max(.5,(cam.cols*.10)**2)];const a=lights(s,Math.min(.1,dt),look);for(let k=0;k<3;k++)sum[k]+=(a[k]-sum[k])*Math.min(1,dt*18);
    people(s.beat,hit(s.p),cam.cols<4.6);
    const g=look.move?fast:main;gl.viewport(0,0,W,H);gl.useProgram(g.p);const u=g.u;gl.uniform1i(u.uWall,0);gl.uniform1i(u.uMask,1);gl.uniform1i(u.uRoom,2);gl.uniform1i(u.uWho,3);gl.uniform1i(u.uCell,4);gl.uniform1i(u.uGlow,5);
    gl.uniform3f(u.uPos,cx+R[6]*dist,cy+R[7]*dist,R[8]*dist);gl.uniformMatrix3fv(u.uR,false,R);gl.uniform2f(u.uA,A[0],A[1]);gl.uniform1f(u.uPx,2*A[0]/W);gl.uniform1f(u.uT,s.t%600);gl.uniform1f(u.uAmb,look.amb??.30);gl.uniform1f(u.uSnow,look.snow??1);gl.uniform1f(u.uOut,look.out??1);gl.uniform1f(u.uFog,look.fog||0);gl.uniform1f(u.uOnce,look.word?1:0);const E=look.edge||[-1e3,1e3,1e3];gl.uniform3f(u.uEdge,E[0],E[1],E[2]);gl.uniform3f(u.uAir,sum[0],sum[1],sum[2]);gl.uniform3fv(u.uTint,TINTS);if(u.uMove)gl.uniform2f(u.uMove,(look.move?.[0]||0),(look.move?.[1]||0));
    gl.bindVertexArray(none);gl.drawArrays(gl.TRIANGLES,0,3);
  },
  where(c,r){const m=api.m,v=[c*CW-m.p[0],r*CH-m.p[1],-m.p[2]],d=k=>m.R[k]*v[0]+m.R[k+1]*v[1]+m.R[k+2]*v[2];return[d(0)/-d(6)/A[0],d(3)/-d(6)/A[1]]}, // where a corner of the wall is on the picture
  dark(){lum.fill(0)},
  at(x,y){const m=api.m;if(!m)return[-9,-9];const d=[x*A[0],y*A[1],-1],v=[0,1,2].map(i=>m.R[i]*d[0]+m.R[3+i]*d[1]+m.R[6+i]*d[2]),t=m.p[2]/-v[2];return[(m.p[0]+v[0]*t)/CW,(m.p[1]+v[1]*t)/CH]},
  close(){gl.getExtension('WEBGL_lose_context')?.loseContext()}
};
return api;
};
