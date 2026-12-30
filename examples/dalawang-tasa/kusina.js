// Dalawang Tasa. Edit the cup colours and camera positions here.
// Narration and captions are separate files, so the same scene can follow a new recording.
import * as T from '/@renderlite/three.module.js';
const nanay = 0xf6ab60;
const tatay = 0x5ac1bd;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(36, innerWidth / innerHeight, 0.04, 60);
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
scene.background = new T.Color(0xffdfa5);
scene.add(new T.HemisphereLight(0xfff0ce, 0xe0a2a4, 1.54));
const sun = new T.DirectionalLight(0xffe2ad, 2.26);
sun.position.set(-4, 6, -1);
scene.add(sun);
const front = new T.DirectionalLight(0xfff1e8, 0.85);
front.position.set(3, 2, 4);
scene.add(front);

function add(parent, node, x, y, z) {
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}
const group = (p, x, y, z) => add(p, new T.Group(), x, y, z);
const basic = (color) => new T.MeshBasicMaterial({ color });
const solid = (p, geo, c, x, y, z) =>
  add(p, new T.Mesh(geo, c.isMaterial ? c : new T.MeshLambertMaterial({ color: c })), x, y, z);
const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(1, 24, 14);
function shape(p, geo, c, x, y, z, w, h, d) {
  const obj = solid(p, geo, c, x, y, z);
  obj.scale.set(w, h, d);
  return obj;
}
const box = (p, ...args) => shape(p, cube, ...args);
const oval = (p, ...args) => shape(p, ball, ...args);
const ring = (p, c, x, y, z, r, width) =>
  solid(p, new T.TorusGeometry(r, width, 12, 60), c, x, y, z);
const pot = (p, c, x, y, z, top, base, h) =>
  solid(p, new T.CylinderGeometry(top, base, h, 48), c, x, y, z);
const shade = (p, x, y, z, w, d) =>
  oval(
    p,
    new T.MeshBasicMaterial({ color: 0x452432, transparent: true, opacity: 0.23 }),
    x,
    y,
    z,
    w,
    0.001,
    d
  );

// Planks, a window facing the hills and a small neighbourhood beyond it.
const teal = 0x347879,
  wood = 0x7b4434;
for (let i = -10; i < 11; i++) {
  const x = i * 0.58;
  const color = i % 2 ? 0x438683 : teal;
  box(scene, color, x, -0.58, -3, 0.568, 2.4, 0.14);
  box(scene, color, x, 4.74, -3, 0.568, 2.6, 0.14);
  if (x > 0.8 || x < -3.1) box(scene, color, x, 2, -3, 0.568, 3, 0.14);
}
for (const x of [-3.18, -1.29, 0.83]) box(scene, wood, x, 2, -2.88, 0.115, 3.1, 0.25);
for (const y of [0.57, 3.5]) box(scene, wood, -1.18, y, -2.83, 4.27, 0.15, 0.38);
box(scene, wood, -1.18, 2.58, -2.86, 4, 0.085, 0.18);
box(scene, 0xffbc73, -1.18, 0.67, -2.82, 4.25, 0.05, 0.38);
for (let i = -4; i <= 3; i++) {
  oval(
    scene,
    basic(i % 2 ? 0xd5b589 : 0xe8bf8a),
    i * 2,
    -0.84,
    -12,
    3.1,
    2.2 + 0.64 * Math.cos(i * 2),
    1.35
  );
  box(scene, 0xf2a664, i * 1.94, -0.33, -8, 1.6, 1.9, 1.62);
  const roof = solid(
    scene,
    new T.ConeGeometry(1.61, 0.86, 4),
    i % 2 ? 0xb15e41 : 0x875443,
    i * 1.94,
    1.05,
    -8
  );
  roof.rotation.y = Math.PI / 4;
}
for (const x of [-2.48, -0.73]) {
  const palm = group(scene, x, 0, -5.4);
  const h = x < -2 ? 2.17 : 1.58;
  pot(palm, 0x765538, 0, h / 2, 0, 0.044, 0.099, h);
  for (let j = 0; j < 9; j++) {
    const branch = group(palm, 0, h, 0);
    branch.rotation.y = j * 2.4;
    oval(branch, j % 2 ? 0x688453 : 0x8ca55a, 0.32, 0, 0, 0.51, 0.073, 0.108).rotation.z =
      0.56 * Math.sin(j * 3.7);
  }
}
// A wall clock and a potted plant.
const clock = group(scene, 1.28, 2.34, -2.81);
clock.scale.setScalar(0.69);
ring(clock, 0x66352d, 0, 0, 0, 0.392, 0.05);
oval(clock, 0xffe1a3, 0, 0, 0, 0.386, 0.386, 0.038);
for (let i = 0; i < 12; i++) {
  const tick = group(clock, 0, 0, 0);
  tick.rotation.z = (i * Math.PI) / 6;
  box(tick, 0x583933, 0, 0.314, 0.039, 0.017, 0.055, 0.01);
}
box(clock, wood, -0.043, -0.067, 0.057, 0.024, 0.184, 0.02).rotation.z = -0.56;
box(clock, wood, 0, 0.13, 0.051, 0.021, 0.26, 0.02);
const plant = group(scene, -1.49, 0, -0.48);
pot(plant, 0xc15837, 0, 0.17, 0, 0.201, 0.153, 0.34);
pot(plant, 0xf29257, 0, 0.306, 0, 0.228, 0.228, 0.082);
for (let i = 0; i < 13; i++) {
  const node = group(plant, 0, 0.31, 0);
  node.rotation.y = i * 2.4;
  oval(
    node,
    i % 2 ? 0x41805a : 0x96b949,
    0.146,
    0.165 + 0.115 * Math.sin(i * 2),
    0,
    0.082,
    0.25,
    0.065
  ).rotation.z = -0.3 - i * 0.073;
}

