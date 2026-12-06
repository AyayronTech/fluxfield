/**
 * flux.js — Fluxfield engine. Zero dependencies, browser + importable math for tests.
 * A flow-field particle system: hundreds of particles surf a slowly-evolving
 * angle field, leaving neon trails. Mouse acts as a gravity well (move to stir,
 * click to burst).
 *
 *   import { createFluxField } from "./flux.js";
 *   const fx = createFluxField(document.querySelector("canvas"), { preset });
 *   fx.shuffle(); fx.exportPNG(); fx.destroy();
 *
 * MIT License — Aaron Richards (@AaronRicha54778)
 */

/** Wrap v into [0, m). Pure + tested. */
export function wrap(v, m) {
  return ((v % m) + m) % m;
}

/** Linear interpolation. Pure + tested. */
export function mix(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Cheap smooth pseudo-noise angle field. Layered sin/cos keeps it fast
 * (no simplex tables) while looking organic. Always finite. Pure + tested.
 */
export function flowAngle(x, y, t, scale = 0.0022, swirl = 2.4) {
  const n =
    Math.sin(x * scale + t * 0.35) +
    Math.sin(y * scale * 1.3 - t * 0.22) * 0.7 +
    Math.sin((x + y) * scale * 0.6 + t * 0.13) * 0.5;
  return n * Math.PI * swirl * 0.5;
}

const TAU = Math.PI * 2;

export function createFluxField(canvas, opts = {}) {
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  let raf = 0, running = true, last = performance.now(), t = Math.random() * 100;
  let particles = [];
  const mouse = { x: -9999, y: -9999, active: false, burst: 0 };

  let o = {
    count: 700, speed: 1.0, lineWidth: 1.2, trail: 0.08,
    scale: 0.0022, swirl: 2.4, bg: "#05060a",
    hues: [190, 265, 320, 170], glow: true, mouseForce: 9000,
    ...opts,
  };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    W = Math.max(2, r.width); H = Math.max(2, r.height);
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H);
    seed();
  }

  function seed() {
    particles = Array.from({ length: o.count }, () => spawn(true));
  }

  function spawn(anywhere = false) {
    const h = o.hues[(Math.random() * o.hues.length) | 0] + (Math.random() * 24 - 12);
    return {
      x: Math.random() * W, y: anywhere ? Math.random() * H : Math.random() < 0.5 ? Math.random() * W : 0,
      px: 0, py: 0, vx: 0, vy: 0,
      hue: h, life: 200 + Math.random() * 400, age: 0,
      w: o.lineWidth * (0.5 + Math.random()),
    };
  }

  function step(dt) {
    t += dt * 0.00035 * (0.4 + o.speed);
    // fade for trails
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = hexToTrail(o.bg, o.trail);
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = o.glow ? "lighter" : "source-over";
    ctx.lineCap = "round";

    const mfx = mouse.active ? o.mouseForce : 0;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.px = p.x; p.py = p.y;
      const a = flowAngle(p.x, p.y, t, o.scale, o.swirl);
      const tx = Math.cos(a) * 60 * o.speed, ty = Math.sin(a) * 60 * o.speed;
      p.vx = mix(p.vx, tx, 0.06); p.vy = mix(p.vy, ty, 0.06);
      if (mfx) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy + 200;
        const f = Math.min(mfx / d2, 6) + mouse.burst;
        p.vx += (dx / Math.sqrt(d2)) * f; p.vy += (dy / Math.sqrt(d2)) * f;
      }
      p.x += ((p.vx * dt) / 1000) * 3.2;
      p.y += ((p.vy * dt) / 1000) * 3.2;
      p.age++;
      // soft wrap with respawn so trails never clump on edges
      if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20 || p.age > p.life) {
        Object.assign(p, spawn());
        continue;
      }
      const light = 45 + 20 * Math.sin(p.age * 0.02 + p.hue);
      ctx.strokeStyle = `hsla(${p.hue}, 95%, ${light}%, 0.75)`;
      ctx.lineWidth = p.w;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    mouse.burst *= 0.9;
    ctx.globalCompositeOperation = "source-over";
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(now - last, 50); last = now;
    step(dt);
    fps.tick(now);
    raf = requestAnimationFrame(frame);
  }

  const fps = {
    n: 0, start: performance.now(), value: 60,
    tick(now) {
      this.n++;
      if (now - this.start > 500) {
        this.value = Math.round((this.n * 1000) / (now - this.start));
        this.n = 0; this.start = now;
        onFpsCb?.(this.value);
      }
    },
  };
  let onFpsCb = null;

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true;
  };
  const onLeave = () => { mouse.active = false; };
  const onDown = (e) => { onMove(e); mouse.burst = 5; };

  function hexToTrail(hex, alpha) {
    // "#rrggbb" -> "rgba(r,g,b,alpha)" for the fade fill
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointerdown", onDown);
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (mq?.matches) running = false;

  resize();
  raf = requestAnimationFrame((n) => { last = n; raf = requestAnimationFrame(frame); });

  return {
    setOptions(next) { Object.assign(o, next); if (next.count) seed(); if (next.bg) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H); } },
    applyPreset(p) { this.setOptions({ ...p, name: undefined }); },
    shuffle() { t = Math.random() * 100; seed(); },
    pause() { running = false; cancelAnimationFrame(raf); },
    play() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    get paused() { return !running; },
    onFps(cb) { onFpsCb = cb; },
    exportPNG(name = "fluxfield.png") {
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png"); a.download = name; a.click();
    },
    destroy() { running = false; cancelAnimationFrame(raf); ro.disconnect(); },
  };
}
