// Choreography for the Seam: entry, the wait, the page at rest, and the return.
(function () {
  const FM = window.FM;
  const gsap = window.gsap;
  const $ = id => document.getElementById(id);
  const viewport = $('viewport'), presentEl = $('present'), futureEl = $('future');
  const plate = $('plate'), plateLabel = $('plate-label'), plateDate = $('plate-date'), plateStatus = $('plate-status'), statusText = $('plate-status-text');
  const dock = $('dock'), sheet = $('sheet'), toggle = $('fm-toggle'), coach = $('coach'), protoPanel = $('proto-panel'), announcer = $('announcer');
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
  let fallback = false;    // no snapshot available: reveal with a clip-path
  let lastPageFocus = null;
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

  const seam = FM.createSeam($('seam'), presentEl);
  const U = seam.U;
  const travel = {p: 0, index: 0};
  const resetU = () => Object.assign(U, {line0: 0, line1: 0, pinch: 0, streak: 0, gap: 0, pulse: 0, shade: 0, snap: 0, flash: 0, energy: 0, lean: 0, dim: 1});
  const announce = text => { announcer.textContent = ''; requestAnimationFrame(() => { announcer.textContent = text; }); };
  const timeout = ms => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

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
    $('dock-date').textContent = shortDate.format(dates[2]);
    $('dock-date').dateTime = dates[2].toISOString().slice(0, 10);
    $('sheet-date').textContent = longDate.format(dates[2]);
    $('sheet-captured').textContent = longDate.format(new Date(FM.data.capturedAt + 'T12:00:00'));
  }
  function showYear(index, animate) {
    travel.index = index;
    for (const part of shortDate.formatToParts(dates[index])) {
      if (part.type === 'month' || part.type === 'day') plateDate.querySelector(`[data-part="${part.type}"]`).textContent = part.value;
    }
    const column = plateDate.querySelector('.roll-col');
    gsap.killTweensOf(column);
    if (animate) gsap.to(column, {yPercent: -100 / 3 * index, duration: 0.34, ease: 'back.out(2.2)'});
    else gsap.set(column, {yPercent: -100 / 3 * index});
    [...$('ruler-years').children].forEach((label, i) => label.classList.toggle('on', i === index));
  }
  // Each year boundary is a beat: the digits roll and a pulse runs along the seam.
  function setTravel(p, silent, backward) {
    travel.p = p;
    gsap.set($('ruler-fill'), {scaleX: p});
    // A year changes when its boundary is crossed, in either direction.
    const index = backward ? (p <= 0 ? 0 : p <= 0.5 ? 1 : 2) : (p >= 1 ? 2 : p >= 0.5 ? 1 : 0);
    if (index === travel.index) return;
    showYear(index, !silent);
    if (silent) return;
    U.pulse = 1;
    gsap.to(U, {pulse: 0, duration: 0.55, ease: 'power2.out', overwrite: 'auto'});
    gsap.fromTo(plate, {scale: 1.045}, {scale: 1, duration: 0.4, ease: 'power2.out', overwrite: 'auto'});
  }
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
      scale: 0.3, autoAlpha: 0, duration: 0.5, ease: 'power3.in', onComplete: hidePlate
    });
  }
  function undockPlate(label) {
    const to = $('dock-date').getBoundingClientRect();
    plateLabel.textContent = label;
    plate.hidden = false;
    gsap.set(plate, {clearProps: 'all'});
    const from = plate.getBoundingClientRect();
    gsap.fromTo(plate, {x: to.left + to.width / 2 - (from.left + from.width / 2), y: to.top + to.height / 2 - (from.top + from.height / 2), scale: 0.3, autoAlpha: 0},
      {x: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.34, ease: 'power3.out'});
    gsap.to(dock, {autoAlpha: 0, y: 10, duration: 0.22, ease: 'power2.in', onComplete() { dock.hidden = true; }});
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
    gsap.to(U, {streak: 0.2, duration: 0.7, ease: 'power2.out'});
    breath = gsap.fromTo(U, {pulse: 0.05}, {pulse: 0.6, duration: 1.15, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.5});
  }
  function endHold() {
    clearInterval(holdTimer);
    breath?.kill();
    breath = null;
    plateStatus.hidden = true;
    plate.classList.remove('holding');
  }

  // ---- No-snapshot fallback: clip the future page to the seam's opening ----
  function clipFuture() {
    if (U.gap >= 1) { futureEl.style.clipPath = ''; return; }
    const width = futureEl.offsetWidth, height = futureEl.offsetHeight, half = presentEl.clientWidth / 2, rows = 18;
    const left = [], right = [];
    for (let i = 0; i <= rows; i++) {
      const y = i / rows, reach = FM.lipAt(Math.abs(2 * y - 1), U.gap) * (half - 2);
      left.push(`${Math.max(0, half - reach).toFixed(1)}px ${(y * height).toFixed(1)}px`);
      right.unshift(`${Math.min(width, half + reach).toFixed(1)}px ${(y * height).toFixed(1)}px`);
    }
    futureEl.style.clipPath = `polygon(${left.concat(right).join(',')})`;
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
    gsap.killTweensOf(travel);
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
      console.warn('Snapshot unavailable, using the clip reveal:', error.message);
      return false;
    }
  }

  // ---- Entry ---------------------------------------------------------------
  async function enter() {
    if (state !== 'present') return;
    const run = ++token;
    killMotion();
    hidePlate();
    state = 'entering';
    setToggle(true);
    protoPanel.hidden = true;
    presentEl.inert = true;
    renderFuture();
    job = prepareFuture();
    buildPlate();
    showYear(0, false);
    setTravel(0, true);

    if (isStill()) {
      if (!job.ready) {
        // Motion is off: a still plate with the same honest status, then a plain swap.
        plateLabel.textContent = 'Future Mode';
        showYear(2, false);
        setTravel(1, true);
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
    seam.setDark(dark);
    seam.setStill(false);
    seam.start();
    // What you notice first: a hairline of light drawing itself down the page you are on.
    gsap.to(U, {line1: 1, duration: 0.42, ease: 'power2.out'});
    fallback = !(await takeSnapshot());
    if (run !== token) return;
    if (!fallback) U.snap = 1;

    timeline = gsap.timeline();
    timeline.to(U, {pinch: 1, shade: 1, duration: 0.62, ease: 'power2.inOut'}, 0)
      .call(() => showPlate('Future Mode'), null, 0.08)
      // Time accelerates: the second year arrives much sooner than the first.
      .to(travel, {p: 1, duration: 1.08, ease: 'power2.in', onUpdate: () => setTravel(travel.p)}, 0.5)
      .to(U, {streak: 1, duration: 1.08, ease: 'power2.in'}, 0.5);
    await timeline;
    if (run !== token) return;
    if (!job.ready) {
      beginHold(true);
      await job.promise;
      if (run !== token) return;
      endHold();
      state = 'entering';
      U.pulse = 1;
      gsap.to(U, {pulse: 0, duration: 0.5, ease: 'power2.out', overwrite: 'auto'});
    }
    open(run);
  }

  function open(run) {
    futureEl.hidden = false;
    futureEl.scrollTop = presentEl.scrollTop;
    gsap.set(futureEl, {scale: 0.962, transformOrigin: '50% 42%', filter: 'brightness(1.3) saturate(0.85)'});
    if (fallback) clipFuture();
    U.flash = 1;
    timeline = gsap.timeline({onUpdate: fallback ? clipFuture : null});
    // The seam cracks, then bursts: its lips race to the edges and tuck in.
    timeline.to(U, {gap: 0.13, duration: 0.26, ease: 'power2.in'}, 0)
      .to(U, {gap: 1.02, duration: 0.58, ease: 'expo.out'}, 0.26)
      .to(U, {gap: 1, duration: 0.4, ease: 'sine.inOut'}, 0.84)
      .to(U, {flash: 0, duration: 0.62, ease: 'power2.out'}, 0.2)
      .to(U, {pinch: 0, duration: 0.4, ease: 'power2.out'}, 0.2)
      .to(U, {streak: 0, duration: 0.55, ease: 'power2.out'}, 0.26)
      .to(futureEl, {scale: 1, filter: 'brightness(1) saturate(1)', duration: 0.95, ease: 'power3.out', clearProps: 'transform,filter'}, 0.22)
      .call(() => landed(run), null, 0.86);
  }

  function landed(run) {
    if (run !== token) return;
    U.snap = 0;
    U.shade = 0;
    seam.dropTexture();
    futureEl.style.clipPath = '';
    presentEl.style.visibility = 'hidden';
    state = 'future';
    // Leftover energy from the crossing settles over a few seconds.
    U.energy = 1;
    gsap.to(U, {energy: 0, duration: 2.8, ease: 'power2.out'});
    dockPlate();
    $('fx-main').focus({preventScroll: true});
    announce('Future Mode. Simulated ' + longDate.format(dates[2]) + '. Press Escape to return to the present.');
  }

  function arriveStill() {
    killMotion();
    hidePlate();
    futureEl.hidden = false;
    gsap.set(futureEl, {clearProps: 'transform,filter,clipPath'});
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
    U.gap = 1;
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
    closeSheet();
    if (isStill()) { finishReturn(); announce('Back in the present. Your page is as you left it.'); return; }
    gsap.killTweensOf(U);
    Object.assign(U, {energy: 0, lean: 0, dim: 1, pulse: 0});
    seam.setStill(false);
    seam.start();
    fallback = !(await takeSnapshot());
    if (run !== token) return;
    if (!fallback) { U.snap = 1; U.shade = 1; }
    presentEl.style.visibility = '';
    showYear(2, false);
    setTravel(1, true);
    undockPlate('Returning to present');
    closeFrom(run, 0.8);
  }

  // Close the seam from wherever its lips are. Used by the return and by a cancelled entry.
  function closeFrom(run, duration) {
    gsap.set(futureEl, {transformOrigin: '50% 42%'});
    timeline = gsap.timeline({onUpdate: fallback ? clipFuture : null});
    timeline.to(U, {gap: 0, duration, ease: 'power3.inOut'}, 0.06)
      .to(U, {flash: 0, duration: 0.2}, 0)
      .to(U, {pinch: 0.8, duration: duration * 0.6, ease: 'power2.in'}, 0.06 + duration * 0.4)
      .to(U, {streak: 0.5, duration: duration * 0.5, ease: 'power2.in'}, 0.06 + duration * 0.25)
      .to(U, {streak: 0, duration: duration * 0.25}, 0.06 + duration * 0.75)
      .to(travel, {p: 0, duration: duration * 0.92, ease: 'power2.inOut', onUpdate: () => setTravel(travel.p, false, true)}, 0.08)
      .fromTo(futureEl, {filter: 'brightness(1)'}, {scale: 0.97, filter: 'brightness(0.84)', duration, ease: 'power2.in'}, 0.06)
      .call(() => closed(run), null, 0.06 + duration);
  }

  // The lips have met. The original page is live again from this moment.
  function closed(run) {
    if (run !== token) return;
    futureEl.hidden = true;
    gsap.set(futureEl, {clearProps: 'transform,filter,clipPath'});
    presentEl.inert = false;
    presentEl.style.visibility = '';
    state = 'present';
    setToggle(false);
    restoreFocus();
    dock.hidden = true;
    showYear(0, false);
    setTravel(0, true);
    plateLabel.textContent = 'Present · page restored';
    plateFade = gsap.to(plate, {autoAlpha: 0, y: -8, duration: 0.4, ease: 'power2.in', delay: 1.1, onComplete: hidePlate});
    announce('Back in the present. Your page is as you left it.');

    // A stitch of light runs out along the seam while the page relaxes.
    U.pulse = 1;
    timeline = gsap.timeline({onComplete() { seam.stop(); seam.dropTexture(); resetU(); }});
    timeline.to(U, {pinch: 0, duration: 0.6, ease: 'elastic.out(1,0.55)'}, 0)
      .to(U, {shade: 0, duration: 0.35, ease: 'power2.out'}, 0)
      .to(U, {pulse: 0, duration: 0.5, ease: 'power2.out'}, 0)
      .to(U, {line0: 1, duration: 0.4, ease: 'power2.in'}, 0.16)
      .set(U, {snap: 0}, 0.5);
    // If the page is used during that half second, hand over to the live page at once.
    tailAbort = new AbortController();
    const handOver = () => { U.snap = 0; U.pinch = 0; };
    for (const type of ['wheel', 'pointerdown', 'keydown']) presentEl.addEventListener(type, handOver, {once: true, passive: true, signal: tailAbort.signal});
  }

  function finishReturn() {
    token++;
    killMotion();
    job?.cancel();
    endHold();
    hidePlate();
    closeSheet();
    futureEl.hidden = true;
    gsap.set(futureEl, {clearProps: 'transform,filter,clipPath'});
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
    if (isStill() || futureEl.hidden || U.gap < 0.01) {
      // Nothing has opened yet: let the seam go and stay put.
      finishReturn();
      announce('Stayed in the present.');
      return;
    }
    state = 'returning';
    plateLabel.textContent = 'Returning to present';
    closeFrom(run, 0.2 + 0.4 * Math.min(U.gap, 1));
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
      showYear(2, false);
      setTravel(1, true);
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
  // Read-only hooks for the verification script.
  window.__fm = {get state() { return state; }, U, seam, get fallback() { return fallback; }, dates};
})();
