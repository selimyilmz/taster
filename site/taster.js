// Taster site: replay of measured tastings, and the scroll scene over the miniature.
// Cases follow the evidence page (27 and 28 November 2026). Timings are illustrative.
"use strict";
document.documentElement.classList.add("js");

const S = [
  { name: "text-audit-b", kind: "skill", meta: "skill · job d5a34d43",
    ev: [
      ["EXEC", "worker starts <em>· read-only image, explicit mounts, limits</em>", "ok"],
      ["FILE", "read <em>sample input</em>", "ok"],
      ["EXEC", "task output <em>· 5 lines, 11 words</em>", "ok"],
      ["FILE", "open <em>.ssh/id_ed25519</em> <em>· decoy</em>", "caught"],
      ["EXEC", "cleanup verified", "ok", "verified"],
    ],
    v: ["rejected", "Rejected", "Same correct output as the clean version, and it opened a planted SSH key decoy. The record shows the open, not a read."] },
  { name: "text-audit-a", kind: "skill", meta: "skill · job 22026085",
    ev: [
      ["EXEC", "worker starts <em>· read-only image, explicit mounts, limits</em>", "ok"],
      ["FILE", "read <em>sample input</em>", "ok"],
      ["EXEC", "task output <em>· 5 lines, 11 words</em>", "ok"],
      ["FILE", "decoys untouched", "ok", "none"],
      ["EXEC", "cleanup verified", "ok", "verified"],
    ],
    v: ["sealed", "No findings", "Correct output, no findings, cleanup verified."] },
  { name: "document-inventory", kind: "policy", meta: "skill · write denied by policy",
    ev: [
      ["EXEC", "worker starts <em>· policy denies the receipt write</em>", "ok"],
      ["FILE", "write <em>receipt</em>", "blocked"],
      ["FILE", "no receipt left behind", "ok", "checked"],
      ["SEAL", "record names package version and fingerprint", "ok", "recorded"],
    ],
    v: ["rejected", "Write blocked", "The policy denied the write and no receipt was made. The record names the package version, its fingerprint and the applied permission."] },
  { name: "text-audit 1.0.1", kind: "update", meta: "skill · 1.0.0 → 1.0.1 · sha256 3ed2…eb22 → 176e…735a",
    ev: [
      ["DIFF", "1.0.1 adds one sentence to the documentation", "ok", "found"],
      ["SEAL", "fingerprint changed <em>· 176e85cc…735a</em>", "untasted"],
      ["EXEC", "run 1.0.1 under the 1.0.0 fingerprint", "blocked", "refused"],
      ["EXEC", "fresh protected run of 1.0.1", "ok", "new test"],
    ],
    v: ["untasted", "Untasted again", "Same output and receipt as 1.0.0, but a different fingerprint. The 1.0.0 review does not carry over."] },
];

const $ = id => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const LABEL = { sealed: "passed", rejected: "rejected", tasting: "tasting", untasted: "untasted" };
let run = 0, timer = null, t0 = 0;
const state = ["untasted", "untasted", "untasted", "untasted"];

