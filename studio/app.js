'use strict';
const $ = (id) => document.getElementById(id);
const iconPaths = {
  layout: 'M3 4h18v16H3zM3 9h18M15 9v11',
  queue: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  help: 'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.3 12 14M12 17v.1',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16',
  refresh: 'M20 10a8 8 0 1 0-.7 6M20 4v6h-6',
  folder: 'M3 19V6q0-2 2-2h5l2 3h7q2 0 2 2v2H6L3 20h16l3-9h-2',
  down: 'm6 9 6 6 6-6',
  back: 'M5 5v14M19 5 8 12l11 7Z',
  next: 'M19 5v14M5 5l11 7-11 7Z',
  play: 'M7 4 20 12 7 20Z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  expand: 'M4 9V4h5M15 4h5v5m0 6v5h-5m-6 0H4v-5',
  voice: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v2a7 7 0 1 0 14 0v-2M12 19v3M9 22h6',
  music:
    'M9 17V6l11-3v12M9 10l11-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  sfx: 'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-10v6',
  subs: 'M2 5h20v14H2zM6 11h3m3 0h6M6 15h7m3 0h2',
  tune: 'M3 7h4m5 0h9M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M3 17h9m5 0h4m-9 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  speed: 'M3 18a10 10 0 1 1 18 0H3ZM11 15l5-6M6 12l1 1M11 7v1',
  render: 'M4 14v6h16v-6M12 3v13M7 11l5 5 5-5',
  external: 'M7 17 19 5M7 5h12v12',
  plus: 'M5 12h14M12 5v14',
  check: 'm4 12 5 5L20 6',
};
function icon(key) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('viewBox', '0 0 24 24');
  node.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(node.namespaceURI, 'path');
  path.setAttribute('d', iconPaths[key]);
  node.append(path);
  return node;
}
function element(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function glyph(key) {
  const i = element('i');
  i.dataset.i = key;
  i.append(icon(key));
  return i;
}
document.querySelectorAll('[data-i]').forEach((i) => i.append(icon(i.dataset.i)));
const tracks = {
  voice: { title: 'Voiceover', color: '#b29aff', gain: 100, at: 0 },
  music: { title: 'Music', color: '#7ed8c9', gain: 20 },
  sfx: { title: 'Sound FX', color: '#ffc071', gain: 65, at: 0 },
  subs: { title: 'Subtitles', color: '#86b7ff' },
};
const clips = [{ input: 'orbit', title: 'orbit / index.html', duration: 8 }];
const effects = [];
let selected = 0,
  appendSource = false,
  replaceEffect = null;
const allAudio = () => [tracks.voice, tracks.music, ...effects];
let aspect = 'wide',
  pos = 0,
  playing = false,
  playingSince = 0,
  notifyTimer;
let drawing = false,
  pending = false,
  reload = false,
  dirty = 0,
  rendering = false,
  active = null,
  stopped = false;
const jobs = [];
function note(text) {
  clearTimeout(notifyTimer);
  $('toast').textContent = text;
  $('toast').hidden = false;
  notifyTimer = setTimeout(() => ($('toast').hidden = true), 4800);
}
function message(e) {
  return e.message.replace(/^.*?Error: /, '').split('\n')[0];
}
function time(t) {
  const minutes = Math.floor(Math.round(t * 100) / 6000);
  return (
    String(minutes).padStart(2, '0') +
    ':' +
    ((Math.round(t * 100) % 6000) / 100).toFixed(2).padStart(5, '0')
  );
}
function fps() {
  return parseInt($('fps').value, 10);
}
function seconds() {
  return $('auto').checked
    ? tracks.voice.seconds + tracks.voice.at
    : clips.reduce((sum, c) => sum + c.duration, 0);
}
function total() {
  return Math.max(1, Math.ceil(seconds() * fps() - 1e-8));
}
function job() {
  const raw = {
    eco: $('eco').checked,
    out: $('name').value.trim() || 'video',
    size: $('size').value,
    aspect,
    duration: $('auto').checked ? 'auto' : seconds(),
    fps: fps(),
    preset: $('preset').value,
  };
  if (clips.length === 1) raw.input = clips[0].input;
  else {
    raw.scenes = clips.map(({ input, duration }) => ({ input, duration }));
    if (raw.duration !== 'auto') delete raw.duration;
  }
  raw.effects = effects.map((t) => ({ file: t.id, at: t.at, gain: t.gain }));
  if (tracks.subs.id) raw.captionSync = tracks.subs.sync || 'video';
  for (const [key, info] of Object.entries(tracks))
    if (info.id) {
      raw[key] = info.id;
      if ('gain' in info) raw[key + 'Gain'] = info.gain;
      if ('at' in info) raw[key + 'At'] = info.at;
    }
  return raw;
}

function displayPosition() {
  $('playhead').style.left = (100 * pos) / total() + '%';
  $('elapsed').textContent = time(pos / fps());
  $('scrub').value = pos;
  $('scrub').style.setProperty('--progress', (100 * pos) / Math.max(1, total() - 1) + '%');
}
function refresh(start = pos, hard = false) {
  pause();
  const voice = tracks.voice;
  $('auto').disabled = !voice.id;
  $('matchLabel').title = voice.id ? 'Include the voice start offset' : 'Add a voiceover first';
  if (!voice.id) $('auto').checked = false;
  $('duration').disabled = $('auto').checked;
  $('duration').value = $('auto').checked ? Number(seconds().toFixed(4)) : clips[selected].duration;
  drawTimeline();
  const h = Number($('size').value),
    w = (h * 16) / 9;
  $('dimensions').textContent = { wide: [w, h], tall: [h, w], square: [h, h] }[aspect].join(' × ');
  $('fps').dataset.previous = fps();
  $('frameCount').textContent = total() + ' frames';
  $('end').textContent = time(total() / fps());
  $('scrub').max = total() - 1;
  $('presetInfo').textContent = $('eco').checked
    ? 'One encoder thread and a smaller preview.'
    : {
        draft: 'JPEG frames and two video encoder threads.',
        balanced: 'Sharp frames with faster encoding.',
        master: 'Lossless source frames and higher quality video.',
      }[$('preset').value];
  pos = Math.min(start, total() - 1);
  displayPosition();
  requestFrame(hard);
}
function valid() {
  if (total() < clips.length) {
    note('Allow at least one frame per scene.');
    return false;
  }
  if (tracks.subs.id && tracks.subs.sync !== 'video' && !tracks.voice.id) {
    note('Add a voiceover or choose SRT video time.');
    return false;
  }
  if (effects.some((t) => t.at >= total() / fps())) {
    note('A sound effect starts after the video. Move or remove it.');
    return false;
  }
  if (!$('duration').checkValidity() || !(seconds() > 0 && seconds() <= 3600)) {
    $('duration').reportValidity();
    note('Choose a duration of up to one hour.');
    return false;
  }
  if (!$('name').value.trim() || /[\\/:*?"<>|]/.test($('name').value)) {
    note('Choose a simple file name.');
    $('name').focus();
    return false;
  }
  return true;
}

async function requestFrame(hard = false) {
  pending = true;
  if (!playing || hard) dirty++;
  reload ||= hard;
  if (hard) {
    $('loading').textContent = 'Preparing preview…';
    $('loading').hidden = false;
    $('preview').hidden = true;
  }
  if (drawing || rendering || $('editor').hidden) return;
  drawing = true;
  try {
    while (pending && !rendering && !$('editor').hidden) {
      pending = false;
      const stamp = dirty,
        refresh = reload;
      reload = false;
      const raw = job();
      raw.out = 'preview';
      const result = await window.rl('preview', { job: raw, frame: pos, refresh });
      if (result && stamp === dirty) {
        $('loading').hidden = true;
        $('preview').src = result;
        $('preview').hidden = false;
      }
    }
  } catch (e) {
    if (pending) return;
    pause();
    $('loading').hidden = false;
    $('loading').textContent = message(e);
    $('preview').hidden = true;
  } finally {
    drawing = false;
    if (pending && !rendering && !$('editor').hidden) requestFrame();
  }
}
function seek(index) {
  pos = Math.max(0, Math.min(total() - 1, index));
  displayPosition();
  requestFrame();
}
function pause() {
  playing = false;
  $('play').firstElementChild.replaceChildren(icon('play'));
  $('play').setAttribute('aria-label', 'Play preview');
  for (const track of allAudio()) track.audio?.pause();
}
function syncAudio() {
  for (const t of allAudio())
    if (t.audio) {
      const start = pos / fps() - (t.at || 0);
      if (start < 0 || (!t.audio.loop && start >= t.seconds)) continue;
      if (t.audio.paused && !t.playStarted) {
        t.playStarted = true;
        t.audio.currentTime = start % t.seconds;
        t.audio.volume = Math.min(1, t.gain / 100);
        t.audio
          .play()
          .catch(() => note('Preview audio unsupported. FFmpeg will still mix the track.'));
      }
    }
}
function animate() {
  if (!playing) return;
  const index = Math.floor(((performance.now() - playingSince) * fps()) / 1000);
  if (index >= total()) {
    pause();
    seek(total() - 1);
    return;
  }
  if (index !== pos) seek(index);
  syncAudio();
  requestAnimationFrame(animate);
}
function toggle() {
  if (playing) return pause();
  if (!valid()) return;
  if (pos >= total() - 1) seek(0);
  for (const track of allAudio()) track.playStarted = false;
  playing = true;
  playingSince = performance.now() - (pos * 1000) / fps();
  $('play').firstElementChild.replaceChildren(icon('pause'));
  $('play').setAttribute('aria-label', 'Pause preview');
  animate();
}
$('prev').onclick = () => {
  pause();
  seek(pos - 1);
};
$('next').onclick = () => {
  pause();
  seek(pos + 1);
};
$('scrub').oninput = (e) => {
  pause();
  seek(Number(e.target.value));
};
$('play').onclick = toggle;
$('expand').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : $('player').requestFullscreen();
$('help').onclick = () => {
  pause();
  $('guide').showModal();
};
document.addEventListener('keydown', (e) => {
  if (
    $('editor').hidden ||
    document.querySelector('dialog[open]') ||
    ['INPUT', 'SELECT', 'BUTTON'].includes(e.target.tagName)
  )
    return;
  if (e.code === 'Space') {
    e.preventDefault();
    toggle();
  }
  if (e.code === 'ArrowLeft') $('prev').click();
  if (e.code === 'ArrowRight') $('next').click();
});

function cuts() {
  return window.planCuts(clips, Math.max(clips.length, total()), fps(), $('auto').checked);
}
function selectClip(index, hard = false) {
  selected = index;
  $('loading').textContent = 'Preparing preview…';
  $('loading').hidden = false;
  $('preview').hidden = true;
  $('sourceName').textContent = clips[index].title;
  refresh(cuts()[index].start, hard);
}
function choose(id, title, name) {
  clips[selected] = { input: id, title, duration: clips[selected].duration };
  if (clips.length === 1) $('name').value = name;
  selectClip(selected, true);
}
function insertClip(clip) {
  if (clips.length >= 100) return note('A timeline holds up to 100 scenes.');
  clips.splice(selected + 1, 0, clip);
  selectClip(selected + 1);
}
function moveClip(by) {
  const target = selected + by;
  if (target < 0 || target >= clips.length) return;
  const [clip] = clips.splice(selected, 1);
  clips.splice(target, 0, clip);
  selectClip(target);
}
function drawTimeline() {
  const plan = cuts();
  $('sourceLabel').textContent =
    clips.length === 1 ? 'SOURCE FILE' : 'EDITING SCENE ' + (selected + 1);
  $('durationLabel').textContent =
    clips.length === 1
      ? 'Duration'
      : $('auto').checked
        ? 'Total duration'
        : 'Scene ' + (selected + 1) + ' duration';
  $('cutCount').textContent = clips.length + ' scene' + (clips.length === 1 ? '' : 's');
  $('earlier').disabled = selected === 0;
  $('later').disabled = selected === clips.length - 1;
  $('deleteClip').disabled = clips.length === 1;
  $('addClip').disabled = clips.length >= 100;
  $('clips').replaceChildren();
  const minFrames = Math.min(...plan.map((c) => c.frames));
  $('rail').style.minWidth = Math.min(20000, (48 * total()) / minFrames) + 'px';
  for (const [index, clip] of clips.entries()) {
    const label = clip.title.replace(' / index.html', '').replace(/\.html?$/i, '');
    const btn = element('button', undefined, 'clip');
    btn.style.flex = plan[index].frames + ' 1 0%';
    btn.setAttribute('aria-pressed', String(index === selected));
    btn.title =
      'Scene ' + (index + 1) + ' · ' + clip.title + ' · ' + time(plan[index].start / fps());
    btn.setAttribute('aria-label', btn.title);
    btn.append(
      element('b', String(index + 1).padStart(2, '0')),
      element('span', label),
      element('small', Number((plan[index].frames / fps()).toFixed(2)) + 's')
    );
    btn.onclick = () => selectClip(index);
    $('clips').append(btn);
  }
  const rail = $('rail').parentElement,
    current = $('clips').children[selected];
  if (
    current.offsetLeft < rail.scrollLeft ||
    current.offsetLeft >= rail.scrollLeft + rail.clientWidth
  )
    rail.scrollLeft = Math.max(0, current.offsetLeft - 10);
  $('effectLane').replaceChildren();
  $('effectLane').hidden = !effects.length;
  for (const [index, fx] of effects.entries()) {
    const marker = element('button', String(index + 1), 'cueMark');
    marker.style.left = 'clamp(0px,' + (100 * fx.at) / (total() / fps()) + '%,100% - 18px)';
    marker.title = fx.name + ' at ' + time(fx.at);
    marker.setAttribute('aria-label', 'Seek to ' + marker.title);
    marker.onclick = () => {
      pause();
      seek(Math.round(fx.at * fps()));
    };
    $('effectLane').append(marker);
  }
}
$('earlier').onclick = () => moveClip(-1);
$('later').onclick = () => moveClip(1);
$('deleteClip').onclick = () => {
  if (clips.length <= 1) return;
  clips.splice(selected, 1);
  selectClip(Math.min(selected, clips.length - 1));
};
$('addClip').onclick = () => {
  pause();
  const picker = $('clipSource');
  picker.replaceChildren(
    new Option('Open local HTML…', 'local'),
    new Option('Duplicate selected scene', 'copy')
  );
  for (const option of $('examples').options) if (option.value) picker.add(option.cloneNode(true));
  $('newClip').showModal();
};
$('cancelClip').onclick = () => $('newClip').close();
$('insertClip').onclick = () => {
  const id = $('clipSource').value;
  $('newClip').close();
  if (id === 'local') {
    appendSource = true;
    $('pick-input').click();
  } else if (id === 'copy') insertClip({ ...clips[selected] });
  else insertClip({ input: id, title: id + ' / index.html', duration: 4 });
};
$('examples').onchange = (e) => {
  const id = e.target.value;
  e.target.value = '';
  if (id) choose(id, id + ' / index.html', id === 'orbit' ? 'saturn' : id);
};
$('quickDraft').onclick = () => {
  const previousTime = pos / fps();
  $('eco').checked = true;
  $('size').value = '360';
  $('fps').value = '15 fps';
  $('preset').value = 'draft';
  refresh(Math.round(previousTime * fps()));
  note('Draft set to 360p and 15 fps. Your duration and aspect ratio are unchanged.');
};
$('reload').onclick = () => refresh(pos, true);
$('duration').onchange = () => {
  if (!$('duration').checkValidity()) return $('duration').reportValidity();
  clips[selected].duration = Number($('duration').value);
  selectClip(selected);
};
$('auto').onchange = () => selectClip(selected);
for (const key of ['size', 'preset', 'eco']) $(key).onchange = () => refresh();
$('fps').onchange = () =>
  refresh(Math.round((pos * fps()) / (Number($('fps').dataset.previous) || 30)));

document.querySelectorAll('[data-aspect]').forEach(
  (button) =>
    (button.onclick = () => {
      aspect = button.dataset.aspect;
      for (const b of button.parentElement.children)
        b.setAttribute('aria-pressed', String(b === button));
      refresh();
    })
);
for (const btn of document.querySelectorAll('.folder'))
  btn.onclick = async () => {
    try {
      await window.rl('folder');
    } catch (e) {
      note(message(e));
    }
  };

function drawMedia() {
  $('media').replaceChildren();
  for (const [key, t] of Object.entries(tracks)) {
    const loaded = key === 'sfx' ? effects.length : t.id;
    const btn = element('button', undefined, 'track' + (loaded ? ' loaded' : ''));
    btn.id = 'track-' + key;
    btn.style.setProperty('--tint', t.color);
    const text = element('span', t.title);
    text.append(
      element(
        'small',
        key === 'sfx' && effects.length
          ? effects.length + ' cue' + (effects.length === 1 ? '' : 's')
          : t.name || (key === 'subs' ? 'Add SRT / TXT' : 'Add audio')
      )
    );
    btn.title = t.name || 'Add ' + t.title;
    btn.append(glyph(key), text, glyph(t.id ? 'tune' : 'plus'));
    btn.onclick = () => {
      pause();
      if (key === 'sfx') pickEffect();
      else if (t.id) mix(key);
      else $('pick-' + key).click();
    };
    $('media').append(btn);
  }
  $('effects').replaceChildren();
  $('optional').hidden = !!effects.length;
  $('addEffect').hidden = !effects.length;
  $('addEffect').disabled = effects.length >= 16;
  effects.forEach((fx, i) => {
    const b = element('button', undefined, 'cue');
    b.append(
      element('b', String(i + 1)),
      element('span', fx.name),
      element('small', time(fx.at) + ' · ' + fx.gain + '%'),
      glyph('tune')
    );
    b.title = 'Edit ' + fx.name;
    b.onclick = () => {
      pause();
      mix('sfx', fx);
    };
    $('effects').append(b);
  });
}
function pickEffect(replace = null) {
  if (!replace && effects.length >= 16) return note('A timeline holds up to 16 sound effects.');
  pause();
  replaceEffect = replace;
  $('pick-sfx').click();
}
$('addEffect').onclick = () => pickEffect();
function removeTrack(t) {
  if (t.audio) {
    t.audio.pause();
    URL.revokeObjectURL(t.audio.src);
  }
  for (const k of ['audio', 'id', 'name', 'seconds', 'playStarted']) delete t[k];
}
function mix(key, t = tracks[key]) {
  $('syncBox').hidden = key !== 'subs';
  $('captionSync').value = t.sync || 'video';
  if (key === 'subs')
    for (const opt of $('captionSync').options)
      opt.disabled = /\.txt$/i.test(t.name) && opt.value !== 'auto';
  $('mixLabel').textContent = t.title;
  $('mixName').textContent = t.name;
  $('levelBox').hidden = !('gain' in t);
  $('offsetBox').hidden = !('at' in t);
  $('gain').value = t.gain ?? 100;
  $('offset').value = t.at ?? 0;
  $('replace').onclick = () => {
    $('mixer').close();
    if (key === 'sfx') pickEffect(t);
    else $('pick-' + key).click();
  };
  $('remove').onclick = () => {
    if (key === 'sfx') effects.splice(effects.indexOf(t), 1);
    removeTrack(t);
    $('mixer').close();
    drawMedia();
    refresh();
  };
  $('mixForm').onsubmit = (e) => {
    e.preventDefault();
    if (key === 'subs') t.sync = $('captionSync').value;
    if ('gain' in t) t.gain = Number($('gain').value);
    if ('at' in t) t.at = Number($('offset').value);
    $('mixer').close();
    drawMedia();
    refresh();
  };
  $('mixer').showModal();
}
for (const key of ['input', ...Object.keys(tracks)]) {
  const input = element('input');
  input.type = 'file';
  input.id = 'pick-' + key;
  input.accept =
    key === 'input'
      ? '.html,.htm'
      : key === 'subs'
        ? '.srt,.txt'
        : 'audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const info = await window.rl('pick', key);
      if (key === 'input') {
        if (appendSource) insertClip({ input: info.id, title: info.name, duration: 4 });
        else choose(info.id, info.name, info.name.replace(/\.html?$/i, ''));
        return;
      }
      const t =
        key === 'sfx'
          ? (replaceEffect ?? { ...tracks.sfx, at: Number((pos / fps()).toFixed(3)) })
          : tracks[key];
      if (key === 'sfx' && !replaceEffect) effects.push(t);
      removeTrack(t);
      if (key === 'subs') t.sync = /\.txt$/i.test(info.name) ? 'auto' : 'video';
      Object.assign(t, info);
      if (key !== 'subs') {
        t.audio = new Audio();
        t.audio.preload = 'metadata';
        t.audio.src = URL.createObjectURL(file);
        t.audio.loop = key === 'music';
      }
      drawMedia();
      refresh();
      mix(key, t);
    } catch (e) {
      note(message(e));
    } finally {
      input.value = '';
    }
  };
  $('pickers').append(input);
}
$('open').onclick = () => {
  pause();
  appendSource = false;
  $('pick-input').click();
};

