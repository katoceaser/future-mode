// Choreography for the Seam: entry, the wait, the page at rest, and the return.
(function () {
  const FM = window.FM;
  const gsap = window.gsap;
  const $ = id => document.getElementById(id);
  const viewport = $('viewport'), presentEl = $('present'), futureEl = $('future');
  const plate = $('plate'), plateLabel = $('plate-label'), plateDate = $('plate-date'), plateStatus = $('plate-status'), statusText = $('plate-status-text');
  const dock = $('dock'), sheet = $('sheet'), toggle = $('fm-toggle'), coach = $('coach'), protoPanel = $('proto-panel'), announcer = $('announcer'), yearmark = $('yearmark');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const params = new URLSearchParams(location.search);
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } }
  };

  let motion = params.has('motion') ? params.get('motion') !== 'off' : store.get('fm-seam-motion') !== 'off';
  let dark = params.has('theme') ? params.get('theme') === 'dark' : store.get('fm-seam-theme') === 'dark';
  let slow = params.get('slow') === '1';
  let state = 'present';   // present | entering | holding | future | returning
  let token = 0;           // bumped whenever a crossing is superseded
  let timeline = null;
  let job = null;
  let holdTimer = 0, breath = null, plateFade = null, tailAbort = null;
  let fallback = false;    // no snapshot available: the walls are drawn without the page on them
  let lastPageFocus = null;
  let direction = 1;       // 1 flying forward, -1 flying back
  const isStill = () => !motion || reduced.matches;

  // Same local calendar date two years ahead, clamped on leap days.
  const today = new Date();
  const dates = [0, 1, 2].map(years => {
    const date = new Date(today), month = date.getMonth();
    date.setFullYear(date.getFullYear() + years);
    if (date.getMonth() !== month) date.setDate(0);
    return date;
  });
  const shortDate = new Intl.DateTimeFormat(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
  const longDate = new Intl.DateTimeFormat(undefined, {month: 'long', day: 'numeric', year: 'numeric'});
  const yearOf = date => shortDate.formatToParts(date).find(part => part.type === 'year').value;

  // The corridor is DEPTH half page-widths long. The year gate stands halfway down it.
  const DEPTH = 6;
  const seam = FM.createSeam($('seam'), presentEl);
  const U = seam.U;
  const travel = {index: 0};
  const resetU = () => Object.assign(U, {line0: 0, line1: 0, z: 0, open: 0, cam: 0, fov: 1, blur: 0, pulse: 0, shade: 0, snap: 0, flash: 0, energy: 0, lean: 0, dim: 1, rest: 0});
  const announce = text => { announcer.textContent = ''; requestAnimationFrame(() => { announcer.textContent = text; }); };
  const timeout = ms => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
  const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  // These three mirror the shader so the live future page and the year mark stay registered with it.
  const fov = () => U.cam < 1 ? Math.min(U.fov, 1 / Math.max(1 - U.cam, 0.001)) : U.fov;
  const farScale = () => 1 / (Math.max(1 + U.z - U.cam, 0.001) * fov());
  const gateScale = () => { const ahead = 1 + 0.5 * U.z - U.cam; return U.z > 1 && ahead > 0.02 ? (1 - 0.5 * (1 - U.open)) / (ahead * fov()) : 0; };

  // ---- Pages -------------------------------------------------------------
  const pageStyle = document.createElement('style');
  pageStyle.textContent = FM.pageCSS;
  document.head.append(pageStyle);
  presentEl.innerHTML = FM.renderPage({dark});
  presentEl.addEventListener('focusin', event => { lastPageFocus = event.target; });

  function renderFuture() {
    futureEl.innerHTML = FM.renderPage({future: true, dark});
    FM.initFuture(futureEl, isStill);
    FM.setScenario($('scenario').value);
  }
  function applyTheme() {
    document.documentElement.dataset.pageTheme = dark ? 'dark' : 'light';
    document.querySelectorAll('.gh').forEach(root => root.classList.toggle('dark', dark));
    seam.setDark(dark);
    store.set('fm-seam-theme', dark ? 'dark' : 'light');
    syncProto();
  }

  // ---- Date plate --------------------------------------------------------
  function buildPlate() {
    plateDate.innerHTML = '';
    for (const part of shortDate.formatToParts(dates[0])) {
      const span = document.createElement('span');
      if (part.type === 'year') {
        span.className = 'roll';
        const column = document.createElement('span');
        column.className = 'roll-col';
        dates.forEach(date => { const year = document.createElement('span'); year.textContent = yearOf(date); column.append(year); });
        span.append(column);
      } else {
        span.dataset.part = part.type;
        span.textContent = part.value;
      }
      plateDate.append(span);
    }
    $('ruler-ticks').innerHTML = Array.from({length: 25}, (_, i) => `<i${i % 12 === 0 ? ' class="year"' : ''}></i>`).join('');
    $('ruler-years').innerHTML = dates.map(date => `<span>${yearOf(date)}</span>`).join('');
    yearmark.textContent = yearOf(dates[1]);
    $('dock-date').textContent = shortDate.format(dates[2]);
    $('dock-date').dateTime = dates[2].toISOString().slice(0, 10);
    $('sheet-date').textContent = longDate.format(dates[2]);
    $('sheet-captured').textContent = longDate.format(new Date(FM.data.capturedAt + 'T12:00:00'));
  }
  // Each year boundary is a beat: the digits roll and a pulse of light goes out.
  function showYear(index, animate) {
    if (index === travel.index && animate) return;
    travel.index = index;
    for (const part of shortDate.formatToParts(dates[index])) {
      if (part.type === 'month' || part.type === 'day') plateDate.querySelector(`[data-part="${part.type}"]`).textContent = part.value;
    }
    const column = plateDate.querySelector('.roll-col');
    gsap.killTweensOf(column);
    if (animate) gsap.to(column, {yPercent: -100 / 3 * index, duration: 0.3, ease: 'back.out(2.2)'});
    else gsap.set(column, {yPercent: -100 / 3 * index});
    [...$('ruler-years').children].forEach((label, i) => label.classList.toggle('on', i === index));
    if (!animate) return;
    U.pulse = 1;
    gsap.to(U, {pulse: 0, duration: 0.6, ease: 'power2.out', overwrite: 'auto'});
    gsap.fromTo(plate, {scale: 1.05}, {scale: 1, duration: 0.4, ease: 'power2.out', overwrite: 'auto'});
  }
  function setRuler(progress) { gsap.set($('ruler-fill'), {scaleX: Math.min(Math.max(progress, 0), 1)}); }
  function showPlate(label) {
    plateFade?.kill();
    gsap.killTweensOf(plate);
    plateLabel.textContent = label;
    plate.hidden = false;
    gsap.fromTo(plate, {autoAlpha: 0, x: 0, y: 10, scale: 0.96}, {autoAlpha: 1, y: 0, scale: 1, duration: 0.36, ease: 'power2.out'});
  }
  function hidePlate() {
    plateFade?.kill();
    gsap.killTweensOf(plate);
    plate.hidden = true;
    plate.classList.remove('holding');
    plateStatus.hidden = true;
    gsap.set(plate, {clearProps: 'all'});
  }
  // The plate travels to the dock's date and becomes it.
  function dockPlate() {
    dock.hidden = false;
    gsap.killTweensOf(dock);
    gsap.fromTo(dock, {autoAlpha: 0, y: 14}, {autoAlpha: 1, y: 0, duration: 0.42, ease: 'power2.out', delay: 0.16});
    if (plate.hidden) return;
    const from = plate.getBoundingClientRect(), to = $('dock-date').getBoundingClientRect();
    gsap.killTweensOf(plate);
    gsap.to(plate, {
      x: to.left + to.width / 2 - (from.left + from.width / 2), y: to.top + to.height / 2 - (from.top + from.height / 2),
      scale: 0.3, autoAlpha: 0, duration: 0.5, ease: 'power3.in', delay: 0.12, onComplete: hidePlate
    });
  }
  function undockPlate(label) {
    const to = $('dock-date').getBoundingClientRect();
    plateLabel.textContent = label;
    plate.hidden = false;
    gsap.set(plate, {clearProps: 'all'});
    const from = plate.getBoundingClientRect();
    gsap.fromTo(plate, {x: to.left + to.width / 2 - (from.left + from.width / 2), y: to.top + to.height / 2 - (from.top + from.height / 2), scale: 0.3, autoAlpha: 0},
      {x: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.3, ease: 'power3.out'});
    gsap.to(dock, {autoAlpha: 0, y: 10, duration: 0.2, ease: 'power2.in', onComplete() { dock.hidden = true; }});
  }

  // ---- Per-frame work during a flight -------------------------------------
  // Keeps the live future page, the motion blur, the year mark and the date in step
  // with the camera, whichever way it is moving.
  let lastCam = 0, lastFrame = 0;
  seam.onFrame = now => {
    if (state !== 'entering' && state !== 'returning') return;
    if (!gsap.globalTimeline.paused()) {
      const speed = Math.abs(U.cam - lastCam) / Math.max((now - lastFrame) / 1000, 0.001);
      U.blur += (Math.min(0.17, speed * 0.05 / DEPTH) - U.blur) * 0.45;
    }
    lastCam = U.cam;
    lastFrame = now;
    if (!futureEl.hidden) futureEl.style.transform = `scale(${farScale().toFixed(5)})`;

    const gate = gateScale();
    yearmark.style.opacity = (smooth(0.1, 0.3, gate) * (1 - smooth(0.8, 1.3, gate))).toFixed(3);
    yearmark.style.transform = `translate(-50%,-50%) scale(${(gate * 1.5).toFixed(4)})`;

    const progress = U.cam / DEPTH;
    setRuler(progress);
    // 2027 as its gate passes the frame; 2028 on arrival. The reverse on the way back.
    const gateAt = (0.5 * DEPTH + 1 - 1 / fov()) / DEPTH;
    if (U.z < DEPTH * 0.9 && direction > 0) return;
    const index = direction > 0 ? (progress >= 0.985 ? 2 : progress >= gateAt ? 1 : 0) : (progress <= 0.02 ? 0 : progress <= gateAt ? 1 : 2);
    if (index !== travel.index && plateStatus.hidden) showYear(index, true);
  };
  function resetFlightMarks() {
    yearmark.style.opacity = '0';
    U.blur = 0;
    lastCam = U.cam;
    lastFrame = performance.now();
  }
  // Put the live future page under the canvas, registered to the far end of the corridor.
  // Done while the canvas is opaque and nothing is moving fast, so its layout cost is not felt.
  function stageFuture() {
    futureEl.style.transformOrigin = `${presentEl.clientWidth / 2}px ${presentEl.clientHeight / 2}px`;
    viewport.style.setProperty('--gutter', (presentEl.offsetWidth - presentEl.clientWidth) + 'px');
    viewport.style.setProperty('--gutter-color', getComputedStyle(presentEl.firstElementChild).backgroundColor);
    viewport.classList.add('crossing');
    if (!futureEl.hidden) return;
    futureEl.hidden = false;
    futureEl.scrollTop = presentEl.scrollTop;
    futureEl.style.transform = `scale(${farScale().toFixed(5)})`;
  }
  function releaseFuture() {
    viewport.classList.remove('crossing');
    gsap.set(futureEl, {clearProps: 'transform,transformOrigin'});
  }

  // ---- Projection job (scripted here; the extension reads real job states) --
  function prepareFuture() {
    const stages = slow
      ? [[0, 'Reading this page'], [900, 'Retrieving public evidence'], [2600, 'Drafting the 2028 page with your local model']]
      : [[0, 'Reading this page']];
    const prepared = {ready: !slow, started: performance.now(), timer: 0};
    prepared.promise = slow
      ? new Promise(resolve => { prepared.timer = setTimeout(() => { prepared.ready = true; resolve(); }, 5200); })
      : Promise.resolve();
    prepared.stageAt = elapsed => stages.reduce((name, [at, label]) => elapsed >= at ? label : name, stages[0][1]);
    prepared.cancel = () => clearTimeout(prepared.timer);
    return prepared;
  }
  // We do not leave until the destination is ready: the seam stays shut and breathes.
  function beginHold(animated) {
    state = 'holding';
    plateStatus.hidden = false;
    plate.classList.add('holding');
    const update = () => {
      const elapsed = performance.now() - job.started;
      statusText.textContent = job.stageAt(elapsed) + ' · ' + Math.floor(elapsed / 1000) + 's';
    };
    update();
    holdTimer = setInterval(update, 250);
    announce('Preparing the ' + yearOf(dates[2]) + ' page. ' + job.stageAt(performance.now() - job.started) + '.');
    if (!animated) return;
    breath = gsap.timeline({repeat: -1, yoyo: true, delay: 0.3})
      .fromTo(U, {z: 0.09, pulse: 0.05}, {z: 0.14, pulse: 0.55, duration: 1.2, ease: 'sine.inOut'});
  }
  function endHold() {
    clearInterval(holdTimer);
    if (breath) {
      breath.kill();
      breath = null;
      gsap.to(U, {pulse: 0, duration: 0.3, ease: 'power2.out', overwrite: 'auto'});
    }
    plateStatus.hidden = true;
    plate.classList.remove('holding');
  }

  // ---- Shared pieces -------------------------------------------------------
  function setToggle(on) {
    toggle.setAttribute('aria-checked', String(on));
    toggle.classList.remove('invite');
    coach.hidden = true;
  }
  function killMotion() {
    timeline?.kill();
    timeline = null;
    tailAbort?.abort();
    gsap.killTweensOf(U);
    gsap.killTweensOf(futureEl);
  }
  function restoreFocus() {
    if (lastPageFocus && presentEl.contains(lastPageFocus)) lastPageFocus.focus({preventScroll: true});
  }
  function closeSheet() {
    sheet.hidden = true;
    $('dock-about').setAttribute('aria-expanded', 'false');
  }
  async function takeSnapshot() {
    if (!seam.available) return false;
    try {
      const shot = await Promise.race([FM.snapshot(presentEl, FM.pageCSS), timeout(1500)]);
      return seam.setTexture(shot);
    } catch (error) {
      console.warn('Snapshot unavailable, flying without the page on the walls:', error.message);
      return false;
    }
  }

  // ---- Entry ---------------------------------------------------------------
  // The idle warm-up shows these for a few frames at 1% opacity. Pressing the toggle ends it at once.
  const warmed = [futureEl, plate, dock];
  let warming = false;
  function endWarm() {
    if (!warming) return;
    warming = false;
    yearmark.style.cssText = '';
    for (const el of warmed) { el.hidden = true; el.style.opacity = ''; el.style.pointerEvents = ''; }
  }

  async function enter() {
    if (state !== 'present') return;
    const run = ++token;
    endWarm();
    killMotion();
    hidePlate();
    state = 'entering';
    direction = 1;
    setToggle(true);
    protoPanel.hidden = true;
    presentEl.inert = true;
    renderFuture();
    job = prepareFuture();
    buildPlate();
    showYear(0, false);
    setRuler(0);

    if (isStill()) {
      if (!job.ready) {
        // Motion is off: a still plate with the same honest status, then a plain swap.
        plateLabel.textContent = 'Future Mode';
        plate.hidden = false;
        beginHold(false);
        await job.promise;
        if (run !== token) return;
        endHold();
      }
      arriveStill();
      return;
    }

    resetU();
    resetFlightMarks();
    seam.setDark(dark);
    seam.setStill(false);
    seam.start();
    // What you notice first: a hairline of light drawing itself down the page you are on.
    // It starts once the snapshot is in and the future page is laid out beneath it, so
    // that work never lands in the middle of the line. It never waits longer than 180 ms.
    let lineStarted = false;
    const startLine = () => {
      if (lineStarted || run !== token) return;
      lineStarted = true;
      gsap.to(U, {line1: 1, duration: 0.42, ease: 'power2.out'});
    };
    const lineTimer = setTimeout(startLine, 180);
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    fallback = !(await takeSnapshot());
    if (run === token && !fallback) {
      U.snap = 1;
      stageFuture();
      await frame();
      await frame();
    }
    clearTimeout(lineTimer);
    if (run !== token) return;
    U.snap = 1;
    startLine();

    // The page creases along the seam and the camera starts a slow push in.
    timeline = gsap.timeline();
    timeline.to(U, {z: 0.09, shade: 1, duration: 0.7, ease: 'power2.inOut'}, 0)
      .to(U, {cam: 0.03, duration: 0.7, ease: 'sine.inOut'}, 0)
      .call(() => showPlate('Future Mode'), null, 0.08);
    await timeline;
    if (run !== token) return;
    if (!job.ready) {
      beginHold(true);
      await job.promise;
      if (run !== token) return;
      endHold();
      state = 'entering';
    }
    launch(run);
  }

  // The page folds back into a corridor, the seam opens far ahead, and we fly to it.
  function launch(run) {
    resetFlightMarks();
    viewport.style.setProperty('--gutter-color', '#05070d');
    timeline = gsap.timeline();
    timeline.to(U, {z: DEPTH, duration: 0.6, ease: 'power3.in'}, 0)
      .to(U, {fov: 1.32, duration: 0.55, ease: 'power2.inOut'}, 0.15)
      .call(() => { stageFuture(); viewport.style.setProperty('--gutter-color', '#05070d'); U.flash = 1; }, null, 0.3)
      .to(U, {open: 1, duration: 0.5, ease: 'power2.out'}, 0.32)
      // Speed ramp: build to full speed at the 2027 gate, then brake into 2028.
      .to(U, {cam: DEPTH * 0.5, duration: 0.55, ease: 'power2.in'}, 0.28)
      .to(U, {cam: DEPTH + 0.024, duration: 0.77, ease: 'power3.out'}, 0.83)
      .to(U, {flash: 0, duration: 0.75, ease: 'power2.out'}, 0.75)
      .to(U, {fov: 1, duration: 0.58, ease: 'power2.inOut'}, 1.0)
      // The camera overshoots by a hair and settles: that is the landing.
      .to(U, {cam: DEPTH, duration: 0.28, ease: 'sine.inOut'}, 1.6)
      .call(() => landed(run), null, 1.88);
  }

  function landed(run) {
    if (run !== token) return;
    const pulse = U.pulse;
    seam.dropTexture();
    releaseFuture();
    presentEl.style.visibility = 'hidden';
    state = 'future';
    // The far frame we flew to becomes the two lips at the edges, and its light settles.
    resetU();
    Object.assign(U, {rest: 1, line1: 1, energy: 1, pulse});
    gsap.to(U, {energy: 0, duration: 2.8, ease: 'power2.out'});
    yearmark.style.opacity = '0';
    setRuler(1);
    showYear(2, plate.hidden ? false : travel.index !== 2);
    dockPlate();
    $('fx-main').focus({preventScroll: true});
    announce('Future Mode. Simulated ' + longDate.format(dates[2]) + '. Press Escape to return to the present.');
  }

  function arriveStill() {
    killMotion();
    hidePlate();
    yearmark.style.opacity = '0';
    futureEl.hidden = false;
    releaseFuture();
    futureEl.scrollTop = presentEl.scrollTop;
    presentEl.style.visibility = 'hidden';
    presentEl.inert = true;
    dock.hidden = false;
    gsap.set(dock, {clearProps: 'all'});
    state = 'future';
    restLines();
    $('fx-main').focus({preventScroll: true});
    announce('Future Mode. Simulated ' + longDate.format(dates[2]) + '. Press Escape to return to the present.');
  }

  // The two lips at the viewport edges: living when motion is on, still and dimmer when it is off.
  function restLines() {
    gsap.killTweensOf(U);
    resetU();
    U.rest = 1;
    U.line1 = 1;
    seam.setDark(dark);
    seam.dropTexture();
    if (isStill()) {
      U.dim = 0.6;
      seam.setStill(true);
      seam.stop();
      seam.renderOnce();
    } else {
      seam.setStill(false);
      seam.start();
    }
  }

  // ---- Return --------------------------------------------------------------
  async function back() {
    if (state !== 'future') return;
    const run = ++token;
    state = 'returning';
    direction = -1;
    closeSheet();
    if (isStill()) { finishReturn(); announce('Back in the present. Your page is as you left it.'); return; }
    gsap.killTweensOf(U);
    seam.setStill(false);
    seam.start();
    fallback = !(await takeSnapshot());
    if (run !== token) return;
    // Back at the far end of the corridor, facing the same way, about to be pulled out.
    resetU();
    Object.assign(U, {line1: 1, z: DEPTH, open: 1, cam: DEPTH, snap: 1, shade: 1});
    resetFlightMarks();
    stageFuture();
    viewport.style.setProperty('--gutter-color', '#05070d');
    presentEl.style.visibility = '';
    showYear(2, false);
    setRuler(1);
    undockPlate('Returning to present');
    flyBack(run, 1);
  }

  // Fly back out from wherever the camera is. Used by the return and by a cancelled entry.
  function flyBack(run, pace) {
    direction = -1;
    const far = U.cam / DEPTH;
    const out = (0.42 + 0.63) * pace * Math.max(far, 0.25);
    timeline = gsap.timeline();
    timeline.to(U, {fov: 1.25, duration: 0.3 * pace, ease: 'power2.out'}, 0)
      .to(U, {flash: 0, duration: 0.2}, 0)
      .to(U, {cam: U.cam * 0.5, duration: out * 0.4, ease: 'power2.in'}, 0.04)
      .to(U, {cam: 0.02, duration: out * 0.6, ease: 'power3.out'}, 0.04 + out * 0.4)
      .to(U, {open: 0, duration: out * 0.3, ease: 'power2.in'}, 0.04 + out * 0.42)
      .to(U, {fov: 1, duration: out * 0.4, ease: 'power2.inOut'}, 0.04 + out * 0.5)
      .to(U, {z: 0, duration: out * 0.46, ease: 'power3.out'}, 0.04 + out * 0.54)
      .call(() => closed(run), null, 0.06 + out);
  }

  // The seam has shut. The original page is live again from this moment.
  function closed(run) {
    if (run !== token) return;
    futureEl.hidden = true;
    releaseFuture();
    presentEl.inert = false;
    presentEl.style.visibility = '';
    state = 'present';
    setToggle(false);
    restoreFocus();
    dock.hidden = true;
    yearmark.style.opacity = '0';
    setRuler(0);
    showYear(0, travel.index !== 0);
    plateLabel.textContent = 'Present · page restored';
    plateFade = gsap.to(plate, {autoAlpha: 0, y: -8, duration: 0.4, ease: 'power2.in', delay: 1.1, onComplete: hidePlate});
    announce('Back in the present. Your page is as you left it.');

    // The camera settles the last hair and the line of light withdraws.
    timeline = gsap.timeline({onComplete() { seam.stop(); seam.dropTexture(); resetU(); }});
    timeline.to(U, {cam: 0, z: 0, duration: 0.45, ease: 'power2.out'}, 0)
      .to(U, {shade: 0, blur: 0, duration: 0.35, ease: 'power2.out'}, 0)
      .to(U, {line0: 1, duration: 0.4, ease: 'power2.in'}, 0.16)
      .set(U, {snap: 0}, 0.56);
    // If the page is used during that half second, hand over to the live page at once.
    tailAbort = new AbortController();
    const handOver = () => { U.snap = 0; };
    for (const type of ['wheel', 'pointerdown', 'keydown']) presentEl.addEventListener(type, handOver, {once: true, passive: true, signal: tailAbort.signal});
  }

  function finishReturn() {
    token++;
    killMotion();
    job?.cancel();
    endHold();
    hidePlate();
    closeSheet();
    yearmark.style.opacity = '0';
    futureEl.hidden = true;
    releaseFuture();
    presentEl.inert = false;
    presentEl.style.visibility = '';
    dock.hidden = true;
    seam.stop();
    seam.dropTexture();
    resetU();
    state = 'present';
    setToggle(false);
    restoreFocus();
  }

  function cancelEntry() {
    const run = ++token;
    job?.cancel();
    endHold();
    killMotion();
    if (isStill() || U.z < 0.5) {
      // We have not left yet: let the seam go and stay put.
      finishReturn();
      announce('Stayed in the present.');
      return;
    }
    state = 'returning';
    plateLabel.textContent = 'Returning to present';
    flyBack(run, 0.8);
  }

  function onToggle() {
    if (state === 'present') enter();
    else if (state === 'future') back();
    else if (state === 'entering' || state === 'holding') cancelEntry();
    else { finishReturn(); announce('Back in the present. Your page is as you left it.'); }
  }

  // ---- Motion preference -----------------------------------------------------
  function applyMotion() {
    const still = isStill();
    document.documentElement.classList.toggle('still', still);
    $('dock-motion').textContent = still ? 'Motion off' : 'Motion on';
    $('dock-motion').setAttribute('aria-pressed', String(!still));
    syncProto();
    if (!still) { if (state === 'future') restLines(); return; }
    if (state === 'entering' || state === 'holding') {
      // Skip the rest of the crossing; keep waiting honestly if the page is not ready.
      const run = ++token;
      const waiting = job && !job.ready;
      killMotion();
      endHold();
      seam.stop();
      if (!waiting) { arriveStill(); return; }
      gsap.set(plate, {clearProps: 'all'});
      plate.hidden = false;
      beginHold(false);
      job.promise.then(() => { if (run === token) { endHold(); arriveStill(); } });
    } else if (state === 'returning') {
      finishReturn();
    } else if (state === 'future') {
      restLines();
    }
  }
  function setMotion(value) {
    motion = value;
    store.set('fm-seam-motion', motion ? 'on' : 'off');
    applyMotion();
  }

  // ---- Controls --------------------------------------------------------------
  function syncProto() {
    protoPanel.querySelectorAll('[data-theme]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.theme === 'dark') === dark)));
    protoPanel.querySelectorAll('[data-speed]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.speed === 'slow') === slow)));
    protoPanel.querySelectorAll('[data-motion]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.motion === 'on') === motion)));
  }
  toggle.addEventListener('click', onToggle);
  $('dock-return').addEventListener('click', back);
  $('plate-cancel').addEventListener('click', cancelEntry);
  $('dock-motion').addEventListener('click', () => setMotion(!motion));
  // Reaching for Return makes the lips lean in: the seam is ready to close.
  for (const [type, value] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) {
    $('dock-return').addEventListener(type, () => {
      if (state === 'future' && !isStill()) gsap.to(U, {lean: value, duration: value ? 0.35 : 0.5, ease: 'power2.out', overwrite: 'auto'});
    });
  }
  $('dock-about').addEventListener('click', () => {
    const show = sheet.hidden;
    sheet.hidden = !show;
    $('dock-about').setAttribute('aria-expanded', String(show));
    if (show) $('sheet-title').focus({preventScroll: true});
  });
  $('sheet-close').addEventListener('click', () => { closeSheet(); $('dock-about').focus(); });
  $('scenario').addEventListener('change', event => FM.setScenario?.(event.target.value));
  $('proto-settings').addEventListener('click', () => {
    protoPanel.hidden = !protoPanel.hidden;
    $('proto-settings').setAttribute('aria-expanded', String(!protoPanel.hidden));
    coach.hidden = true;
  });
  protoPanel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.theme) { dark = button.dataset.theme === 'dark'; applyTheme(); }
    if (button.dataset.speed) { slow = button.dataset.speed === 'slow'; syncProto(); }
    if (button.dataset.motion) setMotion(button.dataset.motion === 'on');
  });
  document.addEventListener('keydown', event => {
    if (event.altKey && event.shiftKey && event.code === 'KeyF') { event.preventDefault(); onToggle(); return; }
    if (event.key !== 'Escape') return;
    if (!protoPanel.hidden) { protoPanel.hidden = true; $('proto-settings').setAttribute('aria-expanded', 'false'); return; }
    if (!sheet.hidden) { closeSheet(); $('dock-about').focus(); return; }
    if (state === 'present') return;
    event.preventDefault();
    onToggle();
  });
  reduced.addEventListener('change', applyMotion);
  new ResizeObserver(() => { if (state !== 'present') seam.resize(); }).observe(viewport);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state === 'future' && isStill()) seam.renderOnce(); });
  seam.onLost = () => { if (state === 'entering' || state === 'holding') { killMotion(); endHold(); arriveStill(); } else if (state === 'returning') finishReturn(); };

  buildPlate();
  applyTheme();
  applyMotion();
  toggle.classList.add('invite');
  // Pay first-use costs while idle, before the first press: the page snapshot and shader,
  // and one nearly invisible paint of the future page and the glass controls.
  setTimeout(async () => {
    if (state !== 'present' || isStill() || !seam.available) return;
    // A background tab gets no animation frames, so never wait on one for long.
    const frame = () => new Promise(resolve => { const timer = setTimeout(resolve, 120); requestAnimationFrame(() => { clearTimeout(timer); resolve(); }); });
    warming = true;
    try {
      renderFuture();
      for (const el of warmed) { el.hidden = false; el.style.opacity = '0.01'; el.style.pointerEvents = 'none'; }
      yearmark.style.cssText = 'opacity:0.01;transform:translate(-50%,-50%) scale(0.3)';
      const shot = await FM.snapshot(presentEl, FM.pageCSS);
      if (warming) { seam.setTexture(shot); seam.warm(); seam.dropTexture(); }
      for (let i = 0; i < 3 && warming; i++) await frame();
    } catch { /* the crossing falls back on its own if snapshots are unavailable */ }
    endWarm();
  }, 400);
  // Read-only hooks for the verification script.
  window.__fm = {get state() { return state; }, U, seam, get fallback() { return fallback; }, dates, DEPTH};
})();
