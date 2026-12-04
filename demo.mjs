import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mutateState, readState, addStoredUsage, storedUsage, storedEvents } from './persistence.mjs';
import { loadContent, metadata } from './content.mjs';
import lectures from './oconnor-lectures.json' with { type: 'json' };
import documents from './oconnor-documents.json' with { type: 'json' };
import { noteCourseChange } from './course-system.mjs';

const accountsKey = 'accounts.json';
const coursesKey = 'courses.json';
const filesKey = 'course-files.json';
const sessionsKey = 'dashboard-sessions.json';
const stock = { id: 'demo-me300', professorId: 'demo-professor', title: 'Global template', code: 'Template', stock: true };
const oconnor = { id: 'oconnor-me300-su23', professorId: 'demo-oconnor', title: 'ME 300 · Dr. Jacqueline O’Connor · Summer 2023',
  code: 'ME 300', stock: true, sourceCourse: true, sourceTerm: 'Summer 2023' };
const emailPattern = /^[a-z0-9._%+-]+@psu\.edu$/i;
const hash = value => createHash('sha256').update(value).digest('hex');
const digest = (password, salt) => scryptSync(password, salt, 64).toString('hex');
const publicAccount = account => ({ id: account.id, email: account.email || null, name: account.name || null, role: account.role, courseId: account.courseId || null, professorId: account.professorId || null, demoProfessor: Boolean(account.demoProfessor) });
export const normalizedEmail = email => {
  const value = String(email || '').trim().toLowerCase();
  return emailPattern.test(value) && value.length <= 254 ? value : null;
};
export async function courses() {
  const stored = await readState(coursesKey, []), accounts = await readState(accountsKey, []);
  const referenced = new Set(accounts.filter(a => a.role === 'student').map(a => a.courseId));
  const legacy = accounts.filter(a => ['instructor','operator'].includes(a.role) && referenced.has(`course-${a.id}`) &&
    !stored.some(course => course.id === `course-${a.id}`)).map(a => ({ id: `course-${a.id}`, professorId: a.id,
    title: a.courseTitle || 'ME 300 Engineering Thermodynamics', code: a.courseCode || 'ME 300', stock: true, legacy: true }));
  return [stock, oconnor, ...legacy, ...stored];
}
export async function courseById(id) { return (await courses()).find(course => course.id === id) || null; }
export async function professors() {
  const all = await courses();
  const accounts = await readState(accountsKey, []);
  return [{ id: stock.professorId, name: 'Kelvin ME 300 template', courses: [stock] },
    { id: oconnor.professorId, name: 'Dr. Jacqueline O’Connor (archived Summer 2023 section)', courses: [oconnor] },
    ...accounts.filter(a => ['instructor', 'operator'].includes(a.role) && !a.disabled)
    .map(a => ({ id: a.id, name: a.name, courses: all.filter(c => c.professorId === a.id) }))
    .filter(item => item.courses.length)];
}
export async function studentForEmail(emailInput) {
  const email = normalizedEmail(emailInput);
  if (!email) return null;
  const matches = (await readState(accountsKey, [])).filter(a => a.role === 'student' && a.demoEmailOnly && a.email === email && !a.disabled);
  matches.sort((a, b) => (b.courseChangedAt || b.createdAt).localeCompare(a.courseChangedAt || a.createdAt));
  return matches[0] ? publicAccount(matches[0]) : null;
}
export async function enrollStudent(emailInput, courseId) {
  const email = normalizedEmail(emailInput), course = courseId ? await courseById(courseId) : null;
  if (!email) throw new Error('Enter a PSU email');
  return mutateState(accountsKey, [], data => {
    const matches = data.filter(a => a.role === 'student' && a.demoEmailOnly && a.email === email && !a.disabled)
      .sort((a, b) => (b.courseChangedAt || b.createdAt).localeCompare(a.courseChangedAt || a.createdAt));
    let account = matches[0];
    if (!account) {
      if (!course) throw new Error('Choose a professor and course');
      account = { id: `student-${randomBytes(12).toString('hex')}`, role: 'student', email, courseId: course.id,
        professorId: course.professorId, name: email.split('@')[0], createdAt: new Date().toISOString(),
        disabled: false, demoEmailOnly: true, shareWithInstructor: false };
      data.push(account);
    }
    return publicAccount(account);
  });
}
export async function switchStudentProfessor(studentId, professorId, courseId) {
  const available = (await courses()).filter(course => course.professorId === professorId);
  const course = courseId ? available.find(item => item.id === courseId) : available.length === 1 ? available[0] : null;
  if (!course) throw new Error('Choose a valid professor and course. Use list_professors to see the options.');
  return mutateState(accountsKey, [], data => {
    const student = data.find(account => account.id === studentId && account.role === 'student' && account.demoEmailOnly && !account.disabled);
    if (!student) throw new Error('This account cannot switch professors');
    student.courseId = course.id;
    student.professorId = course.professorId;
    student.courseChangedAt = new Date().toISOString();
    return { account: publicAccount(student), course };
  });
}
export async function registerProfessor({ email: input, name, password }) {
  const email = normalizedEmail(input);
  if (!email || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120 ||
      typeof password !== 'string' || password.length < 8 || password.length > 200) throw new Error('Enter a PSU email, name, and password of at least 8 characters');
  const salt = randomBytes(16).toString('hex');
  return mutateState(accountsKey, [], data => {
    if (data.some(a => a.email === email && ['instructor','operator','researcher'].includes(a.role))) throw new Error('An account already uses this email');
    const account = { id: `prof-${randomBytes(12).toString('hex')}`, role: 'instructor', email, name: name.trim(),
      salt, passwordHash: digest(password, salt), createdAt: new Date().toISOString(), disabled: false };
    data.push(account);
    return publicAccount(account);
  });
}
export async function signInProfessor(identifier, password) {
  const key = String(identifier || '').trim().toLowerCase();
  const account = (await readState(accountsKey, [])).find(a => ['instructor','operator','researcher'].includes(a.role) && !a.disabled &&
    (a.email === key || a.id.toLowerCase() === key));
  if (!account?.passwordHash || typeof password !== 'string') return null;
  const a = Buffer.from(account.passwordHash, 'hex'), b = Buffer.from(digest(password, account.salt), 'hex');
  return a.length === b.length && timingSafeEqual(a, b) ? publicAccount(account) : null;
}
export async function createCourse(professorId, input) {
  const title = String(input.title || '').trim(), code = String(input.code || '').trim();
  if (title.length < 3 || title.length > 120 || code.length < 2 || code.length > 30) throw new Error('Enter a course code and title');
  const account = (await readState(accountsKey, [])).find(a => a.id === professorId && ['instructor','operator'].includes(a.role) && !a.disabled);
  if (!account) throw new Error('Professor account unavailable');
  const course = { id: `course-${randomBytes(12).toString('hex')}`, professorId, title, code, stock: true, createdAt: new Date().toISOString() };
  await mutateState(coursesKey, [], data => data.push(course));
  return course;
}
export async function makeSession(account) {
  const token = randomBytes(32).toString('base64url');
  await mutateState(sessionsKey, {}, data => { data[hash(token)] = { accountId: account.id, expiresAt: Date.now() + 7 * 86400_000 }; });
  return { token, account };
}
export async function sessionAccount(token) {
  if (!token || typeof token !== 'string') return null;
  const record = (await readState(sessionsKey, {}))[hash(token)];
  if (!record || record.expiresAt < Date.now()) return null;
  const account = (await readState(accountsKey, [])).find(a => a.id === record.accountId && !a.disabled);
  return account ? publicAccount(account) : null;
}
export async function revokeSession(token) {
  if (token) await mutateState(sessionsKey, {}, data => { delete data[hash(token)]; });
}
export async function courseFiles(courseId) {
  const stored = (await readState(filesKey, [])).filter(f => f.courseId === courseId && !f.archived);
  const originals = courseId === oconnor.id ? [...lectures, ...documents].map(f => ({ ...f, courseId, professorId: oconnor.professorId,
    size: Buffer.byteLength(f.text), createdAt: '2023-08-11T00:00:00.000Z', version: 1, sourceTerm: 'Summer 2023' })) : [];
  const edits = await readState('course-file-edits.json', {});
  return [...originals, ...stored].map(file => edits[`${courseId}:${file.id}`] ? { ...file, text: edits[`${courseId}:${file.id}`].text,
    textRevision: edits[`${courseId}:${file.id}`].revision } : file);
}
const foldersKey = 'course-folders.json';
const folderPath = value => String(value || '').trim();
const validFolder = value => value === '' || (value.length <= 240 && value.split('/').every(part =>
  part.length > 0 && part.length <= 80 && /^[\w .()\-]+$/.test(part) && part !== '.' && part !== '..'));
