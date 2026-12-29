/* Page behaviour: navigation, tabs, manuscripts and contact window. The brain is in brain.js. */

/* =========================================================
   HERO PORTRAIT: pointer tilt + scroll recede
   ========================================================= */
function setupHeroCore() {
  const core = document.querySelector("[data-core]");
  const hero = document.querySelector(".hero");
  if (!core || reduceMotion) return;
  let px = 0, py = 0, ticking = false;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(apply); } }
  function apply() {
    ticking = false;
    const prog = hero ? cl(window.scrollY / Math.max(hero.offsetHeight, 1), 0, 1) : 0;
    core.style.transform = `translateY(${prog * -30}px) perspective(1100px) rotateX(${-py * 4}deg) rotateY(${px * 5}deg) scale(${1 - prog * 0.12})`;
    core.style.opacity = String(1 - prog * 0.7);
  }
  window.addEventListener("pointermove", (e) => { px = e.clientX / window.innerWidth - 0.5; py = e.clientY / window.innerHeight - 0.5; schedule(); }, { passive: true });
  window.addEventListener("scroll", schedule, { passive: true });
  apply();
}

/* =========================================================
   FOCUS ROTATOR (brackets hug the active word)
   ========================================================= */
function setupRotator() {
  const rot = document.querySelector("[data-rotator]");
  if (!rot) return;
  const items = [...rot.children];
  if (!items.length) return;
  let i = 0;
  const fit = () => { rot.style.width = (items[i].offsetWidth + 4) + "px"; };
  requestAnimationFrame(fit); setTimeout(fit, 400);
  window.addEventListener("resize", fit);
  if (items.length < 2 || reduceMotion) return;
  setInterval(() => {
    items[i].classList.remove("is-active"); items[i].classList.add("is-out");
    const prev = i; i = (i + 1) % items.length;
    items[i].classList.remove("is-out"); items[i].classList.add("is-active");
    fit();
    setTimeout(() => items[prev].classList.remove("is-out"), 500);
  }, 2600);
}

/* =========================================================
   NAV + SCROLL PROGRESS
   ========================================================= */
function setupNav() {
  const nav = document.querySelector("[data-nav]");
  const progress = document.querySelector("[data-progress]");
  const links = [...document.querySelectorAll("[data-navlink]")];
  let lastY = window.scrollY;
  function onScroll() {
    const y = window.scrollY, docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (docH > 0 ? (y / docH) * 100 : 0) + "%";
    if (nav) { nav.classList.toggle("is-scrolled", y > 20); if (y > lastY && y > 200) nav.classList.add("is-hidden"); else nav.classList.remove("is-hidden"); }
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const sections = links.map((l) => document.querySelector(l.getAttribute("href"))).filter(Boolean);
  if (sections.length) {
    const obs = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === "#" + e.target.id)); }), { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach((s) => obs.observe(s));
  }
}

/* =========================================================
   REVEAL
   ========================================================= */
function setupReveal() {
  const items = document.querySelectorAll("[data-reveal]");
  const obs = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-visible"); obs.unobserve(e.target); } }), { threshold: 0.01 });
  items.forEach((it) => obs.observe(it));
  setTimeout(() => items.forEach((it) => { const r = it.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) it.classList.add("is-visible"); }), 120);
}

/* =========================================================
   PROFILE MATRIX
   ========================================================= */
