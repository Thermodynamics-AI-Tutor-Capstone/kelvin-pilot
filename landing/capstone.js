import { evidence } from './evidence.js';
import { interview, faculty, weekly, guides, usageThemes, usageThemeSources } from './content.js';

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const percent = (count, total) => total > 0 ? Math.round(100 * count / total) : 0;
const formatP = value => value < .001 ? value.toExponential(2) : value.toFixed(3);
// Complete a clipped workbook label for display/search; preserve the source data.
const displayLabel = value => String(value).replace(/Interpolating when both pressure and temperature fall between table en\b/g,
  'Interpolating when both pressure and temperature fall between table entries');
const topics = {
  'Tutor support': [7, 8, 11, 12, 16, 17, 18],
  'Study resources': [2, 3, 4, 13, 14, 15],
  'Trust and privacy': [9, 10, 19],
  'Thermodynamics difficulty': Array.from({ length: 21 }, (_, index) => index + 20)
};
const evidenceById = new Map(evidence.ev.map((row, index) => [index + 2, row]));
const state = { view: 'survey', topic: 'Tutor support', dataset: 'options', query: '', adjusted: false };
const $ = selector => document.querySelector(selector);

export function filterEvidenceRows(dataset, query, adjusted = false) {
  const rows = dataset === 'tests' ? evidence.tests : evidence.options;
  const normalized = query.trim().toLocaleLowerCase();
  return rows.filter(row => (dataset !== 'tests' || !adjusted || row[6] < .05)
    && row.map(displayLabel).join(' ').toLocaleLowerCase().includes(normalized));
}

function renderBars(rows, interviews = false) {
  return `<div class="bars">${rows.map(([label, count, total, detail]) => `<div class="bar-row"><div class="bar-top"><span>${escapeHtml(displayLabel(label).replace(/^Difficulty \([^)]+\): /, ''))}</span><span class="bar-value"><strong>${percent(count, total)}%</strong><small>${count} of ${total}</small></span></div><div class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:${percent(count, total)}%"></span></div><p class="bar-caption">${interviews ? escapeHtml(detail) : `Survey item ${escapeHtml(detail)}`}</p></div>`).join('')}</div>`;
}

function renderEvidence() {
  document.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === state.view)));
  if (state.view === 'faculty') {
    $('#evidence-panel').innerHTML = `<h3>Where faculty want the tutor to help</h3><p>October 29, 2026 · 3 faculty. These are themes from the group discussion, not individual vote counts. A shared microphone limited speaker attribution.</p><div class="faculty-grid">${faculty.map(([heading, copy]) => `<article><h4>${escapeHtml(heading)}</h4><p>${escapeHtml(copy)}</p></article>`).join('')}</div>`;
    return;
  }
  const isInterview = state.view === 'interviews';
  const isDifficulty = !isInterview && state.topic === 'Thermodynamics difficulty';
  const rows = isInterview ? interview : topics[state.topic].map(id => evidenceById.get(id));
  const scope = isInterview ? 'Counts represent themes raised in the 10 interviews, including think-aloud use of the early tutor. These qualitative counts are not a learning-outcome measure.' : isDifficulty ? 'Share of eligible respondents who rated each topic moderately or very difficult. Denominators include only students who covered that topic; percentages are rounded.' : 'Each result shows its own eligible sample size. Percentages are rounded; question-level response counts are preserved.';
  $('#evidence-panel').innerHTML = `<h3>${isInterview ? 'What students raised in interviews' : 'What students told us in the survey'}</h3><p>${scope}</p>${isInterview ? '' : `<label class="field-label">Survey topic<select id="survey-topic">${Object.keys(topics).map(topic => `<option${topic === state.topic ? ' selected' : ''}>${escapeHtml(topic)}</option>`).join('')}</select></label>`}${renderBars(rows, isInterview)}${isDifficulty ? '<p class="scope-note" style="margin-top:1.5rem">Small samples on later topics are early signals.</p>' : ''}`;
}

