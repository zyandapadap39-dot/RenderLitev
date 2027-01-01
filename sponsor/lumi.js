// Lumi is a local, decorative companion. It never activates a checkout control.
(() => {
  const find = (s) => document.querySelector(s);
  const pet = find(".lumi");
  const face = pet.querySelector(".lumi-face");
  const intro = find(".sponsor-intro");
  const plans = find(".plans");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (!pet.animate || !window.ResizeObserver || !reduced.addEventListener) return;

  let spots = [], current, flight, nextTrip, mood, gaze, layout, scrollEnd;
  let asleep = false;
  let pending, grip;
  const quiet = () => grip?.dragging || asleep || reduced.matches || document.hidden;
  const held = () => pet.matches(":focus-visible, :active") ||
    (matchMedia("(hover: hover)").matches && pet.matches(":hover"));

  // Measure only open space. Coordinates are relative to the intro, so the
  // companion scrolls with the document instead of floating over the form.
  function measure() {
    const origin = intro.getBoundingClientRect();
    const box = (selector) => {
      const b = find(selector).getBoundingClientRect();
      return { left: b.left - origin.left, top: b.top - origin.top,
        right: b.right - origin.left, bottom: b.bottom - origin.top,
        width: b.width, height: b.height };
    };
    const art = box(".emblem"), title = box("h1 span");
    const form = box(".support"), choices = box(".plans");
    const stacked = matchMedia("(max-width: 840px)").matches;
    const right = origin.width, top = stacked ? box(".support-intro").top : origin.height;
    const minX = title.right + 6;
    const size = Math.min(stacked ? 78 : 100, top * .62, (right - minX) * .49);
    // Leave space for the corners of the rotating sprite in the side gutters.
    const edge = Math.min(100, origin.left - 24, origin.left * .72);
    const amountSelector = find("#once").hidden ? "#monthly" : "#once";
    const list = [];
    const tier = box(amountSelector + " input:checked + span");
    function add(name, x, y, s, lane, range) {
      if (s >= 35) list.push({name, x, y, s, lane, range});
    }
    add("home", right - size * .52, top * .58, size, "sky");
    const wing = Math.max(minX + size * .51, art.left - size * .27);
    if (stacked || edge < 58) add("wing", wing, top * .37, size * .91, "sky");

    if (!stacked && edge >= 58) {
      const pad = Math.min(120, origin.left / 2);
      const left = -pad;
      add("summary", right + pad, form.top + 66, edge * .91, "east");
      add("side", right + pad, form.top + Math.min(292, form.height * .65), edge, "east");
      add("amount", left, tier.top + tier.height / 2, edge, "west");
      const method = box("#methods");
      if (method.height) add("method", left, method.bottom - 30, edge * .9, "west");
    } else {
      // On phones, dock in the gap beside a legend, never inside a choice.
      for (const [name, selector] of [["amount", amountSelector], ["method", "#methods"]]) {
        const legend = box(selector + " legend");
        const row = box(selector + " .options");
        const aboveMethod = find("#billing-example").hidden ? "#once" : "#billing-example";
        const prev = box(name === "amount" ? "#frequency" : aboveMethod);
        const d = Math.min(44, row.top - prev.bottom - 10);
        if (legend.height && row.right - legend.right > d + 16) {
          const start = legend.right + d * .75, end = row.right - d * .62;
          const fraction = name === "amount" ? (tier.left + tier.width / 2) / row.right : 1;
          add(name, start + (end - start) * fraction, (row.top + prev.bottom) / 2, d, name, [start, end]);
        }
      }
      const save = box("#save"), panel = box("#gcash");
      if (stacked && save.height && panel.right - save.right > 49) {
        add("save", (save.right + panel.right) / 2, save.top + save.height / 2, 39, "save");
      }
    }
    const gap = form.bottom - choices.bottom;
    if (!stacked && gap > 152) {
      const y = choices.bottom + Math.min(91, gap / 2);
      add("wave", tier.left + tier.width / 2, y, 88, "below");
      add("roam", choices.width * (tier.left > choices.width / 2 ? .22 : .8), y + 22, 80, "below");
    }
    const thanks = box(".thanks");
    const near = Math.min(box(".thanks > span").left, box(".thanks a").left);
    if (near > 61) add("thanks", near - 37, thanks.top + thanks.height/2, 47, "thanks");
    if (!stacked && edge >= 58) add("wing", wing, top * .37, size * .91, "sky");
    return list;
  }

  function visible(p) {
    const y = intro.getBoundingClientRect().top + p.y;
    return y > find(".mast").offsetHeight + p.s/2 && y < innerHeight - p.s/2;
  }
  const pose = ({x,y,s}, scale = 1, tilt = 0) =>
    `translate3d(${x}px,${y}px,0) rotate(${tilt}deg) scale(${s * scale / 100}) translate(-50%,-50%)`;

  function stopFlight() {
    if (flight) {
      flight.onfinish = null;
      flight.cancel();
    }
    pet.classList.remove("greeting", "flung");
  }

  function fly(to, instant = false) {
    const from = current;
    const busy = flight?.playState === "running";
    stopFlight();
    current = to;
    pet.hidden = !to;
    if (!to) return;
    pet.style.transform = pose(to);
    if (instant || quiet() || !visible(to)) return;
    const keys = [], direction = !from || from.x < to.x ? 1 : -1;
    let duration = 630;
    if (from && visible(from) && !busy &&
        (from.name !== to.name || from.x !== to.x || from.y !== to.y)) {
      if (from.lane === to.lane || (from.name === "home" && to.lane === "east")) {
        // A curved bank into the margin keeps the entire QR panel clear.
        const turn = from.lane !== to.lane;
        const mid = { x: turn ? to.x : (from.x+to.x)/2,
          y: turn ? from.y : (from.y+to.y)/2 - (from.lane === "sky" ? from.s * .26 : from.lane === "amount" ? 0 : 11),
          s: Math.min(from.s, to.s) * .92 };
        duration = turn ? 1450 : 1200;
        keys.push({transform:pose(from)}, {transform:pose(mid,1,direction*13), offset:.44});
      } else {
        // When interactive elements separate two perches, tuck away and
        // pop back into view instead of flying over the controls.
        duration = 780;
        keys.push({transform:pose(from)}, {transform:pose(from,0,-20), offset:.32},
          {transform:pose(to,0,18), offset:.33});
      }
    } else if (!from || busy || !visible(from)) {
      keys.push({transform:pose(to,.08,-18)});
    }
    keys.push({transform:pose(to,1.055,-5*direction), offset:.78}, {transform:pose(to)});
    flight = pet.animate(keys, { duration, easing:"cubic-bezier(.36,.04,.18,1)" });
  }

  function schedule(ms = 4900) {
    clearTimeout(nextTrip);
    if (quiet()) return;
    nextTrip = setTimeout(() => {
      if (!held() && spots.length) {
        const start = spots.indexOf(current) + 1;
        const next = [...spots.slice(start), ...spots.slice(0,start)]
          .find(p => p !== current && visible(p));
        if (next) fly(next);
      }
      schedule();
    }, ms);
  }

  function smile() {
    if (asleep || grip?.dragging || pet.classList.contains("flung")) return;
    clearTimeout(mood);
    pet.classList.add("happy");
    mood = setTimeout(() => pet.classList.remove("happy"), 1450);
  }

  function arrange(focus) {
    if (focus) pending = focus;
    if (layout) return;
    layout = requestAnimationFrame(() => {
      layout = 0;
      if (grip?.dragging) return;
      spots = measure();
      const requested = pending;
      pending = null;
      const here = spots.find(p => p.name === current?.name);
      const first = spots.find(visible) || spots[0];
      const named = name => spots.find(p => p.name === name && visible(p));
      const target = !quiet() && requested &&
        ((requested === "amount" && named("wave")) || named(requested));
      if (!current) fly(first);
      else if (target) {
        // An old perch may have become a button after a layout change.
        if (!here || here.y !== current.y) current = null;
        fly(target);
        if (target.name === "wave") {
          pet.classList.toggle("greet-left", target.x > plans.clientWidth / 2);
          flight.onfinish = () => {
            if (current?.name === "wave" && !quiet()) pet.classList.add("greeting");
          };
        }
      } else if (!here || here.x !== current.x || here.y !== current.y || here.s !== current.s) {
        fly(here || first, true);
      } else current = here;
    });
  }

  // A tap sends Lumi across an open strip of the page. A short wind-up,
  // one tumbling arc and two smaller hops give the landing some weight.
  function bounce(drop) {
    if (!current || grip?.dragging) return;
    boing();
    const rect = pet.getBoundingClientRect();
    const origin = intro.getBoundingClientRect();
    const start = drop?.start || { ...current, x: rect.left + rect.width/2 - origin.left,
      y: rect.top + rect.height/2 - origin.top };
    const moving = flight?.playState === "running";
    const firstPose = getComputedStyle(pet).transform;
    stopFlight();
    clearTimeout(mood);
    pet.classList.remove("happy");
    pet.classList.add("flung");
    face.style.transform = "";
    schedule();
    if (quiet()) {
      mood = setTimeout(() => {
        pet.classList.remove("flung");
        smile();
      }, 420);
      return;
    }

    const others = spots.filter(p => p.name !== current.name && visible(p));
    const across = others.find(p => p.lane === current.lane);
    let end = drop?.end || across || others[0] || current;
    if (!drop && current.range) {
      const [a, b] = current.range;
      end = { ...current, x: start.x > (a + b) / 2 ? a : b };
    }
    // Never sweep across the QR, text or a button between disconnected spaces.
    const jumpCut = end.lane !== start.lane || moving;
    const direction = Math.sign(end.x - start.x || end.y - start.y) || 1;
    const narrow = p => ["amount", "method", "save", "thanks"].includes(p.lane);
    const spin = direction * 360;
    const top = find(".mast").getBoundingClientRect().bottom - origin.top;
    const formEdge = plans.getBoundingClientRect().bottom - origin.top;
    function rise(p, distance) {
      const limit = p.lane === "below" ? Math.max(formEdge, top) : top;
      return Math.max(0, Math.min(distance, p.y - limit - p.s * .55 - 2));
    }
    const hop = narrow(end) ? 3 : rise(end, end.s * .27);
    const keys = [{ transform: firstPose, offset: 0 }];
    function key(offset, at, angle, sx, sy, easing = "linear") {
      const scale = at.s / 100;
      keys.push({ offset, easing, transform:
        `translate3d(${at.x}px,${at.y}px,0) rotate(${angle}deg) scale(${scale*sx},${scale*sy}) translate(-50%,-50%)` });
    }
    const up = "cubic-bezier(.16,.72,.39,1)";
    const down = "cubic-bezier(.58,0,.9,.53)";
    key(.065, start, -direction * 9, 1.13, .68, up);
    if (jumpCut) {
      // Tuck out and spring back in when the two spots have controls between them.
      key(.25, { ...start, y: start.y - (narrow(start) ? 14 : rise(start, 66)) }, spin * .45, 0, 0);
      key(.26, { ...end, y: end.y - hop * 2 }, spin * .45, 0, 0, up);
      key(.43, { ...end, y: end.y - hop * 1.7 }, spin * .78, .88, 1, down);
    } else {
      // Sample a parabola so horizontal speed stays steady through the apex.
      const lift = narrow(end) ? 4 : Math.min(89,
        rise({ ...start, y: (start.y + end.y)/2 }, start.s * .9));
      for (let i = 1; i <= 16; i++) {
        const t = i / 17, arc = 4*t*(1-t);
        const at = { x: start.x + (end.x - start.x) * t,
          y: start.y + (end.y - start.y) * t - lift * arc,
          s: start.s + (end.s - start.s) * t };
        const size = 1 - .19 * arc;
        key(.065 + .52*t, at, spin*t, size, size + .095*(1-arc));
      }
    }
    key(.585, end, spin + direction*7, 1.18, .67, up);
    key(.72, { ...end, y: end.y - hop }, spin - direction*12, .92, 1.08, down);
    key(.82, end, spin + direction*5, 1.09, .87, up);
    key(.90, { ...end, y: end.y - hop*.32 }, spin - direction*4, .98, 1.03, down);
    key(1, end, spin, 1, 1);
    current = end;
    pet.style.transform = pose(end);
    flight = pet.animate(keys, { duration: 880 });
    flight.onfinish = () => {
      pet.classList.remove("flung");
      smile();
    };
  }

  function setSleep(value) {
    asleep = value;
    stopFlight();
    clearTimeout(mood);
    pet.classList.remove("happy");
    pet.classList.toggle("asleep", asleep);
    pet.title = asleep ? "Wake Lumi" : "Tap to bounce or drag Lumi. Hold or press Esc to pause.";
    pet.setAttribute("aria-label", asleep ? "Wake Lumi" : "Bounce Lumi");
    face.style.transform = "";
    schedule();
  }

  // A single short sample includes a softer echo for each landing. Replay
  // from the start rather than stacking sounds when tapped in quick succession.
  const spring = new Audio("lumi-boing.mp3");
  spring.preload = "auto";
  function boing() {
    if (document.hidden) return;
    try {
      spring.currentTime = 0;
      spring.play().catch(() => {});
    } catch {
      // Sound may be disabled. The animation can still run.
    }
  }

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  // Swing about the pinched hood. Horizontal movement gives Lumi a kick,
  // then gravity and damping bring the body back under the pointer.
  function swing(now, final = false) {
    const g = grip;
    if (!g?.dragging) return;
    const dt = clamp((now - g.time) / 1000, .001, .034);
    g.time = now;
    g.speed += (g.x - g.lastX) * 2.3 - (68 * g.angle + 8.6 * g.speed) * dt;
    g.speed = clamp(g.speed, -370, 370);
    g.angle = reduced.matches ? 0 : clamp(g.angle + g.speed * dt, -40, 40);
    g.lastX = g.x;
    const side = Math.sin(g.angle * Math.PI / 180) * g.size;
    // Leave room for the swinging feet and the squash on release.
    const pad = .65 * g.size + 2;
    const x = clamp(g.x, pad + Math.max(0, side * 1.2),
      document.documentElement.clientWidth - pad + Math.min(0, side * 1.2));
    const y = clamp(g.y, 4, innerHeight - g.size * 1.68 - 4);
    pet.style.transform = `translate3d(${x}px,${y}px,0) rotate(${g.angle}deg) scale(${g.size/100}) translate(-50%,17%)`;
    if (!final && Math.abs(g.angle) + Math.abs(g.speed) > .05) {
      g.frame = requestAnimationFrame(swing);
    } else {
      g.frame = 0;
    }
  }

  function bindPlay() {
    let skipClick = false;
    pet.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || grip) return;
      skipClick = false;
      if (flight?.playState === "running") flight.pause();
      pet.setPointerCapture(event.pointerId);
      const x = event.clientX, y = event.clientY;
      grip = { id: event.pointerId, x, y, lastX: x, angle: 0, speed: 0, dragging: false };
      grip.hold = setTimeout(() => {
        skipClick = true;
        setSleep(!asleep);
      }, 560);
    });

    pet.addEventListener("pointermove", event => {
      const g = grip;
      if (!g || event.pointerId !== g.id) return;
      if (!g.dragging) {
        if (Math.hypot(event.clientX - g.x, event.clientY - g.y) < 8) return;
        clearTimeout(g.hold);
        clearTimeout(nextTrip);
        clearTimeout(scrollEnd);
        skipClick = true;
        g.dragging = true;
        setSleep(false);
        g.size = clamp(current.s, innerWidth < 600 ? 72 : 82, 100);
        g.time = performance.now() - 16;
        pet.classList.add("carrying");
      }
      g.x = event.clientX;
      g.y = event.clientY;
      if (!g.frame) g.frame = requestAnimationFrame(swing);
    });

    function release(event) {
      const g = grip;
      if (!g || (event.pointerId != null && event.pointerId !== g.id)) return;
      clearTimeout(g.hold);
      cancelAnimationFrame(g.frame);
      // A quick flick can end before the next animation frame.
      if (g.dragging && event.type === "pointerup") {
        g.x = event.clientX;
        g.y = event.clientY;
        swing(performance.now(), true);
      }
      grip = null;
      if (!g.dragging) {
        if (flight?.playState === "paused") flight.play();
        return;
      }
      const rect = pet.getBoundingClientRect();
      const origin = intro.getBoundingClientRect();
      const start = {x: rect.left + rect.width/2 - origin.left,
        y: rect.top + rect.height/2 - origin.top, s: g.size, lane: "held"};
      pet.classList.remove("carrying");
      // Release to a nearby open spot, never onto a payment control or QR.
      spots = measure();
      const nearest = spots.filter(visible).sort((a,b) =>
        Math.hypot(a.x - start.x, a.y - start.y) - Math.hypot(b.x - start.x, b.y - start.y)
      )[0] || spots[0];
      if (event.type !== "pointerup" || reduced.matches || !nearest) {
        fly(nearest, true);
        schedule();
        if (event.type === "pointerup") { boing(); smile(); }
        return;
      }
      pet.style.transform = pose(start, 1, g.angle);
      bounce({ start, end: nearest });
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      pet.addEventListener(type, release);
    }
    window.addEventListener("blur", release);
    pet.addEventListener("contextmenu", event => event.preventDefault());
    window.addEventListener("keydown", event => {
      if (event.key !== "Escape" || event.repeat) return;
      if (grip) release(event);
      else if (event.target === pet) setSleep(!asleep);
    });
    pet.addEventListener("click", event => {
      if (skipClick && event.detail) return;
      if (asleep) setSleep(false);
      bounce();
    });
  }

  function init() {
    const resize = new ResizeObserver(() => arrange());
    for (const node of [intro, plans, find(".support")]) resize.observe(node);
    window.addEventListener("resize", () => arrange());
    window.addEventListener("scroll", () => {
      clearTimeout(scrollEnd);
      scrollEnd = setTimeout(() => {
        if (current && !quiet() && !held() && !visible(current)) {
          const next = spots.find(visible);
          if (next) { fly(next); schedule(); }
        }
      }, 180);
    }, {passive:true});

    // Gaze is local to the face and independent of touch dragging.
    document.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse" || quiet() || pet.classList.contains("flung") || gaze) return;
      gaze = requestAnimationFrame(() => {
        gaze = 0;
        const r = pet.getBoundingClientRect();
        const x = e.clientX - r.left - r.width/2;
        const y = e.clientY - r.top - r.height/2;
        const distance = Math.max(80, Math.hypot(x,y));
        face.style.transform = `translate(${4*x/distance}px, ${2.7*y/distance}px)`;
      });
    }, {passive:true});
    document.documentElement.addEventListener("pointerleave", () => face.style.transform = "");
    plans.addEventListener("change", e => {
      if (quiet()) return;
      const name = e.target.name;
      arrange((name === "once" || name === "monthly") ? "amount" : name === "method" ? "method" : "home");
      smile();
      schedule(5400);
    });
    pet.addEventListener("pointerenter", smile);
    bindPlay();
    reduced.addEventListener("change", () => {
      stopFlight();
      face.style.transform = "";
      if (reduced.matches && !grip?.dragging) fly(spots[0], true);
      schedule();
    });
    document.addEventListener("visibilitychange", () => schedule());
    arrange();
    schedule(3300);
  }
  const image = pet.querySelector("img");
  if (image.naturalWidth) init();
  else image.addEventListener("load", init, {once:true});
})();
