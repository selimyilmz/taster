// Woven seal: a package fingerprint (SHA-256) drawn as the medallion of a small knotted rug.
// All 32 bytes are folded into 8 values (byte i XOR i+8 XOR i+16 XOR i+24); each value sets one ring's
// pattern, and three mixes of them set the arms; they also set the corner pieces and the field's abrash.
// Status is shown by the medallion outline's shape (solid, or broken into four arcs), the centre knot and
// a lead seal tag on the fringe.
// The picture helps recognition only: it carries about 30 bits. The hash next to it is what gets compared.
"use strict";
(() => {
  const R = 10, NS = "http://www.w3.org/2000/svg";
  // Status by shape first: a solid rim (tasted, rejected) or a rim broken into four arcs (untasted).
  // Colour only supports it: gold is kept for the centre knot and the tick stamp (blind tests: rim gold read as NFT art).
  // "sample" is the visitor demo, approved only in the demo: solid rim, an outlined ivory tick, no gold.
  // Gold is only for a real review.

  function kind(f, dx, dy) {
    const a = Math.max(dx, dy), b = Math.min(dx, dy), d = Math.hypot(dx, dy);
    if (d > R + .45) return "";                     // round seal, not an octagon (blind test: "stop sign")
    if (d >= R - .55) return "rim";
    if (d >= R - 1.55) return "";
    if (a === 0) return "core";
    const o = Math.round(d);
    const armAx = 2 + (f[0] ^ f[1] ^ f[4]) % 7, armDg = 2 + (f[2] ^ f[6]) % 6;
    if (b === 0 && a <= armAx) return "hi";
    if (a === b && a <= armDg) return (f[3] ^ f[5]) & 1 ? "hi" : "lo";
    const byte = f[(o - 1) % 8], pat = byte & 7, col = (byte & 24) === 24 ? "hi" : "lo";
    const t = (a + b) % 2;
    switch (pat) {
      case 0: case 1: return "";
      case 2: return col;
      case 3: return t ? "" : col;
      case 4: return b <= 1 || b >= a - 1 ? col : "";
      case 5: return b % 3 === 1 ? col : "";
      case 6: return t ? col : "";
      default: return b >= a - 2 ? col : "";
    }
  }

  // The rug: a medallion carpet after the Ushak medallion rugs. The frame (border, guards, fringe) is Taster's
  // and never changes; the medallion, the corner pieces and the abrash bands of the field come from the hash.
  const BW = 6, FW = 37, FH = 23, W = FW + 2 * BW, H = FH + 2 * BW, CX = BW + (FW - 1) / 2, CY = BW + (FH - 1) / 2, FR = 3;
  const K = { edge: "#2A1E19", madder: ["#6F2723", "#772B25", "#68241F"], indigo: "#212B46", ivory: "#D9CBAD", terra: "#AE563E" };
  const RIMC = { tasted: K.ivory, untasted: K.ivory, rejected: "#0E0B0A", sample: "#A99F8F" };
  const COREC = { tasted: "var(--lemon)", untasted: "#8F8576", rejected: "var(--wine)", sample: K.ivory };
  let uid = 0;

  // Border: a chain of small diamonds on indigo, a dotted outer guard and a plain ivory inner guard.
  function border(e, p) {
    if (e === 0) return K.edge;
    if (e === 1) return p % 3 === 1 ? K.ivory : K.madder[2];
    if (e === 5) return K.ivory;
    const r = e - 2, q = p % 6;
    if (r === 1) return q === 3 ? K.terra : q === 2 || q === 4 || q === 0 ? K.ivory : K.indigo;
    return q === 3 ? K.ivory : K.indigo;
  }

  function knot(f, status, x, y) {
    const e = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (e < BW) {
      const p = e === y || e === H - 1 - y ? x : y + 2;
      return border(e, p);
    }
    const dx = Math.abs(x - CX), dy = Math.abs(y - CY), d = Math.hypot(dx, dy);
    if (d <= R + .45) {
      const k = kind(f, dx, dy);
      if (k === "rim") {
        // untasted: the medallion's outline breaks into four arcs on the axes
        if (status === "untasted" && Math.floor((Math.atan2(y - CY, x - CX) + Math.PI + Math.PI / 8) / (Math.PI / 4)) % 2) return K.madder[0];
        return RIMC[status];
      }
      if (k === "core") return COREC[status];
      return k === "hi" ? K.ivory : k === "lo" ? K.terra : K.indigo;
    }
    // quarter medallions in the field's corners
    const fx = x - BW, fy = y - BW, cx = Math.min(fx, FW - 1 - fx), cy = Math.min(fy, FH - 1 - fy), dc = Math.hypot(cx, cy);
    if (dc <= 5.6) {
      if (dc >= 4.6) return K.ivory;
      const b = f[(cx * 3 + cy) % 8];
      return (cx + cy) % 2 === 0 && (b >> ((cx + cy) % 5)) & 1 ? K.terra : K.indigo;
    }
    // abrash: the field's red shifts in bands across the weave, as hand-dyed wool does
    return K.madder[f[Math.floor(x / 7) % 8] % 3];
  }

  function weave(svg, hex, status) {
    const bytes = hex.match(/../g).map(h => parseInt(h, 16));
    const f = Array.from({ length: 8 }, (_, i) => bytes[i] ^ bytes[i + 8] ^ bytes[i + 16] ^ bytes[i + 24]);
    status = status in COREC ? status : "untasted";
    if (!svg.querySelector("rect")) {
      const id = "knots" + (++uid);
      svg.setAttribute("viewBox", `${-FR} 0 ${W + 2 * FR} ${H}`);
      let fringe = "";
      for (let y = 0; y < H; y++) {
        const a = FR - .5 - ((y * 7) % 5) * .14, b = FR - .5 - ((y * 11) % 5) * .14;
        fringe += `<line x1="${-a}" y1="${y + .5}" x2="0" y2="${y + .5}"/><line x1="${W}" y1="${y + .5}" x2="${W + b}" y2="${y + .5}"/>`;
      }
      svg.innerHTML = `<defs><pattern id="${id}" width="1" height="1" patternUnits="userSpaceOnUse">` +
        `<path d="M0 .98H1M.5 0V1" stroke="#000" stroke-opacity=".2" stroke-width=".05" fill="none"/>` +
        `<path d="M.06 .3Q.25 .16 .44 .3M.56 .3Q.75 .16 .94 .3" stroke="#fff" stroke-opacity=".06" stroke-width=".1" fill="none"/></pattern></defs>` +
        `<g class="fringe" stroke="#CFC3A8" stroke-width=".42" stroke-linecap="round" opacity=".8">${fringe}</g><rect x="0" y="0" width="${W}" height="${H}" fill="#120E0C"/><g class="knots"></g>` +
        `<rect class="tex" x="0" y="0" width="${W}" height="${H}" fill="url(#${id})"/>`;
      const g = svg.querySelector(".knots");
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const r = document.createElementNS(NS, "rect");
        r.setAttribute("x", x); r.setAttribute("y", y); r.setAttribute("width", 1.04); r.setAttribute("height", 1.04);
        r.dataset.x = x; r.dataset.y = y;
        // a change re-weaves from the centre outward, so the eye sees it happen
        r.style.transitionDelay = (Math.hypot(x - CX, y - CY) * 16).toFixed(0) + "ms";
        // hand-dyed wool: each knot a shade lighter or darker, fixed, not from the hash
        r.setAttribute("fill-opacity", (.86 + ((x * 37 + y * 61 + x * y) % 7) * .023).toFixed(3));
        g.appendChild(r);
      }
    }
    for (const r of svg.querySelectorAll(".knots rect")) r.style.fill = knot(f, status, +r.dataset.x, +r.dataset.y);
    svg.dataset.status = status;
    // Status also by shape, not only colour: a lead seal tag with a tick, a cross or an empty dashed ring.
    const stamp = svg.parentElement.querySelector(".stamp");
    if (stamp) { stamp.className = "stamp " + status; stamp.textContent = status === "tasted" || status === "sample" ? "✓" : status === "rejected" ? "✕" : ""; }
  }

  async function sha256(text) {
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  const short = h => h.slice(0, 8) + "…" + h.slice(-6);

  // Every <svg data-seal="hash" data-status="..."> on the page.
  document.querySelectorAll("svg[data-seal]").forEach(s => weave(s, s.dataset.seal, s.dataset.status));

  // Hero: flip between the two measured versions of one skill.
  const hero = document.getElementById("hero-seal");
  if (hero) {
    const svg = hero.querySelector("svg"), btn = hero.querySelector("button");
    const V = JSON.parse(hero.dataset.versions);
    let i = 0;
    const show = () => {
      const v = V[i];
      weave(svg, v.hash, v.status);
      hero.querySelector("[data-f=name]").textContent = v.name;
      hero.querySelector("[data-f=hash]").textContent = "sha256 " + short(v.hash);
      const st = hero.querySelector("[data-f=status]");
      st.textContent = v.status; st.className = "st " + v.status;
      btn.textContent = v.next;
    };
    btn.addEventListener("click", () => { i = (i + 1) % V.length; show(); });
    show();
  }

  // Byte section: the visitor edits a sample that is approved in this demo. The approval is bound to the
  // sample's fingerprint: any change drops it; restoring the exact text brings the same fingerprint back.
  const box = document.getElementById("try-text");
  const card = box && box.closest(".seal-card");
  if (box && !(window.crypto && crypto.subtle)) card.remove();   // insecure context: no hashing, no card
  else if (box) {
    const $id = id => document.getElementById(id);
    const svg = $id("try-seal"), out = $id("try-hash"), baseOut = $id("try-base"), match = $id("try-match"),
      st = $id("try-status"), drop = $id("try-drop"), reset = $id("try-reset"), base = box.defaultValue;
    let seq = 0, baseHash = null, was = null;
    const run = async () => {
      const text = box.value, n = ++seq;
      let h;
      try { baseHash = baseHash || await sha256(base); h = await sha256(text); } catch { card.remove(); return; }
      if (n !== seq) return;
      const same = h === baseHash;
      weave(svg, h, same ? "sample" : "untasted");
      baseOut.textContent = short(baseHash);
      out.textContent = short(h);
      match.textContent = same ? "matches" : "does not match";
      match.className = "match " + (same ? "ok" : "bad");
      st.textContent = same ? "approved" : "approval dropped";
      st.className = "st " + (same ? "sample" : "dropped");
      card.classList.toggle("dropped", !same);
      reset.disabled = same;
      if (was !== null && was !== same) drop.textContent = same
        ? "Original text restored. The fingerprint matches again, so the approval applies."
        : "Approval dropped. The fingerprint no longer matches; this version has to be tasted again.";
      was = same;
    };
    box.addEventListener("input", run);
    reset.addEventListener("click", () => { box.value = base; run(); box.focus(); });
    run();
  }
})();
