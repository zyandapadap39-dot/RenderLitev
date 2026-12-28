'use strict';
// A lightweight variation on the Orbit example. The gas bands, ring shadows and
// moon texture are pre-rendered so older PCs only composite the moving layers.
(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('orbit'),
    ctx = canvas.getContext('2d'),
    space = $('starscape'),
    sky = space.getContext('2d');
  const hero = $('preview'),
    play = $('toggle'),
    slider = $('seek'),
    expand = $('expand'),
    planet = $('poster');
  const moon = new Image();
  moon.src = 'assets/moon.webp';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const period = 8000,
    TAU = Math.PI * 2;
  let playing = !motion.matches,
    time = 2000,
    active = true,
    dragging = false,
    frame = 0,
    prev,
    lastPaint = 0;
  let width = 0,
    height = 0,
    seed = 372516;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function fit(c) {
    const box = c.getBoundingClientRect(),
      dpr = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(box.width * dpr);
    c.height = Math.round(box.height * dpr);
    c.getContext('2d').scale(dpr, dpr);
    return [box.width, box.height];
  }
  function glow(g, x, y, r, color) {
    const l = g.createRadialGradient(x, y, 0, x, y, r);
    l.addColorStop(0, color);
    l.addColorStop(1, 'transparent');
    g.fillStyle = l;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function shine(g, x, y, s, intensity) {
    g.globalAlpha = intensity;
    glow(g, x, y, s * 6, '#ffba7f77');
    g.fillStyle = '#ffedcb';
    g.beginPath();
    g.arc(x, y, s * 0.6, 0, TAU);
    g.fill();
    for (let i = 0; i < 2; i++) {
      g.fillRect(x - s * (3 + i), y - 0.22, s * (6 + i * 2), 0.44);
      g.fillRect(x - 0.22, y - s * (4 + i), 0.44, s * (8 + i * 2));
    }
    g.globalAlpha = 1;
  }
  function background() {
    const [w, h] = fit(space);
    seed = 65436;
    const mobile = w < 741;
    const x0 = w * (mobile ? 0.5 : 0.69),
      y0 = h * (mobile ? 0.76 : 0.47),
      u = mobile ? w * 0.63 : w * 0.32;
    for (let i = 0; i < 115; i++) {
      const t = random() - 0.5;
      const x = x0 + t * u * 2,
        y = y0 - t * u * 0.7 + (random() - 0.5) * u * 0.5;
      glow(sky, x, y, random() * u * 0.32 + 25, random() < 0.68 ? '#fd5f1b0a' : '#d7795307');
    }
    for (let i = 0; i < Math.floor((w * h) / 535); i++) {
      const x = w * random(),
        y = h * random(),
        t = random();
      const r = 0.24 + 0.91 * t ** 10;
      sky.fillStyle =
        'rgba(' + (i % 4 ? '255,235,216,' : '196,216,255,') + (0.12 + random() * 0.68) + ')';
      sky.beginPath();
      sky.arc(x, y, r, 0, TAU);
      sky.fill();
      if (i % 105 === 0) shine(sky, x, y, 1 + random(), 0.35 + random() * 0.58);
    }
  }
  function resize() {
    background();
    [width, height] = fit(canvas);
    draw();
  }
  function draw() {
    const p = (time / period) * TAU;
    ctx.clearRect(0, 0, width, height);
    if (!planet.naturalWidth || !width) return;
    const r = Math.min(width / 4.88, height / 2.8) * (1 + 0.018 * Math.sin(p));
    const cx = width * 0.5 + Math.cos(p) * r * 0.025,
      cy = height * 0.501 + Math.sin(p) * r * 0.024;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.021 * Math.sin(p));
    glow(ctx, -0.72 * r, -0.55 * r, r * 1.48, '#ff591f51');
    glow(ctx, -0.74 * r, -0.65 * r, r * 0.5, '#ffad4e5a');
    glow(ctx, 1.26 * r, -0.55 * r, r * 0.86, '#fc59142b');
    const small = (x, y, size) => {
      if (moon.naturalWidth) ctx.drawImage(moon, x - size, y - size, 2 * size, 2 * size);
    };
    const a = p + 2.5;
    const mx = 1.92 * r * Math.cos(a),
      my = 0.97 * r * Math.sin(a) - mx * 0.16;
    if (Math.sin(a) < 0) small(mx, my, 0.095 * r);
    ctx.drawImage(planet, -2.44 * r, -1.4 * r, 4.88 * r, 2.8 * r);
    // Dust moves in the inclined ring plane. Occlude points behind the planet.
    ctx.save();
    ctx.rotate(-0.398);
    seed = 241;
    for (let i = 0; i < 470; i++) {
      const orbit = 2.235 + random() ** 3 * 0.22;
      const theta = random() * TAU + p * (i % 5 === 0 ? 2 : 1);
      const x = orbit * Math.cos(theta),
        y = orbit * 0.249 * Math.sin(theta) + (random() - 0.5) * 0.056;
      if (y < 0 && x * x + y * y < 1) continue;
      const s = random() ** 4 * 1.3 + 0.25;
      ctx.globalAlpha = 0.28 + random() * 0.57;
      ctx.fillStyle = i % 4 ? '#ff9760' : '#ffefbc';
      ctx.fillRect(x * r, y * r, s, s);
    }
    ctx.restore();
    if (Math.sin(a) >= 0) small(mx, my, 0.095 * r);
    small(r * (1.53 + 0.1 * Math.cos(p)), r * (0.63 + 0.22 * Math.sin(p)), r * 0.048);
    shine(ctx, -0.895 * r, -0.441 * r, 1.7 + 0.55 * Math.sin(p * 3), 0.9);
    shine(ctx, 1.89 * r, -0.76 * r, 1.1 + 0.4 * Math.cos(p * 2), 0.78);
    ctx.restore();
    planet.hidden = true;
  }
  function render() {
    $('clock').textContent = '00:' + String(Math.floor(time / 1000)).padStart(2, '0');
    slider.value = Math.round(time);
    slider.setAttribute('aria-valuetext', (time / 1000).toFixed(1) + ' of 8 seconds');
    slider.style.setProperty('--value', (time / period) * 100 + '%');
    draw();
  }
  function loop(stamp) {
    if (prev !== undefined) time = (time + stamp - prev) % period;
    prev = stamp;
    if (stamp - lastPaint >= 1000 / 30 - 1) {
      render();
      lastPaint = stamp;
    }
    frame = requestAnimationFrame(loop);
  }
  function status() {
    cancelAnimationFrame(frame);
    prev = undefined;
    const label = playing ? 'Pause animation' : 'Play animation';
    play.title = label;
    play.setAttribute('aria-label', label);
    play.querySelector('use').setAttribute('href', 'icons.svg#' + (playing ? 'pause' : 'play'));
    hero.classList.toggle('still', !playing);
    $('live').textContent = playing ? 'Live preview' : 'Paused';
    if (playing && active && !dragging && !document.hidden && !$('viewer').open)
      frame = requestAnimationFrame(loop);
  }
  slider.onpointerdown = () => {
    dragging = true;
    status();
  };
  for (const evt of ['pointerup', 'pointercancel'])
    window.addEventListener(evt, () => {
      if (dragging) {
        dragging = false;
        status();
      }
    });
  slider.oninput = () => {
    time = Number(slider.value);
    render();
  };
  play.onclick = () => {
    playing = !playing;
    status();
  };
  motion.addEventListener('change', () => {
    playing = !motion.matches;
    status();
  });
  document.addEventListener('visibilitychange', status);
  document.addEventListener('viewerstate', status);
  function fitButton() {
    const label =
      hero.classList.contains('expanded') || document.fullscreenElement === hero
        ? 'Exit expanded preview'
        : 'Expand preview';
    expand.title = label;
    expand.setAttribute('aria-label', label);
    expand
      .querySelector('use')
      .setAttribute('href', 'icons.svg#' + (label.startsWith('Exit') ? 'close' : 'fullscreen'));
  }
  expand.onclick = async () => {
    if (document.fullscreenElement === hero) {
      await document.exitFullscreen();
      return;
    }
    if (hero.classList.contains('expanded')) hero.classList.remove('expanded');
    else {
      try {
        await hero.requestFullscreen();
      } catch {
        hero.classList.add('expanded');
      }
    }
    fitButton();
  };
  document.addEventListener('fullscreenchange', fitButton);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && hero.classList.contains('expanded')) {
      hero.classList.remove('expanded');
      fitButton();
      expand.focus();
    }
  });
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    status();
  }).observe(hero);
  const size = new ResizeObserver(resize);
  size.observe(hero);
  size.observe(space.parentElement);
  planet.addEventListener('load', draw);
  moon.addEventListener('load', draw);
  resize();
  render();
  status();
})();
