'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const icon = (el, name) => el.querySelector('use').setAttribute('href', 'icons.svg#' + name);
  const repo = 'zyandapadap39-dot/RenderLitev';
  const base = 'https://github.com/' + repo;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const nav = $('navigation'),
    menu = document.querySelector('.menu');
  function menuState(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    icon(menu, open ? 'close' : 'menu');
  }
  menu.onclick = () => menuState(!nav.classList.contains('open'));
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && nav.classList.contains('open')) menuState(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menuState(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', (e) => {
    if (nav.classList.contains('open') && !e.target.closest('.mast')) menuState(false);
  });
  const anchors = [...nav.querySelectorAll('a')];
  function updateNav() {
    const anchor = anchors.findLast(
      (a) => $(a.hash.slice(1)).getBoundingClientRect().top < innerHeight * 0.38,
    );
    const current = innerHeight + scrollY >= document.body.scrollHeight - 5 ? anchors.at(-1) : anchor;
    for (const a of anchors) {
      a.classList.toggle('active', a === current);
      if (a === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', updateNav, { passive: true });
  updateNav();

  const viewer = $('viewer'),
    player = $('player'),
    image = $('screenshot'),
    save = $('save'),
    skillDownload = $('viewer-skill'),
    source = $('source');
  function show(title, info, src, code, dl = src, poster, portrait = false, skill) {
    $('movie-name').textContent = title;
    $('info').textContent = info;
    player.hidden = !src;
    image.hidden = !!src;
    save.hidden = !src;
    source.hidden = !code;
    if (code) source.href = code;
    else source.removeAttribute('href');
    skillDownload.hidden = !skill;
    if (skill) skillDownload.href = skill.href;
    else skillDownload.removeAttribute('href');
    viewer.classList.toggle('portrait', portrait);
    if (src) {
      player.poster = poster;
      player.src = src;
      save.href = dl;
      save.download = dl.startsWith('media/')
        ? (code ? 'RenderLite-' : '') + dl.split('/').at(-1)
        : '';
    }
    viewer.showModal();
    document.dispatchEvent(new Event('viewerstate'));
    if (src) player.play().catch(() => {});
  }
  viewer.querySelector('.close').onclick = () => viewer.close();
  viewer.addEventListener('click', (e) => {
    if (e.target !== viewer) return;
    const b = viewer.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      viewer.close();
  });
  viewer.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.removeAttribute('poster');
    player.load();
    document.dispatchEvent(new Event('viewerstate'));
  });
  player.addEventListener('error', () => {
    if (viewer.open && player.hasAttribute('src'))
      $('info').textContent = 'Playback unavailable. Download the MP4 to watch it locally.';
  });
  $('watch').onclick = () =>
    show(
      'RenderLite v0.3.0',
      '10 seconds · 24 fps · Stereo',
      'media/showreel.mp4',
      base + '/blob/v0.3.0/examples/timeline.json',
      base + '/releases/download/v0.3.0/RenderLite-v0.3.0-Demo.mp4',
      'assets/showreel-cover.webp',
    );
  $('zoom').onclick = () =>
    show('RenderLite Studio', 'Timeline and export controls', null, base + '/tree/v0.3.0/studio');
  const clips = $('clips'),
    cards = [...clips.children];
  const all = $('view-all');
  for (const card of cards) {
    // Keep the skill download independent of the video link and native browser controls.
    const videoLink = card.querySelector('.clip-video') || card;
    videoLink.onclick = (e) => {
      if (e.altKey || e.shiftKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const { scene, size, fps, ref = 'v0.3.0' } = videoLink.dataset;
      const src = videoLink.getAttribute('href');
      show(
        card.querySelector('h3').textContent,
        size + ' · ' + fps + ' fps · ' + card.querySelector('.caption span').textContent,
        src,
        scene ? base + '/tree/' + ref + '/examples/' + scene : null,
        src,
        card.querySelector('img').src,
        videoLink.hasAttribute('data-portrait'),
        card.querySelector('.toon-download'),
      );
    };
  }
  const filters = $('gallery-tools');
  const choices = [...filters.querySelectorAll('a')];
  let shownCards = cards;
  function filterExamples() {
    if (location.hash && !choices.some((link) => link.hash === location.hash)) return;
    const three = location.hash === '#3d-animations';
    for (const card of cards) card.hidden = three && !card.hasAttribute('data-3d');
    shownCards = three ? cards.filter((card) => !card.hidden) : cards;
    for (const link of choices)
      link.setAttribute('aria-current', link.hash === (three ? '#3d-animations' : '#showcase'));
    clips.scrollLeft = 0;
    $('clip-status').textContent = shownCards.length + (three ? ' 3D animations' : ' scenes');
  }
  filters.hidden = false;
  filterExamples();
  window.addEventListener('hashchange', filterExamples);
  // Switching categories in place should not scroll the page away from the controls.
  for (const link of choices)
    link.onclick = (event) => {
      if (event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      filterExamples();
    };

  // Only load the silent loop while its thumbnail is visible. The full video opens on click.
  const preview = $('saturn-preview');
  const toggle = $('saturn-motion');
  let inView = false;
  let animate = !motion.matches && !navigator.connection?.saveData;
  function updatePreview() {
    const run = inView && animate && !document.hidden && !viewer.open;
    if (run) {
      if (!preview.hasAttribute('src')) preview.src = preview.closest('a').href;
      preview.play().catch((error) => {
        if (error.name === 'AbortError') return;
        animate = false;
        updatePreview();
      });
    } else {
      preview.pause();
    }
    toggle.hidden = !inView || !!preview.error;
    icon(toggle, animate ? 'pause' : 'play');
    toggle.querySelector('span').textContent = animate ? 'Pause preview' : 'Play preview';
    toggle.setAttribute('aria-label', animate ? 'Pause Saturn preview' : 'Play Saturn preview');
  }
  preview.onplaying = () => preview.classList.add('ready');
  preview.onerror = () => {
    preview.classList.remove('ready');
    toggle.hidden = true;
  };
  toggle.onclick = () => {
    animate = !animate;
    updatePreview();
  };
  motion.addEventListener('change', () => {
    animate = !motion.matches && !navigator.connection?.saveData;
    updatePreview();
  });
  document.addEventListener('visibilitychange', updatePreview);
  document.addEventListener('viewerstate', updatePreview);
  new IntersectionObserver(
    ([entry]) => {
      inView = entry.intersectionRatio >= 0.4;
      updatePreview();
    },
    { threshold: 0.4 },
  ).observe(preview);

  function slide(dir) {
    const dist = shownCards[1].offsetLeft - shownCards[0].offsetLeft;
    const max = clips.scrollWidth - clips.clientWidth;
    const dest =
      dir === 1 && clips.scrollLeft >= max - 3
        ? 0
        : dir === -1 && clips.scrollLeft < 3
          ? max
          : Math.round(clips.scrollLeft / dist + dir) * dist;
    clips.scrollTo({ left: dest, behavior: motion.matches ? 'instant' : 'smooth' });
  }
  $('next').onclick = () => slide(1);
  $('prev').onclick = () => slide(-1);
  let timer;
  clips.onscroll = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const b = clips.getBoundingClientRect();
      const visible = shownCards.filter((c) => {
        const r = c.getBoundingClientRect();
        return r.right > b.left + 20 && r.left < b.right - 20;
      });
      $('clip-status').textContent = visible.map((c) => c.querySelector('h3').textContent).join(', ');
    }, 200);
  };
  all.onclick = () => {
    const open = clips.classList.toggle('all');
    all.querySelector('span').textContent = open ? 'Show less' : 'View all';
    all.setAttribute('aria-expanded', open);
    all.setAttribute('aria-label', open ? 'Show fewer examples' : 'View all examples');
    $('prev').hidden = $('next').hidden = open;
    icon(all, open ? 'close' : 'grid');
    clips.scrollLeft = 0;
  };
  all.setAttribute('aria-label', 'View all examples');
  const prompts = {
    canvas: $('prompt')
      .textContent.trim()
      .replace(/\s+/g, ' ')
      .replace(/^\$renderlite\s+/, ''),
    three:
      'Model a miniature wind turbine with three blades in Three.js. Move the camera from a wide view to a close-up as the rotor turns. Make a six-second 16:9 loop. Render a 360p draft before exporting a 720p MP4.',
    css: 'Make a four-second HTML and CSS title sequence for a travel show called “Night Train”. Slide station names past the window, then hold the title for one second. Export a 720p MP4 at 24 fps.',
    multi:
      'Create a three-scene explainer about a bicycle drivetrain. Use a Canvas diagram, a Three.js camera move and a CSS title. Save a timeline JSON, render a 360p draft and check the frames on both sides of each cut.',
    ph: 'Gumawa ng anim na segundong vertical na animation tungkol sa pag-ikot ng dalawang gear. Gumamit ng Canvas at lagyan ng maiikling label sa Filipino. Mag-render sa 360×640 at 15 fps. I-check ang 90 frames at ibigay ang HTML at MP4.',
  };
  let agent = 'codex';
  function promptText() {
    const option = $('prompt-type').value;
    const prefix = document.createElement('strong');
    prefix.textContent = agent === 'codex' ? '$renderlite' : '/renderlite';
    $('prompt').lang = option === 'ph' ? 'fil' : 'en';
    $('prompt').replaceChildren(prefix, ' ' + prompts[option]);
  }
  $('prompt-type').onchange = promptText;
  promptText();
  for (const group of document.querySelectorAll('.switches')) {
    group.querySelectorAll('button').forEach(
      (btn) =>
        (btn.onclick = () => {
          for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', b === btn);
          if (btn.dataset.agent) {
            agent = btn.dataset.agent;
            $('install').textContent = 'npm run skill:install -- ' + agent;
            promptText();
          } else {
            $('windows').hidden = btn.dataset.install !== 'windows';
            $('terminal').hidden = !$('windows').hidden;
          }
        }),
    );
  }
  let noticeTimer;
  function notify(s) {
    $('notice').textContent = s;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => ($('notice').textContent = ''), 2400);
  }
  // The original link still works without JS, with modifiers, or on a direct retry.
  const storyZip = document.querySelector('.pinoy-download');
  const meter = storyZip?.querySelector('.zip-meter');
  if (meter && 'download' in storyZip && window.XMLHttpRequest && URL.createObjectURL) {
    storyZip.addEventListener('click', downloadStory);
  }
  function downloadStory(event) {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!meter.hidden) return;
    meter.hidden = false;
    storyZip.setAttribute('aria-busy', 'true');
    $('zip-status').textContent = $('zip-percent').textContent = 'Getting ZIP…';
    $('zip-level').setAttribute('transform', 'translate(0 53)');
    let shown = 0;
    let target = 0;
    let frame;
    let last;

    function reset() {
      meter.hidden = true;
      meter.classList.remove('ready');
      storyZip.removeAttribute('aria-busy');
      $('zip-status').textContent = '';
    }
    function retry() {
      cancelAnimationFrame(frame);
      reset();
      storyZip.removeEventListener('click', downloadStory);
      notify('Could not load the ZIP. Tap again for a direct download.');
    }
    // Ease toward received bytes only. The small ZIP often arrives in a single chunk.
    function advance(percent) {
      target = percent;
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(paint);
      }
    }
    function paint(now) {
      shown = motion.matches ? target : Math.min(target, shown + Math.max(0, now - last) / 14);
      last = now;
      $('zip-level').setAttribute('transform', 'translate(0 ' + (53 - shown * 0.6) + ')');
      $('zip-percent').textContent = Math.floor(shown) + '%';
      frame = shown < target ? requestAnimationFrame(paint) : null;
      if (shown === 100) {
        setTimeout(() => {
          $('zip-percent').textContent = 'ZIP ready';
          meter.classList.add('ready');
          setTimeout(reset, 1800);
        }, motion.matches ? 0 : 240);
      }
    }

    const request = new XMLHttpRequest();
    request.open('GET', storyZip.href);
    request.responseType = 'arraybuffer';
    request.timeout = 30000;
    request.onerror = request.onabort = request.ontimeout = retry;
    request.onprogress = ({ loaded, total, lengthComputable }) => {
      if (lengthComputable && total) advance(Math.min(99, (100 * loaded) / total));
    };
    request.onload = () => {
      if (request.status !== 200 || !request.response) return retry();
      // Reject error pages and incomplete copies of this comment-free archive.
      const zip = new DataView(request.response);
      if (
        zip.byteLength < 22 ||
        zip.getUint32(0) !== 0x504b0304 ||
        zip.getUint32(zip.byteLength - 22) !== 0x504b0506
      ) {
        return retry();
      }
      try {
        const file = document.createElement('a');
        file.download = storyZip.pathname.split('/').pop();
        file.href = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
        setTimeout(() => URL.revokeObjectURL(file.href), 30000);
        file.click();
        $('zip-status').textContent = 'ZIP ready';
        advance(100);
      } catch {
        retry();
      }
    };
    request.send();
  }
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.onclick = async () => {
      const el = $(button.dataset.copy),
        value = el.textContent;
      try {
        await navigator.clipboard.writeText(value);
        icon(button, 'check');
        setTimeout(() => icon(button, 'copy'), 1700);
        notify(el.id === 'prompt' ? 'Prompt copied' : 'Command copied');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(el);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notify('Text selected. Use Copy on your device.');
      }
    };
  }
  // Keep the verified release links and initial star count available without the GitHub API.
  fetch('https://api.github.com/repos/' + repo, { credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      const stars = data?.stargazers_count;
      if (Number.isSafeInteger(stars) && stars >= 0) {
        $('stars').textContent = new Intl.NumberFormat('en', { notation: 'compact' }).format(stars);
        document
          .querySelector('.repo')
          .setAttribute('aria-label', 'RenderLite on GitHub, ' + stars + ' stars');
      }
    })
    .catch(() => {});
})();
