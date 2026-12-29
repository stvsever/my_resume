// Background: one brain that follows the page. It sits behind the portrait, becomes the project map and ends as an information network.
// Plain WebGL, drawn by the graphics card.
// Regions follow the Schaefer 2018 atlas (100 parcels), colours the seven functional networks of Yeo 2011.
const P = [0,-0.208,-0.12,-0.272,0,-0.208,-0.0933,-0.608,0,-0.144,-0.04,-0.48,0,-0.208,-0.0267,-0.768,0,-0.048,-0.0133,-0.736,0,-0.096,0.04,-0.528,0,-0.384,0.0667,-0.56,0,-0.208,0.1333,-0.704,0,-0.048,0.1733,-0.656,1,-0.432,0.0533,-0.176,1,-0.288,0.1067,-0.176,1,-0.432,0.0933,-0.096,1,-0.432,0.2267,-0.064,1,-0.32,0.3867,-0.176,1,-0.048,0.4667,-0.224,2,-0.368,-0.08,-0.464,2,-0.464,0.2533,-0.192,2,-0.192,0.3333,-0.544,2,-0.336,0.32,-0.272,2,-0.048,0.3733,-0.48,2,-0.176,0.44,-0.4,2,-0.384,0.1867,0.048,2,-0.208,0.4,-0.032,3,-0.464,0.2,-0.304,3,-0.336,-0.04,-0.016,3,-0.304,0.04,0.096,3,-0.24,0.2,0.352,3,-0.048,0.2267,0.16,3,-0.096,0.3067,-0.272,3,-0.048,0.4133,0.032,4,-0.112,-0.1333,0.256,4,-0.256,-0.2533,0.016,4,-0.464,-0.1467,-0.256,5,-0.304,0.3067,-0.416,5,-0.352,0.1333,0.256,5,-0.08,0.2533,-0.592,5,-0.032,0.2267,-0.208,6,-0.448,-0.1333,-0.032,6,-0.464,-0.0133,-0.256,6,-0.464,0.08,-0.4,6,-0.384,0.24,-0.512,6,-0.272,-0.0667,0.176,6,-0.368,-0.0267,0.272,6,-0.048,0,0.368,6,-0.192,-0.0133,0.48,6,-0.064,0.28,0.384,6,-0.32,0.32,0.112,6,-0.208,0.3467,0.16,6,-0.096,0.08,-0.448,6,-0.048,0.2267,-0.416,0,0.256,-0.1467,-0.256,0,0.224,-0.08,-0.528,0,0.4,-0.0667,-0.48,0,0.176,-0.0267,-0.768,0,0.064,0.04,-0.608,0,0.144,0.04,-0.464,0,0.288,0.1067,-0.656,0,0.096,0.2,-0.688,1,0.416,0.04,-0.128,1,0.32,0.1067,-0.128,1,0.448,0.08,-0.032,1,0.464,0.2,-0.048,1,0.368,0.32,-0.096,1,0.32,0.4,-0.176,1,0.24,0.4267,-0.304,1,0.048,0.4667,-0.224,2,0.4,0.1067,-0.496,2,0.4,0.28,-0.192,2,0.304,0.3333,-0.368,2,0.208,0.3467,-0.528,2,0.112,0.44,-0.416,2,0.384,0.1733,0.08,2,0.224,0.4,-0.016,3,0.464,0.08,-0.336,3,0.48,0.1867,-0.208,3,0.32,0.0133,0.064,3,0.096,0.3067,-0.256,3,0.064,0.3467,0.048,4,0.096,-0.1333,0.272,4,0.304,-0.2533,0,5,0.464,0.2933,-0.304,5,0.368,0.3067,-0.496,5,0.24,-0.0133,0.464,5,0.368,0.1067,0.304,5,0.256,0.2,0.368,5,0.352,0.2933,0.128,5,0.048,0.2267,-0.224,5,0.048,0.2,0.224,5,0.08,0.28,-0.528,6,0.432,0.2,-0.4,6,0.496,-0.12,-0.192,6,0.4,-0.12,0.048,6,0.464,-0.0133,-0.208,6,0.288,-0.1067,0.208,6,0.4,0,0.224,6,0.048,0,0.384,6,0.096,0.2667,0.4,6,0.208,0.3333,0.192,6,0.096,0.0933,-0.432,6,0.048,0.2,-0.416];
const COL = [[0.56, 0.72, 0.85], [0.37, 0.69, 0.79], [0.39, 0.72, 0.6], [0.93, 0.56, 0.42], [0.86, 0.84, 0.71], [0.95, 0.65, 0.35], [0.88, 0.72, 0.31]];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SEEDS = 8;