export async function courseFolders(courseId) {
  return (await readState(foldersKey, [])).filter(folder => folder.courseId === courseId).map(folder => folder.path);
}
export async function createCourseFolder(actorId, courseId, parentInput, nameInput) {
  const course = await courseById(courseId), parent = folderPath(parentInput), name = folderPath(nameInput);
  if (!course || course.professorId !== actorId && !(await readState(accountsKey, [])).some(a => a.id === actorId && a.role === 'operator'))
    throw new Error('Course unavailable');
  if (!validFolder(parent) || !validFolder(name) || name.includes('/') || !name) throw new Error('Invalid folder name');
  const path = parent ? `${parent}/${name}` : name;
  if (!validFolder(path)) throw new Error('Folder path is too long');
  await mutateState(foldersKey, [], folders => {
    if (parent && !folders.some(f => f.courseId === courseId && f.path === parent)) throw new Error('Parent folder unavailable');
    if (folders.some(f => f.courseId === courseId && f.path === path)) throw new Error('Folder already exists');
    folders.push({ courseId, path, createdAt: new Date().toISOString() });
  });
  return { path };
}
export async function moveCourseFolder(actorId, courseId, fromInput, toInput) {
  const course = await courseById(courseId), from = folderPath(fromInput), parent = folderPath(toInput);
  if (!course || course.professorId !== actorId && !(await readState(accountsKey, [])).some(a => a.id === actorId && a.role === 'operator'))
    throw new Error('Course unavailable');
  const folders = await courseFolders(courseId);
  if (!from || !folders.includes(from) || !validFolder(parent) || parent === from || parent.startsWith(`${from}/`) ||
      parent && !folders.includes(parent)) throw new Error('Invalid folder move');
  const name = from.split('/').at(-1), target = parent ? `${parent}/${name}` : name;
  if (target === from) return { path: from };
  const moving = folders.filter(path => path === from || path.startsWith(`${from}/`));
  if (moving.some(path => folders.includes(target + path.slice(from.length)))) throw new Error('Folder already exists at destination');
  const files = await courseFiles(courseId);
  const movedFiles = files.filter(file => (file.folder || '') === from || file.folder?.startsWith(`${from}/`));
  if (movedFiles.some(file => files.some(other => other.id !== file.id && other.name === file.name &&
      (other.folder || '') === target + file.folder.slice(from.length) && !movedFiles.some(moved => moved.id === other.id))))
    throw new Error('A destination folder already has a file with the same name');
  await mutateState(foldersKey, [], data => {
    for (const folder of data.filter(item => item.courseId === courseId && (item.path === from || item.path.startsWith(`${from}/`))))
      folder.path = target + folder.path.slice(from.length);
  });
  await mutateState(filesKey, [], files => {
    for (const file of files.filter(item => item.courseId === courseId && (item.folder === from || item.folder?.startsWith(`${from}/`))))
      file.folder = target + file.folder.slice(from.length);
  });
  return { path: target };
}
export async function moveCourseFile(actorId, courseId, fileId, folderInput) {
  const course = await courseById(courseId), folder = folderPath(folderInput);
  if (!course || course.professorId !== actorId && !(await readState(accountsKey, [])).some(a => a.id === actorId && a.role === 'operator'))
    throw new Error('Course unavailable');
  if (!validFolder(folder) || folder && !(await courseFolders(courseId)).includes(folder)) throw new Error('Folder unavailable');
  const current = (await courseFiles(courseId)).find(file => file.id === fileId);
  if (!current || current.sourcePath) throw new Error('File unavailable');
  if ((current.folder || '') === folder) return fileMetadata(current);
  if ((await courseFiles(courseId)).some(file => file.name === current.name && (file.folder || '') === folder))
    throw new Error('A file with this name already exists in that folder');
  await mutateState(filesKey, [], files => {
    for (const file of files.filter(item => item.courseId === courseId && item.name === current.name && (item.folder || '') === (current.folder || '')))
      file.folder = folder;
  });
  return { ...fileMetadata(current), folder };
}
export async function courseFileVersions(courseId, name, folder = '') { return (await readState(filesKey, [])).filter(f => f.courseId === courseId && f.name === name && (f.folder || '') === folder); }
export const fileMetadata = f => ({ id: f.id, name: f.name, title: f.name, kind: 'file', mimeType: f.mimeType, size: f.size, createdAt: f.createdAt,
  folder: f.folder || '',
  version: f.version || 1, supersedes: f.supersedes || null, sourcePath: f.sourcePath || null, sourceTerm: f.sourceTerm || null,
  sourceAvailable: Boolean(f.hasOriginal || f.sourceBase64 || f.sourcePath), textRevision: f.textRevision || 0,
  excerpt: f.text.slice(0, 180) });