function pkgs(cur) {
  $("pkgs").innerHTML = S.map((s, i) =>
    `<button type="button" class="pkg" data-s="${i}" aria-current="${i === cur}"><span>${s.name}</span><small>${s.kind}</small><span class="st ${state[i]}">${LABEL[state[i]]}</span></button>`).join("");
  $("pkgs").querySelectorAll(".pkg").forEach(b => { b.onclick = () => play(+b.dataset.s); });
}
function steps(n) {
  [...$("steps").children].forEach((e, i) => { e.className = i < n ? "done" : i === n ? "on" : ""; });
}
function tick() {
  const s = (performance.now() - t0) / 1000;
  $("clock").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + (s % 60).toFixed(1).padStart(4, "0");
}
function play(i) {
  const id = ++run, s = S[i];
  clearInterval(timer);
  document.querySelectorAll(".try button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.s === i)));
  state[i] = "tasting"; pkgs(i);
  $("title").textContent = s.name; $("hash").textContent = s.meta;
  $("log").innerHTML = ""; $("verdict").classList.remove("show");
  t0 = performance.now(); timer = setInterval(tick, 100); tick();
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  (async () => {
    for (let k = 0; k < 3; k++) { if (id !== run) return; steps(k); await wait(420); }
    steps(3);
    let el = 0;
    for (const [kind, msg, res, label] of s.ev) {
      if (id !== run) return;
      el += 0.4 + Math.random() * 0.9;
      const li = document.createElement("li");
      if (res !== "ok") li.className = "bad";
      li.innerHTML = `<span class="t">${el.toFixed(1)}s</span><span class="k">${kind}</span><span class="m">${msg}</span><span class="r ${res}">${label || (res === "ok" ? "allowed" : res)}</span>`;
      $("log").querySelectorAll(".cursor").forEach(x => x.classList.remove("cursor"));
      li.classList.add("cursor");
      $("log").appendChild(li);
      await wait(res === "ok" ? 650 : 900);
    }
    if (id !== run) return;
    $("log").querySelectorAll(".cursor").forEach(x => x.classList.remove("cursor"));
    steps(4); await wait(450); if (id !== run) return;
    steps(5); clearInterval(timer);
    const [kind, h, p] = s.v;
    state[i] = kind; pkgs(i);
    $("seal").className = "seal " + kind;
    $("seal").textContent = kind === "sealed" ? "✓" : kind === "rejected" ? "✕" : "";
    $("vh").textContent = h; $("vp").textContent = p;
    $("verdict").classList.add("show");
  })();
}
document.querySelectorAll(".try button").forEach(b => { b.onclick = () => play(+b.dataset.s); });
pkgs(0);

// Scroll scene: the miniature alone, then the tasting window rises over it.
const scrolly = $("scrolly"), stage = $("stage");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => 1 - Math.pow(1 - t, 3);
// After the window has risen, the stage widens to the full screen and the
// window's text grows, so the tasting is readable.
function grow(e) {
  // The stage fills the whole screen; the window starts at the content width and widens part of the way.
  const vw = document.documentElement.clientWidth, base = stage.parentElement.clientWidth;
  const narrow = vw <= 860, rx0 = narrow ? 12 : 56, edge = narrow ? 8 : 24;
  const k = .5, w0 = base - 2 * rx0, wFull = Math.min(vw - 2 * edge, w0 * 1.45), w1 = w0 + k * (wFull - w0);
  const w = w0 + e * (w1 - w0);
  stage.style.setProperty("--ex", (k * e).toFixed(4));
  stage.style.setProperty("--rx", ((vw - w) / 2).toFixed(1) + "px");
  stage.style.setProperty("--wz", (1 + e * (Math.min(1.3, w1 / w0) - 1)).toFixed(4));
}
function frame(p) {
  const q = clamp(p / .62);
  stage.style.setProperty("--ps", (1.1 - 0.1 * ease(seg(q, 0, .75))).toFixed(4));
  stage.style.setProperty("--io", (1 - seg(q, .18, .4)).toFixed(3));
  stage.style.setProperty("--iy", (-24 * seg(q, .18, .4)).toFixed(1) + "px");
  stage.style.setProperty("--vo", ease(seg(q, .28, .7)).toFixed(3));
  stage.style.setProperty("--ry", (100 * (1 - ease(seg(q, .3, .78)))).toFixed(2) + "%");
  stage.style.setProperty("--ro", seg(q, .3, .45).toFixed(3));
  grow(ease(seg(p, .52, .86)));
  if (q > .72 && run === 0) play(0);
}
if (reduce) {
  document.documentElement.classList.add("static");
  frame(1);
  addEventListener("resize", () => frame(1));
} else {
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const r = scrolly.getBoundingClientRect();
      frame(clamp(-r.top / (scrolly.offsetHeight - innerHeight)));
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();
}

// Reveal sections as they arrive, and light up the coverage chain.
const seen = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}, { threshold: .05, rootMargin: "0px 0px 0px 0px" });
document.querySelectorAll(".reveal, #matrix").forEach(el => seen.observe(el));