function renderTable() {
  const isTest = state.dataset === 'tests';
  $('#adjusted-label').hidden = !isTest;
  const rows = filterEvidenceRows(state.dataset, state.query, state.adjusted);
  const unit = isTest ? (rows.length === 1 ? 'test' : 'tests') : (rows.length === 1 ? 'response option' : 'response options');
  const count = `<p class="results-count" role="status" aria-live="polite">${rows.length} ${unit}</p>`;
  if (!rows.length) {
    $('#data-results').innerHTML = `${count}<div class="empty-state"><strong>No matching results</strong><p>Try a different search or clear the table filters.</p><button type="button" class="button button-outline" id="clear-filters">Clear filters</button></div>`;
    return;
  }
  const headings = isTest ? ['Test', 'Method', 'n', 'Result', 'Raw p', 'Adjusted p'] : ['Question', 'Response', 'Count', 'Share'];
  const cells = rows.map(row => isTest ? [row[0], row[1], row[2], row[3], formatP(row[4]), formatP(row[6])] : [row[3], row[0], `${row[1]}/${row[2]}`, `${percent(row[1], row[2])}%`]);
  $('#data-results').innerHTML = `${count}<div class="table-scroll" tabindex="0" role="region" aria-label="${isTest ? 'Exploratory statistical tests' : 'Survey response options'}, scroll for more results"><table><caption class="sr-only">${isTest ? 'Exploratory statistical tests from the survey analysis' : 'Aggregate survey response options with eligible denominators'}</caption><thead><tr>${headings.map(heading => `<th scope="col">${heading}</th>`).join('')}</tr></thead><tbody>${cells.map(row => `<tr>${row.map((cell, index) => `<td${(isTest ? [2,4,5] : [2,3]).includes(index) ? ' class="numeric"' : ''}>${escapeHtml(displayLabel(cell))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function renderWeek(number) {
  const week = weekly.find(row => row[0] === number);
  if (!week) return;
  const [id, heading, activity, reflection] = week;
  $('#week-panel').innerHTML = `<span class="small-label">Week ${id}</span><h3>${escapeHtml(heading)}</h3><p>${escapeHtml(activity)}</p><div class="reflection-lesson"><strong>What the team learned</strong><p>${escapeHtml(reflection)}</p></div>`;
}

function renderUsageTheme(id) {
  const theme = usageThemes.find(theme => theme.id === id);
  if (!theme) return;
  document.querySelectorAll('[data-usage-theme]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.usageTheme === id));
  });
  const source = usageThemeSources.find(source => source.id === theme.quoteSource);
  if (!theme.quote || !source) return;
  $('#usage-theme-detail').innerHTML = `<blockquote><p>“${escapeHtml(theme.quote)}”</p><footer><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}<span class="sr-only"> (opens in a new tab; existing access required)</span></a></footer></blockquote>`;
}

if (typeof document !== 'undefined') {
  renderEvidence();
  renderTable();
  $('#practice-guides').innerHTML = Object.entries(guides).map(([audience, entries]) => `<article class="practice-guide"><h3>${audience === 'student' ? 'For students' : 'For faculty'}</h3>${entries.map(([heading, copy, example], index) => `<details${index === 0 ? ' open' : ''}><summary>${escapeHtml(heading)}</summary><p>${escapeHtml(copy)}</p><p class="example"><strong>Try this:</strong> ${escapeHtml(example)}</p></details>`).join('')}</article>`).join('');
  document.addEventListener('click', event => {
    const themeButton = event.target.closest('[data-usage-theme]');
    if (themeButton) renderUsageTheme(themeButton.dataset.usageTheme);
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
    if (id === 'survey-topic') { state.topic = value; renderEvidence(); $('#survey-topic').focus(); }
    if (id === 'dataset') { state.dataset = value; renderTable(); }
    if (id === 'adjusted-only') { state.adjusted = checked; renderTable(); }
    if (id === 'week-select') renderWeek(Number(value));
  });
  $('#data-search').addEventListener('input', event => { state.query = event.target.value; renderTable(); });
}
