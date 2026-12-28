// Project a banded sphere and its ring plane, then composite the near and far halves.
const W = innerWidth,
  H = innerHeight,
  wide = W / H > 1.3;
const canvas = document.querySelector('canvas');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const pi = Math.PI,
  tau = pi * 2;
let seed = 9184;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function layer(w, h) {
  const tile = document.createElement('canvas');
  tile.width = Math.ceil(w);
  tile.height = Math.ceil(h);
  return tile.getContext('2d');
}
const R = wide ? Math.min(0.315 * H, 0.2 * W) : Math.min(0.252 * W, 0.212 * H);
const X = W * (wide ? 0.704 : 0.52),
  Y = H * (wide ? 0.484 : 0.601);
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
const sky = layer(W, H);
sky.fillStyle = '#060916';
sky.fillRect(0, 0, W, H);
glow(sky, 0.77 * W, 0.35 * H, H * 1.02, '#273967');
glow(sky, 0.47 * W, 0.83 * H, H * 0.69, '#332544');
glow(sky, 0, 0, H * 0.8, '#131f36');
for (let i = 0; i < 170; i++) {
  const x = rand() * W,
    y = H * (0.95 - (0.76 * x) / W + rand() * 0.36 - 0.18);
  glow(sky, x, y, rand() * R * 0.82 + 10, rand() > 0.55 ? '#7679f51a' : '#b25f9d11');
}
const stars = [];
for (let i = 0; i < 1300; i++) {
  const x = W * rand(),
    y = H * rand(),
    a = rand(),
    radius = ((0.36 + rand() ** 5 * 1.31) * R) / 250;
  if (i < 60) {
    stars.push([x, y, a, radius]);
    continue;
  }
  sky.fillStyle = 'rgba(223,234,255,' + (0.08 + a * 0.57) + ')';
  sky.beginPath();
  sky.arc(x, y, radius, 0, tau);
  sky.fill();
}
function planet(r, moon = false) {
  const d = Math.ceil(2 * r);
  const map = layer(d, d),
    pixels = map.createImageData(d, d);
  for (let row = 0; row < d; row++)
    for (let col = 0; col < d; col++) {
      const x = (2 * (col + 0.5)) / d - 1,
        y = (2 * (row + 0.5)) / d - 1;
      if (x * x + y * y > 1) continue;
      const z = Math.sqrt(1 - x * x - y * y);
      const v =
        y * 0.957 - z * 0.29 + 0.003 * Math.sin(6 * x + 24 * y) + 0.002 * Math.cos(19 * x - 31 * y);
      const latitude =
        Math.sin(v * 17) +
        0.34 * Math.sin(v * 63) +
        0.16 * Math.cos(v * 107) +
        0.12 * Math.sin(v * 217);
      const band =
        0.5 +
        0.33 * latitude +
        0.055 * Math.cos(v * 523) +
        0.04 * Math.sin(v * 809) +
        0.026 * (rand() - 0.5);
      const shine = Math.max(0, -0.82 * x - 0.49 * y + 0.27 * z);
      const rim = (1 - z) ** 4;
      const base = moon ? [181, 184, 202] : [245 + band * 22, 129 + band * 95, 61 + band * 103];
      const shadow = !moon && v > 0.18 && v < 0.25 && x > -0.1 ? 0.51 : 1;
      const intensity = (0.044 + Math.pow(shine, 0.62) * 1.06) * shadow;
      const grain = (rand() - 0.5) * (moon ? 38 : 5);
      const k = 4 * (row * d + col);
      for (let c = 0; c < 3; c++)
        pixels.data[k + c] = base[c] * intensity + [9, 9, 23][c] + rim * [92, 69, 55][c] + grain;
      pixels.data[k + 3] = Math.min(255, (1 - x * x - y * y) * r * 130);
    }
  map.putImageData(pixels, 0, 0);
  return map.canvas;
}
const globe = planet(R * 1.2),
  moon = planet(Math.max(24, 0.13 * R), true);
const rings = layer(4.3 * R, 1.45 * R);
rings.translate(rings.canvas.width / 2, rings.canvas.height / 2);
rings.scale(1, 0.314);
for (let i = 0; i < 1200; i++) {
  const v = i / 1200,
    r = R * (1.15 + 0.91 * v);
  let a =
    v < 0.18
      ? 0.23
      : v < 0.61
        ? 0.95
        : v < 0.656
          ? 0.022
          : v < 0.9
            ? 0.68
            : v < 0.921
              ? 0.05
              : 0.48;
  a *= 0.42 + 0.43 * rand() + 0.11 * Math.sin(160 * v) + 0.06 * Math.sin(770 * v);
  rings.strokeStyle = 'rgba(' + (v < 0.64 ? '255,212,165,' : '255,228,197,') + a + ')';
  rings.lineWidth = 0.00172 * R;
  rings.beginPath();
  rings.arc(0, 0, r, 0, tau);
  rings.stroke();
}
function drawRings(front) {
  const w = rings.canvas.width,
    h = rings.canvas.height;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2, front ? 0 : -h / 2, w, h / 2);
  ctx.clip();
  ctx.drawImage(rings.canvas, -w / 2, -h / 2);
  ctx.restore();
}

const bar = document.querySelector('.line b');
window.renderFrame = (time, { duration }) => {
  const phase = (tau * time) / duration;
  ctx.drawImage(sky.canvas, 0, 0);
  for (const [x, y, a, r] of stars) {
    ctx.fillStyle = 'rgba(240,248,255,' + (0.56 + 0.41 * Math.sin(phase * 2 + a * tau)) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 1.6 * r, 0, tau);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(X + R * 0.032 * Math.cos(phase), Y + R * 0.044 * Math.sin(phase));
  ctx.rotate(-0.39 + 0.033 * Math.sin(phase));
  const zoom = 1 + 0.037 * Math.sin(phase);
  ctx.scale(zoom, zoom);
  glow(ctx, -0.54 * R, -0.51 * R, R * 1.5, '#ff894f77');
  ctx.strokeStyle = '#fff1dd40';
  ctx.lineWidth = Math.max(0.55, R * 0.0036);
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.41 * R, 0.76 * R, 0, 0, tau);
  ctx.stroke();
  const mx = 2.41 * R * Math.cos(phase + 4.2),
    my = 0.76 * R * Math.sin(phase + 4.2);
  const satellite = () => ctx.drawImage(moon, mx - 0.092 * R, my - 0.092 * R, 0.184 * R, 0.184 * R);
  if (my < 0) satellite();
  drawRings(false);
  ctx.shadowColor = '#eb8b4e80';
  ctx.shadowBlur = R * 0.055;
  ctx.drawImage(globe, -R, -R, 2 * R, 2 * R);
  ctx.shadowBlur = 0;
  drawRings(true);
  if (my >= 0) satellite();
  ctx.restore();
  bar.style.width = (100 * time) / duration + '%';
};
window.renderFrame.seekable = true;
