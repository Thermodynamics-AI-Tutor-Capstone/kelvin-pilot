import { renderLibrary } from './library.js';
const app = document.querySelector('#app');
const signout = document.querySelector('#signout');
const identity = document.querySelector('#identity');
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const state = { token: sessionStorage.getItem('kelvin-demo-token'), account: null, courses: [], courseId: null,
  detail: null, analytics: null, student: null, tab: 'activity', category: 'topic', query: '', selected: null, preview: false,
  adminSelected: null, adminQuery: '', adminRole: '', adminOffset: 0, adminActivityOffset: 0, studioSelected: null,
  folder: '', librarySection: 'root', libraryQuery: '', librarySelected: null, requestQuery: '', requestOffset: 0,
  overviewCourseId: '', adminCourseId: '' };
const demoAnalytics = () => {
  const now = new Date(); now.setUTCHours(0, 0, 0, 0);
  const requests = [18, 24, 21, 34, 38, 29, 26, 43, 51, 47, 58, 54, 67, 63];
  const reflections = [6, 7, 6, 9, 10, 8, 7, 11, 14, 12, 16, 15, 19, 17];
  return { suppressed: false, sample: true, timeline: requests.map((count, index) => ({
    date: new Date(now.getTime() - (13 - index) * 86400_000).toISOString().slice(0, 10), requests: count, reflections: reflections[index] })),
    topicTrends: [{ id: 'topic:m7-07-entropy', previous: 12, recent: 23 }, { id: 'topic:m5-04-energy-conservation', previous: 18, recent: 21 }, { id: 'topic:m4-03-phase-decision-tree', previous: 9, recent: 17 }, { id: 'topic:m6-03-example-steady-flow-energy-conservation', previous: 8, recent: 14 }, { id: 'topic:m8-03-heat-pump-refrigerator', previous: 6, recent: 12 }],
    questionTrends: [{ id: 'topic:m7-07-entropy', previous: 16, recent: 29 }, { id: 'topic:m5-04-energy-conservation', previous: 14, recent: 24 }, { id: 'topic:m4-03-phase-decision-tree', previous: 11, recent: 19 }, { id: 'topic:m6-03-example-steady-flow-energy-conservation', previous: 9, recent: 15 }, { id: 'topic:m8-03-heat-pump-refrigerator', previous: 7, recent: 13 }],
    cardTrends: [{ id: 'topic:m7-07-entropy', previous: 15, recent: 30 }, { id: 'topic:m4-03-phase-decision-tree', previous: 11, recent: 21 }, { id: 'topic:m5-04-energy-conservation', previous: 13, recent: 19 }, { id: 'topic:m6-03-example-steady-flow-energy-conservation', previous: 7, recent: 14 }],
    misconceptionTrends: [{ id: 'misc:m15-adiabatic-implies-isentropic', previous: 6, recent: 14 }, { id: 'misc:m01-heat-energy-temperature-conflated', previous: 9, recent: 11 }, { id: 'misc:m05-adiabatic-and-isothermal-conflated', previous: 8, recent: 10 }, { id: 'misc:m07-work-is-not-energy-transfer', previous: 7, recent: 9 }],
    misconceptions: [{ id: 'misc:m15-adiabatic-implies-isentropic', count: 13 }, { id: 'misc:m01-heat-energy-temperature-conflated', count: 9 }],
    tools: [{ id: 'get_card', count: 128 }, { id: 'search_course', count: 92 }, { id: 'ask_kelvin', count: 61 },
      { id: 'save_reflection', count: 37 }] };
};
function error(message) { const node = document.querySelector('#message'); if (node) node.textContent = message; }
async function api(path, { method = 'GET', body, auth = true } = {}) {
  const response = await fetch(path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}),
    ...(auth && state.token ? { authorization: `Bearer ${state.token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
  return data;
}
function setSession(session) {
  state.token = session.token; state.account = session.account;
  sessionStorage.setItem('kelvin-demo-token', state.token);
  state.courseId = null; state.tab = state.account.role === 'student' ? 'learning' : state.account.role === 'operator' ? 'admin' : 'activity';
  return loadWorkspace();
}
signout.addEventListener('click', async () => {
  try { if (state.token) await api('/api/logout', { method: 'POST' }); } catch {}
  sessionStorage.removeItem('kelvin-demo-token'); state.token = null; state.account = null;
  state.preview = false; identity.textContent = ''; signout.classList.add('hidden');
  await welcome();
});
async function welcome() {
  signout.classList.add('hidden'); identity.textContent = '';
  app.innerHTML = `<div class="welcome-screen"><section class="intro"><p class="eyebrow">Your course workspace</p><h1>Welcome to Kelvin</h1><p class="lead">Choose how you use Kelvin to open your dashboard.</p></section>
    <div class="entry-grid"><section class="panel entry-card"><span class="entry-icon" aria-hidden="true">S</span><h2>Student</h2><p>Use the PSU email you connected to Kelvin in your chat app. This pilot does not verify email ownership yet.</p>
      <form id="student-form"><label>PSU email<input type="email" name="email" placeholder="you@psu.edu" autocomplete="email" required></label>
      <button class="button full">Open dashboard</button></form></section>
    <section class="panel entry-card"><span class="entry-icon" aria-hidden="true">P</span><h2>Instructor</h2>
      <form id="professor-form">
      <label>PSU email<input name="email" type="email" placeholder="you@psu.edu" autocomplete="username" required></label>
      <label>Password<input type="password" name="password" autocomplete="current-password" required></label>
      <button class="button full" id="professor-submit">Sign in</button></form><p class="hint">Need an account? Ask the Kelvin operator. <button class="quiet" id="sample-view" type="button">Or open a sample view</button></p></section></div>
    <p id="message" class="error" role="alert"></p><p class="welcome-help">New to Kelvin? <a href="/#connect">See connection steps</a></p></div>`;
  document.querySelector('#student-form').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget));
    try { await setSession(await api('/api/student-session', { method: 'POST', body: values, auth: false })); } catch (e) { error(e.message); }
  });
  document.querySelector('#professor-form').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget));
    try { await setSession(await api('/api/professor-session',
      { method: 'POST', body: values, auth: false })); } catch (e) { error(e.message); }
  });
  document.querySelector('#sample-view').addEventListener('click', async () => {
    state.account = { id: 'sample-professor', role: 'sample', name: 'Demo Professor' }; state.token = null;
    state.courses = [{ id: 'demo-me300', code: 'ME 300', title: 'ME 300 Engineering Thermodynamics' }];
    state.courseId = 'demo-me300'; state.tab = 'activity'; state.preview = true;
    state.detail = { course: state.courses[0], cards: [], skills: [], files: [] };
    await loadSampleContent(); renderWorkspace();
  });
}
async function loadSampleContent() {
  const professors = await api('/api/professors', { auth: false });
  const stock = professors.find(p => p.id === 'demo-professor')?.courses[0];
  if (!stock) return;
  const content = await fetch('/api/public-content').then(r => r.json());
  state.detail = { course: stock, ...content };
}
async function loadWorkspace() {
  state.courses = await api('/api/courses');
  if (!state.courses.some(c => c.id === state.courseId))
    state.courseId = (state.account.role === 'student' ? state.courses[0] :
      [...state.courses].reverse().find(c => c.createdAt && !c.sourceCourse))?.id || state.courses[0]?.id;
  if (state.account.role === 'student') state.student = await api('/api/student');
  await loadCourse();
}
async function loadCourse() {
  if (!state.courseId) return renderWorkspace();
  const id = encodeURIComponent(state.courseId);
  state.detail = await api(`/api/courses/${id}`);
  state.analytics = ['instructor','operator'].includes(state.account.role) ? await api(`/api/courses/${id}/analytics`) : null;
  state.preview = false;
  state.selected = null; state.folder = ''; state.librarySection = 'root'; state.librarySelected = null; renderWorkspace();
}
function renderWorkspace() {
  const professor = state.account.role !== 'student';
  identity.textContent = state.account.email || state.account.name;
  signout.classList.remove('hidden');
  const course = state.detail?.course || state.courses[0];
  const role = state.account.role;
  const groups = role === 'student' ? [
    { label: 'My learning', tabs: [['learning', 'My learning']] },
    { label: 'Library', tabs: [['files', 'Library']] }
  ] : [
    { label: 'Overview', tabs: [['activity', 'Overview']] },
    { label: 'Library', tabs: [['files', 'Library']] },
    ...(role === 'operator' ? [{ label: 'People', tabs: [['admin', 'People']] }] : [])
  ];
  const currentGroup = groups.find(group => group.tabs.some(([id]) => id === state.tab)) || groups[0];
  if (!currentGroup.tabs.some(([id]) => id === state.tab)) state.tab = currentGroup.tabs[0][0];
  app.innerHTML = `<nav class="nav-tabs" aria-label="Workspace sections">${groups.map(group =>
      `<button data-primary="${group.tabs[0][0]}" class="${group === currentGroup ? 'active' : ''}">${group.label}</button>`).join('')}</nav>
    ${currentGroup.tabs.length > 1 ? `<nav class="subnav" aria-label="${currentGroup.label} sections">${currentGroup.tabs.map(([id, label]) =>
      `<button data-tab="${id}" class="${state.tab === id ? 'active' : ''}">${label}</button>`).join('')}</nav>` : ''}
    <section id="workspace-body"></section>`;
  document.querySelectorAll('[data-primary]').forEach(button => button.addEventListener('click', () => { state.tab = button.dataset.primary; renderWorkspace(); }));
  document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => { state.tab = button.dataset.tab; renderWorkspace(); }));
  if (state.tab === 'activity') renderActivity();
  if (state.tab === 'learning') renderLearning();
  if (state.tab === 'files') renderFiles().catch(e => showError(e.message));
  if (state.tab === 'admin') renderAdmin().catch(e => showError(e.message));
}
function showError(message) { const body = document.querySelector('#workspace-body'); if (body) body.innerHTML = `<p class="error">${escapeHtml(message)}</p>`; }
function chart(title, series, field, color) {
  const visible = series.map((point, index) => ({ x: index, y: point[field], date: point.date })).filter(point => point.y !== null);
  const max = Math.max(1, ...visible.map(point => point.y));
  const x = index => 44 + index * (522 / Math.max(1, series.length - 1)), y = value => 128 - (value / max) * 100;
  let segments = [], current = [];
  for (let i = 0; i < series.length; i++) {
    const value = series[i][field];
    if (value === null) { if (current.length) segments.push(current); current = []; }
    else current.push(`${current.length ? 'L' : 'M'}${x(i)},${y(value).toFixed(1)}`);
  }
  if (current.length) segments.push(current);
  const paths = segments.map(segment => `<path d="${segment.join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const dots = visible.map(point => `<circle cx="${x(point.x)}" cy="${y(point.y).toFixed(1)}" r="3.5" fill="${color}"><title>${escapeHtml(point.date)}: ${point.y}</title></circle>`).join('');
  return `<section class="panel chart-card"><h2>${title}</h2>
    <svg viewBox="0 0 620 165" role="img" aria-label="${title} over 14 days"><line x1="44" y1="128" x2="566" y2="128" stroke="#cad7dc"/>
    <text x="4" y="22" class="axis">${max}</text><text x="18" y="132" class="axis">0</text>${paths}${dots}
    <text x="44" y="153" class="axis">${escapeHtml(series[0]?.date || '')}</text><text x="490" y="153" class="axis">${escapeHtml(series.at(-1)?.date || '')}</text></svg>
    <details><summary>View daily values</summary><div class="daily-list">${series.map(point => `<span>${escapeHtml(point.date)}</span><span>${point[field] === null ? 'Hidden' : point[field]}</span>`).join('')}</div></details></section>`;
}
function comparison(items, title) {
  if (!items?.length) return `<section class="panel"><h2>${title}</h2><p class="muted">No visible data yet.</p></section>`;
  const names = new Map([...(state.detail?.cards || []).map(card => [card.id, card.title]),
    ...(state.detail?.files || []).map(file => [file.id, file.name])]);
  const max = Math.max(1, ...items.map(item => Math.max(item.recent, item.previous)));
  return `<section class="panel"><h2>${title}</h2><div class="compare-list">${items.map(item =>
    `<div class="compare-row"><div class="compare-label"><strong>${escapeHtml(names.get(item.id) || item.id)}</strong><span>${item.previous} → ${item.recent}</span></div>
    <div class="bar-pair"><span style="width:${Math.max(2, item.previous / max * 100)}%"></span><span style="width:${Math.max(2, item.recent / max * 100)}%"></span></div></div>`).join('')}</div>
    <p class="legend"><i></i> Previous 7 days <i></i> Recent 7 days</p></section>`;
}
function rankedBars(items, title, names = {}) {
  const max = Math.max(1, ...items.map(item => item.count));
  return `<section class="panel"><h2>${title}</h2>${items.length ? `<div class="ranked-bars">${items.map(item =>
    `<div><span>${escapeHtml(names[item.id] || item.id)}</span><strong>${item.count}</strong><i style="width:${Math.max(3, item.count / max * 100)}%"></i></div>`).join('')}</div>` :
    '<p class="muted">No activity yet.</p>'}</section>`;
}
function weeklyChange(recent, previous) {
  if (!previous) return recent ? `${recent} in the past 7 days · none in the prior 7` : 'No activity in the past 14 days';
  const delta = Math.round((recent - previous) / previous * 100);
  return `${recent} in the past 7 days · ${previous} in the prior 7 · ${delta > 0 ? '+' : ''}${delta}%`;
}
function lessonComparison(items, title, showCourse = false) {
  const names = new Map([...(state.detail?.cards || []).map(card => [card.id, card.title]),
    ...(state.detail?.files || []).map(file => [file.id, file.name])]);
  const ranked = [...(items || [])].sort((a, b) => b.recent - a.recent || b.previous - a.previous).slice(0, 6);
  const max = Math.max(1, ...ranked.map(item => Math.max(item.recent, item.previous)));
  return `<section class="panel lesson-panel"><div class="section-title"><div><h2>${escapeHtml(title)}</h2><p class="muted">Course content opened by students in the past 7 days and the 7 days before that.</p></div></div>
    ${ranked.length ? `<div class="lesson-rows">${ranked.map(item => `<div class="lesson-row"><div class="lesson-name"><strong>${escapeHtml(item.title || names.get(item.id) || item.id)}</strong>
      ${showCourse ? `<small>${escapeHtml(item.course)}</small>` : ''}</div><div class="lesson-bars"><i style="width:${item.previous / max * 100}%"></i><i style="width:${item.recent / max * 100}%"></i></div>
      <span>${item.previous} → <strong>${item.recent}</strong></span></div>`).join('')}</div><p class="legend"><i></i> Prior 7 days <i></i> Past 7 days</p>` :
      '<p class="muted">No lesson opens were recorded in either week. This chart will fill as students use Kelvin.</p>'}</section>`;
}
function activityMix(items) {
  const categories = [
    ['Open material', ['get_card', 'get_course_file'], '#247a82'],
    ['Ask or search', ['ask_kelvin', 'search_course'], '#ba7446'],
    ['Save learning', ['save_reflection'], '#7774ae']
  ];
  const counts = categories.map(([name, tools, color]) => ({ name, color,
    count: (items || []).filter(item => tools.includes(item.id)).reduce((sum, item) => sum + item.count, 0) }));
  const known = new Set(categories.flatMap(([, tools]) => tools));
  counts.push({ name: 'Other tools', color: '#9bacb1', count: (items || []).filter(item => !known.has(item.id)).reduce((sum, item) => sum + item.count, 0) });
  const total = counts.reduce((sum, item) => sum + item.count, 0); let cursor = 0;
  const gradient = counts.filter(item => item.count).map(item => { const start = cursor; cursor += item.count / total * 100;
    return `${item.color} ${start}% ${cursor}%`; }).join(', ');
  return `<section class="panel mix-panel"><h2>How students used Kelvin</h2><p class="muted">Share of all recorded student tool calls in this view.</p>
    ${total ? `<div class="mix-content"><div class="mix-donut" style="background:conic-gradient(${gradient})" role="img" aria-label="Tool usage shares"><div><strong>${total}</strong><small>calls</small></div></div>
      <div class="mix-legend">${counts.filter(item => item.count).map(item => `<div><i style="background:${item.color}"></i><span>${item.name}</span><strong>${Math.round(item.count / total * 100)}%</strong></div>`).join('')}</div></div>` :
      '<p class="muted">No student tool calls recorded yet.</p>'}</section>`;
}
const overviewOptions = () => state.courses.filter(course => state.account.role === 'operator' || course.professorId === state.account.id);
function overviewSelector() {
  const courses = overviewOptions();
  return `<label class="library-course-select">${state.account.role === 'operator' ? 'Overview for' : 'Class'}<select id="overview-course">
    ${state.account.role === 'operator' ? `<option value="" ${state.overviewCourseId ? '' : 'selected'}>All courses</option>` : ''}
    ${courses.map(course => `<option value="${escapeHtml(course.id)}" ${(state.account.role === 'operator' ? state.overviewCourseId : state.courseId) === course.id ? 'selected' : ''}>${escapeHtml(course.title)}</option>`).join('')}</select></label>`;
}
function wireOverviewSelector() {
  document.querySelector('#overview-course')?.addEventListener('change', async event => {
    const id = event.target.value;
    if (!id && state.account.role === 'operator') { state.overviewCourseId = ''; renderActivity(); return; }
    state.overviewCourseId = id; state.courseId = id;
    try { await loadCourse(); } catch (e) { showError(e.message); }
  });
}
async function renderOverallActivity() {
  const body = document.querySelector('#workspace-body');
  body.innerHTML = `<div class="section-title"><div><h2>Overview</h2><p class="muted">Kelvin activity across all courses over time.</p></div>${overviewSelector()}</div><p id="overview-loading" class="muted">Loading charts…</p>`;
  wireOverviewSelector();
  const data = await api('/api/admin/analytics');
  if (state.tab !== 'activity' || state.overviewCourseId) return;
  body.querySelector('#overview-loading')?.remove();
  body.insertAdjacentHTML('beforeend', `<section class="panel insight-banner"><p class="eyebrow">Across all courses · last 14 days</p><h3>${escapeHtml(weeklyChange(data.weeks.recent, data.weeks.previous))}</h3>
    <p>Student MCP requests. Use the lesson comparison to see which materials drew attention; a high count alone does not show whether students understood them.</p></section>
    ${lessonComparison(data.lessonTrends, 'Which lessons are students opening?', true)}
    <div class="chart-grid">${chart('Student requests by day', data.timeline, 'requests', '#247a82')}${activityMix(data.tools)}</div>
    <details class="more-detail"><summary>More course context</summary><div class="chart-grid">${chart('Saved reflections by day', data.timeline, 'reflections', '#ba7446')}${rankedBars(data.courses, 'Calls by course',
      Object.fromEntries(state.courses.map(course => [course.id, course.title])))}</div></details>`);
}
function renderActivity() {
  if (state.account.role === 'operator' && !state.overviewCourseId) {
    renderOverallActivity().catch(e => showError(e.message)); return;
  }
  const real = state.analytics, data = state.preview || state.account.role === 'sample' ? demoAnalytics() : real;
  const sample = Boolean(data?.sample);
  const body = document.querySelector('#workspace-body');
  body.innerHTML = `<div class="section-title"><div><h2>Overview <span class="period-label">Last 14 days</span>${sample ? '<span class="sample-badge">Sample data</span>' : ''}</h2>
    <p class="muted">${escapeHtml(state.detail?.course?.title || 'Course')} · requests, reflections, and learning trends.</p></div>
    ${state.account.role === 'sample' ? '' : overviewSelector()}</div>
    ${!data || data.suppressed ? `<div class="panel empty-state"><h2>No class activity to show yet</h2><p>Charts appear after five students use this course.</p></div>` :
    `<section class="panel insight-banner"><p class="eyebrow">Course activity · last 14 days</p><h3>${escapeHtml(weeklyChange(data.timeline.slice(-7).reduce((n, d) => n + (d.requests || 0), 0), data.timeline.slice(0, 7).reduce((n, d) => n + (d.requests || 0), 0)))}</h3>
      <p>Student requests to Kelvin. Opened content and saved reflections below show where to look next; they are not measures of mastery.</p></section>
    ${lessonComparison(data.cardTrends, 'Which lessons are students opening?')}
    <div class="chart-grid">${chart('Student requests by day', data.timeline, 'requests', '#247a82')}${activityMix(data.tools)}</div>
    <div class="chart-grid">${comparison(data.questionTrends, 'Topics students searched')}${comparison(data.misconceptionTrends, 'Misconceptions tagged in reflections')}</div>
    <details class="more-detail"><summary>More learning context</summary><div class="chart-grid">${chart('Saved reflections by day', data.timeline, 'reflections', '#ba7446')}${comparison(data.topicTrends, 'Topics in saved reflections')}</div></details>
    ${sample ? '' : `<section class="panel"><h2>Class takeaway</h2><p>${escapeHtml(real?.insight?.conclusion || 'No takeaway yet.')}</p>
    ${real?.insight?.suggestion ? `<p><strong>Suggested teaching move:</strong> ${escapeHtml(real.insight.suggestion)} <small>Model-generated from aggregate counts</small></p>` : ''}
    <p class="muted">${real?.insight ? `${real.insight.sourceCount} source calls · ${real.insight.studentCount} students · generated ${escapeHtml(new Date(real.insight.generatedAt).toLocaleString())}` : ''}</p>
    ${real?.insight?.trends?.length ? `<details><summary>Evidence behind this conclusion</summary><ul class="simple-list">${real.insight.trends.slice(0,8).map(item =>
      `<li>${escapeHtml((state.detail?.cards || []).find(card => card.id === item.id)?.title || item.id)} · ${item.count} opens by ${item.studentCount} students</li>`).join('')}</ul>
      <p class="muted">Evidence event IDs: ${escapeHtml(real.insight.evidenceEventIds.slice(0,12).join(', '))}</p></details>` : ''}
    ${real?.insight?.questionTopics?.length ? `<details><summary>Question topics from student activity</summary><ul class="simple-list">${real.insight.questionTopics.slice(0,8).map(item =>
      `<li>${escapeHtml((state.detail?.cards || []).find(card => card.id === item.id)?.title || item.id)} · ${item.studentCount} students</li>`).join('')}</ul>
      <p class="muted">Topic labels are model-generated. Evidence includes MCP calls and student-imported prompts.</p></details>` : ''}
    ${['instructor','operator'].includes(state.account.role) ? '<button class="button secondary" id="run-dream">Refresh synthesis</button>' : ''}</section>`}`}`;
  wireOverviewSelector();
  document.querySelector('#run-dream')?.addEventListener('click', async () => {
    try { await api(`/api/courses/${encodeURIComponent(state.courseId)}/dream`, { method: 'POST' }); await loadCourse(); }
    catch (e) { showError(e.message); }
  });
  if (state.account.role === 'operator' || (state.account.role === 'instructor' && state.detail?.course?.professorId === state.account.id)) renderCourseRequests().catch(e => {
    const node = document.querySelector('#request-feed'); if (node) node.textContent = e.message;
  });
}
async function renderCourseRequests() {
  const courseId = state.courseId;
  const body = document.querySelector('#workspace-body');
  body.insertAdjacentHTML('beforeend', `<details class="panel request-panel"><summary>Inspect individual MCP requests</summary><div class="section-title"><div><h2>Student requests</h2>
    <p class="muted">Search tool calls for this course. Open a row for details; Kelvin does not store full AI chats or tool responses.</p></div>
    <button id="export-requests" class="button secondary" type="button">Export CSV</button></div>
    <div class="request-tools"><input id="request-search" type="search" placeholder="Search question, tool, or student" aria-label="Search student requests"><button id="request-clear" type="button">Clear</button></div>
    <div id="request-feed">Loading requests…</div></details>`);
  const search = document.querySelector('#request-search'); search.value = state.requestQuery;
  const load = async () => {
    const q = state.requestQuery, offset = state.requestOffset;
    const data = await api(`/api/courses/${encodeURIComponent(courseId)}/requests?offset=${offset}&q=${encodeURIComponent(q)}`);
    if (state.courseId !== courseId || q !== state.requestQuery || offset !== state.requestOffset || !document.querySelector('#request-feed')) return;
    document.querySelector('#request-feed').innerHTML = data.rows.length ? `<div class="request-list">${data.rows.map(row => {
      const detail = row.arguments?.question || row.arguments?.query || row.arguments?.id || row.arguments?.name || '';
      return `<details class="request-row"><summary><strong>${escapeHtml(row.tool)}</strong><span>${escapeHtml(row.client || 'AI app')}</span><time>${escapeHtml(new Date(row.at).toLocaleString())}</time></summary>
        <div class="request-detail"><span>${escapeHtml(row.studentId || 'Student account')} · ${escapeHtml(row.status)}</span>
        ${detail ? `<p>${escapeHtml(detail)}</p>` : ''}</div></details>`;
    }).join('')}</div><div class="pager"><span>${data.total ? `${data.offset + 1}–${data.offset + data.rows.length} of ${data.total}` : 'No matches'}</span>
      <span><button class="quiet" id="request-prev" ${offset ? '' : 'disabled'}>Previous</button><button class="quiet" id="request-next" ${offset + data.rows.length < data.total ? '' : 'disabled'}>Next</button></span></div>` :
      '<p class="muted">No requests match this search.</p>';
    document.querySelector('#request-prev')?.addEventListener('click', () => { state.requestOffset = Math.max(0, state.requestOffset - 8); load(); });
    document.querySelector('#request-next')?.addEventListener('click', () => { state.requestOffset += 8; load(); });
  };
  await load();
  let timer;
  search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.requestQuery = search.value; state.requestOffset = 0; load(); }, 180); });
  document.querySelector('#request-clear').addEventListener('click', () => { search.value = ''; state.requestQuery = ''; state.requestOffset = 0; load(); search.focus(); });
  document.querySelector('#export-requests').addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true; button.textContent = 'Preparing export…';
    try {
      const exportData = await api(`/api/courses/${encodeURIComponent(courseId)}/requests?export=1`);
      const cells = value => `"${String(value ?? '').replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
      const columns = ['at','studentId','client','tool','arguments','status','durationMs','courseVersion'];
      const csv = [columns.map(cells).join(','), ...exportData.rows.map(row => columns.map(key =>
        cells(key === 'arguments' ? JSON.stringify(row.arguments) : row[key])).join(','))].join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = `kelvin-requests-${courseId}.csv`;
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { document.querySelector('#request-feed').insertAdjacentHTML('beforeend', `<p class="error">${escapeHtml(e.message)}</p>`); }
    finally { button.disabled = false; button.textContent = 'Export CSV'; }
  });
}
function renderLearning() {
  const data = state.student;
  const body = document.querySelector('#workspace-body');
  body.innerHTML = `<div class="section-title"><div><h2>My learning</h2><p class="muted">${escapeHtml(data?.professor || '')}</p></div><button id="refresh-student" class="button secondary">Refresh</button></div>
    <section class="panel"><h2>Saved learning</h2>${data?.reflections?.length ? `<div class="record-list">${data.reflections.map(item =>
    `<article class="record"><time>${escapeHtml(new Date(item.at).toLocaleDateString())} · ${escapeHtml(item.courseTitle || '')}</time><p>${escapeHtml(item.statement)}</p><small>Topics: ${escapeHtml((item.topics || []).join(', ') || 'Classification pending')}</small></article>`).join('')}</div>` :
    '<p class="muted">No saved notes yet.</p>'}</section>
    <div class="chart-grid">${chart('My Kelvin requests · 14 days', data?.timeline || [], 'requests', '#247a82')}
      ${chart('My saved reflections · 14 days', data?.timeline || [], 'reflections', '#ba7446')}</div>
    <details class="panel"><summary>Review individual Kelvin requests</summary>${data?.calls?.length ? `<div class="record-list">${data.calls.slice(0,12).map(item =>
      `<div class="record"><time>${escapeHtml(new Date(item.at).toLocaleString())} · ${escapeHtml(item.client)}</time>
      <strong>${escapeHtml(item.tool || 'MCP request')}</strong><p>${escapeHtml(item.arguments?.question || item.arguments?.query || '')}</p>
      <small>Course version ${escapeHtml(item.courseVersion)}</small></div>`).join('')}</div>` : '<p class="muted">No MCP calls recorded yet.</p>'}</details>
    <section class="panel"><h2>Learning summary</h2><p>${escapeHtml(data?.insights?.statement || 'No summary yet.')}</p>
    <p class="muted">${data?.insights?.sourceCount || 0} events used · ${escapeHtml(data?.insights?.modelStatus || 'pending')}</p></section>
    <section class="panel"><h2>Import chat questions</h2><p class="muted">ChatGPT, Claude, or Gemini export. Kelvin imports your prompts.</p>
    <form id="chat-import"><label>Platform<select name="platform"><option value="chatgpt">ChatGPT</option><option value="claude">Claude</option><option value="gemini">Gemini</option></select></label>
    <label>Export file<input type="file" name="file" accept=".json,.html,application/json,text/html" required></label><button class="button">Import</button></form>
    <p class="muted">${(data?.imports || []).map(item => `${escapeHtml(item.platform)}: ${item.count} prompts`).join(' · ')}</p><p id="import-result" role="status"></p></section>`;
  document.querySelector('#refresh-student').addEventListener('click', async () => {
    try { state.account = await api('/api/me'); await loadWorkspace(); } catch (e) { showError(e.message); }
  });
  document.querySelector('#chat-import').addEventListener('submit', async event => {
    event.preventDefault(); const form = new FormData(event.currentTarget), file = form.get('file');
    if (!file || file.size > 50_000_000) { document.querySelector('#import-result').textContent = 'Choose a JSON file under 50 MB.'; return; }
    try { const platform = form.get('platform'), raw = await file.text();
      const isHtml = /\.html?$/i.test(file.name);
      if (isHtml && platform !== 'gemini') throw new Error('Use a JSON export for ChatGPT or Claude.');
      const source = isHtml ? null : JSON.parse(raw), prompts = [];
      if (isHtml) { const doc = new DOMParser().parseFromString(raw, 'text/html');
        for (const cell of doc.querySelectorAll('.outer-cell, .activity-entry')) {
          const text = cell.querySelector('.content-cell, .activity-description')?.textContent?.trim() || '';
          if (text) prompts.push({ conversation: 'Gemini activity', at: null, text });
        }
      }
      if (platform === 'chatgpt') for (const chat of (Array.isArray(source) ? source : source.conversations || []))
        for (const node of Object.values(chat.mapping || {})) { const m = node.message;
          if (m?.author?.role === 'user') prompts.push({ conversation: chat.title, at: m.create_time ? new Date(m.create_time * 1000).toISOString() : null,
            text: (m.content?.parts || []).filter(x => typeof x === 'string').join('\n') }); }
      if (platform === 'claude') for (const chat of (Array.isArray(source) ? source : source.conversations || []))
        for (const m of chat.chat_messages || chat.messages || []) if (['human','user'].includes(m.sender || m.role))
          prompts.push({ conversation: chat.name || chat.title, at: m.created_at,
            text: Array.isArray(m.content) ? m.content.map(x => x.text || '').join('\n') : String(m.text || m.content || '') });
      if (platform === 'gemini') for (const item of (Array.isArray(source) ? source : source.activities || source.events || []))
        prompts.push({ conversation: item.header, at: item.time || item.timestamp, text: item.title || item.prompt || item.text || '' });
      const data = { prompts: prompts.filter(x => x.text?.length >= 10).slice(-500).map(x => ({ ...x, text: x.text.slice(0, 1500) })) };
      const result = await api('/api/student/import', { method: 'POST', body: { platform, data } });
      document.querySelector('#import-result').textContent = `Imported ${result.count} prompts.`; }
    catch (e) { document.querySelector('#import-result').textContent = e.message; }
  });
}
async function renderFiles() {
  await renderLibrary({ state, api, escapeHtml, loadCourse, renderWorkspace, showError });
}
async function renderAdmin() {
  const params = new URLSearchParams({ q: state.adminQuery, role: state.adminRole, offset: String(state.adminOffset), courseId: state.adminCourseId });
  const listing = await api(`/api/admin/accounts?${params}`);
  const body = document.querySelector('#workspace-body');
  body.innerHTML = `<div class="section-title"><div><p class="eyebrow">Operator workspace</p><h2>People</h2>
    <p class="muted">Find a student or instructor, then inspect their activity and account.</p></div>
    <label class="library-course-select">People in<select id="people-course"><option value="">All courses</option>${state.courses.map(course =>
      `<option value="${escapeHtml(course.id)}" ${state.adminCourseId === course.id ? 'selected' : ''}>${escapeHtml(course.title)}</option>`).join('')}</select></label></div>
    <div class="admin-layout"><section class="panel admin-directory"><h2>Directory <span class="period-label">${escapeHtml(listing.total)} accounts</span></h2><form id="admin-search">
      <label class="search-label">Search people<input name="q" type="search" value="${escapeHtml(state.adminQuery)}" placeholder="Name or PSU email"></label>
      <label class="search-label">Role<select name="role"><option value="">All roles</option>${['student','instructor','researcher','operator'].map(role =>
        `<option value="${role}" ${state.adminRole === role ? 'selected' : ''}>${role}</option>`).join('')}</select></label>
      <button class="button secondary">Search</button></form><div class="admin-people">${listing.accounts.map(account =>
        `<button class="student-row ${state.adminSelected === account.id ? 'active' : ''}" data-account="${escapeHtml(account.id)}"><span><strong>${escapeHtml(account.name || account.email)}</strong><small>${escapeHtml(account.email || account.id)}</small></span>
          <span class="badge ${account.disabled ? 'demo' : ''}">${escapeHtml(account.disabled ? 'Disabled' : account.role)}</span></button>`).join('') || '<p class="muted">No accounts match.</p>'}</div>
      <div class="pager"><button class="button secondary" id="admin-prev" ${state.adminOffset === 0 ? 'disabled' : ''}>Previous</button>
      <span>${escapeHtml(listing.total ? state.adminOffset + 1 : 0)}–${escapeHtml(Math.min(state.adminOffset + 50, listing.total))} of ${escapeHtml(listing.total)}</span>
      <button class="button secondary" id="admin-next" ${state.adminOffset + 50 >= listing.total ? 'disabled' : ''}>Next</button></div></section>
      <section class="panel admin-detail" id="admin-detail"><h2>${state.adminSelected ? 'Loading account…' : 'Select a person'}</h2>
        ${state.adminSelected ? '' : '<p class="muted">Choose a faculty or student account for its learning history and controls.</p>'}</section></div>`;
  body.querySelector('#people-course').addEventListener('change', event => {
    state.adminCourseId = event.target.value; state.adminOffset = 0; state.adminSelected = null;
    renderAdmin().catch(e => showError(e.message));
  });
  body.querySelector('#admin-search').addEventListener('submit', event => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    state.adminQuery = String(form.get('q') || ''); state.adminRole = String(form.get('role') || '');
    state.adminOffset = 0; state.adminSelected = null; renderAdmin().catch(e => showError(e.message));
  });
  for (const [id, direction] of [['admin-prev', -50], ['admin-next', 50]]) body.querySelector(`#${id}`).addEventListener('click', () => {
    state.adminOffset = Math.max(0, state.adminOffset + direction); renderAdmin().catch(e => showError(e.message));
  });
  body.querySelectorAll('[data-account]').forEach(button => button.addEventListener('click', () => {
    if (!button.dataset.account || button.dataset.account === 'null') return;
    state.adminSelected = button.dataset.account; state.adminActivityOffset = 0;
    renderAdmin().then(() => { if (window.matchMedia('(max-width: 760px)').matches)
      document.querySelector('#admin-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }).catch(e => showError(e.message));
  }));
  if (state.adminSelected) await renderAdminDetail();
}
async function renderAdminDetail() {
  const id = encodeURIComponent(state.adminSelected);
  const [detail, activity] = await Promise.all([
    api(`/api/admin/accounts/${id}`), api(`/api/admin/accounts/${id}/activity?offset=${state.adminActivityOffset}`)]);
  const node = document.querySelector('#admin-detail');
  if (!node) return;
  const account = detail.account;
  node.innerHTML = `<div class="section-title"><div><h2>${escapeHtml(account.name || account.email)}</h2><p class="muted">${escapeHtml(account.email || account.id)} · ${escapeHtml(account.id)}</p></div>
    <span class="badge">${escapeHtml(account.role)}</span></div>
    <p class="muted">${escapeHtml(detail.counts.calls)} MCP calls · ${escapeHtml(detail.counts.reflections)} reflections · ${escapeHtml(detail.counts.imports)} chat imports</p>
    ${detail.learning ? `<section class="admin-learning"><h3>Learning summary</h3><p>${escapeHtml(detail.learning.statement || 'No summary yet.')}</p>
      <small>${escapeHtml(detail.learning.sourceCount || 0)} evidence items · ${escapeHtml(detail.learning.modelStatus || 'pending')}</small></section>` : ''}
    ${detail.ownedCourses.length ? `<div class="owned-courses"><h3>Faculty courses</h3>${detail.ownedCourses.map(course =>
      `<button class="button secondary" data-open-course="${escapeHtml(course.id)}">${escapeHtml(course.code)} · ${escapeHtml(course.title)}</button>`).join('')}</div>` : ''}
    <div class="chart-grid">${chart('MCP requests · 14 days', activity.timeline, 'requests', '#247a82')}
      ${chart('Saved reflections · 14 days', activity.timeline, 'reflections', '#ba7446')}</div>
    <details class="account-edit"><summary>Edit account</summary><form id="account-edit-form"><label>Name<input name="name" required maxlength="120" value="${escapeHtml(account.name || '')}"></label>
      <label>Role<select name="role">${['student','instructor','researcher','operator'].map(role => `<option value="${role}" ${role === account.role ? 'selected' : ''}>${role}</option>`).join('')}</select></label>
      <label>Course<select name="courseId"><option value="">No course</option>${state.courses.map(course =>
        `<option value="${escapeHtml(course.id)}" ${course.id === account.courseId ? 'selected' : ''}>${escapeHtml(course.code)} · ${escapeHtml(course.title)}</option>`).join('')}</select></label>
      <label class="inline-check"><input type="checkbox" name="disabled" ${account.disabled ? 'checked' : ''}> Disable account</label>
      <button class="button">Save account</button><p id="admin-save-message" role="status"></p></form></details>
    <details class="more-detail"><summary>Inspect individual records and add notes</summary><div class="admin-records">${activity.rows.map(row => `<article class="admin-record"><div class="record-meta">${escapeHtml(row.type)} · ${escapeHtml(new Date(row.at).toLocaleString())}</div>
      <strong>${escapeHtml(row.tool || row.conversation || row.type)}</strong><p>${escapeHtml(row.text || row.statement || row.arguments?.question || row.arguments?.query || '')}</p>
      <small>${escapeHtml(row.client || row.platform || '')} · ${escapeHtml(row.courseId || '')}</small>
      ${row.note ? `<p class="admin-note"><strong>Operator note:</strong> ${escapeHtml(row.note.text)}</p>` : ''}
      <form class="evidence-note" data-evidence="${escapeHtml(row.id)}"><input name="text" maxlength="2000" placeholder="Add an audit note or correction" required>
      <button class="button secondary">Save note</button></form></article>`).join('') || '<p class="muted">No activity for this account yet.</p>'}</div>
    <div class="pager"><button class="button secondary" id="activity-prev" ${state.adminActivityOffset === 0 ? 'disabled' : ''}>Previous</button>
      <span>${escapeHtml(activity.total ? state.adminActivityOffset + 1 : 0)}–${escapeHtml(Math.min(state.adminActivityOffset + 50, activity.total))} of ${escapeHtml(activity.total)}</span>
      <button class="button secondary" id="activity-next" ${state.adminActivityOffset + 50 >= activity.total ? 'disabled' : ''}>Next</button></div></details>`;
  node.querySelector('#account-edit-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget, values = Object.fromEntries(new FormData(form));
    values.disabled = form.elements.disabled.checked;
    try { await api(`/api/admin/accounts/${id}`, { method: 'PUT', body: values }); await renderAdmin(); }
    catch (e) { node.querySelector('#admin-save-message').textContent = e.message; }
  });
  node.querySelectorAll('[data-open-course]').forEach(button => button.addEventListener('click', () => {
    state.courseId = button.dataset.openCourse; state.tab = 'files'; loadCourse().catch(e => showError(e.message));
  }));
  node.querySelectorAll('.evidence-note').forEach(form => form.addEventListener('submit', async event => {
    event.preventDefault();
    try { await api(`/api/admin/evidence/${encodeURIComponent(form.dataset.evidence)}/note`,
      { method: 'PUT', body: { text: form.elements.text.value } }); await renderAdminDetail(); }
    catch (e) { form.querySelector('button').textContent = e.message; }
  }));
  for (const [buttonId, direction] of [['activity-prev', -50], ['activity-next', 50]]) node.querySelector(`#${buttonId}`).addEventListener('click', () => {
    state.adminActivityOffset = Math.max(0, state.adminActivityOffset + direction);
    renderAdminDetail().catch(e => showError(e.message));
  });
}
setInterval(() => {
  if (state.tab === 'admin' && state.account?.role === 'operator' && !['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))
    renderAdmin().catch(() => {});
}, 30000);
(async () => {
  try {
    if (state.token) { state.account = await api('/api/me'); state.tab = state.account.role === 'student' ? 'learning' : state.account.role === 'operator' ? 'admin' : 'activity'; await loadWorkspace(); }
    else await welcome();
  } catch { sessionStorage.removeItem('kelvin-demo-token'); state.token = null; await welcome(); }
})();
