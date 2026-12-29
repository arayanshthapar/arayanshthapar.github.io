/* The building: one picture of it at night from across the road, and a light, a letter or a person in every window. It never moves; only the lights do.
   Building(canvas, pictures) draws one moment. Lights() keeps the people at home and whatever a finger has touched. film.js decides the rest. */
(() => {
const COLS = 27, ROWS = 13, N_ = COLS * ROWS, SP = 2.3, GF = 5.5, FL = 3.35, X0 = -31.05, YS = .45, MID = 13, PARTS = 26, CROWD = 48, RAD = Math.PI / 180;
const K = { asp: .90, wide: 2.40, pos: [0, -48, 6.5], pit: 8, tan: .78, sh: .16113 }, C_ = Math.cos(K.pit * RAD), S_ = Math.sin(K.pit * RAD); K.r = [1, 0, 0]; K.f = [0, C_, S_]; K.u = [0, -S_, C_];
const floors = c => c < 0 || c > 26 ? 0 : c < 10 ? 9 : c < 17 ? 13 : 10, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], hash2 = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v) };
// a place in the world, to a place in the picture (0 to 1)
const see = (x, y, z) => { const v = [x - K.pos[0], y - K.pos[1], z - K.pos[2]], D = dot(v, K.f); return [.5 + dot(v, K.r) / D / (2 * K.asp * K.tan), .5 - dot(v, K.u) / D / (2 * K.tan) + K.sh] };
const shot = (w, h, X, Z, across, up, max = 9) => { // the part of the picture that holds a piece of the building this many metres wide and tall
  const v = Building.fit(w, h), a = see(X, 0, Z - up / 2), b = see(X, 0, Z + up / 2), l = see(X - across / 2, 0, Z), r = see(X + across / 2, 0, Z), z = Math.max(1, Math.min(max, v[2] / (r[0] - l[0]), v[3] / (a[1] - b[1]))), vw = v[2] / z, vh = v[3] / z, cl = (c, s, lo, hi) => Math.max(lo, Math.min(hi - s, c - s / 2));
  return [cl((l[0] + r[0]) / 2, vw, Math.min(0, v[0]), Math.max(1, v[0] + v[2])), cl((a[1] + b[1]) / 2, vh, v[1], v[1] + v[3]), vw, vh] };
const VS = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 O;
uniform sampler2D uA,uB,uC,uW,uF,uG,uL,uN,uE,uH,uI;uniform highp sampler2D uJ;
uniform vec4 uView,uRec,uDet,uDan;uniform vec3 uMast,uAir,uR,uU,uFr,uPos,uK;
uniform float uT,uSnow,uHit,uDim,uNight,uScr,uCrowd,uWide,uPx,uCafe;
const float COLS=${COLS}.,ROWS=${ROWS}.,SP=${SP.toFixed(2)},GF=${GF.toFixed(2)},FL=${FL.toFixed(2)},X0=${X0.toFixed(2)},YS=${YS.toFixed(2)};
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 glow(vec2 c){return texture(uG,vec2(clamp(c.x,.2,COLS-.2)/COLS,clamp(c.y,.2,ROWS-.2)/ROWS)).rgb;}
float flakes(vec2 p,float k,float sp){p.y-=uT*sp;p.x+=sin(uT*.5+p.y*1.1+k*4.)*.16;vec2 g=floor(p),f=p-g-.5;float r=h1(g+k*17.);if(r<.56)return 0.;vec2 q=vec2(h1(g+k*3.1),h1(g+k*5.7+9.))-.5;return smoothstep(.020+.034*r*r,.0,length(f-q*.7));}
float tall(float c){return c<10.?9.:c<17.?13.:10.;}
float body(vec2 q,int who){ // how far this spot is from the person: limbs, hair, hat and whatever they are holding, all rounded sticks
  float d=9.;for(int i=0;i<${PARTS};i++){vec4 s=texelFetch(uJ,ivec2(i*2,who),0);vec4 r=texelFetch(uJ,ivec2(i*2+1,who),0);if(r.x<=0.)break;vec2 b=s.zw-s.xy,a=q-s.xy;float h=clamp(dot(a,b)/max(dot(b,b),1e-6),0.,1.);d=min(d,length(a-b*h)-mix(r.x,r.y,h));}return d;}
