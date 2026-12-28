/* The building. One picture of the whole block at night, seen from across the road, and a colour in every window.
   Building(canvas, pictures) gives back {draw, size, spot, cellAt, on}. The lights are worked out in lights(), further down. */
(() => {
const COLS = 27, ROWS = 20, SP = 2.3, GF = 5.5, FL = 3.35, X0 = -31.05, CY = -24, CZ = 1.62, YS = .45;
// two pictures from the same spot across the road: a tall one, tilted up, for phones, and a wide one with the houses next door
const CAMS = { tall: { asp: .5625, pit: 32.75, tan: Math.tan(48.25 * Math.PI / 180), sh: 0, over: 1.22 }, wide: { asp: 2.1, pit: 20, tan: 1.13, sh: .149, over: 1.10 } };
const floors = c => c < 0 || c > 26 ? 0 : c < 10 ? 13 : c < 17 ? 20 : 15, MID = 13;
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS = (TAN, SIN, COS, SH) => `precision highp float;varying vec2 v;
uniform sampler2D uA,uB,uC,uF,uG;uniform vec4 uView,uRec;uniform vec3 uMast,uAir;uniform float uAsp,uRooms,uT,uSnow,uHit,uDim,uCut;
const float COLS=${COLS}.,ROWS=${ROWS}.;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 wall(vec3 d,float y){float t=(y-(${CY.toFixed(1)}))/d.y;return vec2((d.x*t-(${X0.toFixed(2)}))/${SP.toFixed(2)},(${CZ.toFixed(2)}+d.z*t-${GF.toFixed(2)})/${FL.toFixed(2)});}
vec3 glow(vec2 c){return texture2D(uG,vec2(clamp(c.x,.2,COLS-.2)/COLS,clamp(c.y,.2,ROWS-.2)/ROWS)).rgb;}
float flakes(vec2 p,float k,float sp){p.y-=uT*sp;p.x+=sin(uT*.5+p.y*1.1+k*4.)*.16;vec2 g=floor(p),f=p-g-.5;float r=h1(g+k*17.);if(r<.56)return 0.;vec2 q=vec2(h1(g+k*3.1),h1(g+k*5.7+9.))-.5;return smoothstep(.020+.034*r*r,.0,length(f-q*.7));}
void main(){
  vec2 p=uView.xy+v*uView.zw;float side=smoothstep(-.02,.10,p.x)*smoothstep(1.02,.90,p.x);if(uView.z<=1.)side=1.;
  vec2 q=clamp(p,.001,.999);vec2 n=vec2((p.x*2.-1.)*uAsp,1.-p.y*2.+${(2 * SH).toFixed(4)})*${TAN.toFixed(5)};
  vec3 d=vec3(n.x,${COS.toFixed(6)}-n.y*${SIN.toFixed(6)},${SIN.toFixed(6)}+n.y*${COS.toFixed(6)});
  vec3 A=texture2D(uA,q).rgb,C=texture2D(uC,q).rgb,g;vec2 c=wall(d,0.);if(c.x<10.||c.x>=17.)c=wall(d,${YS.toFixed(2)});
  float rm=uRooms;if(c.x>=0.&&c.x<COLS&&c.y>=0.&&c.y<ROWS)rm=texture2D(uG,(floor(c)+.5)/vec2(COLS,ROWS)).a*2.; // every room has its own switch, and the ones with a piece in them burn brighter
  if(rm>.003)A=1.-(1.-A)*(1.-min(texture2D(uB,q).rgb*rm,vec3(.97)));
  float zb=${CZ.toFixed(2)}+d.z*24./d.y;
  if(zb<0.){float t=-${CZ.toFixed(2)}/d.z,yg=${CY.toFixed(1)}+d.y*t,s=-yg/d.y;vec2 m=vec2((d.x*(t+s)-(${X0.toFixed(2)}))/${SP.toFixed(2)},(-d.z*s-${GF.toFixed(2)})/${FL.toFixed(2)});g=(glow(vec2(m.x,.6))*1.4+glow(vec2(m.x-.8,1.8))+glow(vec2(m.x+.8,3.))+glow(vec2(m.x,5.)))*.25*1.5;}
  else if(c.y<0.)g=(glow(vec2(c.x-1.,.5))+glow(vec2(c.x+1.,.5)))*.5;
  else g=glow(c);
  float on=smoothstep(.60,.90,min(C.r,min(C.g,C.b)));vec4 f=texture2D(uF,(floor(c)+.5)/vec2(COLS,ROWS));if(c.y<0.||c.y>=ROWS||c.x<0.||c.x>=COLS)f=vec4(0.);
  vec3 o=1.-(1.-A)*(1.-min(C*(1.-on)*g*1.35,vec3(.92)));
  float seen=dot(A,vec3(.3,.55,.15));vec2 in_=fract(c);
  vec2 w_=vec2((in_.x-.5)*2.7,(in_.y-.137)/.746);float lamp=exp(-1.5*dot(vec2(w_.x*.72,(w_.y-.80)*1.15),vec2(w_.x*.72,(w_.y-.80)*1.15))),fold=.965+.035*sin((in_.x+h1(floor(c)))*46.)*step(.45,h1(floor(c)+7.));vec3 lit=f.rgb*(.66+.44*lamp+.30*seen)*fold+vec3(1.,.93,.80)*dot(f.rgb,vec3(.33))*lamp*.085+A*.05;o=mix(o,lit,on*f.a); // a lamp near the ceiling, and curtains
  o+=g*.050*(1.-on*f.a)*(c.y>ROWS-.6?exp(-(c.y-ROWS+.6)*.55):1.);
  float sky=smoothstep(.02,.0,dot(C,vec3(1.)))*step(0.,c.y);o+=uAir*(.050*exp(-3.2*length((p-vec2(.5,.45))*vec2(uAsp*1.1,1.)))+.012);
  vec2 e=(p-uRec.xy)*vec2(uAsp,1.);float r=length(e)/uRec.z;o+=vec3(1.,.10,.06)*(uHit*(.55*exp(-pow(abs(r-1.),1.)*2.6)+.22*exp(-r*.55)));
  e=(p-uMast.xy)*vec2(uAsp,1.);r=length(e);o+=vec3(1.,.09,.05)*uMast.z*(.9*exp(-r*620.)+.16*exp(-r*90.));
  if(uSnow>0.){vec2 w=v*vec2(uView.z*uAsp,uView.w)*3.;float k=flakes(w*3.1,1.,1.05)*.85+flakes(w*5.6,2.,1.45)*.6+flakes(w*10.,3.,1.9)*.40;o+=k*uSnow*(vec3(.30,.35,.44)+uAir*.9);}
  o*=side*uDim;o+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018;float al=1.;
  if(uCut>.5){vec2 k=wall(d,-.70);float z=k.y*${FL.toFixed(2)}+${GF.toFixed(2)};al=smoothstep(9.94,9.98,k.x)*smoothstep(17.06,17.02,k.x)*smoothstep(73.65,73.40,z);o=mix(o,vec3(.105,.170,.300),.20+.16*smoothstep(12.,0.,c.y))*al;}
  gl_FragColor=vec4(o,al);}`;
self.Building = function (cv, pic) { // pic: {a, b, c, cam}: the dark street, the light of the rooms, every window lit, and which of the two views
  const K = CAMS[pic.cam], TAN = K.tan, SIN = Math.sin(K.pit * Math.PI / 180), COS = Math.cos(K.pit * Math.PI / 180);
  const o = { preserveDrawingBuffer: false, antialias: false, alpha: true, powerPreference: 'high-performance' }, gl = cv.getContext('webgl2', o) || cv.getContext('webgl', o), two = gl && 'texStorage2D' in gl;
  const F = new Uint8Array(COLS * ROWS * 4), G = new Uint8Array(COLS * ROWS * 4), glow = new Float32Array(COLS * ROWS * 3); let W = 2, H = 2, view = null, U = null, flat = null;
  const api = { COLS, ROWS, MID, floors, asp: K.asp, gl: !!gl, lost: () => gl && gl.isContextLost() };
  if (gl) {
    const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); return h }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS(TAN, SIN, COS, K.sh))); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    U = {}; for (const n of ['uA', 'uB', 'uC', 'uF', 'uG', 'uView', 'uRec', 'uMast', 'uAir', 'uAsp', 'uRooms', 'uT', 'uSnow', 'uHit', 'uDim', 'uCut']) U[n] = gl.getUniformLocation(pr, n);
    const tex = (u, min, mag) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x) }, M = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    [pic.a, pic.b, pic.c].forEach((im, u) => { tex(u, two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR); let s = im; if (Math.max(im.naturalWidth, im.naturalHeight) > M) { const k = M / Math.max(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); s = c } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s); if (two) gl.generateMipmap(gl.TEXTURE_2D) });
    tex(3, gl.NEAREST, gl.NEAREST); tex(4, gl.LINEAR, gl.LINEAR); ['uA', 'uB', 'uC', 'uF', 'uG'].forEach((n, i) => gl.uniform1i(U[n], i)); gl.uniform1f(U.uAsp, K.asp);
  } else flat = cv.getContext('2d');
  // a place in the world, to a place in the picture (0 to 1)
  const see = (x, y, z) => { const D = (y - CY) * COS + (z - CZ) * SIN, h = -(y - CY) * SIN + (z - CZ) * COS; return [.5 + x / D / (2 * K.asp * TAN), .5 - h / D / (2 * TAN) + K.sh] };
  api.see = see; api.cell = (c, r) => { const x = X0 + (c + .5) * SP, y = c > 9 && c < 17 ? 0 : YS, z = GF + r * FL; return [see(x - .85, y, z + .46), see(x + .85, y, z + .46), see(x + .85, y, z + 2.96), see(x - .85, y, z + 2.96)] };
  api.fit = (w, h, zoom = 1, fx = .5, fy = .5) => { // which part of the picture is on the screen
    const [pw, ph] = Building.frame(pic.cam, w, h), vw = w / pw, vh = h / ph, x = (1 - vw) / 2, y = (1 - vh) * .40; return [x + (fx - x) * (1 - 1 / zoom), y + (fy - y) * (1 - 1 / zoom), vw / zoom, vh / zoom];
  };
  api.size = scale => { const w = Math.max(2, Math.round(cv.clientWidth * scale)), h = Math.max(2, Math.round(cv.clientHeight * scale)); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h } };
  api.toScreen = (p, w, h) => { const v = api.fit(w, h); return [(p[0] - v[0]) / v[2] * w, (p[1] - v[1]) / v[3] * h] };
  api.cellAt = (sx, sy, w, h, zoom) => { // which window is under a finger
    const v = view || api.fit(w, h), p = [v[0] + sx / w * v[2], v[1] + sy / h * v[3]], nx = (p[0] * 2 - 1) * K.asp * TAN, ny = (1 - p[1] * 2 + 2 * K.sh) * TAN, d = [nx, COS - ny * SIN, SIN + ny * COS], at = y => { const t = (y - CY) / d[1]; return [(d[0] * t - X0) / SP, (CZ + d[2] * t - GF) / FL] }; let c = at(0); if (c[0] < 10 || c[0] >= 17) c = at(YS); return [c[0], c[1], p[0], p[1]];
  };
  const rec = see(7.06, -.1, 4.5), rr = see(7.76, -.1, 4.5), mast = see(4.3, 1.2, 73.45 + 11.65);
  api.draw = (L, s) => { // L: {col, on} for every window; s: {rooms, t, snow, hit, zoom, fx, fy, dim}
    const n = COLS * ROWS; let ar = 0, ag = 0, ab = 0;
    for (let i = 0; i < n; i++) { const a = L.on[i], j = i * 4, k = i * 3; F[j] = L.col[k]; F[j + 1] = L.col[k + 1]; F[j + 2] = L.col[k + 2]; F[j + 3] = a * 255; ar += L.col[k] * a; ag += L.col[k + 1] * a; ab += L.col[k + 2] * a }
    view = s.view || api.fit(cv.clientWidth || W, cv.clientHeight || H, s.zoom, s.fx, s.fy);
    if (!gl) return paint2d(L, s);
    if (gl.isContextLost()) return;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { let R = 0, g = 0, b = 0, w = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const cc = c + x, rr_ = r + y; if (cc < 0 || rr_ < 0 || cc >= COLS || rr_ >= ROWS) continue; const q = (x ? 1 : 2) * (y ? 1 : 2) * (x || y ? 1 : 2), i = rr_ * COLS + cc, a = L.on[i] * q; R += L.col[i * 3] * a; g += L.col[i * 3 + 1] * a; b += L.col[i * 3 + 2] * a; w += q } const j = (r * COLS + c) * 4; G[j] = R / w; G[j + 1] = g / w; G[j + 2] = b / w; G[j + 3] = Math.min(255, L.room[r * COLS + c] * (L.bright[r * COLS + c] || 1) * 127.5) }
    gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, F); gl.activeTexture(gl.TEXTURE4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, G);
    gl.uniform4f(U.uView, ...view); gl.uniform4f(U.uRec, rec[0], rec[1], (rr[0] - rec[0]) * K.asp, 0); gl.uniform3f(U.uMast, mast[0], mast[1], (s.t % 2.4) < 1.1 ? 1 : .12); gl.uniform3f(U.uAir, ar / n / 255, ag / n / 255, ab / n / 255);
    gl.uniform1f(U.uRooms, s.rooms); gl.uniform1f(U.uT, s.t % 900); gl.uniform1f(U.uSnow, s.snow); gl.uniform1f(U.uHit, s.hit); gl.uniform1f(U.uDim, s.dim ?? 1); gl.uniform1f(U.uCut, s.cut || 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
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
  dark: () => -1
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
  st.palette = name => { pal = (Array.isArray(name) ? name : PAL[name] || PAL.vogue).map(rgb) }; st.PAL = PAL;
  st.home = list => { keep.fill(0); bright.fill(0); for (const [c, r, b] of list) if (b) bright[r * COLS + c] = b; else keep[r * COLS + c] = 1 }; // the windows with a piece behind them
  st.touch = (c, r, k = 1) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const cc = Math.floor(c) + x, rr = Math.floor(r) + y; if (rr < 0 || rr >= floors(cc)) continue; const d = Math.hypot(cc + .5 - c, rr + .5 - r); if (d < .95) { const i = rr * COLS + cc; if (paint_[i] < .2) hue[i] = Math.floor(life * 5) % 3; paint_[i] = Math.max(paint_[i], Math.min(1.6, (.95 - d) / .35 * 1.6 * k)) } } };
  /* h: what the song is doing now {on, t, beat, u, bar, k, v, L, M, H, since, hit, dark, drop, seed, word} */
  st.step = (h, dt, calm) => {
    const up = 1 - Math.exp(-dt * 40), dn = 1 - Math.exp(-dt * 16); life += dt; st.rooms += ((h.on ? 0 : 1) - st.rooms) * Math.min(1, dt * (h.on ? 3.2 : 1.4));
    if (h.on !== was) { was = h.on; for (let i = 0; i < n; i++) wait[i] = h.on ? .05 + .85 * Math.random() : .4 + 6 * Math.random() }
    let name = 'dark'; const q = { b: h.beat, k: h.k, u: h.u, n: h.bar, v: h.v, L: h.L, M: h.M, H: h.H, word: null };
    if (h.on && !h.dark) { const s = h.seed | 0, m = h.sect | 0; name = h.v > 2 ? (h.first ? 'mosaic' : FULL[mod(m + (m ? s : 0), FULL.length)]) : h.v > 1 ? SOME[mod(m + s, SOME.length)] : h.v > 0 ? FEW[mod(m + s, FEW.length)] : 'worms'; if (h.word) { name = 'word'; q.word = word(h.word) } if (calm) { q.b = h.bar; q.k = mod(h.bar, 4); q.u = 0 } }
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
