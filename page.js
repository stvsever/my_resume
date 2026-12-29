import { families, biases, emotions, pravda } from './data.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const NS = 'http://www.w3.org/2000/svg';
const svg = (w, h, body, label) => `<svg xmlns="${NS}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

/* A figure is drawn at the width it really has, so its text keeps its size on every screen. */
function figure(el, draw) {
  if (!el) return;
  const box = make('div'); el.prepend(box); let last = 0;
  new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w && w !== last) { last = w; box.innerHTML = draw(w); } }).observe(el);
}

/* ---------- blind spot: about 15.5 degrees beside the point you look at and a little below it */
{
  const field = $('[data-field]'), me = $('[data-me]'), cross = $('.cross'), gap = $('[data-gap]'), gone = $('[data-gone]');
  let first = true;
  const place = () => {
    const W = field.clientWidth, H = field.clientHeight, pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || Math.min(52, Math.max(18, W * 0.034));
    const x0 = pad + cross.clientWidth / 2 + 12, max = Math.min((W - x0 - pad) / 1.14, (H * 0.94) / 0.27), min = max * 0.42;
    if (first) { gap.value = Math.round(100 * (Math.min(max, 780) - min) / (max - min)); first = false; }
    const D = min + (max - min) * gap.value / 100, size = D * 0.27, y = H * 0.47;
    cross.style.cssText = `left:${x0}px;top:${y}px`;
    me.style.cssText = `left:${x0 + D}px;top:${Math.min(y + D * 0.03, H - size / 2 - 4)}px;width:${size}px;height:${size}px`;
  };
  gap.addEventListener('input', place); new ResizeObserver(place).observe(field);
  gone.addEventListener('click', () => {
    const on = gone.getAttribute('aria-pressed') !== 'true';
    gone.setAttribute('aria-pressed', on); gone.textContent = on ? 'Put yourself back' : 'You were gone';
    me.hidden = on; $('[data-how]').hidden = on; $('[data-after]').hidden = !on;
  });
}

/* ---------- the list that ranks itself */
{
  const TOPICS = { mind: 'The mind', feeds: 'Feeds and manipulation', clinic: 'Health', method: 'Method' };
  const list = $('[data-list]'), queue = $('[data-queue]'), box = $('[data-topics]'), title = $('[data-rank-title]'), text = $('[data-rank-text]');
  const items = $$('article', list).map((el, i) => ({
    el, i, name: el.dataset.name, date: el.dataset.date,
    t: Object.fromEntries(el.dataset.t.split(',').map(p => p.split(':')).map(([k, v]) => [k, +v])),
    li: null, seen: false,
  }));
  const N = items.length, secs = { mind: 0, feeds: 0, clinic: 0, method: 0 }, want = { mind: 5, feeds: 5, clinic: 5, method: 5 };
  const TEXT = {
    watch: ['This list is watching you', 'It measures how long each project stays in front of you and moves what you have not seen yet. Your feeds do this too. They rarely show it.'],
    you: ['This list does what you say', 'You set the weights and it stops measuring. Slide a subject to zero and it sinks to the bottom.'],
    date: ['This list follows the calendar', 'Newest first. It measures nothing and knows nothing about you.'],
  };
  let mode = 'watch', order = [...items], now = null, reads = {};

  for (const it of items) {
    it.why = make('p', { className: 'why' }); it.el.prepend(it.why);
    it.li = make('li', {}, make('span'), make('a', { href: '#' + it.el.id, textContent: it.name })); queue.append(it.li);
  }
  function topics() {
    box.replaceChildren(...Object.entries(TOPICS).map(([k, name]) => {
      const out = make('output'), row = make('label', { className: 'topic' }, make('span', { textContent: name }), out);
      if (mode === 'you') {
        const r = make('input', { type: 'range', min: 0, max: 10, value: want[k] });
        out.textContent = want[k]; r.addEventListener('input', () => { want[k] = +r.value; out.textContent = r.value; rank(true); }); row.append(r);
      } else { const bar = make('i'); row.append(bar); reads[k] = [out, bar]; }
      return row;
    }));
    box.hidden = mode === 'date'; meter();
  }
  const total = () => Object.values(secs).reduce((a, b) => a + b, 0);
  function meter() {
    if (mode !== 'watch') return; const top = Math.max(12, ...Object.values(secs));
    for (const k in reads) { reads[k][0].textContent = Math.round(secs[k]) + ' s'; reads[k][1].style.setProperty('--v', secs[k] / top); }
  }
  const prior = it => 0.42 * (1 - it.i / N);
  const score = it => {
    if (mode === 'date') return +it.date.replace('-', '') - it.i / 100;
    let s = 0; const sum = mode === 'you' ? 10 : Math.max(8, total());
    for (const k in it.t) s += it.t[k] * (mode === 'you' ? want[k] : secs[k]) / sum;
    return s + (mode === 'you' ? prior(it) / 20 : prior(it));
  };
  function reason(it, place) {
    if (mode === 'date') return `Shown ${nth(place)}: ${new Date(it.date + '-15').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}.`;
    if (mode === 'you') return `Shown ${nth(place)} by your weights.`;
    const up = it.i + 1 - place, k = Object.keys(it.t).sort((a, b) => it.t[b] * secs[b] - it.t[a] * secs[a])[0];
    if (up > 0 && secs[k] > 1) return `Shown ${nth(place)}. <b>You spent ${Math.round(secs[k])} seconds on ${TOPICS[k].toLowerCase()}, so this moved up ${up}.</b>`;
    if (up < 0) return `Shown ${nth(place)}. I had it ${nth(it.i + 1)}; what you kept reading went first.`;
    return `Shown ${nth(place)}, where I put it.`;
  }
  function paint() {
    const old = new Map(items.map(it => [it, it.li.offsetTop])); queue.append(...order.map(it => it.li));
    order.forEach((it, k) => {
      const li = it.li, up = it.i - k; li.firstChild.textContent = k + 1;
      li.className = (it.seen ? 'seen ' : '') + (it === now ? 'now ' : '') + (mode === 'watch' && !it.seen && up > 0 ? 'moved' : '');
      li.lastChild.dataset.by = '+' + up;
      const d = old.get(it) - li.offsetTop; if (d && !calm) li.animate([{ translate: `0 ${d}px` }, { translate: '0 0' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (!it.seen || mode !== 'watch') it.why.innerHTML = reason(it, k + 1);
    });
  }
  /* What has been on screen stays where it is. Only the part below the window moves. */
  function rank(all) {
    const fixed = all ? [] : order.filter(it => it.seen), free = order.filter(it => all || !it.seen).sort((a, b) => score(b) - score(a) || a.i - b.i), next = [...fixed, ...free];
    if (next.some((it, k) => it !== order[k])) { order = next; list.append(...free.map(it => it.el)); }
    paint();
  }
  let tick = 0, last = performance.now();
  setInterval(() => {
    const t = performance.now(), dt = Math.min(1, (t - last) / 1000); last = t; if (document.hidden) return;
    const H = innerHeight, mid = H * 0.5, was = now; now = null; let fresh = false;
    for (const it of items) {
      const r = it.el.getBoundingClientRect(); if (r.top < mid && r.bottom > mid) now = it;
      if (!it.seen && r.top < H) { it.seen = true; fresh = true; }
    }
    if (mode === 'watch' && now) { for (const k in now.t) secs[k] += dt * now.t[k]; meter(); }
    if (++tick % 8 === 0 && mode === 'watch' && now) rank(false); else if (was !== now || fresh) paint();
  }, 250);
  $$('input[name=mode]').forEach(r => r.addEventListener('change', () => {
    mode = r.value; [title.textContent, text.textContent] = TEXT[mode]; topics();
    if (mode === 'watch') { for (const k in secs) secs[k] = 0; } for (const it of items) it.seen = false;
    rank(true); $('#work').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  }));
  topics(); paint();
}

/* ---------- emotions and thinking errors */
{
  const pick = $('[data-emo-pick]'), bars = $('[data-emo-bars]'), cap = $('[data-emo-cap]');
  pick.append(...Object.keys(emotions).map(e => make('option', { textContent: e }))); pick.value = 'anxious';
  const rows = families.map(f => { const i = make('i'); bars.append(make('div', { className: 'row' }, make('span', { textContent: f }), make('span', { className: 'track' }, i))); return i; });
  const show = () => {
    const v = emotions[pick.value], low = x => biases[x].toLowerCase();
    rows.forEach((i, k) => { i.style.setProperty('--w', Math.abs(v[k]) * 0.122); i.className = v[k] < 0 ? 'neg' : ''; });
    cap.textContent = `Red goes up, blue goes down, compared with a neutral mood. Strongest rise: ${low(v[11])} and ${low(v[12])}. Strongest fall: ${low(v[13])}. These are averages of five language models, so this is a hypothesis about people in general and no reading of you.`;
  };
  pick.addEventListener('change', show); show();
}

/* ---------- FeedPilot as a scan path */
figure($('[data-scan]'), w => {
  const rows = [[.62, 0], [.8, 1], [.5, 0], [.7, 0], [.88, 1], [.56, 0], [.74, 1], [.6, 0]], h = 46, H = rows.length * h + 8; let s = '', pts = [];
  rows.forEach(([l, fit], k) => {
    const y = k * h + 14; s += `<rect x="0" y="${y}" width="${w * l}" height="7" fill="${fit ? '#0b0b0b' : '#fff'}"/><rect x="0" y="${y + 13}" width="${w * l * (0.55 + (k % 3) * 0.12)}" height="7" fill="${fit ? '#0b0b0b' : '#fff'}"/>`;
    pts.push([w * (fit ? .42 + (k % 2) * .16 : .2 + (k % 3) * .07), y + 10, fit ? 21 + (k % 3) * 3 : 4.5]);
  });
  s += `<polyline fill="none" stroke="#b3001b" stroke-width="2" points="${pts.map(p => p.slice(0, 2)).join(' ')}"/>` + pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="#b3001b" fill-opacity="${p[2] > 9 ? .82 : 1}"/>`).join('');
  return svg(w, H, s, 'Scan path over a feed: long stops on three posts that fit the goal, short passes over the others');
});

