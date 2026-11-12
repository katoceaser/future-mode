// Renders the repository page. The same function draws the present-day capture
// and the 2028 simulation so the two stay registered through the crossing.
(function () {
  const FM = window.FM;
  const D = FM.data;

  // Hand-drawn 16px line icons (not GitHub's Octicons).
  const paths = {
    caret: '<path d="M4 6l4 4 4-4"/>',
    search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
    code: '<path d="M5.5 4L2 8l3.5 4M10.5 4L14 8l-3.5 4"/>',
    issue: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="1.1" fill="currentColor"/>',
    pull: '<circle cx="4" cy="3.5" r="1.6"/><circle cx="4" cy="12.5" r="1.6"/><circle cx="12" cy="12.5" r="1.6"/><path d="M4 5.1v5.8M12 10.9V7.2c0-1.6-1-2.6-2.6-2.6H8"/>',
    play: '<circle cx="8" cy="8" r="6"/><path d="M6.8 5.6v4.8L10.6 8z"/>',
    shield: '<path d="M8 1.8l5 1.8v4c0 3.2-2.2 5.4-5 6.6-2.8-1.2-5-3.4-5-6.6v-4z"/>',
    graph: '<path d="M2 2v12h12M5 10l3-3 2 2 3.5-4"/>',
    bell: '<path d="M4 11V7.5a4 4 0 018 0V11l1.2 1.5H2.8zM6.5 14.2h3"/>',
    fork: '<circle cx="4" cy="3.5" r="1.6"/><circle cx="12" cy="3.5" r="1.6"/><circle cx="8" cy="12.5" r="1.6"/><path d="M4 5.1v1.2c0 1.1.8 1.9 2 1.9h4c1.2 0 2-.8 2-1.9V5.1M8 8.2v2.7"/>',
    star: '<path d="M8 1.8l1.9 4 4.3.6-3.1 3 .8 4.3L8 11.6l-3.9 2.1.8-4.3-3.1-3 4.3-.6z"/>',
    branch: '<circle cx="4.5" cy="3.5" r="1.6"/><circle cx="4.5" cy="12.5" r="1.6"/><circle cx="11.5" cy="5" r="1.6"/><path d="M4.5 5.1v5.8M11.5 6.6c0 2.4-2.6 2.9-5.2 3.4"/>',
    tag: '<path d="M2 2.5h5.2l6.3 6.3-5 5L2.2 7.5z"/><circle cx="5" cy="5.4" r=".9" fill="currentColor"/>',
    folder: '<path fill="currentColor" stroke="none" d="M1.5 3.5a1 1 0 011-1h3.3l1.5 1.5h6.2a1 1 0 011 1v7.5a1 1 0 01-1 1h-11a1 1 0 01-1-1z"/>',
    file: '<path d="M3.5 1.8H9l3.5 3.5v8.9h-9zM9 1.8v3.5h3.5"/>',
    link: '<path d="M6.8 9.2a2.6 2.6 0 003.7 0l2.2-2.2a2.6 2.6 0 00-3.7-3.7l-.8.8M9.2 6.8a2.6 2.6 0 00-3.7 0L3.3 9a2.6 2.6 0 003.7 3.7l.8-.8"/>',
    book: '<path d="M2 3h4.5C7.3 3 8 3.6 8 4.4V13c0-.7-.6-1.2-1.4-1.2H2zM14 3H9.5C8.7 3 8 3.6 8 4.4V13c0-.7.6-1.2 1.4-1.2H14z"/>',
    law: '<path d="M8 2.2v11.6M4.5 13.8h7M3.2 4.5h9.6M3.2 4.5L1.6 9a1.9 1.9 0 003.2 0zM12.8 4.5L11.2 9a1.9 1.9 0 003.2 0z"/>',
    heart: '<path d="M8 13.4S2.5 10.2 2.5 6.4A2.9 2.9 0 018 5a2.9 2.9 0 015.5 1.4c0 3.8-5.5 7-5.5 7z"/>',
    people: '<circle cx="6" cy="5.5" r="2.2"/><path d="M2 13c.3-2.4 1.9-3.6 4-3.6s3.7 1.2 4 3.6M11 3.6a2.2 2.2 0 010 4M12.2 9.8c1 .5 1.6 1.6 1.8 3.2"/>',
    pulse: '<path d="M1.5 8.5h3l1.5-4 3 8 1.6-4h3.9"/>',
    note: '<rect x="2" y="3" width="12" height="10" rx="1.2"/><path d="M4.5 6.2h7M4.5 9h4.5"/>',
    eye: '<path d="M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8s-2.4 4.2-6.5 4.2S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="1.8"/>',
    history: '<path d="M2.6 5.2A6 6 0 112 8M2.2 2.4v3h3M8 4.8V8l2.2 1.4"/>',
    sliders: '<path d="M2 4.5h6M11 4.5h3M2 11.5h3M8 11.5h6"/><circle cx="9.5" cy="4.5" r="1.5"/><circle cx="6.5" cy="11.5" r="1.5"/>',
    run: '<path fill="currentColor" stroke="none" d="M4.5 2.8v10.4L13 8z"/>',
    check: '<path d="M3 8.5l3.2 3.2L13 4.8"/>',
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    reset: '<path d="M2.6 5.2A6 6 0 112 8M2.2 2.4v3h3"/>'
  };
  const ico = (name, cls = '') => `<svg class="${cls}" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
  FM.ico = ico;
  const esc = text => String(text).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  FM.esc = esc;

  const top = () => `
    <div class="gh-top">
      <span class="gh-mark"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="currentColor"/><circle cx="16" cy="16" r="6.5" fill="var(--header-bg)"/></svg></span>
      <div class="gh-topnav">${['Products', 'Developers', 'Businesses', 'Resources'].map(n => `<span>${n}${ico('caret')}</span>`).join('')}<span>Pricing</span></div>
      <div class="gh-top-right">
        <span class="gh-searchbox">${ico('search')}<span>Search</span><kbd>/</kbd></span>
        <span class="gh-signin">Sign in</span><span class="gh-signup">Sign up</span>
        <span class="gh-top-icon">${ico('sliders')}</span>
      </div>
    </div>`;

  const head = () => `
    <div class="gh-repohead">
      <div class="gh-crumb"><a>${D.owner}</a><span class="sl">/</span><strong>${D.repo}</strong></div>
      <nav class="gh-tabs" aria-label="Repository">
        <a class="gh-tab on">${ico('code')}Code</a>
        <a class="gh-tab">${ico('issue')}Issues <span class="gh-counter">${D.counts.issues}</span></a>
        <a class="gh-tab">${ico('pull')}Pull requests <span class="gh-counter">${D.counts.pulls}</span></a>
        <a class="gh-tab">${ico('play')}Actions</a>
        <a class="gh-tab">${ico('shield')}Security and quality</a>
        <a class="gh-tab">${ico('graph')}Insights</a>
      </nav>
    </div>`;

  const title = () => `
    <div class="gh-title">
      <span class="gh-avatar">${ico('people')}</span>
      <h1>${D.repo}</h1><span class="gh-label">Public</span>
      <div class="gh-title-actions">
        <span class="gh-btn sm">${ico('bell')}<span class="t">Notifications</span></span>
        <span class="gh-btn sm">${ico('fork')}<span class="t">Fork</span> <span class="gh-counter">${D.counts.forks}</span></span>
        <span class="gh-btn sm">${ico('star')}<span class="t">Star</span> <span class="gh-counter">${D.counts.stars}</span></span>
      </div>
    </div>`;

  const toolbar = () => `
    <div class="gh-toolbar">
      <span class="gh-btn">${ico('branch')}<strong>main</strong>${ico('caret')}</span>
      <span class="counts"><span>${ico('branch')} <strong>${D.counts.branches}</strong> <span class="t">Branches</span></span><span>${ico('tag')} <strong>${D.counts.tags}</strong> <span class="t">Tags</span></span></span>
      <span class="grow"></span>
      <label class="gh-gotofile">${ico('search')}<input type="text" placeholder="Go to file" aria-label="Go to file" autocomplete="off" spellcheck="false"></label>
      <span class="gh-btn green">${ico('code')}Code${ico('caret')}</span>
    </div>`;

  function files(future) {
    const bar = future
      ? `<div class="gh-commitbar fx-viewbar">
           <div class="fx-seg" role="group" aria-label="File list shows">
             <button type="button" data-view="purpose" aria-pressed="true">What it is for</button>
             <button type="button" data-view="history" aria-pressed="false">History</button>
           </div>
           <span class="msg fx-viewnote" id="fx-viewnote">A one-line purpose for every entry.</span>
           <span class="commits">${ico('history')}Commits</span>
         </div>`
      : `<div class="gh-commitbar">
           <span class="gh-bot"></span><span class="who">${esc(D.latest.who)}</span>
           <span class="msg">and <strong style="color:var(--fg)">${esc(D.latest.and)}</strong> ${esc(D.latest.message)}</span>
           <span class="hash">${D.latest.hash} · ${D.latest.when}</span>
           <span class="commits">${ico('history')}${D.counts.commits} Commits</span>
         </div>`;
    const rows = D.files.map(([name, dir, message, when, purpose]) => future
      ? `<div class="gh-row" data-file="${esc(name)}">
           <span class="nm">${ico(dir ? 'folder' : 'file', dir ? 'dir' : 'fil')}<a class="gh-name">${esc(name)}</a></span>
           <span class="msg" data-purpose="${esc(purpose)}" data-history="${esc(message)}">${esc(purpose)}</span>
           <span class="when" data-when="${esc(when)}"></span>
         </div>`
      : `<div class="gh-row">
           <span class="nm">${ico(dir ? 'folder' : 'file', dir ? 'dir' : 'fil')}<a class="gh-name">${esc(name)}</a></span>
           <span class="msg">${esc(message)}</span><span class="when">${esc(when)}</span>
         </div>`).join('');
    return `<div class="gh-files" id="${future ? 'fx-files' : ''}">${bar}${rows}</div>`;
  }

  const readme = future => `
    <div class="gh-readme">
      <div class="gh-readme-tabs"><span class="on">${ico('book')}README</span><span>${ico('heart')}Code of conduct</span><span>${ico('people')}Contributing</span><span>${ico('law')}Apache-2.0 license</span><span>${ico('shield')}Security</span></div>
      <article class="gh-md">
        <h1>🎭 Playwright</h1>
        <p><a class="lnk">Documentation</a> | <a class="lnk">API reference</a></p>
        <p>Playwright is a framework for web automation and testing. It drives Chromium, Firefox, and WebKit with a single API — in your tests, in your scripts, and as a tool for AI agents.</p>
        <h2>Get Started</h2>
        <p>Choose the path that fits your workflow:</p>
        <table>
          <tr><th></th><th>Best for</th><th>Install</th></tr>
          <tr><td><a class="lnk"><strong>Playwright Test</strong></a></td><td>End-to-end testing</td><td><code>npm init playwright@latest</code></td></tr>
          <tr><td><a class="lnk"><strong>Playwright CLI</strong></a></td><td>Coding agents (Claude Code, Copilot)</td><td><code>npm i -g @playwright/cli@latest</code></td></tr>
          <tr><td><a class="lnk"><strong>Playwright MCP</strong></a></td><td>AI agents and LLM-driven automation</td><td><code>npx @playwright/mcp@latest</code></td></tr>
          <tr><td><a class="lnk"><strong>Playwright Library</strong></a></td><td>Browser automation scripts</td><td><code>npm i playwright</code></td></tr>
          <tr><td><a class="lnk"><strong>VS Code Extension</strong></a></td><td>Test authoring and debugging in VS Code</td><td><a class="lnk">Install from Marketplace</a></td></tr>
        </table>
        <h2>Playwright Test</h2>
        <p>Playwright Test is a full-featured test runner built for end-to-end testing. It runs tests across Chromium, Firefox, and WebKit with full browser isolation, auto-waiting, and web-first assertions.</p>
        <h3>Install</h3>
        <pre><code>npm init playwright@latest</code></pre>
        <p>Or add manually:</p>
        <pre><code>npm i -D @playwright/test
npx playwright install</code></pre>
        <h3>Write a test</h3>
        <pre${future ? ' class="fx-runnable"' : ''}>${future ? `<button type="button" class="fx-chip" id="fx-readme-run">${ico('run')}Run this</button>` : ''}<code>${D.example.join('\n')}</code></pre>
        <h3>Run tests</h3>
        <pre><code>npx playwright test</code></pre>
        <p>Tests run in parallel across all configured browsers, in headless mode by default. Each test gets a fresh browser context — full isolation with near-zero overhead.</p>
        <h3>Key capabilities</h3>
        <p><strong>Auto-wait and web-first assertions.</strong> No artificial timeouts. Playwright waits for elements to be actionable, and assertions automatically retry until conditions are met.</p>
        <p><strong>Locators.</strong> Find elements with resilient locators that mirror how users see the page:</p>
        <pre><code>page.<span class="tf">getByRole</span>(<span class="ts">'button'</span>, { name: <span class="ts">'Submit'</span> })
page.<span class="tf">getByLabel</span>(<span class="ts">'Email'</span>)
page.<span class="tf">getByPlaceholder</span>(<span class="ts">'Search...'</span>)
page.<span class="tf">getByTestId</span>(<span class="ts">'login-form'</span>)</code></pre>
        <p><strong>Test isolation.</strong> Each test runs in its own browser context — equivalent to a fresh browser profile.</p>
      </article>
    </div>`;

  const side = () => `
    <aside class="gh-side">
      <section>
        <h2>About</h2>
        <p class="gh-about-text">${esc(D.about)}</p>
        <div class="gh-about-link">${ico('link')}<a class="lnk">${D.site}</a></div>
        <div class="gh-topics">${D.topics.map(t => `<span class="gh-topic">${t}</span>`).join('')}</div>
        <ul class="gh-facts">
          <li>${ico('book')}Readme</li><li>${ico('law')}Apache-2.0 license</li><li>${ico('heart')}Code of conduct</li>
          <li>${ico('people')}Contributing</li><li>${ico('shield')}Security policy</li><li>${ico('pulse')}Activity</li><li>${ico('note')}Custom properties</li>
          <li>${ico('star')}<strong>${D.counts.stars}</strong> stars</li><li>${ico('eye')}<strong>${D.counts.watching}</strong> watching</li><li>${ico('fork')}<strong>${D.counts.forks}</strong> forks</li>
        </ul>
      </section>
      <section>
        <h2>Releases <span class="gh-counter">${D.counts.releases}</span></h2>
        <div class="gh-release">${ico('tag')}${D.release} <span class="latest">Latest</span></div>
      </section>
      <section>
        <h2>Languages</h2>
        <div class="gh-langbar">${D.languages.map(l => `<span style="width:${l[3]}%;background:${l[2]}"></span>`).join('')}</div>
        <div class="gh-langs">${D.languages.map(l => `<span><i style="background:${l[2]}"></i><b>${l[0]}</b> <span class="muted">${l[1]}</span></span>`).join('')}</div>
      </section>
    </aside>`;

  FM.renderPage = function ({future = false, dark = false} = {}) {
    return `<div class="gh${dark ? ' dark' : ''}${future ? ' fx' : ''}">
      ${top()}${head()}
      <main class="gh-main"${future ? ' id="fx-main" tabindex="-1"' : ''}>
        ${title()}
        <div class="gh-layout">
          <div class="gh-col">
            ${toolbar()}
            ${future ? FM.tryPanel() : ''}
            ${files(future)}
            ${readme(future)}
          </div>
          ${side()}
        </div>
      </main>
    </div>`;
  };
})();
