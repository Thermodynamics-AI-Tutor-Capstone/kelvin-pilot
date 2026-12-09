import { evidence } from './evidence.js';
import { interview, faculty, guides, usageInsights } from './content.js';

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
// The survey workbook rounds exact half percentages to the nearest even integer.
const wholePercent = new Intl.NumberFormat('en', { maximumFractionDigits: 0, roundingMode: 'halfEven' });
const percent = (count, total) => wholePercent.format(total > 0 ? 100 * count / total : 0);
const formatP = value => value < .001 ? value.toExponential(2) : value.toFixed(3);
// Complete a clipped workbook label for display/search; preserve the source data.
const displayLabel = value => String(value).replace(/Interpolating when both pressure and temperature fall between table en\b/g,
  'Interpolating when both pressure and temperature fall between table entries');
const surveyHighlights = [
  ['Q3.3_4', 'Distinguishing heat, work, and stored energy'],
  ['Q3.2_5', 'Two-variable interpolation in property tables'],
  ['Q3.3_3', 'Reading P–v or T–v diagrams'],
  ['Q3.4_2', 'Writing a closed-system energy balance']
];
const tableRows = { findings: evidence.ev, options: evidence.options, tests: evidence.tests };
const state = { view: 'survey', dataset: 'findings', query: '', adjusted: false };
const $ = selector => document.querySelector(selector);

export function filterEvidenceRows(dataset, query, adjusted = false) {
  const rows = tableRows[dataset] ?? evidence.options;
  const normalized = query.trim().toLocaleLowerCase();
  return rows.filter(row => (dataset !== 'tests' || !adjusted || row[6] < .05)
    && row.map(displayLabel).join(' ').toLocaleLowerCase().includes(normalized));
}

function surveyTiles() {
  return surveyHighlights.map(([question, label]) => {
    const [, count, total] = evidence.ev.find(row => row[3] === question);
    const share = percent(count, total);
    return `<li class="finding-tile" style="--share:${share}%">
      <span class="tile-value">${share}%</span><h4>${escapeHtml(label)}</h4>
      <span class="tile-count">${count} of ${total} students</span>
    </li>`;
  }).join('');
}

function renderEvidence() {
  document.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === state.view)));
  const isSurvey = state.view === 'survey';
  let title, scope, tiles;
  if (isSurvey) {
    title = 'Where students struggled';
    scope = 'Of the students who rated each topic, these are the shares who found it moderately or very difficult. Students could skip topics they hadn’t learned or couldn’t recall.';
    tiles = surveyTiles();
  } else if (state.view === 'interviews') {
    title = 'What students raised in interviews';
    scope = 'Each count shows how many of the 10 interviews raised that theme. A student could raise several themes.';
    tiles = interview.map(([label, count, total, detail]) => `<li class="finding-tile"><span class="tile-value">${count} of ${total}</span><h4>${escapeHtml(label)}</h4><p>${escapeHtml(detail)}</p></li>`).join('');
  } else {
    title = 'What faculty wanted from the tutor';
    scope = 'Three ME 300 faculty members discussed how the tutor could support students during practice.';
    tiles = faculty.map(([label, detail]) => `<li class="finding-tile"><h4>${escapeHtml(label)}</h4><p>${escapeHtml(detail)}</p></li>`).join('');
  }
  $('#research-view-title').textContent = title;
  $('#research-scope').textContent = scope;
  $('#research-tiles').innerHTML = `<ul class="finding-tiles${isSurvey ? '' : ' qualitative-tiles'}">${tiles}</ul>`;
  $('#open-survey-data').hidden = !isSurvey;
}