function showQueue(visible) {
  if (!visible && rendering)
    return note('Stop the queue or wait for the current export to finish.');
  pause();
  $('editor').hidden = visible;
  $('queue').hidden = !visible;
  $('editorTab').classList.toggle('selected', !visible);
  $('queueTab').classList.toggle('selected', visible);
  if (visible) drawQueue();
  else requestFrame();
}
$('editorTab').onclick = $('backToStudio').onclick = () => showQueue(false);
$('queueTab').onclick = () => showQueue(true);
function add(start) {
  if (!valid() || rendering) return;
  pause();
  const raw = job();
  jobs.push({
    raw,
    source: clips.length > 1 ? clips.length + ' scenes' : $('sourceName').textContent,
    state: 'waiting',
    details:
      $('dimensions').textContent +
      ' · ' +
      raw.fps +
      ' fps · ' +
      $('end').textContent +
      ' · ' +
      raw.preset,
  });
  drawQueue();
  if (start) {
    showQueue(true);
    runQueue();
  } else note('Added to queue. Open Queue to start rendering.');
}
$('add').onclick = () => add(false);
$('export').onclick = () => add(true);
function drawQueue() {
  const waiting = jobs.filter((j) => j.state === 'waiting').length;
  $('badge').textContent = waiting + (active ? 1 : 0);
  $('jobs').replaceChildren();
  $('run').textContent = rendering ? 'Stop queue' : 'Start queue';
  $('run').disabled = rendering ? stopped : !waiting;
  $('clear').disabled = rendering || !jobs.some((j) => j.state !== 'waiting');
  $('backToStudio').disabled = rendering;
  $('status').textContent = rendering
    ? 'Keep this window open while rendering.'
    : jobs.length
      ? waiting +
        ' waiting · ' +
        jobs.filter((j) => j.state === 'done').length +
        ' completed · ' +
        jobs.filter((j) => j.state === 'failed').length +
        ' failed'
      : 'Jobs run one at a time.';
  if (!jobs.length) {
    const box = element('div', undefined, 'empty');
    box.append(
      element('h2', 'Your queue is empty'),
      element('p', 'Set up a scene in Studio and choose Add to queue.')
    );
    $('jobs').append(box);
  }
  for (const item of jobs) {
    const row = element('section', undefined, 'job'),
      header = element('header'),
      tools = element('div');
    const state = element('span', item.state[0].toUpperCase() + item.state.slice(1), item.state);
    tools.append(state);
    if (item.state === 'waiting' || item.state === 'failed' || item.state === 'cancelled') {
      const button = element('button', item.state === 'waiting' ? 'Remove' : 'Retry');
      button.onclick = () => {
        if (item.state === 'waiting') jobs.splice(jobs.indexOf(item), 1);
        else {
          item.state = 'waiting';
          item.error = null;
        }
        drawQueue();
      };
      tools.append(button);
    }
    header.append(
      element('strong', item.saved || item.raw.out.replace(/\.mp4$/i, '') + '.mp4'),
      tools
    );
    row.append(header, element('p', item.source + ' · ' + item.details));
    if (item.error) row.append(element('p', item.error, 'error'));
    if (item === active) {
      state.id = 'progressText';
      const bar = element('progress');
      bar.id = 'progress';
      bar.max = 1;
      bar.value = item.rate || 0;
      row.append(bar);
    }
    $('jobs').append(row);
  }
}
window.progress = ({ frame, total }) => {
  if (active && $('progress')) {
    active.rate = frame / total;
    $('progress').value = active.rate;
    $('progressText').textContent =
      frame === total
        ? 'Finalizing…'
        : Math.floor(active.rate * 100) + '% · ' + frame + ' / ' + total;
  }
};
async function runQueue() {
  if (rendering) return;
  stopped = false;
  rendering = true;
  try {
    for (const item of jobs) {
      if (stopped) break;
      if (item.state !== 'waiting') continue;
      active = item;
      item.rate = 0;
      item.state = 'running';
      drawQueue();
      try {
        item.saved = await window.rl('export', item.raw);
        item.state = 'done';
      } catch (e) {
        item.state = stopped ? 'cancelled' : 'failed';
        if (!stopped) item.error = message(e);
      } finally {
        active = null;
      }
    }
  } finally {
    rendering = false;
    drawQueue();
  }
}
$('run').onclick = async () => {
  if (!rendering) return runQueue();
  stopped = true;
  $('run').disabled = true;
  await window.rl('cancel');
};
$('clear').onclick = () => {
  for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].state !== 'waiting') jobs.splice(i, 1);
  drawQueue();
};
drawMedia();
drawQueue();
window
  .rl('info')
  .then(({ ff, outputDir }) => {
    $('engine').textContent = ff ? 'Check FFmpeg' : 'Engine ready';
    $('engine').classList.toggle('fault', !!ff);
    if (ff) note(ff);
    document.querySelectorAll('.folder').forEach((b) => (b.title = outputDir));
    refresh(0, true);
  })
  .catch((e) => note(message(e)));
