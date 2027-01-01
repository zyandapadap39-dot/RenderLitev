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
  let pending;
  const quiet = () => asleep || reduced.matches || document.hidden;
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
    if (asleep || pet.classList.contains("flung")) return;
    clearTimeout(mood);
    pet.classList.add("happy");
    mood = setTimeout(() => pet.classList.remove("happy"), 1450);
  }

  function arrange(focus) {
    if (focus) pending = focus;
    if (layout) return;
    layout = requestAnimationFrame(() => {
      layout = 0;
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
  function bounce() {
    if (!current) return;
    const rect = pet.getBoundingClientRect();
    const origin = intro.getBoundingClientRect();
    const start = { ...current, x: rect.left + rect.width/2 - origin.left,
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
    let end = across || others[0] || current;
    if (current.range) {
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
    pet.title = asleep ? "Wake Lumi" : "Tap to bounce Lumi. Hold or press Esc to pause.";
    pet.setAttribute("aria-label", asleep ? "Wake Lumi" : "Bounce Lumi");
    face.style.transform = "";
    schedule();
  }

  function bindPlay() {
    let hold, longPress = false;
    pet.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      longPress = false;
      if (flight?.playState === "running") flight.pause();
      pet.setPointerCapture(event.pointerId);
      hold = setTimeout(() => {
        longPress = true;
        setSleep(!asleep);
      }, 560);
    });
    function release() {
      clearTimeout(hold);
      if (flight?.playState === "paused") flight.play();
    }
    pet.addEventListener("lostpointercapture", release);
    pet.addEventListener("pointercancel", release);
    pet.addEventListener("pointerup", release);
    pet.addEventListener("contextmenu", event => event.preventDefault());
    pet.addEventListener("keydown", event => {
      if (event.key === "Escape" && !event.repeat) setSleep(!asleep);
    });
    pet.addEventListener("click", event => {
      if (longPress && event.detail) return;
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

    // Gaze is local to the face. Touch input is left to the page.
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
      if (reduced.matches) fly(spots[0], true);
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
