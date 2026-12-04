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
  const { registerProfessor, createCourse, enrollStudent, makeSession, addCourseFile, courseFiles, courseFileVersions } = await import('../demo.mjs');
  const { addRpcEvent, mutateState } = await import('../persistence.mjs');
  const faculty = await registerProfessor({ email: 'spring-faculty@psu.edu', name: 'Spring Faculty', password: 'test-password' });
  const other = await registerProfessor({ email: 'other-faculty@psu.edu', name: 'Other Faculty', password: 'test-password' });
  const operator = await registerProfessor({ email: 'operator@psu.edu', name: 'Operator', password: 'test-password' });
  await mutateState('accounts.json', [], accounts => { accounts.find(a => a.id === operator.id).role = 'operator'; });
  const course = await createCourse(faculty.id, { code: 'ME 300', title: 'Spring section' });
  const student = await enrollStudent('spring-student@psu.edu', course.id);
  const old = await addCourseFile(faculty.id, course.id, 'Week 1.txt', 'text/plain', Buffer.from('First lesson material.').toString('base64'));
  const current = await addCourseFile(faculty.id, course.id, 'Week 1.txt', 'text/plain', Buffer.from('Updated lesson material.').toString('base64'));
  assert.equal((await courseFiles(course.id)).length, 1);
  assert.equal((await courseFiles(course.id))[0].text, 'Updated lesson material.');
  assert.equal((await courseFileVersions(course.id, current.name)).length, 2);
  assert.notEqual(current.id, old.id);
  await addRpcEvent({ id: '11111111-1111-4111-8111-111111111111', at: new Date().toISOString(),
    accountId: student.id, studentId: student.id, role: 'student', courseId: course.id,
    tool: 'search_course', arguments: { query: 'enthalpy' }, client: 'claude', status: 200 });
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
