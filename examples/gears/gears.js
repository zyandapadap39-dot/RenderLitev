// Draw two gears with the same module. Their pitch circles meet at a single point.
const W = innerWidth,
  H = innerHeight,
  L = Math.min(W, H),
  portrait = W / H < 0.8;
const canvas = document.querySelector('canvas');
canvas.width = W;
canvas.height = H;
const c = canvas.getContext('2d', { alpha: false });
const TAU = Math.PI * 2;
const R = portrait ? Math.min(W * 0.303, H * 0.181) : Math.min(W * 0.167, H * 0.236);
const slope = portrait ? -0.47 : -0.72;
const dx = (Math.cos(slope) * R * 4) / 3,
  dy = (Math.sin(slope) * R * 4) / 3;
const x1 = (portrait ? W * 0.5 : W * 0.721) - (dx - (2 * R) / 3) / 2;
const y1 = (portrait ? H * 0.478 : H * 0.45) + R * 0.06;
const x2 = x1 + dx,
  y2 = y1 + dy;
const gold = ['#ffcc79', '#d27724', '#783812', '#ffb744', '#ffeda3'];
const jade = ['#92ffe5', '#0cb5ad', '#0a5059', '#27ded0', '#c9fff4'];
const dials = document.querySelectorAll('strong');
const meters = document.querySelectorAll('.track i');
const points = (n, fn) => {
  for (let i = 0; i < n; i++) fn((TAU * i) / n, i);
};
const point = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

function circle(ctx, x, y, r, color, weight = 0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (weight) {
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}
function radial(ctx, x, y, r, inner, outer) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  return g;
}
function linear(ctx, r, angle, colors) {
  const stops = ctx.createLinearGradient(...point(-r, angle), ...point(r, angle));
  colors.forEach((v, i) => stops.addColorStop(i / (colors.length - 1), v));
  return stops;
}

// Approximate each tooth with sampled involute flanks and a round root.
function profile(radius, count, large) {
  const pitch = TAU / count,
    m = (radius * 2) / count;
  const pressure = (20 * Math.PI) / 180,
    base = radius * Math.cos(pressure);
  const root = radius - 1.22 * m,
    tip = radius + m,
    start = Math.max(root, base);
  const half = (r) => {
    const a = Math.acos(Math.min(1, base / r));
    return pitch * 0.238 + Math.tan(pressure) - pressure - (Math.tan(a) - a);
  };
  const p = new Path2D();
  points(count, (theta, i) => {
    const width = half(start);
    if (i === 0) p.moveTo(...point(root, theta - pitch / 2));
    p.arc(0, 0, root, theta - pitch / 2, theta - width);
    for (let j = 0; j <= 6; j++) {
      const r = start + ((tip - start) * j) / 6;
      p.lineTo(...point(r, theta - half(r)));
    }
    p.arc(0, 0, tip, theta - half(tip), theta + half(tip));
    for (let j = 6; j >= 0; j--) {
      const r = start + ((tip - start) * j) / 6;
      p.lineTo(...point(r, theta + half(r)));
    }
    p.lineTo(...point(root, theta + width));
    p.arc(0, 0, root, theta + width, theta + pitch / 2);
  });
  p.closePath();
  if (large) {
    points(6, (a) => {
      p.moveTo(...point(radius * 0.36, a - 0.24));
      p.arc(0, 0, radius * 0.36, a - 0.24, a + 0.24);
      p.quadraticCurveTo(...point(radius * 0.365, a + 0.337), ...point(radius * 0.48, a + 0.342));
      p.lineTo(...point(radius * 0.67, a + 0.384));
      p.quadraticCurveTo(...point(radius * 0.762, a + 0.401), ...point(radius * 0.762, a + 0.28));
      p.arc(0, 0, radius * 0.762, a + 0.28, a - 0.28, true);
      p.quadraticCurveTo(...point(radius * 0.762, a - 0.401), ...point(radius * 0.67, a - 0.384));
      p.lineTo(...point(radius * 0.48, a - 0.342));
      p.quadraticCurveTo(...point(radius * 0.365, a - 0.337), ...point(radius * 0.36, a - 0.24));
      p.closePath();
    });
  } else {
    points(6, (a) => {
      const [x, y] = point(radius * 0.59, a);
      p.moveTo(x + radius * 0.098, y);
      p.arc(x, y, radius * 0.098, 0, TAU);
      p.closePath();
    });
  }
  return p;
}
const big = profile(R, 36, true),
  small = profile(R / 3, 12, false);
const backdrop = document.createElement('canvas');
backdrop.width = W;
backdrop.height = H;
const b = backdrop.getContext('2d');
b.fillStyle = radial(b, x1, y1, L * 0.96, '#16354a', '#070f1c');
b.fillRect(0, 0, W, H);
const step = L * 0.05;
for (let i = 0; i < W; i += step)
  for (let j = 0; j < H; j += step) circle(b, i, j, L * 0.00115, '#56778b55');
