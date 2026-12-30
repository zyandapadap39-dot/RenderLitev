// Y is up, +Z faces the camera. The actor owns no clock or mutable simulation.
import * as T from '/@renderlite/three.module.js';
const ink = 0x201823;
const up = new T.Vector3(0, 1, 0);
const ball = new T.SphereGeometry(1, 24, 16);
const rod = new T.CylinderGeometry(1, 1, 1, 10);
export function group(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const node = new T.Mesh(
    geometry,
    material.isMaterial ? material : new T.MeshLambertMaterial({ color: material })
  );
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}
export function oval(parent, color, x, y, z, w, h, d) {
  const m = mesh(parent, ball, color, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
function outline(node, pad) {
  const m = mesh(node, node.geometry, new T.MeshBasicMaterial({ color: ink, side: T.BackSide }));
  m.scale.setScalar(1 + pad);
  return node;
}
function limb(parent) {
  const black = new T.MeshBasicMaterial({ color: ink });
  const segments = [mesh(parent, rod, black), mesh(parent, rod, black)];
  const joint = oval(parent, black, 0, 0, 0, 0.031, 0.031, 0.031);
  const hand = group(parent);
  oval(hand, black, 0, 0, 0, 0.043, 0.049, 0.04);
  const delta = new T.Vector3(),
    bend = new T.Vector3(),
    mid = new T.Vector3();
  // Two equal links with a pole vector. Clamp the reach if the target is too far.
  function place(a, target, pole, length) {
    delta.subVectors(target, a);
    const dist = Math.min(delta.length(), 2 * length);
    delta.normalize();
    bend.copy(pole).addScaledVector(delta, -pole.dot(delta)).normalize();
    hand.position.copy(a).addScaledVector(delta, dist);
    mid
      .lerpVectors(a, hand.position, 0.5)
      .addScaledVector(bend, Math.sqrt(Math.max(0, length * length - (dist * dist) / 4)));
    joint.position.copy(mid);
    function link(m, start, end) {
      delta.subVectors(end, start);
      m.position.lerpVectors(start, end, 0.5);
      m.scale.set(0.03, delta.length(), 0.03);
      m.quaternion.setFromUnitVectors(up, delta.normalize());
    }
    link(segments[0], a, mid);
    link(segments[1], mid, hand.position);
  }
  return { hand, place };
}

function face(skin) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const geometry = ball.clone(),
    p = geometry.attributes.position,
    uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + 0.5 * p.getX(i), 0.5 + 0.5 * p.getY(i));
  // Keep the expression on the front hemisphere only.
  const front = [];
  const idx = geometry.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    if (p.getZ(idx[i]) + p.getZ(idx[i + 1]) + p.getZ(idx[i + 2]) > 0)
      front.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geometry.setIndex(front);
  const material = new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x4a4141 });
  function draw(mood, blink, look, talk) {
    c.fillStyle = skin;
    c.fillRect(0, 0, 512, 512);
    c.lineCap = 'round';
    c.lineWidth = 12;
    c.strokeStyle = '#271525';
    function dot(x, y, rx, ry, color = '#271525') {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    }
    function curve(x, y, w, h) {
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y + h, x + w, y);
      c.stroke();
    }
    const shock = mood === 'shock',
      happy = mood === 'laugh';
    for (const side of [-1, 1]) {
      const x = 256 + side * 85;
      dot(x + side * 29, 321, 39, 16, '#ff9173');
      curve(x, shock ? 170 : 204, 29, shock ? -35 : -18);
      if (blink || happy) curve(x, 274, 24, happy ? -35 : 8);
      else {
        if (shock) {
          dot(x, 264, 51, 63);
          dot(x, 264, 43, 55, '#fff6e9');
        }
        dot(x + look * 14, 270, shock ? 13 : 17, shock ? 20 : 30);
        dot(x + look * 14 - 4, 257, 5, 7, 'white');
      }
    }
    if (shock || talk > 0 || happy) {
      const h = shock ? 43 : happy ? 47 : 15 + talk * 22;
      const w = shock ? 29 : happy ? 61 : 34;
      dot(256, 365, w, h);
      dot(256, 365 + h * 0.55, w * 0.63, h * 0.29, '#f26870');
      if (happy) dot(256, 343, 43, 14, '#fff7dc');
    } else if (mood === 'worry') curve(256, 368, 32, -34);
    else curve(256, 348, 47, 55);
    map.needsUpdate = true;
  }
  return { geometry, material, draw };
}