function renderTable() {
  const isTest = state.dataset === 'tests';
  $('#adjusted-label').hidden = !isTest;
  const rows = filterEvidenceRows(state.dataset, state.query, state.adjusted);
  const unit = { tests: 'test', options: 'response option', findings: 'finding' }[state.dataset] + (rows.length === 1 ? '' : 's');
  const count = `<p class="results-count" role="status" aria-live="polite">${rows.length} ${unit}</p>`;
  if (!rows.length) {
    $('#data-results').innerHTML = `${count}<div class="empty-state"><strong>No matching results</strong><p>Try a different search or clear the table filters.</p><button type="button" class="button button-outline" id="clear-filters">Clear filters</button></div>`;
    return;
  }
  const headings = isTest ? ['Test', 'Method', 'n', 'Result', 'Raw p', 'Adjusted p'] :
    [state.dataset === 'findings' ? 'Item' : 'Question', state.dataset === 'findings' ? 'Finding' : 'Response', 'Count', 'Share'];
  const cells = rows.map(row => isTest ? [row[0], row[1], row[2], row[3], formatP(row[4]), formatP(row[6])] : [row[3], row[0], `${row[1]}/${row[2]}`, `${percent(row[1], row[2])}%`]);
  const tableName = $('#dataset').selectedOptions[0].textContent;
  $('#data-results').innerHTML = `${count}<div class="table-scroll" tabindex="0" role="region" aria-label="${tableName}, scroll for more results"><table><caption class="sr-only">${tableName}</caption><thead><tr>${headings.map(heading => `<th scope="col">${heading}</th>`).join('')}</tr></thead><tbody>${cells.map(row => `<tr>${row.map((cell, index) => `<td${(isTest ? [2,4,5] : [2,3]).includes(index) ? ' class="numeric"' : ''}>${escapeHtml(displayLabel(cell))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function renderUsageTheme(button) {
  const insight = usageInsights[button.dataset.usageTheme];
  if (!insight) return;
  document.querySelectorAll('[data-usage-theme]').forEach(word => {
    word.setAttribute('aria-pressed', String(word === button));
  });
  const passage = document.createElement(insight.quote ? 'blockquote' : 'p');
  passage.textContent = insight.quote ? '“' + insight.quote + '”' : insight.takeaway;
  $('#usage-theme-name').textContent = button.textContent + (insight.quote ? ' · Team quote' : ' · Team takeaway');
  $('#usage-theme-copy').replaceChildren(passage);
}

if (typeof document !== 'undefined') {
  renderUsageTheme($('[data-usage-theme][aria-pressed="true"]'));
  renderEvidence();
  $('.switches').hidden = false;
  $('#open-survey-data').addEventListener('click', () => {
    renderTable();
    $('#survey-dialog').showModal();
  });
  $('#practice-guides').innerHTML = Object.entries(guides).map(([audience, entries]) => `<article class="practice-guide"><h3>${audience === 'student' ? 'For students' : 'For faculty'}</h3>${entries.map(([heading, copy, example], index) => `<details${index === 0 ? ' open' : ''}><summary>${escapeHtml(heading)}</summary><p>${escapeHtml(copy)}</p><p class="example"><strong>Try this:</strong> ${escapeHtml(example)}</p></details>`).join('')}</article>`).join('');
  document.addEventListener('click', event => {
    const themeButton = event.target.closest('[data-usage-theme]');
    if (themeButton) renderUsageTheme(themeButton);
    const sourceButton = event.target.closest('[data-view]');
    if (sourceButton) { state.view = sourceButton.dataset.view; renderEvidence(); }
    if (event.target.closest('#clear-filters')) {
      state.query = ''; state.adjusted = false;
      $('#data-search').value = ''; $('#adjusted-only').checked = false;
      renderTable(); $('#data-search').focus();
    }
  });
  document.addEventListener('change', event => {
    const { id, value, checked } = event.target;
    if (id === 'dataset') { state.dataset = value; renderTable(); }
    if (id === 'adjusted-only') { state.adjusted = checked; renderTable(); }
  });
  $('#data-search').addEventListener('input', event => { state.query = event.target.value; renderTable(); });
}
