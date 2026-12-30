// Reusable poses for other stories. The caller controls placement, heading and timing.
const tau = 2 * Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
export function action(name, progress) {
  if (!Number.isFinite(progress)) throw new Error('Use a finite progress value.');
  const p = Math.max(0, Math.min(1, progress));
  const lift = Math.sin(Math.PI * p);
  const cycle = Math.sin(tau * p);
  const pose = {};
  switch (name) {
    case 'idle':
      return pose;
    case 'wave': {
      const reach = Math.min(1, 4 * p, 4 * (1 - p));
      pose.right = [
        0.36 + reach * (0.26 + 0.157 * Math.sin(3 * tau * p)),
        mix(0.85, 1.88, reach),
        0.17,
      ];
      pose.lean = 0.064 * cycle;
      return pose;
    }
    case 'point':
      return {
        yaw: 0.32 * lift,
        look: lift,
        right: [0.36 + 0.56 * lift, 0.85 + 0.54 * lift, 0.15],
      };
    case 'walk':
      return {
        stride: 0.235 * cycle,
        lean: 0.04 * cycle,
        left: [-0.35, 0.857, 0.29 * cycle],
        right: [0.35, 0.857, -0.29 * cycle],
      };
    case 'jump': {
      const air = Math.max(0, Math.min(1, (p - 0.2) / 0.6));
      const up = 4 * air * (1 - air);
      return {
        squat: 0.174 * Math.sin(Math.PI * Math.min(1, p / 0.2, (1 - p) / 0.2)),
        jump: 0.52 * up,
        left: [-0.36 - 0.25 * up, 0.85 + up, 0.15],
        right: [0.36 + 0.25 * up, 0.85 + up, 0.15],
      };
    }
    case 'duck':
      return {
        lean: -0.14 * lift,
        squat: 0.354 * lift,
        nod: 0.37 * lift,
        mood: lift > 0.3 ? 'worry' : 'smile',
      };
    case 'surprise':
      return {
        mood: lift > 0.14 ? 'shock' : 'smile',
        nod: -0.15 * lift,
        left: [-0.36 - 0.39 * lift, 0.85 + 0.89 * lift, 0.124],
        right: [0.36 + 0.39 * lift, 0.85 + 0.89 * lift, 0.124],
      };
    case 'laugh':
      return { mood: 'laugh', squat: 0.074 * Math.sin(3 * tau * p) ** 2, lean: 0.076 * cycle };
    case 'speak':
      return { talk: Math.sin(4 * Math.PI * p) ** 2, nod: 0.061 * Math.sin(2 * tau * p) };
    default:
      throw new Error('Unknown stickman action: ' + name);
  }
}
