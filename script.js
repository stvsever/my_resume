/* Page behaviour: theme, navigation, manuscripts and contact window. The brain is in brain.js. */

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
  let lastY = window.scrollY, jumpUntil = 0;
  function onScroll() {
    const y = window.scrollY, docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (docH > 0 ? (y / docH) * 100 : 0) + "%";
    if (nav) { nav.classList.toggle("is-scrolled", y > 20); if (y > lastY && y > 200 && performance.now() > jumpUntil) nav.classList.add("is-hidden"); else nav.classList.remove("is-hidden"); }
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  links.forEach((l) => l.addEventListener("click", () => { jumpUntil = performance.now() + 5000; })); /* keep the menu in place while the page travels to a section */
  ["wheel", "touchmove", "keydown"].forEach((t) => window.addEventListener(t, () => { jumpUntil = 0; }, { passive: true }));
  const sections = links.map((l) => document.querySelector(l.getAttribute("href"))).filter(Boolean);
  if (sections.length) {
    const obs = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) links.forEach((l) => {
      const on = l.getAttribute("href") === "#" + e.target.id;
      l.classList.toggle("is-active", on);
      if (on && l.parentElement.scrollWidth > l.parentElement.clientWidth) l.parentElement.scrollTo({ left: l.offsetLeft - 60, behavior: "smooth" });
    }); }), { rootMargin: "-40% 0px -55% 0px" });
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
   THEME: dark by default, the visitor's choice is remembered
   ========================================================= */
function setupTheme() {
  const root = document.documentElement, btn = document.querySelector("[data-theme-toggle]");
  const meta = document.querySelector("meta[name=theme-color]");
  function show(name) {
    if (name === "light") root.dataset.theme = "light"; else delete root.dataset.theme;
    const other = name === "light" ? "Dark theme" : "Light theme";
    btn?.setAttribute("aria-label", other); btn?.setAttribute("title", other);
    if (meta) meta.content = name === "light" ? "#f4f6fb" : "#05070e";
    BrainField && BrainField.theme(name);
  }
  show(root.dataset.theme === "light" ? "light" : "dark");
  btn?.addEventListener("click", () => {
    const name = root.dataset.theme === "light" ? "dark" : "light";
    show(name);
    try { localStorage.setItem("theme", name); } catch { /* private window: the choice lasts until the page closes */ }
  });
}

/* =========================================================
   EXPERIENCE: a role wakes the brain behind it
   ========================================================= */
function setupWork() {
  if (!BrainField || reduceMotion) return;
  document.querySelectorAll(".work li").forEach((li) => li.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "touch") BrainField.ignite(e.clientX, e.clientY);
  }));
}

/* =========================================================
   MANUSCRIPT RADAR: built from the list below it, so all text is in index.html
   ========================================================= */
const LINK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>';
const GROUP_COLOR = { cyber: "var(--violet)", health: "var(--mint)", ai: "var(--cyan)" };
const GH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0-3 18.52c.48.1.66-.2.66-.46v-1.72c-2.68.58-3.24-1.14-3.24-1.14-.44-1.1-1.06-1.4-1.06-1.4-.86-.58.06-.58.06-.58.96.08 1.46.98 1.46.98.84 1.46 2.22 1.04 2.76.8.08-.62.32-1.04.58-1.28-2.14-.24-4.4-1.08-4.4-4.76 0-1.06.38-1.92.98-2.6-.1-.24-.42-1.24.1-2.56 0 0 .8-.26 2.62.98A9 9 0 0 1 12 5.46c.82 0 1.64.1 2.42.32 1.82-1.24 2.62-.98 2.62-.98.52 1.32.2 2.32.1 2.56.62.68.98 1.54.98 2.6 0 3.7-2.26 4.52-4.42 4.76.34.3.66.9.66 1.82v2.7c0 .26.18.56.68.46A9.5 9.5 0 0 0 12 2.5Z"/></svg>';

function setupRadar() {
  const radar = document.querySelector("[data-radar]");
  const blipsWrap = document.querySelector("[data-blips]");
  const detail = document.querySelector("[data-detail]");
  if (!radar || !blipsWrap || !detail) return;
  const rows = [...document.querySelectorAll("[data-paper]")];
  const PAPERS = rows.map((li) => ({
    short: li.dataset.short, group: li.dataset.group, page: li.dataset.page,
    title: li.querySelector("h3").textContent.trim(), text: li.querySelector("p").textContent.trim(), url: li.querySelector("a").href,
  }));
  const N = PAPERS.length, R = 50;
  const blips = PAPERS.map((p, i) => {
    const ang = -90 + i * (360 / N), rad = (ang * Math.PI) / 180;
    const x = 50 + R * Math.cos(rad), y = 50 + R * Math.sin(rad);
    const btn = document.createElement("button");
    btn.className = "blip" + (x < 49 ? " left" : "");
    btn.type = "button"; btn.style.left = x + "%"; btn.style.top = y + "%";
    btn.style.setProperty("--bc", GROUP_COLOR[p.group]);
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
      `<div class="detail-card" style="--bc:${GROUP_COLOR[p.group]}">
        <h3>${p.title}</h3>
        <p>${p.text}</p>
        <a class="detail-fig" href="${p.url}" target="_blank" rel="noreferrer" tabindex="-1"><img alt="Title page of ${p.short}" decoding="async"></a>
        <a class="repo-link" href="${p.url}" target="_blank" rel="noreferrer">${repoPath(p.url)}</span><svg class="repo-arrow stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg></a>
      </div>`;
    const img = detail.querySelector(".detail-fig img");
    img.addEventListener("load", () => img.classList.add("loaded"));
    img.src = p.page;
    BrainField && BrainField.ignite(window.innerWidth * 0.5, window.innerHeight * 0.5);
  }
  rows.forEach((row, i) => row.querySelector("button").addEventListener("click", () => { select(i); document.querySelector(".radar-shell").scrollIntoView({ block: "center" }); }));
  select(0);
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
  setupTheme();
  BrainField && BrainField.start();
  setupHeroCore();
  setupRotator();
  setupNav();
  setupReveal();
  setupWork();
  setupRadar();
  setupContact();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
