import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  priorityWeight, isOverdue, isDueToday, isDueSoon, nextId, computeStats,
  filterTasks, sortTasks, validateTask, taskToCsv, exportBackup, importBackup,
  escapeHtml, formatDate,
} from '../js/utils.js';

test('priorityWeight: high > medium > low', () => {
  assert.ok(priorityWeight('high') > priorityWeight('medium'));
  assert.ok(priorityWeight('medium') > priorityWeight('low'));
  assert.equal(priorityWeight('high'), 3);
});

test('isOverdue: past date is overdue, future is not', () => {
  const today = new Date('2026-12-12T12:00:00');
  assert.equal(isOverdue('2026-12-11', today), true);
  assert.equal(isOverdue('2026-12-13', today), false);
  assert.equal(isOverdue('', today), false);
});

test('isDueToday / isDueSoon', () => {
  const today = new Date('2026-12-12T12:00:00');
  assert.equal(isDueToday('2026-12-12', today), true);
  assert.equal(isDueToday('2026-12-13', today), false);
  assert.equal(isDueSoon('2026-12-13', today, 2), true);
  assert.equal(isDueSoon('2026-12-20', today, 2), false);
});

test('nextId: returns max+1', () => {
  assert.equal(nextId([{ id: 5 }, { id: 9 }]), 10);
  assert.equal(nextId([]), 1);
});

test('computeStats: counts and progress', () => {
  const today = new Date('2026-12-12T12:00:00');
  const tasks = [
    { status: 'done', date: '2026-12-01' },
    { status: 'doing', date: '2026-12-20' },
    { status: 'todo', date: '2026-12-01' },
  ];
  const s = computeStats(tasks, today);
  assert.equal(s.total, 3);
  assert.equal(s.done, 1);
  assert.equal(s.overdue, 1); // todo + past date (doing has future date)
  assert.equal(s.progress, 33);
});

test('computeStats: progressive overdue with overdue in {doing,todo}', () => {
  const today = new Date('2026-12-25T12:00:00');
  const tasks = [
    { status: 'doing', date: '2026-12-20' },
    { status: 'todo', date: '2026-12-01' },
    { status: 'done', date: '2026-12-01' },
  ];
  const s = computeStats(tasks, today);
  assert.equal(s.overdue, 2); // doing + todo both past (done excluded)
});

test('filterTasks: query and priority', () => {
  const tasks = [
    { title: 'Deploy app', desc: '', priority: 'high', status: 'todo' },
    { title: 'Write tests', desc: '', priority: 'low', status: 'done' },
  ];
  assert.equal(filterTasks(tasks, { query: 'deploy' }).length, 1);
  assert.equal(filterTasks(tasks, { priority: 'low' }).length, 1);
  assert.equal(filterTasks(tasks, { status: 'done' }).length, 1);
});

test('sortTasks: priority desc, then date asc', () => {
  const a = { title: 'A', priority: 'low', date: '2026-12-01', created: 1 };
  const b = { title: 'B', priority: 'high', date: '2026-12-30', created: 2 };
  const c = { title: 'C', priority: 'high', date: '2026-12-05', created: 3 };
  const sorted = sortTasks([a, b, c]);
  assert.deepEqual(sorted.map((x) => x.title), ['C', 'B', 'A']);
});

test('validateTask: rejects empty title, bad priority, bad date', () => {
  assert.ok(validateTask({ title: '' }).length > 0);
  assert.ok(validateTask({ title: 'OK', priority: 'extreme' }).length > 0);
  assert.ok(validateTask({ title: 'OK', date: 'not-a-date' }).length > 0);
  assert.equal(validateTask({ title: 'OK', priority: 'high', status: 'todo', date: '2026-12-20' }).length, 0);
});

test('taskToCsv: escapes quotes and commas', () => {
  const csv = taskToCsv([{ id: 1, title: 'a,"b"', desc: '', priority: 'low', status: 'todo', date: '2026-12-20' }]);
  assert.ok(csv.includes('"a,""b"""'));
});

test('exportBackup → importBackup roundtrip', () => {
  const tasks = [
    { id: 1, title: 'A', desc: '', priority: 'high', status: 'todo', date: '2026-12-20', created: 100 },
    { id: 2, title: 'B', desc: '', priority: 'medium', status: 'doing', date: '', created: 200 },
  ];
  const restored = importBackup(exportBackup(tasks));
  assert.equal(restored.length, 2);
  assert.equal(restored[0].title, 'A');
  assert.equal(restored[1].priority, 'medium');
});

test('escapeHtml: escapes dangerous chars', () => {
  assert.equal(escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
});

test('formatDate: blank → no limit', () => {
  assert.equal(formatDate(''), 'Không hạn');
  assert.match(formatDate('2026-12-20'), /20\/12\/2026/);
});

test('importBackup: throws on invalid data', () => {
  assert.throws(() => importBackup('{"nope":true}'));
  assert.throws(() => importBackup('not json'));
});
