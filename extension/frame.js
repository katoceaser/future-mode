import {gsap, ShaderMount, lensDistortionFragmentShader} from './motion-vendor.js';
import {createEdgeEnergy} from './edge-energy.js';

const portal = document.getElementById('portal');
const dateLabel = document.getElementById('portal-date');
const status = document.getElementById('portal-status');
const content = portal.querySelector('.portal-content');
const workstation = document.querySelector('.workstation');
const edgeEnergy = createEdgeEnergy(document.querySelector('.edge-atmosphere'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const today = new Date();
const target = new Date(today);
const month = target.getMonth();
target.setFullYear(target.getFullYear() + 2);
if (target.getMonth() !== month) target.setDate(0);
const dateFormat = new Intl.DateTimeFormat(undefined, {month:'long', day:'numeric', year:'numeric'});
const endpointFormat = new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric', year:'numeric'});
document.getElementById('portal-from').textContent = endpointFormat.format(today);
document.getElementById('portal-to').textContent = endpointFormat.format(target);

let ambient = true;
let ready = false;
let completed = false;
let failed = false;
let disposed = false;
let revealing = false;
let exiting = false;
let timeline;
let shader;
let surface;
const clock = {progress:0};

async function message(type, extra = {}) {
  const reply = await chrome.runtime.sendMessage({type, ...extra});
  if (!reply.ok) throw new Error(reply.error);
  return reply.result;
}
function returnToPresent() {
  if (exiting) return;
  exiting = true;
  edgeEnergy.setActive(false);
  const finish = () => {cleanup(); message('fm:exit');};
  if (!portal.hidden || !ambient || reducedMotion.matches) {finish(); return;}
  document.body.classList.add('returning');
  document.documentElement.classList.add('returning');
  const passage = document.createElement('div');
  passage.className = 'return-passage';
  passage.innerHTML = '<div class="return-band" aria-hidden="true"></div><div class="return-caption"><span>Returning to present</span><time></time></div>';
  document.body.append(passage);
  const date = passage.querySelector('time');
  const rewind = {progress:1};
  date.textContent = dateFormat.format(target);
  timeline = gsap.timeline({onComplete:finish});
  timeline.to(workstation, {scaleX:0.018, scaleY:1.08, skewY:6, filter:'blur(4px)', transformOrigin:'50% '+(scrollY + innerHeight / 2)+'px', duration:1.1, ease:'power3.inOut'}, 0);
  timeline.to('.edge-atmosphere', {opacity:0, duration:0.45}, 0);
  timeline.fromTo('.return-band', {opacity:0, scaleX:0.1, scaleY:0.65}, {opacity:0.9, scaleX:1, scaleY:1.1, duration:0.8, ease:'power2.in'}, 0.15);
  timeline.fromTo('.return-caption', {opacity:0, y:8}, {opacity:1, y:0, duration:0.35}, 0.25);
  timeline.to(rewind, {progress:0, duration:1.15, ease:'power3.inOut', onUpdate:() => {
    date.textContent = dateFormat.format(new Date(today.getTime() + (target - today) * rewind.progress));
  }}, 0.15);
  timeline.to(workstation, {opacity:0, duration:0.18}, 0.95);
  timeline.to('.return-band', {scaleX:0, opacity:0, duration:0.5, ease:'power3.out'}, 1.05);
  timeline.to('.return-caption', {opacity:0, filter:'blur(3px)', duration:0.3}, 1.35);
}
function updateDate() {
  dateLabel.textContent = dateFormat.format(new Date(today.getTime() + (target - today) * clock.progress));
  portal.style.setProperty('--travel', clock.progress);
}
function releaseSurface() {
  shader?.dispose();
  shader = null;
  surface?.remove();
  surface = null;
}
function cleanup() {
  disposed = true;
  edgeEnergy.dispose();
  timeline?.kill();
  releaseSurface();
}
function applyMotion() {
  const still = !ambient || reducedMotion.matches;
  document.body.classList.toggle('still', still);
  edgeEnergy.setActive(!still && revealing && !exiting && !disposed);
  const button = document.getElementById('ambient');
  button.textContent = still ? 'Motion off' : 'Motion on';
  button.setAttribute('aria-pressed', String(!still));
}
function reveal() {
  if (!ready || !completed || failed || disposed || revealing) return;
  revealing = true;
  edgeEnergy.arrive();
  edgeEnergy.setActive(ambient && !reducedMotion.matches);
  document.documentElement.classList.remove('portal-opening');
  const finish = () => {
    portal.hidden = true;
    releaseSurface();
    gsap.set(workstation, {clearProps:'clipPath,filter,transform,transformOrigin'});
    (document.getElementById('query') || document.getElementById('canvas')).focus({preventScroll:true});
  };
  if (!ambient || reducedMotion.matches) { finish(); return; }
  // Reveal the real interactive future document beneath the refracted source.
  timeline = gsap.timeline({onComplete:finish});
  timeline.fromTo(workstation, {clipPath:'inset(0 49.8% 0 49.8% round 32px)', filter:'blur(3px)', scale:1.12, transformOrigin:'50% 40vh'},
    {clipPath:'inset(0 0% 0 0% round 0px)', filter:'blur(0px)', scale:1, duration:0.85, ease:'power3.out'}, 0);
  timeline.to(portal, {opacity:0, duration:0.8, ease:'power2.inOut'}, 0.05);
}
function skipMotion() {
  if (exiting) {cleanup(); message('fm:exit'); return;}
  if (portal.hidden || failed || disposed) return;
  timeline?.kill();
  releaseSurface();
  clock.progress = 1;
  updateDate();
  gsap.set(content, {opacity:1, y:0, filter:'none'});
  completed = true;
  revealing = false;
  reveal();
}

let contextSeen = false;
async function start(context) {
  contextSeen = true;
  ambient = context.motion !== false;
  applyMotion();
  document.getElementById('source-context').textContent = 'From ' + (context.title || context.address) + ' / ' + context.address + (context.query ? ' / Search: ' + context.query : '');
  if (!ambient || reducedMotion.matches) { skipMotion(); return; }
  let image;
  try {
    const capture = await message('fm:entrance-image');
    if (capture.image) {
      image = new Image();
      image.src = capture.image;
      capture.image = null;
      await image.decode();
    }
    if (disposed || failed || reducedMotion.matches || !ambient) return;
    if (image) {
      surface = document.createElement('div');
      surface.className = 'time-surface';
      surface.setAttribute('aria-hidden', 'true');
      portal.prepend(surface);
      const uniforms = {
        u_image:image, u_fit:2, u_scale:1, u_rotation:0, u_originX:0.5, u_originY:0.5,
        u_offsetX:0, u_offsetY:0, u_worldWidth:0, u_worldHeight:0,
        u_spread:0, u_bias:0, u_angle:0, u_perspective:1, u_count:12,
        u_dispersion:0.65, u_dispersionShift:0.35, u_dispersionColor:0,
        u_focusCenter:0.25, u_focusEdges:0, u_swirl:0, u_noise:0,
        u_noiseFrequency:0.3, u_noiseOffset:0, u_lensBulge:0, u_lensCircle:0,
        u_grainMixer:0, u_grainOverlay:0, u_imageX:0, u_imageY:0
      };
      shader = new ShaderMount(surface, lensDistortionFragmentShader, uniforms, {alpha:false}, 0, 0, 1, 2073600);
      surface.querySelector('canvas').addEventListener('webglcontextlost', event => {
        event.preventDefault();
        skipMotion();
      }, {once:true});
      portal.dataset.renderer = 'paper-lens';
    }
  } catch {
    releaseSurface();
    portal.dataset.renderer = 'fade';
  } finally {
    image = null;
  }
  if (disposed || failed || completed) return;
  const bend = {bulge:0, spread:0, swirl:0};
  const renderBend = () => shader?.setUniforms({u_lensBulge:bend.bulge, u_spread:bend.spread, u_swirl:bend.swirl});
  gsap.set(content, {opacity:0, y:16, filter:'blur(6px)'});
  status.textContent = 'Traveling two calendar years ahead';
  timeline = gsap.timeline({onComplete:() => {
    completed = true;
    status.textContent = ready ? 'Arriving' : 'Preparing your projection…';
    reveal();
  }});
  timeline.to(bend, {bulge:0.45, spread:0.012, duration:0.85, ease:'power2.inOut', onUpdate:renderBend}, 0.12);
  timeline.to(bend, {bulge:-0.65, spread:0.09, swirl:0.08, duration:1.35, ease:'power3.inOut', onUpdate:renderBend}, 0.85);
  timeline.to(clock, {progress:1, duration:2.6, ease:'power3.inOut', onUpdate:updateDate}, 0.2);
  timeline.to(content, {opacity:1, y:0, filter:'blur(0px)', duration:0.7, ease:'power2.out'}, 0.6);
  timeline.to(portal, {'--shade':0.85, duration:0.8, ease:'power2.inOut'}, 0.3);
  // After the opening bend, accelerate through the captured page into arrival.
  if (surface) {
    timeline.to(surface, {scale:1.08, duration:0.35, ease:'power1.in'}, 1.95);
    timeline.to(surface, {scale:5.5, filter:'blur(5px)', duration:0.65, ease:'power3.in'}, 2.3);
    timeline.to(surface, {opacity:0.15, duration:0.25, ease:'power1.in'}, 2.7);
  }
  timeline.to(portal, {'--shade':0.5, duration:0.55, ease:'power2.in'}, 2.3);
  timeline.to(bend, {spread:0.16, swirl:0.015, duration:0.65, ease:'power3.in', onUpdate:renderBend}, 2.3);
}

document.getElementById('ambient').onclick = async () => {
  ambient = !ambient;
  applyMotion();
  if (!ambient) skipMotion();
  await message('fm:motion', {enabled:ambient});
};
document.getElementById('cancel-portal').onclick = returnToPresent;
document.getElementById('setup-portal').onclick = () => message('fm:open-settings');
document.getElementById('retry-portal').onclick = () => location.reload();
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.getElementById('dialog').open) {
    event.preventDefault(); returnToPresent();
  }
});
window.addEventListener('fm:context-ready', event => start(event.detail));
window.addEventListener('fm:return', returnToPresent);
window.addEventListener('message', event => {
  if (event.source === parent && event.data === 'fm:request-exit') returnToPresent();
});
window.addEventListener('fm:ready', () => {ready = true; reveal();});
const forecastResult = new Promise(resolve =>
  window.addEventListener('fm:forecast-result', event => resolve(event.detail.hasPage), {once:true}));