// Tatay's chair, with an old cap on the backrest.
const chair = group(scene, 0.33, 0, -1.39);
chair.rotation.y = -0.12;
for (const x of [-0.54, 0.54]) {
  pot(chair, wood, x, 0.45, 0, 0.059, 0.059, 1.88);
  oval(chair, 0xbf7141, x, 1.38, 0, 0.083, 0.093, 0.083);
}
for (let i = -2; i < 3; i++) pot(chair, 0x945031, i * 0.16, 0.61, 0, 0.036, 0.041, 1.18);
box(chair, wood, 0, 1.212, 0, 1.12, 0.224, 0.103);
box(chair, 0xd58b51, 0, 1.32, 0, 1.12, 0.033, 0.117);
box(chair, wood, 0, 0.09, 0, 1.12, 0.12, 0.1);
const cap = group(chair, 0.502, 1.382, 0.021);
cap.rotation.z = -0.46;
cap.rotation.y = -0.52;
oval(cap, 0x284965, 0, 0, 0, 0.314, 0.241, 0.291);
oval(cap, 0x203148, 0, -0.087, 0.245, 0.31, 0.028, 0.28);
oval(cap, 0xeead60, 0, 0.24, 0, 0.036, 0.023, 0.036);
oval(cap, 0xf0b168, 0, 0.043, 0.28, 0.077, 0.076, 0.015);

// Warm light across the kitchen table.
for (let i = -3; i <= 3; i++) {
  const z = i * 0.51;
  box(scene, [0xba7048, 0xc68251, 0xd68b51][Math.abs(i) % 3], 0, -0.065, z, 5.4, 0.125, 0.505);
  for (let j = 0; j < 6; j++)
    box(
      scene,
      0xaa643e,
      2.08 * Math.sin(i + 4 * j),
      -0.002,
      z + j * 0.061 - 0.18,
      0.38 + 0.34 * Math.cos(4 * i + j),
      0.001,
      0.004
    );
}
const light = new T.MeshBasicMaterial({
  color: 0xffce74,
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
});
for (const z of [-0.92, 0.27]) box(scene, light, -0.34, 0, z, 3.7, 0.002, 0.97).rotation.y = -0.51;
shade(plant, 0.1, 0.007, 0.03, 0.31, 0.19);
const cloth = group(scene, -0.35, 0.009, 0.54);
cloth.rotation.y = -0.13;
box(cloth, 0xebe0af, 0, 0, 0, 1.05, 0.016, 0.53);
for (let i = 0; i < 4; i++) box(cloth, 0xa75035, -0.46 + i * 0.045, 0.009, 0, 0.018, 0.003, 0.53);
oval(cloth, 0xc3bdab, 0.102, 0.032, 0.073, 0.072, 0.014, 0.112);
box(cloth, 0x8f8984, 0.102, 0.029, -0.147, 0.029, 0.021, 0.31);

