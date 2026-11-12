// Present-day content captured from github.com/microsoft/playwright on 11 Nov 2026
// (visible text only: file names, last commit messages, relative dates, About, README).
// "purpose" lines are written for the 2028 simulation and are not captured content.
window.FM = window.FM || {};
FM.data = {
  owner: 'microsoft',
  repo: 'playwright',
  capturedAt: '2026-11-11',
  counts: {issues: '21', pulls: '7', forks: '6.9k', stars: '99.9k', branches: '229', tags: '169', commits: '18,467', watching: '616', releases: '169'},
  latest: {who: 'microsoft-playwright-automation[bot]', and: 'Yury Semikhatsky (yury-s)', message: 'fix(chromium): pass deep evaluation arguments outside protocol JSON (#…', hash: 'bac1f9f', when: '1 hour ago'},
  about: 'Playwright is a framework for Web Testing and Automation. It allows testing Chromium, Firefox and WebKit with a single API.',
  site: 'playwright.dev',
  topics: ['automation', 'chrome', 'chromium', 'e2e-testing', 'electron', 'end-to-end-testing', 'firefox', 'javascript', 'playwright', 'test', 'test-automation', 'testing', 'testing-tools', 'web', 'webkit'],
  release: 'v1.65.0',
  languages: [['TypeScript', '92%', '#3178c6', 92], ['HTML', '3.6%', '#e34c26', 3.6], ['CSS', '2.3%', '#663399', 2.3], ['C++', '0.7%', '#f34b7d', 0.7], ['Objective-C', '0.5%', '#438eff', 0.5], ['JavaScript', '0.4%', '#f1e05a', 0.4], ['Other', '0.5%', '#8b949e', 0.5]],
  // [name, isDirectory, last commit message, last commit date, purpose (simulation)]
  files: [
    ['.azure-pipelines', 1, 'devops: update pipelines checkout (#43882)', 'last week', 'Release pipelines that publish the packages'],
    ['.claude/skills', 1, 'chore(bots): hand triage, review and tasks to the Playwright bot (#44025', 'yesterday', 'Skills for coding agents working in this repo'],
    ['.github', 1, 'test(extension): run extension tests headless (#44063)', '9 hours ago', 'CI workflows and issue templates'],
    ['browser_patches', 1, 'feat(firefox): roll to r1578 (#44045)', 'yesterday', 'Patches and build scripts for Firefox and WebKit'],
    ['docs/src', 1, 'docs: release notes for v1.65 .NET (#44054)', '12 hours ago', 'Documentation source for every language'],
    ['examples', 1, 'test(components): restore web and html-reporter component tests (#41889)', '4 months ago', 'Small sample projects'],
    ['packages', 1, 'fix(chromium): pass deep evaluation arguments outside protocol JSON (#…', '1 hour ago', 'The published npm packages, including the test runner'],
    ['tests', 1, 'fix(chromium): pass deep evaluation arguments outside protocol JSON (#…', '1 hour ago', 'The suites that test Playwright itself'],
    ['utils', 1, 'fix(docker): upgrade base image packages during the build (#44059)', '10 hours ago', 'Build, lint and release tooling'],
    ['.editorconfig', 0, 'Initial commit', '7 years ago', 'Editor settings'],
    ['.gitattributes', 0, 'feat: implement a new image comparison function (#19166)', '4 years ago', 'Git attributes'],
    ['.gitignore', 0, 'devops: publish npm packages under a pending dist-tag, promote them o…', '5 days ago', 'Ignored files'],
    ['AGENTS.md', 0, 'chore(bots): hand triage, review and tasks to the Playwright bot (#44025', 'yesterday', 'Instructions for coding agents'],
    ['CODE_OF_CONDUCT.md', 0, 'Revert "chore: rework the crlf in md fix"', '6 years ago', 'Code of conduct'],
    ['CONTRIBUTING.md', 0, "chore: update contributors' guide (#40541)", '7 months ago', 'How to contribute'],
    ['FILING_ISSUES.md', 0, 'docs: issue guide (#34457)', 'last year', 'How to file a useful issue'],
    ['LICENSE', 0, 'chore(license): use Apache 2.0 (#389)', '7 years ago', 'Apache 2.0 license'],
    ['NOTICE', 0, 'chore(license): add NOTICE (#309)', '7 years ago', 'Third-party notices'],
    ['README.md', 0, 'feat(chromium): roll to r1254 (#43912)', 'last week', 'Project overview'],
    ['SECURITY.md', 0, 'chore(policy files): Update SECURITY.md to V0.0.9 (#31775)', '2 years ago', 'How to report a vulnerability'],
    ['SUPPORT.md', 0, 'docs: add SUPPORT.md (#32362)', '2 years ago', 'Where to get help'],
    ['eslint.config.mjs', 0, 'chore: start v8 profiler from bootstrap via PW_PROFILE_DIR (#43054)', '2 months ago', 'Lint rules'],
    ['package-lock.json', 0, 'chore(deps): bump runtime deps (#43902)', 'last week', 'Locked dependency versions'],
    ['package.json', 0, 'chore(deps): lint that lock file versions are at least 7 days old (#4…', 'last week', 'Workspace manifest and scripts'],
    ['tsconfig.json', 0, 'feat(ct): type mount() story ids through a generated Stories registry (…', '2 months ago', 'TypeScript settings']
  ],
  // The README example the 2028 page can run. Lines are [html, plain].
  example: [
    '<span class="tk">import</span> { test, expect } <span class="tk">from</span> <span class="ts">\'@playwright/test\'</span>;',
    '',
    '<span class="tf">test</span>(<span class="ts">\'has title\'</span>, <span class="tk">async</span> ({ page }) =&gt; {',
    '  <span class="tk">await</span> page.<span class="tf">goto</span>(<span class="ts">\'https://playwright.dev/\'</span>);',
    '  <span class="tk">await</span> <span class="tf">expect</span>(page).<span class="tf">toHaveTitle</span>(<span class="ts">/Playwright/</span>);',
    '});',
    '',
    '<span class="tf">test</span>(<span class="ts">\'get started link\'</span>, <span class="tk">async</span> ({ page }) =&gt; {',
    '  <span class="tk">await</span> page.<span class="tf">goto</span>(<span class="ts">\'https://playwright.dev/\'</span>);',
    '  <span class="tk">await</span> page.<span class="tf">getByRole</span>(<span class="ts">\'link\'</span>, { name: <span class="ts">\'Get started\'</span> }).<span class="tf">click</span>();',
    '  <span class="tk">await</span> <span class="tf">expect</span>(page.<span class="tf">getByRole</span>(<span class="ts">\'heading\'</span>, { name: <span class="ts">\'Installation\'</span> })).<span class="tf">toBeVisible</span>();',
    '});'
  ],
  // Scripted trace for the simulated run. `line` indexes into `example`.
  // Paths marked verified returned HTTP 200 on github.com when this prototype was built.
  steps: [
    {test: 'has title', label: 'Start Chromium', line: 2, view: 'blank', dir: 'packages',
      path: 'packages/playwright-core/src/server/chromium/chromium.ts', verified: true,
      why: 'A fresh browser and an isolated context start for this test.'},
    {test: 'has title', label: "page.goto('https://playwright.dev/')", line: 3, view: 'home', dir: 'packages',
      path: 'packages/playwright-core/src/client/frame.ts', verified: true,
      why: 'Navigation waits for the page to load before the next line runs.'},
    {test: 'has title', label: 'expect(page).toHaveTitle(/Playwright/)', line: 4, view: 'home-title', dir: 'packages',
      path: 'packages/playwright/src/matchers/matchers.ts', verified: true,
      why: 'The assertion retries until the title matches, then passes.'},
    {test: 'get started link', label: "page.goto('https://playwright.dev/')", line: 8, view: 'home', dir: 'packages',
      path: 'packages/playwright-core/src/client/frame.ts', verified: true,
      why: 'The second test gets its own clean context and loads the page again.'},
    {test: 'get started link', label: "getByRole('link', { name: 'Get started' }).click()", line: 9, view: 'home-click', dir: 'packages',
      path: 'packages/playwright-core/src/client/locator.ts', verified: false,
      why: 'The locator finds the link the way a person would, waits until it can be clicked, then clicks.'},
    {test: 'get started link', label: "expect(heading 'Installation').toBeVisible()", line: 10, view: 'docs', dir: 'packages',
      path: 'packages/playwright/src/matchers/matchers.ts', verified: true,
      why: 'The docs page loaded and its heading is on screen.'}
  ]
};
