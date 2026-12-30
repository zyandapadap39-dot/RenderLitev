'use strict';

(() => {
  const get = (id) => document.getElementById(id);
  const canvas = get('preview');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const formats = {
    square: ['1:1', 'square', 720, 720],
    tall: ['9:16', 'vertical', 720, 1280],
    wide: ['16:9', 'landscape', 1280, 720],
  };
  const value = (name) => document.querySelector('input[name=' + name + ']:checked').value;
  const initialStatus = get('status').textContent;
  let design, paint, raf, start, last;
  let position = 1380;
  let playing = false;

  function draw() {
    paint(position / 1000, { duration: 3 });
    get('clock').textContent = (position / 1000).toFixed(2);
    get('seek').value = Math.floor(position);
    get('seek').setAttribute('aria-valuetext', (position / 1000).toFixed(2) + ' seconds');
  }
  function update() {
    design = {
      title: get('title').value.trim(),
      sky: value('sky'),
      ball: value('ball'),
      aspect: value('aspect'),
    };
    const [ratio, preset, width, height] = formats[design.aspect];
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    canvas.setAttribute('aria-label', design.ball + ' basketball at ' + design.sky + '. ' + design.title);
    paint = createCourt(canvas, design);
    get('ratio').textContent = ratio;
    get('command').textContent = 'npm run draft:' + preset +
      ' -- work/court/court.html --duration 3 --eco --out renders/my-court.mp4';
    get('copy').textContent = 'Copy';
    get('status').textContent = initialStatus;
    draw();
  }
  function loop(now) {
    if (now - last >= 1000 / 30 - 1) {
      position = (now - start) % 3000;
      last = now;
      draw();
    }
    raf = requestAnimationFrame(loop);
  }
  function playback(on) {
    cancelAnimationFrame(raf);
    playing = on;
    const button = get('play');
    button.dataset.playing = String(on);
    button.title = on ? 'Pause' : 'Play';
    button.setAttribute('aria-label', button.title);
    if (on && !document.hidden) {
      start = performance.now() - position;
      last = -Infinity;
      raf = requestAnimationFrame(loop);
    }
  }

  get('play').onclick = () => playback(!playing);
  document.addEventListener('visibilitychange', () => playback(playing));
  reduced.addEventListener('change', () => { if (reduced.matches) playback(false); });
  get('seek').oninput = (event) => {
    playback(false);
    position = event.target.valueAsNumber;
    draw();
  };
  document.querySelector('.panel').addEventListener('input', update);
  get('reset').onclick = () => {
    for (const radio of document.querySelectorAll('input[type=radio]')) {
      radio.checked = radio.defaultChecked;
    }
    get('title').value = get('title').defaultValue;
    position = 1380;
    update();
    playback(!reduced.matches);
  };

  get('copy').onclick = async () => {
    const command = get('command');
    try {
      await navigator.clipboard.writeText(command.textContent);
      get('copy').textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(command);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      get('copy').textContent = 'Copy manually';
    }
  };

  get('download').onclick = () => {
    // A title is data, including when it contains an HTML end tag. Never interpolate
    // user input into markup. Escape '<' before embedding JSON in a script element.
    const settings = JSON.stringify(design).replaceAll('<', '\\u003c');
    const html = [
      '<!doctype html><html lang="en"><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>My Court · RenderLite</title>',
      `<!--
MIT License

Copyright (c) 2026 RenderLite contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
-->`,
      '<style>body{margin:0;background:#090a0c}canvas{display:block;width:100vw;height:100vh;object-fit:contain}</style>',
      '<canvas></canvas><script>',
      createCourt.toString(),
      playCourt.toString(),
      'playCourt(' + settings + ');',
      '</script></html>',
    ].join('\n');
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const link = document.createElement('a');
    link.download = 'court.html';
    link.href = url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    get('status').textContent = 'Open court.html in Studio. Use ' + formats[design.aspect][0] + ' and 3 seconds.';
  };

  update();
  playback(!reduced.matches);
})();
