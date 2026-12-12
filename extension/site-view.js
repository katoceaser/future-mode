const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.origin + url.pathname : '';
  } catch { return ''; }
}

const research = {
  search: {
    title: 'Search that keeps the evidence close',
    hypothesis: 'A possible next step is a search page where a concise outlook sits beside the familiar source list. You can inspect its assumptions without losing your place.',
    url: 'https://blog.google/products-and-platforms/products/search/explore-web-generative-ai-search/',
    source: 'Google · Search updates, May 2026'
  },
  repository: {
    title: 'A repository that helps you get oriented',
    hypothesis: 'A possible next step is an overview that brings project context and a conditional outlook beside the files and documentation. The code remains the anchor.',
    url: 'https://github.blog/changelog/2026-07-09-ask-copilot-for-a-repository-overview/',
    source: 'GitHub · Repository overviews, July 2026'
  }
};

function repoAddress(claim) {
  return {playwright:'github.com/microsoft/playwright', stagehand:'github.com/browserbase/stagehand',
    mirofish:'github.com/666ghj/MiroFish'}[claim.entity_id] || '';
}

function outlook(claims, year, showRepositoryLink = true) {
  return `<section class="outlook">
    <div class="outlook-heading"><span class="future-spark" aria-hidden="true">✧</span><h2>${year} outlook</h2><small>Hypothesis</small></div>
    ${claims.length ? claims.map(claim => `<article class="claim" data-claim="${escape(claim.id)}">
      <h3><button class="claim-open" data-inspect="${escape(claim.id)}">${escape(claim.entity_name)}</button></h3>
      <p>${escape(claim.text)}</p><div class="claim-actions">
      <button data-inspect="${escape(claim.id)}">Inspect evidence</button>
      ${showRepositoryLink && repoAddress(claim) ? `<button data-visit="${repoAddress(claim)}">Open projected repository</button>` : ''}
      </div></article>`).join('') : '<p>A design scenario is available for this page. There is no researched content projection for this topic yet.</p>'}
    <button class="design-link" data-design>Why this design?</button>
  </section>`;
}

function sourceResult(item, index) {
  const url = safeUrl(item.url);
  if (!url) return '';
  return `<article class="source-result">
    <div class="source-domain"><span class="source-initial" aria-hidden="true">${escape(new URL(url).hostname.replace('www.','')[0].toUpperCase())}</span>
    <div>${escape(new URL(url).hostname)}<small>${escape(new URL(url).pathname)}</small></div></div>
    <h2><button data-source="${index}">${escape(item.title)}</button></h2>
    ${item.snippet ? `<p>${escape(item.snippet)}</p>` : ''}
  </article>`;
}

