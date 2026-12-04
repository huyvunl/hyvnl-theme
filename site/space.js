// hyvnl-theme space 1 (experiment): the one script of the space look. Guide: GUIDE.md, section 13.
// Every page works without it: the stamp is a link to the password page and every form posts normally.
// With it: the sky is drawn (moving on the front page, still elsewhere) and the stamp opens the lock beside it.
// It never turns text into HTML (pages that load it refuse that: Trusted Types); it draws on a canvas and sets CSS variables.
// Don't edit this copy. Change it in the hyvnl-theme repo, then copy it in again.

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const canvas = document.querySelector(".sky-stars");
const live = document.body.dataset.sky === "live";

// ---------- the stamp and its lock ----------
// A click on the stamp shows the field beside it instead of following the link (/?laas); again hides it. Escape hides it;
// a pointer down somewhere else hides it too, unless something is typed. What is typed stays in the field while hidden.
const stamp = document.querySelector("a.stamp");
const lock = document.getElementById("laas");
if (stamp && lock) {
  const field = lock.querySelector(".lock-field");
  const show = (open, focus = true) => {
    lock.hidden = !open;
    stamp.setAttribute("aria-expanded", String(open));
    if (open && focus) field.focus();
  };
  stamp.setAttribute("aria-controls", "laas");
  stamp.setAttribute("aria-expanded", String(!lock.hidden));
  stamp.addEventListener("click", (event) => {
    event.preventDefault();
    show(lock.hidden);
  });
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !lock.hidden) {
      show(false);
      stamp.focus();
    }
  });
  addEventListener("pointerdown", (event) => {
    if (!lock.hidden && !field.value && !event.target.closest("#laas, a.stamp")) show(false, false);
  }, { passive: true });
}

// ---------- stars ----------
// The same sky every time: a small, repeatable stream of numbers.
function stream(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const COLOURS = (t) => (t < 0.12 ? "200,230,90" : t < 0.3 ? "170,195,220" : "236,242,232");

function size(cv) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = innerWidth;
  const H = innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W, H };
}

function later(fn, ms) {
  let timer = 0;
  return () => { clearTimeout(timer); timer = setTimeout(fn, ms); };
}

