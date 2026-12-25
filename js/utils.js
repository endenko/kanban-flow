// KanbanFlow — pure helper functions (ES modules, testable with node --test)
export const STORAGE_KEY = 'kanbanflow:tasks:v1';

export const PRIORITIES = ['low', 'medium', 'high'];

export function priorityWeight(p) {
  return p === 'high' ? 3 : p === 'medium' ? 2 : 1;
}

export function priorityLabel(p) {
  return p === 'high' ? 'Cao 🔥' : p === 'medium' ? 'TB ⚡' : 'Thấp 🌿';
}

export function isOverdue(dateStr, today = new Date()) {
  if (!dateStr) return false;
  const due = new Date(dateStr + 'T23:59:59');
  const now = new Date(today);
  now.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < now;
}

export function isDueToday(dateStr, today = new Date()) {
  if (!dateStr) return false;
  const due = new Date(dateStr + 'T00:00:00');
  const now = new Date(today);
  now.setHours(0, 0, 0, 0);
  return due.getTime() === now.getTime();
}

export function isDueSoon(dateStr, today = new Date(), days = 2) {
  if (!dateStr) return false;
  const due = new Date(dateStr + 'T00:00:00');
  const now = new Date(today);
  now.setHours(0, 0, 0, 0);
  const diff = Math.round((due - now) / 86400000);
  return diff >= 0 && diff <= days;
}

export function nextId(tasks) {
  return tasks.reduce((m, t) => Math.max(m, t.id || 0), 0) + 1;
}

export function computeStats(tasks, today = new Date()) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'done').length;
  const inProgress = tasks.filter((t) => t.status === 'doing').length;
  const todo = tasks.filter((t) => t.status === 'todo').length;
  const overdue = tasks.filter((t) => t.status !== 'done' && isOverdue(t.date, today)).length;
  const progress = total ? Math.round((done / total) * 100) : 0;
  return { total, done, inProgress, todo, overdue, progress };
}

export function filterTasks(tasks, { query = '', priority = 'all', status = 'all' } = {}) {
  const q = query.trim().toLowerCase();
  return tasks.filter((t) => {
    if (status !== 'all' && t.status !== status) return false;
    if (priority !== 'all' && t.priority !== priority) return false;
    if (!q) return true;
    return (t.title + ' ' + (t.desc || '')).toLowerCase().includes(q);
  });
}

export function sortTasks(tasks) {
  // priority desc, then due date asc, then created desc
  return [...tasks].sort((a, b) => {
    const w = priorityWeight(b.priority) - priorityWeight(a.priority);
    if (w) return w;
    const aD = a.date ? new Date(a.date) : Infinity;
    const bD = b.date ? new Date(b.date) : Infinity;
    if (aD !== bD) return aD - bD;
    return (b.created || 0) - (a.created || 0);
  });
}

export function validateTask(t) {
  const errors = [];
  if (!t || typeof t !== 'object') return ['Task phải là object'];
  if (!t.title || !String(t.title).trim()) errors.push('Tiêu đề là bắt buộc');
  if (t.title && String(t.title).length > 140) errors.push('Tiêu đề quá dài (tối đa 140 ký tự)');
  if (t.priority && !PRIORITIES.includes(t.priority)) errors.push('Ưu tiên không hợp lệ');
  if (t.date && isNaN(new Date(t.date).getTime())) errors.push('Ngày không hợp lệ');
  if (t.status && !['todo', 'doing', 'done'].includes(t.status)) errors.push('Trạng thái không hợp lệ');
  return errors;
}

export function taskToCsv(tasks) {
  const esc = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const header = ['id', 'title', 'desc', 'priority', 'status', 'date'];
  const rows = tasks.map((t) => [t.id, t.title, t.desc || '', t.priority, t.status, t.date || ''].map(esc).join(','));
  return [header.join(','), ...rows].join('\n');
}

export function exportBackup(tasks) {
  return JSON.stringify(
    { version: 1, exportedAt: new Date().toISOString(), tasks },
    null,
    2
  );
}

export function importBackup(json) {
  const parsed = JSON.parse(json);
  if (!parsed || !Array.isArray(parsed.tasks)) throw new Error('Định dạng backup không hợp lệ');
  const valid = [];
  for (const t of parsed.tasks) {
    if (!t || typeof t !== 'object') continue;
    valid.push({
      id: Number.isInteger(t.id) ? t.id : Date.now() + Math.floor(Math.random() * 10000),
      title: String(t.title || '').slice(0, 140) || '(không tiêu đề)',
      desc: String(t.desc || '').slice(0, 500),
      priority: PRIORITIES.includes(t.priority) ? t.priority : 'medium',
      status: ['todo', 'doing', 'done'].includes(t.status) ? t.status : 'todo',
      date: t.date && !isNaN(new Date(t.date).getTime()) ? t.date : '',
      created: Number.isFinite(t.created) ? t.created : Date.now(),
    });
  }
  return valid;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function formatDate(dateStr) {
  if (!dateStr) return 'Không hạn';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
