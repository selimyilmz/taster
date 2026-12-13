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
  const vw = document.documentElement.clientWidth, base = stage.parentElement.clientWidth;
  const narrow = vw <= 860, rx0 = narrow ? 12 : 56, edge = narrow ? 8 : 24;
  // Half of the full-bleed growth: the picture widens a little, the window and its text more.
  const k = .5, w0 = base - 2 * rx0, wFull = Math.min(vw - 2 * edge, w0 * 1.45);
  const bxEnd = k * Math.max(0, (vw - base) / 2), w1 = w0 + k * (wFull - w0);
  const rxEnd = (base + 2 * bxEnd - w1) / 2;
  stage.style.setProperty("--ex", (k * e).toFixed(4));
  stage.style.setProperty("--bx", (e * bxEnd).toFixed(1) + "px");
  stage.style.setProperty("--rx", (rx0 + e * (rxEnd - rx0)).toFixed(1) + "px");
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
}, { threshold: .25, rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".reveal, #matrix").forEach(el => seen.observe(el));
