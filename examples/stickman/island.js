// Scenery is generated once and batched by shape. Repeated plants cost no extra draw calls.
import * as T from '/@renderlite/three.module.js';
import { group, mesh, oval } from './rig.js';
const PI = Math.PI,
  tau = 2 * PI;
export function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function island(scene, lightweight) {
  const random = randomStream(7285);
  const batches = new Map();
  const dummy = new T.Object3D();
  const box = new T.BoxGeometry(),
    sphere = new T.DodecahedronGeometry(1, 0);
  const wood = new T.CylinderGeometry(0.78, 1, 1, 8);
  const triangle = new T.ConeGeometry(1, 1, 5);
  const blade = new T.BufferGeometry();
  const points = [],
    indices = [];
  for (let i = 0; i <= 12; i++) {
    const a = i / 12,
      w = Math.pow(Math.sin(PI * a), 0.56) * 0.5;
    for (const s of [-1, 0, 1])
      points.push(a, 0.36 * Math.sin(2.68 * a) - 0.17 * a - Math.abs(s) * w * 0.14, s * w);
    if (i < 12)
      for (let j = 0; j < 2; j++) {
        const k = i * 3 + j;
        indices.push(k, k + 1, k + 3, k + 3, k + 1, k + 4);
      }
  }
  blade.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  blade.setIndex(indices);
  blade.computeVertexNormals();
  function put(shape, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape).push([dummy.matrix.clone(), new T.Color(color)]);
  }
  function block(c, ...args) {
    put(box, c, ...args);
  }
  function stone(c, ...args) {
    put(sphere, c, ...args);
  }
  function trunk(c, x, y, z, r, h, ...rot) {
    put(wood, c, x, y, z, r, h, r, ...rot);
  }
  function palm(x, z, h) {
    for (let i = 0; i < 16; i++) {
      const a = i / 16;
      trunk(
        i % 2 ? 0x946745 : 0x714334,
        x + 0.48 * a * a,
        h * a,
        z,
        0.145 * (1.3 - 0.65 * a),
        h * 0.082,
        0,
        0,
        -a * 0.31
      );
    }
    for (let i = 0; i < 15; i++) {
      const pitch = (i % 3) * 0.38 - 0.22;
      put(
        blade,
        [0x2e773c, 0x549f2f, 0x96c526][i % 3],
        x + 0.44,
        h - 0.22,
        z,
        h * 0.49,
        h * 0.49,
        0.68,
        0.11,
        i * 2.4,
        pitch
      );
    }
    for (let i = 0; i < 4; i++)
      stone(
        0x814526,
        x + 0.45 + Math.cos(i * 1.62) * 0.16,
        h - 0.37,
        z + 0.16 * Math.sin(i * 1.62),
        0.135,
        0.17,
        0.14
      );
  }
  function house(x, z, c, roof) {
    block(c, x, 1.32, z, 3.7, 2.64, 3);
    block(0x965f3f, x, 0.22, z + 0.04, 3.75, 0.44, 3.03);
    for (const s of [-1, 1]) {
      block(roof, x + 1.04 * s, 2.9, z, 2.32, 0.132, 3.68, 0, 0, -s * 0.39);
      for (let i = 0; i < 18; i++)
        block(roof, x + 1.04 * s, 2.981, z - 1.74 + 0.2 * i, 2.35, 0.04, 0.053, 0, 0, -s * 0.39);
      block(0xffd59b, x + 1.04 * s, 2.92, z + 1.845, 2.33, 0.17, 0.065, 0, 0, -s * 0.39);
      block(0x673c31, x + s * 1.735, 1.25, z + 1.532, 0.11, 2.56, 0.12);
    }
    for (let i = 0; i < 9; i++) block(c, x, 2.61 + 0.085 * i, z, 3.61 - 0.407 * i, 0.11, 3);
    block(0x85442c, x + 0.85, 1, z + 1.51, 0.86, 2, 0.08);
    stone(0xffc45a, x + 0.59, 0.9, z + 1.599, 0.055, 0.055, 0.055);
    block(0x553931, x - 0.68, 1.43, z + 1.51, 1.22, 1.19, 0.11);
    for (let i = 0; i < 3; i++)
      block(0x28465c, x - 1.03 + i * 0.35, 1.43, z + 1.58, 0.26, 1, 0.052);
    block(0xfff1b9, x - 0.68, 1, z + 1.64, 1.46, 0.085, 0.25);
    block(0xfff1b9, x - 0.68, 2.1, z + 1.68, 1.53, 0.081, 0.52, 0.26);
  }
  // Back yard and far hills.
  block(0x659f36, 0, -0.19, -9.8, 50, 0.38, 18.4);
  for (let i = 0; i < 24; i++)
    stone(
      0x387f66,
      random() * 38 - 19,
      0.48,
      -13 - random() * 7,
      3 + random() * 3,
      2 + random() * 4,
      4,
      0,
      i
    );
  for (let i = 0; i < 37; i++) {
    const x = random() * 30 - 15,
      z = -7 - random() * 6;
    trunk(0x74432f, x, 1.42, z, 0.14, 3);
    for (let j = 0; j < 3; j++)
      stone(
        [0x23594a, 0x437f3c, 0x7ba933][j],
        x + 0.53 * Math.sin(i + j * 3),
        2.34 + 0.69 * j,
        z,
        1.38,
        1.21,
        1.46,
        0,
        i
      );
  }
  house(2.08, -6.1, 0xffc363, 0x287285);
  house(-3.9, -5.5, 0xff9470, 0xb2442a);
  for (const p of [
    [-2.89, -3.6, 4.12],
    [2.5, -3.18, 4.74],
    [-0.4, -5.93, 5.23],
    [5, -4, 3.8],
    [-5.4, -2.7, 5.54],
  ])
    palm(...p);
  for (let i = 0; i < 61; i++) {
    const x = -10 + i * 0.337;
    trunk(
      0xa86b38,
      x,
      0.47,
      -2.814,
      0.043,
      0.97 + random() * 0.204,
      0,
      0,
      0.062 * (random() - 0.5)
    );
  }
  for (const y of [0.265, 0.795]) block(0x8d4d2d, 0, y, -2.759, 21, 0.067, 0.058);
  for (let i = 0; i < 52; i++) {
    const x = random() * 13 - 6.5,
      z = -2.57 + 0.61 * random();
    stone(i % 2 ? 0x388333 : 0x5b9e25, x, 0.12, z, 0.35, 0.21 + random() * 0.22, 0.36, 0, i);
    if (i % 3 === 0) stone(0xffc614, x, 0.49, z + 0.22, 0.06, 0.06, 0.06);
  }
  // Add flecks of cut grass on the sunlit bank.
  for (let i = 0; i < (lightweight ? 325 : 1650); i++) {
    const x = random() * 8 - 4,
      z = -0.61 - random() * 2.14;
    stone(
      [0x91b731, 0x588e36, 0x8ebb39, 0xc0ca40][i % 4],
      x,
      0.002,
      z,
      0.02 + random() * 0.047,
      0.003,
      0.016,
      0,
      i
    );
  }
  // Visible cross-section of earth below and to either side of the water.
  block(0xb87547, 0, -1.224, -1.02, 15, 2.4, 0.86);
  block(0x158898, 0, -0.934, -0.572, 7.08, 1.593, 0.046);
  block(0xd09358, 0, -2.79, 0.837, 17, 2.138, 3.16);
  block(0x894a33, 0, -4.27, 0.837, 17, 1.38, 3.18);
  for (const s of [-1, 1]) {
    block(0xb97742, 5.56 * s, -0.88, 0.87, 4.04, 1.74, 3.1);
    block(0x609433, 5.55 * s, -0.02, 0.86, 4.1, 0.09, 3.1);
    for (let j = 0; j < 9; j++)
      put(
        blade,
        j % 2 ? 0x509e2b : 0x2f7728,
        2.86 * s,
        0.04,
        -1.36,
        1.27,
        1.72,
        0.46,
        0,
        j * 2.4,
        j * 0.145
      );
  }
  for (let i = 0; i < (lightweight ? 350 : 1000); i++) {
    const r = 0.008 + random() ** 3 * 0.072;
    stone(
      i % 2 ? 0xbd6a3d : 0xf4b573,
      random() * 9 - 4.5,
      -1.75 - random() * 2.2,
      2.415,
      r,
      r * 0.65,
      r * 0.49,
      0,
      i,
      i
    );
  }
  for (let i = 0; i < (lightweight ? 210 : 560); i++) {
    const x = random() * 8 - 4,
      z = -0.65 - 1.97 * random();
    if (Math.abs(x + 0.54) < 0.7 && z > -1.7) continue;
    for (let j = -1; j <= 1; j++)
      put(
        triangle,
        [0x57962b, 0x9ec727, 0xbad83c][j + 1],
        x,
        0.035,
        z,
        0.028,
        0.088 + random() * 0.189,
        0.018,
        0,
        i,
        0.48 * j
      );
  }
  for (let i = 0; i < 68; i++) {
    const x = random() * 8 - 4;
    stone(
      [0x887666, 0xc9b28c, 0xc79b68][i % 3],
      x,
      -0.024,
      -0.618,
      0.062 + random() * 0.126,
      0.066,
      0.116,
      0,
      i
    );
  }
  // Aquatic plants and a bed of pebbles.
  for (let j = 0; j < 164; j++)
    stone(
      [0x947453, 0x6b6952, 0xb5ac79][j % 3],
      random() * 7 - 3.5,
      -1.731,
      random() * 3 - 0.6,
      0.061 + random() * 0.11,
      0.099,
      0.16,
      0,
      j
    );
  for (let j = 0; j < 32; j++) {
    const x = random() * 6.9 - 3.45,
      z = random() * 2.45 - 0.5;
    for (let i = 0; i < 5; i++)
      put(
        blade,
        [0x178569, 0x55ba59, 0x87bd45][i % 3],
        x,
        -1.73,
        z,
        0.32 + 0.33 * random(),
        0.26,
        0.086,
        0,
        i * 2.4,
        0.75 + random()
      );
  }
  for (const [geometry, items] of batches) {
    const material = new T.MeshLambertMaterial({
      side: geometry === blade ? T.DoubleSide : T.FrontSide,
    });
    const set = new T.InstancedMesh(geometry, material, items.length);
    items.forEach(([matrix, color], i) => {
      set.setMatrixAt(i, matrix);
      set.setColorAt(i, color);
    });
    set.receiveShadow = true;
    set.castShadow = true;
    scene.add(set);
  }
}

