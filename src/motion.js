// Absolute samples make scrubbing agree with sequential playback.
const channels = { position: 3, rotation: 3, scale: 3, target: 3, fov: 1, roll: 1, intensity: 1 };
const curves = {
  linear: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
  smoother: (t) => t * t * t * (t * (6 * t - 15) + 10),
  hold: () => 0,
};
export function keyframes(keys) {
  if (!Array.isArray(keys) || keys.length < 2) throw new Error('Provide at least two keyframes.');
  if (keys.some((k) => !k || typeof k !== 'object' || Array.isArray(k)))
    throw new Error('Each keyframe must be an object.');
  const props = Object.keys(keys[0]).filter((k) => Object.hasOwn(channels, k));
  if (!props.length) throw new Error('Add a motion channel.');
  for (const [i, k] of keys.entries()) {
    if (!Number.isFinite(k.time) || k.time < 0 || (i && k.time <= keys[i - 1].time))
      throw new Error('Use strictly increasing, nonnegative keyframe times.');
    if (typeof (k.ease ?? 'smooth') !== 'string' || !Object.hasOwn(curves, k.ease ?? 'smooth'))
      throw new Error('Unknown easing curve.');
    for (const p of Object.keys(k))
      if (!['time', 'ease', ...props].includes(p))
        throw new Error('Unexpected keyframe field: ' + p);
    for (const p of props) {
      const v = k[p];
      if (
        channels[p] === 1
          ? !Number.isFinite(v)
          : !Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite)
      )
        throw new Error('Check keyframe ' + i + ' channel ' + p);
    }
    if (k.fov !== undefined && !(k.fov > 0 && k.fov < 180))
      throw new Error('Use a perspective field of view between 0 and 180.');
    if ((k.rotation && k.target) || (k.roll !== undefined && !k.target))
      throw new Error('Use rotation or a target with optional roll.');
  }
  return (time) => {
    if (!Number.isFinite(time)) throw new Error('Invalid track time.');
    const i = Math.max(
      0,
      keys.findLastIndex((k) => k.time <= time)
    );
    const a = keys[i],
      b = keys[i + 1] ?? a;
    const t =
      a === b ? 0 : curves[a.ease ?? 'smooth'](Math.max(0, (time - a.time) / (b.time - a.time)));
    const lerp = (x, y) => x + (y - x) * t;
    const pose = {};
    for (const prop of props)
      pose[prop] =
        channels[prop] === 1 ? lerp(a[prop], b[prop]) : a[prop].map((v, j) => lerp(v, b[prop][j]));
    return pose;
  };
}

export function animateObject(object, keys) {
  const sample = keyframes(keys);
  return (time) => {
    const p = sample(time);
    for (const key of ['position', 'rotation', 'scale']) if (p[key]) object[key].set(...p[key]);
    if (p.target) object.lookAt(...p.target);
    if (p.roll) object.rotateZ(p.roll);
    if (p.intensity !== undefined) object.intensity = p.intensity;
    if (p.fov !== undefined && p.fov !== object.fov) {
      object.fov = p.fov;
      object.updateProjectionMatrix();
    }
    return object;
  };
}
