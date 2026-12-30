// Serialized by Playwright. Keep this function self-contained.
export function installClock({
  fps,
  frames,
  duration,
  cues,
  hasCaptions = cues.length > 0,
  eco = false,
  draft = false,
  preview = false,
  sceneIndex = 0,
  startFrame = 0,
}) {
  window.renderSettings = Object.freeze({
    hasCaptions,
    eco,
    draft,
    preview,
    sceneIndex,
    startFrame,
    fps,
    frames,
    duration,
  });
  document.addEventListener('securitypolicyviolation', (e) => {
    if (e.blockedURI !== 'inline') window.__rlBlocked = e.blockedURI;
  });
  const epoch = Date.UTC(2024, 0, 1);
  let now = 0,
    nextId = 0,
    last = -1;
  const raf = new Map(),
    timers = new Map(),
    starts = new WeakMap();
  const NativeDate = Date;
  window.Date = new Proxy(NativeDate, {
    construct(target, args) {
      return new target(...(args.length ? args : [epoch + now]));
    },
    apply() {
      return new NativeDate(epoch + now).toString();
    },
    get(target, prop) {
      return prop === 'now' ? () => Math.floor(epoch + now) : target[prop];
    },
  });
  Object.defineProperty(performance, 'now', { value: () => now, configurable: true });
  window.requestAnimationFrame = (fn) => {
    raf.set(++nextId, fn);
    return nextId;
  };
  window.cancelAnimationFrame = (id) => raf.delete(id);
  function timeout(repeat, fn, ms, ...args) {
    if (typeof fn !== 'function') throw new TypeError('Use a function for timed callbacks.');
    const step = Math.max(1, Number(ms) || 0);
    timers.set(++nextId, { when: now + step, step, repeat, fn, args });
    return nextId;
  }
  window.setTimeout = timeout.bind(null, false);
  window.setInterval = timeout.bind(null, true);
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  function fireTimers(to) {
    for (let count = 0; count < 10000; count++) {
      let id, first;
      for (const [key, t] of timers) {
        if (t.when <= to && (!first || t.when < first.when)) {
          id = key;
          first = t;
        }
      }
      if (!first) return;
      now = first.when;
      if (first.repeat) first.when += first.step;
      else timers.delete(id);
      first.fn.apply(window, first.args);
    }
    throw new Error('Too many timer callbacks in one frame. Use renderFrame(t) instead.');
  }

  // The clock only advances. Cache active cues, including overlaps and jumps.
  let captions,
    cueIndex = 0,
    activeCues = [],
    lastLine;
  function subtitle(time) {
    if (!cues.length) return;
    if (!captions?.isConnected) {
      const host = document.createElement('div');
      host.style.cssText =
        'all:initial;position:fixed;bottom:9%;left:5%;width:90%;z-index:2147483647;text-align:center;pointer-events:none';
      captions = document.createElement('span');
      captions.style.cssText =
        'font:bold 5.1vmin/1.46 Arial,sans-serif;color:white;white-space:pre-line;overflow-wrap:anywhere;background:rgba(5,8,15,.82);border-radius:.28em;padding:.1em .42em;box-decoration-break:clone;-webkit-box-decoration-break:clone';
      host.attachShadow({ mode: 'closed' }).append(captions);
      document.documentElement.append(host);
      lastLine = undefined;
    }
    while (cueIndex < cues.length && cues[cueIndex].start <= time)
      activeCues.push(cues[cueIndex++]);
    activeCues = activeCues.filter((c) => time < c.end);
    const line = activeCues.map((c) => c.text).join('\n');
    if (line === lastLine) return;
    lastLine = line;
    captions.textContent = line;
    captions.style.display = line ? 'inline' : 'none';
  }

  function seekCss() {
    for (const anim of document.getAnimations()) {
      if (!starts.has(anim)) {
        const running = anim.playState !== 'paused' && anim.playState !== 'idle';
        starts.set(anim, running ? now : null);
        if (running) anim.pause();
      }
      const start = starts.get(anim);
      if (start !== null) anim.currentTime = (now - start) * anim.playbackRate;
    }
  }
  window.__renderliteStep = async (index) => {
    if (index <= last) throw new Error('The scene clock must move forward.');
    if (last === -1) seekCss();
    // Scenes that opt in compute their complete state from a timestamp. During a seek
    // only those scenes can omit intermediate updates. Exports always visit every frame.
    const direct = window.renderFrame?.seekable === true && !raf.size && !timers.size;
    for (let i = direct ? index : last + 1; i <= index; i++) {
      const time = i / fps,
        target = time * 1000;
      fireTimers(target);
      now = target;
      const callbacks = [...raf.keys()];
      for (const id of callbacks) {
        const fn = raf.get(id);
        raf.delete(id);
        if (fn) fn(now);
      }
      if (typeof window.renderFrame === 'function') {
        await window.renderFrame(time, {
          frame: i,
          timelineTime: (startFrame + i) / fps,
          sceneIndex,
          eco,
          draft,
          preview,
          fps,
          frames,
          duration,
          width: innerWidth,
          height: innerHeight,
        });
      }
      seekCss();
      last = i;
    }
    subtitle((index + startFrame) / fps);
    await document.fonts.ready;
  };
}
