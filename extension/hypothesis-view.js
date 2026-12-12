const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function displayText(value) {
  return escape(String(value).replace(/^\s*\[?HYPOTHETICAL\]?[:\s]*/i, '').replace(/\*\*/g, ''));
}
let active = 0;

// Each navigation supersedes its previous view. Server jobs continue independently
// and can be reused when the user returns to the same page.
export async function generateHypothesis({page, query, entry, api, inspect, modal}) {
  const version = ++active;
  document.getElementById('generated-future')?.remove();
  const slot = document.querySelector('#future-results .outlook, .repo-context .outlook');
  const supported = page.kind === 'Repositories' || (page.kind === 'Search' && query.trim());
  if (!slot || !supported) return;
  const progress = document.createElement('div');
  progress.className = 'generation-status';
  progress.setAttribute('role', 'status');
  progress.innerHTML = '<strong>Researching this page</strong><p>Retrieving public evidence for a two-year hypothesis.</p>';
  slot.before(progress);
  const showError = error => {
    if (version !== active) return;
    progress.innerHTML = '<strong>Hypothesis unavailable</strong><p></p><button>Retry generation</button>';
    progress.querySelector('p').textContent = error;
    progress.querySelector('button').onclick = () => run(true);
  };
  async function run(retry = false) {
    progress.innerHTML = '<strong>Researching this page</strong><p>Retrieving public evidence for a two-year hypothesis.</p>';
    try {
      let job = await api('/api/hypothesis', {
        address:page.address, query, scenario:page.scenario.id,
        snapshot:page.address === entry?.address ? entry.snapshot || null : null, retry
      });
      while (['queued','retrieving','generating'].includes(job.status)) {
        if (version !== active || !progress.isConnected) return;
        progress.querySelector('strong').textContent = job.status === 'generating' ? 'Designing this future' : 'Researching this page';
        progress.querySelector('p').textContent = job.status === 'generating'
          ? 'The local model is using ' + job.source_count + ' sources. You can keep exploring while it works.'
          : 'Retrieving current public evidence. Your page is ready to explore.';
        await new Promise(resolve => setTimeout(resolve, 1500));
        if (version !== active || !progress.isConnected) return;
        job = await api('/api/hypothesis?id=' + encodeURIComponent(job.id));
      }
      if (version !== active || !progress.isConnected) return;
      if (job.status !== 'complete') throw new Error(job.error || 'Generation was interrupted. Retry to start again.');
      progress.remove();
      slot.hidden = true;
      render(job.result);
    } catch (error) { showError(error.message); }
  }

  function render(result) {
    const section = document.createElement('section');
    section.id = 'generated-future';
    section.className = 'generated-future layout-' + result.layout;
    section.setAttribute('aria-label', 'Generated future hypothesis');
    section.innerHTML = `<div class="generated-label"><span>${escape(new Date(result.horizon).getFullYear())} · Simulated experience</span><button data-basis>Evidence & assumptions</button></div>
      <h2>${escape(result.experience_title)}</h2><p class="experience-prompt">${escape(result.experience_prompt)}</p>
      <div class="future-experience"><div class="future-choices" role="tablist" aria-label="Explore proposed paths">
      ${result.modules.map((module, index) => `<button role="tab" id="future-choice-${index}" data-module="${index}"
        aria-controls="future-choice-preview" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${escape(module.title)}</button>`).join('')}</div>
      <section class="choice-preview" id="future-choice-preview" role="tabpanel" tabindex="0"></section></div>
      <div class="generated-actions"><button data-design-generated>Why this future?</button>
      <small>Interactive preview · actions stay in the simulation</small></div>`;
    const target = page.kind === 'Repositories' ? document.querySelector('.repo-body') : document.querySelector('.search-layout');
    if (page.kind === 'Repositories') target.querySelector('h1').after(section);
    else { section.classList.add('search-generated'); target.prepend(section); }
    function sources(ids) {
      return result.evidence.filter(source => ids.includes(source.id)).map(source =>
        `<section class="plan-section"><h3><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.title)} ↗</a></h3>
        <small>Retrieved ${escape(new Date(source.retrieved_at).toLocaleString())}</small>
        <details><summary>Retrieved excerpt</summary><p>${escape(source.content.slice(0,3000))}</p></details></section>`).join('');
    }
    section.querySelector('[data-basis]').onclick = () => modal('Evidence & assumptions',
      `<p>${escape(result.hypothesis)}</p><h3>Assumptions</h3><ul>${result.assumptions.map(value=>'<li>'+escape(value)+'</li>').join('')}</ul>
      <h3>What could change this</h3><p>${escape(result.countercase)}</p>${sources([...new Set([...result.source_ids, ...result.modules.flatMap(module => module.source_ids)])])}`);
    const showDesign = () => modal('Why this future?',
      `<h3>${escape(result.title)}</h3><p>${escape(result.hypothesis)}</p><p>${escape(result.design_reason)}</p>
      <p>The local model selected the ${escape(result.layout)} composition. The original site styling comes from the captured page.</p>
      <p>Generated locally with ${escape(result.model)}. Captured files and source content retain their present-day labels.</p>`);
    section.querySelector('[data-design-generated]').onclick = showDesign;
    document.querySelectorAll('[data-design]').forEach(button => { button.onclick = showDesign; });
    const preview = section.querySelector('.choice-preview');
    const choices = [...section.querySelectorAll('[data-module]')];
    function choose(index) {
      const module = result.modules[index];
      choices.forEach((button, choice) => {
        button.setAttribute('aria-selected', String(choice === index));
        button.tabIndex = choice === index ? 0 : -1;
      });
      preview.setAttribute('aria-labelledby', choices[index].id);
      preview.innerHTML = `<p>${displayText(module.body)}</p>
        <ol class="preview-steps">${module.steps.map(step => '<li>'+displayText(step)+'</li>').join('')}</ol>
        <div class="preview-actions"><button data-direction-plan>Bring back an experiment</button>
        <button data-direction-basis>Inspect supporting evidence</button></div>`;
      preview.querySelector('[data-direction-basis]').onclick = () => modal(module.title, sources(module.source_ids));
      preview.querySelector('[data-direction-plan]').onclick = () => inspect(result.claim_id);
    }
    choices.forEach((button, index) => {
      button.onclick = () => choose(index);
      button.onkeydown = event => {
        let next;
        if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = (index + 1) % choices.length;
        else if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = (index + choices.length - 1) % choices.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = choices.length - 1;
        else return;
        event.preventDefault();
        choose(next);
        choices[next].focus();
      };
    });
    choose(0);
    const activeSourceTab = document.querySelector('[data-filter="sources"][aria-pressed="true"]');
    const activeReadmeTab = document.querySelector('[data-repo-tab="readme"][aria-pressed="true"]');
    section.hidden = Boolean(activeSourceTab || activeReadmeTab);
    // Keep navigation controls meaningful after generation completes.
    document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
      section.hidden = button.dataset.filter === 'sources';
    }));
    document.querySelectorAll('[data-repo-tab]').forEach(button => button.addEventListener('click', () => {
      section.hidden = button.dataset.repoTab === 'readme';
    }));
  }
  await run();
}
