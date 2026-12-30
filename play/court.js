// Adapted from RenderLite's Bounce Back example. Keep this function self-contained.
// The browser editor embeds its source and the selected settings in the downloaded HTML.
function createCourt(canvas, design) {
  'use strict';
  const ctx = canvas.getContext('2d');
  const tau = 2 * Math.PI;
  const night = design.sky === 'night';
  const paints = {
    orange: ['#ffdf74', '#ff912f', '#f35419', '#9f1925'],
    mint: ['#f6ffa6', '#85f5b6', '#13ba94', '#065f67'],
    violet: ['#ffdfec', '#f497ff', '#9952ee', '#48207f'],
    ice: ['#f7ffff', '#99ebff', '#388efa', '#282b9f'],
  };
  const colors = paints[design.ball] || paints.orange;
  const v = Math.min(canvas.width, canvas.height) / 360;
  const w = canvas.width / v;
  const h = canvas.height / v;
  const top = (360 - h) / 2;
  const left = (360 - w) / 2;
  const right = left + w;
  const floor = 259 + (h - 360) * 0.14;
  const radius = 52;
  const ink = '#211735';
  const cream = '#fff1bd';
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function smooth(x) {
    const p = clamp(x);
    return p * p * (3 - 2 * p);
  }
  function gradient(g, ...colors) {
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  }
  function oval(x, y, rx, ry, color, stroke = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.lineWidth = stroke;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function line(x, y, endX, endY, color, thickness = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
  function fill(d, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }
  function palm(x, y, scale) {
    const color = night ? '#080d2b' : '#442a59';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, Math.abs(scale));
    fill('M-7 220 Q-23 72 0 0 Q-15 83 5 220Z', color);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.scale(sign, 1);
        ctx.rotate(-0.85 + i * 0.47 + sign * 0.12);
        const size = 1 - Math.abs(i - 2) * 0.11;
        ctx.scale(size, size);
        fill('M0 0 Q40 -26 62 20 L53 11 L55 18 L45 8 L47 14 L36 4 L39 11 L27 3 L31 10 L19 3 L22 8 Z', color);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function sky(t) {
    const skyColors = night ? ['#070e30', '#293883', '#9572c8'] : ['#7a53b8', '#ff858a', '#ffce83'];
    ctx.fillStyle = gradient(ctx.createLinearGradient(0, top, 0, 202), ...skyColors);
    ctx.fillRect(left, top, w, 212 - top);
    const x = right - 82;
    const y = top + (night ? 57 : 76) + Math.max(0, -top) * 0.15;
    if (night) {
      for (let i = 1; i < 160; i++) {
        const sx = left + ((i * 139.23) % w);
        const sy = top + ((i * i * 7.2 + 23.18 * i) % (142 - top));
        const k = 0.47 + 0.3 * Math.cos(tau * t / 3 * (i % 3 + 1) + i * 5);
        oval(sx, sy, k, k, '#fbfcff');
        if (i % 16 === 0) {
          line(sx - k * 3, sy, sx + k * 3, sy, '#b7ecff', 0.55);
          line(sx, sy - k * 5, sx, sy + k * 5, '#ffffff', 0.55);
        }
      }
      const streak = smooth((t - 0.3) / 0.6);
      if (streak > 0 && streak < 1) {
        ctx.save();
        ctx.globalAlpha = Math.sin(Math.PI * streak);
        const tx = left + w * 0.6 - 130 * streak;
        const ty = top + 6 + 70 * streak;
        const tail = gradient(ctx.createLinearGradient(tx, ty, tx + 58, ty - 31), '#fff', '#adfaff00');
        line(tx, ty, tx + 58, ty - 31, tail, 1.2);
        oval(tx, ty, 1.4, 1.4, 'white');
        ctx.restore();
      }
    }
    const glow = gradient(ctx.createRadialGradient(x, y, 14, x, y, 88),
      night ? '#85eaff99' : '#ffc167cc', night ? '#4e82ff00' : '#ff9a8200');
    oval(x, y, 88, 88, glow);
    if (night) {
      oval(x, y, 24, 24, '#cdfaff');
      oval(x, y, 21, 21, '#f4ffff');
      for (const [dx, dy, r] of [[-12, 2, 4], [-5, 9, 2.5], [7, -12, 3]]) {
        oval(x + dx, y + dy, r, r, '#d5effc');
      }
    } else {
      oval(x, y, 36, 36, '#fff2b9');
    }
    for (let i = 0; i < 6; i++) {
      const px = left + i * w / 5 + 6 * Math.sin(t * tau / 3 + i);
      const py = 91 + (i * 29) % 56;
      oval(px, py, 41, 1.4, night ? '#b8a7ff40' : '#ffcf9299');
    }
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(left, 210);
      for (let x = left; x <= right + 20; x += 20) {
        ctx.lineTo(x, 144 + i * 12 + 13 * Math.sin(x * 0.042 + i) + 7 * Math.cos(x * 0.1));
      }
      ctx.lineTo(right, 210);
      ctx.fillStyle = (night ? ['#55448a', '#403174', '#292461'] : ['#c76a85', '#b75878', '#944569'])[i];
      ctx.fill();
    }
  }

  function city() {
    for (let i = -8; i <= 24; i++) {
      const x = i * 22;
      const height = 25 + ((i + 8) * 37) % 49;
      ctx.fillStyle = night ? '#111735' : '#763f68';
      ctx.fillRect(x, 205 - height, 23, height);
      ctx.fillRect(x + 4, 200 - height, 10, 6);
      for (let j = 0; j < 3; j++) {
        for (let k = 1; k < height / 7; k++) {
          if (Math.cos(i * 33 + j * 7 + k * 41) > 0.31) {
            ctx.fillStyle = night ? '#ffd788' : '#ff997e';
            ctx.fillRect(x + 3 + j * 6, 205 - height + k * 7, 3, 3);
          }
        }
      }
    }
    palm(left + 30, 62 + top * 0.25, 1.08);
    palm(right - 21, 96, -0.76);
    palm(left + 57, 137, 0.5);
    const post = night ? '#101532' : '#482e55';
    for (let x = left - 60; x < right + 60; x += 10) {
      for (const d of [-1, 1]) line(x, 159, x + 46 * d, 210, '#23173570', 0.65);
    }
    for (let x = 180 - 360; x <= right; x += 72) line(x, 156, x, 210, post, 2.6);
    line(left, 159, right, 159, post, 2.5);
    line(left, 205, right, 205, post, 12);
  }

  function ground() {
    const edge = night ? '#79e8ff' : '#b6dfc9';
    const floorColors = night ? ['#2456a4', '#172365', '#070e31'] : ['#459999', '#176187', '#103858'];
    ctx.fillStyle = gradient(ctx.createLinearGradient(0, 210, 0, top + h), ...floorColors);
    ctx.fillRect(left, 210, w, h + top - 210);
    line(left, 213, right, 213, edge, 2);
    for (const sign of [-1, 1]) {
      line(180 + sign * 103, 213, 180 + sign * 360, 396, edge, 3);
      line(180 + sign * 86, floor + 32, 180 + sign * 255, floor + 220, '#83e9ff40', 8);
    }
    oval(180, floor - 3, 133, 29, edge, 2);
    oval(180, floor - 3, 126, 26, night ? '#20519b' : '#398e96');
  }
  // An illustrated eight-panel basketball. The seams spin under a fixed key light.
  function ball(x, y, angle, squash) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 / squash, squash);
    const light = gradient(
      ctx.createRadialGradient(20, -27, 2, 6, -7, 58),
      ...colors
    );
    oval(0, 0, radius, radius, light);
    ctx.save();
    ctx.clip();
    ctx.rotate(angle);
    for (let j = -52; j <= 52; j += 3)
      for (let i = -52; i < 52; i += 3.4) {
        oval(i + (j % 2 ? 1.7 : 0), j, 0.72, 0.72, '#5b112339');
      }
    for (const path of [
      'M-54 0Q-2 10 54 0',
      'M0 -54 Q-23 0 0 54',
      'M-40 -36 C-12 -19 -13 27 -39 36',
      'M32 -42 C7 -25 7 25 32 42',
    ]) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.4;
      ctx.stroke(new Path2D(path));
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, 48, -1.52, -0.22);
    ctx.strokeStyle = colors[0];
    ctx.lineWidth = 3;
    ctx.stroke();
    oval(0, 0, radius, radius, ink, 3.6);
    ctx.restore();
  }

  function impact(x, u) {
    ctx.save();
    ctx.translate(x, floor);
    const distance = 1 - (1 - u) ** 2;
    ctx.globalAlpha = 1 - u;
    oval(0, 0, 50 + 55 * distance, 6 + 8 * distance, cream, 3 * (1 - u));
    ctx.lineCap = 'round';
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const a = i * 0.39 + 0.1,
          vx = Math.cos(a) * sign,
          vy = -Math.sin(a);
        const r = 59 + 43 * distance - i * 5;
        line(
          vx * r,
          vy * r - 4,
          vx * (r + 15 * (1 - u)),
          vy * (r + 15 * (1 - u)) - 4,
          i === 1 ? colors[0] : cream,
          3.5
        );
      }
    }
    ctx.restore();
  }

  function title(t) {
    if (!design.title) return;
    ctx.save();
    const bounce = 1 - smooth((t - 0.37) / 0.22) * (1 - smooth((t - 2.65) / 0.31));
    ctx.translate(180, floor + 56 + Math.max(0, -top) * 0.27 + 6 * bounce);
    ctx.transform(1, 0, -0.19, 1, 0, 0);
    ctx.font = '900 36px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = ink;
    const label = design.title.toUpperCase();
    ctx.strokeText(label, 0, 2, 306);
    ctx.strokeText(label, 0, 0, 306);
    ctx.fillStyle = cream;
    ctx.fillText(label, 0, 0, 306);
    ctx.restore();
  }

  return function paint(seconds, { duration }) {
    const t = (seconds * 3) / duration;
    const cycle = (t + 1 - 7 / 15 + 1e-8) % 1;
    const x = 180 + 51 * Math.sin(tau * t / 3 - 1);
    const rise = 4 * cycle * (1 - cycle);
    const lift = rise * (119 + Math.max(0, -top) * 0.5 + 8 * Math.cos(tau * t / 3));
    const contact = Math.min(cycle, 1 - cycle);
    const squash = 1 - 0.15 * (1 - smooth(contact / 0.064))
      + 0.045 * (1 - smooth(contact / 0.2)) * smooth(contact / 0.065);
    ctx.setTransform(v, 0, 0, v, -left * v, -top * v);
    sky(t);
    city();
    ground();
    ctx.save();
    ctx.translate(x - 9 * rise, floor + 1);
    ctx.scale(1, 0.21);
    ctx.globalAlpha = 0.94 - 0.66 * rise;
    const shadow = gradient(ctx.createRadialGradient(0, 0, 0, 0, 0, 72),
      '#190e36', '#1e153cbb', '#22163a00');
    oval(0, 0, 72, 72, shadow);
    ctx.restore();
    if (cycle < 0.36) impact(x, cycle / 0.36);
    ball(x, floor - lift - radius * squash, -0.35 + tau * t / 3 + (x - 180) / 76, squash);
    title(t);
  };
}

function playCourt(design) {
  const canvas = document.querySelector('canvas');
  const [w, h] = window.__renderliteStep
    ? [innerWidth, innerHeight]
    : { square: [720, 720], tall: [720, 1280], wide: [1280, 720] }[design.aspect];
  canvas.width = w;
  canvas.height = h;
  canvas.setAttribute('aria-label', design.title + ' — Basketball court at ' + design.sky);
  const paint = createCourt(canvas, design);
  window.renderFrame = paint;
  window.renderFrame.seekable = true;
  if (window.__renderliteStep) return;

  const smallMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const start = performance.now();
  function preview(now) {
    paint(smallMotion.matches ? 1.4 : ((now - start) / 1000 + 3) % 3, { duration: 3 });
    if (!smallMotion.matches) requestAnimationFrame(preview);
  }
  preview(start);
}
