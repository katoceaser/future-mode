(() => {
  if(globalThis.__futureModeInstalled)return;
  globalThis.__futureModeInstalled=true;
  function readPage() {
    const google = ['google.com', 'www.google.com'].includes(location.hostname);
    const github = location.hostname === 'github.com';
    if (!google && !github) return null;
    const visible = el => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
    const text = (el, limit = 600) => visible(el) ? el.innerText.replace(/\s+/g, ' ').trim().slice(0, limit) : '';
    const cleanUrl = value => {
      if (!value?.trim() || value.trim().startsWith('#')) return '';
      try {
        let url = new URL(value, location.href);
        if (google && ['google.com', 'www.google.com'].includes(url.hostname)) {
          if (url.pathname !== '/url') return '';
          const destination = url.searchParams.get('url') || url.searchParams.get('q');
          if (!destination) return '';
          url = new URL(destination);
        }
        if (url.protocol !== 'https:' || url.username || url.password) return '';
        return url.origin + url.pathname;
      } catch { return ''; }
    };
    let background = getComputedStyle(document.body).backgroundColor;
    if (background === 'rgba(0, 0, 0, 0)') background = getComputedStyle(document.documentElement).backgroundColor;
    const rgb = background.match(/[0-9.]+/g)?.map(Number);
    const dark = rgb?.length >= 3 && rgb[3] !== 0
      ? rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722 < 110
      : matchMedia('(prefers-color-scheme: dark)').matches;
    const heading = document.querySelector(google ? '#search h3, main h3' : 'main h1');
    const font = getComputedStyle(heading || document.body).fontFamily;
    const main = document.querySelector(google ? '#search' : 'main') || document.body;
    const rect = main.getBoundingClientRect();
    const snapshot = {
      dark, font, left: Math.max(0, Math.round(rect.left)), width: Math.round(rect.width),
      viewport: innerWidth, capturedAt: new Date().toISOString(),
      results: [], files: [], readme: [], about: ''
    };
    if (google) {
      const seen = new Set();
      for (const h3 of document.querySelectorAll('#search h3, main h3')) {
        const anchor = h3.closest('a[href]') || h3.querySelector('a[href]');
        const url = cleanUrl(anchor?.getAttribute('href'));
        if (!url || !visible(h3) || seen.has(url)) continue;
        seen.add(url);
        const block = h3.closest('[data-hveid]') || anchor.parentElement.parentElement;
        snapshot.results.push({
          title: text(h3, 180), url,
          snippet: text(block.querySelector('.VwiC3b, [data-sncf], .IsZvec'), 500)
        });
        if (snapshot.results.length === 8) break;
      }
    } else {
      const aboutHeading = [...document.querySelectorAll('h2')].find(el => el.textContent.trim() === 'About');
      snapshot.about = text(document.querySelector('.f4.my-3, [data-testid="repository-description"]')
        || aboutHeading?.parentElement.querySelector('p'));
      const article = document.querySelector('#readme article, article.markdown-body');
      if (article) snapshot.readme = [...article.querySelectorAll('h1,h2,h3,p,pre')]
        .filter(visible).slice(0, 14).map(el => ({tag: el.tagName.toLowerCase(), text: text(el, 800)}));
      const seen = new Set();
      for (const a of main.querySelectorAll('a[href]')) {
        const url = cleanUrl(a.href);
        if (!url.startsWith(location.origin + location.pathname.replace(/\/$/, '') + '/')) continue;
        if (!/\/(blob|tree)\//.test(url) || !visible(a) || seen.has(url)) continue;
        const name = text(a, 100);
        if (!name) continue;
        seen.add(url);
        snapshot.files.push({name, url, directory: url.includes('/tree/')});
        if (snapshot.files.length === 14) break;
      }
    }
    return snapshot;
  }
  let host=null,dialog=null,previousFocus=null,opening=false,rescue=null,connectionTimer=null,closeTimer=null,frame=null;
  function close(){if(!host)return;clearTimeout(connectionTimer);clearTimeout(closeTimer);closeTimer=null;dialog?.close();host.remove();host=null;dialog=null;rescue=null;frame=null;previousFocus?.focus?.({preventScroll:true});chrome.runtime.sendMessage({type:'fm:exit'}).catch(()=>{});}
  function requestClose(){
    if(closeTimer)return;
    frame?.contentWindow?.postMessage('fm:request-exit',chrome.runtime.getURL('').slice(0,-1));
    closeTimer=setTimeout(close,2400);
  }
  async function open(){
    if(opening)return;opening=true;
    try{
      const response=await chrome.runtime.sendMessage({type:'fm:enter',reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,title:document.title,snapshot:readPage()});
      if(!response.ok)throw new Error(response.error);
      previousFocus=document.activeElement;
      host=document.createElement('div');host.id='future-mode-host';
      const shadow=host.attachShadow({mode:'closed'});
      const style=document.createElement('style');
      style.textContent=':host{all:initial!important}dialog{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:hidden}dialog::backdrop{background:transparent}iframe{display:block;width:100%;height:100%;border:0;background:transparent}.rescue{position:absolute;inset:0;background:#f4f6f8;color:#182b3a;font:18px/1.6 "Segoe UI",sans-serif;padding:15vh 10%;z-index:2}.rescue[hidden]{display:none}button{font:inherit;padding:10px 18px;border:1px solid #506574;border-radius:6px;background:white;color:#182b3a;cursor:pointer}button:focus-visible{outline:3px solid #0875a8;outline-offset:4px}';
      dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Future Mode simulation');
      frame=document.createElement('iframe');frame.title='Future Mode temporal browser';frame.src=chrome.runtime.getURL('app.html');
      rescue=document.createElement('section');rescue.className='rescue';rescue.hidden=true;
      const info=document.createElement('p');info.textContent='This page prevented the Future Mode layer from opening. Return to present and try another research page.';
      const exit=document.createElement('button');exit.textContent='Return to present';exit.onclick=close;rescue.append(info,exit);
      dialog.append(frame,rescue);shadow.append(style,dialog);document.documentElement.append(host);
      dialog.addEventListener('cancel',event=>{event.preventDefault();requestClose();});
      dialog.showModal();frame.focus();
      connectionTimer=setTimeout(()=>{if(rescue){rescue.hidden=false;exit.focus();}},6000);
    }finally{opening=false;}
  }
  chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    if(sender.id!==chrome.runtime.id)return;
    if(message.type==='fm:frame-connected'){clearTimeout(connectionTimer);if(rescue)rescue.hidden=true;respond({connected:true});}
    if(message.type==='fm:close'){close();respond({closed:true});}
    if(message.type==='fm:toggle'){(host?(requestClose(),Promise.resolve()):open()).then(()=>respond({active:Boolean(host)})).catch(error=>respond({error:error.message}));return true;}
  });
  window.addEventListener('pagehide',close);
})();
