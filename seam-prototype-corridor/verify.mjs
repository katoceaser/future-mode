// Replays the prototype in Chromium and checks entry, return, Escape, Motion off,
// reduced motion, state preservation and the 2028 interaction. Writes frames to evidence/.
//   node seam-prototype/verify.mjs            (server must be running on 4391)
import {chromium} from '@playwright/test';
import {mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const base = process.env.SEAM_URL || 'http://127.0.0.1:4391/';
const out = fileURLToPath(new URL('./evidence/', import.meta.url));
const only = process.argv[2] || 'all';
await mkdir(out, {recursive: true});

const results = [];
const check = (name, pass, detail = '') => { results.push({name, pass: Boolean(pass), detail: String(detail)}); console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail ? '  [' + detail + ']' : '')); };
const browser = await chromium.launch({headless: process.env.HEADED ? false : true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

async function open(query = '', options = {}) {
  const context = await browser.newContext({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1, ...options});
  const page = await context.newPage();
  const errors = [];
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + query);
  await page.waitForFunction(() => window.__fm);
  return {context, page, errors};
}
const state = page => page.evaluate(() => __fm.state);
const waitState = (page, name, timeout = 8000) => page.waitForFunction(expected => __fm.state === expected, name, {timeout});
const uniforms = page => page.evaluate(() => Object.fromEntries(Object.entries(__fm.U).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +v.toFixed(3)])));

// Capture frames at given animation times by pausing GSAP's clock for each shot.
async function frames(page, prefix, times, start) {
  await page.evaluate(() => { window.__t0 = performance.now(); window.__paused = 0; });
  await start();
  for (const at of times) {
    await page.waitForFunction(target => performance.now() - window.__t0 - window.__paused >= target * 1000, at, {polling: 'raf'});
    await page.evaluate(() => { gsap.globalTimeline.pause(); window.__p0 = performance.now(); });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.screenshot({path: `${out}${prefix}-${String(Math.round(at * 100)).padStart(3, '0')}.png`});
    await page.evaluate(() => { window.__paused += performance.now() - window.__p0; gsap.globalTimeline.resume(); });
  }
}

if (only === 'all' || only === 'frames') {
  for (const theme of ['light', 'dark']) {
    const {context, page, errors} = await open('?theme=' + theme + '&motion=on');
    check(`${theme}: WebGL seam available`, await page.evaluate(() => __fm.seam.available));
    await page.screenshot({path: `${out}${theme}-present.png`});
    await frames(page, `${theme}-enter`, [0.25, 0.75, 1.1, 1.3, 1.45, 1.6, 1.75, 1.9, 2.1, 2.35, 2.7, 3.2], () => page.click('#fm-toggle'));
    await waitState(page, 'future');
    check(`${theme}: entry used the page snapshot`, !(await page.evaluate(() => __fm.fallback)));
    await page.waitForTimeout(3200);
    await page.screenshot({path: `${out}${theme}-rest.png`});
    await page.hover('#dock-return');
    await page.waitForTimeout(500);
    await page.screenshot({path: `${out}${theme}-rest-lean.png`});
    await page.mouse.move(700, 300);
    await frames(page, `${theme}-return`, [0.15, 0.35, 0.55, 0.75, 0.95, 1.15, 1.5], () => page.click('#dock-return'));
    await waitState(page, 'present');
    await page.waitForTimeout(1900);
    await page.screenshot({path: `${out}${theme}-back.png`});
    check(`${theme}: no console errors through a full round trip`, errors.length === 0, errors.join(' | '));
    await context.close();
  }
}

