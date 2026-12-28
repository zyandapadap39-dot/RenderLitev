import * as T from '/@renderlite/three.module.js';
import { animateObject } from '/@renderlite/motion.js';

const { eco, draft } = window.renderSettings;
const lite = eco || draft;
const renderer = new T.WebGLRenderer({
  alpha: true,
  antialias: !lite,
  preserveDrawingBuffer: true,
});
renderer.setSize(innerWidth, innerHeight);
document.body.prepend(renderer.domElement);
const scene = new T.Scene();
const ratio = innerWidth / innerHeight;
const wide = ratio > 4 / 3;
const camera = new T.PerspectiveCamera(34, ratio, 0.1, 60);
const tau = Math.PI * 2;
const segments = lite ? 48 : 112;
function material(color, metalness = 0.28, roughness = 0.36) {
  return new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
}
const orange = material(0xff5214, 0.22),
  steel = material(0xa5c5d5, 0.4),
  dark = material(0x1a3546, 0.38),
  black = material(0x081521),
  light = material(0xf4f5f6);
const housing = new T.Group(),
  rotor = new T.Group(),
  nose = new T.Group();
scene.add(housing, rotor, nose);
function mesh(group, geometry, mat, z) {
  const part = new T.Mesh(geometry, mat);
  part.position.z = z;
  group.add(part);
  return part;
}
function cylinder(group, r, length, z, mat, open = false) {
  const part = mesh(group, new T.CylinderGeometry(r, r, length, segments, 1, open), mat, z);
  part.rotation.x = Math.PI / 2;
  return part;
}
function rim(group, r, width, z, mat) {
  return mesh(group, new T.TorusGeometry(r, width, lite ? 6 : 12, segments), mat, z);
}
function radial(group, n, geo, mat, r, z) {
  const parts = new T.InstancedMesh(geo, mat, n);
  const pose = new T.Object3D();
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n;
    pose.position.set(r * Math.cos(a), r * Math.sin(a), z);
    pose.rotation.z = a;
    pose.updateMatrix();
    parts.setMatrixAt(i, pose.matrix);
  }
  group.add(parts);
}

// Stationary shroud, support vanes, motor and drive shaft.
cylinder(housing, 1.88, 1.22, -0.36, dark, true);
cylinder(housing, 1.9, 0.22, -0.73, orange, true);
for (const z of [-0.96, -0.55, 0.22]) rim(housing, 1.88, 0.055, z, steel);
rim(housing, 1.86, 0.12, 0.28, orange);
rim(housing, 1.78, 0.026, 0.29, light);
radial(housing, 36, new T.BoxGeometry(0.071, 0.065, 0.52), black, 1.9, -0.16);
radial(housing, 8, new T.BoxGeometry(1.38, 0.08, 0.2), steel, 1.16, -0.78);
cylinder(housing, 0.56, 0.86, -0.59, black);
const shaft = cylinder(housing, 0.145, 1, 0, steel);
rim(housing, 0.52, 0.065, -0.19, orange);

// Each blade twists from root to tip. Instance one surface around the axle.
const blade = new T.PlaneGeometry(1, 1, lite ? 8 : 22, lite ? 4 : 10);
const positions = blade.attributes.position;
for (let i = 0; i < positions.count; i++) {
  const u = positions.getX(i) + 0.5,
    v = positions.getY(i);
  const r = 0.44 + u * 1.26;
  const angle = u * u * 0.22 + v * (0.37 - 0.075 * u);
  const pitch = 0.9 - 0.56 * u;
  positions.setXYZ(
    i,
    r * Math.cos(angle),
    r * Math.sin(angle),
    -v * r * 0.55 * Math.sin(pitch) + 0.09 * Math.cos(v * Math.PI)
  );
}
blade.computeVertexNormals();
radial(rotor, 18, blade, steel, 0, 0);
cylinder(rotor, 0.51, 0.39, 0, dark);
rim(rotor, 0.49, 0.035, 0.2, orange);
radial(rotor, 12, new T.SphereGeometry(0.035, 8, 6), light, 0.41, 0.214);
cylinder(nose, 0.36, 0.26, 0, orange);
mesh(nose, new T.SphereGeometry(0.35, segments, 16), orange, 0.1).scale.z = 1.32;
rim(nose, 0.345, 0.018, 0.15, light);
cylinder(nose, 0.1, 0.026, 0.555, black);

scene.add(new T.HemisphereLight(0xd2eeff, 0x3a4557, 1.85));
function lamp(color, x, y, z, power) {
  const l = new T.DirectionalLight(color, power);
  l.position.set(x, y, z);
  scene.add(l);
  return l;
}
lamp(0xffeddf, 2, 4, 5, 3.2);
lamp(0x87e0ff, -4, 2, -3, 4);
const edge = lamp(0xff7841, 1, -3, 2, 0.5);
const travel = animateObject(camera, [
  { time: 0, position: [1.1, 1.1, 8.5], target: [0, 0, 0], fov: 34, roll: 0 },
  { time: 0.45, position: [-7, 2.6, 5.8], target: [0, 0, 0.18], fov: 37, roll: -0.13 },
  { time: 0.62, position: [-7.5, 1.5, 5], target: [0, 0, 0.18], fov: 37, roll: -0.09 },
  { time: 1, position: [1.1, 1.1, 8.5], target: [0, 0, 0], fov: 34, roll: 0 },
]);
const parts = [
  [housing, 0, -1.31],
  [rotor, 0, 0.5],
  [nose, 0.34, 1.95],
].map(([obj, home, out]) =>
  animateObject(
    obj,
    [0, 0.1, 0.45, 0.62, 0.92, 1].map((time, i) => ({
      time,
      position: [0, 0, i === 2 || i === 3 ? out : home],
      ease: 'smoother',
    }))
  )
);
const glow = animateObject(edge, [
  { time: 0, intensity: 0.45 },
  { time: 0.53, intensity: 2.2 },
  { time: 1, intensity: 0.45 },
]);
window.renderFrame = (seconds, { duration }) => {
  const u = seconds / duration;
  travel(u);
  glow(u);
  parts.forEach((fn) => fn(u));
  const reach = nose.position.z - housing.position.z;
  shaft.scale.y = reach + 0.3;
  shaft.position.z = (reach - 0.3) / 2;
  rotor.rotation.z = -tau * 2 * u;
  // Shift the optical center to leave a title-safe margin.
  camera.zoom = wide ? Math.min(1, ratio / 1.73) : Math.min(0.65, ratio * 0.92);
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    wide ? -innerWidth * 0.16 : 0,
    wide ? 0 : -innerHeight * 0.09,
    innerWidth,
    innerHeight
  );
  renderer.render(scene, camera);
  document.querySelector('#progress').style.transform = 'scaleX(' + u + ')';
  document.querySelector('#phase').textContent =
    u < 0.26 ? '01   ASSEMBLY' : u < 0.72 ? '02   EXPLODED VIEW' : '03   REASSEMBLY';
};
window.renderFrame.seekable = true;