/* ---------- Pravda network, articles per hour */
figure($('[data-pravda]'), w => {
  const h = Math.max(220, Math.min(340, w * 0.34)), L = 0, B = 30, n = pravda.length, top = 1500, X = k => L + k * (w - L) / n, Y = v => (h - B) * (1 - v / top) + 0;
  const step = c => pravda.map((p, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(p[c]).toFixed(1)}H${X(k + 1).toFixed(1)}`).join(''), a = 38, z = 49;
  let gap = `M${X(a)} ${Y(pravda[a][1])}`; for (let k = a; k < z; k++) gap += `L${X(k)} ${Y(pravda[k][1])}H${X(k + 1)}`; for (let k = z - 1; k >= a; k--) gap += `L${X(k + 1)} ${Y(pravda[k][0])}H${X(k)}`;
  const days = [[12, 'Sat 10 Oct'], [36, 'Sun 11 Oct'], [60, 'Mon 12 Oct']].map(([k, t]) => [k, w < 560 ? t.slice(4) : t]).map(([k, d]) => `<path d="M${X(k)} 0V${h - B + 6}" stroke="#0b0b0b" stroke-opacity=".28"/><text x="${X(k) + 6}" y="${h - 8}">${d}</text>`).join('');
  const tx = X(30.6) + 4, small = w < 560;
  return svg(w, h, `${days}<path d="M0 ${Y(1000)}H${w}" stroke="#fff"/><text x="${X(12) + 6}" y="${Y(1000) - 7}">${small ? '1,000' : '1,000 articles an hour'}</text><path d="${gap}Z" fill="#b3001b"/><path d="${step(1)}" fill="none" stroke="#fff" stroke-width="2.5"/><path d="${step(0)}" fill="none" stroke="#0b0b0b" stroke-width="2.5"/><text class="b" x="${tx}" y="${Y(1390)}">Eleven hours</text><text class="b" x="${tx}" y="${Y(1390) + 18}">${small ? 'too low' : 'below expectation'}</text>`, 'Articles per hour on the Pravda network from 9 to 12 October 2026, with eleven hours below the expected number on 11 October');
});

/* ---------- one average, many people */
figure($('[data-spread]'), w => {
  const small = w < 560, h = small ? 190 : 150, X = v => 12 + (v + 0.72) / 1.3 * (w - 24), y = small ? 96 : 74;
  const end = (v, a, b, anchor) => `<circle cx="${X(v)}" cy="${y}" r="11"/><text class="b" x="${X(v) + (anchor === 'start' ? -11 : 11)}" y="${y + 36}" text-anchor="${anchor}">${a}</text><text x="${X(v) + (anchor === 'start' ? -11 : 11)}" y="${y + 55}" text-anchor="${anchor}">${b}</text>`;
  return svg(w, h, `<path d="M${X(-.68)} ${y}H${X(.54)}" stroke="#0b0b0b" stroke-width="3"/><path d="M${X(0)} ${y - 30}V${y + 14}" stroke="#b3001b" stroke-width="9"/><text class="b" x="${X(0)}" y="${y - 40}" text-anchor="middle">the average of the group: 0.00</text>${end(-.68, 'one person: \u22120.68', 'after pain, less movement', 'start')}${end(.54, 'another: +0.54', small ? 'more movement' : 'after pain, more movement', 'end')}`, 'The average effect of pain on movement is 0.00; individual effects run from minus 0.68 to plus 0.54');
});

/* ---------- 200 people */
{ const g = make('div', { className: 'grid', role: 'img', ariaLabel: '145 of 200 dots are black' }); for (let i = 0; i < 200; i++) g.append(make('i', { className: i < 145 ? '' : 'miss' })); $('[data-dots]').prepend(g); }

/* ---------- Breakout Scale, from the report */
{
  const G = [['States and their allies', [['Russia, in the Central African Republic', 4], ['Iran', 3], ['United Arab Emirates', 3], ['Russian state media', 0]]], ['Influence for hire', [['France, on six continents', 2], ['Turkey, aimed at Malaysia', 2]]], ['Domestic and opposition', [['Bangladesh', 3], ['Iranian opposition in exile', 2], ['Kenya', 1]]]];
  $('[data-steps]').innerHTML = '<table>' + G.map(([g, r]) => `<tr class="g"><th colspan="2">${g}</th></tr>` + r.map(([n, v]) => `<tr><td>${n}</td><td>${v ? `<span class="sq" role="img" aria-label="step ${v} of 6">${[1, 2, 3, 4, 5, 6].map(i => `<i class="${i <= v ? 'on' : ''}"></i>`).join('')}</span>` : 'not rated'}</td></tr>`).join('')).join('') + '</table>';
}

/* ---------- 1,149 options, counted by hand */
figure($('[data-ticks]'), w => {
  const N = 1149, small = w < 560, gx = small ? 3.6 : 5, H = small ? 15 : 21, gw = gx * 4 + (small ? 7 : 10.5), per = Math.floor((w + gx * 1.6) / gw), rows = Math.ceil(N / 5 / per), rh = H + (small ? 8 : 11); let d = '', r = 5;
  const wob = () => { r = (r * 16807) % 2147483647; return (r / 2147483647 - 0.5) * 1.9; };
  for (let i = 0; i < N; i++) {
    const g = Math.floor(i / 5), k = i % 5, x = (g % per) * gw + 2, y = Math.floor(g / per) * rh + 2;
    d += k < 4 ? `M${(x + k * gx + wob()).toFixed(1)} ${(y + wob()).toFixed(1)}L${(x + k * gx + wob()).toFixed(1)} ${(y + H + wob()).toFixed(1)}` : `M${(x - gx * .8).toFixed(1)} ${(y + H * .78 + wob()).toFixed(1)}L${(x + gx * 3.8).toFixed(1)} ${(y + H * .2 + wob()).toFixed(1)}`;
  }
  return svg(w, rows * rh, `<path d="${d}" fill="none" stroke="#0b0b0b" stroke-width="${small ? 1.3 : 1.7}" stroke-linecap="round"/>`, '1,149 tally marks');
});

/* ---------- PHOENIX: every round starts closer to the person */
figure($('[data-loop]'), w => {
  const W = Math.min(w, 560), R = Math.min(W * 0.31, (w / 2 - 122) / 0.97 / 1.12 - 9), H = 2 * R + 96, cx = w / 2, cy = H / 2, turns = 3.2, st = ['complaint', 'measures', 'diary', 'what drives what', 'something to try', 'did it help?']; let p = '';
  const at = a => { const r = R * (1 - a / (turns * 2 * Math.PI)) + 9; return [cx + Math.sin(a) * r * 1.12, cy - Math.cos(a) * r]; };
  for (let a = 0; a < turns * 2 * Math.PI; a += 0.07) p += (p ? 'L' : 'M') + at(a).map(v => v.toFixed(1)).join(' ');
  const lab = st.map((t, k) => { const a = k * Math.PI / 3, [x, y] = at(a), s = Math.sin(a), c = Math.cos(a), an = Math.abs(s) < .1 ? 'middle' : s > 0 ? 'start' : 'end'; return `<circle cx="${x}" cy="${y}" r="7"/><text class="b" x="${x + (an === 'start' ? 14 : an === 'end' ? -14 : 0)}" y="${y + (an === 'middle' ? (c > 0 ? -17 : 28) : 5)}" text-anchor="${an}">${t}</text>`; }).join('');
  return svg(w, H, `<path d="${p}" fill="none" stroke="#0b0b0b" stroke-width="3"/>${lab}<circle cx="${cx}" cy="${cy}" r="13" fill="#b3001b"/>`, 'A spiral of six steps that narrows towards one person');
});

/* ---------- path */
{
  const A = 2017.4, Z = 2027.05, num = s => { const [y, m] = s.split('-').map(Number); return y + (m - 1) / 12; }, pc = v => (v - A) / (Z - A) * 100;
  $('[data-years]').innerHTML = [2018, 2020, 2022, 2024, 2026].map(y => `<i style="left:${pc(y)}%"></i><span style="left:${pc(y)}%">${y}</span>`).join('');
  $$('[data-chart] details').forEach(d => { const a = num(d.dataset.from), b = num(d.dataset.to), bar = $('.bar', d); bar.style.setProperty('--a', pc(a)); bar.style.setProperty('--b', pc(b) - pc(a)); });
}

/* ---------- the line in binary */
{
  const el = $('[data-bits]'), line = 'Do not disturb me, currently maximizing my agency.';
  el.append(...[...line].map(ch => { const b = ch.charCodeAt(0).toString(2).padStart(8, '0'), s = make('span', { textContent: b, ariaHidden: 'true' }); let t; s.addEventListener('pointerenter', () => { clearTimeout(t); s.textContent = ch === ' ' ? '\u00a0' : ch; s.className = 'on'; t = setTimeout(() => { s.textContent = b; s.className = ''; }, 2600); }); return s; }));
}