void main(){
  vec2 p=uView.xy+v*uView.zw,q=clamp(p,.001,.999);float in0=uWide>.5?smoothstep(.004,.030,p.x)*smoothstep(.996,.970,p.x):1.;
  vec3 A=texture(uA,q).rgb,C=texture(uC,q).rgb,R=texture(uB,q).rgb;
  float past=max(-p.y,p.y-1.);if(past>0.)A=mix(A,textureLod(uA,vec2(q.x,clamp(p.y,.03,.97)),6.5).rgb,smoothstep(0.,.05,past)); // above and below the picture: only soft sky and soft snow
  if(uDet.z>0.){vec2 dm=(p-uDet.xy)/uDet.zw,e=min(dm,1.-dm);float k=smoothstep(0.,.03,min(e.x,e.y));if(k>0.){A=mix(A,texture(uE,dm).rgb,k);C=mix(C,texture(uH,dm).rgb,k);R=mix(R,texture(uI,dm).rgb,k);}} // a sharper picture of the café and the first windows, for when the camera is close
  if(uWide>.5){vec2 w=vec2(.5+(p.x-.5)*${(K.asp / K.wide).toFixed(5)},q.y);vec3 W=texture(uW,vec2(w.x,clamp(w.y,.001,.999))).rgb;A=mix(W,A,in0);C*=in0;R*=in0;}
  if(p.y>1.)A*=exp(-(p.y-1.)*2.6); // past the bottom of the picture, the snow goes into the dark
  if(uNight>0.){float l=dot(A,vec3(.3,.55,.15));A*=mix(1.,smoothstep(.02,.62,l)*1.06,uNight);} // before anybody has touched the switch: only the lamps, the café and the snow
  vec2 n=vec2((p.x*2.-1.)*uK.z,1.-p.y*2.+uK.y)*uK.x;vec3 d=uR*n.x+uFr+uU*n.y;float dy=max(d.y,.001),t=-uPos.y/dy,zb=uPos.z+d.z*t;vec3 o;vec2 c;
  if(zb>=0.){
    c.x=(uPos.x+d.x*t-X0)/SP;if(c.x<10.||c.x>=17.){t=(YS-uPos.y)/dy;c.x=(uPos.x+d.x*t-X0)/SP;}c.y=(uPos.z+d.z*t-GF)/FL;
    vec2 ic=floor(c);float in_=step(0.,c.x)*step(c.x,COLS)*step(0.,c.y)*step(c.y,tall(c.x));vec2 ce=(ic+.5)/vec2(COLS,ROWS);
    float rm=in_>.5?texture(uG,ce).a*2.:0.;if(rm>.003)A=1.-(1.-A)*(1.-min(R*rm,vec3(.97))); // every room has its own switch, and the ones with a piece in them burn brighter
    vec3 g=glow(c);float on=smoothstep(.60,.90,min(C.r,min(C.g,C.b)));vec4 f=texture(uF,ce)*in_;
    o=1.-(1.-A)*(1.-min(C*(1.-on)*g*1.35,vec3(.92)));vec2 k=fract(c),e=vec2((k.x-.5)*2.7,(k.y-.137)/.746),l=vec2(e.x*.72,(e.y-.80)*1.15),m=vec2(e.x*.5+.5,1.-e.y);
    if(f.a>.003){
      float seen=dot(A,vec3(.3,.55,.15)),lamp=exp(-1.5*dot(l,l)),r0=h1(ic),fold=.965+.035*sin((k.x+r0)*46.)*step(.45,h1(ic+7.));vec3 lit=f.rgb*(.66+.44*lamp+.30*seen)*fold+vec3(1.,.93,.80)*dot(f.rgb,vec3(.33))*lamp*.085+A*.05; // a lamp near the ceiling, and curtains
      if(uDan.x>0.&&m.y>-.02&&m.y<1.02&&m.x>-.02&&m.x<1.02&&h1(ic*1.7+uDan.y+3.)<uDan.x){int who=int(mod(ic.x*7.+ic.y*11.+uDan.y*5.,uCrowd));vec2 z=vec2((m.x-.5)*1.214*sign(h1(ic+4.1+uDan.y)-.5),(e.y*2.5+.43)/1.38);float s=body(z,who);lit*=1.-.965*uDan.z*smoothstep(uPx+.012,-.004,s);} // somebody behind it, busy with something
      vec4 N=texture(uN,ce);if(N.a>.5){lit=f.rgb*(.88+.14*lamp)*(.988+.012*sin(k.x*90.))+A*.02;vec2 z=(m-.5)/vec2(.84,.88)+.5;if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.){float id=floor(N.r*255.+.5);lit*=1.-.965*N.g*texture(uL,(vec2(mod(id,8.),floor(id/8.))+z)/8.).r;}} // one letter to a window: dark ink on a lit blind
      o=mix(o,lit,on*f.a);
    }
    o+=g*.050*(1.-on*f.a)*(c.y>tall(c.x)-.6?exp(-(c.y-tall(c.x)+.6)*.55):1.);
  }else{ // the wet road gives some of it back
    float tg=-uPos.z/d.z;vec2 G=uPos.xy+d.xy*tg;float sR=-G.y/dy;vec2 w=vec2(G.x+d.x*sR,-d.z*sR);c=vec2((w.x-X0)/SP,(w.y-GF)/FL);float ed=smoothstep(-5.,0.,c.x)*smoothstep(COLS+5.,COLS,c.x);vec3 g=(glow(vec2(c.x,.6))*1.4+glow(vec2(c.x-.8,1.8))+glow(vec2(c.x+.8,3.))+glow(vec2(c.x,5.)))*.375*ed;
    o=1.-(1.-A)*(1.-min(C*g*1.15,vec3(.92)))+g*.045;}
  o+=uAir*(.050*exp(-2.6*length((p-vec2(.5,.48))*vec2(uK.z*1.1,1.)))+.012);
  vec2 e=(p-uRec.xy)*vec2(uK.z,1.);float r=length(e)/uRec.z;o+=vec3(1.,.10,.06)*(uHit*(.55*exp(-abs(r-1.)*2.6)+.22*exp(-r*.55)));
  e=(p-uMast.xy)*vec2(uK.z,1.);r=length(e);o+=vec3(1.,.09,.05)*uMast.z*(.9*exp(-r*620.)+.16*exp(-r*90.));
  if(uSnow>0.){vec2 w3=v*vec2(uScr,1.)*3.;float k=flakes(w3*3.1,1.,1.05)*.85+flakes(w3*5.6,2.,1.45)*.6+flakes(w3*10.,3.,1.9)*.40;o+=k*uSnow*(vec3(.30,.35,.44)+uAir*.9);}
  o*=uDim;o+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018;O=vec4(o,1.);}`;
// the second look: bright places bleed a little, the way they do through a lens
const PV = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}', PF = `#version 300 es
precision highp float;in vec2 v;out vec4 O;uniform sampler2D uX;uniform float uBl;
void main(){vec3 c=texture(uX,v).rgb,b=max(textureLod(uX,v,3.).rgb-.30,0.)*.50+max(textureLod(uX,v,4.6).rgb-.20,0.)*.50+max(textureLod(uX,v,6.2).rgb-.18,0.)*.40;O=vec4(1.-(1.-min(c,1.))*(1.-min(b*uBl,.9)),1.);}`;
const OPT = { preserveDrawingBuffer: false, antialias: false, alpha: false, powerPreference: 'high-performance' };
self.Building = function (cv, pic, made) { // pic: {a, b, c, w}: the dark street, the light of the rooms, every window lit, and the houses to the left and right
  const gl = made ? made.gl : null, F = new Uint8Array(N_ * 4), G = new Uint8Array(N_ * 4), NO = new Uint8Array(N_ * 4); let W = 2, H = 2, view = null, U = null, flat = null, pr, pp, PU, fbo, fx, det = [0, 0, 0, 0], crowd = 0, typed = null, T = [], wide = 0;
  const api = { COLS, ROWS, MID, CROWD, PARTS, floors, gl: !!gl, cv, lost: () => !!gl && gl.isContextLost(), sharp: false }, blank = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return c };
  if (gl) {
    const use = p => { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(p) || 'not linked'); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k) } return [p, u] };
    [pr, U] = use(made.main); try { [pp, PU] = use(made.post) } catch (e) { pp = null }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const M = gl.getParameter(gl.MAX_TEXTURE_SIZE), on = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t) }, set = (min, mag) => { for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x) }, tex = (u, min = gl.LINEAR, mag = gl.LINEAR) => { T[u] ??= gl.createTexture(); on(u, T[u]); set(min, mag); return T[u] };
    const load = (u, im) => { tex(u, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); let s = im?.bit || im || blank(); const w = s.naturalWidth || s.width, h = s.naturalHeight || s.height; if (Math.max(w, h) > M) { const k = M / Math.max(w, h), c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); s = c } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D); if (u === 11) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); if (im?.bit) { im.bit.close?.(); im.bit = null } };
    // 0 night 1 rooms 2 panes 3 windows 4 glow 5 people 6 letters 7 typed 8-10 the café close up 11 the houses next door
    load(0, pic.a); load(1, pic.b); load(2, pic.c); tex(3, gl.NEAREST, gl.NEAREST); tex(4); tex(5, gl.NEAREST, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, PARTS * 2, CROWD, 0, gl.RGBA, gl.FLOAT, new Float32Array(PARTS * 2 * CROWD * 4)); load(6); tex(7, gl.NEAREST, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, NO); for (const u of [8, 9, 10]) load(u); load(11, pic.w); wide = pic.w ? 1 : 0;
    api.late = (k, im) => { load({ night: 0, rooms: 1, panes: 2, wide: 11 }[k], im); if (k === 'wide') wide = 1 }; api.close = (rect, a, c, b) => { load(8, a); load(9, c); load(10, b); det = rect; api.sharp = true }; api.glyphs = c => load(6, c); api.people = (d, n) => { crowd = n; on(5, T[5]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PARTS * 2, CROWD, gl.RGBA, gl.FLOAT, d) };
    api.type = n => { typed = n; on(7, T[7]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl.RGBA, gl.UNSIGNED_BYTE, n || NO) };
    gl.useProgram(pr); ['uA', 'uB', 'uC', 'uF', 'uG', 'uJ', 'uL', 'uN', 'uE', 'uH', 'uI', 'uW'].forEach((n, i) => gl.uniform1i(U[n], i)); if (pp) { fbo = gl.createFramebuffer(); fx = gl.createTexture(); gl.useProgram(pp); gl.uniform1i(PU.uX, 0) }
    for (const [k, a] of [['uR', K.r], ['uU', K.u], ['uFr', K.f], ['uPos', K.pos], ['uK', [K.tan, 2 * K.sh, K.asp]]]) { gl.useProgram(pr); gl.uniform3f(U[k], a[0], a[1], a[2]) }
    api.room = () => { if (!pp) return; on(0, fx); set(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fx, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null) };
    api.bind = () => T.forEach((t, i) => t && on(i, t)); api.on = on;
  } else { flat = cv.getContext('2d'); api.close = api.people = api.glyphs = () => { }; api.late = (k, im) => { pic[{ rooms: 'b', panes: 'c', wide: 'w' }[k]] = im }; api.type = n => typed = n }
  api.nudge = () => { if (!gl || gl.isContextLost()) return; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.flush() };
  api.see = see; api.cell = (c, r) => { const x = X0 + (c + .5) * SP, y = c > 9 && c < 17 ? 0 : YS, z = GF + r * FL; return [see(x - .85, y, z + .46), see(x + .85, y, z + .46), see(x + .85, y, z + 2.96), see(x - .85, y, z + 2.96)] };
  api.fit = Building.fit; api.at = (c, r) => [X0 + (c + .5) * SP, GF + r * FL + 1.71];
  api.shot = shot;
  api.size = scale => { const w = Math.max(2, Math.round(cv.clientWidth * scale)), h = Math.max(2, Math.round(cv.clientHeight * scale)); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; if (gl && !gl.isContextLost()) api.room() } };
  api.toScreen = (p, w, h, vv) => { const v = vv || api.fit(w, h); return [(p[0] - v[0]) / v[2] * w, (p[1] - v[1]) / v[3] * h] };
  api.cellAt = (sx, sy, w, h) => { // which window is under a finger
    const v = view || api.fit(w, h), p = [v[0] + sx / w * v[2], v[1] + sy / h * v[3]], nx = (p[0] * 2 - 1) * K.asp * K.tan, ny = (1 - p[1] * 2 + 2 * K.sh) * K.tan, d = [0, 1, 2].map(i => K.r[i] * nx + K.f[i] + K.u[i] * ny), at = y => { const t = (y - K.pos[1]) / d[1]; return [(K.pos[0] + d[0] * t - X0) / SP, (K.pos[2] + d[2] * t - GF) / FL] }; let c = at(0); if (c[0] < 10 || c[0] >= 17) c = at(YS); return c;
  };
  const REC = see(7.06, -.1, 4.5), RR = (see(7.76, -.1, 4.5)[0] - REC[0]) * K.asp, MAST = see(4.3, 1.2, GF + 13 * FL + .95 + 11.65), Z4 = [0, 0, 0, 0];
  api.rec = REC; api.draw = (L, s) => { // L: {col, on, room, bright} for every window; s: {view, t, snow, hit, dim, night, bloom, dan}
    let ar = 0, ag = 0, ab = 0; for (let i = 0; i < N_; i++) { const a = L.on[i], j = i * 4, k = i * 3; F[j] = Math.min(255, L.col[k]); F[j + 1] = Math.min(255, L.col[k + 1]); F[j + 2] = Math.min(255, L.col[k + 2]); F[j + 3] = Math.min(255, a * 255); ar += F[j] * a; ag += F[j + 1] * a; ab += F[j + 2] * a }
    view = s.view || api.fit(cv.clientWidth || W, cv.clientHeight || H); api.view = view; if (!gl) return paint2d(L, s); if (gl.isContextLost()) return;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { let R = 0, g = 0, b = 0, w = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const cc = c + x, rr = r + y; if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) continue; const q = (x ? 1 : 2) * (y ? 1 : 2) * (x || y ? 1 : 2), i = rr * COLS + cc, a = L.on[i] * q; R += L.col[i * 3] * a; g += L.col[i * 3 + 1] * a; b += L.col[i * 3 + 2] * a; w += q } const j = (r * COLS + c) * 4, i = r * COLS + c; G[j] = Math.min(255, R / w); G[j + 1] = Math.min(255, g / w); G[j + 2] = Math.min(255, b / w); G[j + 3] = Math.min(255, L.room[i] * (L.bright[i] || 1) * (s.mask ? 1 - s.mask[i] : 1) * 127.5) }
    const post = pp && (s.bloom ?? 1) > 0; gl.useProgram(pr); api.bind(); gl.bindFramebuffer(gl.FRAMEBUFFER, post ? fbo : null); gl.viewport(0, 0, W, H);
    for (const [u, d] of [[3, F], [4, G]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, d) }
    const v4 = (k, a) => gl.uniform4f(U[k], a[0], a[1], a[2], a[3]), v1 = (k, a) => gl.uniform1f(U[k], a);
    v4('uView', view); v4('uDet', det); v4('uRec', [REC[0], REC[1], RR, 0]); gl.uniform3f(U.uMast, MAST[0], MAST[1], (s.t % 2.4) < 1.1 ? 1 : .12); gl.uniform3f(U.uAir, ar / N_ / 255, ag / N_ / 255, ab / N_ / 255); v4('uDan', crowd ? s.dan || Z4 : Z4); v1('uCrowd', Math.max(1, crowd)); v1('uPx', 1.6 * view[2] * 2 * K.asp * K.tan * 48 / W / 1.38);
    v1('uWide', wide); v1('uT', s.t % 900); v1('uSnow', s.snow); v1('uHit', s.hit); v1('uDim', s.dim ?? 1); v1('uNight', s.night || 0); v1('uScr', W / H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (post) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pp); api.on(0, fx); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1f(PU.uBl, s.bloom ?? .34); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  };
  function paint2d(L, s) { // where there is no graphics chip to ask: the picture, a flat colour in each window, and its letter
    const [x, y, w, h] = view, X = p => (p[0] - x) / w * W, Y = p => (p[1] - y) / h * H, put = (im, a, x0 = 0, x1 = 1) => { if (!im) return; flat.globalAlpha = a; flat.drawImage(im, (x0 - x) / w * W, -y / h * H, W / w * (x1 - x0), H / h) }; flat.globalCompositeOperation = 'source-over'; flat.globalAlpha = 1; flat.fillStyle = '#050810'; flat.fillRect(0, 0, W, H); const m = K.wide / K.asp / 2; put(pic.w, 1, .5 - m, .5 + m); put(pic.a, 1); { const p = pic.a, nw = p.naturalWidth, nh = p.naturalHeight, X0_ = -x / w * W, W_ = W / w, top = -y / h * H, end = (1 - y) / h * H; flat.globalAlpha = 1; if (top > 0) flat.drawImage(p, 0, 0, nw, 2, X0_, 0, W_, top + 1); if (end < H) { flat.drawImage(p, 0, nh - 3, nw, 2, X0_, end - 1, W_, H - end + 1); const g = flat.createLinearGradient(0, end, 0, end + H * .25); g.addColorStop(0, 'rgba(5,8,16,0)'); g.addColorStop(1, 'rgba(5,8,16,1)'); flat.fillStyle = g; flat.fillRect(0, end - 1, W, H - end + 1) } } if ((L.rooms ?? 0) > .01) { flat.globalCompositeOperation = 'screen'; put(pic.b, L.rooms); flat.globalCompositeOperation = 'source-over' }
    if (s.night > 0) { flat.globalAlpha = .55 * s.night; flat.fillStyle = '#03060d'; flat.fillRect(0, 0, W, H) }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; if (L.on[i] < .02 || r >= floors(c)) continue; const q = api.cell(c, r); flat.globalAlpha = Math.min(1, L.on[i]) * .94; flat.fillStyle = `rgb(${L.col[i * 3] | 0},${L.col[i * 3 + 1] | 0},${L.col[i * 3 + 2] | 0})`; flat.beginPath(); q.forEach((p, k) => k ? flat.lineTo(X(p), Y(p)) : flat.moveTo(X(p), Y(p))); flat.fill(); if (typed && typed[i * 4 + 3]) { const a = Y(q[0]) - Y(q[3]); flat.fillStyle = '#0b0a08'; flat.font = `${a * .98}px Anton,Impact,sans-serif`; flat.textAlign = 'center'; flat.fillText(Typer.SET[typed[i * 4]] || '', (X(q[0]) + X(q[1])) / 2, Y(q[0]) - a * .13) } } flat.globalAlpha = 1;
  }
  return api;
};
/* the graphics chip gets its instructions ahead of time, and the page goes on while it learns them */
Building.prepare = async cv => { const gl = cv.getContext('webgl2', OPT); if (!gl) return null; const X = gl.getExtension('KHR_parallel_shader_compile'), sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h }, make = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p }, main = make(VS, FS), post = make(PV, PF); if (X) for (let i = 0; i < 700; i++) { if (gl.isContextLost() || gl.getProgramParameter(main, X.COMPLETION_STATUS_KHR) && gl.getProgramParameter(post, X.COMPLETION_STATUS_KHR)) break; await new Promise(r => setTimeout(r, 16)) } return { gl, main, post } };
Building.K = K; Building.see = see; Building.shot = shot; Building.fit = (w, h) => { // which part of the picture a screen shows: all of the building, some sky and the road. It may be wider than the picture itself; then the houses next door fill the sides
  const a = w / h, k = Math.max(0, Math.min(1, (a - .8) / .7)), y = .10 + .025 * k; let vh = .90 - .035 * k, vw = vh * a / K.asp; const m = K.wide / K.asp - .02; if (vw > m) { vh *= m / vw; vw = m; return [.5 - vw / 2, .99 - vh, vw, vh] } return [.5 - vw / 2, y, vw, vh] };

/* ---------- the people at home, and whatever a finger has switched on ---------- */
const WARM = [255, 196, 112];
self.Lights = function () {
  const n = N_, on = new Float32Array(n), col = new Float32Array(n * 3), warm = new Float32Array(n), to = new Float32Array(n), touch = new Float32Array(n), hue = new Uint8Array(n), keep = new Float32Array(n), bright = new Float32Array(n), room = new Float32Array(n), wait = new Float32Array(n), st = { on, col, room, bright, rooms: 0, hit: 0 }; let was = null, next = 1.5, life = 0; for (let i = 0; i < n; i++) to[i] = hash2(i, 9) < .30 ? .70 + .30 * hash2(i, 4) : 0; // somebody is always at home
  st.home = list => { keep.fill(0); bright.fill(0); for (const [c, r, b] of list) if (b) bright[r * COLS + c] = b; else keep[r * COLS + c] = 1 }; // the windows with a piece behind them
  st.touch = (c, r, k = 1) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const cc = Math.floor(c) + x, rr = Math.floor(r) + y; if (rr < 0 || rr >= floors(cc)) continue; const d = Math.hypot(cc + .5 - c, rr + .5 - r); if (d < .95) { const i = rr * COLS + cc; if (touch[i] < .2) hue[i] = Math.floor(life * 5) % 3; touch[i] = Math.max(touch[i], Math.min(1.6, (.95 - d) / .35 * 1.6 * k)) } } };
  const HUES = [[255, 92, 122], [92, 170, 255], [255, 208, 92]];
  /* mode: 'night' before the switch, 'show' while it plays, 'home' when it rests. S: the windows as film.js wants them, {on, col} */
  st.step = (h, dt, S, mode) => {
    life += dt; const show = mode !== 'home'; if (mode !== was) { for (let i = 0; i < n; i++) wait[i] = show ? .05 + .5 * Math.random() : bright[i] || keep[i] ? .35 : .4 + 3.4 * Math.random(); was = mode } st.rooms += ((show ? 0 : 1) - st.rooms) * Math.min(1, dt * (show ? 3.2 : 1.4));
    if (!show && (next -= dt) < 0) { next = .5 + 1.6 * Math.random(); const c = Math.floor(Math.random() * COLS), r = Math.floor(Math.random() * floors(c)); to[r * COLS + c] = to[r * COLS + c] ? 0 : Math.random() < .6 ? .75 + .25 * Math.random() : 0 } // when nothing plays, people come home and go to bed
    for (let i = 0; i < n; i++) {
      const k = i * 3; if ((wait[i] -= dt) <= 0) { const y = show ? 0 : 1; room[i] = Math.abs(y - room[i]) < .02 ? y : room[i] + (y - room[i]) * Math.min(1, dt * 22) } touch[i] = Math.max(0, touch[i] - dt * (show ? .9 : .45)); warm[i] += ((show ? 0 : keep[i] || (bright[i] || wait[i] > 0 ? 0 : to[i])) - warm[i]) * Math.min(1, dt * (show ? 6 : 3));
      let a = S ? S.on[i] : 0; const x = warm[i] * (1 - Math.min(1, a)) * (S && S.mask ? 1 - S.mask[i] : 1) * (S?.lamps ?? 1), w3 = .75 + .25 * hash2(i, 3); for (let j = 0; j < 3; j++) col[k + j] = a > .004 ? (S.col[k + j] * a + WARM[j] * w3 * x) / Math.max(.001, a + x) : WARM[j] * w3; a = Math.min(1, a + x);
      const p = Math.min(1, touch[i]); if (p > .01) { const w = a > .5 ? null : HUES[hue[i]], m = a > .5 ? p * .8 : 1; a = Math.max(a, p); for (let j = 0; j < 3; j++) col[k + j] += ((w ? w[j] : 255) - col[k + j]) * m } on[i] = a; // where a finger went: a colour in a dark window, white in a lit one
    }
    st.hit += ((h && h.on ? Math.max(.75 * Math.exp(-h.u * h.gap * 7) * (.35 + .65 * h.L), Math.exp(-h.since * 6) * h.hit / 9) : .22 + .16 * Math.sin(life * 2.1)) - st.hit) * Math.min(1, dt * 26); return st;
  };
  return st;
};
})();