const vapour = [];
function cup(x, z, tint, facing, name) {
  const p = group(scene, x, 0.014, z);
  p.rotation.y = facing;
  shade(p, 0.087, -0.007, 0.01, 0.44, 0.305);
  pot(p, 0xffebc1, 0, 0.021, 0, 0.329, 0.254, 0.041);
  ring(p, tint, 0, 0.044, 0, 0.301, 0.01).rotation.x = Math.PI / 2;
  const body = solid(
    p,
    new T.LatheGeometry(
      [
        [0.001, 0.04],
        [0.123, 0.04],
        [0.162, 0.059],
        [0.188, 0.14],
        [0.199, 0.332],
        [0.182, 0.332],
        [0.179, 0.231],
        [0.001, 0.231],
      ].map(([x, y]) => new T.Vector2(x, y)),
      64
    ),
    tint,
    0,
    0,
    0
  );
  body.material.side = T.DoubleSide;
  ring(p, tint, name === 'Tatay' ? 0.201 : -0.201, 0.201, 0, 0.084, 0.023);
  ring(p, 0xfff1da, 0, 0.332, 0, 0.19, 0.012).rotation.x = Math.PI / 2;
  pot(p, 0x42201b, 0, 0.295, 0, 0.184, 0.18, 0.007);
  ring(p, 0xa0653c, 0, 0.3, 0, 0.171, 0.006).rotation.x = Math.PI / 2;
  const label = document.createElement('canvas');
  label.width = 512;
  label.height = 180;
  const ctx = label.getContext('2d');
  ctx.font = 'bold 120px serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4b2920';
  ctx.fillText(name, 256, 128);
  const map = new T.CanvasTexture(label);
  map.colorSpace = T.SRGBColorSpace;
  solid(
    p,
    new T.CylinderGeometry(0.201, 0.193, 0.134, 32, 1, true, -0.93, 1.86),
    new T.MeshBasicMaterial({ map, transparent: true }),
    0,
    0.206,
    0
  );
  for (let i = 0; i < 30; i++) {
    const cloud = oval(
      p,
      new T.MeshBasicMaterial({ color: 0xfffbe7, transparent: true, depthWrite: false }),
      0,
      0,
      0,
      1,
      1,
      1
    );
    vapour.push({ cloud, i, offset: x });
  }
}
cup(-0.448, -0.101, nanay, 0.12, 'Nanay');
cup(0.364, 0.224, tatay, -0.025, 'Tatay');

const ease = (u) => u * u * (3 - 2 * u);
window.renderFrame = (seconds, { duration }) => {
  const t = (seconds * 10) / duration;
  for (const { cloud, i, offset } of vapour) {
    const p = (i / 30 + seconds * 0.54 + 1 + offset) % 1;
    const r = 0.016 + 0.032 * p;
    cloud.position.set(
      (i % 2 ? 0.057 : -0.057) + Math.sin(p * 7 + offset * 10 + t * 1.65) * 0.041,
      0.329 + p * 0.519,
      0
    );
    cloud.scale.set(r, r * 1.64, r * 0.81);
    cloud.material.opacity = 0.102 * Math.sin(Math.PI * p);
  }
  if (t < 3.1) {
    const u = ease(t / 3.1);
    camera.position.set(-0.38 + 0.53 * u, 3.95 - 0.4 * u, 2.83);
    camera.lookAt(-0.034, 0.025, 0.03);
  } else if (t < 6.15) {
    const u = ease((t - 3.1) / 3.05);
    camera.position.set(-0.01 + 0.38 * u, 1.07 - 0.26 * u, 2.18 - 0.07 * u);
    camera.lookAt(0.402, 0.273, 0.15);
  } else {
    const u = ease((t - 6.15) / 3.85);
    camera.position.set(0.01 - 0.27 * u, 1.21 + 0.3 * u, 5.47 + 0.47 * u);
    camera.lookAt(0.081, 0.738, -0.44);
  }
  renderer.render(scene, camera);
};
window.renderFrame.seekable = true;
