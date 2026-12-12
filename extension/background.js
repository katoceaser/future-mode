const ORIGIN=chrome.runtime.getURL('');
const READ=new Set(['/api/clock','/api/state','/api/page','/api/claim','/api/hypothesis']);
const WRITE=new Set(['/api/scenarios','/api/evidence','/api/update','/api/save','/api/bring-back','/api/hypothesis']);
const storageReady=chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
const entranceImages = new Map();

async function captureEntrance(tabId, windowId) {
  const active = (await chrome.tabs.query({active:true, windowId}))[0];
  if (active?.id !== tabId) return;
  try {
    const image = await chrome.tabs.captureVisibleTab(windowId, {format:'png'});
    const current = (await chrome.tabs.query({active:true, windowId}))[0];
    if (current?.id !== tabId) return;
    const ticket = Symbol();
    entranceImages.set(tabId, {image, ticket});
    setTimeout(() => { if (entranceImages.get(tabId)?.ticket === ticket) entranceImages.delete(tabId); }, 15000);
  } catch {
    // Capture restrictions or rapid repeated toggles use the normal reveal.
  }
}

async function settings(){await storageReady;return {port:4388,motion:true,...await chrome.storage.local.get(['port','token','motion'])};}
function validatePort(port){if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Use a local port between 1024 and 65535.');}
async function request(path,data){
  const cfg=await settings();validatePort(cfg.port);
  if(!cfg.token)throw new Error('Pair this extension with the local service in settings first.');
  const u=new URL(path,'http://127.0.0.1:'+cfg.port);
  if(u.origin!=='http://127.0.0.1:'+cfg.port || !(data===undefined?READ:WRITE).has(u.pathname))throw new Error('Unsupported service request.');
  const response=await fetch(u.href,{method:data===undefined?'GET':'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+cfg.token},body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(12000)});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Local service rejected the request.');return result;
}

// Public monthly forecasts from the Future Predictor (github.com/katoceaser/future-predictor-forecasts).
const FORECASTS='https://raw.githubusercontent.com/katoceaser/future-predictor-forecasts/main/';
let forecastCache=null;
async function loadForecasts(){
  if(forecastCache&&Date.now()-forecastCache.at<3600000)return forecastCache;
  const get=async name=>{const r=await fetch(FORECASTS+name,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error('Forecast unavailable.');return r.json();};
  const [forecast,pages]=await Promise.all([get('forecasts/latest.json'),get('pages.json')]);
  forecastCache={at:Date.now(),forecast,pages};return forecastCache;
}
const bare=address=>address.replace(/^www\./,'').replace(/\/+$/,'');
async function forecastFor(address){
  const {forecast,pages}=await loadForecasts();
  const here=bare(address);
  // Longest page address that this page sits under: github.com/microsoft/playwright beats github.com.
  let best=null;
  for(const page of pages){
    const u=new URL(page.url),key=bare(u.hostname+u.pathname);
    if(forecast.pages[page.id]&&(here===key||here.startsWith(key+'/'))&&(!best||key.length>best.key.length))best={key,page};
  }
  return {made:forecast.made,target:forecast.target,model:forecast.model,covered:Object.keys(forecast.pages).length,
    page:best?{url:best.page.url,exact:best.key===here,facts:forecast.pages[best.page.id]}:null};
}

export async function toggle(tab){
  if(!tab.id || !/^https?:\/\//.test(tab.url||'')){
    await chrome.action.setBadgeText({tabId:tab.id,text:'!'});
    await chrome.action.setTitle({tabId:tab.id,title:'Future Mode works on ordinary HTTP(S) pages. Chrome settings and store pages are restricted.'});
    return;
  }
  try{
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['content.js']});
    await chrome.tabs.sendMessage(tab.id,{type:'fm:toggle'});
  }catch{
    await chrome.action.setBadgeText({tabId:tab.id,text:'!'});
    await chrome.action.setTitle({tabId:tab.id,title:'Chrome does not allow Future Mode on this page. Try a public research page.'});
  }
}
chrome.action.onClicked.addListener(toggle);
chrome.tabs.onRemoved.addListener(tabId=>{entranceImages.delete(tabId);chrome.storage.session.remove('tab-'+tabId);});
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  (async()=>{
    if(sender.id!==chrome.runtime.id)throw new Error('Unknown sender.');
    const fromOptions=sender.url===ORIGIN+'options.html';
    const fromFrame=sender.url?.split('#')[0]===ORIGIN+'app.html';
    const tabId=sender.tab?.id;
    if(message.type==='fm:settings' && fromOptions){
      validatePort(message.port);
      if(typeof message.token!=='string'||message.token.length<20||message.token.length>200)throw new Error('Paste the local pairing key.');
      await chrome.storage.local.set({port:message.port,token:message.token,motion:message.motion!==false});
      await request('/api/state');return {connected:true};
    }
    if(message.type==='fm:open-settings' && (fromFrame||fromOptions)){await chrome.runtime.openOptionsPage();return {};}
    if(message.type==='fm:enter' && tabId && sender.frameId===0 && /^https?:\/\//.test(sender.url||'')){
      const u=new URL(sender.url);const supportedSearch=['google.com','www.google.com'].includes(u.hostname);
      // Discard arbitrary query strings. Supported page snapshots remain local to the extension.
      const context={address:u.hostname+u.pathname,query:supportedSearch?(u.searchParams.get('q')||'').slice(0,300):'',title:String(message.title||'').slice(0,200),motion:(await settings()).motion,seen:Boolean((await chrome.storage.session.get('seen')).seen)};
      entranceImages.delete(tabId);
      if (context.motion && !message.reducedMotion) await captureEntrance(tabId, sender.tab.windowId);
      if ((supportedSearch || u.hostname === 'github.com') && message.snapshot) {
        // Captured page content stays in this tab's extension session.
        const snapshot = message.snapshot;
        if (JSON.stringify(snapshot).length <= 32000) context.snapshot = snapshot;
      }
      await chrome.storage.session.set({['tab-'+tabId]:context,seen:true});
      await chrome.action.setBadgeText({tabId,text:'+2y'});
      await chrome.action.setBadgeBackgroundColor({tabId,color:'#265c79'});
      return context;
    }
    if(message.type==='fm:exit' && tabId && (fromFrame||sender.frameId===0)){
      entranceImages.delete(tabId);
      await chrome.storage.session.remove('tab-'+tabId);await chrome.action.setBadgeText({tabId,text:''});
      if(fromFrame)await chrome.tabs.sendMessage(tabId,{type:'fm:close'},{frameId:0});return {};
    }
    if(!fromFrame || !tabId)throw new Error('Open Future Mode using its toolbar toggle.');
    const context=(await chrome.storage.session.get('tab-'+tabId))['tab-'+tabId];
    if(!context)throw new Error('This Future Mode session has ended. Toggle it on again.');
    if(message.type==='fm:entrance-image'){
      const image=entranceImages.get(tabId)?.image;
      entranceImages.delete(tabId);
      return {image};
    }
    if(message.type==='fm:context'){
      await chrome.tabs.sendMessage(tabId,{type:'fm:frame-connected'},{frameId:0});
      return context;
    }
    if(message.type==='fm:motion'){await chrome.storage.local.set({motion:message.enabled===true});return {};}
    if(message.type==='fm:api')return await request(message.path,message.data);
    if(message.type==='fm:forecast')return await forecastFor(context.address);
    throw new Error('Unknown extension request.');
  })().then(result=>respond({ok:true,result})).catch(error=>respond({ok:false,error:error.name==='TimeoutError'?'The local service timed out. Retry or return to present.':error.message==='Failed to fetch'?'Local service is offline. Start Future Mode, then retry.':error.message}));
  return true;
});