// Without the local research service, a site with a published forecast still opens, showing that forecast alone.
function openForecastOnly(reason) {
  workstation.classList.add('forecast-only');
  const notice = document.createElement('p');
  notice.className = 'forecast-offline';
  notice.textContent = reason + ' Showing the 2028 forecast only; the research tools need the local Future Mode service. ';
  const setup = document.createElement('button');
  setup.textContent = 'Open setup';
  setup.onclick = () => message('fm:open-settings');
  notice.append(setup);
  document.querySelector('section.forecast')?.before(notice);
  completed = true;
  ready = true;
  timeline?.kill();
  reveal();
}
window.addEventListener('fm:failed', async event => {
  failed = true;
  timeline?.kill(); releaseSurface();
  // The forecast is only requested once the page context arrives; its own fetch gives up after 12 seconds.
  const hasForecast = contextSeen && await Promise.race([forecastResult, new Promise(r => setTimeout(r, 15000, false))]);
  if (hasForecast && !disposed && !exiting) { failed = false; openForecastOnly(event.detail); return; }
  portal.classList.add('failed');
  gsap.set(content, {opacity:1, y:0, filter:'none'});
  status.textContent = event.detail;
  document.getElementById('portal-help').hidden = false;
});
reducedMotion.addEventListener('change', () => {applyMotion(); if (reducedMotion.matches) skipMotion();});
window.addEventListener('pagehide', cleanup);
applyMotion();
updateDate();
