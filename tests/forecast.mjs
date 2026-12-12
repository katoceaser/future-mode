// Checks the "This site in 2028" panel against the live public forecast, in isolated Chromium.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile,cp} from 'node:fs/promises';
import {resolve} from 'node:path';
const work=resolve('../../work/forecast-'+Date.now());
const root=resolve(work,'extension');
await mkdir(work,{recursive:true});await mkdir('evidence/extension',{recursive:true});
await cp(resolve('extension'),root,{recursive:true});
const testManifest=JSON.parse(await readFile(resolve(root,'manifest.json'),'utf8'));
testManifest.host_permissions.push('<all_urls>'); // Emulate activeTab in this isolated test copy, as tests/extension.mjs does.
await writeFile(resolve(root,'manifest.json'),JSON.stringify(testManifest));
const service=spawn('python',['server.py','--port','4393','--db',resolve(work,'world.db')],{windowsHide:true,stdio:'pipe',env:{...process.env,FUTURE_MODE_GENERATION:'disabled'}});
let context;
try{
  let token;
  for(let i=0;i<80;i++){try{token=(await (await fetch('http://127.0.0.1:4393/api/extension-pairing')).json()).token;if(token)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  assert.ok(token,'Local test server started');
  context=await chromium.launchPersistentContext(resolve(work,'profile'),{channel:'chromium',headless:true,viewport:{width:1440,height:960},args:[`--disable-extensions-except=${root}`,`--load-extension=${root}`]});
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
  const id=worker.url().split('/')[2];
  const options=await context.newPage();await options.goto(`chrome-extension://${id}/options.html`);
  await options.getByLabel('Local service port').fill('4393');await options.getByLabel('Pairing key').fill(token);
  await options.getByRole('button',{name:'Save and test connection'}).click();
  await options.getByText('Connected.').waitFor();
  // Forecast source setting: rejects anything but owner/name, and confirms a real forecast repo.
  await options.getByLabel('Forecast repository').fill('https://evil.example/x');
  await options.getByRole('button',{name:'Save and test forecast'}).click();
  await options.getByText('Use the form owner/repository').waitFor();
  await options.getByLabel('Forecast repository').fill('katoceaser/future-predictor-forecasts');
  await options.getByRole('button',{name:'Save and test forecast'}).click();
  await options.getByText(/Forecast found: \d+ sites/).waitFor({timeout:15000});
  console.log('settings: '+await options.locator('#forecast-result').innerText());
  for(const [url,expect] of [['https://github.com/microsoft/playwright','list'],['https://en.wikipedia.org/wiki/Web_design','live'],['https://www.example.com/','live']]){
    const page=await context.newPage();await page.goto(url,{waitUntil:'domcontentloaded'});
    await worker.evaluate(async url=>{const tab=(await chrome.tabs.query({})).find(t=>t.url?.startsWith(url));await chrome.scripting.executeScript({target:{tabId:tab.id},files:['content.js']});await chrome.tabs.sendMessage(tab.id,{type:'fm:toggle'});},page.url());
    let frame;for(let i=0;i<100&&!frame;i++){frame=page.frames().find(f=>f.url().includes('/app.html'));if(!frame)await page.waitForTimeout(50);}
    assert.ok(frame,'Overlay opened on '+url);
    const panel=frame.locator('section.forecast');
    await panel.locator('h2, .forecast-note:not(:has-text("Loading"))').first().waitFor({timeout:15000});
    await frame.locator('#portal').waitFor({state:'hidden',timeout:15000});
    if(expect==='list')await panel.locator('.forecast-list li').first().waitFor();
    else await panel.getByText('Read live from this page today').waitFor();
    console.log(url+':\n  '+(await panel.innerText()).replace(/\n+/g,'\n  '));
    await page.screenshot({path:`evidence/extension/forecast-${expect}-${new URL(url).hostname}.png`});
  }
  // Local service offline: a covered site still opens, with the forecast alone and an honest notice.
  service.kill();await new Promise(r=>setTimeout(r,500));
  {
    const page=await context.newPage();await page.goto('https://github.com/microsoft/playwright',{waitUntil:'domcontentloaded'});
    await worker.evaluate(async url=>{const tab=(await chrome.tabs.query({})).find(t=>t.url?.startsWith(url)&&t.active);await chrome.scripting.executeScript({target:{tabId:tab.id},files:['content.js']});await chrome.tabs.sendMessage(tab.id,{type:'fm:toggle'});},page.url());
    let frame;for(let i=0;i<100&&!frame;i++){frame=page.frames().find(f=>f.url().includes('/app.html'));if(!frame)await page.waitForTimeout(50);}
    await frame.locator('.forecast-offline').waitFor({timeout:30000});
    await frame.locator('#portal').waitFor({state:'hidden',timeout:15000});
    assert.ok(await frame.locator('.forecast-list li').count()>0,'Forecast shown while offline');
    assert.ok(!(await frame.locator('.workspace').isVisible()),'Research tools hidden while offline');
    console.log('offline:\n  '+(await frame.locator('.forecast-offline').innerText()));
    await page.screenshot({path:'evidence/extension/forecast-offline.png'});
    await frame.getByRole('button',{name:'Return to present',exact:true}).first().click();
    await page.locator('#future-mode-host').waitFor({state:'detached'});
  }
  console.log('PASS forecast panel');
}finally{await context?.close();service.kill();}