function setupMatrix() {
  const tabs = [...document.querySelectorAll(".m-tab")];
  const panels = [...document.querySelectorAll(".m-panel")];
  const indicator = document.querySelector("[data-indicator]");
  if (!tabs.length) return;
  function moveIndicator(tab) { if (indicator) { indicator.style.width = tab.offsetWidth + "px"; indicator.style.transform = `translateX(${tab.offsetLeft - 6}px)`; } }
  function activate(tab) {
    tabs.forEach((t) => { const on = t === tab; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", String(on)); });
    const key = tab.dataset.profile;
    panels.forEach((p) => { const on = p.dataset.panel === key; p.hidden = !on; p.classList.toggle("is-active", on); });
    moveIndicator(tab);
  }
  tabs.forEach((tab) => tab.addEventListener("click", () => { activate(tab); const r = tab.getBoundingClientRect(); BrainField && BrainField.ignite(r.left + r.width / 2, r.top + r.height / 2); }));
  const initial = tabs.find((t) => t.classList.contains("is-active")) || tabs[0];
  requestAnimationFrame(() => moveIndicator(initial));
  window.addEventListener("resize", () => { const a = tabs.find((t) => t.classList.contains("is-active")); if (a) moveIndicator(a); });
}

/* =========================================================
   MANUSCRIPT RADAR
   ========================================================= */
const PAPERS = [
  {
    "short": "Cyber-manipulation",
    "year": 2026,
    "kind": "Multi-agent simulation",
    "cat": "cyber",
    "title": "Inter-individual Differences in Susceptibility to Cyber-manipulation of Political Opinions",
    "summary": "Ontology-based simulation of how political opinions shift under manipulation, for individuals and within an exposure network.",
    "tags": [
      "Cyberpsychology",
      "Opinion dynamics",
      "Ontology"
    ],
    "repo": "https://github.com/stvsever/research_paper_on_cybermanipulation_susceptibility",
    "img": "assets/papers/susceptibility.webp"
  },
  {
    "short": "Fibromyalgia EMA",
    "year": 2026,
    "kind": "EMA network analysis",
    "cat": "health",
    "title": "“Walk on”: A Health Psychology Perspective on Physical Activity in Fibromyalgia",
    "summary": "Temporal network analysis of 1,474 diary assessments combined with wrist-worn accelerometer data.",
    "tags": [
      "EMA",
      "Fibromyalgia",
      "mlVAR"
    ],
    "repo": "https://github.com/stvsever/research_paper_on_physical_activity_in_fibromyalgia_patients",
    "img": "assets/papers/fibromyalgia.webp"
  },
  {
    "short": "PHOENIX Engine",
    "year": 2026,
    "kind": "Master's thesis",
    "cat": "ai",
    "title": "Toward Next-Generation Mental Health Applications: an Adaptive Approach to Idiographic Modelling by Leveraging Ontology-Based Agentic AI",
    "summary": "Agents that model one person at a time and design a matching intervention.",
    "tags": [
      "AI agent",
      "Mental health",
      "Ontology"
    ],
    "repo": "https://github.com/stvsever/ThesisMaster",
    "img": "assets/papers/phoenix.webp"
  },
  {
    "short": "COMPASS Engine",
    "year": 2026,
    "kind": "Multimodal prediction",
    "cat": "ai",
    "title": "Leveraging Pre-Trained Knowledge of Large Language Models: Toward a Scalable Multi-Modal Approach for Deep Phenotypic Prediction of Neuropsychiatric Disorders",
    "summary": "Six agents that predict disorders from brain and health data and check each other.",
    "tags": [
      "Predictive AI",
      "Neuroimaging",
      "Multi-agent"
    ],
    "repo": "https://github.com/stvsever/COMPASS-Engine",
    "img": "assets/papers/compass.webp"
  },
  {
    "short": "Cognitive bias grid",
    "year": 2026,
    "kind": "Bias mapping",
    "cat": "cyber",
    "title": "Cognitive Bias Vulnerability Across Emotional States in Cyber-Relevant Decision Contexts",
    "summary": "How 239 emotional states shift 258 biases, rated by five language models and compared with a meta-analysis of human experiments.",
    "tags": [
      "Cognitive bias",
      "Emotion",
      "Cybersecurity"
    ],
    "repo": "https://github.com/stvsever/research_paper_on_cognitive_biases_across_emotional_states_cyberrelevant",
    "img": "assets/papers/cognitive_bias.webp"
  },
  {
    "short": "SKEPP article",
    "year": 2025,
    "kind": "SKEPP Magazine article",
    "cat": "cyber",
    "title": "Epistemic Black Holes: How Unfalsifiable Reasoning Fuels Cognitive Perseveration",
    "summary": "On reasoning styles that cannot be refuted, and how they keep people stuck. In Dutch.",
    "tags": [
      "Falsifiability",
      "Perseveration",
      "Science communication"
    ],
    "repo": "https://skepp.be/kritisch-denken/magazine-2025-04-bronnen",
    "img": "assets/papers/skepp.webp"
  },
  {
    "short": "Maladaptive perseveration",
    "year": 2025,
    "kind": "Experimental study",
    "cat": "cyber",
    "title": "A New Perspective on Maladaptive Perseveration: the Impact of Unfalsifiable Belief Systems on Insightful Reasoning",
    "summary": "An experiment with 60 participants on arguing from irrefutable positions and solving insight problems afterwards.",
    "tags": [
      "Psychology",
      "Neuroscience",
      "Reasoning"
    ],
    "repo": "https://github.com/stvsever/research_paper_on_unfalsifiability",
    "img": "assets/papers/unfalsifiability.webp"
  }
];
const LINK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>';
const CAT_COLOR = { cyber: "var(--violet)", health: "var(--mint)", ai: "var(--cyan)" };
const GH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0-3 18.52c.48.1.66-.2.66-.46v-1.72c-2.68.58-3.24-1.14-3.24-1.14-.44-1.1-1.06-1.4-1.06-1.4-.86-.58.06-.58.06-.58.96.08 1.46.98 1.46.98.84 1.46 2.22 1.04 2.76.8.08-.62.32-1.04.58-1.28-2.14-.24-4.4-1.08-4.4-4.76 0-1.06.38-1.92.98-2.6-.1-.24-.42-1.24.1-2.56 0 0 .8-.26 2.62.98A9 9 0 0 1 12 5.46c.82 0 1.64.1 2.42.32 1.82-1.24 2.62-.98 2.62-.98.52 1.32.2 2.32.1 2.56.62.68.98 1.54.98 2.6 0 3.7-2.26 4.52-4.42 4.76.34.3.66.9.66 1.82v2.7c0 .26.18.56.68.46A9.5 9.5 0 0 0 12 2.5Z"/></svg>';

function setupRadar() {
  const radar = document.querySelector("[data-radar]");
  const blipsWrap = document.querySelector("[data-blips]");
  const detail = document.querySelector("[data-detail]");
  if (!radar || !blipsWrap || !detail) return;
  const rows = [...document.querySelectorAll("[data-paper]")];
  const N = PAPERS.length, R = 47;
  const blips = PAPERS.map((p, i) => {
    const ang = -90 + i * (360 / N), rad = (ang * Math.PI) / 180;
    const x = 50 + R * Math.cos(rad), y = 50 + R * Math.sin(rad);
    const btn = document.createElement("button");
    btn.className = "blip" + (x < 49 ? " left" : "");
    btn.type = "button"; btn.style.left = x + "%"; btn.style.top = y + "%";
    btn.style.setProperty("--bc", CAT_COLOR[p.cat]);
    btn.style.setProperty("--pd", (-(((ang + 90) % 360) / 360) * 8).toFixed(2) + "s");
    btn.setAttribute("aria-label", p.title);
    btn.innerHTML = `<span class="blip-dot"></span><span class="blip-label">${p.short}</span>`;
    btn.addEventListener("click", () => select(i));
    blipsWrap.appendChild(btn);
    return btn;
  });
  const repoPath = (url) => url.startsWith("https://github.com/stvsever/")
    ? `${GH_SVG}<span class="repo-path">github.com/stvsever/<b>${url.replace("https://github.com/stvsever/", "")}</b>`
    : `${LINK_SVG}<span class="repo-path">${url.replace(/^https:\/\/(.*\/)([^/]+)$/, "$1<b>$2</b>")}`;
  function select(i) {
    const p = PAPERS[i];
    blips.forEach((b, k) => b.classList.toggle("is-active", k === i));
    rows.forEach((b, k) => b.classList.toggle("is-active", k === i));
    detail.innerHTML =
      `<div class="detail-card" style="--bc:${CAT_COLOR[p.cat]}">
        <div class="detail-top"><span class="detail-year">${p.year}</span><span class="detail-kind">${p.kind}</span></div>
        <h3>${p.title}</h3>
        <p>${p.summary}</p>
        <div class="detail-fig"><img alt="Title page" decoding="async"></div>
        <div class="detail-tags">${p.tags.map((t) => `<span>${t}</span>`).join("")}</div>
        <a class="repo-link" href="${p.repo}" target="_blank" rel="noreferrer">${repoPath(p.repo)}</span><svg class="repo-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg></a>
      </div>`;
    const img = detail.querySelector(".detail-fig img");
    img.addEventListener("load", () => img.classList.add("loaded"));
    img.src = p.img;
    BrainField && BrainField.ignite(window.innerWidth * 0.5, window.innerHeight * 0.5);
  }
  rows.forEach((row, i) => row.addEventListener("click", () => { select(i); document.querySelector(".radar-shell").scrollIntoView({ block: "center" }); }));
  select(0);
}

/* =========================================================
   PROJECTS
   ========================================================= */
function setupProjects() {
  const tabs = [...document.querySelectorAll(".cap-tab")];
  const panels = [...document.querySelectorAll(".cap-panel")];
  if (!tabs.length) return;
  tabs.forEach((tab) => tab.addEventListener("click", () => {
    const key = tab.dataset.cap;
    tabs.forEach((t) => { const on = t === tab; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", String(on)); });
    panels.forEach((p) => { const on = p.dataset.capPanel === key; p.hidden = !on; p.classList.toggle("is-active", on); });
    const r = tab.getBoundingClientRect(); BrainField && BrainField.ignite(r.left + r.width / 2, r.top + r.height / 2);
  }));
}

/* =========================================================
   CONTACT
   ========================================================= */
function setupContact() {
  const overlay = document.querySelector("[data-contact-overlay]");
  const toggles = [...document.querySelectorAll("[data-contact-toggle]")];
  const closeBtn = document.querySelector("[data-contact-close]");
  const status = document.querySelector("[data-copy-status]");
  if (!overlay) return;
  let lastFocus = null;
  function setOpen(open) {
    overlay.hidden = !open;
    toggles.forEach((t) => t.setAttribute("aria-expanded", String(open)));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) { lastFocus = document.activeElement; overlay.querySelector(".contact-card")?.focus(); BrainField && BrainField.ignite(window.innerWidth * 0.5, window.innerHeight * 0.4); }
    else if (lastFocus) lastFocus.focus();
  }
  toggles.forEach((t) => t.addEventListener("click", () => setOpen(overlay.hidden)));
  closeBtn?.addEventListener("click", () => setOpen(false));
  overlay.addEventListener("click", (e) => { if (e.target === overlay) setOpen(false); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) setOpen(false); });
  [...document.querySelectorAll("[data-copy]")].forEach((btn) => btn.addEventListener("click", async () => {
    const val = btn.dataset.copy || ""; let ok = true;
    try { await navigator.clipboard.writeText(val); } catch { ok = false; }
    if (status && !overlay.hidden) status.textContent = ok ? `Copied ${val}` : val;
    const act = btn.querySelector(".cf-act");
    if (act) { act.textContent = "copied"; setTimeout(() => (act.textContent = btn.tagName === "A" ? "open" : "copy"), 1400); }
    if (btn.classList.contains("quick-copy")) { const lbl = btn.querySelector(".cq-label"); if (lbl) { const t0 = lbl.textContent; lbl.textContent = "copied to clipboard"; setTimeout(() => (lbl.textContent = t0), 1400); } }
  }));
}

/* =========================================================
   INIT
   ========================================================= */
function init() {
  BrainField && BrainField.start();
  setupHeroCore();
  setupRotator();
  setupNav();
  setupReveal();
  setupMatrix();
  setupRadar();
  setupProjects();
  setupContact();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
