// One interactive figure per project. Each function fills an element and returns a function that stops it.
import { families, emotions, choices as tree } from './data.js?v=9';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (q, el) => el.querySelector(q), $$ = (q, el) => [...el.querySelectorAll(q)];
const fit = (el, draw) => { let w = 0; const o = new ResizeObserver(() => { const n = Math.round(el.clientWidth); if (n && n !== w) { w = n; draw(n); } }); o.observe(el); return () => o.disconnect(); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const WARM = [242, 166, 90], COOL = [134, 191, 214], ZERO = [22, 50, 58];
const seeded = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s)), ((s ^ s >>> 14) >>> 0) / 4294967296);

/* Emotions: heat map of all 239 emotions, one column each */
export function emotion(el) {
  const mean = v => v.slice(0, 11).reduce((a, b) => a + b, 0) / 11;
  const all = Object.entries(emotions).map(([n, v]) => [n, v, mean(v)]).sort((a, b) => a[2] - b[2]);
  const max = Math.max(...all.flatMap(e => e[1].slice(0, 11)));
  el.innerHTML = `<div class="ctrl"><label>When someone feels <select>${all.map(e => e[0]).sort().map(n => `<option>${n}</option>`).join('')}</select></label><output></output></div>
    <div class="map"><div class="names">${families.map(f => `<span>${f}</span>`).join('')}</div><canvas role="img" aria-label="Heat map of 239 emotions by 11 families of bias"></canvas><div class="bars">${families.map(() => '<div><i></i></div>').join('')}</div></div>
    <p class="key">Fewer errors <i></i> More errors</p>
    <p class="note">Each column is one emotion, from protective on the left to disruptive on the right. Move over the map to compare. The values are averages of five language models relative to a neutral mood.</p>`;
  const cv = $('canvas', el), g = cv.getContext('2d'), pick = $('select', el), bars = $$('.bars i', el); let at = 0;
  const shade = v => `rgb(${v < 0 ? mix(ZERO, COOL, Math.min(1, -v / 160)) : mix(ZERO, WARM, Math.min(1, v / (max * .72)))})`;
  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2), cw = w / all.length, rh = h / 11;
    cv.width = w * d; cv.height = h * d; g.scale(d, d);
    all.forEach((e, i) => { for (let r = 0; r < 11; r++) { g.fillStyle = shade(e[1][r]); g.fillRect(i * cw, r * rh + 1, cw + .6, rh - 2); } });
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(at * cw - 1.5, 1, cw + 3, h - 2);
  }
  function choose(i) {
    at = i; const [n, v, m] = all[i]; pick.value = n; draw();
    bars.forEach((b, r) => { b.classList.toggle('neg', v[r] < 0); b.style.setProperty('--w', `${Math.abs(v[r]) / max * (v[r] < 0 ? 74 : 74)}%`); });
    const top = v.slice(0, 11).indexOf(Math.max(...v.slice(0, 11)));
    $('output', el).textContent = m < 0 ? 'fewer errors on average' : `most affected: ${families[top].toLowerCase()}`;
  }
  const move = e => choose(Math.max(0, Math.min(all.length - 1, Math.floor(e.offsetX / cv.clientWidth * all.length))));
  cv.onpointermove = move; cv.onpointerdown = move; pick.onchange = () => choose(all.findIndex(e => e[0] === pick.value));
  const off = fit(cv, draw); choose(all.findIndex(e => e[0] === 'anxious')); return off;
}

