// "This site in 2028": the Future Predictor's published forecast for the page being viewed.
// Probabilities come from the public monthly forecast; this file only ranks and displays them.
const SHOW = 6;          // most likely changes to list
const THRESHOLD = 0.2;   // below this chance of change, a fact is treated as staying as it is

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function render(section, data) {
  section.replaceChildren();
  const head = el('div', 'forecast-head');
  head.append(el('h2', '', 'This site in November ' + data.target.slice(0, 4)));
  head.append(el('span', 'badge forecast', 'Forecast'));
  section.append(head);

  if (!data.page) {
    section.append(el('p', 'forecast-note', 'No forecast for this page. Forecasts cover public websites; this page is local or could not be read.'));
    return;
  }
  const live = data.page.live;
  const changes = data.page.facts
    .filter(f => !f.uncertain)
    .map(f => ({...f, chance: f.true_in_2026 ? 1 - f.blend : f.blend}))
    .filter(f => f.chance >= THRESHOLD)
    .sort((a, b) => b.chance - a.chance)
    .slice(0, SHOW);
  if (live) {
    const {linked, read} = data.page.sheets;
    const notes = ['Read live from this page today.'];
    if (read < linked) notes.push(`${read} of ${linked} stylesheets could be read, so design features they might hold are left out.`);
    if (!data.page.english) notes.push('Content facts need an English page, so only design is forecast.');
    section.append(el('p', 'forecast-note', notes.join(' ')));
  } else if (!data.page.exact) section.append(el('p', 'forecast-note', 'Based on ' + data.page.url.replace(/^https?:\/\//, '')));
  if (!changes.length) {
    section.append(el('p', 'forecast-note', 'Little change expected: every tracked fact about this page is likely to stay as it is today.'));
  } else {
    const list = el('ul', 'forecast-list');
    for (const f of changes) {
      const item = el('li');
      item.append(el('strong', 'forecast-chance', Math.round(f.chance * 100) + '%'));
      item.append(el('span', 'forecast-kind', (f.true_in_2026 ? 'May stop: ' : 'May start: ') + (f.id.startsWith('d_') ? 'design' : 'content')));
      item.append(el('span', 'forecast-statement', f.statement));
      list.append(item);
    }
    section.append(list);
  }
  section.append(el('p', 'forecast-source', live
    ? `Trend rates from ${data.covered} tracked sites, updated ${data.page.made}. Tested on 2024 → 2026: the trend alone ` +
      `removed ${Math.round(data.page.skill * 100)}% of the error of assuming nothing changes.`
    : `Forecast made ${data.made}${data.model ? ' with trend + ' + data.model : ' from the trend'}. ` +
      'Tested on 2024 → 2026: this method removed 27% of the error of assuming nothing changes.'));
}

// Tells frame.js whether this site has a forecast, so Future Mode can still open with it
// when the local research service is offline.
const result = hasPage => window.dispatchEvent(new CustomEvent('fm:forecast-result', {detail: {hasPage}}));

window.addEventListener('fm:context-ready', async () => {
  const section = el('section', 'forecast');
  section.setAttribute('aria-label', 'Forecast for this site');
  section.append(el('p', 'forecast-note', 'Loading the 2028 forecast…'));
  document.querySelector('.workspace')?.before(section);
  try {
    const reply = await chrome.runtime.sendMessage({type: 'fm:forecast'});
    if (!reply.ok) throw new Error(reply.error);
    render(section, reply.result);
    result(Boolean(reply.result.page));
  } catch {
    section.replaceChildren(el('p', 'forecast-note', 'The 2028 forecast could not be loaded. Check your connection and reopen Future Mode.'));
    result(false);
  }
});
