const app = document.querySelector('#app');
const signout = document.querySelector('#signout');
const identity = document.querySelector('#identity');
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const state = { token: sessionStorage.getItem('kelvin-demo-token'), account: null, courses: [], courseId: null,
  detail: null, analytics: null, student: null, tab: 'activity', category: 'topic', query: '', selected: null, preview: false,
  adminSelected: null, adminQuery: '', adminRole: '', adminOffset: 0, adminActivityOffset: 0, studioSelected: null,
  folder: '', libraryQuery: '', librarySelected: null, requestQuery: '', requestOffset: 0 };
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
    misconceptions: [{ id: 'misc:m15-adiabatic-implies-isentropic', count: 13 }, { id: 'misc:m01-heat-energy-temperature-conflated', count: 9 }] };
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
  state.selected = null; state.folder = ''; state.librarySelected = null; renderWorkspace();
}
function renderWorkspace() {
  const professor = state.account.role !== 'student';
  identity.textContent = state.account.email || state.account.name;
  signout.classList.remove('hidden');
  const course = state.detail?.course || state.courses[0];
  const role = state.account.role;
  const groups = role === 'student' ? [
    { label: 'My learning', tabs: [['learning', 'My learning']] },
    { label: 'Library', tabs: [['content', 'Course library']] }
  ] : [
    { label: 'Overview', tabs: [['activity', 'Overview']] },
    { label: 'Library', tabs: role === 'sample' || role === 'researcher' ? [['content', 'Browse course']] :
      [['files', 'Course files'], ['studio', 'Lessons & teaching rules'], [role === 'operator' ? 'template' : 'shared', 'Shared template']] },
    ...(role === 'operator' ? [{ label: 'People', tabs: [['admin', 'People & activity']] }] : [])
  ];
  const currentGroup = groups.find(group => group.tabs.some(([id]) => id === state.tab)) || groups[0];
  if (!currentGroup.tabs.some(([id]) => id === state.tab)) state.tab = currentGroup.tabs[0][0];
  app.innerHTML = `<div class="workspace-head">${professor && state.account.role !== 'sample' ?
    `<label class="course-switch">Course<select id="course-select">${state.courses.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === state.courseId ? 'selected' : ''}>${escapeHtml(c.code)} · ${escapeHtml(c.title)}</option>`).join('')}</select></label>` :
    `<h1>${escapeHtml(professor ? course?.code || course?.title : course?.title || 'Your course')}</h1>`}</div>
    <nav class="nav-tabs" aria-label="Workspace sections">${groups.map(group =>
      `<button data-primary="${group.tabs[0][0]}" class="${group === currentGroup ? 'active' : ''}">${group.label}</button>`).join('')}</nav>
    ${currentGroup.tabs.length > 1 ? `<nav class="subnav" aria-label="${currentGroup.label} sections">${currentGroup.tabs.map(([id, label]) =>
      `<button data-tab="${id}" class="${state.tab === id ? 'active' : ''}">${label}</button>`).join('')}</nav>` : ''}
    <section id="workspace-body"></section>`;
  document.querySelectorAll('[data-primary]').forEach(button => button.addEventListener('click', () => { state.tab = button.dataset.primary; renderWorkspace(); }));
  document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => { state.tab = button.dataset.tab; renderWorkspace(); }));
  document.querySelector('#course-select')?.addEventListener('change', event => { state.courseId = event.target.value; loadCourse().catch(e => showError(e.message)); });
  if (state.tab === 'activity') renderActivity();
  if (state.tab === 'learning') renderLearning();
  if (state.tab === 'content') renderContent();
  if (state.tab === 'files') renderFiles();
  if (state.tab === 'shared') renderSharedTemplate().catch(e => showError(e.message));
  if (state.tab === 'studio') renderStudio().catch(e => showError(e.message));
  if (state.tab === 'template') renderTemplate().catch(e => showError(e.message));
  if (state.tab === 'admin') renderAdmin().catch(e => showError(e.message));
}
function showError(message) { const body = document.querySelector('#workspace-body'); if (body) body.innerHTML = `<p class="error">${escapeHtml(message)}</p>`; }
function chart(title, series, field, color) {
  const visible = series.map((point, index) => ({ x: index, y: point[field], date: point.date })).filter(point => point.y !== null);
  const max = Math.max(1, ...visible.map(point => point.y));
  const x = index => 44 + index * 40, y = value => 128 - (value / max) * 100;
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
  const names = new Map((state.detail?.cards || []).map(card => [card.id, card.title]));
  const max = Math.max(1, ...items.map(item => Math.max(item.recent, item.previous)));
  return `<section class="panel"><h2>${title}</h2><div class="compare-list">${items.map(item =>
    `<div class="compare-row"><div class="compare-label"><strong>${escapeHtml(names.get(item.id) || item.id)}</strong><span>${item.previous} → ${item.recent}</span></div>
    <div class="bar-pair"><span style="width:${Math.max(2, item.previous / max * 100)}%"></span><span style="width:${Math.max(2, item.recent / max * 100)}%"></span></div></div>`).join('')}</div>
    <p class="legend"><i></i> Previous 7 days <i></i> Recent 7 days</p></section>`;
}
function renderActivity() {
  const real = state.analytics, data = state.preview || state.account.role === 'sample' ? demoAnalytics() : real;
  const sample = Boolean(data?.sample);
  const body = document.querySelector('#workspace-body');
  body.innerHTML = `<div class="section-title"><div><h2>Activity <span class="period-label">Last 14 days</span>${sample ? '<span class="sample-badge">Sample data</span>' : ''}</h2></div>
    ${state.account.role !== 'sample' ? `<button id="preview-toggle" class="button secondary">${state.preview ? 'Live data' : 'Sample data'}</button>` : ''}</div>
    ${!data || data.suppressed ? `<div class="panel empty-state"><h2>No class activity to show yet</h2><p>Charts appear after five students use this course.</p></div>` :
    `<div class="chart-grid">${chart('MCP requests', data.timeline, 'requests', '#247a82')}${chart('Saved learning reflections', data.timeline, 'reflections', '#ba7446')}</div>
    <div class="chart-grid">${comparison(data.questionTrends, 'Questions by topic')}${comparison(data.misconceptionTrends, 'Misconceptions to revisit')}</div>
    <details class="more-detail"><summary>More breakdowns</summary><div class="chart-grid">${comparison(data.topicTrends, 'Topics students saved')}${comparison(data.cardTrends, 'Course content opened')}</div></details>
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
  document.querySelector('#preview-toggle')?.addEventListener('click', () => { state.preview = !state.preview; renderActivity(); });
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
  body.insertAdjacentHTML('beforeend', `<section class="panel request-panel"><div class="section-title"><div><h2>Student requests</h2>
    <p class="muted">Search tool calls for this course. Open a row for details; Kelvin does not store full AI chats or tool responses.</p></div>
    <button id="export-requests" class="button secondary" type="button">Export CSV</button></div>
    <div class="request-tools"><input id="request-search" type="search" placeholder="Search question, tool, or student" aria-label="Search student requests"><button id="request-clear" type="button">Clear</button></div>
    <div id="request-feed">Loading requests…</div></section>`);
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
    <section class="panel"><h2>Recent Kelvin activity</h2>${data?.calls?.length ? `<div class="record-list">${data.calls.slice(0,12).map(item =>
      `<div class="record"><time>${escapeHtml(new Date(item.at).toLocaleString())} · ${escapeHtml(item.client)}</time>
      <strong>${escapeHtml(item.tool || 'MCP request')}</strong><p>${escapeHtml(item.arguments?.question || item.arguments?.query || '')}</p>
      <small>Course version ${escapeHtml(item.courseVersion)}</small></div>`).join('')}</div>` : '<p class="muted">No MCP calls recorded yet.</p>'}</section>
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
async function openItem(kind, id) {
  const course = encodeURIComponent(state.courseId), item = encodeURIComponent(id);
  const path = kind === 'file' ? `files/${item}` : kind === 'skill' ? `skills/${item}` : `cards/${item}`;
  const data = state.account.role === 'sample' ? await api(`/api/public-content/${path}`, { auth: false }) : await api(`/api/courses/${course}/${path}`);
  if (kind === 'file' && ['instructor','operator'].includes(state.account.role))
    data.versions = await api(`/api/courses/${course}/files/${item}/versions`).catch(() => []);
  state.selected = data;
  renderContent();
}
function renderContent() {
  const detail = state.detail || { cards: [], skills: [], files: [] };
  const categories = [['course', 'Course'], ['unit', 'Units'], ['topic', 'Topics'], ['misconception', 'Misconceptions'], ['skill', 'Teaching skills'], ['file', 'Files']];
  const items = state.category === 'file' ? detail.files.map(f => ({ id: f.id, title: f.name, description: f.excerpt, kind: 'file' }))
    : state.category === 'skill' ? detail.skills.map(s => ({ id: s.id, title: s.name.replaceAll('-', ' '), description: s.description, kind: 'skill' }))
      : detail.cards.filter(c => c.kind === state.category);
  const shown = items.filter(item => `${item.title} ${item.description || ''}`.toLowerCase().includes(state.query.toLowerCase()));
  document.querySelector('#workspace-body').innerHTML = `<div class="section-title"><h2>Course content</h2></div>
    <div class="content-layout ${state.selected ? '' : 'no-selection'}"><section class="panel content-list"><div class="category-row">${categories.map(([id, label]) =>
      `<button class="mini-tab ${state.category === id ? 'active' : ''}" data-category="${id}">${label}</button>`).join('')}</div>
      <label class="search-label"><span class="visually-hidden">Find content</span><input id="content-search" type="search" value="${escapeHtml(state.query)}" placeholder="Search ${escapeHtml(state.category)}"></label>
      <div class="content-items">${shown.length ? shown.map(item => `<button class="content-item" data-item="${escapeHtml(item.id)}" data-kind="${item.kind}"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.description || '')}</span></button>`).join('') : '<p class="muted">No items match this search.</p>'}</div></section>
    <section class="panel content-preview"><h2>${escapeHtml(state.selected?.title || 'Select an item')}</h2>${state.selected?.description ? `<p class="muted">${escapeHtml(state.selected.description)}</p>` : ''}
    ${state.selected ? `<pre id="content-text"></pre>${state.selected.versions?.length > 1 ? `<details><summary>File versions</summary><ul class="simple-list">${state.selected.versions.map(v =>
      `<li>v${v.version} · ${escapeHtml(new Date(v.createdAt).toLocaleDateString())}</li>`).join('')}</ul></details>` : ''}${['instructor','operator'].includes(state.account.role) && !state.account.demoProfessor &&
      (state.account.role === 'operator' || state.detail?.course?.professorId === state.account.id) ? '<button id="edit-item" class="button secondary">Edit draft</button>' : ''}` : ''}</section></div>`;
  if (state.selected) document.querySelector('#content-text').textContent = state.selected.content;
  document.querySelector('#edit-item')?.addEventListener('click', () => editSelected());
  document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
    state.category = button.dataset.category; state.query = ''; state.selected = null; renderContent();
  }));
  document.querySelector('#content-search').addEventListener('input', event => { state.query = event.target.value; renderContent(); document.querySelector('#content-search').focus(); });
  document.querySelectorAll('[data-item]').forEach(button => button.addEventListener('click', () => openItem(button.dataset.kind, button.dataset.item).catch(e => showError(e.message))));
}
function editSelected() {
  const item = state.selected;
  if (!item) return;
  const kind = item.kind === 'skill' ? 'skill' : 'card';
  const pane = document.querySelector('.content-preview');
  pane.innerHTML = `<h2>Edit ${escapeHtml(item.title)}</h2>
    <form id="item-editor"><label>Title<input name="title" maxlength="160" required></label><label>Description<textarea name="description" maxlength="1000"></textarea></label>
    <label>Content<textarea name="body" rows="18" required></textarea></label><label>Reason for change<input name="reason" maxlength="500"></label>
    <button class="button">Save version</button></form><p id="edit-result" role="status"></p>`;
  pane.querySelector('[name="title"]').value = item.title;
  pane.querySelector('[name="description"]').value = item.description || '';
  pane.querySelector('[name="body"]').value = item.content || '';
  pane.querySelector('#item-editor').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget));
    try { await api(`/api/courses/${encodeURIComponent(state.courseId)}/studio/draft`, { method: 'POST',
      body: { kind, itemId: item.id, value: { ...values, kind: item.kind }, reason: values.reason,
        expectedRevision: state.detail.studio?.draftRevision || 0 } });
      state.studioSelected = `${kind}:${item.id}`; state.tab = 'studio'; await loadCourse(); }
    catch (e) { pane.querySelector('#edit-result').textContent = e.message; }
  });
}
async function renderSharedTemplate() {
  const data = await api('/api/studio/template');
  const items = [...data.cards.map(item => ({ ...item, type: 'Lesson' })),
    ...data.skills.map(item => ({ ...item, type: 'Teaching rule' }))];
  const body = document.querySelector('#workspace-body');
  body.innerHTML = `<div class="section-title"><div><p class="eyebrow">Shared by Kelvin</p><h2>Shared template</h2>
    <p class="muted">These lessons and teaching rules are the starting point for instructor courses. Your course keeps its own published version.</p></div></div>
    <section class="panel"><label class="search-label">Find a template item<input id="shared-search" type="search" placeholder="Search lessons and teaching rules"></label>
    <div class="library-grid" id="shared-items">${items.map(item => `<details class="library-item" data-search="${escapeHtml(`${item.title || item.id} ${item.description || ''} ${item.type}`.toLowerCase())}">
      <summary><span class="library-icon">${item.type === 'Lesson' ? '▤' : '✦'}</span><span><strong>${escapeHtml(item.title || item.id)}</strong><small>${item.type}</small></span></summary>
      <p>${escapeHtml(item.description || '')}</p><div class="library-body">${escapeHtml(item.body || '')}</div></details>`).join('')}</div></section>`;
  body.querySelector('#shared-search').addEventListener('input', event => {
    const q = event.target.value.trim().toLowerCase();
    body.querySelectorAll('[data-search]').forEach(item => { item.hidden = !item.dataset.search.includes(q); });
  });
}
function renderFiles() {
  const body = document.querySelector('#workspace-body'), detail = state.detail || { files: [], folders: [] };
  const course = detail.course || {}, folders = detail.folders || [], allFiles = detail.files || [];
  const editable = ['instructor','operator'].includes(state.account.role) && !state.account.demoProfessor &&
    (state.account.role === 'operator' || course.professorId === state.account.id) && !course.sourceCourse;
  const canCreateCourse = ['instructor','operator'].includes(state.account.role) && !state.account.demoProfessor;
  if (state.folder && !folders.includes(state.folder)) state.folder = '';
  const q = state.libraryQuery.trim().toLowerCase();
  const visibleFolders = q ? folders : folders.filter(path => path !== state.folder && path.slice(0, path.lastIndexOf('/')) === state.folder);
  const visibleFiles = allFiles.filter(file => q ? `${file.name} ${file.folder || ''} ${file.excerpt || ''}`.toLowerCase().includes(q) : (file.folder || '') === state.folder);
  const shownFolders = q ? visibleFolders.filter(path => path.toLowerCase().includes(q)) : visibleFolders;
  const options = [`<option value="">Course files</option>`, ...folders.map(path => `<option value="${escapeHtml(path)}">${escapeHtml(path)}</option>`)].join('');
  const currentName = state.folder ? state.folder.split('/').at(-1) : 'Course files';
  body.innerHTML = `<div class="section-title"><div><p class="eyebrow">${escapeHtml(course.code || 'Course')} · instructor space</p>
    <h2>${escapeHtml(currentName)}</h2><p class="muted">Organize weekly materials in folders. Students see the current file versions in their selected course.</p></div>
    ${editable ? `<div class="library-actions"><button class="button secondary" id="new-folder">New folder</button><button class="button" id="choose-files">Add files</button></div>` : ''}</div>
    <div class="library-shell"><aside class="panel folder-sidebar"><h2>Folders</h2><button data-folder="" class="folder-link ${state.folder ? '' : 'active'}">▣ &nbsp;Course files</button>
      ${folders.map(path => `<button data-folder="${escapeHtml(path)}" class="folder-link ${state.folder === path ? 'active' : ''}" style="padding-left:${16 + Math.min(path.split('/').length, 5) * 12}px">▸ &nbsp;${escapeHtml(path.split('/').at(-1))}</button>`).join('')}
      <div class="sidebar-divider"></div><p class="muted">Shared template</p><button id="open-shared" class="folder-link">◇ &nbsp;Lessons & teaching rules</button>
      ${canCreateCourse ? `<div class="sidebar-divider"></div><details class="new-course"><summary>+ New course</summary><form id="course-form"><label>Code<input name="code" placeholder="ME 300-02" maxlength="30" required></label>
        <label>Title<input name="title" placeholder="Engineering Thermodynamics" maxlength="120" required></label><button class="button">Create course</button></form></details>` : ''}</aside>
    <section class="panel file-browser"><div class="browser-toolbar"><label class="search-label">Search files and folders<input id="library-search" type="search" value="${escapeHtml(state.libraryQuery)}" placeholder="Search this course"></label>
      <div class="breadcrumbs"><button data-folder="">Course files</button>${state.folder.split('/').filter(Boolean).map((part, i, parts) => `<span>/</span><button data-folder="${escapeHtml(parts.slice(0, i + 1).join('/'))}">${escapeHtml(part)}</button>`).join('')}</div></div>
      ${editable ? `<div id="file-drop" class="file-drop" tabindex="0">Drop files here to add them to ${escapeHtml(currentName)}, or use Add files</div>` : ''}
      <p id="library-message" class="error" role="status"></p>
      <div class="library-grid">${shownFolders.map(path => `<div class="library-item folder-card" draggable="${editable}" data-move-folder="${escapeHtml(path)}"><button data-folder="${escapeHtml(path)}" class="file-main"><span class="library-icon">▣</span><span><strong>${escapeHtml(path.split('/').at(-1))}</strong><small>Folder</small></span></button>
        ${editable ? `<label class="move-label">Move to<select data-folder-move="${escapeHtml(path)}">${options}</select></label>` : ''}</div>`).join('')}
      ${visibleFiles.map(file => `<div class="library-item file-card" draggable="${editable && !file.sourcePath}" data-move-file="${escapeHtml(file.id)}"><button class="file-main" data-open-file="${escapeHtml(file.id)}"><span class="library-icon">▤</span><span><strong>${escapeHtml(file.name)}</strong><small>${q ? `${escapeHtml(file.folder || 'Course files')} · ` : ''}v${escapeHtml(file.version)} · ${escapeHtml(new Date(file.createdAt).toLocaleDateString())}</small></span></button>
        ${editable && !file.sourcePath ? `<label class="move-label">Move to<select data-file-move="${escapeHtml(file.id)}">${options}</select></label>` : ''}</div>`).join('')}
      ${!shownFolders.length && !visibleFiles.length ? '<p class="muted">No files or folders here yet.</p>' : ''}</div>
      <div id="file-preview"></div></section></div>
      ${editable ? '<input id="file-picker" class="visually-hidden" type="file" accept=".pdf,.txt,.md,.csv" multiple>' : ''}`;
  body.querySelectorAll('[data-folder]').forEach(button => button.addEventListener('click', () => {
    state.folder = button.dataset.folder; state.libraryQuery = ''; state.librarySelected = null; renderFiles();
  }));
  body.querySelector('#open-shared').addEventListener('click', () => { state.tab = state.account.role === 'operator' ? 'template' : 'shared'; renderWorkspace(); });
  body.querySelector('#course-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    try { const created = await api('/api/courses', { method: 'POST', body: Object.fromEntries(new FormData(event.currentTarget)) });
      state.courseId = created.id; await loadWorkspace(); }
    catch (e) { const node = body.querySelector('#library-message'); if (node) node.textContent = e.message; }
  });
  body.querySelector('#library-search').addEventListener('input', event => {
    const cursor = event.target.selectionStart; state.libraryQuery = event.target.value; renderFiles();
    const input = document.querySelector('#library-search'); input.focus(); input.setSelectionRange(cursor, cursor);
  });
  body.querySelectorAll('[data-open-file]').forEach(button => button.addEventListener('click', async () => {
    const data = await api(`/api/courses/${encodeURIComponent(state.courseId)}/files/${encodeURIComponent(button.dataset.openFile)}`);
    const pane = document.querySelector('#file-preview'); if (!pane) return;
    pane.innerHTML = `<div class="file-preview-head"><h3>${escapeHtml(data.name)}</h3><span>v${escapeHtml(data.version)}</span></div><pre></pre>`;
    pane.querySelector('pre').textContent = data.content;
  }));
  if (!editable) return;
  const coursePath = `/api/courses/${encodeURIComponent(state.courseId)}`;
  const message = text => { const node = document.querySelector('#library-message'); if (node) node.textContent = text; };
  const refresh = async () => { const folder = state.folder; await loadCourse(); state.folder = folder; renderFiles(); };
  body.querySelector('#new-folder').addEventListener('click', async () => {
    const name = window.prompt('Folder name'); if (!name) return;
    try { await api(`${coursePath}/folders`, { method: 'POST', body: { parent: state.folder, name } }); await refresh(); }
    catch (e) { message(e.message); }
  });
  const upload = async files => {
    for (const file of files) {
      if (file.size > 2_200_000) { message(`${file.name}: file must be under 2 MB`); continue; }
      const bytes = new Uint8Array(await file.arrayBuffer()); let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      try { await api(`${coursePath}/files`, { method: 'POST', body: { name: file.name, mimeType: file.type, base64: btoa(binary), folder: state.folder } }); }
      catch (e) { message(`${file.name}: ${e.message}`); }
    }
    await refresh();
  };
  const picker = body.querySelector('#file-picker');
  body.querySelector('#choose-files').addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => upload([...picker.files]));
  const moveFile = async (id, folder) => { try { await api(`${coursePath}/files/${encodeURIComponent(id)}/move`, { method: 'PUT', body: { folder } }); await refresh(); } catch (e) { message(e.message); } };
  const moveFolder = async (from, parent) => { try { await api(`${coursePath}/folders/move`, { method: 'PUT', body: { from, parent } }); await refresh(); } catch (e) { message(e.message); } };
  body.querySelectorAll('[data-file-move]').forEach(select => { select.value = visibleFiles.find(file => file.id === select.dataset.fileMove)?.folder || '';
    select.addEventListener('change', () => moveFile(select.dataset.fileMove, select.value)); });
  body.querySelectorAll('[data-folder-move]').forEach(select => { select.value = visibleFolders.find(path => path === select.dataset.folderMove)?.slice(0, select.dataset.folderMove.lastIndexOf('/')) || '';
    select.addEventListener('change', () => moveFolder(select.dataset.folderMove, select.value)); });
  body.querySelectorAll('[data-move-file],[data-move-folder]').forEach(card => card.addEventListener('dragstart', event => {
    event.dataTransfer.setData('application/x-kelvin-item', JSON.stringify({ file: card.dataset.moveFile, folder: card.dataset.moveFolder }));
    event.dataTransfer.effectAllowed = 'move';
  }));
  const dropTarget = (element, parent) => {
    element.addEventListener('dragover', event => { event.preventDefault(); element.classList.add('drag-over'); });
    element.addEventListener('dragleave', () => element.classList.remove('drag-over'));
    element.addEventListener('drop', event => {
      event.preventDefault(); element.classList.remove('drag-over');
      const item = event.dataTransfer.getData('application/x-kelvin-item');
      if (item) { const data = JSON.parse(item); if (data.file) moveFile(data.file, parent); else if (data.folder) moveFolder(data.folder, parent); }
      else if (event.dataTransfer.files.length) { state.folder = parent; upload([...event.dataTransfer.files]); }
    });
  };
  dropTarget(body.querySelector('#file-drop'), state.folder);
  body.querySelectorAll('.folder-card,[data-folder].folder-link').forEach(element => dropTarget(element, element.dataset.moveFolder || element.dataset.folder));
}
async function renderStudio() { return renderStudioSurface('course'); }
async function renderTemplate() { return renderStudioSurface('template'); }
async function renderStudioSurface(scope) {
  const template = scope === 'template';
  const path = template ? '/api/studio/template' : `/api/courses/${encodeURIComponent(state.courseId)}/studio`;
  const data = await api(`${path}?draft=1`), published = await api(path);
  const meta = data.state, items = [
    ...data.cards.map(item => ({ ...item, itemKind: 'card' })),
    ...data.skills.map(item => ({ ...item, itemKind: 'skill' }))];
  const selected = items.find(item => `${item.itemKind}:${item.id}` === state.studioSelected) || items[0];
  state.studioSelected = selected ? `${selected.itemKind}:${selected.id}` : null;
  const previous = published.cards.concat(published.skills).find(item => item.id === selected?.id);
  const body = document.querySelector('#workspace-body');
  body.innerHTML = `<div class="section-title"><div><p class="eyebrow">${template ? 'Shared by Kelvin' : 'Instructor course'}</p><h2>${template ? 'Shared template' : 'Lessons & teaching rules'}</h2>
    <p class="muted">${template ? 'Edit the starting lessons and teaching rules for new courses. Existing instructor courses keep their selected template version.' :
      'Edit your course lessons and teaching rules. Publish when students should see the changes.'}</p></div></div>
    <div class="studio-summary"><div><small>Published</small><strong>v${escapeHtml(template ? meta.templateVersion : meta.publishedVersion)}</strong></div>
      <div><small>Draft changes</small><strong>${escapeHtml(template ? meta.templateDraftCount : meta.draftCount)}</strong></div>
      ${template ? '' : `<div><small>Template used</small><strong>v${escapeHtml(meta.baseVersion)}</strong></div>`}</div>
    <div class="studio-actions"><button class="button" id="studio-publish" ${!(template ? meta.templateDraftCount : meta.draftCount) ? 'disabled' : ''}>Publish draft</button>
      ${!template && meta.templateVersion > meta.baseVersion ? '<button class="button secondary" id="studio-adopt">Update to latest template</button>' : ''}
      <button class="button secondary" id="studio-new-card">New lesson</button><button class="button secondary" id="studio-new-skill">New teaching rule</button></div>
    <div class="studio-layout"><section class="panel studio-list"><h2>Lessons and teaching rules</h2><label class="search-label">Find an item<input id="studio-search" type="search" placeholder="Search lessons and rules"></label>
      <div class="studio-items">${items.map(item => `<button class="content-item ${state.studioSelected === `${item.itemKind}:${item.id}` ? 'active' : ''}" data-studio-item="${escapeHtml(item.itemKind)}:${escapeHtml(item.id)}"><strong>${escapeHtml(item.title || item.name || item.id)}</strong>
        <span>${escapeHtml(item.itemKind === 'skill' ? 'Teaching skill' : item.kind)} · ${escapeHtml(item.origin || 'bundled template')}</span></button>`).join('')}</div></section>
      <section class="panel studio-editor">${selected ? `<p class="eyebrow">${escapeHtml(selected.origin || 'bundled template')}</p><h2>${escapeHtml(selected.title || selected.name || selected.id)}</h2>
        <p class="muted">${escapeHtml(selected.id)}</p><form id="studio-form"><label>Title<input name="title" maxlength="160" required></label>
        <label>Description<textarea name="description" rows="3" maxlength="1000"></textarea></label>
        <label>Content<textarea name="body" rows="17" required></textarea></label>
        <label>Reason for change<input name="reason" maxlength="500" placeholder="What changed and why?"></label>
        <button class="button">Save draft</button><button class="button secondary" type="button" id="studio-reset">${template ? 'Reset to bundled item' : 'Reset to template'}</button></form><details class="studio-compare"><summary>Compare with published</summary>
        <pre>${escapeHtml(previous?.body || 'New item; no published version yet.')}</pre></details><p id="studio-message" role="status"></p>` : '<p>Select an item to edit.</p>'}</section></div>`;
  if (selected) {
    const form = body.querySelector('#studio-form');
    form.elements.title.value = selected.title || selected.name || selected.id;
    form.elements.description.value = selected.description || '';
    form.elements.body.value = selected.body || '';
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      try { await api(`${path}/draft`, { method: 'POST', body: { kind: selected.itemKind, itemId: selected.id,
        value: { ...values, kind: selected.kind }, reason: values.reason,
        expectedRevision: template ? meta.templateDraftRevision : meta.draftRevision } });
        await renderStudioSurface(scope); }
      catch (e) { body.querySelector('#studio-message').textContent = e.message; }
    });
    form.querySelector('#studio-reset').addEventListener('click', async () => {
      try { await api(`${path}/draft`, { method: 'POST', body: { kind: selected.itemKind, itemId: selected.id,
        action: 'reset', reason: 'Reset to inherited content',
        expectedRevision: template ? meta.templateDraftRevision : meta.draftRevision } });
        await renderStudioSurface(scope); }
      catch (e) { body.querySelector('#studio-message').textContent = e.message; }
    });
  }
  body.querySelectorAll('[data-studio-item]').forEach(button => button.addEventListener('click', () => {
    state.studioSelected = button.dataset.studioItem; renderStudioSurface(scope).catch(e => showError(e.message));
  }));
  body.querySelector('#studio-search').addEventListener('input', event => {
    const q = event.target.value.toLowerCase();
    body.querySelectorAll('[data-studio-item]').forEach(button => { button.hidden = !button.textContent.toLowerCase().includes(q); });
  });
  body.querySelector('#studio-publish').addEventListener('click', async () => {
    const reason = body.querySelector('#studio-form [name="reason"]')?.value || 'Reviewed faculty update';
    try { await api(`${path}/publish`, { method: 'POST', body: { reason } }); await loadCourse(); }
    catch (e) { body.querySelector('#studio-message').textContent = e.message; }
  });
  body.querySelector('#studio-adopt')?.addEventListener('click', async () => {
    try { await api(`${path}/adopt-template`, { method: 'POST' }); await loadCourse(); }
    catch (e) { showError(e.message); }
  });
  for (const kind of ['card','skill']) body.querySelector(`#studio-new-${kind}`).addEventListener('click', () => {
    const id = window.prompt(`New ${kind} ID (letters, numbers, hyphens):`);
    if (!id) return;
    const normalized = id.trim();
    if (!/^[\w:-]{2,120}$/.test(normalized)) { showError('Use letters, numbers, hyphens or colons in the ID.'); return; }
    state.studioSelected = `${kind}:${normalized}`;
    const draft = { ...data, cards: [...data.cards], skills: [...data.skills] };
    if (kind === 'card') draft.cards.push({ id: normalized, kind: 'topic', title: normalized, body: 'Write the course content here.', origin: 'new draft' });
    else draft.skills.push({ id: normalized, title: normalized, body: 'Write the teaching procedure here.', origin: 'new draft' });
    renderNewStudioItem(scope, path, draft, meta, normalized, kind);
  });
}
function renderNewStudioItem(scope, path, draft, meta, id, kind) {
  const body = document.querySelector('#workspace-body');
  const pane = body.querySelector('.studio-editor');
  pane.innerHTML = `<p class="eyebrow">New ${kind}</p><h2>${escapeHtml(id)}</h2><form id="studio-form"><label>Title<input name="title" required maxlength="160"></label>
    <label>Description<textarea name="description" maxlength="1000"></textarea></label><label>Content<textarea name="body" rows="17" required></textarea></label>
    <label>Reason<input name="reason" maxlength="500"></label><button class="button">Save draft</button></form><p id="studio-message" role="status"></p>`;
  pane.querySelector('#studio-form').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget));
    try { await api(`${path}/draft`, { method: 'POST', body: { kind, itemId: id,
      value: { ...values, kind: 'topic' }, reason: values.reason,
      expectedRevision: scope === 'template' ? meta.templateDraftRevision : meta.draftRevision } });
      await renderStudioSurface(scope); }
    catch (e) { pane.querySelector('#studio-message').textContent = e.message; }
  });
}
async function renderAdmin() {
  const params = new URLSearchParams({ q: state.adminQuery, role: state.adminRole, offset: String(state.adminOffset) });
  const [overview, listing, traffic, audit] = await Promise.all([api('/api/admin/overview'), api(`/api/admin/accounts?${params}`),
    api('/api/admin/traffic'), api('/api/admin/audit')]);
  const body = document.querySelector('#workspace-body');
  body.innerHTML = `<div class="section-title"><div><p class="eyebrow">Operator workspace</p><h2>People and activity</h2>
    <p class="muted">Find a faculty or student account, inspect its activity, and make documented corrections.</p></div><button class="button secondary" id="admin-refresh">Refresh</button></div>
    <div class="admin-stats"><div><small>Accounts</small><strong>${escapeHtml(overview.accounts)}</strong></div>
      <div><small>Students</small><strong>${escapeHtml(overview.students)}</strong></div>
      <div><small>Faculty</small><strong>${escapeHtml(overview.faculty)}</strong></div>
      <div><small>Active in 15 min</small><strong>${escapeHtml(overview.activeNow)}</strong></div>
      <div><small>MCP calls</small><strong>${escapeHtml(overview.calls)}</strong></div>
      <div><small>Site requests · 24h</small><strong>${escapeHtml(traffic.requests24h)}</strong></div></div>
    <div class="admin-layout"><section class="panel admin-directory"><h2>Directory</h2><form id="admin-search">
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
        ${state.adminSelected ? '' : '<p class="muted">Choose any faculty or student account to see its courses, calls, imports, reflections, and edit history.</p>'}</section></div>
    <section class="panel"><h2>Recent activity across Kelvin</h2><div class="activity-feed">${overview.recent.map(item =>
      `<button class="activity-line" data-account="${escapeHtml(item.accountId)}"><time>${escapeHtml(new Date(item.at).toLocaleString())}</time>
        <strong>${escapeHtml(item.tool || item.method)}</strong><span>${escapeHtml(item.client || 'unknown client')} · ${escapeHtml(item.courseId || 'template')} · ${escapeHtml(item.status)}</span></button>`).join('') || '<p class="muted">No MCP calls yet.</p>'}</div></section>
    <div class="admin-bottom"><section class="panel"><h2>Site traffic · 24 hours</h2><div class="activity-feed">${traffic.paths.map(item =>
      `<div class="activity-line"><strong>${escapeHtml(item.path)}</strong><span>${escapeHtml(item.count)} requests</span></div>`).join('') || '<p class="muted">No site requests yet.</p>'}</div></section>
      <section class="panel"><h2>Operator changes</h2><div class="activity-feed">${audit.rows.slice(0, 12).map(item =>
        `<div class="activity-line"><time>${escapeHtml(new Date(item.at).toLocaleString())}</time><strong>${escapeHtml(item.action)}</strong>
        <span>${escapeHtml(item.targetId || '')}</span></div>`).join('') || '<p class="muted">No operator changes yet.</p>'}</div></section></div>`;
  body.querySelector('#admin-search').addEventListener('submit', event => {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    state.adminQuery = String(form.get('q') || ''); state.adminRole = String(form.get('role') || '');
    state.adminOffset = 0; state.adminSelected = null; renderAdmin().catch(e => showError(e.message));
  });
  body.querySelector('#admin-refresh').addEventListener('click', () => renderAdmin().catch(e => showError(e.message)));
  for (const [id, direction] of [['admin-prev', -50], ['admin-next', 50]]) body.querySelector(`#${id}`).addEventListener('click', () => {
    state.adminOffset = Math.max(0, state.adminOffset + direction); renderAdmin().catch(e => showError(e.message));
  });
  body.querySelectorAll('[data-account]').forEach(button => button.addEventListener('click', () => {
    if (!button.dataset.account || button.dataset.account === 'null') return;
    state.adminSelected = button.dataset.account; state.adminActivityOffset = 0;
    renderAdmin().catch(e => showError(e.message));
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
    <details class="account-edit"><summary>Edit account</summary><form id="account-edit-form"><label>Name<input name="name" required maxlength="120" value="${escapeHtml(account.name || '')}"></label>
      <label>Role<select name="role">${['student','instructor','researcher','operator'].map(role => `<option value="${role}" ${role === account.role ? 'selected' : ''}>${role}</option>`).join('')}</select></label>
      <label>Course<select name="courseId"><option value="">No course</option>${state.courses.map(course =>
        `<option value="${escapeHtml(course.id)}" ${course.id === account.courseId ? 'selected' : ''}>${escapeHtml(course.code)} · ${escapeHtml(course.title)}</option>`).join('')}</select></label>
      <label class="inline-check"><input type="checkbox" name="disabled" ${account.disabled ? 'checked' : ''}> Disable account</label>
      <button class="button">Save account</button><p id="admin-save-message" role="status"></p></form></details>
    <h3>Activity and submitted material</h3><div class="admin-records">${activity.rows.map(row => `<article class="admin-record"><div class="record-meta">${escapeHtml(row.type)} · ${escapeHtml(new Date(row.at).toLocaleString())}</div>
      <strong>${escapeHtml(row.tool || row.conversation || row.type)}</strong><p>${escapeHtml(row.text || row.statement || row.arguments?.question || row.arguments?.query || '')}</p>
      <small>${escapeHtml(row.client || row.platform || '')} · ${escapeHtml(row.courseId || '')}</small>
      ${row.note ? `<p class="admin-note"><strong>Operator note:</strong> ${escapeHtml(row.note.text)}</p>` : ''}
      <form class="evidence-note" data-evidence="${escapeHtml(row.id)}"><input name="text" maxlength="2000" placeholder="Add an audit note or correction" required>
      <button class="button secondary">Save note</button></form></article>`).join('') || '<p class="muted">No activity for this account yet.</p>'}</div>
    <div class="pager"><button class="button secondary" id="activity-prev" ${state.adminActivityOffset === 0 ? 'disabled' : ''}>Previous</button>
      <span>${escapeHtml(activity.total ? state.adminActivityOffset + 1 : 0)}–${escapeHtml(Math.min(state.adminActivityOffset + 50, activity.total))} of ${escapeHtml(activity.total)}</span>
      <button class="button secondary" id="activity-next" ${state.adminActivityOffset + 50 >= activity.total ? 'disabled' : ''}>Next</button></div>`;
  node.querySelector('#account-edit-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget, values = Object.fromEntries(new FormData(form));
    values.disabled = form.elements.disabled.checked;
    try { await api(`/api/admin/accounts/${id}`, { method: 'PUT', body: values }); await renderAdmin(); }
    catch (e) { node.querySelector('#admin-save-message').textContent = e.message; }
  });
  node.querySelectorAll('[data-open-course]').forEach(button => button.addEventListener('click', () => {
    state.courseId = button.dataset.openCourse; state.tab = 'studio'; loadCourse().catch(e => showError(e.message));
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