const VERT = `
attribute vec3 a, b, n, c; attribute vec4 k;
uniform highp float t; uniform mediump float m, ang, dpr, line, tint, sel; uniform vec2 res; uniform vec4 view;
uniform vec4 seed[${SEEDS}]; uniform vec3 info[${SEEDS}];
varying vec3 vc; varying float va;
vec3 turn(vec3 p, float y, float x) {
  float s = sin(y), q = cos(y); p = vec3(p.x * q + p.z * s, p.y, -p.x * s + p.z * q);
  s = sin(x); q = cos(x); return vec3(p.x, p.y * q - p.z * s, p.y * s + p.z * q);
}
void main() {
  float mm = smoothstep(k.y * .4, .6 + k.y * .4, m);
  vec3 p = mix(a, b, mm);
  p += .012 * mm * vec3(sin(t * .5 + k.y * 40.), cos(t * .4 + k.y * 61.), sin(t * .3 + k.y * 23.));
  float act = 0.;
  for (int i = 0; i < ${SEEDS}; i++) {
    float age = t - seed[i].w; if (age < 0. || age > 5.) continue;
    float d = distance(p, seed[i].xyz), w = (d - age * mix(.42, .6, m)) / .085;
    float same = abs(info[i].y - k.z) < .5 ? 1. : .34;
    act += info[i].x * same * (exp(-w * w) * exp(-age * .75) + .8 * exp(-d * d / .012) * exp(-age * 2.2));
  }
  act = min(act, 1.3);
  vec3 q = turn(p, mix(ang, ang * .35, mm), mix(-.16, -.1, mm));
  float nz = turn(n, ang, -.16).z, s = 2.9 / (2.9 - q.z);
  float shade = mix(smoothstep(-.25, .75, nz) * .95 + .05, clamp(.62 + q.z * .55, .16, 1.), mm);
  vec2 px = view.xy + vec2(q.x, -q.y) * s * view.z;
  gl_Position = vec4(px.x / res.x * 2. - 1., 1. - px.y / res.y * 2., 0., 1.);
  float hit = sel < -.5 ? 0. : (abs(sel - k.z) < .5 ? 1. : -1.);
  float near = clamp(view.z / 560., .62, 1.15);
  gl_PointSize = max(1.3 * dpr, 1.5 * k.x * s * dpr * near * (1. + act * .9) * mix(1., 1.15, mm));
  vc = mix(vec3(.62, .74, .76), c, clamp(tint + act * .8 + hit * .8, 0., 1.)) * (1. + act * .5);
  float set = k.w < .5 ? 1. : (k.w < 1.5 ? pow(1. - mm, 2.) : mm * mm);
  va = view.w * shade * set * (1. + (hit > 0. ? .7 : hit * .3)) * (line > .5 ? .13 + act * .4 : .7 + act * .5);
}`;
const FRAG = `
precision mediump float; varying vec3 vc; varying float va; uniform mediump float line;
void main() { float e = line > .5 ? 1. : smoothstep(.5, .22, length(gl_PointCoord - .5)); gl_FragColor = vec4(vc, 1.) * va * e; }`;

function rng(s) { return () => ((s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s)), ((s ^ s >>> 14) >>> 0) / 4294967296); }

