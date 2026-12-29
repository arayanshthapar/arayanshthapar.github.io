/* The building. Pictures of the whole block at night, seen from across the road, a colour in every window, a projector on the bricks, and a sky that joins in.
   Building(canvas, pictures) draws one moment. Lights() decides what the windows do. film.js decides everything else. */
(() => {
const COLS = 27, ROWS = 20, SP = 2.3, GF = 5.5, FL = 3.35, X0 = -31.05, YS = .45, RAD = Math.PI / 180;
// two pictures from the same spot across the road: a tall one, tilted up, for phones, and a wide one with the houses next door
const CAMS = { tall: { asp: .5625, pos: [0, -24, 1.62], pit: 32.75, yaw: 0, tan: Math.tan(48.25 * RAD), sh: 0, over: 1.22 }, wide: { asp: 2.1, pos: [0, -24, 1.62], pit: 20, yaw: 0, tan: 1.13, sh: .149, over: 1.10 } };
for (const k in CAMS) { const K = CAMS[k], c = Math.cos(K.pit * RAD), s = Math.sin(K.pit * RAD), cy = Math.cos(K.yaw * RAD), sy = Math.sin(K.yaw * RAD); K.r = [cy, sy, 0]; K.f = [-sy * c, cy * c, s]; K.u = [sy * s, -cy * s, c] }
const floors = c => c < 0 || c > 26 ? 0 : c < 10 ? 13 : c < 17 ? 20 : 15, MID = 13, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 v;
uniform sampler2D uA,uB,uC,uS,uF,uG,uP,uD;
uniform vec4 uPw,uView,uRec,uWarp,uWav,uTurn,uPj,uPr,uDan,uSkA,uSkB,uMoon,uBeam,uDro,uFw0,uFw1,uFw2;uniform vec3 uMast,uAir,uR,uU,uFr,uPos,uK,uTint;
uniform float uRooms,uT,uFall,uSnow,uHit,uDim,uCut,uLake,uDroK,uScr,uPer,uPw2;
const float COLS=${COLS}.,ROWS=${ROWS}.,SP=${SP.toFixed(2)},GF=${GF.toFixed(2)},FL=${FL.toFixed(2)},X0=${X0.toFixed(2)};
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 proj(vec3 w){w-=uPos;float D=dot(w,uFr);return vec2(.5+dot(w,uR)/D/(2.*uK.z*uK.x),.5-dot(w,uU)/D/(2.*uK.x)+uK.y*.5);}
// the building bends: where a place on it came from before it moved. uWarp: sway, height, wave, sliding floors
vec2 bend(vec2 w){float far=smoothstep(64.,38.,abs(w.x));if(w.y>GF)w.y=GF+(w.y-GF)/mix(1.,uWarp.y,far);float k=clamp((w.y-3.)/70.,0.,1.3);
  w.x-=far*(uWarp.x*k*sqrt(k)*30.+uWav.z*sin(k*3.1416)*10.+uWarp.z*sin(w.y*.17-uWav.x)*k*9.);
  float r=floor((w.y-GF)/FL);if(uWarp.w>.01&&r>=0.&&abs(w.x)<48.)w.x-=SP*floor((h1(vec2(r,uWav.y))*2.-1.)*uWarp.w+.5);return w;}
vec3 glow(vec2 c){return texture2D(uG,vec2(clamp(c.x,.2,COLS-.2)/COLS,clamp(c.y,.2,ROWS-.2)/ROWS)).rgb;}
float flakes(vec2 p,float k,float sp){p.y-=uFall*sp;p.x+=sin(uT*.5+p.y*1.1+k*4.)*.16;vec2 g=floor(p),f=p-g-.5;float r=h1(g+k*17.);if(r<.56)return 0.;vec2 q=vec2(h1(g+k*3.1),h1(g+k*5.7+9.))-.5;return smoothstep(.020+.034*r*r,.0,length(f-q*.7));}
// one place on the front of the building, with whatever is lit there. q: where in the picture, c: which window, w: metres
vec3 face(vec2 q,vec2 c,vec2 w,float sky){
  vec3 A=texture2D(uA,q).rgb,C=texture2D(uC,q).rgb;float in_=step(0.,c.x)*step(c.x,COLS)*step(0.,c.y)*step(c.y,ROWS),rm=uRooms;vec2 ce=(floor(c)+.5)/vec2(COLS,ROWS);
  if(in_>.5)rm=texture2D(uG,ce).a*2.; // every room has its own switch, and the ones with a piece in them burn brighter
  if(rm>.003)A=1.-(1.-A)*(1.-min(texture2D(uB,q).rgb*rm,vec3(.97)));
  vec3 g=glow(c);float on=smoothstep(.60,.90,min(C.r,min(C.g,C.b)));vec4 f=texture2D(uF,ce)*in_;
  vec3 o=1.-(1.-A)*(1.-min(C*(1.-on)*g*1.35,vec3(.92)));float seen=dot(A,vec3(.3,.55,.15));vec2 k=fract(c),e=vec2((k.x-.5)*2.7,(k.y-.137)/.746),l=vec2(e.x*.72,(e.y-.80)*1.15);
  float lamp=exp(-1.5*dot(l,l)),fold=.965+.035*sin((k.x+h1(floor(c)))*46.)*step(.45,h1(floor(c)+7.));vec3 lit=f.rgb*(.66+.44*lamp+.30*seen)*fold+vec3(1.,.93,.80)*dot(f.rgb,vec3(.33))*lamp*.085+A*.05; // a lamp near the ceiling, and curtains
  if(uDan.x>0.&&f.a>.1){float who=floor(h1(floor(c)+uDan.z)*12.),fr=mod(floor(uDan.y+h1(floor(c)+9.3)*20.),20.);vec2 m=vec2(e.x*.5*sign(h1(floor(c)+4.1)-.5)+.5,1.-e.y);if(m.y>0.&&m.y<1.)lit*=1.-.93*step(1.-uDan.x,h1(floor(c)*1.7+uDan.z+3.))*texture2D(uD,(vec2(fr,who)+clamp(m,.02,.98))/vec2(20.,12.)).r;} // somebody dancing behind it
  o=mix(o,lit,on*f.a);
  if(uPj.x>.002){vec2 m=(q-uPw.xy)/uPw.zw;m.x=.5+(m.x-.5)*mix(1.,dot(vec3(0.,0.,w.y)-uPos,uFr)/abs(uPw2),uPer);if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.){vec4 P=texture2D(uP,m);float b=dot(A,vec3(.33));vec3 r=mix(vec3(.17)+A*2.3,vec3(.44)+A*1.0,smoothstep(.3,.8,C.g));o=o*(1.-uPj.x*uPj.y*(1.-P.a)-uPj.x*.80*P.a)+P.rgb*r*uPj.x*uPj.z;}} // the projector across the road
  return o+g*.050*(1.-on*f.a)*(1.-sky)*(c.y>ROWS-.6?exp(-(c.y-ROWS+.6)*.55):1.);}
vec3 burst(vec4 b,vec2 p){if(b.z<0.||b.z>2.4)return vec3(0.);vec2 d=(p-b.xy)*vec2(uK.z,1.);d.y-=.045*b.z*b.z;float R=.20*(1.-exp(-b.z*2.4)),a=atan(d.y,d.x),r=length(d),n=34.,i=floor((a/6.2832+.5)*n),x=(i+.5)/n*6.2832-3.1416,j=R*(.70+.30*h1(vec2(i,b.w)));vec2 u=vec2(cos(x),sin(x));float l=clamp(dot(d,u),j*(.55+.35*min(1.,b.z)),j),s=length(d-u*l),z=exp(-b.z*1.5);vec3 c=mix(uTint,vec3(1.,.93,.72),.25+.5*h1(vec2(floor(b.w),3.)));if(fract(b.w*.5)>.4)c=mix(vec3(1.,.96,.88),uTint,.35);
  return c*(exp(-s*s*160000.)*2.2+exp(-s*s*9000.)*.28)*(l/max(j,.001))*z*(.7+.3*sin(b.z*40.+i*3.))+vec3(1.,.92,.78)*exp(-r*r*(500.+2500.*b.z))*exp(-b.z*8.)*3.;}
vec3 heaven(vec2 p,vec2 sc,vec3 A){ // the sky: its colour, a record for a moon, searchlights, fireworks, and words behind the tower
  vec3 o=mix(A,mix(uSkB.rgb,uSkA.rgb,smoothstep(.46,.0,p.y)),uSkA.a);
  if(uMoon.w>0.){vec2 d=(p-uMoon.xy)*vec2(uK.z,1.);float r=length(d)/uMoon.z,a=atan(d.y,d.x);if(uSkB.a>.5){float cut=step(.0,d.y)*step(fract(d.y/uMoon.z*7.-uT*.12),.10+.42*d.y/uMoon.z);vec3 m=mix(vec3(1.,.84,.30),vec3(1.,.22,.42),smoothstep(-.8,.9,d.y/uMoon.z));o=mix(o,m,uMoon.w*smoothstep(1.,.985,r)*(1.-cut));o+=uMoon.w*vec3(1.,.42,.22)*exp(-max(r-1.,0.)*2.6)*.42*step(1.,r);}else{if(r<1.){float gr=.5+.5*sin(r*190.),sh=pow(abs(cos(a-.7)),26.)+.6*pow(abs(cos(a+.95)),40.);vec3 m=vec3(.018)+vec3(.05,.055,.065)*gr*.35+vec3(.75,.80,.9)*sh*(.25+.35*gr)*step(.36,r);m=mix(m,vec3(.80,.12,.08)*(.75+.25*cos(a*2.+uT*3.4)),smoothstep(.345,.335,r));m=mix(m,vec3(.01),smoothstep(.040,.030,r));o=mix(o,m,uMoon.w);}
    float g=abs(r-1.02);o+=uMoon.w*vec3(1.,.10,.06)*(exp(-g*g*2600.)*1.5+exp(-g*9.)*.30+exp(-max(r-1.,0.)*2.2)*.10);}}
  if(uPr.z>0.){vec2 m=(sc-uPr.xy)/uPr.zw;if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.){vec4 P=texture2D(uP,m);o=o*(1.-P.a*uPj.w)+P.rgb*uPj.w;}}
  o+=burst(uFw0,p)+burst(uFw1,p)+burst(uFw2,p);return o;}
