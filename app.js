// Renders the shot grid (index.html) and the case study page (project.html) from window.PROJECTS (data.js).
const P = window.PROJECTS || [];
// cases.js holds the cleaned titles and accurate tags; they replace the scraped ones everywhere.
P.forEach(p => { const c = (window.CASES || {})[p.slug]; if (c) { p.title = c.title || p.title; p.tags = c.tags || p.tags; } });
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const name = t => t.split(":")[0].trim();
const sub = t => t.includes(":") ? t.slice(t.indexOf(":") + 1).trim() : "";
const kind = p => p.tags.includes("dashboard") ? "Dashboard" : { web: "Website", app: "App", brand: "Branding" }[p.type];
// .mp4/.webm sources render as a muted looping video (browsers block autoplay with sound); reduced-motion users get controls instead.
// snd adds a mute toggle, only for clips marked "sound": true in data.js; leave it off inside links, where a button is not allowed.
const img = (im, alt, eager, snd) => (snd = snd && im.sound, /\.(mp4|webm)$/i.test(im.src))
  ? (snd ? `<span class="vid">` : "") + `<video src="${im.src}" width="${im.w}" height="${im.h}" aria-label="${esc(alt)}" muted loop playsinline preload="metadata"${reduce ? " controls" : " autoplay"}></video>`
    + (snd ? `<button class="snd" type="button" aria-label="Unmute video" aria-pressed="false"><i class="ph ph-speaker-slash" aria-hidden="true"></i></button></span>` : "")
  : `<img src="${im.src}" width="${im.w}" height="${im.h}" alt="${esc(alt)}" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
document.addEventListener("click", e => {
  const b = e.target.closest(".snd"); if (!b) return;
  const v = b.previousElementSibling; v.muted = !v.muted; if (!v.muted) v.play();
  b.setAttribute("aria-pressed", String(!v.muted)); b.setAttribute("aria-label", v.muted ? "Unmute video" : "Mute video");
  b.firstElementChild.className = `ph ph-speaker-${v.muted ? "slash" : "high"}`;
});

const shot = (p, i) => `
  <a class="shot" href="project.html#${p.slug}" aria-label="${esc(p.title)}">
    <figure${Math.abs(p.thumb.w / p.thumb.h - 1200 / 938) > .01 ? ` class="fit" style="background-image:url('${p.thumb.src}')"` : ""}>${img(p.thumb, p.title, i < 3)}
      <span class="peek"><span class="t">${esc(name(p.title))}<small>${esc(sub(p.title) || "Brand identity")}</small></span>
        <span class="chips" aria-hidden="true"><span class="chip">${kind(p)}</span><span class="chip round">↗</span></span></span>
    </figure>
  </a>`;

// Some browsers (iOS Safari, low-power mode) skip the autoplay attribute on injected videos: start them when visible.
function playVisible(root) {
  if (reduce || !("IntersectionObserver" in window)) return;
  const vo = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    // restart from the top each time it enters, so intros (holds, reveals) are always seen
    if (e.isIntersecting) { v.muted = true; v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.15 });
  root.querySelectorAll("video[autoplay]").forEach(v => vo.observe(v));
}
// Arrow keys step through projects; leave them alone in form fields and with modifiers (Alt+Left is browser Back).
const navKey = e => !(e.target.closest?.("input, textarea") || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey)
  && { ArrowRight: 1, ArrowLeft: -1 }[e.key];

/* ---------- index ---------- */
const grid = document.getElementById("grid");
if (grid) {
  const tabs = [...document.querySelectorAll(".tab")];
  tabs.forEach(t => {
    const f = t.dataset.filter;
    t.querySelector("span").textContent = f === "all" ? P.length : P.filter(p => p.type === f).length;
  });
  const hashFilter = { "#websites": "web", "#apps": "app", "#branding": "brand", "#ui-ux": "web" };  // #ui-ux: old links

  const q = document.getElementById("q");
  // Search looks at titles and tags only (descriptions are full of words like "approach" / "applications"),
  // matching whole words, plurals and a few synonyms, so "app" finds apps and nothing else.
  const words = p => [p.title, p.tags.join(" "), { web: "ui/ux ui ux", app: "ui/ux ui ux app product", brand: "branding brand identity logo" }[p.type]].join(" ")
    .toLowerCase().replace(/e-commerce/g, "ecommerce").split(/[^a-z0-9/]+/).flatMap(w => w.includes("/") ? [w, ...w.split("/")] : [w]).filter(Boolean);
  const SYN = { website: ["web", "landing"], websites: ["web", "landing"], site: ["web", "landing", "website"], ecommerce: ["shopping", "store"],
    shop: ["ecommerce", "store"], store: ["ecommerce", "shop"], brand: ["branding"], logos: ["logo", "wordmark"], application: ["app"], applications: ["app"] };
  const hit = (term, ws) => [term, ...(SYN[term] || [])].some(t => ws.some(w => w === t || w === t + "s" || t === w + "s" || (t.length >= 4 && w.startsWith(t))));
  const W = new Map(P.map(p => [p, words(p)]));
  let filter = hashFilter[location.hash] || "all";

  function show() {
    const terms = q.value.toLowerCase().replace(/e-commerce/g, "ecommerce").split(/\s+/).filter(Boolean);
    const list = P.filter(p => (filter === "all" || p.type === filter) && terms.every(t => hit(t, W.get(p))));
    grid.innerHTML = list.length ? list.map(shot).join("")
      : `<div class="empty"><p>No projects match "${esc(q.value)}".</p><button class="btn" type="button" id="clear">Show all work</button></div>`;
    tabs.forEach(t => t.setAttribute("aria-pressed", t.dataset.filter === filter));
    document.getElementById("clear")?.addEventListener("click", () => { q.value = ""; filter = "all"; sync(); show(); });
    playVisible(grid);
  }
  function sync() {
    const url = new URL(location.href);
    q.value.trim() ? url.searchParams.set("q", q.value.trim()) : url.searchParams.delete("q");
    url.hash = { all: "work", web: "websites", app: "apps", brand: "branding" }[filter];
    history.replaceState(null, "", url);
  }
  tabs.forEach(t => t.addEventListener("click", () => { filter = t.dataset.filter; sync(); show(); }));
  q.addEventListener("input", () => { sync(); show(); });
  q.form.addEventListener("submit", e => { e.preventDefault(); sync(); show(); document.getElementById("work").scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); });
  q.value = new URLSearchParams(location.search).get("q") || "";
  show();
  addEventListener("hashchange", () => { if (hashFilter[location.hash]) { filter = hashFilter[location.hash]; show(); } });
  // Remember tab, search and scroll spot so "Back" on a project page returns exactly here.
  document.addEventListener("click", e => {
    if (e.target.closest("a.shot")) try { sessionStorage.setItem("from", JSON.stringify({ url: location.pathname + location.search + location.hash, y: scrollY })); } catch {}
  });
  let backY = null;
  try { backY = sessionStorage.getItem("backY"); sessionStorage.removeItem("backY"); } catch {}
  if (backY !== null) scrollTo({ top: +backY, behavior: "instant" });  // instant: CSS smooth scroll would get cut short on load
  else if (q.value) document.getElementById("work").scrollIntoView();
}

/* ---------- case study (shared by the viewer on index.html and the standalone project.html) ---------- */
const UPWORK = "https://www.upwork.com/freelancers/saqibkl";
const out = (href, label, cls) => `<a class="btn ${cls}" href="${href}" target="_blank" rel="noopener">${label}</a>`;
function caseHTML(i) {
  const p = P[i], c = (window.CASES || {})[p.slug] || {};
  const about = (c.about || [p.desc].filter(Boolean)).map(t => `<p>${esc(t)}</p>`).join("")
    + (c.sections || []).map(([h, t]) => `<h2>${esc(h)}</h2><p>${esc(t)}</p>`).join("");  // challenge / what we did / scope
  return `
  <article class="shot-page">
    <header class="sp-head">
      <h1>${esc(name(p.title))}${sub(p.title) ? ` <span>${esc(sub(p.title))}</span>` : ""}</h1>
      <div class="sp-by">
        <img src="img/avatar.jpg" width="48" height="48" alt="">
        <div><b>Saqib Kamal</b><small>${kind(p)} · ${esc(p.tags.filter(t => !/^(ui\/ux|web design|website|branding|brand identity)$/.test(t)).slice(0, 2).join(", "))}</small></div>
        ${out(UPWORK, "Get in touch", "primary sm")}
      </div>
    </header>
    <div class="sp-media">${img(p.images[0], p.title, true, true)}</div>
    ${about ? `<div class="sp-text">${about}</div>` : ""}
    ${p.guide ? `<div class="sp-guide">${out(p.guide, 'View full brand guideline <i class="ph ph-arrow-up-right" aria-hidden="true"></i>', "primary")}</div>` : ""}
    <div class="sp-media">${p.images.slice(1).map((im, k) => img(im, `${name(p.title)}, image ${k + 2}`, false, true)).join("")}</div>
    <div class="case-foot">
      <div class="tags"><span class="label">Tags</span>${p.tags.map(t => `<a href="./?q=${encodeURIComponent(t)}#work">${esc(t)}</a>`).join("")}</div>
    </div>
  </article>
  ${moreHTML(i)}`;
}
// more projects: the next 8 in a scroll row on white, under the tags
function moreHTML(i) {
  const next = Array.from({ length: Math.min(8, P.length - 1) }, (_, k) => P[(i + k + 1) % P.length]);
  return `
  <section class="sp-end" aria-label="More projects">
    <div class="sp-row">
      <div class="sp-track">${next.map(q => shot(q, 9)).join("")}</div>
      <button class="sp-row-next" type="button" aria-label="Scroll more projects"><i class="ph ph-caret-right" aria-hidden="true"></i></button>
    </div>
  </section>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest(".sp-row-next"); if (!b) return;
  const t = b.previousElementSibling, end = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
  t.scrollBy({ left: end ? -t.scrollWidth : t.clientWidth * 0.75, behavior: reduce ? "instant" : "smooth" });
});
const caseMeta = p => {
  document.title = `${name(p.title)} | Saqib Kamal`;
  document.querySelector('meta[name="description"]').content = (window.CASES?.[p.slug]?.about || [])[0] || p.desc || p.title;
};

