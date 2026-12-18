/* Skin House India — living 3D background (source). Built to /public/assets/gl.<hash>.js by src/build-pages.mjs.
 *
 * Dependency-free WebGL 1 scene, lazy-loaded by site.js after first paint:
 *   1. aurora background (deep navy / midnight-teal gradient with slow aqua + rose light)
 *   2. flowing silk light ribbons: noise-twisted strips with additive glow, anisotropic sheen and fresnel edges
 *   3. floating bokeh particles with a depth-of-field falloff
 * Reacts to pointer (wave ripple + parallax tilt), scroll (unfurl, drift, hue shift, camera dolly) and pauses when the tab is hidden.
 * With prefers-reduced-motion it renders a single static frame (a "poster") and stops.
 */

const SIMPLEX = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

/* Brand palette: logo aqua/mint, rose, warm gold (from the original site). */
const PALETTE = `
vec3 irid(float t){
  t=fract(t);
  vec3 A=vec3(.56,1.,.88);   // #a8ffe8 aqua
  vec3 R=vec3(.95,.47,.67);  // rose
  vec3 G=vec3(1.,.76,.42);   // gold
  if(t<.3333) return mix(A,R,smoothstep(0.,.3333,t));
  if(t<.6666) return mix(R,G,smoothstep(.3333,.6666,t));
  return mix(G,A,smoothstep(.6666,1.,t));
}`;