float beam(vec2 p,vec2 a,float t){vec2 d=(p-a)*vec2(uK.z,1.),n=vec2(sin(t),-cos(t));float s=dot(d,n),x=abs(d.x*n.y-d.y*n.x);return s<0.?0.:exp(-pow(x/(.0035+.050*s),2.))*exp(-s*2.1);}
void main(){
  vec2 s=v-.5;if(uTurn.z>.5){if(uTurn.z<1.5)s.x=-abs(s.x);else if(uTurn.z<2.5)s.x=abs(s.x);else s.y=abs(s.y)*2.-.5;}
  float as=uView.z*uK.z/uView.w;s.x*=as;s=mat2(uTurn.x,uTurn.y,-uTurn.y,uTurn.x)*s;s.x/=as;vec2 p=uView.xy+(s+.5)*uView.zw;
  for(int i=0;i<5;i++){if(float(i)>=uDroK)break;vec2 e=(p-uDro.xy)/uDro.zw;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.)p=e;else break;} // the same picture again, on the front of the building
  float side=smoothstep(-.02,.10,p.x)*smoothstep(1.02,.90,p.x);if(uView.z<=1.)side=1.;vec2 q=clamp(p,.001,.999);
  vec2 n=vec2((p.x*2.-1.)*uK.z,1.-p.y*2.+uK.y)*uK.x;vec3 d=uR*n.x+uFr+uU*n.y;float dy=max(d.y,.001),t=-uPos.y/dy,zb=uPos.z+d.z*t;vec3 o;vec2 w,c;float S=0.,al=1.;
  if(zb>=0.){w=bend(vec2(uPos.x+d.x*t,zb));float yp=0.;c.x=(w.x-X0)/SP;if(c.x<10.||c.x>=17.){yp=${YS.toFixed(2)};t=(yp-uPos.y)/dy;w=bend(vec2(uPos.x+d.x*t,uPos.z+d.z*t));}
    c=vec2((w.x-X0)/SP,(w.y-GF)/FL);if(abs(uWarp.x)+abs(uWarp.y-1.)+uWarp.z+uWarp.w+abs(uWav.z)>.0005){q=proj(vec3(w.x,yp,w.y));q.x=abs(q.x);q.x=1.-abs(1.-q.x);q=clamp(q,.001,.999);}
    S=texture2D(uS,q).r;o=face(q,c,w,S);if(S>.004)o=mix(o,heaven(p,v,texture2D(uA,q).rgb),S);
    if(uCut>.5){vec2 k=c;float z=w.y;al=smoothstep(9.94,9.98,k.x)*smoothstep(17.06,17.02,k.x)*smoothstep(73.65,73.40,z);o=mix(o,vec3(.105,.170,.300),.20+.16*smoothstep(12.,0.,c.y))*al;}
  }else{ // the wet road gives it all back
    float tg=-uPos.z/d.z;vec2 G=uPos.xy+d.xy*tg;float sR=-G.y/dy;vec2 m=vec2(G.x+d.x*sR,-d.z*sR);c=vec2((m.x-X0)/SP,(m.y-GF)/FL);vec3 g=(glow(vec2(c.x,.6))*1.4+glow(vec2(c.x-.8,1.8))+glow(vec2(c.x+.8,3.))+glow(vec2(c.x,5.)))*.375;
    vec3 A=texture2D(uA,q).rgb;o=1.-(1.-A)*(1.-min(texture2D(uC,q).rgb*g*1.35,vec3(.92)))+g*.05;if(uCut>.5)al=0.;
    if(uLake>.01){m.x+=(sin(G.y*3.1+uT*2.1)+sin(G.y*7.3-uT*3.3+G.x*.6)*.5)*.10*sR*.3;m.y+=sin(G.x*1.7+G.y*5.+uT*2.6)*.10*sR*.22;m=bend(m);vec2 r=clamp(proj(vec3(m.x,0.,m.y)),.001,.999);float R=texture2D(uS,r).r;vec3 f=face(r,vec2((m.x-X0)/SP,(m.y-GF)/FL),m,R);if(R>.01)f=mix(f,heaven(r,vec2(-9.),texture2D(uA,r).rgb),R);o=mix(o,f*.72+A*.12,uLake*.9);}
  }
  if(uBeam.w>.01){float b=0.;for(int i=0;i<4;i++){float k=float(i);b+=beam(p,proj(vec3(-27.+k*18.,6.,GF+uWarp.y*((k<.5?50.:k<1.5?73.:56.)-GF))),uBeam.x*sin(uBeam.z*(.7+.23*k)+k*2.1)+uBeam.y*(k-1.5));}o+=uBeam.w*b*mix(vec3(.75,.85,1.),uTint,.55)*(.25+.75*S);}
  o+=uAir*(.050*exp(-3.2*length((p-vec2(.5,.45))*vec2(uK.z*1.1,1.)))+.012);
  vec2 e=(p-uRec.xy)*vec2(uK.z,1.);float r=length(e)/uRec.z;o+=vec3(1.,.10,.06)*(uHit*(.55*exp(-pow(abs(r-1.),1.)*2.6)+.22*exp(-r*.55)));
  e=(p-uMast.xy)*vec2(uK.z,1.);r=length(e);o+=vec3(1.,.09,.05)*uMast.z*(.9*exp(-r*620.)+.16*exp(-r*90.));
  if(uSnow>0.){vec2 w3=v*vec2(uScr,1.)*3.;float k=flakes(w3*3.1,1.,1.05)*.85+flakes(w3*5.6,2.,1.45)*.6+flakes(w3*10.,3.,1.9)*.40;o+=k*uSnow*(vec3(.30,.35,.44)+uAir*.9);}
  o*=side*uDim;o+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018;gl_FragColor=vec4(o,al);}`;
// the second look: bright places bleed, colours split on the hits, and moving lights leave a trail
const PV = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}', PF = `#version 300 es
precision highp float;in vec2 v;out vec4 O;uniform sampler2D uX,uY;uniform vec4 uFx;uniform vec4 uTr; // uFx: split, bloom, flash, tear. uTr: how much stays, zoom, turn, time
float h(float n){return fract(sin(n)*43758.5453);}
void main(){vec2 u=v;if(uFx.w>.01){float b=floor(u.y*26.),q=h(b+floor(uTr.w*18.)*7.1);if(q>1.-uFx.w*.55)u.x+=(h(b*3.7+floor(uTr.w*18.))-.5)*.16*uFx.w;}
  vec2 d=(u-.5)*uFx.x;vec3 c=uFx.x>.0004?vec3(texture(uX,u+d).r,texture(uX,u).g,texture(uX,u-d).b):texture(uX,u).rgb;
  vec3 b=max(textureLod(uX,u,3.).rgb-.30,0.)*.50+max(textureLod(uX,u,4.6).rgb-.20,0.)*.50+max(textureLod(uX,u,6.2).rgb-.18,0.)*.40;c=1.-(1.-min(c,1.))*(1.-min(b*uFx.y,.9));
  if(uTr.x>.01){vec2 t=v-.5;float s=sin(uTr.z),k=cos(uTr.z);t=mat2(k,s,-s,k)*t*uTr.y+.5;vec3 f=texture(uY,t).rgb;c=max(c,f*uTr.x);}
  c=mix(c,vec3(1.,.97,.92),uFx.z);O=vec4(c,1.);}`;
self.Building = function (cv, pic) { // pic: {cam, a, b, c, s}: the dark street, the light of the rooms, every window lit, the sky
  const o = { preserveDrawingBuffer: false, antialias: false, alpha: true, powerPreference: 'high-performance' }, gl = cv.getContext('webgl2', o) || cv.getContext('webgl', o), two = gl && 'texStorage2D' in gl;
  const F = new Uint8Array(COLS * ROWS * 4), G = new Uint8Array(COLS * ROWS * 4); let W = 2, H = 2, view = null, U = null, flat = null, pr, pp, PU, fbo, fx, fy, shots = {}, cur = pic.cam, K = CAMS[cur], had = 0;
  const api = { COLS, ROWS, MID, floors, get asp() { return K.asp }, gl: !!gl, two, lost: () => gl && gl.isContextLost() };
  const blank = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return c };
  if (gl) {
    const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); return h }, make = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k) } return [p, u] };
    [pr, U] = make(VS, FS); if (two) try { [pp, PU] = make(PV, PF) } catch (e) { pp = null }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const M = gl.getParameter(gl.MAX_TEXTURE_SIZE), tex = (u, min, mag, t = gl.createTexture()) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t };
    const load = (u, im) => { const t = tex(u, two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR); let s = im || blank(); const w = s.naturalWidth || s.width, h = s.naturalHeight || s.height; if (Math.max(w, h) > M) { const k = M / Math.max(w, h), c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); s = c } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s); if (two) gl.generateMipmap(gl.TEXTURE_2D); return t };
    api.add = (cam, p) => { shots[cam] = [p.a, p.b, p.c, p.s].map((im, i) => load(i, im)) }; api.add(cur, pic);
    const tF = tex(4, gl.NEAREST, gl.NEAREST), tG = tex(5, gl.LINEAR, gl.LINEAR), tP = tex(6, gl.LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, blank()); const tD = tex(7, gl.LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, blank());
    api.screen = c => { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tP); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false) }; api.dancers = c => { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tD); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); if (two) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D) } };
    gl.useProgram(pr); ['uA', 'uB', 'uC', 'uS', 'uF', 'uG', 'uP', 'uD'].forEach((n, i) => gl.uniform1i(U[n], i));
    if (pp) { fbo = gl.createFramebuffer(); fx = gl.createTexture(); fy = gl.createTexture(); gl.useProgram(pp); gl.uniform1i(PU.uX, 0); gl.uniform1i(PU.uY, 1) }
    api.bind = () => { shots[cur].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) }); for (const [i, t] of [[4, tF], [5, tG], [6, tP], [7, tD]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) } };
    api.room = () => { if (!pp) return; for (const [t, m] of [[fx, 1], [fy, 0]]) { tex(0, m ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null) } gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fx, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); had = 0 };
  } else { flat = cv.getContext('2d'); api.add = () => { }; api.screen = c => { api.pjc = c }; api.dancers = () => { } }
  // a place in the world, to a place in the picture (0 to 1)
  const see = (x, y, z) => { const v = [x - K.pos[0], y - K.pos[1], z - K.pos[2]], D = dot(v, K.f); return [.5 + dot(v, K.r) / D / (2 * K.asp * K.tan), .5 - dot(v, K.u) / D / (2 * K.tan) + K.sh] };
  api.see = see; api.cell = (c, r) => { const x = X0 + (c + .5) * SP, y = c > 9 && c < 17 ? 0 : YS, z = GF + r * FL; return [see(x - .85, y, z + .46), see(x + .85, y, z + .46), see(x + .85, y, z + 2.96), see(x - .85, y, z + 2.96)] };
  api.fit = (w, h) => { const [pw, ph] = Building.frame(cur, w, h), vw = w / pw, vh = h / ph; return [(1 - vw) / 2, (1 - vh) * .40, vw, vh] }; // which part of the picture is on the screen
  api.shot = (w, h, X, Z, wide, tall, max = 2.4) => { // the part of the picture that holds a piece of the building, this many metres wide and tall
    const v = api.fit(w, h), a = see(X, 0, Z - tall / 2), b = see(X, 0, Z + tall / 2), l = see(X - wide / 2, 0, Z), r = see(X + wide / 2, 0, Z), z = Math.max(1, Math.min(max, v[2] / (r[0] - l[0]), v[3] / (a[1] - b[1]))), vw = v[2] / z, vh = v[3] / z, cl = (c, s, lo, hi) => Math.max(lo, Math.min(hi - s, c - s / 2));
    return [cl((l[0] + r[0]) / 2, vw, Math.max(0, v[0]), Math.min(1, v[0] + v[2])), cl((a[1] + b[1]) / 2, vh, Math.max(0, v[1]), Math.min(1, v[1] + v[3])), vw, vh] };
  api.size = scale => { const w = Math.max(2, Math.round(cv.clientWidth * scale)), h = Math.max(2, Math.round(cv.clientHeight * scale)); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; if (gl && !gl.isContextLost()) api.room() } };
  api.toScreen = (p, w, h) => { const v = api.fit(w, h); return [(p[0] - v[0]) / v[2] * w, (p[1] - v[1]) / v[3] * h] };
  api.cellAt = (sx, sy, w, h, vv) => { // which window is under a finger
    const v = vv || view || api.fit(w, h), p = [v[0] + sx / w * v[2], v[1] + sy / h * v[3]], nx = (p[0] * 2 - 1) * K.asp * K.tan, ny = (1 - p[1] * 2 + 2 * K.sh) * K.tan, d = [0, 1, 2].map(i => K.r[i] * nx + K.f[i] + K.u[i] * ny), at = y => { const t = (y - K.pos[1]) / d[1]; return [(K.pos[0] + d[0] * t - X0) / SP, (K.pos[2] + d[2] * t - GF) / FL] }; let c = at(0); if (c[0] < 10 || c[0] >= 17) c = at(YS); return [c[0], c[1], p[0], p[1]];
  };
  api.depth = y => { const t = (1 - 2 * y + 2 * K.sh) * K.tan, dy = K.f[1] + K.u[1] * t; return -K.pos[1] / Math.max(.05, dy) }; // how far away the wall is, at a height in the picture
  const Z4 = [0, 0, 0, 0], OFF = [0, 0, -1, 0];
  api.draw = (L, s) => { // L: {col, on} for every window; s: what film.js says about this moment
    const n = COLS * ROWS; let ar = 0, ag = 0, ab = 0; if (s.shot && shots[s.shot] && s.shot !== cur) { cur = s.shot; K = CAMS[cur] }
    for (let i = 0; i < n; i++) { const a = L.on[i], j = i * 4, k = i * 3; F[j] = L.col[k]; F[j + 1] = L.col[k + 1]; F[j + 2] = L.col[k + 2]; F[j + 3] = a * 255 * (L.level ?? 1); ar += L.col[k] * a; ag += L.col[k + 1] * a; ab += L.col[k + 2] * a }
    view = s.view || api.fit(cv.clientWidth || W, cv.clientHeight || H);
    if (!gl) return paint2d(L, s);
    if (gl.isContextLost()) return;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { let R = 0, g = 0, b = 0, w = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const cc = c + x, rr_ = r + y; if (cc < 0 || rr_ < 0 || cc >= COLS || rr_ >= ROWS) continue; const q = (x ? 1 : 2) * (y ? 1 : 2) * (x || y ? 1 : 2), i = rr_ * COLS + cc, a = L.on[i] * q; R += L.col[i * 3] * a; g += L.col[i * 3 + 1] * a; b += L.col[i * 3 + 2] * a; w += q } const j = (r * COLS + c) * 4; G[j] = R / w; G[j + 1] = g / w; G[j + 2] = b / w; G[j + 3] = Math.min(255, L.room[r * COLS + c] * (L.bright[r * COLS + c] || 1) * 127.5) }
    const post = pp && !s.cut, x = s.post || {}; gl.useProgram(pr); api.bind(); gl.bindFramebuffer(gl.FRAMEBUFFER, post ? fbo : null); gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, F); gl.activeTexture(gl.TEXTURE5); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, G);
    const v4 = (k, a) => gl.uniform4f(U[k], a[0], a[1], a[2], a[3]), v3 = (k, a) => gl.uniform3f(U[k], a[0], a[1], a[2]), v1 = (k, a) => gl.uniform1f(U[k], a), rec = see(7.06, -.1, 4.5), rr = see(7.76, -.1, 4.5), mast = see(4.3, 1.2, 85.1), T = s.turn || Z4;
    v4('uView', view); v4('uRec', [rec[0], rec[1], (rr[0] - rec[0]) * K.asp, 0]); v3('uMast', [mast[0], mast[1], s.warped ? 0 : (s.t % 2.4) < 1.1 ? 1 : .12]); v3('uAir', [ar / n / 255, ag / n / 255, ab / n / 255]); v3('uR', K.r); v3('uU', K.u); v3('uFr', K.f); v3('uPos', K.pos); v3('uK', [K.tan, 2 * K.sh, K.asp]);
    v4('uTurn', [Math.cos(T[0]), Math.sin(T[0]), T[1] || 0, 0]); v4('uWarp', s.warp || [0, 1, 0, 0]); v4('uWav', s.wav || Z4); v4('uPj', s.pj || Z4); v4('uPw', s.pw || [0, 0, 1, 1]); v1('uPer', s.per ?? .22); v1('uPw2', api.depth(s.pw ? s.pw[1] + s.pw[3] / 2 : .5)); v4('uPr', s.pr || Z4); v4('uDan', s.dan || Z4); v4('uSkA', s.skA || Z4); v4('uSkB', s.skB || Z4); v4('uMoon', s.moon || Z4); v4('uBeam', s.beam || Z4); v3('uTint', s.tint || [1, 1, 1]); v4('uDro', s.dro || Z4); v1('uDroK', s.dro ? 5 : 0); for (let i = 0; i < 3; i++) v4('uFw' + i, s.fw?.[i] || OFF);
    v1('uRooms', s.rooms); v1('uT', s.t % 900); v1('uFall', (s.fall ?? s.t) % 900); v1('uSnow', s.snow); v1('uHit', s.hit); v1('uDim', s.dim ?? 1); v1('uCut', s.cut || 0); v1('uLake', s.lake || 0); v1('uScr', W / H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (post) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pp); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fx); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fy);
      const tr = had && x.trail || 0; gl.uniform4f(PU.uFx, x.split || 0, x.bloom ?? .5, x.flash || 0, x.tear || 0); gl.uniform4f(PU.uTr, tr, x.zoom || 1, x.spin || 0, s.t % 60); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (x.trail > .01) { gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H); had = 1 } else had = 0;
    }
  };
  function paint2d(L, s) { // where there is no graphics chip to ask: the picture, and a flat colour in each window
    const [x, y, w, h] = view, X = p => (p[0] - x) / w * W, Y = p => (p[1] - y) / h * H; flat.globalCompositeOperation = 'source-over'; flat.globalAlpha = 1; flat.fillStyle = '#050810'; flat.fillRect(0, 0, W, H); flat.drawImage(pic.a, -x / w * W, -y / h * H, W / w, H / h); if (s.rooms > .01) { flat.globalCompositeOperation = 'screen'; flat.globalAlpha = s.rooms; flat.drawImage(pic.b, -x / w * W, -y / h * H, W / w, H / h); flat.globalCompositeOperation = 'source-over' }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; if (L.on[i] < .02 || r >= floors(c)) continue; const q = api.cell(c, r); flat.globalAlpha = L.on[i] * .94; flat.fillStyle = `rgb(${L.col[i * 3] | 0},${L.col[i * 3 + 1] | 0},${L.col[i * 3 + 2] | 0})`; flat.beginPath(); q.forEach((p, k) => k ? flat.lineTo(X(p), Y(p)) : flat.moveTo(X(p), Y(p))); flat.fill() } flat.globalAlpha = 1;
  }
  return api;
};
Building.CAMS = CAMS; Building.frame = (cam, w, h) => { const K = CAMS[cam]; let ph = h, pw = h * K.asp; if (pw < w) { ph = Math.min(w / K.asp, h * K.over); pw = ph * K.asp } return [pw, ph] }; // how big the picture is drawn on a screen of w by h

/* ---------- what the windows do ---------- */
const PAL = { vogue: ['#e2352c', '#2355b8', '#f6cd2f'], candy: ['#ff4f8b', '#27b7c9', '#ffd35c'], ember: ['#e8452a', '#f7b52c', '#7a1f4b'], deep: ['#2b52d6', '#8a35d9', '#ff4f9a'], palm: ['#0f9d7a', '#ff7a3c', '#f4e3b2'], noir: ['#f1efe6', '#d3261f', '#3a4666'], dusk: ['#f2803a', '#4c3fc2', '#f25c7a'], mint: ['#35c6a0', '#f5efe0', '#e8473f'] };
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], WARM = [255, 196, 112], rnd = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v) }, mod = (a, n) => (a % n + n) % n;
const FONT = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '111101101101111', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', Y: '101101010010010' };
const word = w => { const on = new Set(), x0 = MID - Math.floor((w.length * 4 - 1) / 2); [...w].forEach((l, i) => { const g = FONT[l]; if (g) for (let k = 0; k < 15; k++) if (g[k] === '1') on.add((x0 + i * 4 + k % 3) + ',' + (12 - Math.floor(k / 3))) }); return on }, HEART = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'], heart = new Set(); HEART.forEach((l, y) => [...l].forEach((x, i) => x === 'X' && heart.add((MID - 4 + i) + ',' + (12 - y))));
/* every pattern says which of the three colours a window gets, or -1 for dark. b: beats so far, k: beat within the bar, n: which bar */
const P = {
  mosaic: (c, r, q) => Math.floor(rnd(c, r, q.b % 997) * 3),
  half: (c, r, q) => rnd(c, r, q.b % 991 + 3) < .46 ? Math.floor(rnd(c, r, q.b % 983) * 3) : -1,
  solid: (c, r, q) => [2, 1, 0, 2][q.k],
  rows: (c, r, q) => mod(r - q.b, 3), rowsDown: (c, r, q) => mod(r + q.b, 3), rowsGap: (c, r, q) => { const m = mod(r - q.b, 4); return m === 3 ? -1 : m },
  cols: (c, r, q) => mod(c - MID - q.b, 3), colsGap: (c, r, q) => { const m = mod(c - q.b, 4); return m > 1 ? -1 : m * 2 },
  check: (c, r, q) => (c + r + q.b) & 1 ? 0 : 1, checkGap: (c, r, q) => (c + r + q.b) & 1 ? q.n % 3 : -1,
  diag: (c, r, q) => mod(Math.abs(c - MID) + r - q.b, 3), slash: (c, r, q) => mod(c + r - q.b, 3),
  rings: (c, r, q) => mod(Math.floor(Math.hypot((c - MID) * .72, r - 5) / 1.7) - q.b, 3),
  towers: (c, r, q) => mod((c < 10 ? 0 : c < 17 ? 1 : 2) + q.b, 3),
  blocks: (c, r, q) => Math.floor(rnd((c + 1) >> 1, r >> 1, q.b % 977) * 3), big: (c, r, q) => { const v = rnd(Math.floor((c - 1) / 3), Math.floor(r / 3), q.b % 971); return v < .62 ? Math.floor(v / .62 * 3) : -1 },
  bars: (c, r, q) => { const x = Math.abs(c - MID), v = x < 4 ? q.L : x < 9 ? q.M : q.H, h = floors(c) * Math.min(1, .10 + .95 * v * (.72 + .28 * rnd(c, q.b % 53))); return r < h ? (r > h * .72 ? 0 : r > h * .38 ? 2 : 1) : -1 },
  fill: (c, r, q) => r < (q.k + q.u) / 4 * 21 ? [2, 0, 1][mod(q.n, 3)] : [1, 2, 0][mod(q.n, 3)],
  sweep: (c, r, q) => { const x = (q.k + q.u) / 4 * 30 - 1.5, d = Math.abs(c - (q.n & 1 ? 26 - x : x)); return d < 1.6 ? 2 : d < 3 ? 0 : d < 4.2 ? 1 : -1 },
  sparks: (c, r, q) => { const v = rnd(c, r, q.b % 967); return v < .13 ? Math.floor(v / .13 * 3) : -1 },
  rain: (c, r, q) => { const len = 4, sp = 1 + Math.floor(rnd(c, 7) * 2), y = 24 - mod(q.b * sp + Math.floor(rnd(c, 3) * 27) + Math.floor(q.u * sp), 27), d = r - y; return d >= 0 && d < len && rnd(c, 11) < .7 ? Math.floor(rnd(c, 5) * 3) : -1 },
  heart: (c, r, q) => heart.has(c + ',' + r) ? (q.k & 1 ? 2 : 0) : -1,
  word: (c, r, q) => q.word.has(c + ',' + r) ? 2 : q.v > 2 ? 1 : -1,
  dark: () => -1,
  // the building has a face: skin, eyes that look around and blink, a mouth that follows the voice, and a hat
  mood: (c, r, q) => {
    const x = c - MID, X = Math.abs(x), t = q.b + q.u, blink = q.b % 14 === 5 && q.u < .55 || q.b % 23 === 11 && q.u < .4, ox = q.tall ? 4.1 : 5.6, look = Math.round(1.1 * Math.sin(Math.floor(t / 4) * 2.4)), top = q.tall ? 14 : 13;
    if (r >= top) return r === top ? 0 : 1; // the hat
    const ex = (x - look * .8) * Math.sign(x || 1) - ox, sx = x - look * .8 - Math.sign(x || 1) * ox, ey = r - 8.6; if (sx * sx / 3.4 + ey * ey / 6.6 < 1) return blink ? (r === 8 ? -1 : 2) : Math.round(sx) === -1 && (r === 9 || r === 10) || Math.round(sx) === 0 && r === 10 && false ? 3 : -1;
    const v = q.voc, op = .25 + 2.5 * v, hw = (q.tall ? 4.6 : 6.4) - v * .9, my = 3.1 - .4 * v + (1 - v * .6) * .075 * x * x, d = 1 - x * x / (hw * hw); if (d > 0) { const e = (r - my) / (op * Math.sqrt(d) + .3); if (Math.abs(e) < 1) return op < .9 ? -1 : e > .45 ? 3 : e < -.15 && Math.abs(x) < hw * .6 ? 0 : -1 }
    if (X > ox + 1.5 && X < ox + 4 && r > 3 && r < 6 && q.v > 1) return 0; return 2 },
  // a staircase across the front, and somebody going up it one step at a time
  steps: (c, r, q) => { const H = i => Math.min(floors(i) - 4, 1 + Math.floor(i * .46)), at = (q.b * (q.v > 2 ? 2 : 1)) % 27, h = H(c); if (Math.abs(c - at) < 1 && r > h && r <= h + 3) return 3; return r === h ? (c <= at ? 2 : 1) : r < h && c <= at ? (r + c) % 3 === 0 ? 0 : 1 : q.v > 2 && rnd(c, r, q.b % 61) < .07 ? 0 : -1 },
  // two searchlights over a dark front, and the one window they are looking for
  search: (c, r, q) => { const t = (q.b + q.u) * .5, ax = 13 + 12 * Math.sin(t * .83), ay = 7 + 5.5 * Math.cos(t * .61), bx = 13 - 12 * Math.sin(t * .57 + 1), by = 7 + 5 * Math.sin(t * .74 + 2), g = Math.floor(q.b / 16), gc = 2 + Math.floor(rnd(g, 3) * 23), gr = 2 + Math.floor(rnd(g, 9) * 9), a = Math.hypot(c - ax, r - ay), b = Math.hypot(c - bx, r - by); if (c === gc && r === gr) return 0; if (q.b % 16 > 11) return Math.hypot(c - gc, r - gr) < 1 + (q.b % 16 - 11) * 1.6 ? 2 : -1; return a < 2.7 || b < 2.7 ? 3 : -1 },
  dim: (c, r, q) => { const v = rnd(c, r, q.b % 967); return v < .07 ? Math.floor(v / .07 * 3) : -1 }
};
/* the blocks that climb the building before the drop: a line of windows that moves up one step at a time and turns when it feels like it */
function trail(seed, len, wide) {
  const at = [], tower = seed % 3; let c = wide ? MID - 2 + Math.floor(rnd(seed, 1) * 4) : MID - 3 + Math.floor(rnd(seed, 1) * 7), r = -1, side = 0;
  while (at.length < 90) { at.push([c, r]); const v = rnd(seed, at.length, 5), lim = r < 3 ? 3 : r < 7 ? 5 : 7; if (r >= 0 && side && v < .55 && Math.abs(c + side - MID) <= lim && r < floors(c + side)) c += side; else { side = 0; if (r >= 0 && r >= floors(c) - 1) { if (r >= 19) break; const to = c < MID ? 1 : -1; c += to; continue } r++; if (v > .62) side = rnd(seed, at.length, 9) < .5 ? -1 : 1 } }
  for (let i = 0; i < len; i++) at.push([c, 30]); return at;
}
const trails = {};
function worm(L, seed, step, len, wide, tint) { const T = trails[seed + '|' + len + wide] ??= trail(seed, len, wide), k = mod(step, T.length); for (let i = 0; i < len; i++) { const p = T[k - i]; if (!p) continue; for (let x = 0; x < (wide ? 2 : 1); x++) for (let y = 0; y < (wide ? 2 : 1); y++) { const c = p[0] + x, r = p[1] + y; if (r >= 0 && r < floors(c)) L(c, r, tint < 0 ? i % 3 : tint) } } }
const FULL = ['mosaic', 'solid', 'rows', 'mosaic', 'cols', 'cols', 'check', 'mosaic', 'rings', 'towers', 'slash', 'mosaic', 'solid', 'bars', 'rowsDown', 'blocks', 'diag', 'mosaic', 'fill', 'check'], SOME = ['half', 'colsGap', 'bars', 'rowsGap', 'big', 'checkGap', 'bars', 'heart', 'half', 'rain'], FEW = ['sparks', 'worms', 'sweep', 'sparks', 'heart', 'worms', 'rain', 'sparks'];
self.Lights = function () {
  const n = COLS * ROWS, on = new Float32Array(n), col = new Float32Array(n * 3), idx = new Int8Array(n).fill(-1), fl = new Float32Array(n), warm = new Float32Array(n), to = new Float32Array(n), paint_ = new Float32Array(n), hue = new Uint8Array(n), keep = new Float32Array(n), bright = new Float32Array(n), room = new Float32Array(n).fill(1), wait = new Float32Array(n), st = { on, col, room, bright, rooms: 1, hit: 0, zoom: 1 }; let was = false, pal = PAL.vogue.map(rgb), next = 1.5, life = 0;
  const WHITE = [255, 244, 224]; pal.push(WHITE); st.level = 1; st.palette = name => { pal = [...(Array.isArray(name) ? name : PAL[name] || PAL.vogue).map(rgb), WHITE]; st.pal = pal }; st.pal = pal; st.PAL = PAL;
  st.home = list => { keep.fill(0); bright.fill(0); for (const [c, r, b] of list) if (b) bright[r * COLS + c] = b; else keep[r * COLS + c] = 1 }; // the windows with a piece behind them
  st.touch = (c, r, k = 1) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const cc = Math.floor(c) + x, rr = Math.floor(r) + y; if (rr < 0 || rr >= floors(cc)) continue; const d = Math.hypot(cc + .5 - c, rr + .5 - r); if (d < .95) { const i = rr * COLS + cc; if (paint_[i] < .2) hue[i] = Math.floor(life * 5) % 3; paint_[i] = Math.max(paint_[i], Math.min(1.6, (.95 - d) / .35 * 1.6 * k)) } } };
  /* h: what the song is doing now {on, t, beat, u, bar, k, v, L, M, H, since, hit, dark, drop, seed, word} */
  st.step = (h, dt, calm) => {
    const up = 1 - Math.exp(-dt * 40), dn = 1 - Math.exp(-dt * 16); life += dt; st.rooms += ((h.on ? 0 : 1) - st.rooms) * Math.min(1, dt * (h.on ? 3.2 : 1.4));
    if (h.on !== was) { was = h.on; for (let i = 0; i < n; i++) wait[i] = h.on ? .05 + .85 * Math.random() : .4 + 6 * Math.random() }
    let name = 'dark'; const q = { b: h.beat, k: h.k, u: h.u, n: h.bar, v: h.v, L: h.L, M: h.M, H: h.H, voc: h.voc ?? h.M, tall: h.tall, word: null };
    if (h.on && !h.dark) { const s = h.seed | 0, m = h.sect | 0; name = h.v > 2 ? (h.first ? 'mosaic' : FULL[mod(m + (m ? s : 0), FULL.length)]) : h.v > 1 ? SOME[mod(m + s, SOME.length)] : h.v > 0 ? FEW[mod(m + s, FEW.length)] : 'worms'; if (h.word) { name = 'word'; q.word = word(h.word) } if (h.pat && P[h.pat]) name = h.pat; if (calm) { q.b = h.bar; q.k = mod(h.bar, 4); q.u = 0 } }
    st.level += ((h.pat === 'dimmed' ? .30 : 1) - st.level) * Math.min(1, dt * 7);
    const put = (c, r, v) => { mark[r * COLS + c] = v }, mark = st.mark ??= new Int8Array(n);
    if (name === 'worms') { mark.fill(-1); const g = Math.max(1, Math.round(.5 / h.gap)), a = Math.floor(h.beat / g), z = (h.seed | 0) + 1; worm(put, z, a, 5, false, -1); if (h.v > 0 || h.grow > 0) worm(put, z + 40, a + 11, 6, true, 1); if (h.v > 0 || h.grow > 1) { worm(put, z + 71, a + 5, 6, true, 2); worm(put, z + 23, a + 17, 9, false, 0) } }
    else { const f = P[name]; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) mark[r * COLS + c] = r < floors(c) ? f(c, r, q) : -1 }
    // when nobody is playing anything, people in the building come home and go to bed
    if (!h.on && (next -= dt) < 0) { next = .5 + 1.6 * Math.random(); const c = Math.floor(Math.random() * COLS), r = Math.floor(Math.random() * floors(c)); to[r * COLS + c] = to[r * COLS + c] ? 0 : Math.random() < .6 ? .75 + .25 * Math.random() : 0 }
    const white = h.on ? Math.exp(-h.since * 9) : 0;
    for (let i = 0; i < n; i++) {
      const v = mark[i], k = i * 3; if ((wait[i] -= dt) <= 0) { const y = h.on ? 0 : 1; room[i] = Math.abs(y - room[i]) < .02 ? y : room[i] + (y - room[i]) * Math.min(1, dt * 22) } paint_[i] = Math.max(0, paint_[i] - dt * (h.on ? .9 : .45)); warm[i] += ((h.on ? 0 : keep[i] || (bright[i] ? 0 : to[i])) - warm[i]) * Math.min(1, dt * (h.on ? 6 : 3));
      if (v !== idx[i]) { if (v >= 0) fl[i] = h.first && h.since < .3 ? 1 : .42; idx[i] = v } fl[i] = Math.max(0, fl[i] - dt * (h.first ? 3.4 : 4.2));
      let a = v >= 0 ? 1 : 0, C = v >= 0 ? pal[v] : null, p = Math.min(1, paint_[i]); on[i] += (a - on[i]) * (a > on[i] ? (calm ? Math.min(1, dt * 3) : up) : (calm ? Math.min(1, dt * 3) : dn));
      if (C) { const w = calm ? 0 : fl[i] * .75; for (let j = 0; j < 3; j++) { const x = C[j] + (255 - C[j]) * w; col[k + j] = calm && on[i] > .05 ? col[k + j] + (x - col[k + j]) * Math.min(1, dt * 3) : x } }
      if (warm[i] > .01 && !C) { on[i] = Math.max(on[i], warm[i]); for (let j = 0; j < 3; j++) col[k + j] = WARM[j] * (.75 + .25 * rnd(i, 3)) }
      if (p > .01) { const w = C ? null : pal[hue[i]], m = C ? p * .8 : 1; on[i] = Math.max(on[i], p); for (let j = 0; j < 3; j++) col[k + j] += ((w ? w[j] : 255) - col[k + j]) * m } // where a finger went: a colour in a dark window, white in a lit one
    }
    st.hit += ((h.on ? Math.max(.75 * Math.exp(-h.u * h.gap * 7) * (.35 + .65 * h.L), Math.exp(-h.since * 6) * h.hit / 9) : .22 + .16 * Math.sin(life * 2.1)) - st.hit) * Math.min(1, dt * 26); st.name = name; return st;
  };
  return st;
};
})();