if (only === 'all' || only === 'checks') {
  // Entry, landing, state preservation and return.
  {
    const {context, page, errors} = await open('?theme=light&motion=on');
    await page.fill('.gh-gotofile input', 'trace-viewer');
    await page.evaluate(() => { document.getElementById('present').scrollTop = 260; });
    const t0 = Date.now();
    await page.click('#fm-toggle');
    check('entry: toggle reads on immediately', await page.getAttribute('#fm-toggle', 'aria-checked') === 'true');
    await waitState(page, 'future');
    const entryMs = Date.now() - t0;
    check('entry: lands in the future within 3.5 s', entryMs < 3500, entryMs + ' ms');
    check('entry: future page is scrolled to the same place', await page.evaluate(() => document.getElementById('future').scrollTop) === 260);
    check('entry: original page is inert and hidden while covered', await page.evaluate(() => { const p = document.getElementById('present'); return p.inert && getComputedStyle(p).visibility === 'hidden'; }));
    check('entry: simulation label and projected date are visible', await page.evaluate(() => { const d = document.getElementById('dock'); return !d.hidden && d.textContent.includes('Simulation') && d.textContent.includes(String(__fm.dates[2].getFullYear())); }));
    check('entry: projected date is two calendar years ahead', await page.evaluate(() => __fm.dates[2].getFullYear() - __fm.dates[0].getFullYear() === 2 && __fm.dates[2].getMonth() === __fm.dates[0].getMonth()));
    await page.waitForTimeout(3000);
    const rest = await uniforms(page);
    check('rest: lips parked at the edges, snapshot released', rest.rest === 1 && rest.snap === 0 && rest.energy === 0, JSON.stringify(rest));

    // The one working interaction: run the README example, then trace a step to code.
    await page.evaluate(() => { document.getElementById('future').scrollTop = 0; });
    await page.click('#fx-run');
    await page.waitForSelector('#fx-try[data-state="done"]', {timeout: 9000});
    check('future: example run completes', (await page.textContent('#fx-result')).includes('2 passed'));
    await page.screenshot({path: `${out}future-run-done.png`});
    await page.click('#fx-steps button[data-index="1"]');
    check('future: selecting a step shows where it lives', (await page.textContent('#fx-where')).includes('packages/playwright-core/src/client/frame.ts') && await page.locator('.fx-sub').count() === 1);
    await page.screenshot({path: `${out}future-step-selected.png`});
    await page.click('.fx-seg button[data-view="history"]');
    check('future: file list can show captured history', (await page.textContent('#fx-files [data-file=".github"] .msg')).includes('run extension tests headless'));
    await page.click('#dock-about');
    check('future: evidence and scenario sit behind one control', await page.isVisible('#sheet'));
    await page.selectOption('#scenario', 'local');
    check('future: scenario changes the page', (await page.textContent('#fx-try-meta')).includes('your machine'));
    await page.screenshot({path: `${out}future-about.png`});
    await page.keyboard.press('Escape');
    check('escape: closes the sheet first and stays in the future', !(await page.isVisible('#sheet')) && await state(page) === 'future');

    const r0 = Date.now();
    await page.keyboard.press('Escape');
    check('escape: starts the return from the future', await state(page) === 'returning');
    await page.waitForFunction(() => __fm.U.cam < __fm.DEPTH - 0.2 && __fm.U.cam > __fm.DEPTH * 0.7, null, {polling: 'raf'});
    check('return: date still reads the future year as we start to fly back', await page.evaluate(() => document.querySelector('.ruler-years .on').textContent === String(__fm.dates[2].getFullYear())));
    await waitState(page, 'present');
    const returnMs = Date.now() - r0;
    check('return: original page is usable within 1.5 s', returnMs < 1500, returnMs + ' ms');
    check('return: typed text preserved', await page.inputValue('.gh-gotofile input') === 'trace-viewer');
    check('return: scroll position preserved', await page.evaluate(() => document.getElementById('present').scrollTop) === 260);
    check('return: focus restored to the field', await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Go to file');
    check('return: original page interactive again', await page.evaluate(() => { const p = document.getElementById('present'); return !p.inert && getComputedStyle(p).visibility === 'visible' && document.getElementById('future').hidden; }));
    await page.waitForTimeout(1900);
    check('return: seam and plate are gone', await page.evaluate(() => document.getElementById('seam').hidden && document.getElementById('plate').hidden && document.getElementById('dock').hidden));

    // Replay straight away, then use the toolbar toggle to come back.
    await page.click('#fm-toggle');
    await waitState(page, 'future');
    await page.click('#fm-toggle');
    await waitState(page, 'present');
    check('replay: second round trip via the toggle works', true);
    check('checks: no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // Escape during the crossing, before and after the seam has opened.
  {
    const {context, page} = await open('?theme=light&motion=on');
    await page.click('#fm-toggle');
    await page.waitForTimeout(600);
    await page.keyboard.press('Escape');
    await waitState(page, 'present', 3000);
    check('escape: cancels before we leave', await page.evaluate(() => document.getElementById('future').hidden && !document.getElementById('present').inert));
    await page.click('#fm-toggle');
    await page.waitForFunction(() => __fm.U.cam > 1.5 && __fm.U.cam < 4.5 && __fm.state === 'entering', null, {polling: 'raf'});
    await page.keyboard.press('Escape');
    check('escape: mid-flight turns the crossing around', await state(page) === 'returning');
    await waitState(page, 'present', 3000);
    check('escape: mid-flight ends back in the present', await page.evaluate(() => document.getElementById('future').hidden && !document.getElementById('present').inert));
    await page.click('#fm-toggle');
    await waitState(page, 'future');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    check('escape: pressed again during the return finishes it at once', await state(page) === 'present');
    await context.close();
  }

  // Slow projection: the seam holds with honest status, and can be cancelled.
  {
    const {context, page} = await open('?theme=dark&motion=on&slow=1');
    await page.click('#fm-toggle');
    await waitState(page, 'holding');
    await page.waitForTimeout(1500);
    const status = await page.textContent('#plate-status-text');
    check('wait: status names the current stage and elapsed seconds', /\d+s$/.test(status) && /(Retrieving|Drafting|Reading)/.test(status), status);
    check('wait: we have not left, so the date still reads the present year', await page.evaluate(() => document.querySelector('.ruler-years .on').textContent === String(__fm.dates[0].getFullYear())));
    await page.screenshot({path: `${out}dark-wait.png`});
    await waitState(page, 'future', 9000);
    check('wait: opens once the projection is ready', true);
    await page.keyboard.press('Escape');
    await waitState(page, 'present');
    await page.click('#fm-toggle');
    await waitState(page, 'holding');
    await page.click('#plate-cancel');
    await waitState(page, 'present', 3000);
    check('wait: "Stay in the present" cancels cleanly', await page.evaluate(() => document.getElementById('future').hidden && document.getElementById('plate').hidden));
    await context.close();
  }

  // Motion off: no crossing animation, static lines, same controls.
  {
    const {context, page} = await open('?theme=light&motion=off');
    await page.click('#fm-toggle');
    check('motion off: arrives without a crossing', await state(page) === 'future');
    check('motion off: no animation is running', await page.evaluate(() => gsap.globalTimeline.getChildren(true, true, true).filter(t => t.isActive()).length === 0));
    const still = await uniforms(page);
    check('motion off: edge lines are static and dimmed', still.rest === 1 && still.dim === 0.6, JSON.stringify(still));
    await page.screenshot({path: `${out}light-motion-off.png`});
    await page.keyboard.press('Escape');
    check('motion off: Escape returns at once', await state(page) === 'present');
    await page.click('#fm-toggle');
    await page.click('#dock-motion');
    check('motion: turning it on in the future starts the living light', await page.evaluate(() => __fm.U.dim === 1 && document.getElementById('dock-motion').getAttribute('aria-pressed') === 'true'));
    await page.click('#dock-motion');
    await page.keyboard.press('Escape');
    await context.close();
  }

  // Motion switched off in the middle of a crossing.
  {
    const {context, page} = await open('?theme=light&motion=on');
    await page.click('#fm-toggle');
    await page.waitForTimeout(700);
    await page.evaluate(() => document.querySelector('#proto-panel [data-motion="off"]').click());
    check('motion off mid-crossing: skips straight to the future page', await state(page) === 'future');
    await context.close();
  }

  // System reduced motion.
  {
    const {context, page, errors} = await open('?theme=dark', {reducedMotion: 'reduce'});
    check('reduced motion: media query is active', await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
    await page.click('#fm-toggle');
    check('reduced motion: arrives without a crossing', await state(page) === 'future');
    check('reduced motion: motion control reads off', (await page.textContent('#dock-motion')).trim() === 'Motion off');
    await page.screenshot({path: `${out}dark-reduced-motion.png`});
    await page.keyboard.press('Escape');
    check('reduced motion: Escape returns at once', await state(page) === 'present');
    check('reduced motion: no console errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // Keyboard shortcut, and the path taken when no page snapshot is available.
  {
    const {context, page, errors} = await open('?theme=light&motion=on');
    await page.keyboard.press('Alt+Shift+F');
    check('shortcut: Alt+Shift+F starts the crossing', await state(page) === 'entering');
    await waitState(page, 'future');
    await page.keyboard.press('Alt+Shift+F');
    await waitState(page, 'present');
    check('shortcut: Alt+Shift+F returns', true);
    await page.waitForTimeout(800);
    await page.evaluate(() => { FM.snapshot = async () => { throw new Error('capture denied (test)'); }; });
    await page.click('#fm-toggle');
    await page.waitForFunction(() => __fm.U.cam > 2 && __fm.U.cam < 4.5, null, {polling: 'raf'});
    check('no snapshot: still flies, with plain walls', await page.evaluate(() => __fm.fallback && !document.getElementById('future').hidden));
    await page.screenshot({path: `${out}light-no-snapshot.png`});
    await waitState(page, 'future');
    check('no snapshot: lands with the future page at full size', await page.evaluate(() => document.getElementById('future').style.transform === ''));
    await page.keyboard.press('Escape');
    await waitState(page, 'present');
    check('no snapshot: returns to the present', errors.filter(e => !e.includes('capture denied')).length === 0, errors.join(' | '));
    await context.close();
  }

  // Pressing the toggle while the idle warm-up is still running.
  {
    const {context, page, errors} = await open('?theme=light&motion=on');
    await page.waitForFunction(() => !document.getElementById('future').hidden, null, {polling: 'raf', timeout: 3000}).catch(() => {});
    await page.click('#fm-toggle');
    await waitState(page, 'future');
    check('early press: crossing takes over from the warm-up cleanly', await page.evaluate(() => { const f = document.getElementById('future'); return f.style.opacity === '' && f.style.pointerEvents === '' && !f.hidden && document.getElementById('yearmark').style.opacity === '0'; }) && errors.length === 0, errors.join(' | '));
    await context.close();
  }

  // Narrow viewport.
  {
    const {context, page} = await open('?theme=light&motion=on', {viewport: {width: 420, height: 800}});
    await page.click('#fm-toggle');
    await waitState(page, 'future');
    await page.waitForTimeout(1200);
    check('narrow: page does not scroll sideways', await page.evaluate(() => document.getElementById('future').scrollWidth <= document.getElementById('future').clientWidth));
    check('narrow: dock fits the viewport', await page.evaluate(() => { const r = document.getElementById('dock').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
    await page.screenshot({path: `${out}narrow-rest.png`});
    await context.close();
  }
}

await browser.close();
const failed = results.filter(r => !r.pass);
await writeFile(out + 'results.json', JSON.stringify({ranAt: new Date().toISOString(), base, mode: only, passed: results.length - failed.length, failed: failed.length, results}, null, 2));
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exitCode = failed.length ? 1 : 0;