export function makeActor(parent, { shirt = 0x008b89, hat = 0xffb332, skin = '#ffb478' } = {}) {
  const root = group(parent),
    body = group(root),
    head = group(body, 0, 0.97, 0.01);
  const coat = outline(
    mesh(body, new T.CylinderGeometry(0.235, 0.276, 0.57, 24), shirt, 0, 0.31, 0),
    0.065
  );
  mesh(coat, new T.CylinderGeometry(0.263, 0.268, 0.052, 24), 0xffdf9a, 0, -0.13, 0);
  mesh(coat, new T.CylinderGeometry(0.268, 0.27, 0.018, 24), 0xffdf9a, 0, -0.2, 0);
  for (let i = 0; i < 3; i++) oval(body, 0xfff1b9, 0, 0.47 - 0.09 * i, 0.251, 0.022, 0.022, 0.026);
  const scarf = mesh(body, new T.CylinderGeometry(0.263, 0.25, 0.1, 24), 0xe84827, 0, 0.547, 0);
  scarf.rotation.z = 0.1;
  const tie = oval(body, 0xff5126, -0.17, 0.455, 0.204, 0.071, 0.16, 0.055);
  tie.rotation.z = -0.52;
  const expression = face(skin);
  const back = outline(oval(head, 0x4a221b, 0, 0, 0, 0.48, 0.476, 0.426), 0.053);
  const front = mesh(head, expression.geometry, expression.material);
  front.scale.copy(back.scale).multiplyScalar(1.007);
  for (const s of [-1, 1]) {
    outline(oval(head, skin, 0.46 * s, -0.035, -0.024, 0.079, 0.097, 0.06), 0.12);
    oval(head, 0x4a221b, s * 0.408, 0.149, 0.054, 0.076, 0.184, 0.163);
  }
  const cap = group(head, 0, 0.331, 0);
  outline(mesh(cap, new T.CylinderGeometry(0.087, 0.555, 0.301, 36), hat, 0, 0.147, 0), 0.045);
  outline(mesh(cap, new T.CylinderGeometry(0.537, 0.58, 0.079, 36), 0xde4524, 0, 0.032, 0), 0.046);
  outline(mesh(cap, new T.CylinderGeometry(0.585, 0.771, 0.078, 40), hat, 0, -0.046, 0), 0.044);
  oval(cap, 0xb35322, 0, 0.303, 0, 0.084, 0.04, 0.084);
  for (let i = 0; i < 12; i++) {
    const rib = group(cap);
    rib.rotation.y = (i * Math.PI) / 6;
    mesh(rib, new T.CylinderGeometry(0.006, 0.011, 0.552, 5), 0xde7b22, 0, 0.148, 0.32).rotation.x =
      -1.012;
  }
  const arms = [limb(root), limb(root)],
    legs = [limb(root), limb(root)];
  for (const leg of legs) oval(leg.hand, ink, 0, -0.013, 0.045, 0.066, 0.047, 0.13);
  const v = (...a) => new T.Vector3(...a);
  function pose(
    t,
    {
      mood = 'smile',
      talk = 0,
      look = 0,
      yaw = 0,
      nod = 0,
      lean = 0,
      jump = 0,
      squat = 0,
      left = [-0.36, 0.85, 0.17],
      right = [0.36, 0.85, 0.17],
      stride = 0,
    } = {}
  ) {
    const bob = 0.014 * Math.sin(t * 4);
    body.position.set(0, 0.953 - squat + jump + bob, 0);
    body.rotation.z = lean;
    head.rotation.set(nod, yaw, -lean * 0.45 + 0.03 * Math.sin(3 * t));
    cap.rotation.z = -0.057;
    expression.draw(mood, (t + 0.51) % 2.34 < 0.112, look, talk);
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1;
      const anchor = (x, y) =>
        v(s * x, y, 0)
          .applyQuaternion(body.quaternion)
          .add(body.position);
      arms[i].place(
        anchor(0.205, 0.45),
        v(...(i ? right : left)).add(v(0, jump, 0)),
        v(0.9 * s, -1, -0.65),
        0.372
      );
      legs[i].place(
        anchor(0.145, 0.02),
        v(s * 0.201, 0.062 + jump + Math.max(0, s * stride) * 0.38, s * stride),
        v(s * 0.23, 0, 1),
        0.478
      );
    }
  }
  return { root, head, body, leftHand: arms[0].hand, rightHand: arms[1].hand, pose };
}
