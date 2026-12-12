const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
const extensionMode=Boolean(globalThis.chrome?.runtime?.id);
let entryContext=null, siteRenderer=null, hypothesisRenderer=null, currentQuery="";
async function extensionMessage(message){const response=await chrome.runtime.sendMessage(message);if(!response.ok)throw new Error(response.error);return response.result;}
let future = false, scenario = 'baseline', address = 'google.com', selected = null, state, page, view = 'browser', history = [], activeRequest = 0;

async function api(path, data) {
  if(extensionMode)return extensionMessage({type:'fm:api',path,data});
  const response = await fetch(path, data === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed');
  return result;
}
function status(text) { $('status').textContent = text; }
function guard(fn) { return async (...args) => { try { await fn(...args); } catch (e) { status(e.message); const form=$('dialog').open && $('dialog-body').querySelector('form'); if(form){let p=form.querySelector('.inline-error');if(!p){p=document.createElement('p');p.className='inline-error';p.setAttribute('role','alert');form.append(p);}p.textContent=e.message;} } }; }
function badge(label) { return `<span class="badge ${label.toLowerCase()}">${esc(label)}</span>`; }
function formatClock(iso) { return new Intl.DateTimeFormat('en-US',{timeZone:zone,month:'short',day:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date(iso)); }
async function clock() { const c=await api('/api/clock?zone='+encodeURIComponent(zone));$('present-clock').textContent=formatClock(c.present);$('future-clock').textContent=formatClock(c.future);$('timezone').textContent=c.zone;$('clock-adjustment').hidden=!c.adjustments.length;$('clock-adjustment').textContent=c.adjustments.join('; '); }
async function refreshState() { state=await api('/api/state');$('scenario').innerHTML=state.scenarios.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');$('scenario').value=scenario;$('saved-count').textContent=state.discoveries.length;$('engine-status').textContent='Local model hypotheses / MiroFish agent engine not connected'; }
function setMode(value) { future=value;document.body.classList.toggle('future',future);$('mode').textContent=future?'Return to present':'Enter future';$('mode-label').textContent=future?'Future mode / simulation':'Present mode'; }
function modal(title,html) { $('dialog-title').textContent=title;$('dialog-body').innerHTML=html;$('dialog').showModal(); }
function resetInspector() { selected=null;$('inspector').innerHTML='<div class="inspector-heading"><h2>Evidence inspector</h2>'+badge('No selection')+'</div><p>Select a projected claim to inspect its evidence, assumptions and revisions.</p><section><h3>Local prototype</h3><p>Scenario outcomes use explicit illustrative rules. MiroFish ingestion code is reused; its agent simulation is not connected.</p></section>'; }

async function navigate(next=address,record=true) {
  view='browser';if(record && next!==address)history.push({address,query:currentQuery});if(next!==address)currentQuery='';address=next;$('address').value=address;$('back').disabled=!history.length;
  document.querySelectorAll('[data-address]').forEach(b=>b.classList.toggle('selected',b.dataset.address===address));
  selected=null;resetInspector();await renderBrowser();
}
async function renderBrowser(query=currentQuery) {
  if (extensionMode && query.trim().toLowerCase() === 'playwreight') query = 'playwright';
  currentQuery=query;
  const request=++activeRequest,started=performance.now();
  const result=await api('/api/page?'+new URLSearchParams({address,scenario,query,zone}));
  if(request!==activeRequest)return;
  page=result;
  if(!future){renderPresent();return;}
  if(extensionMode)$('site-scenario')?.remove();
  $('canvas').innerHTML=`<div class="page-top">${badge(page.classification)}<span class="meta">${esc(page.scenario.name)} / Revision ${page.scenario.revision}</span></div><h1>${esc(page.title)}</h1><p class="intro">${page.kind==='Unknown'?'No supported template or verified projection exists for this destination. Return to Present Mode to research it.':'Explore conditional outcomes for AI developer tools. Every destination reads the same persistent world.'}</p>
    ${page.kind==='Search'?'<form id="search" class="search"><label class="sr-only" for="query">Search projected information</label><input id="query" placeholder="Search browser automation, Playwright, Stagehand…" value="'+esc(query)+'"><button>Search</button></form>':''}
    <div class="claim-list">${page.claims.map(c=>`<article class="claim" data-claim="${c.id}"><h2><button class="claim-open" data-inspect="${c.id}">${esc(c.entity_name)}</button></h2><p>${esc(c.text)}</p><div class="claim-actions">${badge(c.classification)}<button data-inspect="${c.id}">Inspect evidence</button><button data-visit="github.com/${c.entity_id==='mirofish'?'666ghj/MiroFish':c.entity_id==='stagehand'?'browserbase/stagehand':'microsoft/playwright'}">Open projected repository</button></div>${c.conflict?'<p class="conflict">Contradictory evidence is awaiting review.</p>':''}</article>`).join('') || '<p class="empty">No matching projected claims. Try a supported destination or a broader search.</p>'}</div>
    <section class="experiment"><h2>Change the assumption</h2><p>Compare a different adoption pace at the same future date.</p><form id="update-form"><label>Adoption pace<select id="adoption"><option value="slow">Slow</option><option value="steady">Steady</option><option value="fast">Fast</option></select></label><button>Recalculate scenario</button><button type="button" id="compare">Compare with baseline</button></form></section><p class="simulation-note">${esc(page.notice)} Local rule-based experiment; no calibrated forecast or invented future publication.</p>`;
  if(extensionMode) siteRenderer({page,query,entry:entryContext,entities:state.entities,canvas:$('canvas'),modal,navigate});
  $('adoption').value=page.scenario.adoption;
  $('update-form').onsubmit=guard(async e=>{e.preventDefault();await api('/api/update',{scenario,adoption:$('adoption').value});status('Scenario update queued. The last coherent projection remains available.');await pollJobs();});
  $('compare').onclick=guard(compare);
  if($('search'))$('search').onsubmit=guard(async e=>{e.preventDefault();await renderBrowser($('query').value);});
  $('canvas').querySelectorAll('[data-inspect]').forEach(b=>b.onclick=guard(()=>inspect(b.dataset.inspect)));
  $('canvas').querySelectorAll('[data-visit]').forEach(b=>b.onclick=guard(()=>navigate(b.dataset.visit)));
  if(extensionMode)hypothesisRenderer({page,query,entry:entryContext,api,inspect,modal});
  status(`${page.cached?'Cached projection':'Projection loaded'} / ${Math.round(performance.now()-started)} ms`);
}
function restoreResearchView() {
  if (!extensionMode) return;
  const workstation = $('canvas').closest('.workstation');
  delete workstation.dataset.site;
  workstation.classList.remove('site-dark', 'tools-open', 'evidence-open');
  workstation.querySelector('.tether').append($('future-clock').parentElement);
  $('site-scenario')?.remove();
}

function presentLink() { try{const u=new URL(address.includes('://')?address:'https://'+address);if(u.protocol!=='https:' || u.username || u.password || u.hostname.endsWith('.local'))return '';return u.href;}catch{return '';} }
function renderPresent() {
  const link=presentLink();
  $('canvas').innerHTML=`<div class="page-top">${badge('Observed')}<span class="meta">Research in the present</span></div><h1>Start with what exists.</h1><p class="intro">Inspect current sources, then enter a clearly labeled projection two calendar years ahead.</p><div class="welcome-line"></div>${link?`<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open ${esc(address)} on the real web</a></p>`:'<p>This internal destination is available in Future Mode.</p>'}<p class="meta">Real websites open in a separate tab. The source snapshots below are observations from this build, not a live news feed.</p><div class="present-sources">${state.entities.filter(e=>e.kind==='repository').map(e=>`<article class="present-source"><h2>${esc(e.name)}</h2><p>Public upstream repository. Inspect its current implementation and license.</p><a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">Read current source</a> <button data-observed="${e.id}-trajectory">Inspect saved observation</button></article>`).join('')}</div>`;
  $('canvas').querySelectorAll('[data-observed]').forEach(b=>b.onclick=guard(()=>inspect(b.dataset.observed,true)));
  status('Present Mode / external research links are real destinations');
}
async function inspect(id,observedOnly=false) {
  selected=id;const data=await api('/api/claim?'+new URLSearchParams({id,scenario}));const c=data.claim;
  document.querySelectorAll('.claim').forEach(el=>el.classList.toggle('selected',el.dataset.claim===id));
  $('inspector').innerHTML=`<div class="inspector-heading"><h2>${observedOnly?'Observed sources':esc(c.entity_name)}</h2>${badge(observedOnly?'Observed':c.classification)}</div>${observedOnly?'':`<p>${esc(c.text)}</p><p class="meta">${esc(c.uncertainty)}</p>${c.conflict?'<p class="conflict">Contradiction preserved. No evidence was silently replaced.</p>':''}<section><h3>Assumptions</h3><ul>${c.assumptions.map(a=>'<li>'+esc(a)+'</li>').join('')}</ul></section>`}<section><h3>Evidence</h3>${data.evidence.map(e=>`<div class="evidence-item">${badge(e.classification)}<p><a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(e.title)}</a></p><p>${esc(e.content)}</p><small>${e.retrieved_at?'Retrieved '+esc(new Date(e.retrieved_at).toLocaleDateString()):'User supplied; not independently verified'}</small></div>`).join('')}</section>${observedOnly?'':`<section><h3>Dependencies</h3><p>${c.dependencies.length?esc(c.dependencies.join(', ')):'No upstream projected claim.'}</p></section><section><h3>Revision history</h3><ol>${data.history.map(r=>`<li>Revision ${r.body.revision}: ${esc(r.reason)}</li>`).join('')}</ol><p class="meta">${esc(c.change_note)}</p></section><div class="inspector-actions"><button id="save-claim">Save discovery</button><button id="bring-back" class="primary">Bring Back to present</button><button id="add-evidence">Add research evidence</button></div>`}`;
  if(observedOnly)return;
  if (extensionMode) {
    const workstation = $('canvas').closest('.workstation');
    if (workstation.dataset.site) {
      workstation.classList.add('evidence-open');
      const close = document.createElement('button');
      close.textContent = 'Close evidence';
      close.className = 'close-evidence';
      close.onclick = () => workstation.classList.remove('evidence-open');
      $('inspector').prepend(close);
    }
  }
  const actions=$('inspector').querySelector('.inspector-actions');
  $('inspector').insertBefore(actions,$('inspector').querySelector('section'));
  $('save-claim').onclick=guard(async()=>{await api('/api/save',{claim_id:id,scenario});await refreshState();status('Discovery saved with its evidence and revision.');});
  $('bring-back').onclick=guard(async()=>{const p=await api('/api/bring-back',{claim_id:id,scenario});await refreshState();if(!extensionMode){setMode(false);await navigate(address,false);}showPlan(p);status('Research plan saved. No real-world actions executed.');});
  $('add-evidence').hidden=Boolean(c.generated);
  $('add-evidence').onclick=()=>evidenceDialog(c);
}
function evidenceDialog(claim) {
  modal('Add research evidence',`<form id="evidence-form" class="dialog-form"><p>Notes remain Unknown until independently verified. Contradictions stay visible.</p><label>Source URL<input id="evidence-url" type="url" required placeholder="https://…"></label><label>What did you find?<textarea id="evidence-content" required maxlength="20000"></textarea></label><label>Relationship to this projection<select id="stance"><option value="context">Adds context</option><option value="supports">Supports</option><option value="contradicts">Contradicts</option></select></label><button class="primary">Save evidence and reconcile</button></form>`);
  $('evidence-form').onsubmit=guard(async e=>{e.preventDefault();await api('/api/evidence',{scenario,entity:claim.entity_id,url:$('evidence-url').value,content:$('evidence-content').value,stance:$('stance').value});$('dialog').close();status('Evidence saved. Dependent claims are being reconciled.');await pollJobs();});
}
function showPlan(p) {
  modal(p.title,`<p class="meta">Saved from revision ${p.revision}. ${esc(p.execution)}</p>${[['Discovery',p.discovery],['Assumptions',p.assumptions],['Supporting evidence',p.evidence.map(e=>e.title+': '+e.content)],['Still speculative',p.speculative],['What to do today',p.today],['Test before investing',p.tests],['Research plan',p.plan]].map(([title,value])=>`<section class="plan-section"><h3>${title}</h3>${Array.isArray(value)?'<ul>'+value.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':'<p>'+esc(value)+'</p>'}</section>`).join('')}<button id="download-plan">Download plan as JSON</button>`);
  $('download-plan').onclick=()=>{const blob=new Blob([JSON.stringify(p,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='future-mode-plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
}
async function compare() { const base=await api('/api/page?'+new URLSearchParams({address:'google.com',scenario:'baseline',zone}));modal('Compare at the same horizon',`<p>Both scenarios use the permanent two-year tether. These are conditional descriptions, not probabilities.</p>${page.claims.map(c=>`<section class="plan-section"><h3>${esc(c.entity_name)}</h3><p><strong>Baseline:</strong> ${esc(base.claims.find(b=>b.id===c.id)?.text||'No baseline claim')}</p><p><strong>${esc(page.scenario.name)}:</strong> ${esc(c.text)}</p></section>`).join('')}`); }
async function pollJobs() { const oldRevision=page?.scenario.revision;await refreshState();const running=state.jobs.filter(j=>['queued','running'].includes(j.status));if(running.length){status('Reconciling scenario / previous projection remains visible');return;}const current=state.scenarios.find(s=>s.id===scenario);if(page && view==='browser' && future && current?.revision!==oldRevision){await renderBrowser();if(selected)await inspect(selected);status('Validated local revision published.');}const issue=state.jobs.find(j=>['conflict','failed','interrupted'].includes(j.status));if(issue)status('An update needs attention: '+(issue.body.error||issue.status)); }
$('mode').onclick=guard(async()=>{if(extensionMode){window.dispatchEvent(new Event('fm:return'));return;}setMode(!future);resetInspector();await renderBrowser();});
$('navigation').onsubmit=guard(async e=>{e.preventDefault();await navigate($('address').value.trim());});
$('back').onclick=guard(async()=>{const previous=history.pop();await navigate(previous?.address||'google.com',false);if(previous?.query)await renderBrowser(previous.query);});
document.querySelectorAll('[data-address]').forEach(b=>b.onclick=guard(()=>navigate(b.dataset.address)));
$('scenario').onchange=guard(async()=>{scenario=$('scenario').value;await navigate(address,false);});
$('close-dialog').onclick=()=>$('dialog').close();
$('new-scenario').onclick=()=>{modal('New experiment','<form id="branch-form" class="dialog-form"><p>Explore a different assumption at the same projected date.</p><label>Name<input id="branch-name" required maxlength="80" placeholder="Faster adoption"></label><label>Adoption pace<select id="branch-adoption"><option value="fast">Fast</option><option value="steady">Steady</option><option value="slow">Slow</option></select></label><button class="primary">Create experiment</button></form>');$('branch-form').onsubmit=guard(async e=>{e.preventDefault();const r=await api('/api/scenarios',{name:$('branch-name').value,adoption:$('branch-adoption').value});scenario=r.id;await refreshState();$('dialog').close();setMode(true);await navigate(address,false);});};
$('saved').onclick=guard(async()=>{view='saved';restoreResearchView();activeRequest++;await refreshState();resetInspector();$('canvas').innerHTML='<h1>Saved discoveries</h1><p class="intro">Historical snapshots preserve what you saw, even when the world changes.</p>'+state.discoveries.map(d=>`<article class="claim"><h2>${esc(d.claim.entity_name)}</h2>${badge(d.claim.classification)}<p>${esc(d.claim.text)}</p><p class="meta">Saved revision ${d.claim.revision} / ${esc(new Date(d.saved_at).toLocaleString())}</p><button data-snapshot="${d.id}">Inspect saved snapshot</button></article>`).join('')+(state.discoveries.length?'':'<p class="empty">Select a projected claim and choose Save discovery.</p>');$('canvas').querySelectorAll('[data-snapshot]').forEach(b=>b.onclick=()=>{const d=state.discoveries.find(x=>x.id===b.dataset.snapshot);modal('Saved evidence and assumptions',`<p>${esc(d.claim.text)}</p><ul>${d.claim.assumptions.map(a=>'<li>'+esc(a)+'</li>').join('')}</ul>${d.evidence.map(e=>'<section class="plan-section">'+badge(e.classification)+'<p>'+esc(e.content)+'</p></section>').join('')}`);});});
$('plans').onclick=guard(async()=>{view='plans';restoreResearchView();activeRequest++;await refreshState();resetInspector();$('canvas').innerHTML='<h1>Bring Back plans</h1><p class="intro">Saved research proposals. Execution requires separate authorization.</p>'+state.plans.map(p=>`<article class="claim"><h2>${esc(p.title)}</h2><p>${esc(p.discovery)}</p><button data-plan="${p.id}">Open research plan</button></article>`).join('')+(state.plans.length?'':'<p class="empty">Inspect a projected claim and choose Bring Back to present.</p>');$('canvas').querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>showPlan(state.plans.find(p=>p.id===b.dataset.plan)));});
if (extensionMode) {
  $('tools').onclick = () => {
    const expanded = $('canvas').closest('.workstation').classList.toggle('tools-open');
    $('tools').setAttribute('aria-expanded', expanded);
  };
}
try{
  if(extensionMode){await import('./frame.js');siteRenderer=(await import('./site-view.js')).renderSite;hypothesisRenderer=(await import('./hypothesis-view.js')).generateHypothesis;entryContext=await extensionMessage({type:'fm:context'});window.dispatchEvent(new CustomEvent('fm:context-ready',{detail:entryContext}));setMode(true);address=entryContext.address;$('address').value=address;}
  await refreshState();await clock();
  if(extensionMode)await renderBrowser(entryContext.query);else await navigate(address,false);
  window.dispatchEvent(new Event('fm:ready'));
}catch(error){status(error.message);window.dispatchEvent(new CustomEvent('fm:failed',{detail:error.message}));}
setInterval(guard(clock),1000);
setInterval(guard(pollJobs),2500);
