const port=document.getElementById('port'),token=document.getElementById('token'),motion=document.getElementById('motion');
chrome.storage.local.get(['port','token','motion']).then(saved=>{port.value=saved.port||4388;token.value=saved.token||'';motion.checked=saved.motion!==false;updateLink();});
function updateLink(){document.getElementById('pairing-link').href='http://127.0.0.1:'+Number(port.value)+'/extension-setup';}
port.oninput=updateLink;
document.getElementById('settings').onsubmit=async event=>{event.preventDefault();const result=document.getElementById('result');result.textContent='Checking local connection…';try{const response=await chrome.runtime.sendMessage({type:'fm:settings',port:Number(port.value),token:token.value.trim(),motion:motion.checked});result.textContent=response.ok?'Connected. Open a research page and toggle Future Mode.':response.error;}catch(error){result.textContent=error.message;}};

const forecastRepo=document.getElementById('forecast-repo');
chrome.storage.local.get('forecastRepo').then(saved=>{forecastRepo.value=saved.forecastRepo||'';});
document.getElementById('forecast-source').onsubmit=async event=>{
  event.preventDefault();const result=document.getElementById('forecast-result');result.textContent='Checking the forecast…';
  const response=await chrome.runtime.sendMessage({type:'fm:forecast-source',repo:forecastRepo.value});
  result.textContent=response.ok?`Forecast found: ${response.result.pages} sites, made ${response.result.made}.`:response.error;
};