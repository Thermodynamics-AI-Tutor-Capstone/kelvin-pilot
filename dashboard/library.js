const KIND_LABELS = { course: 'Course overview', unit: 'Units', topic: 'Topics', misconception: 'Misconceptions' };
const privateSourceUrl = path => {
  const normalized = String(path || '').replace(/^agent\/raw-course-files\/me300\//, 'agent/raw-course-files/');
  if (!normalized.startsWith('agent/raw-course-files/') || normalized.includes('..')) return null;
  return `https://github.com/Thermodynamics-AI-Tutor-Capstone/kelvin-ingestion/blob/main/${normalized.split('/').map(encodeURIComponent).join('/')}`;
};

export async function renderLibrary({ state, api, escapeHtml: esc, loadCourse, renderWorkspace, showError }) {
  if (state.librarySourceUrl) { URL.revokeObjectURL(state.librarySourceUrl); state.librarySourceUrl = null; }
  const body = document.querySelector('#workspace-body');
  const detail = state.detail || { files: [], folders: [], cards: [], skills: [] };
  const course = detail.course || {};
  const section = state.librarySection || 'root', folder = state.folder || '';
  const editable = ['operator','instructor'].includes(state.account.role) && !state.account.demoProfessor &&
    (state.account.role === 'operator' || course.professorId === state.account.id);
  const canCreateCourse = ['operator','instructor'].includes(state.account.role) && !state.account.demoProfessor;
  const scopeCourses = state.account.role === 'operator' ? state.courses : state.account.role === 'instructor' ?
    state.courses.filter(item => item.id === 'demo-me300' || item.professorId === state.account.id) : state.courses;
  const folders = detail.folders || [], files = detail.files || [], cards = detail.cards || [], skills = detail.skills || [];
  const q = state.libraryQuery.trim().toLowerCase();
  const coursePath = `/api/courses/${encodeURIComponent(state.courseId)}`;
  const sectionTitle = section === 'root' ? 'Course files' : section === 'uploads' ? folder.split('/').at(-1) || 'Uploaded files' :
    section === 'lessons' ? 'Lessons' : section === 'rules' ? 'Teaching rules' : KIND_LABELS[section.replace('lesson:', '')] || 'Course files';
  const card = (id, label, meta, icon, attrs = '') => `<button class="file-main library-item" ${attrs}><span class="library-icon">${icon}</span><span><strong>${esc(label)}</strong><small>${esc(meta)}</small></span></button>`;
  const virtual = [
    { id: 'lessons', name: 'Lessons', count: cards.length, icon: '▤' },
    { id: 'rules', name: 'Teaching rules', count: skills.length, icon: '✦' },
    { id: 'uploads', name: 'Uploaded files', count: files.length, icon: '▣' }
  ];
  let entries = '';
  if (q) {
    entries = [
      ...cards.filter(item => `${item.title} ${item.description || ''}`.toLowerCase().includes(q)).map(item =>
        card(item.id, item.title, `Lesson · ${KIND_LABELS[item.kind] || item.kind}`, '▤', `data-item-kind="card" data-item-id="${esc(item.id)}"`)),
      ...skills.filter(item => `${item.name} ${item.description || ''}`.toLowerCase().includes(q)).map(item =>
        card(item.id, item.name.replaceAll('-', ' '), 'Teaching rule', '✦', `data-item-kind="skill" data-item-id="${esc(item.id)}"`)),
      ...files.filter(item => `${item.name} ${item.folder || ''} ${item.excerpt || ''}`.toLowerCase().includes(q)).map(item =>
        card(item.id, item.name, item.folder || 'Uploaded files', '▤', `data-item-kind="file" data-item-id="${esc(item.id)}"`))
    ].join('');
  } else if (section === 'root') {
    entries = virtual.map(item => card(item.id, item.name, `${item.count} items`, item.icon, `data-section="${item.id}"`)).join('');
  } else if (section === 'lessons') {
    entries = Object.entries(KIND_LABELS).map(([kind, label]) => card(kind, label,
      `${cards.filter(item => item.kind === kind).length} items`, '▣', `data-section="lesson:${kind}"`)).join('');
  } else if (section.startsWith('lesson:')) {
    const kind = section.slice(7);
    entries = cards.filter(item => item.kind === kind).map(item =>
      card(item.id, item.title, item.description || 'Lesson', '▤', `data-item-kind="card" data-item-id="${esc(item.id)}"`)).join('');
  } else if (section === 'rules') {
    entries = skills.map(item => card(item.id, item.name.replaceAll('-', ' '), item.description || 'Teaching rule', '✦',
      `data-item-kind="skill" data-item-id="${esc(item.id)}"`)).join('');
  } else if (section === 'uploads') {
    const childFolders = folders.filter(path => path !== folder && path.slice(0, path.lastIndexOf('/')) === folder);
    const moveOptions = [`<option value="">Uploaded files</option>`, ...folders.map(path =>
      `<option value="${esc(path)}">${esc(path)}</option>`)].join('');
    entries = childFolders.map(path => `<div class="folder-card" draggable="${editable}" data-move-folder="${esc(path)}">
      ${card(path, path.split('/').at(-1), 'Folder', '▣', `data-folder="${esc(path)}"`)}
      ${editable ? `<label class="move-label">Move to<select data-folder-move="${esc(path)}">${moveOptions}</select></label>` : ''}</div>`).join('') +
      files.filter(item => (item.folder || '') === folder).map(item => `<div class="file-card" draggable="${editable && !item.sourcePath}" data-move-file="${esc(item.id)}">
      ${card(item.id, item.name, `v${item.version} · ${new Date(item.createdAt).toLocaleDateString()}`, '▤',
        `data-item-kind="file" data-item-id="${esc(item.id)}"`)}
      ${editable && !item.sourcePath ? `<label class="move-label">Move to<select data-file-move="${esc(item.id)}">${moveOptions}</select></label>` : ''}</div>`).join('');
  }
  const selector = scopeCourses.length > 1 ? `<label class="library-course-select">View library for<select id="library-course">
    ${scopeCourses.map(item => `<option value="${esc(item.id)}" ${item.id === state.courseId ? 'selected' : ''}>${esc(item.title)}</option>`).join('')}</select></label>` : '';
  body.innerHTML = `<div class="section-title library-heading"><div><p class="eyebrow">Library</p><h2>${esc(sectionTitle)}</h2>
    <p class="muted">Browse lessons, teaching rules, and source materials for this course.</p></div>${selector}</div>
    <div class="library-shell"><aside class="panel folder-sidebar"><h2>${esc(course.title || 'Course')}</h2>
      <button class="folder-link ${section === 'root' ? 'active' : ''}" data-section="root">▣ &nbsp;Course files</button>
      ${virtual.map(item => `<button class="folder-link ${section === item.id || item.id === 'lessons' && section.startsWith('lesson:') ? 'active' : ''}" data-section="${item.id}">${item.icon} &nbsp;${item.name}</button>`).join('')}
      ${section === 'uploads' ? folders.map(path => `<button class="folder-link ${folder === path ? 'active' : ''}" data-folder="${esc(path)}" style="padding-left:${16 + Math.min(path.split('/').length, 5) * 12}px">▸ &nbsp;${esc(path.split('/').at(-1))}</button>`).join('') : ''}
      ${canCreateCourse ? `<div class="sidebar-divider"></div><details class="new-course"><summary>+ New course</summary><form id="course-form"><label>Code<input name="code" maxlength="30" required></label>
        <label>Title<input name="title" maxlength="120" required></label><button class="button">Create course</button></form></details>` : ''}</aside>
    <section class="panel file-browser"><div class="browser-toolbar"><label class="search-label">Search this library<input id="library-search" type="search" value="${esc(state.libraryQuery)}" placeholder="Find a lesson, rule, or file"></label>
      <div class="breadcrumbs"><button data-section="root">Course files</button>${section === 'root' ? '' : `<span>/</span><button data-section="${esc(section.startsWith('lesson:') ? 'lessons' : section)}">${esc(section === 'uploads' ? 'Uploaded files' : section.startsWith('lesson:') ? 'Lessons' : sectionTitle)}</button>`}
      ${section.startsWith('lesson:') ? `<span>/</span>${esc(sectionTitle)}` : ''}${section === 'uploads' ? folder.split('/').filter(Boolean).map((part, i, parts) => `<span>/</span><button data-folder="${esc(parts.slice(0, i + 1).join('/'))}">${esc(part)}</button>`).join('') : ''}</div></div>
      ${editable && section === 'uploads' ? `<div class="library-actions"><button class="button secondary" id="new-folder">New folder</button><button class="button" id="choose-files">Add files</button></div>
        <div id="file-drop" class="file-drop">Drop files here to add them to this folder.</div>` : ''}
      ${editable && (section === 'rules' || section.startsWith('lesson:')) ? `<button class="button secondary" id="new-content">+ New ${section === 'rules' ? 'teaching rule' : 'lesson'}</button>` : ''}
      <p id="library-message" class="error" role="status"></p><div class="library-grid">${entries || '<p class="muted">Nothing here yet.</p>'}</div>
      </section></div><div id="library-backdrop" hidden></div><aside id="library-preview" role="dialog" aria-modal="true" aria-label="Library item" hidden></aside>
      ${editable && section === 'uploads' ? '<input id="file-picker" class="visually-hidden" type="file" accept=".pdf,.txt,.md,.csv" multiple>' : ''}`;
  const message = text => { const node = document.querySelector('#library-message'); if (node) node.textContent = text; };
  const closePreview = () => { const pane = document.querySelector('#library-preview');
    if (!pane) return; pane.hidden = true; pane.classList.remove('open'); document.querySelector('#library-backdrop').hidden = true;
    state.librarySelected = null; };
  const showPreview = pane => { pane.hidden = false; pane.classList.add('open');
    document.querySelector('#library-backdrop').hidden = false; pane.scrollTop = 0;
    pane.querySelector('[data-close-preview]')?.focus(); };
  body.querySelector('#library-backdrop').addEventListener('click', closePreview);
  const escapePreview = event => { if (event.key === 'Escape' && !document.querySelector('#library-preview')?.hidden) closePreview(); };
  document.removeEventListener('keydown', state.libraryEscapePreview);
  state.libraryEscapePreview = escapePreview; document.addEventListener('keydown', escapePreview);
  const refresh = async () => { state.detail = await api(`/api/courses/${encodeURIComponent(state.courseId)}`); await renderLibrary({ state, api, escapeHtml: esc, loadCourse, renderWorkspace, showError }); };
  body.querySelector('#library-course')?.addEventListener('change', async event => {
    state.courseId = event.target.value; state.folder = ''; state.librarySection = 'root'; state.librarySelected = null;
    await loadCourse();
  });
  body.querySelectorAll('[data-section]').forEach(button => button.addEventListener('click', () => {
    state.librarySection = button.dataset.section; state.folder = ''; state.libraryQuery = ''; state.librarySelected = null;
    renderLibrary({ state, api, escapeHtml: esc, loadCourse, renderWorkspace, showError }).catch(e => showError(e.message));
  }));
  body.querySelectorAll('[data-folder]').forEach(button => button.addEventListener('click', () => {
    state.librarySection = 'uploads'; state.folder = button.dataset.folder; state.libraryQuery = ''; state.librarySelected = null;
    renderLibrary({ state, api, escapeHtml: esc, loadCourse, renderWorkspace, showError }).catch(e => showError(e.message));
  }));
  body.querySelector('#library-search').addEventListener('input', event => {
    const cursor = event.target.selectionStart; state.libraryQuery = event.target.value;
    renderLibrary({ state, api, escapeHtml: esc, loadCourse, renderWorkspace, showError }).then(() => {
      const input = document.querySelector('#library-search'); input.focus(); input.setSelectionRange(cursor, cursor);
    }).catch(e => showError(e.message));
  });
  body.querySelectorAll('[data-item-id]').forEach(button => button.addEventListener('click', () =>
    openItem(button.dataset.itemKind, button.dataset.itemId).catch(e => { closePreview(); message(e.message); })));
  body.querySelector('#course-form')?.addEventListener('submit', async event => {
    event.preventDefault(); try { const created = await api('/api/courses', { method: 'POST', body: Object.fromEntries(new FormData(event.currentTarget)) });
      state.courseId = created.id; state.librarySection = 'root'; await loadCourse(); }
    catch (e) { message(e.message); }
  });
  if (editable && section === 'uploads') setupFileActions();
  if (editable && (section === 'rules' || section.startsWith('lesson:'))) body.querySelector('#new-content').addEventListener('click', () => {
    const kind = section === 'rules' ? 'skill' : 'card';
    const id = window.prompt(`New ${kind === 'skill' ? 'teaching rule' : 'lesson'} ID (letters, numbers, hyphens):`);
    if (!id) return;
    if (!/^[\w:-]{2,120}$/.test(id.trim())) return message('Use letters, numbers, hyphens, or colons.');
    openItem(kind, id.trim(), true).catch(e => { closePreview(); message(e.message); });
  });

  async function openItem(kind, id, isNew = false) {
    if (state.librarySourceUrl) { URL.revokeObjectURL(state.librarySourceUrl); state.librarySourceUrl = null; }
    state.librarySelected = { kind, id };
    const pane = document.querySelector('#library-preview'); if (!pane) return;
    pane.innerHTML = '<div class="file-preview-head"><h3>Opening item…</h3><button class="quiet" data-close-preview type="button">Close</button></div>';
    showPreview(pane);
    const item = isNew ? { id, title: '', description: '', content: '', kind: section.slice(7) || 'topic' } :
      kind === 'file' ? await api(`${coursePath}/files/${encodeURIComponent(id)}`) :
      state.account.role === 'sample' ? await api(`/api/public-content/${kind === 'skill' ? 'skills' : 'cards'}/${encodeURIComponent(id)}`, { auth: false }) :
      await api(`${coursePath}/${kind === 'skill' ? 'skills' : 'cards'}/${encodeURIComponent(id)}`);
    if (kind === 'file') return renderFilePreview(item, pane);
    let draft = item, revision = 0;
    const studioPath = state.courseId === 'demo-me300' ? '/api/studio/template' : `${coursePath}/studio`;
    if (editable) {
      const data = await api(`${studioPath}?draft=1`);
      draft = (kind === 'skill' ? data.skills : data.cards).find(value => value.id === id) || item;
      revision = state.courseId === 'demo-me300' ? data.state.templateDraftRevision : data.state.draftRevision;
    }
    pane.innerHTML = `<div class="file-preview-head"><div><p class="eyebrow">${kind === 'skill' ? 'Teaching rule' : KIND_LABELS[draft.kind] || 'Lesson'}</p><h3>${esc(draft.title || draft.name || id)}</h3></div><button class="quiet" data-close-preview type="button">Close</button></div>
      ${editable ? `<form id="library-editor"><label>Title<input name="title" maxlength="160" required value="${esc(draft.title || draft.name || '')}"></label>
        <label>Description<textarea name="description" maxlength="1000">${esc(draft.description || '')}</textarea></label>
        <label>Content<textarea name="body" rows="14" required>${esc(draft.body || draft.content || '')}</textarea></label>
        <div class="library-actions"><button class="button">Save draft</button><button class="button secondary" id="publish-content" type="button">Publish changes</button></div></form>` :
        `<p>${esc(item.description || '')}</p><pre>${esc(item.content || '')}</pre>`}
      ${editable && !isNew ? '<details id="source-details"><summary>View source file and references</summary><p>Loading source…</p></details>' : ''}
      <p id="preview-message" role="status"></p>`;
    pane.querySelector('[data-close-preview]').addEventListener('click', closePreview);
    pane.querySelector('[data-close-preview]').focus();
    if (editable && !isNew) {
      const source = await api(`${coursePath}/content/${kind}/${encodeURIComponent(id)}/source`).catch(() => null);
      const details = pane.querySelector('#source-details');
      details.innerHTML = source ? `<summary>View source file and references</summary><small>${esc(source.path)}</small><pre>${esc(source.source)}</pre>
        ${source.references.map(path => { const url = privateSourceUrl(`agent/raw-course-files/${path}`);
          return url ? `<p><a href="${url}" target="_blank" rel="noopener noreferrer">Open original ${esc(path.split('/').at(-1))} in private GitHub</a></p>` : ''; }).join('')}` :
        '<summary>Source file unavailable</summary><p>This item was created in Kelvin; its editable content is above.</p>';
    }
    pane.querySelector('#library-editor')?.addEventListener('submit', async event => {
      event.preventDefault();
      try { const value = Object.fromEntries(new FormData(event.currentTarget));
        await api(`${studioPath}/draft`, { method: 'POST', body: { kind, itemId: id,
          value: { ...value, kind: draft.kind || 'topic' }, reason: 'Edited in course library', expectedRevision: revision } });
        revision += 1;
        pane.querySelector('#preview-message').textContent = 'Draft saved. Publish when students should see it.';
      } catch (e) { pane.querySelector('#preview-message').textContent = e.message; }
    });
    pane.querySelector('#publish-content')?.addEventListener('click', async () => {
      try { await api(`${studioPath}/publish`, { method: 'POST', body: { reason: 'Published from course library' } });
        await refresh(); await openItem(kind, id); }
      catch (e) { const node = document.querySelector('#preview-message'); if (node) node.textContent = e.message; }
    });
  }

  async function renderFilePreview(item, pane) {
    pane.innerHTML = `<div class="file-preview-head"><div><p class="eyebrow">File · v${esc(item.version)}</p><h3>${esc(item.name)}</h3></div><button class="quiet" data-close-preview type="button">Close</button></div>
      ${editable ? `<form id="file-text-editor"><label>Readable text<textarea name="text" rows="14" required>${esc(item.content)}</textarea></label>
        <button class="button">Save text</button></form>` : `<pre>${esc(item.content)}</pre>`}
      ${editable ? '<details id="original-file"><summary>View original source file</summary><p>Loading…</p></details>' : ''}
      <p id="preview-message" role="status"></p>`;
    pane.querySelector('[data-close-preview]').addEventListener('click', closePreview);
    pane.querySelector('[data-close-preview]').focus();
    pane.querySelector('#file-text-editor')?.addEventListener('submit', async event => {
      event.preventDefault(); try { await api(`${coursePath}/files/${encodeURIComponent(item.id)}/text`, { method: 'PUT',
        body: { text: event.currentTarget.elements.text.value } }); pane.querySelector('#preview-message').textContent = 'Text saved for Kelvin.'; }
      catch (e) { pane.querySelector('#preview-message').textContent = e.message; }
    });
    if (!editable) return;
    const source = await api(`${coursePath}/files/${encodeURIComponent(item.id)}/source`);
    const details = pane.querySelector('#original-file'); if (!details) return;
    if (source.base64) {
      const bytes = Uint8Array.from(atob(source.base64), char => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: source.mimeType || 'application/octet-stream' }));
      state.librarySourceUrl = url;
      details.innerHTML = `<summary>View original source file</summary><p><a href="${url}" download="${esc(source.name)}">Download original</a></p>
        ${source.mimeType === 'application/pdf' ? `<iframe class="source-frame" src="${url}" title="Original ${esc(source.name)}"></iframe>` : ''}`;
    } else if (source.sourcePath && privateSourceUrl(source.sourcePath)) {
      details.innerHTML = `<summary>View original source file</summary><p><a href="${privateSourceUrl(source.sourcePath)}" target="_blank" rel="noopener noreferrer">Open original in private GitHub</a></p>
        <p class="muted">GitHub access to the private source repository is required.</p>`;
    } else details.innerHTML = '<summary>Original source unavailable</summary><p>Older uploads retained extracted text only. The original file was not saved.</p>';
  }

  function setupFileActions() {
    const picker = body.querySelector('#file-picker');
    const upload = async input => {
      for (const file of input) {
        if (file.size > 2_200_000) { message(`${file.name}: file must be under 2 MB`); continue; }
        const bytes = new Uint8Array(await file.arrayBuffer()); let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        try { await api(`${coursePath}/files`, { method: 'POST', body: { name: file.name, mimeType: file.type, base64: btoa(binary), folder: state.folder } }); }
        catch (e) { message(`${file.name}: ${e.message}`); }
      }
      await refresh();
    };
    body.querySelector('#choose-files').addEventListener('click', () => picker.click());
    picker.addEventListener('change', () => upload([...picker.files]));
    body.querySelector('#new-folder').addEventListener('click', async () => {
      const name = window.prompt('Folder name'); if (!name) return;
      try { await api(`${coursePath}/folders`, { method: 'POST', body: { parent: state.folder, name } }); await refresh(); }
      catch (e) { message(e.message); }
    });
    body.querySelectorAll('[data-move-file],[data-move-folder]').forEach(cardNode => cardNode.addEventListener('dragstart', event => {
      event.dataTransfer.setData('application/x-kelvin-item', JSON.stringify({ file: cardNode.dataset.moveFile, folder: cardNode.dataset.moveFolder }));
      event.dataTransfer.effectAllowed = 'move';
    }));
    body.querySelectorAll('[data-file-move]').forEach(select => {
      select.value = files.find(file => file.id === select.dataset.fileMove)?.folder || '';
      select.addEventListener('change', async () => {
        try { await api(`${coursePath}/files/${encodeURIComponent(select.dataset.fileMove)}/move`,
          { method: 'PUT', body: { folder: select.value } }); await refresh(); }
        catch (e) { message(e.message); }
      });
    });
    body.querySelectorAll('[data-folder-move]').forEach(select => {
      const path = select.dataset.folderMove; select.value = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
      select.addEventListener('change', async () => {
        try { await api(`${coursePath}/folders/move`, { method: 'PUT', body: { from: path, parent: select.value } }); await refresh(); }
        catch (e) { message(e.message); }
      });
    });
    const dropTarget = (element, parent) => {
      element.addEventListener('dragover', event => { event.preventDefault(); element.classList.add('drag-over'); });
      element.addEventListener('dragleave', () => element.classList.remove('drag-over'));
      element.addEventListener('drop', async event => {
        event.preventDefault(); element.classList.remove('drag-over');
        const item = event.dataTransfer.getData('application/x-kelvin-item');
        try {
          if (item) { const value = JSON.parse(item);
            if (value.file) await api(`${coursePath}/files/${encodeURIComponent(value.file)}/move`, { method: 'PUT', body: { folder: parent } });
            else if (value.folder) await api(`${coursePath}/folders/move`, { method: 'PUT', body: { from: value.folder, parent } });
            await refresh();
          } else if (event.dataTransfer.files.length) { state.folder = parent; await upload([...event.dataTransfer.files]); }
        } catch (e) { message(e.message); }
      });
    };
    dropTarget(body.querySelector('#file-drop'), state.folder);
    body.querySelectorAll('.folder-card,[data-folder].folder-link').forEach(element =>
      dropTarget(element, element.dataset.moveFolder || element.dataset.folder));
  }
}
