// The 2028 repository page: the README example runs in place, and every step of
// the run points back at the code that performed it. All output here is scripted.
(function () {
  const FM = window.FM;
  const D = FM.data;
  const ico = (...args) => FM.ico(...args);
  const scenarios = {
    hosted: {meta: 'Disposable sandbox · nothing to install', start: 'Start Chromium in the sandbox'},
    local: {meta: 'Runs on your machine · your browsers, your network', start: 'Start your local Chromium'}
  };
  let scenario = 'hosted';

  FM.tryPanel = () => `
    <section class="fx-try" id="fx-try" data-state="idle" aria-label="Try Playwright on this page">
      <header class="fx-try-head">
        <span class="fx-try-title">${ico('run')}Try it here</span>
        <span class="fx-try-meta" id="fx-try-meta">${scenarios[scenario].meta}</span>
        <span class="fx-simtag">Simulated</span>
      </header>
      <div class="fx-try-intro">
        <p>Run the README’s first test without leaving this page. Every step links to the code that performed it.</p>
        <div class="fx-try-actions">
          <button type="button" class="gh-btn green" id="fx-run">${ico('run')}<span>Run the example</span></button>
          <span class="fx-try-file">example.spec.ts · from README › Write a test</span>
        </div>
      </div>
      <div class="fx-runner" id="fx-runner" hidden>
        <div class="fx-code" role="group" aria-label="example.spec.ts"><ol>${D.example.map(line => `<li>${line || ' '}</li>`).join('')}</ol></div>
        <div class="fx-live">
          <div class="fx-browser" id="fx-browser" data-view="blank" aria-hidden="true">
            <div class="fx-bbar"><i></i><i></i><i></i><span class="fx-burl">about:blank</span></div>
            <div class="fx-bpage">
              <div class="fx-home">
                <div class="fx-bnav"><b></b><s></s><s></s><s></s></div>
                <p class="fx-hero">Playwright enables reliable end-to-end testing for modern web apps.</p>
                <span class="fx-cta">Get started</span>
              </div>
              <div class="fx-docs">
                <div class="fx-bside"><s></s><s></s><s></s><s></s></div>
                <div class="fx-bdoc"><p class="fx-h">Installation</p><s></s><s></s><s class="short"></s></div>
              </div>
              <span class="fx-pagetitle">Fast and reliable end-to-end testing for modern web apps | Playwright</span>
            </div>
          </div>
          <ol class="fx-steps" id="fx-steps" aria-label="Run steps"></ol>
          <p class="fx-result" id="fx-result" role="status"></p>
        </div>
      </div>
      <div class="fx-where" id="fx-where" hidden></div>
    </section>`;

  FM.initFuture = function (scroller, isStill) {
    const root = scroller.querySelector('.gh');
    const panel = root.querySelector('#fx-try');
    const runner = root.querySelector('#fx-runner');
    const runButton = root.querySelector('#fx-run');
    const steps = root.querySelector('#fx-steps');
    const result = root.querySelector('#fx-result');
    const browser = root.querySelector('#fx-browser');
    const where = root.querySelector('#fx-where');
    const lines = [...root.querySelectorAll('.fx-code li')];
    const fileList = root.querySelector('#fx-files');
    const packagesRow = fileList.querySelector('[data-file="packages"]');
    let running = 0;
    let finished = false;

    const wait = ms => new Promise(resolve => setTimeout(resolve, isStill() ? Math.min(ms, 120) : ms));
    const labelFor = (step, index) => index === 0 ? scenarios[scenario].start : step.label;

    // `position` is the step's place among the list items, which include group labels.
    function show(step, position) {
      lines.forEach((line, i) => line.classList.toggle('on', i === step.line));
      browser.dataset.view = step.view;
      browser.querySelector('.fx-burl').textContent = step.view === 'blank' ? 'about:blank' : step.view === 'docs' ? 'playwright.dev/docs/intro' : 'playwright.dev';
      [...steps.children].forEach((item, i) => item.firstElementChild?.setAttribute('aria-current', String(i === position)));
    }
    function select(index, position) {
      const step = D.steps[index];
      show(step, position);
      where.hidden = false;
      where.innerHTML = `<span class="fx-where-k">Where this lives</span><code>${FM.esc(step.path)}</code><span class="fx-where-why">${FM.esc(step.why)}</span>`;
      fileList.querySelector('.fx-sub')?.remove();
      const sub = document.createElement('div');
      sub.className = 'gh-row fx-sub';
      sub.innerHTML = `<span class="nm"><span class="fx-elbow"></span><a class="gh-name">${FM.esc(step.path.replace('packages/', ''))}</a></span><span class="msg">${FM.esc(labelFor(step, index))}</span><span class="when"><span class="fx-ran">this step</span></span>`;
      packagesRow.after(sub);
      packagesRow.classList.add('fx-lit');
    }
    async function run() {
      const ticket = ++running;
      finished = false;
      panel.dataset.state = 'running';
      runner.hidden = false;
      where.hidden = true;
      steps.innerHTML = '';
      result.textContent = '';
      fileList.querySelector('.fx-sub')?.remove();
      packagesRow.classList.remove('fx-lit');
      packagesRow.querySelector('.when').innerHTML = '';
      runButton.disabled = true;
      runButton.lastElementChild.textContent = 'Running…';
      for (let i = 0; i < D.steps.length; i++) {
        const step = D.steps[i];
        if (i === 0 || D.steps[i - 1].test !== step.test) {
          const group = document.createElement('li');
          group.className = 'fx-group';
          group.textContent = step.test;
          steps.append(group);
        }
        const item = document.createElement('li');
        item.className = 'fx-step';
        item.innerHTML = `<button type="button" disabled data-index="${i}"><i class="fx-state"></i><span>${FM.esc(labelFor(step, i))}</span></button>`;
        steps.append(item);
        show(step, [...steps.children].indexOf(item));
        await wait(i === 0 ? 900 : 720);
        if (ticket !== running) return;
        item.classList.add('done');
      }
      finished = true;
      panel.dataset.state = 'done';
      lines.forEach(line => line.classList.remove('on'));
      steps.querySelectorAll('button').forEach(button => { button.disabled = false; });
      result.innerHTML = `${ico('check')}<strong>2 passed</strong><span>Scripted output. Select a step to see where it lives in the code.</span>`;
      packagesRow.querySelector('.when').innerHTML = '<span class="fx-ran">ran in this example</span>';
      runButton.disabled = false;
      runButton.lastElementChild.textContent = 'Run again';
    }

    runButton.addEventListener('click', run);
    steps.addEventListener('click', event => {
      const button = event.target.closest('button[data-index]');
      if (!button || !finished) return;
      select(Number(button.dataset.index), [...steps.children].indexOf(button.parentElement));
    });
    root.querySelector('#fx-readme-run').addEventListener('click', () => {
      panel.scrollIntoView({block: 'start', behavior: isStill() ? 'auto' : 'smooth'});
      run();
    });

    // File list: purpose by default, captured history on request.
    const note = root.querySelector('#fx-viewnote');
    fileList.querySelector('.fx-seg').addEventListener('click', event => {
      const button = event.target.closest('button[data-view]');
      if (!button) return;
      const history = button.dataset.view === 'history';
      fileList.querySelectorAll('.fx-seg button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      fileList.dataset.view = button.dataset.view;
      note.textContent = history ? 'Last commits as captured on Nov 11, 2026. Later history is not simulated.' : 'A one-line purpose for every entry.';
      fileList.querySelectorAll('.gh-row[data-file]').forEach(row => {
        const message = row.querySelector('.msg');
        message.textContent = history ? message.dataset.history : message.dataset.purpose;
        const when = row.querySelector('.when');
        if (history) when.textContent = when.dataset.when;
        else when.innerHTML = row === packagesRow && finished ? '<span class="fx-ran">ran in this example</span>' : '';
      });
    });

    FM.setScenario = function (name) {
      scenario = scenarios[name] ? name : 'hosted';
      root.querySelector('#fx-try-meta').textContent = scenarios[scenario].meta;
      const first = steps.querySelector('button[data-index="0"] span');
      if (first) first.textContent = scenarios[scenario].start;
    };
    FM.setScenario(scenario);
  };
})();
