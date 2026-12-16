// hyvnl-theme space 3: the one script of the space look. Guide: GUIDE.md, section 13.
// Every page works without it: the stamp is a link to the password page and every form posts normally.
// With it: the sky is drawn (moving on the front page, still elsewhere) and the stamp opens the lock beside it.
// On a phone or tablet (a finger, no mouse) the front page's sky is lighter: see moving().
// It never turns text into HTML (pages that load it refuse that: Trusted Types); it draws on a canvas and sets CSS variables.
// Don't edit this copy. Change it in the hyvnl-theme repo, then copy it in again.

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
// A phone or tablet: a finger, no mouse (space.css uses the same test).
const phone = matchMedia("(hover: none) and (pointer: coarse)");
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

// Every page but the front page: the stars drawn once, and again when the window changes size. The first time only just
// after the page's first frame, so the stars never hold up its first paint.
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
  requestAnimationFrame(() => setTimeout(draw, 0));
  addEventListener("resize", later(draw, 150));
}

// ---------- the star signs: Leo and Aquarius on a tap of the front page's sky ----------
// The real bright stars (right ascension in hours, declination in degrees, magnitude) and the usual stick-figure lines.
const SIGNS = [
  { name: "leo", c: "200,230,90", stars: [
      [10.139, 11.97, 1.35], [10.122, 16.76, 3.48], [10.333, 19.84, 2.01], [10.278, 23.42, 3.44],
      [9.879, 26.01, 3.88], [9.764, 23.77, 2.98], [11.235, 20.52, 2.56], [11.237, 15.43, 3.33], [11.818, 14.57, 2.14]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 8], [8, 7], [7, 0]] },
  { name: "aquarius", c: "176,198,222", stars: [
      [20.795, -9.50, 3.77], [21.526, -5.57, 2.90], [22.096, -0.32, 2.95], [22.361, -1.39, 3.84],
      [22.481, -0.02, 3.65], [22.589, -0.12, 4.02], [22.421, 1.38, 4.66], [22.107, -13.87, 4.27],
      [22.280, -7.78, 4.16], [22.877, -7.58, 3.74], [22.826, -13.59, 4.00], [22.911, -15.82, 3.27],
      [23.239, -6.05, 4.22], [23.265, -9.09, 4.21]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [1, 7], [2, 8], [8, 9], [9, 10], [10, 11], [9, 12], [12, 13]] },
];
// Each pattern as seen from Earth (east to the left), centred, its longest side 1; lo: its bounds.
for (const g of SIGNS) {
  const ra0 = g.stars.reduce((t, s) => t + s[0], 0) / g.stars.length;
  const de0 = g.stars.reduce((t, s) => t + s[1], 0) / g.stars.length;
  const cos = Math.cos((de0 * Math.PI) / 180);
  const pts = g.stars.map(([ra, de, m]) => ({ x: -(ra - ra0) * 15 * cos, y: -(de - de0), r: 0.9 + (4.8 - m) * 0.55 }));
  const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
  g.pts = pts.map((q) => ({ x: (q.x - mx) / span, y: (q.y - my) / span, r: q.r }));
  g.lo = { x0: (Math.min(...xs) - mx) / span, x1: (Math.max(...xs) - mx) / span, y0: (Math.min(...ys) - my) / span, y1: (Math.max(...ys) - my) / span };
  g.done = 250 + (g.lines.length - 1) * 110 + 420; // when its last line is drawn (ms after the tap)
}
// The zodiac symbols ♌ and ♒, drawn as lines in a 20 x 20 box: never text (a phone may show the characters as emoji).
const GLYPH = {
  leo: (c) => {
    c.arc(5, 14, 3, 0, 6.283); c.moveTo(7.6, 12.4); c.bezierCurveTo(9, 9, 5, 6, 7.5, 3.5); c.bezierCurveTo(10, 1, 15, 2.5, 14.5, 7);
    c.bezierCurveTo(14, 11, 11.5, 13.5, 13, 16.5); c.bezierCurveTo(14, 18.5, 16.5, 18.3, 17.5, 16.5);
  },
  aquarius: (c) => { for (const y of [7, 13]) { c.moveTo(2, y + 1.5); c.lineTo(6, y - 1.5); c.lineTo(10, y + 1.5); c.lineTo(14, y - 1.5); c.lineTo(18, y + 1.5); } },
};
const SHOW = 4800; // ms fully shown (counted from the tap), then a fade of FADE ms; with reduced motion, CALM_SHOW ms
const FADE = 1800;
const CALM_SHOW = 5000;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const glyphSize = (S) => Math.max(16, Math.min(22, S * 0.08));