const BG_VS = `attribute vec2 position;varying vec2 vUv;void main(){vUv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const BG_FS = `precision mediump float;
uniform vec2 uRes;uniform float uTime;uniform float uScroll;uniform float uHue;uniform vec4 uCalm;uniform float uCalmK;
varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}
void main(){
  vec2 uv=vUv;float y=1.-uv.y;
  vec3 c=mix(vec3(.016,.067,.110),vec3(.027,.114,.180),smoothstep(0.,.32,y));   // #04111c -> #071d2e
  c=mix(c,vec3(.043,.184,.227),smoothstep(.3,.62,y));                          // #0b2f3a
  c=mix(c,vec3(.020,.059,.102),smoothstep(.6,1.,y));                            // #050f1a
  vec2 p=uv*vec2(uRes.x/uRes.y,1.)*1.35;
  float t=uTime*.035;
  float n=fbm(p+vec2(t,-t*.6+uScroll*.9));
  float n2=fbm(p*1.4+vec2(-t*.7,uScroll*.6)+3.1);
  vec3 aqua=vec3(.37,.66,.61),rose=vec3(.83,.47,.60),gold=vec3(.91,.76,.48);
  vec3 tintA=mix(aqua,rose,smoothstep(.35,.75,uHue));
  vec3 tintB=mix(rose,gold,smoothstep(.3,.9,uHue));
  c+=tintA*pow(n,3.2)*.30;
  c+=tintB*pow(n2,4.)*.20;
  float v=length((uv-.5)*vec2(1.1,1.));c*=1.-v*v*.9;
  vec2 cp=(uv-uCalm.xy)/uCalm.zw;c*=1.-uCalmK*.3*exp(-dot(cp,cp)*1.6); // soft dark vignette behind the headline
  c+=(hash(uv*uRes+uTime)-.5)*.012; // dithering against banding
  gl_FragColor=vec4(c,1.);
}`;

/* Silk light ribbons: a (u, v) strip grid bent along a noise-driven centre curve that sweeps from lower-left to
 * upper-right. Twist, undulation and the pointer ripple all happen in the vertex shader. */
const RIB_VS = `precision highp float;
attribute vec2 position; // x: along the ribbon (0..1), y: across (-1..1)
uniform mat4 uProj,uView,uModel;
uniform float uTime,uSeed,uWidth,uDrift,uRipple,uPow,uZ;
uniform vec3 uPath; // y at the left end, rise to the right end, half length
uniform vec2 uPtr;
varying vec3 vPos,vN,vT;varying vec2 vUv;
${SIMPLEX}
vec3 center(float q){
  float s=q*2.-1.;float t=uTime;
  float x=s*uPath.z+sin(uDrift*1.3+uSeed*6.)*.25;
  float y=uPath.x+uPath.y*pow(max(q,1e-4),uPow);
  y+=sin(s*2.6-t*.32+uSeed*12.)*.16+snoise(vec3(s*1.1+uSeed*7.,t*.06+uDrift,uSeed*3.))*.32;
  float z=uZ+snoise(vec3(s*.8-t*.05,uSeed*5.+uDrift*.5,t*.04))*.75;
  return vec3(x,y,z);
}
void main(){
  float q=position.x,v=position.y,t=uTime;
  vec3 c=center(q);
  vec3 T=normalize(center(q+.004)-c);
  vec3 N0=normalize(vec3(-T.y,T.x,0.));vec3 B=cross(T,N0);
  float d=length(c.xy-uPtr);
  float rip=sin(d*4.2-t*2.4)*exp(-d*d*.4)*uRipple;
  float th=uSeed*6.283+q*2.2+snoise(vec3(q*1.6-t*.045,uSeed*9.,t*.05+uDrift*.4))*1.7+rip*2.5;
  vec3 W=N0*cos(th)+B*sin(th);
  float w=uWidth*pow(sin(3.14159*q),.55)*(.75+.25*snoise(vec3(q*2.3,uSeed*4.,t*.05)));
  vec3 p=c+W*v*w;p.z+=rip*.6;p.y+=rip*.25;
  vec4 wp=uModel*vec4(p,1.);
  vPos=wp.xyz;vN=normalize((uModel*vec4(cross(T,W),0.)).xyz);vT=normalize((uModel*vec4(T,0.)).xyz);vUv=vec2(q,v);
  gl_Position=uProj*uView*wp;
}`;
const RIB_FS = `precision highp float;
uniform vec3 uCam;uniform float uHue,uHueOff,uInt,uTime,uCalmK;uniform vec2 uRes;uniform vec4 uCalm;
varying vec3 vPos,vN,vT;varying vec2 vUv;
${PALETTE}
void main(){
  vec3 N=normalize(vN);vec3 V=normalize(uCam-vPos);vec3 T=normalize(vT);
  float ndv=abs(dot(N,V));
  float fres=pow(1.-ndv,3.)*smoothstep(.02,.22,ndv);        // folds turning away catch the light (not the aliased edge-on sliver)
  float a=abs(vUv.y);float e=1.-a;
  float glow=e*e*(3.-2.*e);                                   // soft bloom-like falloff across the width
  float core=exp(-a*a*9.);
  float ends=smoothstep(0.,.16,vUv.x)*smoothstep(1.,.8,vUv.x);
  vec3 H=normalize(normalize(vec3(.35,.85,.45))+V);
  float th=dot(T,H);
  float sheen=pow(sqrt(max(1.-th*th,0.)),90.);               // anisotropic silk sheen along the length
  float spec=pow(abs(dot(N,H)),48.);                          // highlights on the folds
  float threads=.82+.18*sin(vUv.y*36.+vUv.x*9.+uTime*.2);
  vec3 col=irid(uHue+uHueOff+vUv.x*.22+vUv.y*.05+fres*.12);
  vec3 c=col*(glow*.16*threads+core*.1+fres*.5*glow)+mix(col,vec3(1.,.97,.93),.6)*(sheen*.35+spec*.45)*glow;
  vec2 sp=(gl_FragCoord.xy/uRes-uCalm.xy)/uCalm.zw;
  c*=ends*uInt*(1.-uCalmK*exp(-dot(sp,sp)*1.6));            // keep the headline area calm
  gl_FragColor=vec4(c,1.);
}`;

const PTS_VS = `precision mediump float;
attribute vec3 position;attribute vec3 aSeed;
uniform mat4 uProj,uView;uniform float uTime,uPR,uFocus,uScroll,uMax;
varying float vA,vSoft;varying vec3 vC;
${PALETTE}
void main(){
  vec3 p=position;
  p.y=mod(p.y+uTime*.035*(.3+aSeed.x)+uScroll*(1.2+aSeed.z*2.)+5.,10.)-5.;
  p.x+=sin(uTime*.18+aSeed.y*6.283)*.22;
  p.z+=cos(uTime*.15+aSeed.z*6.283)*.18;
  vec4 mv=uView*vec4(p,1.);
  float depth=max(-mv.z,.1);
  float coc=abs(depth-uFocus);
  vSoft=clamp(coc*.42,0.,1.);
  float size=(1.6+aSeed.x*4.2)*(1.+coc*1.35);
  gl_PointSize=min(size*uPR*(7./depth),uMax);
  vA=(.25+.75*aSeed.x)/(1.+coc*coc*.55);
  vC=irid(aSeed.y*.999);
  gl_Position=uProj*mv;
}`;
const PTS_FS = `precision mediump float;
uniform float uIntensity;varying float vA,vSoft;varying vec3 vC;
void main(){
  float d=length(gl_PointCoord-.5);
  if(d>.5)discard;
  float disc=1.-smoothstep(mix(.06,.36,vSoft),.5,d);
  float core=exp(-d*d*38.)*(1.-vSoft);
  float a=(disc*mix(1.,.45,vSoft)+core)*vA*uIntensity;
  gl_FragColor=vec4(vC*a,1.);
}`;

/* ---------- tiny mat4 helpers (column-major) ---------- */
const perspective = (fovy, aspect, near, far) => {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
};
const lookAt = (e, c) => {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
  let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = zz, xy = 0, xz = -zx; // cross(up=(0,1,0), z)
  l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
};
const model = (tx, ty, tz, rx, ry, s) => {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
  // R = Ry * Rx, then scale, then translate
  return new Float32Array([
    cy * s, 0, -sy * s, 0,
    sy * sx * s, cx * s, cy * sx * s, 0,
    sy * cx * s, -sx * s, cy * cx * s, 0,
    tx, ty, tz, 1,
  ]);
};

/* ---------- ribbon strip grid ---------- */
const strip = (segs, across) => {
  const pos = new Float32Array((segs + 1) * (across + 1) * 2), idx = new Uint16Array(segs * across * 6);
  let k = 0, j = 0;
  for (let i = 0; i <= segs; i++) for (let a = 0; a <= across; a++) { pos[k++] = i / segs; pos[k++] = (a / across) * 2 - 1; }
  for (let i = 0; i < segs; i++) for (let a = 0; a < across; a++) {
    const p = i * (across + 1) + a, n = p + across + 1;
    idx.set([p, n, p + 1, p + 1, n, n + 1], j); j += 6;
  }
  return { pos, idx };
};

/* Per-ribbon variation: seed, offset of the left end, rise multiplier, depth, width, hue offset. */
const RIBBONS = [
  { seed: 0.13, y: 0, r: 1, z: 0, w: 0.55, h: 0 },
  { seed: 0.41, y: 0.38, r: 0.9, z: -1.1, w: 0.42, h: 0.1 },
  { seed: 0.67, y: -0.32, r: 1.08, z: 0.6, w: 0.3, h: 0.22 },
  { seed: 0.89, y: 0.72, r: 0.84, z: -2, w: 0.62, h: 0.34 },
];

export function start(canvas, { reduced = false } = {}) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: true, powerPreference: "high-performance", preserveDrawingBuffer: reduced });
  if (!gl) return null;

  const coarse = matchMedia("(pointer: coarse)").matches;
  const mobile = coarse || innerWidth < 768;
  const scene = document.body.dataset.scene || "hero";
  // Phones: render at up to 2x so the ribbons stay crisp on high-density screens (1x looked soft/blurry).
  let dprCap = mobile ? 2 : 1.5;

  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    // Fixed attribute slots so programs never inherit a stale, shorter buffer from each other.
    gl.bindAttribLocation(p, 0, "position");
    gl.bindAttribLocation(p, 1, "aSeed");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  };
  const buffer = (data, target = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
  const attrib = (prog, name, buf, size) => {
    const loc = gl.getAttribLocation(prog.p, name);
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };

  let bg, rib, pts;
  try {
    bg = compile(BG_VS, BG_FS);
    rib = compile(RIB_VS, RIB_FS);
    pts = compile(PTS_VS, PTS_FS);
  } catch (err) {
    console.warn("[gl] shader error", err);
    return null;
  }

  const quad = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const grid = strip(mobile ? 96 : 200, mobile ? 6 : 12);
  const ribPos = buffer(grid.pos);
  const ribIdx = buffer(grid.idx, gl.ELEMENT_ARRAY_BUFFER);
  const ribbons = mobile ? RIBBONS.slice(0, 3) : RIBBONS;

  const COUNT = mobile ? 180 : 480;
  const pp = new Float32Array(COUNT * 3), ps = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    pp[i * 3] = (Math.random() - 0.5) * 14;
    pp[i * 3 + 1] = (Math.random() - 0.5) * 10;
    pp[i * 3 + 2] = -6 + Math.random() * 9.5;
    ps[i * 3] = Math.pow(Math.random(), 2.2);
    ps[i * 3 + 1] = Math.random();
    ps[i * 3 + 2] = Math.random();
  }
  const ptsPos = buffer(pp), ptsSeed = buffer(ps);
  const maxPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64;

  /* ---------- state ---------- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, energy: 0 };
  let scrollY = window.scrollY, smoothScroll = scrollY, velocity = 0;
  let W = 0, H = 0, dpr = 1, aspect = 1, proj, halfH = 2, halfW = 3.5;
  const S = { hue: 0, rhue: 0, intensity: 1, rib: 1, camZ: 6, unfurl: 0, lift: 0, drift: 0, calmK: 0.6, ripple: 0.05, calm: [0.3, 0.5, 0.34, 0.3] };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const nw = Math.round(w * dpr), nh = Math.round(h * dpr);
    if (nw === W && Math.abs(nh - H) < 2) return;
    W = canvas.width = nw; H = canvas.height = nh;
    aspect = w / h;
    const fov = (aspect < 0.8 ? 48 : 36) * Math.PI / 180;
    proj = perspective(fov, aspect, 0.1, 60);
    halfH = 6 * Math.tan(fov / 2); halfW = halfH * aspect; // visible area at z = 0 from the resting camera
    gl.viewport(0, 0, W, H);
  };

  /**
   * Where the ribbons run for this page/viewport (world units), how bright they are, and the screen area
   * (uv centre + radius) kept calm behind the headline. Wide: text on the left, ribbons enter low-left and
   * rise behind the right side. Narrow: text sits low, ribbons sweep across the upper part of the screen.
   */
  const layout = () => {
    const narrow = aspect < 0.9;
    if (scene === "minimal") return narrow
      ? { y0: 0.95, rise: 2.2, pw: 1.3, a: 0.6, calm: [0.5, 0.42, 0.7, 0.36], k: 0.6 }
      : { y0: -2.5, rise: 4.7, pw: 2.2, a: 0.62, calm: [0.5, 0.5, 0.38, 0.34], k: 0.6 };
    const a = scene === "sub" ? 0.9 : 1;
    return narrow
      ? { y0: 0.6, rise: 2.5, pw: 1.3, a: a * 0.85, calm: [0.5, 0.28, 0.65, 0.3], k: 0.55 }
      : { y0: -2.7, rise: 5.3, pw: 2.3, a, calm: [0.3, 0.45, 0.36, 0.4], k: 0.6 };
  };

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (v) => v * v * (3 - 2 * v);

  const update = (time, dt) => {
    const k = 1 - Math.exp(-dt * 4);
    pointer.x = lerp(pointer.x, pointer.tx, 1 - Math.exp(-dt * 3));
    pointer.y = lerp(pointer.y, pointer.ty, 1 - Math.exp(-dt * 3));
    pointer.energy *= Math.exp(-dt * 1.4);
    const prev = smoothScroll;
    smoothScroll = lerp(smoothScroll, scrollY, 1 - Math.exp(-dt * 6));
    velocity = lerp(velocity, (smoothScroll - prev) / Math.max(dt, 0.001), 0.15);

    const vh = innerHeight;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    const heroP = smooth(clamp01(smoothScroll / (vh * 0.9)));
    const pageP = clamp01(smoothScroll / max);
    const L = (S.L = layout());

    // Hero -> living background: ribbons unfurl (stretch + widen), lift into the page, drift and dim.
    S.unfurl = lerp(S.unfurl, heroP + Math.min(Math.abs(velocity) / 9000, 0.18), 1 - Math.exp(-dt * 2.5));
    S.lift = lerp(S.lift, heroP * (aspect < 0.9 ? -0.9 : 0.7) + Math.sin(pageP * Math.PI * 2.2) * 0.3 * heroP, k);
    S.drift = lerp(S.drift, pageP * 1.8, k);
    S.rib = lerp(S.rib, L.a * lerp(1, 0.38, heroP), k);
    S.calmK = lerp(S.calmK, L.k * lerp(1, 0.35, heroP), k);
    S.calm = L.calm;
    S.intensity = lerp(S.intensity, lerp(1, 0.65, heroP), k);
    S.camZ = lerp(S.camZ, 6 + heroP * 1.0 + pageP * 0.6, k);
    S.hue = lerp(S.hue, pageP * 0.9, k);        // aurora background tint (unchanged)
    S.rhue = lerp(S.rhue, pageP * 0.62, k);     // ribbons: aqua -> rose -> gold through the sections
    S.ripple = Math.min(0.05 + pointer.energy * 0.32, 0.3);
    S.scrollN = smoothScroll / vh;

    const cam = [pointer.x * 0.45, pointer.y * 0.3 - heroP * 0.25, S.camZ];
    S.view = lookAt(cam, [0, -heroP * 0.15, 0]);
    S.cam = cam;
    S.model = model(0, 0, 0, pointer.y * 0.1 + Math.sin(time * 0.05) * 0.03, pointer.x * 0.14, 1); // slight parallax tilt
  };

  const draw = (time) => {
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(bg.p);
    attrib(bg, "position", quad, 2);
    gl.uniform2f(bg.u.uRes, W, H);
    gl.uniform1f(bg.u.uTime, time);
    gl.uniform1f(bg.u.uScroll, S.scrollN * 0.25);
    gl.uniform1f(bg.u.uHue, S.hue);
    gl.uniform4fv(bg.u.uCalm, S.calm);
    gl.uniform1f(bg.u.uCalmK, S.calmK);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Ribbons: additive light, double-sided, no depth.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(rib.p);
    attrib(rib, "position", ribPos, 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribIdx);
    const u = rib.u, L = S.L, stretch = 1 + S.unfurl * 0.3;
    gl.uniformMatrix4fv(u.uProj, false, proj);
    gl.uniformMatrix4fv(u.uView, false, S.view);
    gl.uniformMatrix4fv(u.uModel, false, S.model);
    gl.uniform3fv(u.uCam, S.cam);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uDrift, S.drift);
    gl.uniform1f(u.uRipple, S.ripple);
    gl.uniform2f(u.uPtr, pointer.x * halfW, pointer.y * halfH);
    gl.uniform1f(u.uPow, L.pw);
    gl.uniform1f(u.uHue, S.rhue);
    gl.uniform1f(u.uInt, S.rib * (mobile ? 0.9 : 1));
    gl.uniform2f(u.uRes, W, H);
    gl.uniform4fv(u.uCalm, S.calm);
    gl.uniform1f(u.uCalmK, S.calmK);
    for (const r of ribbons) {
      gl.uniform1f(u.uSeed, r.seed);
      gl.uniform1f(u.uZ, r.z);
      gl.uniform1f(u.uWidth, r.w * (1 + S.unfurl * 0.25));
      gl.uniform1f(u.uHueOff, r.h);
      gl.uniform3f(u.uPath, L.y0 + r.y + S.lift, L.rise * r.r, halfW * 1.3 * stretch);
      gl.drawElements(gl.TRIANGLES, grid.idx.length, gl.UNSIGNED_SHORT, 0);
    }

    // The out-of-focus bokeh particles read as blurry smudges on phones, so they are desktop-only.
    if (mobile) return;
    gl.useProgram(pts.p);
    attrib(pts, "position", ptsPos, 3);
    attrib(pts, "aSeed", ptsSeed, 3);
    gl.uniformMatrix4fv(pts.u.uProj, false, proj);
    gl.uniformMatrix4fv(pts.u.uView, false, S.view);
    gl.uniform1f(pts.u.uTime, time);
    gl.uniform1f(pts.u.uPR, dpr);
    gl.uniform1f(pts.u.uFocus, S.camZ);
    gl.uniform1f(pts.u.uScroll, S.scrollN * 0.35);
    gl.uniform1f(pts.u.uMax, Math.min(maxPoint, 90 * dpr));
    gl.uniform1f(pts.u.uIntensity, S.intensity * (mobile ? 0.8 : 1));
    gl.drawArrays(gl.POINTS, 0, COUNT);
    gl.disableVertexAttribArray(1); // aSeed is only used by the particles
  };

  /* ---------- loop ---------- */
  let raf = 0, last = 0, clock = 12, frames = 0, slowFrames = 0, odd = false, running = false;
  const ready = () => canvas.classList.add("is-ready");

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    // Below the hero the scene is ambient: render at ~30 fps on phones to save battery.
    const below = window.scrollY > innerHeight * 1.1;
    odd = !odd;
    if (below && mobile && odd) return;
    clock += dt;
    if (frames < 90) {
      frames++;
      if (dt > 0.028) slowFrames++;
      if (frames === 90 && slowFrames > 45 && dprCap > (mobile ? 1.25 : 0.75)) { dprCap = Math.max(mobile ? 1.25 : 0.75, dprCap * 0.7); W = 0; resize(); }
    }
    update(clock, below && mobile ? dt * 2 : dt);
    draw(clock);
    if (frames === 2) ready();
  };
  const play = () => { if (running || reduced) return; running = true; last = 0; raf = requestAnimationFrame(frame); };
  const pause = () => { running = false; cancelAnimationFrame(raf); };

  const renderStatic = () => { resize(); for (let i = 0; i < 40; i++) update(clock, 0.05); draw(clock); ready(); };

  resize();
  addEventListener("resize", () => { resize(); if (reduced) renderStatic(); }, { passive: true });
  addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });
  const onPointer = (e, kick) => {
    const tx = (e.clientX / innerWidth) * 2 - 1, ty = -((e.clientY / innerHeight) * 2 - 1);
    pointer.energy = Math.min(1, pointer.energy + kick + Math.hypot(tx - pointer.tx, ty - pointer.ty) * 1.5);
    pointer.tx = tx; pointer.ty = ty;
  };
  addEventListener("pointermove", (e) => onPointer(e, 0), { passive: true });
  addEventListener("pointerdown", (e) => onPointer(e, 0.35), { passive: true }); // touch: tap sends a ripple
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); pause(); canvas.classList.remove("is-ready"); });

  if (reduced) renderStatic();
  else if (!document.hidden) play();

  return { play, pause, setReduced(v) { reduced = v; if (v) { pause(); renderStatic(); } else play(); } };
}
