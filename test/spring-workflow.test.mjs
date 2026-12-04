import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

test('faculty sees only requests for their course and replacement files become current', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kelvin-spring-'));
  process.env.KELVIN_MCP_DATA_DIR = dir;
  const { registerProfessor, createCourse, enrollStudent, makeSession, addCourseFile, courseFiles, courseFileVersions,
    createCourseFolder, moveCourseFile, moveCourseFolder, courseFolders } = await import('../demo.mjs');
  const { addRpcEvent, addStoredUsage, mutateState } = await import('../persistence.mjs');
  const faculty = await registerProfessor({ email: 'spring-faculty@psu.edu', name: 'Spring Faculty', password: 'test-password' });
  const other = await registerProfessor({ email: 'other-faculty@psu.edu', name: 'Other Faculty', password: 'test-password' });
  const operator = await registerProfessor({ email: 'operator@psu.edu', name: 'Operator', password: 'test-password' });
  await mutateState('accounts.json', [], accounts => { accounts.find(a => a.id === operator.id).role = 'operator'; });
  const course = await createCourse(faculty.id, { code: 'ME 300', title: 'Spring section' });
  assert.equal((await (await import('../demo.mjs')).courses()).filter(item => item.professorId === other.id).length, 0);
  const student = await enrollStudent('spring-student@psu.edu', course.id);
  const old = await addCourseFile(faculty.id, course.id, 'Week 1.txt', 'text/plain', Buffer.from('First lesson material.').toString('base64'));
  const current = await addCourseFile(faculty.id, course.id, 'Week 1.txt', 'text/plain', Buffer.from('Updated lesson material.').toString('base64'));
  assert.equal((await courseFiles(course.id)).length, 1);
  assert.equal((await courseFiles(course.id))[0].text, 'Updated lesson material.');
  assert.equal((await courseFileVersions(course.id, current.name)).length, 2);
  assert.notEqual(current.id, old.id);
  await createCourseFolder(faculty.id, course.id, '', 'Week 1');
  await createCourseFolder(faculty.id, course.id, '', 'Unit A');
  await moveCourseFile(faculty.id, course.id, current.id, 'Week 1');
  assert.equal((await courseFiles(course.id))[0].folder, 'Week 1');
  assert.equal((await courseFileVersions(course.id, 'Week 1.txt', 'Week 1')).length, 2);
  await moveCourseFolder(faculty.id, course.id, 'Week 1', 'Unit A');
  assert.ok((await courseFolders(course.id)).includes('Unit A/Week 1'));
  assert.equal((await courseFiles(course.id))[0].folder, 'Unit A/Week 1');
  const separate = await addCourseFile(faculty.id, course.id, 'Week 1.txt', 'text/plain',
    Buffer.from('A separate file in the course root.').toString('base64'));
  assert.equal(separate.version, 1);
  assert.equal((await courseFiles(course.id)).length, 2);
  await assert.rejects(() => moveCourseFile(other.id, course.id, current.id, ''), /unavailable/);
  await addRpcEvent({ id: '11111111-1111-4111-8111-111111111111', at: new Date().toISOString(),
    accountId: student.id, studentId: student.id, role: 'student', courseId: course.id,
    tool: 'search_course', arguments: { query: 'enthalpy' }, client: 'claude', status: 200 });
  await addStoredUsage({ at: new Date().toISOString(), studentId: student.id, courseId: course.id,
    tool: 'get_card', cardId: 'topic:m1-01-course-introduction' });
  await addStoredUsage({ at: new Date(Date.now() - 8 * 86400000).toISOString(), studentId: student.id, courseId: course.id,
    tool: 'get_card', cardId: 'topic:m1-01-course-introduction' });
  const sessions = {
    faculty: (await makeSession(faculty)).token,
    other: (await makeSession(other)).token,
    student: (await makeSession(student)).token,
    operator: (await makeSession({ ...operator, role: 'operator' })).token
  };
  const port = 39000 + Math.floor(Math.random() * 1000);
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname + '/..',
    env: { ...process.env, PORT: String(port), KELVIN_PUBLIC_ORIGIN: base, KELVIN_MCP_DATA_DIR: dir } });
  try {
    let running = false;
    for (let i = 0; i < 50; i++) {
      try { running = (await fetch(`${base}/health`)).ok; if (running) break; } catch {}
      await delay(100);
    }
    assert.equal(running, true, 'local server started');
    const studentCourse = await fetch(`${base}/api/courses/${course.id}`, { headers: { authorization: `Bearer ${sessions.student}` } });
    assert.equal(studentCourse.status, 200);
    const studentContent = await studentCourse.json();
    assert.ok(studentContent.folders.includes('Unit A/Week 1'));
    assert.ok(studentContent.files.some(file => file.folder === 'Unit A/Week 1'));
    const forbiddenFolder = await fetch(`${base}/api/courses/${course.id}/folders`, { method: 'POST',
      headers: { authorization: `Bearer ${sessions.student}`, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Private' }) });
    assert.equal(forbiddenFolder.status, 403);
    const source = await fetch(`${base}/api/courses/${course.id}/files/${current.id}/source`,
      { headers: { authorization: `Bearer ${sessions.faculty}` } });
    assert.equal(source.status, 200);
    assert.match(Buffer.from((await source.json()).base64, 'base64').toString(), /Updated lesson material/);
    assert.equal((await fetch(`${base}/api/courses/${course.id}/files/${current.id}/source`,
      { headers: { authorization: `Bearer ${sessions.student}` } })).status, 403);
    const edited = await fetch(`${base}/api/courses/${course.id}/files/${current.id}/text`, { method: 'PUT',
      headers: { authorization: `Bearer ${sessions.faculty}`, 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Instructor edited text for the student.' }) });
    assert.equal(edited.status, 200);
    assert.equal((await fetch(`${base}/api/courses/${course.id}/files/${current.id}`,
      { headers: { authorization: `Bearer ${sessions.student}` } }).then(reply => reply.json())).content,
    'Instructor edited text for the student.');
    const unchangedOriginal = await fetch(`${base}/api/courses/${course.id}/files/${current.id}/source`,
      { headers: { authorization: `Bearer ${sessions.faculty}` } }).then(reply => reply.json());
    assert.match(Buffer.from(unchangedOriginal.base64, 'base64').toString(), /Updated lesson material/);
    const cardSource = await fetch(`${base}/api/courses/${course.id}/content/card/${encodeURIComponent('topic:m1-01-course-introduction')}/source`,
      { headers: { authorization: `Bearer ${sessions.faculty}` } });
    assert.equal(cardSource.status, 200);
    assert.match((await cardSource.json()).source, /Course Introduction/);
    const overall = await fetch(`${base}/api/admin/analytics`, { headers: { authorization: `Bearer ${sessions.operator}` } });
    assert.equal(overall.status, 200);
    const allActivity = await overall.json();
    assert.equal(allActivity.timeline.length, 14);
    assert.equal(allActivity.requests, 1);
    assert.deepEqual(allActivity.lessonTrends.filter(item => item.id === `${course.id}:topic:m1-01-course-introduction`)
      .map(({ recent, previous }) => ({ recent, previous })), [{ recent: 1, previous: 1 }]);
    const studentActivity = await fetch(`${base}/api/student`,
      { headers: { authorization: `Bearer ${sessions.student}` } }).then(reply => reply.json());
    assert.equal(studentActivity.timeline.length, 14);
    assert.equal(studentActivity.timeline.at(-1).requests, 1);
    const coursePeople = await fetch(`${base}/api/admin/accounts?courseId=${course.id}`,
      { headers: { authorization: `Bearer ${sessions.operator}` } }).then(reply => reply.json());
    assert.ok(coursePeople.accounts.some(account => account.id === student.id));
    assert.ok(!coursePeople.accounts.some(account => account.id === other.id));
    const unverifiedSignup = await fetch(`${base}/api/professor-register`, { method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'stranger@psu.edu', name: 'Stranger', password: 'test-password' }) });
    assert.equal(unverifiedSignup.status, 403);
    const request = (token, suffix = '') => fetch(`${base}/api/courses/${course.id}/requests${suffix}`,
      { headers: { authorization: `Bearer ${token}` } });
    const ownerReply = await request(sessions.faculty);
    assert.equal(ownerReply.status, 200);
    const ownerData = await ownerReply.json();
    assert.equal(ownerData.total, 1);
    assert.equal(ownerData.rows[0].arguments.query, 'enthalpy');
    assert.equal(ownerData.rows[0].response, undefined);
    assert.equal((await request(sessions.other)).status, 404);
    assert.equal((await request(sessions.student)).status, 403);
    assert.equal((await request(sessions.operator, '?export=1')).status, 200);
  } finally {
    child.kill();
    rmSync(dir, { recursive: true, force: true });
  }
});
