import { field } from './field.js?v=9';
import * as fig from './figures.js?v=9';

// All text is in index.html. This file adds the brain, the project map, the figures and the tabs.
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const DRAW = { emotions: fig.emotion, feedpilot: fig.feed, susceptibility: fig.spread, compass: fig.compass, phoenix: fig.phoenix, simulation: fig.choices, 'walk-on': fig.walk };
const clamp = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v);

/* ---- projects ---- */
const explorer = $('.explorer'), side = $('.side'), brain = $('.brain'), narrow = matchMedia('(max-width: 1000px)');
const projects = $$('.stage').map(el => ({ el, id: el.id, name: el.dataset.name, net: +el.dataset.net }));
let stop = null, current = null, peek = -1;
for (const p of projects) {
  const b = p.button = document.createElement('button'); b.type = 'button'; b.className = 'pick dot'; b.textContent = p.name; b.style.cssText = p.el.style.cssText;
  b.onclick = () => show(p, true); b.onpointerenter = () => { peek = p.net; }; b.onpointerleave = () => { peek = -1; };
  p.el.before(b); p.el.hidden = true;
  const s = p.spot = document.createElement('button'); s.type = 'button'; s.className = 'spot'; s.tabIndex = -1; s.setAttribute('aria-hidden', 'true'); s.style.cssText = p.el.style.cssText; s.innerHTML = `<span>${p.name}</span>`;
  s.onclick = () => show(p, true); s.onpointerenter = b.onpointerenter; s.onpointerleave = b.onpointerleave; brain.append(s);
}
brain.hidden = false;
function show(p, asked) {
  if (p === current && asked && narrow.matches) { p.el.hidden = !p.el.hidden; p.button.setAttribute('aria-expanded', !p.el.hidden); return; }
  stop?.(); if (current) { current.el.hidden = true; $('.fig', current.el).textContent = ''; } current = p;
  projects.forEach(q => { q.button.setAttribute('aria-expanded', q === p); q.spot.classList.toggle('at', q === p); });
  narrow.matches ? p.button.after(p.el) : explorer.append(p.el);
  p.el.hidden = false; p.el.classList.remove('in'); void p.el.offsetWidth; p.el.classList.add('in'); stop = DRAW[p.id]($('.fig', p.el)); back?.redraw();
  if (!asked) return;
  back?.wave(p.net, 1.3); history.replaceState(null, '', '#' + p.id); if (narrow.matches) p.button.scrollIntoView({ block: 'start' });
}

/* ---- one brain for the whole page: behind the portrait, then the project map, then a network ---- */
const face = $('.face'), work = $('#projects'), contact = $('#contact'), ticks = projects.map(p => p.spot);
function pose() {
  const W = innerWidth, H = innerHeight, f = face.getBoundingClientRect(), b = brain.getBoundingClientRect(), c = contact.getBoundingClientRect().top, y = scrollY;
  const q = ease(clamp(y / Math.max(1, y + b.top - H * .74))), m = ease(clamp(1 - (c - H * .2) / (H * .55)));
  const A = [f.left + f.width * .5, f.top + f.width * .25, f.width * 1.08], B = [b.left + b.width / 2, b.top + b.height * .52, Math.min(b.width / 1.42, b.height / .86)], N = [W * (W < 900 ? .5 : .6), c + H * .42, Math.max(W * .34, H * .42)];
  const at = i => { const v = A[i] + (B[i] - A[i]) * q; return v + (N[i] - v) * m; };
  const dim = q < 1 ? Math.max(1 - q * 2.2, .3, (q - .72) * 3.5) : 1;
  return { x: at(0), y: at(1), r: at(2), m, dock: q, dim: Math.min(1, dim) * (1 - m * (W < 900 ? .5 : .15)), sel: q > .8 && m < .3 ? (peek >= 0 ? peek : current?.net ?? -1) : -1 };
}
const back = field($('#field'), pose, spots => {
  const b = brain.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return;
  const ready = pose().dock > .97; brain.classList.toggle('ready', ready); if (!ready) return;
  ticks.forEach((t, i) => { const [x, y, z] = spots[projects[i].net]; t.style.transform = `translate(${(x - b.left).toFixed(1)}px,${(y - b.top).toFixed(1)}px)`; t.style.opacity = z > .1 ? 1 : .25; });
});
if (!back) brain.hidden = true;
let grip = null; brain.onpointerdown = e => { grip = e.clientX; }; addEventListener('pointerup', () => { grip = null; });
addEventListener('pointermove', e => { if (grip == null) return; back?.turn((e.clientX - grip) * .008); grip = e.clientX; });

const wanted = () => projects.find(p => '#' + p.id === location.hash);
show(wanted() || projects[0]); narrow.addEventListener('change', () => show(current));
if (wanted()) requestAnimationFrame(() => work.scrollIntoView());
addEventListener('hashchange', () => { const p = wanted(); if (p) { show(p); work.scrollIntoView(); } });

/* ---- manuscripts ---- */
const paper = $('[data-paper]'), papers = $$('[data-papers] li');
function read(i) {
  const li = papers[i], a = $('a', li), url = a.href; papers.forEach((l, k) => $('a', l).setAttribute('aria-current', k === i));
  paper.innerHTML = `<a href="${url}" class="in"><img src="assets/pages/${li.dataset.img}.webp" alt="First page: ${$('b', a).textContent.replace(/"/g, '')}" loading="lazy"></a><div class="in"><p>${$('p', li).textContent}</p><p><a class="btn quiet" href="${url}">${url.includes('skepp') ? 'Read the article' : 'Paper and code'}</a></p></div>`;
}
papers.forEach((li, i) => { $('p', li).hidden = true; $('a', li).onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); read(i); if (narrow.matches) paper.scrollIntoView({ block: 'nearest' }); }; });
paper.hidden = false; read(0);

/* ---- tabs and menu ---- */
const tabs = $$('[role=tab]'), tab = t => tabs.forEach(b => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = !on; });
tabs.forEach((t, i) => { t.onclick = () => tab(t); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; tab(n); n.focus(); } }; });
const nav = $('.nav'), links = $$('.nav nav a'), parts = links.map(a => $(a.getAttribute('href')));
const mark = () => { const h = innerHeight; nav.classList.toggle('on', scrollY > 30); const end = scrollY + h > document.documentElement.scrollHeight - 40, here = scrollY < h * .4 ? null : end ? parts.at(-1) : parts.filter(s => s.getBoundingClientRect().top < h * .4).at(-1); links.forEach((a, i) => a.classList.toggle('here', parts[i] === here)); };
addEventListener('scroll', mark, { passive: true }); mark();
