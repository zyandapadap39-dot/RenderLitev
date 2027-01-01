// Decorative only. Keep the original SVG when motion is off or Canvas is unavailable.
(() => {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  if (!motion.addEventListener || !window.IntersectionObserver || !window.ResizeObserver) {
    return;
  }

  const waves = new Map();
  const tau = Math.PI * 2;
  const { sin, cos } = Math;
  // Interpolate the two edge curves from motion.svg. Offset the inner
  // strands so the two sides of the fold travel slightly out of phase.
  const strands = Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    return { t, bend: sin(Math.PI * t) };
  });

  function draw(ctx, phase) {
    const sway = 26 * sin(phase);
    const lift = 21 * cos(phase);
    const roll = 38 * sin(phase - 1.2);
    const light = 0.58 + 0.045 * sin(phase + 0.6);
    ctx.clearRect(0, 0, 940, 760);

    const ink = ctx.createLinearGradient(180, 520, 947, 50);
    ink.addColorStop(0, "#ff452500");
    ink.addColorStop(0.29, "#ee381547");
    ink.addColorStop(light - 0.09, "#ff672cd6");
    ink.addColorStop(light, "#ffab75");
    ink.addColorStop(light + 0.17, "#f95527b8");
    ink.addColorStop(1, "#fc46253b");

    // A soft wash behind the crossing keeps the glow independent of line width.
    ctx.save();
    ctx.translate(608 + sway, 201 + lift * 0.35);
    ctx.rotate(0.14 + roll * 0.002);
    ctx.scale(1, 0.37);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 308);
    glow.addColorStop(0, "#ff773865");
    glow.addColorStop(0.52, "#f958232b");
    glow.addColorStop(1, "#ff581a00");
    ctx.fillStyle = glow;
    ctx.fillRect(-308, -308, 616, 616);
    ctx.restore();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.05;
    for (const { t, bend } of strands) {
      const x = 462 + 77 * t + 20 * bend + sway * (1 - t) - roll * t * 0.55;
      const y = 134 + 119 * t - 35 * bend + lift * (1 - t) + sway * t;
      ctx.beginPath();
      ctx.moveTo(-65, 570 + 148 * t);
      ctx.bezierCurveTo(
        170 + 183 * t,
        435 + 404 * t + 80 * bend + roll,
        x - 217 - 85 * t - 30 * bend,
        y - 75 + 174 * t - 30 * bend,
        x, y,
      );
      ctx.bezierCurveTo(
        x + 237 + 10 * t + 25 * bend,
        y + 82 - 163 * t + 40 * bend,
        690 + 67 * t + 95 * bend + lift,
        385 - 318 * t - 22 * bend + roll,
        1065, 371 - 526 * t - sway,
      );
      ctx.stroke();
    }

    // The editor's keyframe and tangent follow the crest.
    ctx.save();
    ctx.translate(sway, lift);
    ctx.strokeStyle = "#ff966d";
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.moveTo(115, 274);
    ctx.bezierCurveTo(220, 113, 315, 40, 462, 91);
    ctx.bezierCurveTo(609, 142, 781, 381 + roll - lift, 1006, 418 - lift);
    ctx.stroke();
    ctx.globalAlpha = 0.68;
    ctx.beginPath();
    ctx.moveTo(349, 52);
    ctx.lineTo(575, 130);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#211512";
    for (const [x, y] of [[349, 52], [575, 130]]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, tau);
      ctx.fill();
      ctx.stroke();
    }
    ctx.translate(462, 91);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#ff8056";
    ctx.fillRect(-5.5, -5.5, 11, 11);
    ctx.restore();
  }

  let frame = 0;
  let last = 0;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    // A slow ambient animation needs only 30 updates per second.
    if (last && now - last < 1000 / 30 - 1) return;
    const delta = last ? Math.min(now - last, 64) : 0;
    last = now;
    for (const [canvas, wave] of waves) {
      if (!wave.visible) continue;
      wave.phase += (delta * tau) / wave.period;
      draw(wave.ctx, wave.phase);
      if (!canvas.classList.contains("is-moving")) canvas.classList.add("is-moving");
    }
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!motion.matches) {
      for (const [canvas, wave] of waves) {
        wave.ctx.clearRect(0, 0, 940, 760);
        canvas.classList.remove("is-moving");
      }
    } else if (!document.hidden && [...waves.values()].some((wave) => wave.visible)) {
      frame = requestAnimationFrame(tick);
    }
  }

  const visibility = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) waves.get(entry.target).visible = entry.isIntersecting;
      sync();
    },
    { rootMargin: "80px 0px" },
  );
  const resize = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const width = Math.min(1880, Math.round(contentRect.width * devicePixelRatio));
      if (!width || target.width === width) continue;
      target.width = width;
      target.height = Math.round((width * 760) / 940);
      const wave = waves.get(target);
      wave.ctx.setTransform(width / 940, 0, 0, target.height / 760, 0, 0);
      if (motion.matches && wave.visible) draw(wave.ctx, wave.phase);
    }
  });
  for (const canvas of document.querySelectorAll("canvas.wave")) {
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    const top = canvas.classList.contains("wave-top");
    waves.set(canvas, {
      ctx,
      visible: false,
      phase: top ? -0.9 : 2.6,
      period: top ? 22000 : 29000,
    });
    visibility.observe(canvas);
    resize.observe(canvas);
  }
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
})();