// Points on the folds of the cortex, the temporal lobes and the cerebellum
function brain(count, r) {
  const parts = [];
  for (const h of [-1, 1]) parts.push({ c: [h * .235, .07, -.13], r: [.232, .40, .66], w: .37 }, { c: [h * .315, -.20, -.02], r: [.145, .155, .38], w: .09 });
  parts.push({ c: [0, -.30, -.52], r: [.36, .155, .21], w: .08, cer: true });
  const out = [], inside = (p, q) => q.c.reduce((s, v, i) => s + ((p[i] - v) / q.r[i]) ** 2, 0) < .97;
  let guard = 0;
  while (out.length < count && guard++ < count * 60) {
    let u = r() * .999, part = parts[0]; for (const q of parts) { if (u < q.w) { part = q; break; } u -= q.w; }
    const z = r() * 2 - 1, f = r() * 6.2832, s = Math.sqrt(1 - z * z), d = [s * Math.cos(f), z, s * Math.sin(f)];
    let p = part.c.map((v, i) => v + d[i] * part.r[i]);
    const [x, y, w] = p;
    const fold = part.cer ? Math.sin(y * 105) : Math.sin(13 * x + 9 * Math.sin(7.5 * w + 2.2 * y) + 3.4 * Math.sin(11 * y - 4 * x)) * .6 + Math.sin(19 * y + 6 * Math.sin(8 * w - 3 * x)) * .5;
    if (Math.abs(fold) < .34 + r() * .3) continue;                    // leave the grooves dark
    if (y < -.20 && !part.cer && part.w > .2) continue;               // flat underside
    if (parts.some(q => q !== part && inside(p, q))) continue;
    const lift = 1 + .018 * Math.abs(fold); p = p.map((v, i) => part.c[i] + (v - part.c[i]) * lift);
    const nn = d.map((v, i) => v / part.r[i]), l = Math.hypot(...nn);
    let best = 9, net = 6; for (let i = 0; i < P.length; i += 4) { const e = (p[0] - P[i + 1]) ** 2 + (p[1] - P[i + 2]) ** 2 + (p[2] - P[i + 3]) ** 2; if (e < best) { best = e; net = P[i]; } }
    out.push({ a: p, n: nn.map(v => v / l), net });
  }
  return out;
}

// The same points as communities in a network
function communities(pts, r) {
  const g = () => (r() + r() + r() + r() - 2) * .9;
  const hubs = [[-1.42, .42, -.1], [-.62, -.5, .3], [.58, .56, .1], [1.45, -.34, -.2], [-.5, .38, -.4], [.42, -.34, .35], [1.12, .3, .3]];
  const sub = hubs.map(h => Array.from({ length: 7 }, () => [h[0] + g() * .62, h[1] + g() * .40, h[2] + g() * .5]));
  for (const p of pts) { const s = sub[p.net][r() * 7 | 0], far = r() < .14 ? 3.2 : 1; p.b = s.map((v, i) => v + g() * [.17, .13, .17][i] * far); }
}

function links(pts, key, reach, max, r) {
  const cell = new Map(), id = p => p.map(v => Math.floor(v / reach)).join(), out = [];
  pts.forEach((p, i) => { const h = id(p[key]); cell.has(h) ? cell.get(h).push(i) : cell.set(h, [i]); });
  pts.forEach((p, i) => {
    if (r() < .35) return;
    const near = []; const [x, y, z] = p[key].map(v => Math.floor(v / reach));
    for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) for (const j of cell.get([x + dx, y + dy, z + dz].join()) || []) {
      if (j <= i) continue; const q = pts[j][key], e = (p[key][0] - q[0]) ** 2 + (p[key][1] - q[1]) ** 2 + (p[key][2] - q[2]) ** 2; if (e < reach * reach) near.push([e, j]);
    }
    near.sort((u, v) => u[0] - v[0]).slice(0, max).forEach(v => out.push(i, v[1]));
  });
  return out;
}