// Every page but the front page: the stars drawn once, and again when the window changes size.
function still(cv) {
  const draw = () => {
    const { ctx, W, H } = size(cv);
    const r = stream(11);
    const count = Math.min(700, Math.round((W * H) / 2400));
    for (let i = 0; i < count; i++) {
      const z = r() ** 1.8;
      const c = COLOURS(r());
      ctx.fillStyle = `rgba(${c},${(0.2 + z * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(r() * W, r() * H, 0.35 + z * 1.3, 0, 6.283);
      ctx.fill();
    }
    cv.skyFrames = (cv.skyFrames || 0) + 1;
  };
  draw();
  addEventListener("resize", later(draw, 150));
}

// The front page: stars at three depths that tilt with the eye, a lens around the pointer, pulse rings on a tap,
// now and then a shooting star, a slow drift when idle. Stops while the tab is hidden. Reduced motion: one still frame.
function moving(cv) {
  const name = document.querySelector("a.name");
  const glows = [1, 2, 3].map((n) => document.querySelector(`.sky-glow-${n}`));
  const rest = [{ x: 0.16, y: 0.22 }, { x: 0.86, y: 0.8 }, { x: 0.5, y: 0.52 }];
  let W = 0, H = 0, ctx = null, stars = [], nameBox = null;
  const r = stream(11);

  function build() {
    ({ ctx, W, H } = size(cv));
    const rr = stream(11);
    stars = [];
    const count = Math.min(900, Math.round((W * H) / 2000));
    for (let i = 0; i < count; i++) {
      const z = rr() ** 1.8;
      const c = COLOURS(rr());
      stars.push({ x: rr(), y: rr(), z, r: 0.35 + z * 1.5 + (rr() < 0.03 ? 1 : 0), a: 0.25 + z * 0.6, ph: rr() * 6.28, sp: 0.4 + rr() * 1.6, c });
    }
    nameBox = name ? name.getBoundingClientRect() : null;
  }

  const p = { x: 0.5, y: 0.5, on: false };
  const e = { x: 0.5, y: 0.5, lens: 0 };
  let pulses = [];
  let meteor = null;
  let nextMeteor = performance.now() + 5000;
  let last = 0;
  let raf = 0;

  addEventListener("pointermove", (ev) => { p.x = ev.clientX / W; p.y = ev.clientY / H; p.on = true; last = performance.now(); }, { passive: true });
  document.addEventListener("pointerleave", () => { p.on = false; }, { passive: true });
  document.addEventListener("mouseleave", () => { p.on = false; }, { passive: true });
  addEventListener("pointerdown", (ev) => {
    p.x = ev.clientX / W; p.y = ev.clientY / H; p.on = true; last = performance.now();
    if (!reduced.matches && !ev.target.closest("a, form, button, input, summary")) pulses.push({ x: ev.clientX, y: ev.clientY, t: performance.now() });
  }, { passive: true });

  function frame(now) {
    const calm = reduced.matches;
    const idle = now - last > 4000;
    const tx = idle && !calm ? 0.5 + Math.sin(now / 9000) * 0.18 : p.x;
    const ty = idle && !calm ? 0.5 + Math.cos(now / 11000) * 0.14 : p.y;
    const k = calm ? 1 : 0.06;
    e.x += (tx - e.x) * k;
    e.y += (ty - e.y) * k;
    e.lens = calm ? 0 : e.lens + ((p.on && !idle ? 1 : 0) - e.lens) * 0.08;
    const dx = e.x - 0.5, dy = e.y - 0.5, cx = p.x * W, cy = p.y * H;
    const R = Math.min(220, Math.max(130, W * 0.14));
    const diagonal = Math.hypot(W, H);

    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      // tilt: near stars move more than far ones, against the eye, so the sky feels deep
      let x = s.x * W - dx * s.z * 70;
      let y = s.y * H - dy * s.z * 50;
      let a = s.a * (calm ? 1 : 0.75 + 0.25 * Math.sin((now / 1000) * s.sp + s.ph));
      let rad = s.r;
      // lens: starlight near the pointer bends outward and brightens
      if (e.lens > 0.01) {
        const ox = x - cx, oy = y - cy, d = Math.hypot(ox, oy);
        if (d < R && d > 0.1) {
          const f = (1 - d / R) ** 2 * e.lens;
          x += (ox / d) * f * 34; y += (oy / d) * f * 34; a = Math.min(1, a + f * 0.9); rad += f * 1.2;
        }
      }
      // pulses: a ring of light that makes the stars it passes flare
      for (const q of pulses) {
        const ring = (now - q.t) * 0.55, band = Math.abs(Math.hypot(x - q.x, y - q.y) - ring);
        if (band < 36) { const f = (1 - band / 36) * Math.max(0, 1 - ring / diagonal); a = Math.min(1, a + f); rad += f * 1.6; }
      }
      ctx.fillStyle = `rgba(${s.c},${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.283); ctx.fill();
      if (rad > 1.9) { ctx.fillStyle = `rgba(${s.c},${(a * 0.12).toFixed(3)})`; ctx.beginPath(); ctx.arc(x, y, rad * 4, 0, 6.283); ctx.fill(); }
    }
    // the rings themselves, faint lime fading out
    pulses = pulses.filter((q) => (now - q.t) * 0.55 < diagonal);
    for (const q of pulses) {
      const ring = (now - q.t) * 0.55, fade = Math.max(0, 1 - ring / (diagonal * 0.6));
      ctx.strokeStyle = `rgba(200,230,90,${(fade * 0.35).toFixed(3)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(q.x, q.y, ring, 0, 6.283); ctx.stroke();
    }
    // now and then a shooting star
    if (!calm && !meteor && now > nextMeteor) {
      const fromLeft = r() < 0.5;
      meteor = { x: fromLeft ? r() * W * 0.5 : W * 0.5 + r() * W * 0.5, y: r() * H * 0.35, vx: (fromLeft ? 1 : -1) * (6 + r() * 4), vy: 2.5 + r() * 2, life: 0 };
      nextMeteor = now + 7000 + r() * 9000;
    }
    if (meteor) {
      const m = meteor;
      m.x += m.vx; m.y += m.vy; m.life++;
      const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 14, m.y - m.vy * 14);
      g.addColorStop(0, "rgba(240,250,220,.9)"); g.addColorStop(1, "rgba(200,230,90,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 14, m.y - m.vy * 14); ctx.stroke();
      if (m.life > 70 || m.x < -50 || m.x > W + 50 || m.y > H + 50) meteor = null;
    }
    // the nebula drifts very slowly the same way as the near stars
    glows.forEach((g, i) => {
      if (!g) return;
      const depth = [0.5, 0.35, 0.2][i];
      g.style.transform = `translate3d(${rest[i].x * W - dx * depth * 120}px,${rest[i].y * H - dy * depth * 90}px,0)`;
    });
    // the name's light follows the eye
    if (name && nameBox && nameBox.width) {
      name.style.setProperty("--tx", `${(((e.x * W - nameBox.left) / nameBox.width) * 100).toFixed(1)}%`);
      name.style.setProperty("--ty", `${(((e.y * H - nameBox.top) / nameBox.height) * 100).toFixed(1)}%`);
    }
    cv.skyFrames = (cv.skyFrames || 0) + 1;
    raf = calm || document.hidden ? 0 : requestAnimationFrame(frame);
  }

  const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
  build();
  start();
  // The name's size is known only once its font has arrived.
  document.fonts?.ready.then(() => { nameBox = name ? name.getBoundingClientRect() : null; });
  addEventListener("resize", later(() => { build(); if (reduced.matches) start(); }, 150));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start();
  });
  reduced.addEventListener("change", start);
}

if (canvas) (live ? moving : still)(canvas);
