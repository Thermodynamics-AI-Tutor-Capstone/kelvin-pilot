// Create a disposable local preview from an existing local preview data directory.
import { randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const source = process.argv[2];
if (!source || ![join(tmpdir(), 'kelvin-'), '/tmp/kelvin-'].some(prefix => source.startsWith(prefix))) {
  throw new Error('Pass an existing Kelvin preview data directory under the system temp directory');
}
const target = mkdtempSync(join(tmpdir(), 'kelvin-dashboard-demo-'));
cpSync(source, target, { recursive: true });
const accounts = JSON.parse(readFileSync(join(target, 'accounts.json'), 'utf8'));
const course = JSON.parse(readFileSync(join(target, 'courses.json'), 'utf8'))[0];
const students = accounts.filter(account => account.role === 'student' && account.courseId === course?.id);
if (!course || students.length < 5) throw new Error('Preview needs a course and at least five sample students');

const lessons = [
  'topic:m7-07-entropy',
  'topic:m5-04-energy-conservation',
  'topic:m4-03-phase-decision-tree',
  'topic:m6-03-example-steady-flow-energy-conservation',
  'topic:m8-03-heat-pump-refrigerator'
];
const priorMix = [1, 1, 1, 2, 2, 3, 3, 3, 4, 0];
const recentMix = [0, 0, 0, 0, 1, 1, 2, 2, 3, 4];
const dailyCalls = [9, 11, 8, 10, 12, 9, 11, 12, 15, 14, 17, 15, 18, 16];
const usage = [], rpc = [], reflections = [];
const today = new Date(); today.setUTCHours(0, 0, 0, 0);
for (let day = 0; day < 14; day++) {
  const date = new Date(today.getTime() - (13 - day) * 86400000);
  for (let index = 0; index < dailyCalls[day]; index++) {
    const at = new Date(date.getTime() + (9 * 60 + index * 23) * 60000).toISOString();
    const student = students[(day + index) % students.length];
    const lesson = lessons[(day < 7 ? priorMix : recentMix)[(index + day * 3) % 10]];
    const tool = index % 9 < 5 ? 'get_card' : index % 9 < 7 ? 'search_course' : index % 9 === 7 ? 'ask_kelvin' : 'save_reflection';
    const id = randomUUID();
    const args = tool === 'get_card' ? { id: lesson } : tool === 'search_course' ? { query: lesson.split(':').at(-1).replaceAll('-', ' ') } :
      tool === 'ask_kelvin' ? { question: 'Can you walk me through this thermodynamics concept?' } : { statement: 'I want to practice this concept again.' };
    usage.push({ id: randomUUID(), at, studentId: student.id, courseId: course.id, tool,
      cardId: ['get_card', 'search_course'].includes(tool) ? lesson : null,
      query: tool === 'search_course' ? args.query : null, eventId: id, courseVersion: 1, client: index % 3 ? 'Claude' : 'ChatGPT', demo: true });
    rpc.push({ id, at, accountId: student.id, studentId: student.id, role: 'student', courseId: course.id,
      courseVersion: 1, templateVersion: 1, pedagogyVersion: 1, method: 'tools/call', tool,
      cardId: ['get_card', 'search_course'].includes(tool) ? lesson : null,
      arguments: args, client: index % 3 ? 'Claude' : 'ChatGPT', status: 200, durationMs: 120 + index * 17, demo: true });
    if (tool === 'save_reflection') reflections.push({ id: randomUUID(), at, studentId: student.id, courseId: course.id,
      statement: 'I can set up the problem, but I want more practice checking the result.',
      topics: [lesson], misconceptions: day > 6 && index % 2 ? ['misc:m15-adiabatic-implies-isentropic'] : [],
      classificationStatus: 'demo', demo: true });
  }
}
for (const [file, rows] of [['usage.jsonl', usage], ['rpc-events.jsonl', rpc], ['events.jsonl', reflections]])
  writeFileSync(join(target, file), rows.map(row => JSON.stringify(row)).join('\n') + '\n', { mode: 0o600 });
console.log(target);