/* FeedPilot: a small invented feed */
export function feed(el) {
  const goals = {
    'Learn statistics': ['Why a p-value is not the chance you are wrong', 'Bayes with coins, in five minutes', 'How to read a confidence interval', 'Regression to the mean, explained with football', 'Simulate your study before you run it'],
    'Run a marathon': ['A 16-week plan for a first marathon', 'What to eat on a long run', 'Slow miles make you faster', 'Taper without losing form', 'Five exercises against runner\'s knee'],
    'Follow local politics': ['What the council decides this month', 'The mobility plan, street by street', 'How a city budget works', 'Live from the council meeting', 'Three parties on the new park'],
  };
  const rest = ['He opened the wrong door', 'Ten gadgets you did not know', 'Celebrity couple splits up', 'This driver was furious', 'You will not believe number four', 'Cat falls off sofa', 'Outrage over one sentence', 'Try this drink tonight', 'Rich at 22, here is how', 'She quit after one day'];
  let goal = Object.keys(goals)[0], share, round, r, timer;
  el.innerHTML = `<div class="ctrl">${Object.keys(goals).map(g => `<button type="button" class="chip">${g}</button>`).join('')}<button type="button" class="go">Refresh the feed</button></div>
    <div class="feed"><ol></ol><div><p class="big"></p><p>of the feed fits the goal</p><div class="line" style="margin-top:20px"></div></div></div>
    <p class="note">Simplified demo with invented posts. The agent lingers on what fits the goal and passes the rest, and the recommender learns from that.</p>`;
  const past = [];
  function paint() {
    const fitN = Math.round(share * 6), slots = Array.from({ length: 6 }, (_, i) => i).sort(() => r() - .5).slice(0, fitN);
    const good = [...goals[goal]].sort(() => r() - .5), bad = [...rest].sort(() => r() - .5);
    $('ol', el).innerHTML = [0, 1, 2, 3, 4, 5].map(i => slots.includes(i) ? `<li class="fit in">${good.pop() || goals[goal][0]}<span>lingers</span></li>` : `<li class="in">${bad.pop()}<span>passes</span></li>`).join('');
    $('.big', el).textContent = Math.round(fitN / 6 * 100) + '%'; past.push(fitN / 6);
    const w = 220, h = 84, x = i => 4 + i * (w - 8) / 7, y = v => h - 4 - v * (h - 12);
    $('.line', el).innerHTML = `<svg viewBox="0 0 ${w} ${h + 22}" style="max-width:260px" role="img" aria-label="Share that fits the goal per refresh"><path d="M0 ${h}H${w}" stroke="rgba(165,200,204,.3)"/><path d="M${past.map((v, i) => `${x(i)} ${y(v)}`).join('L')}" fill="none" stroke="#f2a65a" stroke-width="2.4" stroke-linejoin="round"/>${past.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.6" fill="#f1f0e8"/>`).join('')}<text x="0" y="${h + 18}">after ${past.length - 1} ${past.length === 2 ? 'refresh' : 'refreshes'}</text></svg>`;
  }
  const next = () => { if (round > 6) return start(goal); round++; share = Math.min(.84, share + (1 - share) * .24); paint(); $('.go', el).textContent = round > 6 ? 'Start over' : 'Refresh the feed'; };
  function start(g) { goal = g; share = .17; round = 0; past.length = 0; r = seeded(g.length * 977); $('.go', el).textContent = 'Refresh the feed'; $$('.chip', el).forEach(b => b.setAttribute('aria-pressed', b.textContent === g)); paint(); }
  $$('.chip', el).forEach(b => { b.onclick = () => { clearInterval(timer); start(b.textContent); }; }); $('.go', el).onclick = () => { clearInterval(timer); next(); };
  start(goal); if (!calm) { let n = 0; timer = setInterval(() => { if (++n > 3) return clearInterval(timer); next(); }, 1500); }
  return () => clearInterval(timer);
}

/* Spread of a message through a network */
export function spread(el) {
  el.innerHTML = `<div class="ctrl"><label>Average susceptibility <input type="range" min="5" max="60" value="30" aria-label="Average susceptibility"></label><output></output></div>
    <canvas style="height:330px;cursor:pointer" role="img" aria-label="Network in which a message spreads from person to person"></canvas>
    <p class="note">Click another person or move the slider to see how far a message travels. This is an illustration with random values and shows no results of the study.</p>`;
  const cv = $('canvas', el), g = cv.getContext('2d'), range = $('input', el), out = $('output', el), r = seeded(4711), N = 170;
  const hubs = [[.13, .3], [.33, .7], [.5, .28], [.68, .68], [.87, .34]], gs = () => (r() + r() + r() - 1.5) * .5;
  const pts = Array.from({ length: N }, (_, i) => { const h = hubs[i % 5]; return { x: h[0] + gs() * .24, y: h[1] + gs() * .62, c: i % 5, s: Math.max(.2, 1 + gs() * 1.7), luck: [], l: [], on: -1 }; });
  for (let k = 0; k < 220; k++) for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = pts[i], b = pts[j], dx = (a.x - b.x) * 2.3, dy = a.y - b.y, d = Math.hypot(dx, dy) || .001; if (d < .085) { const f = (.085 - d) / d * .28; a.x += dx * f / 2.3; b.x -= dx * f / 2.3; a.y += dy * f; b.y -= dy * f; } }
  pts.forEach(p => { p.x = Math.max(.012, Math.min(.988, p.x)); p.y = Math.max(.03, Math.min(.97, p.y)); });
  const join = (i, j) => { if (i !== j && !pts[i].l.includes(j)) { pts[i].l.push(j); pts[j].l.push(i); } };
  pts.forEach((p, i) => { pts.map((q, j) => [Math.hypot((p.x - q.x) * 2.3, p.y - q.y), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(v => join(i, v[1])); if (r() < .1) join(i, r() * N | 0); });
  pts.forEach(p => { p.luck = p.l.map(() => r()); });
  let from = 0, t0 = 0, raf, end = 0;
  function travel() {
    pts.forEach(p => { p.on = -1; }); pts[from].on = 0; let wave = [from], step = 0, n = 1; const s = range.value / 100;
    while (wave.length) { step++; const next = []; for (const i of wave) pts[i].l.forEach((j, k) => { if (pts[j].on < 0 && pts[i].luck[k] < s * pts[j].s) { pts[j].on = step; n++; next.push(j); } }); wave = next; }
    end = step; return n;
  }
  from = pts.map((_, i) => { from = i; return [Math.abs(travel() - 75), i]; }).sort((a, b) => a[0] - b[0])[0][1];
  function run() {
    travel(); t0 = performance.now(); cancelAnimationFrame(raf); tick(t0 + (calm ? 1e6 : 0));
  }
  function tick(now) {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2), t = (now - t0) / 260; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = h * d; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const lit = p => p.on >= 0 && p.on <= t;
    g.lineWidth = 1; pts.forEach((p, i) => p.l.forEach(j => { if (j < i) return; const q = pts[j], both = lit(p) && lit(q); g.strokeStyle = both ? 'rgba(242,166,90,.55)' : 'rgba(165,200,204,.2)'; g.beginPath(); g.moveTo(p.x * w, p.y * h); g.lineTo(q.x * w, q.y * h); g.stroke(); }));
    let n = 0; pts.forEach((p, i) => { const l = lit(p); n += l; const pop = l ? Math.max(0, 1 - (t - p.on) * .8) * 4 : 0; g.fillStyle = l ? '#f2a65a' : '#7f9ea3'; g.beginPath(); g.arc(p.x * w, p.y * h, (w < 500 ? 3 : 4) + Math.min(3, p.l.length * .28) + pop, 0, 7); g.fill(); if (i === from) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; } });
    out.textContent = `reaches ${n} of ${N}`; if (t < end + 3) raf = requestAnimationFrame(tick);
  }
  cv.onclick = e => { const w = cv.clientWidth, h = cv.clientHeight; from = pts.map((p, i) => [Math.hypot(p.x * w - e.offsetX, p.y * h - e.offsetY), i]).sort((a, b) => a[0] - b[0])[0][1]; run(); };
  range.oninput = run; const off = fit(cv, run); return () => { off(); cancelAnimationFrame(raf); };
}

/* Steps on a line or a ring; click one to read what it does */
function steps(el, nodes, ring, backTo, note) {
  el.innerHTML = `<div class="draw"></div><p class="told"></p><div class="ctrl" style="margin:12px 0 0"><button type="button" class="go">Next step</button></div>${note ? `<p class="note">${note}</p>` : ''}`;
  let at = 0, timer; const box = $('.draw', el);
  const set = i => { at = (i + nodes.length) % nodes.length; $$('.step', el).forEach((s, k) => s.classList.toggle('at', k === at)); $('.told', el).innerHTML = `<b>${nodes[at][0]}.</b> ${nodes[at][1]}`; };
  const off = fit(box, w => {
    const n = nodes.length, small = w < 560, tall = small && !ring, H = ring ? (small ? 320 : 330) : tall ? n * 50 + 6 : 200, R = small ? 102 : 116, dot = 18;
    const pos = nodes.map((_, i) => ring ? [w / 2 + Math.sin(i / n * 6.2832) * R * (small ? 1 : 1.5), H / 2 - Math.cos(i / n * 6.2832) * R] : tall ? [24, 28 + i * 50] : [(i + .5) * w / n, 118]);
    const label = i => ring ? (i === 0 ? [0, -28, 'middle'] : i === n / 2 ? [0, 38, 'middle'] : pos[i][0] > w / 2 ? [27, 5, 'start'] : [-27, 5, 'end']) : tall ? [32, 5, 'start'] : [0, 44, 'middle'];
    const path = ring ? `<ellipse cx="${w / 2}" cy="${H / 2}" rx="${R * (small ? 1 : 1.5)}" ry="${R}" fill="none" stroke="rgba(165,200,204,.45)" stroke-width="1.6"/>` : `<path d="M${pos[0]}L${pos[n - 1]}" stroke="rgba(165,200,204,.45)" stroke-width="1.6"/>`;
    const loop = backTo && !ring ? (() => { const [a, b] = backTo, A = pos[a], B = pos[b]; return tall ? `<path d="M${A[0] + 170} ${A[1]}h40V${B[1]}h-40" fill="none" stroke="#f2a65a" stroke-width="1.6" stroke-dasharray="5 5" marker-end="url(#tip)"/>` : `<path d="M${A[0]} ${A[1] - 24}C${A[0]} 20 ${B[0]} 20 ${B[0]} ${B[1] - 26}" fill="none" stroke="#f2a65a" stroke-width="1.6" stroke-dasharray="5 5" marker-end="url(#tip)"/><text x="${(A[0] + B[0]) / 2}" y="27" text-anchor="middle">${backTo[2]}</text>`; })() : '';
    box.innerHTML = `<svg viewBox="0 0 ${w} ${H}" height="${H}" role="img" aria-label="${nodes.map(v => v[0]).join(', ')}"><defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="#f2a65a"/></marker></defs>${path}${loop}${nodes.map((v, i) => { const [dx, dy, a] = label(i); return `<g class="step" transform="translate(${pos[i]})"><circle r="${dot}"/><text class="nr" y="5" text-anchor="middle">${i + 1}</text><text x="${dx}" y="${dy}" text-anchor="${a}">${v[0]}</text></g>`; }).join('')}</svg>`;
    $$('.step', el).forEach((s, i) => { s.onclick = () => { clearInterval(timer); set(i); }; }); set(at);
  });
  $('.go', el).onclick = () => { clearInterval(timer); set(at + 1); };
  if (!calm) { let n = 0; timer = setInterval(() => { if (++n > nodes.length) return clearInterval(timer); set(at + 1); }, 2600); }
  return () => { off(); clearInterval(timer); };
}
export const compass = el => steps(el, [
  ['Orchestrator', 'Reads the participant\'s record and plans which evidence is needed.'],
  ['Executor', 'Runs the planned analyses on brain, health and questionnaire data.'],
  ['Integrator', 'Combines the results into one picture that fits the input limit.'],
  ['Predictor', 'Makes the prediction and states which evidence it rests on.'],
  ['Critic', 'Looks for gaps in the reasoning and sends a weak prediction back for another attempt.'],
  ['Communicator', 'Writes the report, with a trail from every conclusion to the data.'],
], false, [4, 0, 'sent back']);
export const phoenix = el => steps(el, [
  ['Complaint', 'Someone describes in their own words what is wrong.'],
  ['Criteria', 'The complaint becomes measurable problems, chosen from a fixed ontology.'],
  ['Diary model', 'The engine decides what to ask each day and which causes to follow.'],
  ['Analysis', 'Time-series models show what drives what in this one person.'],
  ['Target', 'It picks a treatment target, with biological, psychological and social options in balance.'],
  ['Intervention', 'A digital intervention follows. What comes back starts the next cycle.'],
], true, null, 'Every step that generates something has a critic that can approve it or ask for a revision.');

/* Design choices: a wheel with 18 dimensions */
export function choices(el) {
  el.innerHTML = '<div class="wheel"><div class="draw"></div><div class="info"></div></div>'; const box = $('.draw', el), info = $('.info', el), total = 1149;
  const hue = i => { const s = [[134, 191, 214], [104, 186, 160], [226, 214, 170], [242, 166, 90], [226, 118, 92]], t = i / 18 * 4, k = Math.floor(t); return mix(s[k], s[Math.min(4, k + 1)], t - k); };
  let at = 9;
  const tell = i => { at = i; const [n, c, subs] = tree[i]; $$('.arc', el).forEach(a => { a.style.opacity = +a.dataset.i === i ? 1 : .38; }); $('.mid', el).textContent = c; const top = [...subs].sort((a, b) => b[1] - a[1]); info.innerHTML = `<h5>${n}</h5><ul>${top.slice(0, 7).map(s => `<li><span>${s[0]}</span><b>${s[1]}</b></li>`).join('')}</ul>${top.length > 7 ? `<p class="note" style="margin-top:10px">and ${top.length - 7} more groups</p>` : ''}`; };
  return fit(box, w => {
    const S = Math.min(w, 380), c = S / 2, arc = (a, b, r0, r1) => { const p = (t, r) => `${c + Math.sin(t) * r} ${c - Math.cos(t) * r}`, big = b - a > Math.PI ? 1 : 0; return `M${p(a, r1)}A${r1} ${r1} 0 ${big} 1 ${p(b, r1)}L${p(b, r0)}A${r0} ${r0} 0 ${big} 0 ${p(a, r0)}Z`; };
    let t = 0, out = ''; const k = 6.28318 / total;
    tree.forEach(([, n, subs], i) => {
      const a = t * k, b = (t + n) * k, h = hue(i); out += `<g class="arc" data-i="${i}"><path d="${arc(a + .008, b - .008, S * .2, S * .31)}" fill="rgb(${h})"/>`;
      let u = t; for (const [, m] of subs) { out += `<path d="${arc(u * k + .004, (u + m) * k - .004, S * .32, S * (.35 + .15 * Math.min(1, m / 30)))}" fill="rgb(${mix(h, [241, 240, 232], .3)})"/>`; u += m; } out += '</g>'; t += n;
    });
    box.innerHTML = `<svg viewBox="0 0 ${S} ${S}" style="max-width:${S}px;margin:auto" role="img" aria-label="Wheel of 18 design dimensions and their options">${out}<text class="hi mid" x="${c}" y="${c + 4}" text-anchor="middle" style="font-size:${S * .1}px"></text><text x="${c}" y="${c + 24}" text-anchor="middle">options</text></svg>`;
    $$('.arc', el).forEach(a => { a.onpointerenter = a.onclick = () => tell(+a.dataset.i); }); tell(at);
  });
}

/* Walk On: network of the group model */
export function walk(el) {
  const N = ['pain', 'fatigue', 'stress', 'movement'], E = [[0, 0, .364, 0], [0, 1, .066, .183], [0, 2, .034, .527], [0, 3, -.004, .936], [1, 0, .013, .769], [1, 1, .285, 0], [1, 2, -.073, .066], [1, 3, -.059, .235], [2, 0, .081, .027], [2, 1, .052, .105], [2, 2, .333, 0], [2, 3, .065, .183], [3, 0, -.057, .281], [3, 1, -.131, .015], [3, 2, .029, .332], [3, 3, .159, .004]];
  const say = [
    'Pain mostly predicts more pain at the next moment. On average it does not predict less movement.',
    'Fatigue carries over to the next moment, without a clear effect on pain or movement.',
    'More stress goes together with a little more pain at the next moment.',
    'After more movement, people report less fatigue at the next moment.',
  ];
  el.innerHTML = '<div class="net"><div class="draw"></div><div class="info" aria-live="polite"></div></div><p class="note">Numbers are standardised effects of the group model; dashed lines are not statistically reliable. People differ, but these diaries are too short for a reliable network per person.</p>';
  const box = $('.draw', el); let at = 3, w0 = 300;
  function draw(w = w0) {
    w0 = w; const H = 310, x = Math.min(w * .32, 150), P = [[w / 2 - x, 78], [w / 2 + x, 78], [w / 2 - x, 236], [w / 2 + x, 236]], R = 38;
    const lines = E.filter(e => e[0] === at).map(([a, b, v, p]) => {
      const col = v < 0 ? '#86bfd6' : '#f2a65a', sw = 1.4 + Math.abs(v) * 16, dash = p < .05 ? '' : 'stroke-dasharray="3 6"', A = P[a], B = P[b], num = (v < 0 ? '\u2212' : '+') + Math.abs(v).toFixed(2);
      if (a === b) { const s = A[1] < 150 ? -1 : 1, y = A[1] + s * R; return `<path d="M${A[0] - 15} ${y - s * 4}C${A[0] - 34} ${y + s * 42} ${A[0] + 34} ${y + s * 42} ${A[0] + 15} ${y - s * 4}" fill="none" stroke="${col}" stroke-width="${sw}"/><text class="hi" x="${A[0] + (A[0] > w / 2 ? -34 : 34)}" y="${y + s * 24 + 4}" text-anchor="${A[0] > w / 2 ? 'end' : 'start'}">${num}</text>`; }
      const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, s = [A[0] + ux * (R + 4), A[1] + uy * (R + 4)], e = [B[0] - ux * (R + 12), B[1] - uy * (R + 12)], mx = s[0] + (e[0] - s[0]) * .42, my = s[1] + (e[1] - s[1]) * .42;
      return `<path d="M${s}L${e}" stroke="${col}" stroke-width="${sw}" ${dash} opacity="${p < .05 ? 1 : .55}"/><path d="M${e[0] + ux * 9} ${e[1] + uy * 9}L${e[0] - uy * 6} ${e[1] + ux * 6}L${e[0] + uy * 6} ${e[1] - ux * 6}Z" fill="${col}" opacity="${p < .05 ? 1 : .55}"/><text class="${p < .05 ? 'hi' : ''}" x="${mx + (dy ? 10 : 0)}" y="${my + (dy ? 4 : -10)}" text-anchor="${dy ? 'start' : 'middle'}">${num}</text>`;
    }).join('');
    box.innerHTML = `<svg viewBox="0 0 ${w} ${H}" height="${H}" role="img" aria-label="Network of pain, fatigue, stress and movement">${lines}${N.map((n, i) => `<g class="step${i === at ? ' at' : ''}" transform="translate(${P[i]})"><circle r="${R}"/><text class="nr" y="5" text-anchor="middle" style="font-size:13.5px">${n}</text></g>`).join('')}</svg>`;
    $$('.step', el).forEach((s, i) => { s.onclick = () => { at = i; draw(); }; });
    $('.info', el).innerHTML = `<p><b>${say[at]}</b></p><p>Click pain, fatigue, stress or movement to see what it predicts.</p>`;
  }
  return fit(box, draw);
}
