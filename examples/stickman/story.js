// Edit this file in your work/ copy. All cues use seconds on an eight-second story clock.
import * as T from '/@renderlite/three.module.js';
import { makeActor, oval, group } from './rig.js';
import { island, water, fish, splash } from './island.js';

const costume = { shirt: 0x008f91, hat: 0xffbf42, skin: '#ffba7e' };
const words = window.renderSettings.hasCaptions
  ? []
  : [
      [0, 'Isang'],
      [0.4, 'butil', true],
      [0.75, 'lang'],
      [1.05, 'ang'],
      [1.32, 'hinagis', true],
      [1.88, 'niya.'],
      [2.35, 'Akala'],
      [2.76, 'niya,'],
      [3.1, 'walang'],
      [3.56, 'isda.', true],
      [4, 'Biglang…'],
      [4.71, ''],
      [5.2, 'SPLASH!', true],
      [5.91, ''],
      [6.08, 'Siya'],
      [6.42, 'pa'],
      [6.72, 'ang'],
      [7, 'naligo!', true],
    ];
const light = window.renderSettings.eco || window.renderSettings.preview;
const scene = new T.Scene();
scene.background = new T.Color(0x8edcff);
scene.fog = new T.Fog(0xace7ff, 10, 28);
const ratio = innerWidth / innerHeight;
const camera = new T.PerspectiveCamera(40, ratio, 0.05, 65);
const renderer = new T.WebGLRenderer({ antialias: !light, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const sun = new T.DirectionalLight(0xffedca, 2.05);
sun.position.set(-4, 8, 4);
sun.target.position.set(0, 0, -1.1);
scene.add(sun, sun.target, new T.HemisphereLight(0xfff9ed, 0xffd1bf, 1.83));
if (!light) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, bottom: -5, top: 5, near: 0.5, far: 25 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.017;
  sun.shadow.bias = -0.0003;
}
island(scene, light);
const surface = water(scene);
const hero = makeActor(scene, costume);
hero.root.position.set(-0.55, 0, -1.086);
hero.root.traverse((node) => {
  if (node.isMesh) node.castShadow = true;
});
const shadow = oval(
  scene,
  new T.MeshBasicMaterial({ color: 0x1a3524, transparent: true, opacity: 0.45 }),
  -0.491,
  0.012,
  -1.115,
  0.399,
  0.01,
  0.171
);
const pellet = oval(scene, 0x984726, 0, 0, 0, 0.073, 0.068, 0.07);
const school = [0.98, 0.78, 0.69, 0.87, 0.62, 0.69].map((size, i) =>
  fish(scene, size, [0xff8e15, 0xfcb630, 0xf37120][i % 3])
);
const takeoff = splash(scene, 0.49, 0.39),
  landing = splash(scene, 0.02, -0.07),
  plop = splash(scene, 0.48, 0.39);
const spatter = group(hero.root);
const drips = [-0.48, 0.47, 0.614, -0.65].map((x) =>
  oval(hero.head, 0x77fafd, x, 0.212, 0.304, 0.039, 0.068, 0.04)
);
for (let i = 0; i < 17; i++)
  oval(spatter, i % 2 ? 0x96faff : 0x47cedd, 0, 0, 0, 0.034, 0.064, 0.027);

const sat = (x) => Math.max(0, Math.min(1, x));
function ease(t, a, b) {
  const u = sat((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const hump = (t, a, b) => Math.sin(Math.PI * sat((t - a) / (b - a)));
const mix = (a, b, u) => a + (b - a) * u;
const blend = (a, b, u) => a.map((n, i) => mix(n, b[i], u));

function act(t) {
  const wind = hump(t, 0.65, 1.32),
    toss = ease(t, 1.04, 1.45) * (1 - ease(t, 1.51, 2.27));
  const peek = ease(t, 2, 2.83) * (1 - ease(t, 4, 4.28));
  const gasp = ease(t, 4.13, 4.37) * (1 - ease(t, 5.67, 6.23));
  const laugh = ease(t, 6.2, 6.51);
  const hop = hump(t, 5.26, 5.93);
  const duck =
    hump(t, 5.08, 5.31) + 0.83 * hump(t, 5.87, 6.19) + 0.3 * laugh * Math.sin(16 * t) ** 2;
  let right = blend([0.57, 1.58, 0.32], [0.76, 1.78, -0.1], wind);
  right = blend(right, [0.648, 1.245, 0.533], toss);
  right = blend(right, [0.442, 0.866, 0.246], ease(t, 1.56, 2.35));
  right = blend(right, [0.76, 1.77, 0.14], gasp);
  right = blend(right, [0.39, 1.151, 0.384], laugh);
  const left = blend([-0.41, 0.87, 0.21], [-0.76, 1.79, 0.131], gasp);
  hero.pose(t, {
    lean: -0.16 * peek + 0.12 * gasp + 0.042 * laugh * Math.sin(t * 15),
    nod: 0.18 + 0.16 * peek - 0.34 * gasp - 0.18 * laugh,
    yaw: 0.22 + 0.13 * peek - 0.29 * laugh,
    look: 1 - laugh,
    left,
    right,
    squat: 0.165 * duck + 0.082 * peek,
    jump: 0.27 * hop,
    mood: t > 6.28 ? 'laugh' : gasp > 0.2 ? 'shock' : peek > 0.3 ? 'worry' : 'smile',
  });
  shadow.scale.x = 0.41 - 0.1 * hop;
  hero.root.updateMatrixWorld();
  hero.rightHand.getWorldPosition(pellet.position);
  pellet.position.add(new T.Vector3(0.01, 0.105, 0.049));
  pellet.visible = t < 2.54;
  if (t >= 1.35) {
    const u = (t - 1.35) / 0.74;
    pellet.position.set(
      0.091 + 0.389 * u,
      1.44 * (1 - u) - 0.134 * u + 2.25 * u * (1 - u),
      -0.55 + 0.94 * u
    );
    if (u >= 1) pellet.position.set(0.48, -0.134 - (t - 2.09) * 1.1, 0.39);
  }
  // Spray travels from the second impact to the actor, then falls.
  drips.forEach((m, i) => {
    const u = (t - 5.67 - i * 0.267) / 0.864;
    m.visible = u >= 0 && u < 1;
    if (m.visible) {
      m.position.y = 0.207 - 2.27 * u * u;
      m.scale.set(0.034, 0.042 + 0.076 * u, 0.033);
    }
  });
  const age = t - 5.16;
  spatter.visible = age >= 0 && age < 1.04;
  spatter.children.forEach((m, i) => {
    const u = age / (0.84 + 0.025 * (i % 8));
    m.position.set(
      0.57 * (1 - u * 1.8) + Math.sin(i * 3.55) * u,
      4 * u * (1 - u) * (1.45 + 0.24 * (i % 6)),
      1.03 - 0.67 * Math.min(1, u * 2)
    );
    m.visible = u < 1;
  });
}

function swim(t) {
  for (const [i, { root, tail }] of school.entries()) {
    const phase = t * (0.73 + 0.071 * i) + i * 1.241;
    const x = Math.sin(phase),
      dir = Math.cos(phase);
    root.position.set(1.92 * x, -0.843 - 0.365 * Math.sin(i * 5.3 + t * 1.75), 0.86 + 0.65 * dir);
    root.rotation.set(0, Math.atan2(0.65 * x, 1.92 * dir), 0.113 * Math.sin(t * 4 + i), 'YXZ');
    tail.rotation.y = 0.62 * Math.sin(t * 12 + i);
  }
  const star = school[0].root;
  const u = sat((t - 4.19) / 0.97);
  if (t < 4.19) {
    const rush = ease(t, 3.48, 4.19);
    star.position.set(
      mix(-1.132 + 0.229 * t, 0.49, rush),
      mix(-0.87 + 0.088 * Math.sin(t * 4), -0.134, rush),
      0.39
    );
    star.rotation.set(0, 0.12 * (1 - rush), 1.447 * rush);
  } else if (t < 5.16) {
    star.position.set(0.49 - 0.47 * u, -0.134 + 1.57 * 4 * u * (1 - u), 0.39 - 0.46 * u);
    star.rotation.set(0, 0, Math.PI / 2 + Math.PI * u);
  } else {
    const dive = sat((t - 5.16) / 0.44);
    star.position.set(
      0.02 - 1.52 * Math.sin(0.86 * (t - 5.16)),
      -0.134 - 0.77 * Math.sin((dive * Math.PI) / 2),
      -0.07 + 0.681 * ease(t, 5.16, 6.56)
    );
    star.rotation.set(0, Math.PI * ease(t, 6.69, 7.29), Math.PI * 1.5 - Math.PI * 0.5 * dive);
  }
  surface(t);
  plop(t - 2.09, 0.38);
  takeoff(t - 4.19, 0.69);
  landing(t - 5.16, 1.27);
}

// Each cut has independent dolly and aim endpoints. Use vertical framing as the reference.
const shots = [
  // start, end, eye A, eye B, target A, target B, vertical field of view
  [
    0,
    2.33,
    [1.04, 3.58, 4.92],
    [-0.69, 2.84, 5.35],
    [-0.225, 1.13, -0.81],
    [-0.094, 0.86, -0.41],
    40,
  ],
  [2.33, 4.02, [-0.28, 0.35, 8.38], [0.32, 0.28, 7.62], [0, 0.19, 0], [0.022, 0.19, 0], 43],
  [
    4.02,
    6.14,
    [0.303, 1.68, 5.55],
    [1.43, 2.23, 4.68],
    [-0.08, 1.02, -0.22],
    [-0.173, 1.09, -0.398],
    40,
  ],
  [
    6.14,
    8,
    [-0.53, 2.197, 3.19],
    [-1.28, 2.86, 4.92],
    [-0.521, 1.65, -1],
    [-0.225, 0.871, -0.59],
    37,
  ],
];
function direct(t) {
  const [a, b, from, to, focus, end, fov] = shots.find((s) => t < s[1]) ?? shots.at(-1);
  const u = ease(t, a, b);
  const jolt = 0.048 * hump(t, 5.16, 5.52) * Math.sin(t * 82);
  camera.position.set(...blend(from, to, u));
  camera.position.y += jolt;
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...blend(focus, end, u));
}
const label = document.querySelector('#word');
function caption(t) {
  const cue = words.findLast((row) => row[0] <= t);
  label.style.top = t >= 2.33 && t < 4.02 ? '81%' : ratio > 1 ? '78%' : '71%';
  label.textContent = cue?.[1] ?? '';
  label.style.color = cue?.[2] ? '#ffda25' : '#fff';
  const age = t - (cue?.[0] ?? 0);
  label.style.transform = 'scale(' + (1 + 0.12 * hump(age, 0, 0.145)) + ')';
}
window.renderFrame = (seconds, { duration }) => {
  const t = (seconds * 8) / duration;
  act(t);
  swim(t);
  direct(t);
  caption(t);
  renderer.render(scene, camera);
};
window.renderFrame.seekable = true;