// The front page: stars at three depths that tilt with the eye, a lens around the pointer, pulse rings on a tap,
// now and then a shooting star, a slow drift when idle; a tap on the sky also lights up Leo and Aquarius at two random
// places (not again until they have faded). Stops while the tab is hidden. Reduced motion: one still frame, no pulse, and
// the signs appear and go without moving.
// On a phone or tablet (lite): fewer stars, at most 30 frames a second, no idle drift, and the glows stay where space.css
// puts them; the sky moves only while a finger is on it and while a pulse, the signs, a shooting star or the tilt settling
// back still need frames, then it stops until the next touch.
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
    const count = lite() ? Math.min(300, Math.round((W * H) / 3000)) : Math.min(900, Math.round((W * H) / 2000));
    for (let i = 0; i < count; i++) {
      const z = rr() ** 1.8;
      const c = COLOURS(rr());
      stars.push({ x: rr(), y: rr(), z, r: 0.35 + z * 1.5 + (rr() < 0.03 ? 1 : 0), a: 0.25 + z * 0.6, ph: rr() * 6.28, sp: 0.4 + rr() * 1.6, c });
    }
    cv.skyStars = stars.length; // kept for the checks, like skyFrames
    nameBox = name ? name.getBoundingClientRect() : null;
  }

  const p = { x: 0.5, y: 0.5, on: false };
  const e = { x: 0.5, y: 0.5, lens: 0 };
  let pulses = [];
  let meteor = null;
  let nextMeteor = performance.now() + 5000;
  let last = 0;
  let raf = 0;
  let show = null; // the star signs: when the tap was, and where each landed ({ t, at: [{ x, y, S }, …] })
  let hiddenAt = 0;
  let touching = false; // a finger (or button) is down
  let drawnAt = -1e9; // when the last frame was drawn (lite: at most one every 30 ms)
  const lite = () => phone.matches;
  const wake = () => { if (lite() && !reduced.matches) start(); };

  // Two random places, each sign fully on screen with its symbol, clear of the name and of each other. The boxes are the
  // patterns' own bounds, plus room for the tilt (up to 21 px by 15 px) and for the symbol above or below.
  function randomPlaces() {
    const portrait = W < H * 0.9;
    const S = portrait ? Math.min(W * 0.62, H * 0.26) : Math.min(W * 0.27, H * 0.42);
    const room = 14 + glyphSize(S);
    const box = (g, x, y) => ({ l: x + g.lo.x0 * S - 24, r: x + g.lo.x1 * S + 24, t: y + g.lo.y0 * S - 18 - room, b: y + g.lo.y1 * S + 18 + room });
    const pad = 14;
    const hit = (u, v) => u.l < v.r + pad && v.l < u.r + pad && u.t < v.b + pad && v.t < u.b + pad;
    const inside = (u) => u.l >= 0 && u.r <= W && u.t >= 0 && u.b <= H;
    const nb = name ? name.getBoundingClientRect() : null;
    const nameBox = nb && nb.width ? { l: nb.left, r: nb.right, t: nb.top, b: nb.bottom } : null;
    const fits = (at) => {
      const bx = SIGNS.map((g, i) => box(g, at[i].x, at[i].y));
      return bx.every(inside) && !(nameBox && bx.some((u) => hit(u, nameBox))) && !hit(bx[0], bx[1]);
    };
    for (let n = 0; n < 1000; n++) {
      const at = SIGNS.map(() => ({ x: Math.random() * W, y: Math.random() * H }));
      if (fits(at)) return at.map((q) => ({ x: q.x, y: q.y, S }));
    }
    // Hardly ever: Leo in the top left corner, Aquarius in the bottom right (top and bottom, centred, on a tall screen).
    const [leo, aqu] = SIGNS;
    const top = 18 + room - leo.lo.y0 * S, bottom = H - 18 - room - aqu.lo.y1 * S;
    const at = portrait ? [{ x: W / 2 - ((leo.lo.x0 + leo.lo.x1) / 2) * S, y: top }, { x: W / 2 - ((aqu.lo.x0 + aqu.lo.x1) / 2) * S, y: bottom }]
      : [{ x: 24 - leo.lo.x0 * S, y: top }, { x: W - 24 - aqu.lo.x1 * S, y: bottom }];
    return at.map((q) => ({ x: q.x, y: q.y, S }));
  }

  // The signs at time now: the stars brighten one by one, the lines draw out, the symbol fades in once the last line is
  // drawn, all hold, then fade together. Canvas drawing only. What it drew is kept on the canvas (skySigns) for the checks.
  function drawSigns(now, dx, dy, calm) {
    if (!show) return;
    const t = now - show.t;
    const fade = calm ? (t < CALM_SHOW ? 1 : 0) : t < SHOW ? 1 : Math.max(0, 1 - (t - SHOW) / FADE);
    if (fade === 0) { show = null; cv.skySigns = null; return; }
    const ox = -dx * 0.6 * 70, oy = -dy * 0.6 * 50;
    const drawn = SIGNS.map((g, i) => {
      const P = show.at[i];
      const xy = g.pts.map((q) => ({ x: P.x + q.x * P.S + ox, y: P.y + q.y * P.S + oy, r: q.r }));
      ctx.lineWidth = 1; ctx.lineCap = "round";
      let lines = 0;
      g.lines.forEach(([a, b], j) => {
        const u = calm ? 1 : clamp01((t - 250 - j * 110) / 420);
        if (u <= 0) return;
        const A = xy[a], B = xy[b];
        ctx.strokeStyle = `rgba(${g.c},${(0.5 * fade).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u); ctx.stroke();
        if (u === 1) lines++;
      });
      xy.forEach((s, j) => {
        const on = (calm ? 1 : clamp01((t - j * 70) / 350)) * fade;
        const a = on * (calm ? 1 : 0.8 + 0.2 * Math.sin(now / 900 + j * 1.7));
        const rad = s.r * (0.6 + 0.4 * on);
        if (a < 0.01) return;
        ctx.fillStyle = `rgba(${g.c},${(on * 0.22).toFixed(3)})`; ctx.beginPath(); ctx.arc(s.x, s.y, rad * 5, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(244,250,232,${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(s.x, s.y, rad, 0, 6.283); ctx.fill();
      });
      // the symbol, below the pattern (above it near the bottom edge)
      const gk = (calm ? 1 : clamp01((t - g.done) / 600)) * fade;
      const size = glyphSize(P.S);
      const gx = P.x + ((g.lo.x0 + g.lo.x1) / 2) * P.S + ox;
      let gy = P.y + g.lo.y1 * P.S + oy + 14 + size / 2;
      if (gy > H - 70) gy = P.y + g.lo.y0 * P.S + oy - 14 - size / 2;
      if (gk > 0.01) {
        ctx.save(); ctx.translate(gx - size / 2, gy - size / 2); ctx.scale(size / 20, size / 20);
        ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.lineCap = "round";
        ctx.shadowColor = `rgba(${g.c},${(0.6 * gk).toFixed(3)})`; ctx.shadowBlur = 8;
        ctx.strokeStyle = `rgba(${g.c},${(0.9 * gk).toFixed(3)})`;
        ctx.beginPath(); GLYPH[g.name](ctx); ctx.stroke(); ctx.restore();
      }
      const xsAll = xy.map((s) => s.x), ysAll = xy.map((s) => s.y);
      return { name: g.name, lines, glyph: gk > 0.01, stars: { l: Math.min(...xsAll), r: Math.max(...xsAll), t: Math.min(...ysAll), b: Math.max(...ysAll) },
               symbol: { l: gx - size / 2, r: gx + size / 2, t: gy - size / 2, b: gy + size / 2 } };
    });
    cv.skySigns = { t: show.t, at: show.at, fade, drawn };
  }

  addEventListener("pointermove", (ev) => { p.x = ev.clientX / W; p.y = ev.clientY / H; p.on = true; last = performance.now(); wake(); }, { passive: true });
  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, () => { touching = false; }, { passive: true });
  document.addEventListener("pointerleave", () => { p.on = false; }, { passive: true });
  document.addEventListener("mouseleave", () => { p.on = false; }, { passive: true });
  addEventListener("pointerdown", (ev) => {
    p.x = ev.clientX / W; p.y = ev.clientY / H; p.on = true; last = performance.now();
    touching = true;
    wake();
    if (ev.target.closest("a, form, button, input, summary")) return;
    const t = performance.now();
    if (!reduced.matches) { pulses.push({ x: ev.clientX, y: ev.clientY, t }); cv.skyPulses = (cv.skyPulses || 0) + 1; }
    // While the signs show (from the first star until fully faded), a tap only sends the pulse.
    if (!show) {
      show = { t, at: randomPlaces() };
      if (reduced.matches) { start(); setTimeout(start, CALM_SHOW + 50); } // one frame with them, one without
    }
  }, { passive: true });

  function frame(now) {
    const calm = reduced.matches;
    const light = lite();
    if (light && !calm && now - drawnAt < 30) { raf = requestAnimationFrame(frame); return; } // 30 frames a second
    drawnAt = now;
    const idle = now - last > 4000;
    const drift = idle && !calm && !light;
    const tx = drift ? 0.5 + Math.sin(now / 9000) * 0.18 : p.x;
    const ty = drift ? 0.5 + Math.cos(now / 11000) * 0.14 : p.y;
    // half the frames on a phone: each one eases twice as far
    const k = calm ? 1 : light ? 0.12 : 0.06;
    e.x += (tx - e.x) * k;
    e.y += (ty - e.y) * k;
    const lensOn = light ? touching : p.on && !idle;
    e.lens = calm ? 0 : e.lens + ((lensOn ? 1 : 0) - e.lens) * (light ? 0.15 : 0.08);
    const dx = e.x - 0.5, dy = e.y - 0.5, cx = p.x * W, cy = p.y * H;
    const R = Math.min(220, Math.max(130, W * 0.14));
    const diagonal = Math.hypot(W, H);
    // Taps are timed with performance.now(); a frame's time stamp can be a little older than a tap that came just before
    // it, so the rings and the signs use performance.now() too (a ring's size is never below 0).
    const clock = performance.now();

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
        const ring = Math.max(0, (clock - q.t) * 0.55), band = Math.abs(Math.hypot(x - q.x, y - q.y) - ring);
        if (band < 36) { const f = (1 - band / 36) * Math.max(0, 1 - ring / diagonal); a = Math.min(1, a + f); rad += f * 1.6; }
      }
      ctx.fillStyle = `rgba(${s.c},${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.283); ctx.fill();
      if (rad > 1.9) { ctx.fillStyle = `rgba(${s.c},${(a * 0.12).toFixed(3)})`; ctx.beginPath(); ctx.arc(x, y, rad * 4, 0, 6.283); ctx.fill(); }
    }
    // the rings themselves, faint lime fading out
    pulses = pulses.filter((q) => (clock - q.t) * 0.55 < diagonal);
    for (const q of pulses) {
      const ring = Math.max(0, (clock - q.t) * 0.55), fade = Math.max(0, 1 - ring / (diagonal * 0.6));
      ctx.strokeStyle = `rgba(200,230,90,${(fade * 0.35).toFixed(3)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(q.x, q.y, ring, 0, 6.283); ctx.stroke();
    }
    // Leo and Aquarius
    drawSigns(clock, dx, dy, calm);
    // now and then a shooting star
    if (!calm && !meteor && now > nextMeteor) {
      const fromLeft = r() < 0.5;
      meteor = { x: fromLeft ? r() * W * 0.5 : W * 0.5 + r() * W * 0.5, y: r() * H * 0.35, vx: (fromLeft ? 1 : -1) * (6 + r() * 4), vy: 2.5 + r() * 2, life: 0 };
      nextMeteor = now + 7000 + r() * 9000;
    }
    if (meteor) {
      const m = meteor;
      const step = light ? 2 : 1;
      m.x += m.vx * step; m.y += m.vy * step; m.life += step;
      const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 14, m.y - m.vy * 14);
      g.addColorStop(0, "rgba(240,250,220,.9)"); g.addColorStop(1, "rgba(200,230,90,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 14, m.y - m.vy * 14); ctx.stroke();
      if (m.life > 70 || m.x < -50 || m.x > W + 50 || m.y > H + 50) meteor = null;
    }
    // the nebula drifts very slowly the same way as the near stars (not on a phone: there it stays still)
    glows.forEach((g, i) => {
      if (!g || light) return;
      const depth = [0.5, 0.35, 0.2][i];
      g.style.transform = `translate3d(${rest[i].x * W - dx * depth * 120}px,${rest[i].y * H - dy * depth * 90}px,0)`;
    });
    // the name's light follows the eye
    if (name && nameBox && nameBox.width) {
      name.style.setProperty("--tx", `${(((e.x * W - nameBox.left) / nameBox.width) * 100).toFixed(1)}%`);
      name.style.setProperty("--ty", `${(((e.y * H - nameBox.top) / nameBox.height) * 100).toFixed(1)}%`);
    }
    cv.skyFrames = (cv.skyFrames || 0) + 1;
    // lite: stop once nothing needs another frame (the next touch starts it again)
    const settling = Math.abs(tx - e.x) + Math.abs(ty - e.y) > 0.002 || e.lens > 0.01;
    const busy = touching || pulses.length > 0 || show !== null || meteor !== null || settling;
    raf = calm || document.hidden || (light && !busy) ? 0 : requestAnimationFrame(frame);
  }

  const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
  build();
  start();
  // The name's size is known only once its font has arrived.
  document.fonts?.ready.then(() => { nameBox = name ? name.getBoundingClientRect() : null; });
  addEventListener("resize", later(() => { build(); if (reduced.matches || lite()) start(); }, 150));
  // Hidden: everything stops, the signs too (their clock is moved on by the time away, so they carry on where they were).
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; hiddenAt = performance.now(); }
    else { if (show && hiddenAt) show.t += performance.now() - hiddenAt; hiddenAt = 0; start(); }
  });
  reduced.addEventListener("change", start);
}

if (canvas) (live ? moving : still)(canvas);