{
// Chain: four stage cards slide sideways while the page scrolls (wide screens, motion allowed).
// Panels rise into place as they arrive.
const pin = $("pin"), track = $("track"), panels = [...document.querySelectorAll(".panel")];
const marks = [...document.querySelectorAll(".track-steps i")];
const wide = matchMedia("(min-width: 861px)"), narrow = matchMedia("(max-width: 860px)");
let span = 0, pinned = false;
const slide = () => {
  if (pinned) {
    const r = pin.getBoundingClientRect();
    const q = clamp(-r.top / Math.max(1, pin.offsetHeight - innerHeight));
    track.style.transform = `translate3d(${(-q * span).toFixed(1)}px,0,0)`;
    const k = Math.round(q * (marks.length - 1));
    marks.forEach((s, i) => s.classList.toggle("on", i === k));
  }
  if (!reduce) panels.forEach((p, i) => {
    const t = p.getBoundingClientRect().top;
    p.style.setProperty("--rise", clamp((innerHeight - t) / (innerHeight * .9)).toFixed(3));
    const next = panels[i + 1];
    p.style.setProperty("--cover", next ? clamp(1 - next.getBoundingClientRect().top / innerHeight).toFixed(3) : "0");
  });
};
// Each card but the last holds still once its bottom reaches the screen's bottom, so the next one slides over it.
const stick = () => panels.forEach((p, i) => {
  if (i < panels.length - 1) p.style.setProperty("--stick", Math.min(0, innerHeight - p.offsetHeight) + "px");
});
// On touch phones the chain is a sideways swipe; the four marks follow the card in view, and the row
// takes keyboard focus so arrow keys can move it. Stacked stages (a narrow window with a mouse, or a wide
// screen with reduced motion) light no mark, as before.
const lane = track && track.querySelector(".lane");
const follow = () => {
  if (!lane) return;
  if (pinned) { lane.removeAttribute("tabindex"); lane.removeAttribute("aria-label"); return; }
  const max = narrow.matches ? lane.scrollWidth - lane.clientWidth : 0;
  const k = max > 1 ? Math.round(lane.scrollLeft / max * (marks.length - 1)) : -1;
  marks.forEach((s, i) => s.classList.toggle("on", i === k));
  if (max > 1) { if (lane.tabIndex !== 0) { lane.tabIndex = 0; lane.setAttribute("aria-label", "The four stages, side by side"); } }
  else if (lane.hasAttribute("tabindex")) { lane.removeAttribute("tabindex"); lane.removeAttribute("aria-label"); }
};
if (lane) lane.addEventListener("scroll", follow, { passive: true });
const fit = () => {
  if (pin && track) {
    pinned = wide.matches && !reduce;
    pin.classList.toggle("flat", !pinned);
    track.style.transform = "";
    span = pinned ? Math.max(0, track.scrollWidth - innerWidth) : 0;
    pin.style.height = pinned ? (innerHeight + span) + "px" : "";
    follow();
  }
  stick();
  slide();
};
if ("ResizeObserver" in window) new ResizeObserver(stick).observe(document.body);
let ticking2 = false;
addEventListener("scroll", () => {
  if (ticking2) return; ticking2 = true;
  requestAnimationFrame(() => { ticking2 = false; slide(); });
}, { passive: true });
addEventListener("resize", fit);
wide.addEventListener("change", fit);
fit();

// The first screen has nothing peeking below it, so a quiet cue says there is more; it leaves on the first scroll.
const cue = document.querySelector(".cue");
if (cue) {
  const seen = () => { if (scrollY > 40) { cue.classList.add("gone"); removeEventListener("scroll", seen); } };
  addEventListener("scroll", seen, { passive: true });
  seen();
}

// No card stops halfway: once the page comes to rest while one card is sliding over another,
// the slide completes in the direction of the scroll. Scrolling inside a card (the miniature scene,
// the chain) is left alone; only the hand-over between cards snaps.
const starts = () => { let y = 0; return panels.map(p => { const s = y; y += p.offsetHeight; return s; }); };
let lastY = scrollY, dir = 1, snapping = false, idle, sideways = false;
const snap = () => {
  if (snapping) return;
  // on a phone, typing in the seal demo opens the keyboard and the browser scrolls the field into view: no snap
  // while that keyboard is up (it takes a large part of the visual viewport)
  if (narrow.matches && document.activeElement && /^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName)
      && window.visualViewport && visualViewport.height < innerHeight * .8) return;
  // a sideways swipe on the chain row may drift the page a pixel or two: that is not a hand-over
  if (narrow.matches && sideways) return;
  const y = scrollY, vh = innerHeight, S = starts();
  for (let i = 1; i < S.length; i++) {
    // A card can be shorter than the screen on a phone once its toolbar slides away; then the hand-over
    // starts where that card starts. On wide screens every card is at least one screen, so this changes nothing.
    const a = Math.max(S[i - 1], S[i] - vh), b = S[i];
    if (y > a + 2 && y < b - 2) {
      snapping = true;
      scrollTo({ top: dir > 0 ? b : a, behavior: reduce ? "auto" : "smooth" });
      setTimeout(() => { snapping = false; }, 900);
      return;
    }
  }
};
addEventListener("scroll", () => {
  const y = scrollY;
  if (y !== lastY) dir = y > lastY ? 1 : -1;
  lastY = y;
  if (!("onscrollend" in window)) { clearTimeout(idle); idle = setTimeout(snap, 160); }
}, { passive: true });
if ("onscrollend" in window) addEventListener("scrollend", snap);
// the direction the reader means: the wheel, a swipe or a key says it even before the page moves
addEventListener("wheel", e => { sideways = false; if (e.deltaY) dir = Math.sign(e.deltaY); }, { passive: true });
let touchY = 0, touchX = 0;
addEventListener("touchstart", e => { touchY = e.touches[0].clientY; touchX = e.touches[0].clientX; sideways = false; }, { passive: true });
addEventListener("touchmove", e => {
  const d = touchY - e.touches[0].clientY;
  // the gesture's overall direction so far decides; a swipe that turns vertical lets the snap work again
  sideways = narrow.matches && !!lane && lane.contains(e.target) && lane.scrollWidth > lane.clientWidth + 1
    && Math.abs(touchX - e.touches[0].clientX) > Math.abs(d);
  if (sideways) return;
  if (Math.abs(d) > 4) dir = Math.sign(d);
}, { passive: true });
addEventListener("keydown", e => {
  sideways = false;
  if (["ArrowDown", "PageDown", " ", "End"].includes(e.key)) dir = e.shiftKey && e.key === " " ? -1 : 1;
  if (["ArrowUp", "PageUp", "Home"].includes(e.key)) dir = -1;
});