export function water(scene) {
  const waterY = -0.134;
  // A translucent ripple pattern under the lit surface, sampled in pond coordinates.
  const caustic = mesh(
    scene,
    new T.PlaneGeometry(7.06, 2.985),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock: { value: 0 } },
      vertexShader: `varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float clock;
   void main(){
    vec2 p=v*vec2(26.,12.);
    p+=.48*sin(p.yx+clock*1.5);
    float a=sin(p.x+clock)+cos(p.y-clock*.62)+sin(p.x+p.y+clock*.21);
    float caustic=pow(max(0.,1.-abs(a)*.7),8.);
    gl_FragColor=vec4(.64,1.,.94,.03+.165*caustic);
   }`,
    }),
    0,
    waterY - 0.035,
    0.9
  );
  caustic.rotation.x = -Math.PI / 2;
  caustic.renderOrder = 2;
  const plane = new T.PlaneGeometry(7.07, 2.99, 54, 25);
  plane.rotateX(-PI / 2);
  const top = mesh(
    scene,
    plane,
    new T.MeshPhongMaterial({
      color: 0x18c7db,
      shininess: 56,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    waterY,
    0.9
  );
  top.renderOrder = 3;
  const front = mesh(
    scene,
    new T.PlaneGeometry(7.07, 1.595),
    new T.MeshBasicMaterial({
      color: 0x006997,
      opacity: 0.231,
      transparent: true,
      depthWrite: false,
    }),
    0,
    -0.929,
    2.4
  );
  front.renderOrder = 4;
  mesh(scene, new T.BoxGeometry(7.07, 0.024, 0.017), 0x98ffed, 0, waterY, 2.395);
  const r = randomStream(183);
  const bits = Array.from({ length: 52 }, () =>
    oval(scene, 0xc3fff9, 6 * r() - 3, 0, 2.4 * r() - 0.4, 0.026 + r() * 0.081, 0.006, 0.011)
  );
  const bubbles = Array.from({ length: 24 }, () =>
    oval(
      scene,
      new T.MeshBasicMaterial({ color: 0xbafffb }),
      r() * 5.6 - 2.8,
      0,
      r() * 1.9,
      0.016,
      0.021,
      0.016
    )
  );
  const pos = plane.attributes.position;
  return (t) => {
    caustic.material.uniforms.clock.value = t;
    for (let i = 0; i < pos.count; i++)
      pos.setY(
        i,
        0.012 * Math.sin(5 * pos.getX(i) + t * 2.44) + 0.014 * Math.sin(pos.getZ(i) * 9 - t * 2)
      );
    pos.needsUpdate = true;
    plane.computeVertexNormals();
    bits.forEach((m, i) => {
      m.position.y = waterY + 0.025 + 0.01 * Math.sin(t * 3 + i);
      m.scale.x = 0.07 + 0.063 * Math.sin(i * 5 + t * 3);
    });
    bubbles.forEach((m, i) => {
      m.position.y = -1.66 + ((i * 0.372 + t * 0.423) % 1.45);
      m.scale.setScalar(0.013 + 0.008 * Math.sin(t * 4 + i));
    });
  };
}

export function fish(parent, scale, color) {
  const root = group(parent);
  root.scale.setScalar(scale);
  oval(root, color, 0, 0, 0, 0.41, 0.197, 0.126);
  oval(root, 0xffe8af, 0.045, -0.086, 0.001, 0.308, 0.111, 0.119);
  const tail = group(root, -0.347, 0, 0);
  for (const s of [1, -1]) {
    oval(tail, 0xff5724, -0.107, s * 0.08, 0, 0.061, 0.164, 0.037).rotation.z = s * 0.84;
    oval(root, 0xff9b32, -0.071, -0.053, 0.119 * s, 0.121, 0.068, 0.023).rotation.z = 0.41;
    oval(root, 0xfff9d8, 0.236, 0.04, 0.092 * s, 0.061, 0.064, 0.031);
    oval(root, 0x1b1928, 0.251, 0.04, 0.121 * s, 0.033, 0.039, 0.019);
    oval(root, 0xffffff, 0.261, 0.053, 0.138 * s, 0.012, 0.013, 0.008);
  }
  oval(root, 0xff671c, -0.07, 0.164, 0, 0.166, 0.078, 0.029).rotation.z = 0.26;
  for (const x of [-0.19, -0.09, 0.008])
    oval(root, 0xffe7a0, x, 0.113, 0, 0.03, 0.084, 0.099).rotation.z = -0.36;
  return { root, tail };
}

export function splash(parent, x, z) {
  const root = group(parent, x, -0.124, z);
  const white = new T.MeshBasicMaterial({ color: 0xe2ffff });
  const drops = Array.from({ length: 26 }, (_, i) =>
    oval(root, i % 3 ? white : 0x4de9fe, 0, 0, 0, 0.026, 0.053, 0.026)
  );
  const rings = [0, 1].map(() => mesh(root, new T.TorusGeometry(1, 0.021, 6, 44), white));
  return (age, power = 1) => {
    root.visible = age >= 0 && age < 1.03;
    if (!root.visible) return;
    for (const [i, m] of drops.entries()) {
      const a = (i * tau) / 13 + 0.5 * i,
        u = age / (0.41 + 0.025 * (i % 10));
      const r = (0.054 + u * (0.36 + 0.052 * (i % 6))) * power;
      m.visible = u < 1;
      m.position.set(
        Math.sin(a) * r,
        4 * u * (1 - u) * (0.23 + 0.113 * (i % 7)) * power,
        Math.cos(a) * r
      );
      m.scale.setScalar((1 - u) * power * 0.045);
      m.scale.y *= 1.66;
    }
    rings.forEach((ring, i) => {
      const a = age - 0.142 * i;
      ring.rotation.x = PI / 2;
      ring.visible = a >= 0 && a < 0.835;
      ring.scale.setScalar((0.1 + 0.94 * a) * power);
      ring.position.y = 0.028;
    });
  };
}