export async function courseFileSource(file) {
  if (file.sourceBase64) return file.sourceBase64;
  return file.hasOriginal ? (await readState(`file-source-${file.id}`, {}))?.base64 || null : null;
}
export async function editCourseFileText(actorId, courseId, fileId, textInput) {
  const course = await courseById(courseId), actor = (await readState(accountsKey, [])).find(a => a.id === actorId && !a.disabled);
  if (!course || !actor || actor.role !== 'operator' && (actor.role !== 'instructor' || course.professorId !== actorId))
    throw new Error('Course unavailable');
  const file = (await courseFiles(courseId)).find(item => item.id === fileId);
  const text = String(textInput || '').trim();
  if (!file || !text || text.length > 80_000) throw new Error('Enter up to 80,000 characters of readable text');
  const value = await mutateState('course-file-edits.json', {}, edits => {
    const key = `${courseId}:${fileId}`, previous = edits[key];
    edits[key] = { text, revision: (previous?.revision || 0) + 1, updatedAt: new Date().toISOString(), actorId };
    return edits[key];
  });
  await noteCourseChange(courseId, actorId, 'file-text', fileId, { revision: value.revision }, `Edited text for ${file.name}`);
  return { ...fileMetadata(file), textRevision: value.revision, content: text };
}
export async function addCourseFile(professorId, courseId, nameInput, mimeType, base64, folderInput = '') {
  const course = await courseById(courseId);
  const account = (await readState(accountsKey, [])).find(a => a.id === professorId && !a.disabled);
  if (!course || !account || (account.role !== 'operator' && course.professorId !== professorId) ||
    professorId === stock.professorId) throw new Error('Course unavailable');
  const name = String(nameInput || '').trim();
  if (!name || name.length > 120 || !/^[\w .()\-]+$/.test(name)) throw new Error('Invalid file name');
  const folder = folderPath(folderInput);
  if (!validFolder(folder) || folder && !(await courseFolders(courseId)).includes(folder)) throw new Error('Folder unavailable');
  if (typeof base64 !== 'string' || base64.length > 3_000_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) throw new Error('File is too large or invalid');
  const bytes = Buffer.from(base64, 'base64');
  if (!bytes.length || bytes.length > 2_200_000) throw new Error('File must be under 2 MB');
  let text;
  if (mimeType === 'application/pdf' || name.toLowerCase().endsWith('.pdf')) {
    if (bytes.subarray(0, 5).toString() !== '%PDF-') throw new Error('Invalid PDF');
    if (!existsSync(new URL('./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs', import.meta.url))) throw new Error('PDF worker unavailable');
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loadingTask = getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: true, disableFontFace: true });
    const document = await loadingTask.promise;
    const pages = [];
    try {
      for (let i = 1; i <= Math.min(document.numPages, 100); i++) {
        const page = await document.getPage(i);
        pages.push((await page.getTextContent()).items.map(item => item.str || '').join(' '));
      }
    } finally { await loadingTask.destroy(); }
    text = pages.join('\n\n');
  } else if (/\.(txt|md|csv)$/i.test(name) && ['text/plain', 'text/markdown', 'text/csv', 'application/octet-stream', ''].includes(String(mimeType || ''))) {
    text = bytes.toString('utf8');
  } else throw new Error('Upload a PDF, TXT, MD, or CSV file');
  if (!text.trim()) throw new Error('No readable text found in this file');
  const file = { id: `file-${randomBytes(12).toString('hex')}`, courseId, professorId, name, folder,
    mimeType: name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'text/plain', size: bytes.length,
    text: text.slice(0, 80_000), hasOriginal: true, createdAt: new Date().toISOString() };
  await mutateState(`file-source-${file.id}`, {}, value => {
    Object.assign(value, { base64, mimeType: file.mimeType, createdAt: file.createdAt });
  });
  await mutateState(filesKey, [], data => {
    const earlier = data.filter(item => item.courseId === courseId && item.name === name && (item.folder || '') === folder);
    const latest = earlier.at(-1);
    if (latest) { latest.archived = true; file.supersedes = latest.id; }
    file.version = earlier.length + 1;
    data.push(file);
  });
  await noteCourseChange(courseId, professorId, 'file', file.id,
    { name: file.name, version: file.version, size: file.size, supersedes: file.supersedes || null },
    `Uploaded ${file.name} version ${file.version}`);
  return fileMetadata(file);
}
export async function recordUsage(event) { return addStoredUsage(event); }
export async function studentSummary(account) {
  const allCourses = await courses();
  const reflections = (await storedEvents()).filter(e => e.studentId === account.id)
    .map(event => ({ ...event, courseTitle: allCourses.find(course => course.id === event.courseId)?.title || 'Earlier course' }));
  return { account, course: await courseById(account.courseId),
    professor: (await professors()).find(item => item.id === account.professorId)?.name || null,
    reflections: reflections.slice(-30).reverse() };
}
export async function courseAnalytics(courseId, minimumStudents = 5) {
  const course = await courseById(courseId);
  if (!course) throw new Error('Course unavailable');
  const usage = await storedUsage(courseId);
  const reflections = (await storedEvents()).filter(e => e.courseId === courseId);
  const students = new Set([...usage, ...reflections].map(e => e.studentId));
  const grouped = (events, field) => {
    const values = new Map();
    for (const event of events) for (const key of (Array.isArray(event[field]) ? event[field] : [event[field]]).filter(Boolean)) {
      const entry = values.get(key) || { id: key, count: 0, students: new Set() };
      entry.count++; entry.students.add(event.studentId); values.set(key, entry);
    }
    return [...values.values()].filter(v => v.students.size >= minimumStudents).map(({ id, count }) => ({ id, count })).sort((a, b) => b.count - a.count);
  };
  const suppressed = minimumStudents > 1 && students.size < minimumStudents;
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const timeline = Array.from({ length: 14 }, (_, index) => {
    const day = new Date(today.getTime() - (13 - index) * 86400_000).toISOString().slice(0, 10);
    const onDay = events => events.filter(e => e.at.slice(0, 10) === day);
    const visibleCount = events => minimumStudents === 1 ? events.length :
      new Set(events.map(e => e.studentId)).size >= minimumStudents ? events.length : null;
    return { date: day, requests: visibleCount(onDay(usage)), reflections: visibleCount(onDay(reflections)) };
  });
  const comparisons = (events, field) => {
    const values = new Map();
    for (const event of events) {
      const age = Math.round((today.getTime() - new Date(`${event.at.slice(0, 10)}T00:00:00Z`).getTime()) / 86400_000);
      if (age < 0 || age >= 14) continue;
      for (const id of (Array.isArray(event[field]) ? event[field] : [event[field]]).filter(Boolean)) {
        const entry = values.get(id) || { id, recent: 0, previous: 0, recentStudents: new Set(), previousStudents: new Set() };
        entry[age < 7 ? 'recent' : 'previous']++;
        entry[age < 7 ? 'recentStudents' : 'previousStudents'].add(event.studentId); values.set(id, entry);
      }
    }
    return [...values.values()].filter(v => minimumStudents === 1 ? v.recent + v.previous > 0 :
      v.recentStudents.size >= minimumStudents && v.previousStudents.size >= minimumStudents)
      .map(({ id, recent, previous }) => ({ id, recent, previous }))
      .sort((a, b) => b.recent - a.recent || b.previous - a.previous).slice(0, 8);
  };
  return { course, suppressed, minimumStudents, students: suppressed ? null : students.size,
    toolCalls: suppressed ? null : usage.length, reflections: suppressed ? null : reflections.length,
    timeline: suppressed ? [] : timeline,
    topicTrends: suppressed ? [] : comparisons(reflections, 'topics'),
    questionTrends: suppressed ? [] : comparisons(usage.filter(e => e.tool === 'search_course'), 'cardId'),
    cardTrends: suppressed ? [] : comparisons(usage.filter(e => ['get_card', 'get_course_file'].includes(e.tool)), 'cardId'),
    misconceptionTrends: suppressed ? [] : comparisons(reflections, 'misconceptions'),
    tools: suppressed ? [] : grouped(usage, 'tool'), cards: suppressed ? [] : grouped(usage, 'cardId'),
    topics: suppressed ? [] : grouped(reflections, 'topics'), misconceptions: suppressed ? [] : grouped(reflections, 'misconceptions') };
}
export function stockCards() { return [...loadContent().cards.values()].map(metadata); }