export function renderSite({page, query, entry, entities, canvas, modal, navigate}) {
  const workstation = canvas.closest('.workstation');
  const kind = page.kind === 'Search' ? 'search' : page.kind === 'Repositories' ? 'repository' : '';
  const samePage = page.address === entry?.address;
  const captured = samePage ? entry?.snapshot : null;
  const snapshot = captured || {};
  workstation.dataset.site = kind;
  workstation.classList.remove('tools-open', 'evidence-open');
  document.getElementById('tools').setAttribute('aria-expanded', 'false');
  // Carry the user's theme across projected destinations in this session.
  workstation.classList.toggle('site-dark', Boolean(entry?.snapshot?.dark));
  const clock = document.getElementById('future-clock').parentElement;
  if (!kind) {
    delete workstation.dataset.site;
    workstation.querySelector('.tether').append(clock);
    return;
  }
  workstation.querySelector('header').insertBefore(clock, workstation.querySelector('.mode-control'));
  workstation.style.setProperty('--site-font', snapshot.font || (kind === 'search' ? 'Arial, sans-serif' : '"Segoe UI", sans-serif'));
  const left = snapshot.left > 60 && snapshot.left < 360 ? snapshot.left : 180;
  workstation.style.setProperty('--search-left', Math.round(left) + 'px');
  workstation.style.setProperty('--reading-width', Math.min(760, Math.max(580, snapshot.width || 680)) + 'px');

  const experiment = canvas.querySelector('.experiment');
  document.getElementById('site-scenario')?.remove();
  const scenario = document.createElement('section');
  scenario.id = 'site-scenario';
  scenario.append(experiment);
  workstation.querySelector('.rail').append(scenario);

  const year = new Date(page.clock.future).getFullYear();
  let sources = [];
  if (kind === 'search') {
    const sameQuery = !query || query.toLowerCase() === entry?.query?.toLowerCase()
      || (query === 'playwright' && entry?.query?.toLowerCase() === 'playwreight');
    sources = sameQuery ? (snapshot.results || []) : [];
    // Existing source records are available when no live search results were captured.
    if (!sources.length) sources = entities.filter(entity => entity.kind === 'repository'
      && (!query || (entity.name + ' ' + entity.url).toLowerCase().includes(query.toLowerCase())))
      .map(entity => ({title:entity.name, url:entity.url, snippet:'Repository from the local research collection.'}));
    canvas.innerHTML = `<div class="search-mast">
      <div class="google-wordmark" aria-label="Google"><span>G</span><span>o</span><span>o</span><span>g</span><span>l</span><span>e</span></div>
      <form id="search" class="search"><label class="sr-only" for="query">Search projected information</label>
        <input id="query" value="${escape(query)}" placeholder="Search the projected web" autocomplete="off"><button aria-label="Search">⌕</button></form>
      <button class="design-link mast-design" data-design>About this future</button>
    </div>
    <div class="search-navigation" aria-label="Result view"><button data-filter="all" aria-pressed="true">All</button>
      <button data-filter="outlook" aria-pressed="false">Future outlook</button><button data-filter="sources" aria-pressed="false">Sources</button></div>
    <h1 class="sr-only">Search the projected world</h1>
    <div class="search-layout"><section class="sources-column" id="source-results">
      <p class="capture-label">${captured?.results?.length && sameQuery ? 'Sources captured from your page today' : 'Sources from the local research collection'}</p>
      ${sources.map(sourceResult).join('') || '<p class="empty">No captured sources match this search. Return to present to research this topic.</p>'}
    </section><div id="future-results">${outlook(page.claims, year)}</div></div>`;
    canvas.querySelectorAll('[data-filter]').forEach(button => {
      button.onclick = () => {
        canvas.querySelectorAll('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        canvas.querySelector('#source-results').hidden = button.dataset.filter === 'outlook';
        canvas.querySelector('#future-results').hidden = button.dataset.filter === 'sources';
        canvas.querySelector('.search-layout').dataset.filter = button.dataset.filter;
      };
    });
    canvas.querySelectorAll('[data-source]').forEach(button => {
      const source = sources[Number(button.dataset.source)];
      button.onclick = () => {
        const url = safeUrl(source.url);
        if (new URL(url).hostname === 'github.com') navigate(url.replace('https://',''));
        else modal(source.title, `<p>Captured in the present</p><p>${escape(source.snippet || 'This source was visible on your page when you entered Future Mode.')}</p><p><a href="${escape(url)}" target="_blank" rel="noopener noreferrer">Open current source ↗</a></p>`);
      };
    });
  } else {
    const [owner, repo] = new URL('https://' + page.address.replace(/^https:\/\//, '')).pathname.split('/').filter(Boolean);
    const name = repo || 'Repositories';
    const readme = snapshot.readme || [];
    const files = snapshot.files || [];
    canvas.innerHTML = `<div class="repo-mast">
      <div class="repo-topline"><span class="github-wordmark">GitHub</span><span class="repo-breadcrumb">${escape(owner || 'Explore')} / <strong>${escape(name)}</strong></span>
      <button class="design-link" data-design>About this future</button></div>
      <div class="repo-navigation"><button data-repo-tab="overview" aria-pressed="true">Overview</button>
      <button data-repo-tab="readme" aria-pressed="false">README</button><button data-repo-tab="outlook" aria-pressed="false">Future outlook</button></div>
    </div>
    <div class="repo-body"><h1>${repo ? escape(owner) + ' / ' + escape(repo) : 'Repositories'}</h1>
      <div class="repo-layout"><div class="repo-content">
        <section class="file-browser" id="repo-files"><div class="file-heading"><strong>Files</strong><small>${files.length ? 'Captured today' : 'Live page capture needed'}</small></div>
        ${files.length ? files.map((file, index) => `<button class="file-row" data-file="${index}"><span aria-hidden="true">${file.directory ? '▤' : '▧'}</span>${escape(file.name)}<span class="file-origin">Present</span></button>`).join('') : '<p class="file-empty">Enter Future Mode directly on this GitHub repository to carry its files and README into this view.</p>'}
        </section>
        <section class="readme-document" id="repo-readme"><div class="file-heading"><strong>README</strong><small>${readme.length ? 'Captured today' : 'Research context'}</small></div><div class="readme-body">
        ${readme.length ? readme.map(block => {
          const tag = ['h1','h2','h3','pre','p'].includes(block.tag) ? block.tag : 'p';
          return `<${tag}>${escape(block.text)}</${tag}>`;
        }).join('') : `<h2>${escape(name)}</h2><p>${escape(snapshot.about || 'Explore the available scenario alongside the source repository.')}</p><button data-design>Explore the design hypothesis</button>`}
        </div></section>
      </div><div class="repo-context"><section class="repo-about"><h2>About</h2><p>${escape(snapshot.about || name)}</p><p class="capture-label">${captured ? 'Context captured from your page today' : 'Projected destination · live page not captured'}</p></section>
      ${outlook(page.claims, year, false)}</div></div>
    </div>`;
    canvas.querySelectorAll('[data-file]').forEach(button => {
      const file = files[Number(button.dataset.file)];
      button.onclick = () => modal(file.name, `<p>This file name was captured from the current repository.</p><p><a href="${escape(safeUrl(file.url))}" target="_blank" rel="noopener noreferrer">Open current file on GitHub ↗</a></p>`);
    });
    canvas.querySelectorAll('[data-repo-tab]').forEach(button => {
      button.onclick = () => {
        canvas.querySelectorAll('[data-repo-tab]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        const tab = button.dataset.repoTab;
        canvas.querySelector('#repo-files').hidden = tab !== 'overview';
        canvas.querySelector('#repo-readme').hidden = tab === 'outlook';
        canvas.querySelector('.repo-context').hidden = tab === 'readme';
        canvas.querySelector('.repo-layout').dataset.tab = tab;
      };
    });
  }
  canvas.querySelectorAll('[data-design]').forEach(button => {
    button.onclick = () => {
      const direction = research[kind];
      modal(direction.title, `<p>${escape(direction.hypothesis)}</p>
        <h3>Observed direction</h3><p><a href="${direction.url}" target="_blank" rel="noopener noreferrer">${direction.source} ↗</a></p>
        ${kind === 'repository' ? '<p><a href="https://primer.style/product/getting-started/" target="_blank" rel="noopener noreferrer">GitHub Primer design system ↗</a></p>' : ''}
        <h3>This projection</h3><p>This starting layout preserves the source page while a local model researches a page-specific future. Until generation completes, outlook text comes from the illustrative local scenario. Captured source content retains its present-day label.</p>
        <h3>From your page</h3><p>${captured ? 'Theme, typography, content geometry and a bounded text snapshot were captured when you toggled. A bounded excerpt is shared with your local service and model. The extension clears its capture when you exit.' : 'This destination uses the site template. Enter from the live page to capture its content and layout.'}</p>`);
    };
  });
}