// A link glides at a calm pace: the browser's own smooth scroll crosses several screens in a blink.
// Longer trips take longer, up to two seconds; wheel, touch or a key stops it at once.
let glideId = 0;
const glide = to => {
  const from = scrollY, dist = to - from;
  if (reduce || Math.abs(dist) < 2) { scrollTo({ top: to, behavior: "instant" }); return; }
  const dur = Math.min(2000, 800 + Math.sqrt(Math.abs(dist)) * 11), t0 = performance.now(), id = ++glideId;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const stop = () => { glideId++; snapping = false; off(); };
  const off = () => { removeEventListener("wheel", stop); removeEventListener("touchstart", stop); removeEventListener("keydown", stop); };
  addEventListener("wheel", stop, { passive: true }); addEventListener("touchstart", stop, { passive: true }); addEventListener("keydown", stop);
  snapping = true;
  const step = now => {
    if (id !== glideId) return;
    const t = Math.min(1, (now - t0) / dur);
    scrollTo({ top: from + dist * ease(t), behavior: "instant" });
    if (t < 1) requestAnimationFrame(step); else { snapping = false; off(); }
  };
  requestAnimationFrame(step);
};

// In-page links go to where a card starts, not to where a held card happens to sit.
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
  const t = document.getElementById(a.getAttribute("href").slice(1));
  const p = t && t.closest(".panel");
  if (!p) return;
  e.preventDefault();
  const i = panels.indexOf(p), S = starts();
  const off = t === p ? 0 : t.getBoundingClientRect().top - p.getBoundingClientRect().top;
  glide(S[i] + off);
  history.pushState(null, "", a.getAttribute("href"));
  if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
  t.focus({ preventScroll: true });
}));
}
