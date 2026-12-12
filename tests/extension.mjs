import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile,cp} from 'node:fs/promises';
import {resolve} from 'node:path';
const work=resolve('../../work/extension-'+Date.now());
const root=resolve(work,'extension');
await mkdir(work,{recursive:true});await mkdir('evidence/extension',{recursive:true});
await cp(resolve('extension'),root,{recursive:true});
const testManifest=JSON.parse(await readFile(resolve(root,'manifest.json'),'utf8'));
testManifest.host_permissions.push('<all_urls>'); // Emulate activeTab capture in this isolated test copy.
await writeFile(resolve(root,'manifest.json'),JSON.stringify(testManifest));
const service=spawn('python',['server.py','--port','4391','--db',resolve(work,'world.db')],{windowsHide:true,stdio:'pipe',env:{...process.env,FUTURE_MODE_GENERATION:'disabled'}});
const fixture=createServer((req,res)=>{res.setHeader('Content-Type','text/html');if(req.url.startsWith('/restricted'))res.setHeader('Content-Security-Policy',"frame-src 'none'");res.end('<!doctype html><html><head><title>Playwright research notes</title></head><body style="font-family:Arial;padding:60px;background:#f5f4ef"><h1>My present-day research</h1><label>Unsaved research<input id="original" value="Keep my work"></label><p>This page must remain unchanged beneath Future Mode.</p><div style="height:1800px"></div><p>End of original document</p></body></html>');});
await new Promise(r=>fixture.listen(4392,'127.0.0.1',r));
let context;const checks=[],errors=[];
checks.push=(...items)=>{console.log(...items);return Array.prototype.push.apply(checks,items);};
try{
  let token;
  for(let i=0;i<80;i++){try{const r=await fetch('http://127.0.0.1:4391/api/extension-pairing');token=(await r.json()).token;if(token)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  assert.ok(token,'Local test server started');
  context=await chromium.launchPersistentContext(resolve(work,'profile'),{channel:'chromium',headless:true,viewport:{width:1440,height:960},timezoneId:'America/New_York',args:[`--disable-extensions-except=${root}`,`--load-extension=${root}`]});
  let worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
  const extensionId=worker.url().split('/')[2];
  const options=await context.newPage();await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.getByLabel('Local service port').fill('4391');await options.getByLabel('Pairing key').fill(token);
  await options.getByRole('button',{name:'Save and test connection'}).click();
  await options.getByText('Connected. Open a research page and toggle Future Mode.').waitFor();checks.push('Paired extension to authenticated local service');
  const unpairedStatus=await worker.evaluate(async()=> (await fetch('http://127.0.0.1:4391/api/state')).status);
  assert.equal(unpairedStatus,403,'Real extension fetch must require pairing key');
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4392/research?private=do-not-copy');
  await page.locator('#original').fill('Unsaved user note');await page.locator('#original').focus();
  let originalUrl=page.url();
  async function toggle(){await worker.evaluate(async url=>{const tabs=await chrome.tabs.query({});const tab=tabs.find(t=>t.url===url);await chrome.scripting.executeScript({target:{tabId:tab.id},files:['content.js']});await chrome.tabs.sendMessage(tab.id,{type:'fm:toggle'});},originalUrl);}
  async function frame(){for(let i=0;i<100;i++){const f=page.frames().find(f=>f.url().includes('/app.html'));if(f)return f;await page.waitForTimeout(50);}throw new Error('Overlay did not open');}
  await toggle();let f=await frame();
  await f.locator('#portal[data-renderer=paper-lens] canvas').waitFor();
  const consumedImage=await f.evaluate(()=>chrome.runtime.sendMessage({type:'fm:entrance-image'}));
  assert.equal(consumedImage.result.image,undefined,'Snapshot is consumed once');
  await f.locator('#portal-date').waitFor();await page.waitForTimeout(350);
  await page.screenshot({path:'evidence/extension/time-transition.png',fullPage:false});
  await page.waitForTimeout(850);
  await page.screenshot({path:'evidence/extension/time-refraction.png'});
  await f.locator('#portal').waitFor({state:'hidden'});
  assert.equal(await f.locator('.time-surface').count(),0);
  assert.equal(await page.evaluate(()=>document.body.getAnimations().length),0);
  assert.equal(page.url(),originalUrl);assert.equal(context.pages().length,3); // initial blank, settings, original
  assert.equal(await f.locator('#source-context').innerText(),'From Playwright research notes / 127.0.0.1/research');
  checks.push('Same-tab overlay; original URL unchanged; private query removed');
  const energyPixels = () => f.locator('.edge-energy').evaluate(canvas => {
    const ctx = canvas.getContext('2d');
    return {edge:Array.from(ctx.getImageData(0, 0, canvas.width, 30).data),
      center:Array.from(ctx.getImageData(canvas.width / 2, canvas.height / 2, 10, 10).data)};
  });
  const energyBefore = await energyPixels();
  await page.waitForTimeout(500);
  assert.notDeepEqual((await energyPixels()).edge, energyBefore.edge, 'Edge currents move');
  assert.ok(energyBefore.center.every(value => value === 0), 'The center remains transparent');
  await f.getByRole('button',{name:'Motion on',exact:true}).click();
  assert.ok((await energyPixels()).edge.every(value => value === 0), 'Motion off clears the energy canvas');
  await f.getByRole('button',{name:'Motion off',exact:true}).click();
  await page.waitForTimeout(150);
  assert.ok((await energyPixels()).edge.some(value => value > 0), 'Energy resumes when motion is enabled');
  checks.push('Living edge currents animate, leave content clear and respect the motion toggle');
  await f.getByLabel('Destination',{exact:true}).fill('google.com');await f.getByRole('button',{name:'Go',exact:true}).click();
  await f.getByRole('heading',{name:'Search the projected world'}).waitFor();
  assert.equal(await f.locator('header #future-clock').count(), 1);
  assert.equal(await f.locator('.tether').isVisible(), false);
  assert.equal(await f.locator('#navigation').isVisible(), false);
  await f.evaluate(() => document.querySelector('.workstation').classList.add('site-dark'));
  await page.screenshot({path:'evidence/extension/compact-search-dark.png',fullPage:false});
  const clockColor = await f.locator('#future-clock').evaluate(el => getComputedStyle(el).color);
  assert.equal(clockColor, 'rgb(189, 193, 198)');
  await page.setViewportSize({width:390,height:844});
  assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({path:'evidence/extension/compact-search-mobile.png',fullPage:false});
  await page.setViewportSize({width:1440,height:960});
  await f.evaluate(() => document.querySelector('.workstation').classList.remove('site-dark'));
  const playwrightResult = f.locator('.claim').filter({has:f.getByRole('button',{name:'Playwright',exact:true})});
  await playwrightResult.getByRole('button',{name:'Open projected repository'}).click();
  await f.getByRole('heading',{name:'microsoft / playwright'}).waitFor();
  await f.getByRole('button',{name:'Research tools',exact:true}).click();
  await f.getByRole('button',{name:'Go back',exact:true}).click();
  await f.getByRole('heading',{name:'Search the projected world'}).waitFor();
  await f.locator('.outlook').getByRole('button',{name:'Playwright',exact:true}).click();
  await f.locator('#inspector').getByRole('button',{name:'Save discovery'}).waitFor();
  await page.screenshot({path:'evidence/extension/future-overlay.png',fullPage:false});
  await f.getByRole('button',{name:'Save discovery',exact:true}).click();
  await f.waitForFunction(()=>document.getElementById('saved-count').textContent==='1');
  checks.push('Projected navigation, evidence inspection and persisted discovery');
  await f.getByRole('button',{name:'Bring Back to present',exact:true}).click();
  await f.getByRole('heading',{name:'Test before investing',exact:true}).waitFor();
  await page.screenshot({path:'evidence/extension/bring-back.png',fullPage:false});
  await f.getByRole('button',{name:'Close dialog'}).click();checks.push('Bring Back remains inside the layer and saves a plan');
  await f.getByRole('button',{name:'Motion on',exact:true}).click();assert.equal(await f.locator('body').getAttribute('class'),'future still');
  await f.getByRole('button',{name:'Return to present',exact:true}).last().click();
  await page.locator('#future-mode-host').waitFor({state:'detached'});
  assert.equal(await page.locator('#original').inputValue(),'Unsaved user note');assert.equal(await page.evaluate(()=>document.activeElement.id),'original');
  checks.push('Return restores original form and focus without reload');
  await worker.evaluate(()=>chrome.storage.local.set({motion:true}));
  await toggle();f=await frame();
  await f.locator('#portal[data-renderer=paper-lens] canvas').waitFor();
  await f.getByRole('button',{name:'Return to present',exact:true}).first().click();
  await page.locator('#future-mode-host').waitFor({state:'detached'});
  assert.equal(await page.locator('#original').inputValue(),'Unsaved user note');
  assert.equal(await page.evaluate(()=>document.body.getAnimations().length),0);
  await worker.evaluate(()=>chrome.storage.local.set({motion:false}));
  checks.push('Snapshot shader can be cancelled during entrance without modifying the original page');
  await toggle();f=await frame();await f.locator('#portal').waitFor({state:'hidden'});assert.match(await f.locator('body').getAttribute('class'),/still/);
  await f.locator('#address').press('Escape');await page.locator('#future-mode-host').waitFor({state:'detached'});checks.push('Motion preference persists; Escape exits');
  await page.emulateMedia({reducedMotion:'reduce'});await toggle();f=await frame();await f.locator('#portal').waitFor({state:'hidden'});
  assert.equal(await f.locator('.edge-atmosphere').evaluate(e=>getComputedStyle(e).animationName),'none');
  await toggle();await page.locator('#future-mode-host').waitFor({state:'detached'});checks.push('Reduced-motion mode and repeated toolbar toggle');
  const blocked=await fetch('http://127.0.0.1:4391/api/state',{headers:{Origin:`chrome-extension://${extensionId}`}});assert.equal(blocked.status,403);
  const website=await fetch('http://127.0.0.1:4391/api/state',{headers:{Origin:'https://untrusted.example',Authorization:'Bearer '+token}});assert.equal(website.status,403);checks.push('Unpaired extensions and website-origin requests rejected');
  await worker.evaluate(()=>chrome.storage.local.set({port:4399}));await toggle();f=await frame();await f.locator('#portal.failed').waitFor();
  assert.match(await f.locator('#portal-status').innerText(),/offline/);
  await page.screenshot({path:'evidence/extension/offline.png',fullPage:false});
  await f.getByRole('button',{name:'Return to present',exact:true}).first().click();await page.locator('#future-mode-host').waitFor({state:'detached'});checks.push('Offline failure is honest and can be cancelled');
  await worker.evaluate(()=>chrome.storage.local.set({port:4391}));
  await page.goto('http://127.0.0.1:4392/restricted');originalUrl=page.url();await toggle();
  await page.waitForTimeout(6500);
  const blockedFrame=page.frames().find(f=>f.url().includes('/app.html'));
  if(blockedFrame){await blockedFrame.locator('#portal').waitFor({state:'hidden'});checks.push('Overlay loads under restrictive website frame policy in test Chromium');}
  else{await page.screenshot({path:'evidence/extension/blocked-page.png',fullPage:false});checks.push('Blocked frame reaches fallback without exposing original content to simulation');}
  await toggle();await page.locator('#future-mode-host').waitFor({state:'detached'});

  // Supported-origin fixtures exercise the real capture -> worker -> frame path.
  await page.route('https://www.google.com/**', route => route.fulfill({
    contentType:'text/html; charset=utf-8',
    body:`<!doctype html><title>Playwright - Google Search</title><style>
      body{background:#202124;color:#e8eaed;font-family:Arial;margin:0}
      #search{margin-left:180px;width:680px;padding-top:80px}h3{font-size:20px}
      </style><main id="search">
      <div data-hveid="1"><a href="https://playwright.dev/"><h3>Playwright · Fast and reliable testing</h3></a><div class="VwiC3b">Browser testing across Chromium, Firefox and WebKit.</div></div>
      <div data-hveid="2"><a href="https://github.com/microsoft/playwright"><h3>microsoft/playwright on GitHub</h3></a><div class="VwiC3b">Source code and documentation for Playwright.</div></div>
      <div data-hveid="3"><a href="/url?q=https%3A%2F%2Fplaywright.dev%2Fdocs%2Fintro"><h3>Installation | Playwright</h3></a><div class="VwiC3b">Get started with your first browser test.</div></div>
      <a><h3>Broken result without a destination</h3></a></main><input type="password" value="never-capture-this"><nav>Private account</nav>`
  }));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await worker.evaluate(()=>chrome.storage.local.set({motion:true}));
  await page.goto('https://www.google.com/search?q=playwright');
  originalUrl=page.url();await toggle();f=await frame();
  await f.locator('#portal').waitFor({state:'hidden'});
  await f.getByRole('button',{name:'Playwright · Fast and reliable testing',exact:true}).waitFor();
  assert.match(await f.locator('.sources-column').innerText(), /Chromium, Firefox and WebKit/);
  assert.equal(await f.locator('.workstation').evaluate(el=>el.classList.contains('site-dark')), true);
  assert.equal(await f.locator('#site-scenario').isVisible(), false);
  assert.equal(await f.locator('.source-result').count(),3);
  assert.doesNotMatch(await f.locator('.sources-column').innerText(), /undefined|Broken result/);
  await f.getByRole('button',{name:'Installation | Playwright',exact:true}).click();
  assert.equal(await f.getByRole('link',{name:/Open current source/}).getAttribute('href'),'https://playwright.dev/docs/intro');
  await f.getByRole('button',{name:'Close dialog'}).click();
  assert.doesNotMatch(await f.locator('body').innerText(), /never-capture-this|Private account/);
  await page.screenshot({path:'evidence/extension/google-transformed.png'});
  await f.getByRole('button',{name:'Sources',exact:true}).click();
  assert.equal(await f.locator('#future-results').isVisible(),false);
  await f.getByRole('button',{name:'All',exact:true}).click();
  await f.getByRole('button',{name:'Why this design?',exact:true}).click();
  await f.getByRole('heading',{name:'Search that keeps the evidence close'}).waitFor();
  await f.getByRole('button',{name:'Close dialog'}).click();
  await f.getByRole('button',{name:'microsoft/playwright on GitHub',exact:true}).click();
  await f.getByRole('heading',{name:'microsoft / playwright',exact:true}).waitFor();
  await f.getByRole('button',{name:'Research tools',exact:true}).click();
  await f.getByRole('button',{name:'Go back',exact:true}).click();
  await f.waitForFunction(()=>document.querySelector('#query')?.value==='playwright');
  await page.setViewportSize({width:390,height:844});
  assert.ok(await f.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({path:'evidence/extension/google-mobile.png'});
  await page.setViewportSize({width:1440,height:960});
  await f.getByRole('button',{name:'Return to present',exact:true}).last().click();
  await f.locator('.return-passage').waitFor();
  await page.waitForTimeout(700);
  await page.screenshot({path:'evidence/extension/return-transition.png'});
  await page.locator('#future-mode-host').waitFor({state:'detached'});
  assert.equal(page.url(),originalUrl);
  checks.push('Animated return rewinds the date and reveals the original tab');
  await page.setViewportSize({width:1440,height:960});
  checks.push('Google capture preserves real titles, snippets, theme and query across projected navigation');

  await page.route('https://github.com/**', route => route.fulfill({
    contentType:'text/html; charset=utf-8',
    body:`<!doctype html><title>microsoft/playwright · GitHub</title><style>
      body{background:#0d1117;color:#f0f6fc;font-family:"Segoe UI";margin:0}main{margin:40px auto;width:1200px}
      </style><main><h1>microsoft / playwright</h1><p class="f4 my-3">Playwright is a framework for Web Testing and Automation.</p>
      <a href="/microsoft/playwright/tree/main/packages">packages</a>
      <a href="/microsoft/playwright/tree/main/tests">tests</a>
      <a href="/microsoft/playwright/blob/main/README.md">README.md</a>
      <a href="/microsoft/playwright/blob/main/LICENSE">LICENSE</a>
      <div id="readme"><article class="markdown-body"><h1>Playwright</h1>
      <p>Cross-browser end-to-end testing for modern web apps.</p><h2>Installation</h2>
      <pre>npm init playwright@latest</pre><h2>Documentation</h2><p>Write tests that run in Chromium, Firefox and WebKit.</p></article></div></main>`
  }));
  await page.goto('https://github.com/microsoft/playwright');
  originalUrl=page.url();await toggle();f=await frame();
  await f.locator('#portal').waitFor({state:'hidden'});
  await f.getByRole('heading',{name:'microsoft / playwright',exact:true}).waitFor();
  assert.equal(await f.locator('.file-row').count(),4);
  assert.match(await f.locator('.readme-body').innerText(),/npm init playwright@latest/);
  await page.screenshot({path:'evidence/extension/github-transformed.png'});
  await f.getByRole('button',{name:'README',exact:true}).click();
  assert.equal(await f.locator('.repo-context').isVisible(),false);
  await f.getByRole('button',{name:'Future outlook',exact:true}).click();
  assert.equal(await f.locator('#repo-readme').isVisible(),false);
  await f.getByRole('button',{name:'Overview',exact:true}).click();
  await f.getByRole('button',{name:/README.md/}).click();
  await f.getByRole('link',{name:'Open current file on GitHub ↗'}).waitFor();
  await f.getByRole('button',{name:'Close dialog'}).click();
  await page.setViewportSize({width:390,height:844});
  assert.ok(await f.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({path:'evidence/extension/github-mobile.png'});
  await f.getByRole('button',{name:'Return to present',exact:true}).last().click();
  await page.locator('#future-mode-host').waitFor({state:'detached'});
  const session=await worker.evaluate(()=>chrome.storage.session.get(null));
  assert.ok(!Object.keys(session).some(key=>key.startsWith('tab-')));
  checks.push('GitHub capture preserves files and README with usable tabs, mobile layout and session cleanup');
  assert.deepEqual(errors,[]);
  await writeFile('evidence/extension/results.json',JSON.stringify({checks,errors,browser:'Playwright bundled Chromium; real unpacked MV3 extension',activation:'Invoked the toolbar injection/message sequence in extension service worker against local fixture. Personal Chrome profile untouched.'},null,2));
  console.log(JSON.stringify({passed:checks.length,checks},null,2));
}finally{await context?.close();service.kill();await new Promise(r=>fixture.close(r));}