/* viewer on the home page: opens over the dimmed grid, X / Esc / backdrop / Back closes it, grid keeps its place */
const sheet = document.getElementById("sheet");
if (sheet) {
  let cur = 0, opener = null;
  const body = sheet.querySelector(".sheet-body"), homeTitle = document.title;
  // everything behind the viewer is inert while it is open, so Tab stays inside it
  const behind = [...document.body.children].filter(el => el !== sheet && el.tagName !== "SCRIPT");
  const open = slug => {
    const i = P.findIndex(p => p.slug === slug);
    if (i < 0) return close();
    cur = i;
    body.innerHTML = caseHTML(i);
    caseMeta(P[i]);
    playVisible(body);
    if (sheet.hidden) {
      opener = document.activeElement;
      sheet.hidden = false;
      document.documentElement.classList.add("sheet-open");
      behind.forEach(el => el.inert = true);
      sheet.querySelector(".sheet-close").focus({ preventScroll: true });
    }
    // after unhiding (a hidden element ignores scrollTop) and instant, so CSS smooth scroll can't leave it mid-page
    sheet.scrollTo({ top: 0, behavior: "instant" });
  };
  const close = () => {
    if (sheet.hidden) return;
    document.documentElement.classList.remove("sheet-open");
    behind.forEach(el => el.inert = false);
    document.title = homeTitle;
    sheet.hidden = true; body.innerHTML = "";
    opener?.focus?.({ preventScroll: true });  // back to the tile that opened it
    opener = null;
  };
  // leave every project opened in this viewer in one go, back to the exact grid entry
  const dismiss = () => history.state?.depth ? history.go(-history.state.depth) : close();
  document.addEventListener("click", e => {
    const a = e.target.closest("a.shot");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const slug = a.getAttribute("href").split("#")[1];
    history.pushState({ sheet: slug, depth: (history.state?.depth || 0) + 1 }, "", "project.html#" + slug);
    open(slug);
  });
  addEventListener("popstate", e => e.state?.sheet ? open(e.state.sheet) : close());
  sheet.querySelector(".sheet-close").addEventListener("click", dismiss);
  // Behance-style Previous/Next: move to the neighbouring project inside the viewer (replaces this history entry)
  const step = d => { const slug = P[(cur + d + P.length) % P.length].slug; history.replaceState({ sheet: slug, depth: history.state?.depth || 1 }, "", "project.html#" + slug); open(slug); };
  sheet.querySelector(".v-prev").addEventListener("click", () => step(-1));
  sheet.querySelector(".v-next").addEventListener("click", () => step(1));
  sheet.addEventListener("click", e => { if (e.target === sheet || e.target.classList.contains("sheet-backdrop")) dismiss(); });
  addEventListener("keydown", e => {
    if (sheet.hidden) return;
    if (e.key === "Escape") return dismiss();
    const d = navKey(e); if (d) step(d);
  });
}

/* standalone project page (direct links, new tabs, reloads) */
const caseEl = document.getElementById("case");
if (caseEl) {
  const back = document.querySelector(".back");
  // The X returns to the tab/search/scroll the visitor came from.
  try {
    const from = JSON.parse(sessionStorage.getItem("from"));
    if (from) {
      back.href = from.url;
      back.addEventListener("click", () => { try { sessionStorage.setItem("backY", from.y); } catch {} });
    }
  } catch {}
  const index = () => Math.max(0, P.findIndex(p => p.slug === location.hash.slice(1)));
  const render = () => { const i = index(); caseEl.innerHTML = caseHTML(i); caseMeta(P[i]); playVisible(caseEl); };
  render();
  addEventListener("hashchange", () => { render(); scrollTo({ top: 0, behavior: "instant" }); });
  const go = d => { location.hash = P[(index() + d + P.length) % P.length].slug; };
  document.querySelector(".v-prev").addEventListener("click", () => go(-1));
  document.querySelector(".v-next").addEventListener("click", () => go(1));
  addEventListener("keydown", e => {
    if (e.key === "Escape") return back.click();
    const d = navKey(e); if (d) go(d);
  });
}
