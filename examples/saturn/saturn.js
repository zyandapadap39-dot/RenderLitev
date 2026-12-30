import * as T from '/@renderlite/three.module.js';

const tau = Math.PI * 2;
const width = innerWidth,
  height = innerHeight;
const wide = width / height > 1.5;
const cx = width * (wide ? 0.664 : 0.5);
const cy = height * (wide ? 0.5 : 0.59);
const size = wide ? Math.min(0.3 * height, 0.151 * width) : Math.min(0.196 * width, 0.25 * height);
const light = window.renderSettings.eco || window.renderSettings.draft;
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('canvas'),
  alpha: true,
  antialias: !light,
  preserveDrawingBuffer: true,
});
renderer.setSize(width, height);
const scene = new T.Scene();
const camera = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 40);
const sun = new T.Vector3(-0.89, 0.34, 0.52).normalize();

// All bodies use the same light direction and positions in units of Saturn's equatorial radius.
const common = `
  varying vec3 local, world;
  uniform vec3 sun;
  float bands(float r) {
    float b = 0.24 * smoothstep(1.13, 1.32, r) + 0.70 * smoothstep(1.36, 1.39, r);
    b *= 1.0 - 0.98 * smoothstep(1.72, 1.735, r);
    b += 0.74 * smoothstep(1.79, 1.80, r);
    b -= 0.40 * smoothstep(1.92, 1.935, r);
    b += 0.21 * smoothstep(1.955, 1.965, r);
    return b * (1.0 - smoothstep(2.015, 2.03, r));
  }
`;
function body(geometry, shader, options = {}) {
  const material = new T.ShaderMaterial({
    uniforms: { sun: { value: sun } },
    vertexShader: `
      varying vec3 local, world;
      void main() {
        local = position;
        world = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }
    `,
    fragmentShader: common + shader,
    ...options,
  });
  const mesh = new T.Mesh(geometry, material);
  scene.add(mesh);
  return mesh;
}

// Paint the cloud belts in object space so storms travel with the rotating globe.
const globe = body(
  new T.SphereGeometry(1, light ? 56 : 112, light ? 36 : 72),
  `
  void main() {
    vec3 p = normalize(local);
    vec3 normal = normalize(world / vec3(1.0, 0.90 * 0.90, 1.0));
    vec3 view = normalize(cameraPosition);
    float y = p.y + 0.012 * sin(6.0*p.x+3.0*p.z+14.0*p.y)
                  + 0.006 * sin(12.0*p.z-7.0*p.x+27.0*p.y);
    float cloud = 0.48 + 0.21*sin(19.0*y) + 0.11*sin(43.0*y+1.4)
                + 0.07*cos(84.0*y) + 0.045*sin(170.0*y+sin(42.0*p.x))
                + 0.065*sin(9.0*p.z+5.0*p.x+18.0*y);
    vec3 gas = mix(vec3(0.95,0.42,0.17), vec3(1.0,0.91,0.72), cloud);
    gas = mix(gas, vec3(0.71,0.47,0.36), smoothstep(0.65,1.0,abs(y)));
    float spot = length((p-vec3(-0.14,0.21,0.968))*vec3(5.4,19.0,5.4));
    gas += vec3(0.10,0.14,0.13) * (1.0-smoothstep(0.45,1.1,spot));
    float lit = pow(max(dot(sun,normal),0.0),0.53);
    // Trace towards the sun. Only rays reaching the equatorial plane cross the rings.
    vec3 hit = world - sun * world.y / sun.y;
    if (world.y < 0.0) lit *= 1.0 - 0.49*bands(length(hit));
    float edge = pow(1.0-clamp(dot(normal,view),0.0,1.0),3.6);
    vec3 color = gas * (0.065+1.11*lit) + vec3(0.034,0.031,0.087);
    color += edge * mix(vec3(0.23,0.2,0.31),vec3(0.52,0.33,0.2),lit);
    gl_FragColor = vec4(color,1.0);
  }
`
);
globe.scale.y = 0.9;

const rings = body(
  new T.RingGeometry(1.13, 2.03, light ? 144 : 288),
  `
  void main() {
    float r = length(local.xy);
    float grain = (0.07 * sin(80.0*r) + 0.04*sin(184.0*r)) * (1.0 - smoothstep(0.01,0.04,fwidth(r)))
                + 0.08*sin(31.0*r);
    float d = dot(world,sun);
    float shade = d < 0.0 ? smoothstep(0.84,1.04,length(world-sun*d)) : 1.0;
    vec3 dust = mix(vec3(1.0,0.76,0.55), vec3(1.0,0.91,0.78), smoothstep(1.38,2.02,r));
    vec3 color = mix(vec3(0.22,0.17,0.23),dust+grain,shade);
    gl_FragColor = vec4(color, bands(r));
  }
`,
  { transparent: true, side: T.DoubleSide, depthWrite: false }
);
rings.rotation.x = Math.PI / 2;
rings.material.forceSinglePass = true;

const moon = body(
  new T.SphereGeometry(0.11, 36, 24),
  `
  void main() {
    vec3 n = normalize(local);
    float grey = 0.90 + 0.06*sin(18.0*n.z+sin(n.y*12.0))*cos(n.x*32.0);
    vec3 ice = vec3(1.0,0.92,0.79)*grey;
    gl_FragColor = vec4(ice*sqrt(max(dot(sun,n),0.0))+vec3(0.08,0.08,0.16),1.0);
  }
`
);

// Fixed seed keeps the distant sky identical after seeking or exporting again.
const sky = document.createElement('canvas');
sky.width = width;
sky.height = height;
const ctx = sky.getContext('2d');
let seed = 37;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function glow(x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
for (let i = 0; i < 115; i++) {
  const x = random() * width;
  const y = cy + 0.5 * (cx - x) + (random() - 0.5) * size;
  glow(x, y, size * (0.15 + random() * 0.64), i % 2 ? '#726df014' : '#b46eb011');
}
glow(cx - size * 0.54, cy - size * 0.32, size * 1.44, '#fc945266');
for (let i = 0; i < 740; i++) {
  const x = random() * width,
    y = random() * height;
  const radius = ((0.28 + 1.3 * random() ** 10) * Math.min(width, height)) / 540;
  ctx.fillStyle = 'rgba(232,235,255,' + (0.18 + random() * 0.66) + ')';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, tau);
  ctx.fill();
}
document.body.prepend(sky);

window.renderFrame = (seconds, { duration }) => {
  const t = tau * (seconds / duration);
  const azimuth = 0.32 * Math.sin(t);
  const elevation = 0.328 + 0.17 * Math.cos(t);
  const roll = 0.36 + 0.19 * Math.sin(t + 0.35);
  const orbit = t + 5.2;
  globe.rotation.y = t;
  moon.position.set(2.17 * Math.cos(orbit), -0.42 * Math.sin(orbit), 2.13 * Math.sin(orbit));
  camera.position.setFromSphericalCoords(10, Math.PI / 2 - elevation, azimuth);
  camera.lookAt(0, 0, 0);
  camera.rotateZ(-roll);

  // Keep the title clear of the planet in landscape, portrait and square shots.
  const radius = size * (1 + 0.055 * Math.sin(t - 0.9));
  camera.left = -cx / radius;
  camera.right = (width - cx) / radius;
  camera.top = cy / radius;
  camera.bottom = (cy - height) / radius;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
};
window.renderFrame.seekable = true;