for (const [x, y, r] of [
  [x1, y1, R],
  [x2, y2, R / 3],
]) {
  b.save();
  b.translate(x, y);
  for (let j = 0; j < 2; j++) circle(b, 0, 0, r + R * (0.14 + j * 0.095), '#769aaf50', L * 0.0011);
  circle(b, 0, 0, r * 0.9, radial(b, 0, 0, r * 0.9, '#182737', '#050e19'));
  points(120, (a, i) => {
    b.beginPath();
    b.moveTo(...point(r + R * 0.139, a));
    b.lineTo(...point(r + R * (i % 5 ? 0.157 : 0.187), a));
    b.strokeStyle = '#84abc47a';
    b.lineWidth = L * (i % 5 ? 0.001 : 0.002);
    b.stroke();
  });
  b.restore();
}
function rim(x, y, r, palette, arc, progress) {
  c.save();
  c.translate(x, y);
  const start = -Math.PI / 2;
  c.strokeStyle = palette[0];
  c.lineWidth = L * 0.0045;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, r + R * 0.139, start, start + arc * progress, arc < 0);
  c.stroke();
  c.restore();
}
function gear(x, y, r, path, theta, palette, large, marker) {
  const [bright, mid, shadow, base, edge] = palette;
  c.save();
  c.translate(x, y);
  // A constant world-space light illuminates both moving surfaces.
  const finish = linear(c, r, 1.04, [mid, edge, bright, base, mid, bright]);
  const metal = linear(c, r, 1.04, ['#ecf5ff', '#425969', '#172c3c', '#afc3cd']);
  c.rotate(theta);
  c.lineJoin = 'round';
  c.save();
  c.translate(Math.sin(theta) * R * 0.048, Math.cos(theta) * R * 0.048);
  c.shadowBlur = R * 0.09;
  c.shadowOffsetY = R * 0.06;
  c.shadowColor = '#010409ed';
  c.fillStyle = shadow;
  c.fill(path, 'evenodd');
  c.restore();
  for (let i = 5; i > 0; i--) {
    c.save();
    c.translate(Math.sin(theta) * R * 0.009 * i, Math.cos(theta) * R * 0.009 * i);
    c.fillStyle = i === 5 ? '#091425' : shadow;
    c.fill(path, 'evenodd');
    c.restore();
  }
  c.fillStyle = finish;
  c.fill(path, 'evenodd');
  c.strokeStyle = '#ffe9ae99';
  c.lineWidth = R * 0.005;
  c.stroke(path);
  for (let i = 0; i < 5; i++)
    circle(c, 0, 0, r * ((large ? 0.862 : 0.751) + 0.011 * i), '#18263130', 0.0033 * R);
  if (large) {
    circle(c, 0, 0, r * 0.815, shadow, r * 0.005);
    circle(c, 0, 0, r * 0.8, edge, r * 0.005);
    points(6, (a) => {
      const [x, y] = point(r * 0.51, a + TAU / 12);
      circle(c, x, y, r * 0.031, shadow);
      circle(c, x, y, r * 0.023, '#102032');
      circle(c, x - r * 0.003, y - r * 0.005, r * 0.01, '#6b7f87');
    });
  }
  const hub = r * (large ? 0.285 : 0.412);
  circle(c, 0, 0, hub, '#061323');
  circle(c, 0, 0, hub * 0.95, metal);
  circle(c, 0, 0, hub * 0.8, '#192d3d');
  circle(c, 0, 0, hub * 0.62, '#091324');
  circle(c, 0, 0, hub * 0.54, metal);
  c.beginPath();
  points(6, (a, i) =>
    i ? c.lineTo(...point(hub * 0.307, a)) : c.moveTo(...point(hub * 0.307, a))
  );
  c.closePath();
  c.fillStyle = '#111b28';
  c.fill();
  c.rotate(marker);
  const distance = r * (large ? 0.853 : 0.66);
  const pin = r * (large ? 0.07 : 0.134);
  circle(c, distance, 0, pin * 1.25, '#142133');
  circle(c, distance, 0, pin * 0.79, '#ffffff');
  c.restore();
}
window.renderFrame = (seconds, { duration }) => {
  const u = Math.max(0, Math.min(1, (seconds / duration - 0.035) / 0.824));
  const p = u * u * (3 - 2 * u);
  c.drawImage(backdrop, 0, 0);
  rim(x1, y1, R, gold, TAU, p);
  rim(x2, y2, R / 3, jade, -TAU, 3 * p >= 3 ? 1 : (3 * p) % 1);
  const theta = slope + TAU * p,
    phi = slope + Math.PI / 12 - 3 * TAU * p;
  gear(x1, y1, R, big, theta, gold, true, -Math.PI / 2 - slope);
  gear(x2, y2, R / 3, small, phi, jade, false, -Math.PI / 2 - slope - Math.PI / 12);
  for (const [i, turns] of [p, 3 * p].entries()) {
    dials[i].textContent = turns.toFixed(2);
    dials[i].nextElementSibling.textContent = turns.toFixed(2) === '1.00' ? 'turn' : 'turns';
    meters[i].style.transform =
      'scaleX(' + (turns >= 1 && turns === Math.floor(turns) ? 1 : turns % 1) + ')';
  }
};
window.renderFrame.seekable = true;