// pose() is asked for every frame: { x, y, r } in pixels, dim 0 to 1, m 0 (brain) to 1 (network), sel network or -1
export function field(canvas, pose, after = () => {}) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
  const U = n => gl.getUniformLocation(prog, n), u = Object.fromEntries(['t', 'm', 'ang', 'dpr', 'line', 'tint', 'sel', 'res', 'view', 'seed', 'info'].map(n => [n, U(n)]));

  const r = rng(20261229), small = innerWidth < 760, pts = brain(small ? 5000 : 10500, r); communities(pts, r);
  pts.forEach(p => { p.s = 1.25 + r() * 1.5; p.f = r(); });
  const row = (p, set) => [...p.a, ...p.b, ...p.n, ...COL[p.net], p.s, p.f, p.net, set];
  const eb = links(pts, 'a', .055, 2, r), en = links(pts, 'b', .1, 1, r);
  for (let i = 0; i < 150; i++) en.push(r() * pts.length | 0, r() * pts.length | 0);
  const data = new Float32Array([pts.map(p => row(p, 0)), eb.map(i => row(pts[i], 1)), en.map(i => row(pts[i], 2))].flat(2));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  let o = 0; for (const [n, z] of [['a', 3], ['b', 3], ['n', 3], ['c', 3], ['k', 4]]) { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 64, o); o += z * 4; }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);

  const seeds = new Float32Array(SEEDS * 4).fill(-99), info = new Float32Array(SEEDS * 3), TILT = -.16;
  let next = 0, W = 0, H = 0, dpr = 1, dim = 0, sel = -1, drift = 0, DRIFT = 0, turned = 0, auto = .6, last = 0, on = false, time = 0, p = pose(), ang = 0, old = '';
  const size = () => { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, W < 760 ? 2 : 1.6); canvas.width = W * dpr; canvas.height = H * dpr; gl.viewport(0, 0, canvas.width, canvas.height); };
  const turn = ([x, y, z], a) => { const s = Math.sin(a), c = Math.cos(a), u = x * c + z * s, v = -x * s + z * c, S = Math.sin(TILT), C = Math.cos(TILT); return [u, y * C - v * S, y * S + v * C]; };
  // one spot per network, in the middle of its largest visible patch, away from the others
  const taken = [], spots = COL.map((_, n) => {
    const own = pts.filter(q => q.net === n && turn(q.n, -1.02)[2] > .5).filter((_, i, l) => i % Math.ceil(l.length / 160) === 0); let best = own[0], score = -1;
    for (const q of own) { let s = 0; for (const o of own) s += Math.exp(-((q.a[0] - o.a[0]) ** 2 + (q.a[1] - o.a[1]) ** 2 + (q.a[2] - o.a[2]) ** 2) / .02); const v = turn(q.a, -1.02); for (const o of taken) { const w = turn(o.a, -1.02); if (Math.hypot(v[0] - w[0], v[1] - w[1]) < .27) s *= .02; } if (s > score) { score = s; best = q; } }
    taken.push(best); return best;
  });
  function wave(net = null, power = 1) {
    let q = net == null ? pts[Math.random() * pts.length | 0] : spots[net]; if (p.m > .5 && net != null) q = pts.find(o => o.net === net);
    seeds.set([...(p.m > .5 ? q.b : q.a), time], next * 4); info.set([power, q.net, 0], next * 3); next = (next + 1) % SEEDS;
  }
  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += dt; p = pose();
    const e = still ? 1 : 1 - Math.exp(-dt * 5); dim += (p.dim - dim) * e; drift += (DRIFT - drift) * e; sel = p.sel;
    if (!still && time > auto) { wave(null, .95); auto = time + 1.1 + Math.random() * 1.3; }
    ang = -1.02 + Math.sin(time * .13) * (.42 - .2 * p.dock) + drift * .3 * (1 - p.dock) + turned;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (p.y + p.r > 0 && p.y - p.r < H) {
      gl.uniform1f(u.t, time); gl.uniform1f(u.m, p.m); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.tint, .62); gl.uniform1f(u.sel, sel); gl.uniform1f(u.ang, ang);
      gl.uniform2f(u.res, W, H); gl.uniform4f(u.view, p.x, p.y, p.r, dim); gl.uniform4fv(u.seed, seeds); gl.uniform3fv(u.info, info);
      gl.uniform1f(u.line, 1); gl.drawArrays(gl.LINES, pts.length, eb.length + en.length);
      gl.uniform1f(u.line, 0); gl.drawArrays(gl.POINTS, 0, pts.length);
    }
    after(spots.map(q => { const [x, y, z] = turn(q.a, ang), s = 2.9 / (2.9 - z); return [p.x + x * s * p.r, p.y - y * s * p.r, turn(q.n, ang)[2]]; }));
  }
  let skip = 0, raf = 0;
  const loop = now => { if (!on) return; raf = requestAnimationFrame(loop); const k = pose(), id = `${k.x | 0} ${k.y | 0} ${k.r | 0}`, same = id === old; old = id; if (same && k.dim < .5 && (skip ^= 1)) return; draw(now); };
  const start = () => { if (still) draw(performance.now()); else if (!on) { on = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } };
  size(); addEventListener('resize', () => { size(); if (still) draw(0); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) on = false; else start(); });
  if (still) addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true });
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', v => { DRIFT = v.clientX / W - .5; }, { passive: true });
  start();
  return { wave, turn(d) { turned += d; if (still) draw(0); }, redraw() { if (still) draw(0); } };
}
