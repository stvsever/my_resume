/* Brain in the background: seven functional networks (Yeo 2011) on the Schaefer 100-parcel atlas.
   The shape is a real cortical surface: FreeSurfer's fsaverage5, simplified (assets/brain.bin).
   It is drawn as a faint shaded surface, and the nodes of the network lie on it.
   At rest the brain is grey. Activity starts in one network, travels through it and spreads to the
   networks it is connected to. Hovering or clicking wakes the nearest region.
   The simulation runs in JavaScript, the graphics card draws it (WebGL). */
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const BrainField = (() => {
  const canvas = document.getElementById("neural-field");
  const gl = canvas && canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;

  // one set of colours per theme; surface = tint and strength of the brain itself
  const THEMES = {
    dark: {
      grey: [164, 170, 184], surface: [150, 184, 255], strength: 1.3, lines: 1,
      nets: [[150, 78, 196], [78, 146, 214], [60, 196, 110], [206, 104, 240], [232, 212, 140], [240, 152, 64], [228, 84, 102]],
    },
    light: {
      grey: [92, 106, 138], surface: [44, 72, 140], strength: 1.12, lines: 1.35,
      nets: [[122, 42, 170], [24, 104, 186], [18, 142, 66], [168, 48, 208], [178, 138, 14], [212, 108, 8], [206, 38, 66]],
    },
  };
  let GREY = THEMES.dark.grey, COL = THEMES.dark.nets, skin = THEMES.dark;
  // Schaefer2018 100-parcel atlas, 7-network order, FSLMNI152 2mm centroid RAS coordinates.
  // Source: Thomas Yeo Lab / CBIG. RAS is normalised to renderer space: x right, y superior, z anterior.
  // Network ids: 0 Visual, 1 Somatomotor, 2 Dorsal attention, 3 Ventral attention / salience,
  // 4 Limbic, 5 Frontoparietal control, 6 Default mode.
  const PARCELS = [
    { net: 0, parcel: 0, x: -0.2080, y: -0.1200, z: -0.2720 },
    { net: 0, parcel: 1, x: -0.2080, y: -0.0933, z: -0.6080 },
    { net: 0, parcel: 2, x: -0.1440, y: -0.0400, z: -0.4800 },
    { net: 0, parcel: 3, x: -0.2080, y: -0.0267, z: -0.7680 },
    { net: 0, parcel: 4, x: -0.0480, y: -0.0133, z: -0.7360 },
    { net: 0, parcel: 5, x: -0.0960, y: 0.0400, z: -0.5280 },
    { net: 0, parcel: 6, x: -0.3840, y: 0.0667, z: -0.5600 },
    { net: 0, parcel: 7, x: -0.2080, y: 0.1333, z: -0.7040 },
    { net: 0, parcel: 8, x: -0.0480, y: 0.1733, z: -0.6560 },
    { net: 1, parcel: 9, x: -0.4320, y: 0.0533, z: -0.1760 },
    { net: 1, parcel: 10, x: -0.2880, y: 0.1067, z: -0.1760 },
    { net: 1, parcel: 11, x: -0.4320, y: 0.0933, z: -0.0960 },
    { net: 1, parcel: 12, x: -0.4320, y: 0.2267, z: -0.0640 },
    { net: 1, parcel: 13, x: -0.3200, y: 0.3867, z: -0.1760 },
    { net: 1, parcel: 14, x: -0.0480, y: 0.4667, z: -0.2240 },
    { net: 2, parcel: 15, x: -0.3680, y: -0.0800, z: -0.4640 },
    { net: 2, parcel: 16, x: -0.4640, y: 0.2533, z: -0.1920 },
    { net: 2, parcel: 17, x: -0.1920, y: 0.3333, z: -0.5440 },
    { net: 2, parcel: 18, x: -0.3360, y: 0.3200, z: -0.2720 },
    { net: 2, parcel: 19, x: -0.0480, y: 0.3733, z: -0.4800 },
    { net: 2, parcel: 20, x: -0.1760, y: 0.4400, z: -0.4000 },
    { net: 2, parcel: 21, x: -0.3840, y: 0.1867, z: 0.0480 },
    { net: 2, parcel: 22, x: -0.2080, y: 0.4000, z: -0.0320 },
    { net: 3, parcel: 23, x: -0.4640, y: 0.2000, z: -0.3040 },
    { net: 3, parcel: 24, x: -0.3360, y: -0.0400, z: -0.0160 },
    { net: 3, parcel: 25, x: -0.3040, y: 0.0400, z: 0.0960 },
    { net: 3, parcel: 26, x: -0.2400, y: 0.2000, z: 0.3520 },
    { net: 3, parcel: 27, x: -0.0480, y: 0.2267, z: 0.1600 },
    { net: 3, parcel: 28, x: -0.0960, y: 0.3067, z: -0.2720 },
    { net: 3, parcel: 29, x: -0.0480, y: 0.4133, z: 0.0320 },
    { net: 4, parcel: 30, x: -0.1120, y: -0.1333, z: 0.2560 },
    { net: 4, parcel: 31, x: -0.2560, y: -0.2533, z: 0.0160 },
    { net: 4, parcel: 32, x: -0.4640, y: -0.1467, z: -0.2560 },
    { net: 5, parcel: 33, x: -0.3040, y: 0.3067, z: -0.4160 },
    { net: 5, parcel: 34, x: -0.3520, y: 0.1333, z: 0.2560 },
    { net: 5, parcel: 35, x: -0.0800, y: 0.2533, z: -0.5920 },
    { net: 5, parcel: 36, x: -0.0320, y: 0.2267, z: -0.2080 },
    { net: 6, parcel: 37, x: -0.4480, y: -0.1333, z: -0.0320 },
    { net: 6, parcel: 38, x: -0.4640, y: -0.0133, z: -0.2560 },
    { net: 6, parcel: 39, x: -0.4640, y: 0.0800, z: -0.4000 },
    { net: 6, parcel: 40, x: -0.3840, y: 0.2400, z: -0.5120 },
    { net: 6, parcel: 41, x: -0.2720, y: -0.0667, z: 0.1760 },
    { net: 6, parcel: 42, x: -0.3680, y: -0.0267, z: 0.2720 },
    { net: 6, parcel: 43, x: -0.0480, y: 0.0000, z: 0.3680 },
    { net: 6, parcel: 44, x: -0.1920, y: -0.0133, z: 0.4800 },
    { net: 6, parcel: 45, x: -0.0640, y: 0.2800, z: 0.3840 },
    { net: 6, parcel: 46, x: -0.3200, y: 0.3200, z: 0.1120 },
    { net: 6, parcel: 47, x: -0.2080, y: 0.3467, z: 0.1600 },
    { net: 6, parcel: 48, x: -0.0960, y: 0.0800, z: -0.4480 },
    { net: 6, parcel: 49, x: -0.0480, y: 0.2267, z: -0.4160 },
    { net: 0, parcel: 50, x: 0.2560, y: -0.1467, z: -0.2560 },
    { net: 0, parcel: 51, x: 0.2240, y: -0.0800, z: -0.5280 },
    { net: 0, parcel: 52, x: 0.4000, y: -0.0667, z: -0.4800 },
    { net: 0, parcel: 53, x: 0.1760, y: -0.0267, z: -0.7680 },
    { net: 0, parcel: 54, x: 0.0640, y: 0.0400, z: -0.6080 },
    { net: 0, parcel: 55, x: 0.1440, y: 0.0400, z: -0.4640 },
    { net: 0, parcel: 56, x: 0.2880, y: 0.1067, z: -0.6560 },
    { net: 0, parcel: 57, x: 0.0960, y: 0.2000, z: -0.6880 },
    { net: 1, parcel: 58, x: 0.4160, y: 0.0400, z: -0.1280 },
    { net: 1, parcel: 59, x: 0.3200, y: 0.1067, z: -0.1280 },
    { net: 1, parcel: 60, x: 0.4480, y: 0.0800, z: -0.0320 },
    { net: 1, parcel: 61, x: 0.4640, y: 0.2000, z: -0.0480 },
    { net: 1, parcel: 62, x: 0.3680, y: 0.3200, z: -0.0960 },
    { net: 1, parcel: 63, x: 0.3200, y: 0.4000, z: -0.1760 },
    { net: 1, parcel: 64, x: 0.2400, y: 0.4267, z: -0.3040 },
    { net: 1, parcel: 65, x: 0.0480, y: 0.4667, z: -0.2240 },
    { net: 2, parcel: 66, x: 0.4000, y: 0.1067, z: -0.4960 },
    { net: 2, parcel: 67, x: 0.4000, y: 0.2800, z: -0.1920 },
    { net: 2, parcel: 68, x: 0.3040, y: 0.3333, z: -0.3680 },
    { net: 2, parcel: 69, x: 0.2080, y: 0.3467, z: -0.5280 },
    { net: 2, parcel: 70, x: 0.1120, y: 0.4400, z: -0.4160 },
    { net: 2, parcel: 71, x: 0.3840, y: 0.1733, z: 0.0800 },
    { net: 2, parcel: 72, x: 0.2240, y: 0.4000, z: -0.0160 },
    { net: 3, parcel: 73, x: 0.4640, y: 0.0800, z: -0.3360 },
    { net: 3, parcel: 74, x: 0.4800, y: 0.1867, z: -0.2080 },
    { net: 3, parcel: 75, x: 0.3200, y: 0.0133, z: 0.0640 },
    { net: 3, parcel: 76, x: 0.0960, y: 0.3067, z: -0.2560 },
    { net: 3, parcel: 77, x: 0.0640, y: 0.3467, z: 0.0480 },
    { net: 4, parcel: 78, x: 0.0960, y: -0.1333, z: 0.2720 },
    { net: 4, parcel: 79, x: 0.3040, y: -0.2533, z: 0.0000 },
    { net: 5, parcel: 80, x: 0.4640, y: 0.2933, z: -0.3040 },
    { net: 5, parcel: 81, x: 0.3680, y: 0.3067, z: -0.4960 },
    { net: 5, parcel: 82, x: 0.2400, y: -0.0133, z: 0.4640 },
    { net: 5, parcel: 83, x: 0.3680, y: 0.1067, z: 0.3040 },
    { net: 5, parcel: 84, x: 0.2560, y: 0.2000, z: 0.3680 },
    { net: 5, parcel: 85, x: 0.3520, y: 0.2933, z: 0.1280 },
    { net: 5, parcel: 86, x: 0.0480, y: 0.2267, z: -0.2240 },
    { net: 5, parcel: 87, x: 0.0480, y: 0.2000, z: 0.2240 },
    { net: 5, parcel: 88, x: 0.0800, y: 0.2800, z: -0.5280 },
    { net: 6, parcel: 89, x: 0.4320, y: 0.2000, z: -0.4000 },
    { net: 6, parcel: 90, x: 0.4960, y: -0.1200, z: -0.1920 },
    { net: 6, parcel: 91, x: 0.4000, y: -0.1200, z: 0.0480 },
    { net: 6, parcel: 92, x: 0.4640, y: -0.0133, z: -0.2080 },
    { net: 6, parcel: 93, x: 0.2880, y: -0.1067, z: 0.2080 },
    { net: 6, parcel: 94, x: 0.4000, y: 0.0000, z: 0.2240 },
    { net: 6, parcel: 95, x: 0.0480, y: 0.0000, z: 0.3840 },
    { net: 6, parcel: 96, x: 0.0960, y: 0.2667, z: 0.4000 },
    { net: 6, parcel: 97, x: 0.2080, y: 0.3333, z: 0.1920 },
    { net: 6, parcel: 98, x: 0.0960, y: 0.0933, z: -0.4320 },
    { net: 6, parcel: 99, x: 0.0480, y: 0.2000, z: -0.4160 },
  ];
  const W = [
    [1.0, .30, .42, .20, .12, .18, .12],
    [.30, 1.0, .38, .36, .15, .20, .14],
    [.42, .38, 1.0, .40, .14, .48, .12],
    [.20, .36, .40, 1.0, .22, .50, .20],
    [.12, .15, .14, .22, 1.0, .20, .34],
    [.18, .20, .48, .50, .20, 1.0, .52],
    [.12, .14, .12, .20, .34, .52, 1.0],
  ];
  const SPONT = [.08, .07, .11, .16, .08, .22, .36];
  const NET_GAIN = [.84, .78, .95, 1.04, .86, 1.22, 1.45];
  const NET_SPREAD = [.095, .09, .115, .12, .10, .15, .17];
  const REST_BIAS = [.0014, .0012, .0018, .0024, .0016, .0042, .0060];

  for (const p of PARCELS) p.y = -p.y; // from here on y points down, like the screen

  let mesh = null, W_ = 0, H = 0, dpr = 1, RAD = 320, cx = 0, cy = 0, builtFor = 0;
  let nodes = [], nodesByNet = [], nodesByParcel = [], edges = [], edgesByNet = [];
  let nodeFlashes = [], pending = [];
  let raf = 0, scrollY = 0, startTime = 0, last = 0, nextSpont = 0;
  let hoverRAF = false, hoverPoint = null, lastHoverAt = 0, lastHoverNode = -1, lastHoverX = 0, lastHoverY = 0;
  const netSeed = Array.from({ length: 7 }, () => []);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const tiltX = -0.30, tiltZ = 0.05, FOCAL = 2.85;

  function nodeCount() {
    const w = window.innerWidth;
    return w < 620 ? 940 : w < 980 ? 1700 : w < 1400 ? 3000 : 4200;
  }

  /* the surface: vertices, triangles and how deep each point lies in a fold */
  function readMesh(buffer) {
    const [nv, nf] = new Uint32Array(buffer, 0, 2);
    const raw = new Int16Array(buffer, 8, nv * 3), faces = new Uint16Array(buffer, 8 + nv * 6, nf * 3);
    const fold = new Int8Array(buffer, 8 + nv * 6 + nf * 6, nv);
    const v = new Float32Array(nv * 7), sum = new Float32Array(nf);
    for (let i = 0; i < nv; i++) {
      v[i * 7] = raw[i * 3] / 32000; v[i * 7 + 1] = -raw[i * 3 + 1] / 32000; v[i * 7 + 2] = raw[i * 3 + 2] / 32000;
      v[i * 7 + 6] = fold[i] / 80;
    }
    let total = 0;
    for (let f = 0; f < nf; f++) {
      const [a, b, c] = [faces[f * 3] * 7, faces[f * 3 + 1] * 7, faces[f * 3 + 2] * 7];
      const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2];
      const wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
      const nx = uz * wy - uy * wz, ny = ux * wz - uz * wx, nz = uy * wx - ux * wy; // outward, because y was flipped
      for (const k of [a, b, c]) { v[k + 3] += nx; v[k + 4] += ny; v[k + 5] += nz; }
      sum[f] = total += Math.hypot(nx, ny, nz);
    }
    for (let i = 0; i < nv; i++) {
      const k = i * 7 + 3, d = Math.hypot(v[k], v[k + 1], v[k + 2]) || 1;
      v[k] /= d; v[k + 1] /= d; v[k + 2] /= d;
    }
    return { v, faces, sum, total };
  }
  function pointOnSurface() {
    const { v, faces, sum, total } = mesh, target = Math.random() * total;
    let lo = 0, hi = sum.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (sum[mid] < target) lo = mid + 1; else hi = mid; }
    let p = Math.random(), q = Math.random();
    if (p + q > 1) { p = 1 - p; q = 1 - q; }
    const [a, b, c] = [faces[lo * 3] * 7, faces[lo * 3 + 1] * 7, faces[lo * 3 + 2] * 7];
    const at = (k) => v[a + k] * (1 - p - q) + v[b + k] * p + v[c + k] * q, depth = Math.random() * 0.022;
    const nx = at(3), ny = at(4), nz = at(5);
    return { x: at(0) - nx * depth, y: at(1) - ny * depth, z: at(2) - nz * depth, nx, ny, nz };
  }
  function assignParcel(x, y, z) {
    let best = Infinity, hit = PARCELS[PARCELS.length - 1];
    for (const p of PARCELS) {
      const d = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2;
      if (d < best) { best = d; hit = p; }
    }
    return hit;
  }

  function build() {
    const count = nodeCount(); builtFor = count;
    nodes = [];
    while (nodes.length < count) {
      const { x, y, z, nx, ny, nz } = pointOnSurface(), p = assignParcel(x, y, z);
      nodes.push({ id: nodes.length, x, y, z, nx, ny, nz, face: 1, net: p.net, parcel: p.parcel, hemi: x < 0 ? -1 : 1, size: 0.22 + Math.random() * 0.40, act: 0, sx: 0, sy: 0, depth: 0, scale: 1 });
    }
    nodesByNet = Array.from({ length: 7 }, () => []);
    nodesByParcel = Array.from({ length: PARCELS.length }, () => []);
    nodes.forEach((n, i) => {
      nodesByNet[n.net].push(i);
      nodesByParcel[n.parcel].push(i);
    });

    edges = [];
    edgesByNet = Array.from({ length: 7 }, () => []);
    const N = nodes.length, cell = 0.126, rE2 = 0.126 * 0.126, maxDeg = 4, seen = new Set();
    const grid = new Map();
    const gkey = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    nodes.forEach((n, i) => {
      const key = gkey(n.x, n.y, n.z);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(i);
    });
    function addEdge(i, j, long = false, wOverride = null, tract = "local") {
      if (i === j) return false;
      const key = i < j ? i * N + j : j * N + i;
      if (seen.has(key)) return false;
      seen.add(key);
      const ni = nodes[i], nj = nodes[j];
      const idx = edges.length;
      edges.push({ i, j, w: wOverride == null ? W[ni.net][nj.net] : wOverride, long, tract });
      edgesByNet[ni.net].push(idx);
      if (nj.net !== ni.net) edgesByNet[nj.net].push(idx);
      return true;
    }

    // Precompute local 3D k-nearest neighbours through a spatial grid, filtered by functional connectivity.
    for (let i = 0; i < N; i++) {
      const a = nodes[i], cand = [];
      const gx = Math.floor(a.x / cell), gy = Math.floor(a.y / cell), gz = Math.floor(a.z / cell);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const bucket = grid.get(`${gx + dx},${gy + dy},${gz + dz}`);
        if (!bucket) continue;
        for (const j of bucket) {
          if (j === i) continue;
          const b = nodes[j];
          if (a.hemi !== b.hemi) continue;
          if (W[a.net][b.net] < 0.14) continue;
          const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
          if (d2 < rE2) cand.push([d2, j]);
        }
      }
      cand.sort((u, v) => u[0] - v[0]);
      for (let k = 0; k < Math.min(cand.length, maxDeg); k++) addEdge(i, cand[k][1]);
    }

    function pickNode(net, hemi) {
      const pool = nodesByNet[net].filter((idx) => nodes[idx].hemi === hemi);
      return pool.length ? pool[(Math.random() * pool.length) | 0] : null;
    }
    function pickParcel(parcel) {
      const pool = nodesByParcel[parcel] || [];
      return pool.length ? pool[(Math.random() * pool.length) | 0] : null;
    }
    for (const hemi of [-1, 1]) {
      for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) {
        const w = W[a][b];
        if (w < 0.34) continue;
        const repeats = Math.round(2 + w * 10 + (a === 6 || b === 6 ? 3 : 0) + (a === 5 || b === 5 ? 2 : 0));
        for (let k = 0; k < repeats; k++) {
          const ia = pickNode(a, hemi), ib = pickNode(b, hemi);
          if (ia == null || ib == null) continue;
          const A = nodes[ia], B = nodes[ib];
          const d2 = (A.x - B.x) ** 2 + (A.y - B.y) ** 2 + (A.z - B.z) ** 2;
          if (d2 > 0.06 && d2 < 0.85) addEdge(ia, ib, true, w, "association");
        }
      }
    }

    const rightParcels = PARCELS.filter((p) => p.x > 0.035);
    for (const lp of PARCELS) {
      if (lp.x > -0.035) continue;
      let best = Infinity, rp = null;
      for (const cand of rightParcels) {
        if (cand.net !== lp.net) continue;
        const d = (-lp.x - cand.x) ** 2 + (lp.y - cand.y) ** 2 + (lp.z - cand.z) ** 2;
        if (d < best) { best = d; rp = cand; }
      }
      if (!rp || best > 0.10) continue;
      if (lp.net !== 6 && lp.net !== 5 && lp.net !== 1 && Math.random() > 0.32) continue;
      const ia = pickParcel(lp.parcel), ib = pickParcel(rp.parcel);
      if (ia != null && ib != null) addEdge(ia, ib, true, W[lp.net][rp.net] * 0.55, "commissural");
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W_ = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W_ * dpr); canvas.height = Math.floor(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    RAD = Math.min(W_ * 0.62, H * 0.80);
    cx = W_ * 0.5; cy = H * 0.52;
    if (nodeCount() !== builtFor) { nodeFlashes = []; pending = []; build(); allocate(); }
  }

  /* projection: the angles are the same for every point, so compute them once per frame */
  let cosY = 1, sinY = 0;
  const cosT = Math.cos(tiltX), sinT = Math.sin(tiltX), cosZ = Math.cos(tiltZ), sinZ = Math.sin(tiltZ);
  // sways around the side view, where a brain is easiest to recognise
  function turn(t) { const a = 1.18 + 0.50 * Math.sin(t * 0.00016 - 0.4); cosY = Math.cos(a); sinY = Math.sin(a); }
  function place(p, out) {
    const x1 = p.x * cosY + p.z * sinY, z1 = -p.x * sinY + p.z * cosY;
    const y2 = p.y * cosT - z1 * sinT, z2 = p.y * sinT + z1 * cosT;
    const sc = FOCAL / (FOCAL - z2);
    out.sx = cx + (x1 * cosZ - y2 * sinZ) * sc * RAD;
    out.sy = cy + (x1 * sinZ + y2 * cosZ) * sc * RAD;
    out.depth = z2; out.scale = sc;
    return out;
  }
  const fogOf = (depth) => 0.35 + 0.65 * clamp((depth + 0.7) / 1.4, 0, 1);
  // nodes on the far side stay faint, so that the near side keeps its shape
  function facing(n) { const z1 = -n.nx * sinY + n.nz * cosY; return 0.16 + 0.84 * clamp((n.ny * sinT + z1 * cosT) * 2.2 + 0.45, 0, 1); }

  /* activation */
  function addNodeFlashes(net, pt, amt, strength, delay = 0) {
    if (reduceMotion) return;
    const pool = nodesByNet[net] || [];
    if (!pool.length) return;
    const local = [];
    const radius2 = (net === 6 ? 0.115 : net === 5 ? 0.088 : net === 3 ? 0.074 : 0.062);
    for (const idx of pool) {
      const n = nodes[idx];
      const d2 = (n.x - pt.x) ** 2 + (n.y - pt.y) ** 2 + (n.z - pt.z) ** 2;
      if (n.parcel === pt.parcel || d2 < radius2) local.push([d2, idx]);
    }
    local.sort((a, b) => a[0] - b[0]);
    const sourceId = pt.id != null ? pt.id : local[0]?.[1];
    if (sourceId != null) local.unshift([0, sourceId]);
    const amount = Math.max(amt, Math.round((net === 6 ? 46 : net === 5 ? 36 : net === 3 ? 30 : 22) * clamp(strength, 0.35, 1.3)));
    for (let i = 0; i < amount; i++) {
      const pick = local.length ? local[Math.min(local.length - 1, (Math.random() ** 1.7 * local.length) | 0)] : [0, pool[(Math.random() * pool.length) | 0]];
      const d = Math.sqrt(pick[0] || 0);
      nodeFlashes.push({
        i: pick[1],
        t: -(delay + Math.min(0.34, d * (net === 6 ? 1.05 : 0.9)) + Math.random() * 0.16),
        v: 0.046 + Math.random() * 0.034,
        r: 0.85 + Math.random() * 1.55,
        phase: Math.random() * 6.2832
      });
    }
    if (nodeFlashes.length > 940) nodeFlashes.splice(0, nodeFlashes.length - 940);
  }
  function nearestInNet(net, x, y, z) {
    let best = Infinity, bn = null;
    for (const n of nodes) if (n.net === net) { const d = (n.x - x) ** 2 + (n.y - y) ** 2 + (n.z - z) ** 2; if (d < best) { best = d; bn = n; } }
    return bn;
  }
  function distantInNet(net, x, y, z) {
    const pool = nodesByNet[net] || [];
    let best = -1, bn = null;
    for (let k = 0; k < 30 && pool.length; k++) {
      const n = nodes[pool[(Math.random() * pool.length) | 0]];
      const d = (n.x - x) ** 2 + (n.y - y) ** 2 + (n.z - z) ** 2;
      if (d > best) { best = d; bn = n; }
    }
    return bn;
  }
  function relayWeight(from, to) {
    let w = W[from][to];
    if (from === 6 && to === 5) w += 0.24;       // DMN -> frontoparietal control
    if (from === 5 && (to === 2 || to === 3)) w += 0.13; // FP -> attention/salience
    if (from === 3 && (to === 5 || to === 1)) w += 0.10; // salience -> control/motor
    if (from === 2 && to === 0) w += 0.08;       // dorsal attention -> visual
    return Math.min(1, w);
  }
  function activate(net, pt, strength, now, hop = 0) {
    const gain = NET_GAIN[net];
    const seedStrength = Math.min(2.1, strength * gain);
    netSeed[net].push({ x: pt.x, y: pt.y, z: pt.z, t0: now, strength: seedStrength });
    if (netSeed[net].length > 7) netSeed[net].splice(0, netSeed[net].length - 7);
    if (strength > 0.48 && hop < 2) {
      const distant = distantInNet(net, pt.x, pt.y, pt.z);
      if (distant) {
        netSeed[net].push({
          x: distant.x,
          y: distant.y,
          z: distant.z,
          t0: now + 260 + Math.random() * 280,
          strength: seedStrength * (net === 6 ? 0.58 : 0.46),
        });
        addNodeFlashes(net, distant, 5 + (strength * (net === 6 ? 12 : 8)) | 0, seedStrength * 0.44, 0.22 + Math.random() * 0.18);
      }
    }
    addNodeFlashes(net, pt, 4 + (strength * (net === 6 ? 11 : 7)) | 0, strength);
    if (strength < 0.18 || hop >= 3) return;
    for (let j = 0; j < 7; j++) {
      if (j === net) continue;
      const w = relayWeight(net, j);
      if (w < 0.28) continue;
      const tn = nearestInNet(j, pt.x, pt.y, pt.z); if (!tn) continue;
      const relayBoost = net === 6 && j === 5 ? 1.08 : net === 5 ? 0.9 : 0.78;
      pending.push({ net: j, pt: tn, strength: strength * w * relayBoost, fireAt: now + 140 + (1 - w) * 470 + Math.random() * 150, hop: hop + 1 });
    }
    if (pending.length > 150) pending.splice(0, pending.length - 150);
  }
  function processPending(now) {
    for (let i = pending.length - 1; i >= 0; i--) if (now >= pending[i].fireAt) { const e = pending[i]; pending.splice(i, 1); activate(e.net, e.pt, e.strength, now, e.hop); }
  }
  function spontaneous(now) {
    if (reduceMotion || !nodes.length) return;
    if (!nextSpont) { nextSpont = now + 450; return; }
    if (now < nextSpont) return;
    let tot = 0; for (const v of SPONT) tot += v;
    let r = Math.random() * tot, s = 0, net = 6;
    for (let i = 0; i < 7; i++) { s += SPONT[i]; if (r <= s) { net = i; break; } }
    let pick = null, cnt = 0;
    for (const n of nodes) if (n.net === net && Math.random() < 1 / (++cnt)) pick = n;
    if (pick) activate(net, pick, net === 6 ? 1.18 : net === 5 ? 1.08 : 0.96, now);
    nextSpont = now + 250 + Math.random() * 540;
  }
  function updateActivation(t, k) {
    const rise6 = 1 - Math.pow(1 - 0.13, k), rise = 1 - Math.pow(1 - 0.16, k);
    const fall = [0.984, 0.984, 0.984, 0.984, 0.984, 0.988, 0.991].map((v) => Math.pow(v, k));
    for (let i = 0; i < 7; i++) netSeed[i] = netSeed[i].filter((seed) => t - seed.t0 < 2600);
    for (const n of nodes) {
      const seeds = netSeed[n.net];
      const rhythm = reduceMotion ? 0 : (Math.sin(t * (0.00034 + n.net * 0.000035) + n.net * 1.77 + n.parcel * 0.31) + 1) * 0.5;
      const rest = REST_BIAS[n.net] * (0.45 + rhythm * 0.55);
      let target = rest;
      for (const seed of seeds) {
        if (t < seed.t0) continue;
        const age = t - seed.t0;
        const dist = Math.sqrt((n.x - seed.x) ** 2 + (n.y - seed.y) ** 2 + (n.z - seed.z) ** 2);
        const wf = age * 0.00105;
        const spread = NET_SPREAD[n.net];
        const shell = Math.exp(-((dist - wf) ** 2) / (2 * spread * spread)) * Math.exp(-age / 1800);
        const local = Math.exp(-(dist * dist) / (2 * (spread * 0.75) ** 2)) * Math.exp(-age / 620);
        target = Math.max(target, seed.strength * Math.max(shell, local * 0.62));
      }
      n.act += (target - n.act) * (n.net === 6 ? rise6 : rise);
      n.act *= fall[n.net];
      if (n.act > 2.0) n.act = 2.0; else if (n.act < 0) n.act = 0;
    }
  }

  /* drawing */
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    const at = (n) => gl.getAttribLocation(p, n), un = (n) => gl.getUniformLocation(p, n);
    return { p, pos: at("pos"), col: at("col"), shape: at("shape"), view: un("view"), fade: un("fade"), px: un("px"), buf: gl.createBuffer() };
  }
  const HEAD = "precision mediump float; varying vec4 c; varying vec2 s;";
  // shape.x = radius in pixels, shape.y = 0 for a disc, 1 for a soft glow, 2 for a ring
  const dots = program(HEAD + `attribute vec2 pos, shape; attribute vec4 col; uniform vec2 view; uniform float px;
    void main() { gl_Position = vec4(pos.x / view.x * 2. - 1., 1. - pos.y / view.y * 2., 0., 1.);
      float r = shape.x * px, drawn = max(r, .5); s = vec2(drawn, shape.y); gl_PointSize = 2. * drawn + 2.;
      c = vec4(col.rgb, col.a * min(1., (r * r) / (drawn * drawn))); }`,
    HEAD + `uniform float fade;
    void main() { float d = length(gl_PointCoord - .5) * (2. * s.x + 2.), a = clamp(s.x + .5 - d, 0., 1.);
      if (s.y > 1.5) a *= clamp(1.2 - abs(d - s.x + .6), 0., 1.);
      else if (s.y > .5) { float q = d / s.x; a = q < .58 ? mix(1., .38, q / .58) : mix(.38, 0., clamp((q - .58) / .42, 0., 1.)); }
      a *= c.a * fade; gl_FragColor = vec4(c.rgb * a, a); }`);
  const lines = program(HEAD + `attribute vec2 pos; attribute vec4 col; uniform vec2 view;
    void main() { gl_Position = vec4(pos.x / view.x * 2. - 1., 1. - pos.y / view.y * 2., 0., 1.); c = col; s = pos; }`,
    HEAD + "uniform float fade; void main() { float a = c.a * fade; gl_FragColor = vec4(c.rgb * a, a); }");
  const surface = (() => {
    const vs = `precision mediump float; attribute vec3 pos, nor; attribute float fold; uniform mat3 rot; uniform vec4 at; uniform vec2 view;
      varying vec3 n; varying float f;
      void main() { vec3 q = rot * pos; float sc = at.w / (at.w - q.z); vec2 p = at.xy + q.xy * sc * at.z;
        gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., -q.z * .5, 1.); n = rot * nor; f = fold; }`;
    const fs = `precision mediump float; varying vec3 n; varying float f; uniform vec4 tint;
      void main() { vec3 m = normalize(n); float face = clamp(m.z, 0., 1.);
        float edge = pow(1. - face, 1.9) * smoothstep(0., .10, face), crown = 1. - smoothstep(-.8, .25, f), light = .3 + .7 * clamp(dot(m, vec3(-.35, -.62, .70)), 0., 1.);
        float a = tint.a * (.012 + .30 * edge + .125 * crown * light); gl_FragColor = vec4(tint.rgb * a, a); }`;
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    const un = (n) => gl.getUniformLocation(p, n), at = (n) => gl.getAttribLocation(p, n);
    return { p, pos: at("pos"), nor: at("nor"), fold: at("fold"), rot: un("rot"), at: un("at"), view: un("view"), tint: un("tint"), v: gl.createBuffer(), f: gl.createBuffer() };
  })();
  function sendMesh() {
    gl.bindBuffer(gl.ARRAY_BUFFER, surface.v); gl.bufferData(gl.ARRAY_BUFFER, mesh.v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, surface.f); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.faces, gl.STATIC_DRAW);
  }
  function drawSurface(fade) {
    const g = surface, c = skin.surface;
    gl.useProgram(g.p); gl.bindBuffer(gl.ARRAY_BUFFER, g.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.f);
    for (const [loc, n, off] of [[g.pos, 3, 0], [g.nor, 3, 3], [g.fold, 1, 6]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 28, off * 4); }
    // the same turn as place(), written as a matrix (column by column)
    const row = (x, y, z) => { const x1 = x * cosY + z * sinY, z1 = -x * sinY + z * cosY, y2 = y * cosT - z1 * sinT; return [x1 * cosZ - y2 * sinZ, x1 * sinZ + y2 * cosZ, y * sinT + z1 * cosT]; };
    gl.uniformMatrix3fv(g.rot, false, [...row(1, 0, 0), ...row(0, 1, 0), ...row(0, 0, 1)]);
    gl.uniform4f(g.at, cx, cy, RAD, FOCAL); gl.uniform2f(g.view, W_, H);
    gl.uniform4f(g.tint, c[0] / 255, c[1] / 255, c[2] / 255, skin.strength * fade);
    // first the depth, then only the nearest layer in colour: folds never shine through each other
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.colorMask(false, false, false, false);
    gl.drawElements(gl.TRIANGLES, mesh.faces.length, gl.UNSIGNED_SHORT, 0);
    gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL);
    gl.drawElements(gl.TRIANGLES, mesh.faces.length, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.DEPTH_TEST);
    for (const loc of [g.pos, g.nor, g.fold]) gl.disableVertexAttribArray(loc);
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let D = null, L = null, nD = 0, nL = 0;
  function allocate() {
    D = new Float32Array((nodes.length * 2 + 1000 * 2) * 8);
    L = new Float32Array(edges.length * 12);
  }
  function dot(x, y, r, kind, R, G, B, a) {
    if (nD + 8 > D.length) return;
    D[nD++] = x; D[nD++] = y; D[nD++] = r; D[nD++] = kind; D[nD++] = R / 255; D[nD++] = G / 255; D[nD++] = B / 255; D[nD++] = a;
  }
  function fillEdges() {
    nL = 0;
    for (const e of edges) {
      const a = nodes[e.i], b = nodes[e.j], lead = a.act > b.act ? a : b, act = lead.act;
      if (e.long && act < 0.09) continue;
      const fog = fogOf((a.depth + b.depth) * 0.5) * Math.min(a.face, b.face) * skin.lines, same = a.net === b.net, c = COL[lead.net];
      let t = 0, alpha;
      if (act > 0.05) { t = Math.min(1, act); alpha = (0.044 + e.w * 0.04) * fog + act * 0.16; }
      else alpha = (0.040 + e.w * 0.05) * fog * (same ? 1 : 0.22) * (same && a.parcel === b.parcel ? 1.18 : 1);
      if (e.long) alpha *= e.tract === "commissural" ? 0.22 : 0.34;
      alpha *= Math.min(1, ((e.long ? 0.16 : 0.34) + act * (e.long ? 0.22 : 0.34)) * dpr);
      const R = mix(GREY[0], c[0], t) / 255, G = mix(GREY[1], c[1], t) / 255, B = mix(GREY[2], c[2], t) / 255;
      for (const n of [a, b]) { L[nL++] = n.sx; L[nL++] = n.sy; L[nL++] = R; L[nL++] = G; L[nL++] = B; L[nL++] = alpha; }
    }
  }
  function fillNodes() {
    for (const n of nodes) {
      const a = n.act, c = COL[n.net], fog = fogOf(n.depth) * n.face, t = a > 0.05 ? Math.min(1, a) : 0;
      const R = mix(GREY[0], c[0], t), G = mix(GREY[1], c[1], t), B = mix(GREY[2], c[2], t), r = n.size * n.scale * 1.25 * (1 + a * 0.7);
      if (a > 0.05) dot(n.sx, n.sy, r * 3.4, 0, R, G, B, a * 0.075 * fog);
      else if (n.parcel % 7 === 0) dot(n.sx, n.sy, r * 1.9, 2, R, G, B, 0.03 * fog);
      dot(n.sx, n.sy, r, 0, R, G, B, (0.62 + a * 0.38) * fog);
    }
  }
  function fillFlashes(k) {
    for (const p of nodeFlashes) p.t += p.v * k;
    nodeFlashes = nodeFlashes.filter((p) => p.t < 1);
    for (const p of nodeFlashes) {
      const n = nodes[p.i];
      if (!n || p.t < 0) continue;
      const life = 1 - p.t, fog = fogOf(n.depth) * n.face, c = COL[n.net];
      dot(n.sx, n.sy, (n.size * n.scale + p.r) * (0.82 + p.t * 1.9) * (1 + Math.sin(p.t * 14 + p.phase) * 0.12), 0, c[0], c[1], c[2], 0.20 * life * fog);
      dot(n.sx, n.sy, Math.max(0.75, n.size * n.scale * 1.7), 0, c[0], c[1], c[2], 0.96 * life * fog);
    }
  }
  function send(g, data, size, stride, mode, fade) {
    if (!size) return;
    gl.useProgram(g.p); gl.bindBuffer(gl.ARRAY_BUFFER, g.buf);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, size), gl.DYNAMIC_DRAW);
    const set = (loc, n, off) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride * 4, off * 4); };
    set(g.pos, 2, 0);
    if (g.shape >= 0) set(g.shape, 2, 2);
    set(g.col, 4, stride - 4);
    gl.uniform2f(g.view, W_, H); gl.uniform1f(g.fade, fade);
    if (g.px) gl.uniform1f(g.px, dpr);
    gl.drawArrays(mode, 0, size / stride);
  }

  function frame(t) {
    raf = 0;
    if (!startTime) startTime = t;
    const el = t - startTime, k = clamp((t - (last || t)) / 28, 0.2, 3);
    last = t;
    turn(t);
    for (const n of nodes) { place(n, n); n.face = facing(n); }
    if (!reduceMotion) { spontaneous(t); processPending(t); }
    updateActivation(t, k);
    const intro = el < 1300 && !reduceMotion ? el / 1300 : 1;
    const fade = intro * clamp(1 - (scrollY / (H * 1.3)) * 0.45, 0.55, 1);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawSurface(fade);
    fillEdges(); send(lines, L, nL, 6, gl.LINES, fade);
    nD = 0; fillNodes(); fillFlashes(k); send(dots, D, nD, 8, gl.POINTS, fade);
    if (!reduceMotion) raf = requestAnimationFrame(frame);
  }

  function igniteAt(x, y) {
    if (!nodes.length) return;
    let best = Infinity, bn = null;
    for (const n of nodes) { const d = (n.sx - x) ** 2 + (n.sy - y) ** 2; if (d < best) { best = d; bn = n; } }
    if (bn) activate(bn.net, bn, 1.1, performance.now());
  }
  function hoverAt(x, y, now = performance.now()) {
    if (reduceMotion || !nodes.length) return;
    if (Math.abs(x - cx) > RAD * 0.72 || Math.abs(y - cy) > RAD * 0.58) return;

    let best = Infinity, bn = null;
    for (const n of nodes) {
      const d = (n.sx - x) ** 2 + (n.sy - y) ** 2;
      if (d < best) { best = d; bn = n; }
    }
    const maxDist = clamp(RAD * 0.045, 18, 34);
    if (!bn || best > maxDist * maxDist) return;

    const dt = now - lastHoverAt;
    if (dt < 34 || (dt < 78 && bn.id === lastHoverNode)) return;

    const dist = Math.sqrt(best);
    const proximity = 1 - dist / maxDist;
    const travel = lastHoverAt ? Math.hypot(x - lastHoverX, y - lastHoverY) : 0;
    lastHoverAt = now; lastHoverNode = bn.id; lastHoverX = x; lastHoverY = y;

    const networkBias = bn.net === 6 ? 0.08 : bn.net === 5 ? 0.05 : bn.net === 3 ? 0.035 : 0;
    const strength = clamp(0.42 + proximity * 0.44 + clamp(travel / 110, 0, 0.20) + networkBias, 0.42, 1.04);
    activate(bn.net, bn, strength, now);
  }
  function queueHover(x, y) {
    hoverPoint = { x, y };
    if (hoverRAF) return;
    hoverRAF = true;
    requestAnimationFrame(() => {
      hoverRAF = false;
      if (hoverPoint) hoverAt(hoverPoint.x, hoverPoint.y);
    });
  }

  async function start() {
    try { mesh = readMesh(await (await fetch("assets/brain.bin?v=1")).arrayBuffer()); } catch { return; }
    sendMesh();
    resize();
    let wait = 0;
    window.addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { resize(); if (reduceMotion) frame(performance.now()); }, 120); });
    window.addEventListener("pointerdown", (e) => igniteAt(e.clientX, e.clientY), { passive: true });
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      if (e.target?.closest?.("a, button, input, textarea, select, label, [role='button'], [role='tab']")) return;
      queueHover(e.clientX, e.clientY);
    }, { passive: true });
    window.addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });
    raf = requestAnimationFrame(frame);
  }
  function theme(name) {
    skin = THEMES[name] || THEMES.dark; GREY = skin.grey; COL = skin.nets;
    if (reduceMotion && mesh) frame(performance.now());
  }
  return { start, theme, ignite: (x, y) => igniteAt(x, y) };
})();
