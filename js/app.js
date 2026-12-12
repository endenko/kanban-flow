import {
  STORAGE_KEY, priorityWeight, priorityLabel, isOverdue, isDueToday, isDueSoon,
  nextId, computeStats, filterTasks, sortTasks, validateTask, taskToCsv,
  exportBackup, importBackup, escapeHtml, formatDate,
} from './utils.js';

const THEME_KEY = 'kanbanflow:theme';

const DEFAULT_TASKS = [
  { id: 1, title: 'Hoàn thiện UI cho bảng Kanban', desc: 'Thiết kế card, cột kéo thả, responsive mobile', priority: 'high', status: 'doing', date: '2026-12-18', created: Date.now() - 86400000 },
  { id: 2, title: 'Viết unit test cho KanbanFlow', desc: 'node:test cho hàm utils (sắp xếp, lọc, overdue)', priority: 'medium', status: 'todo', date: '2026-12-16', created: Date.now() - 86400000 * 2 },
  { id: 3, title: 'Deploy lên GitHub Pages', desc: 'Tạo workflow .github/workflows/deploy.yml cho web app', priority: 'medium', status: 'todo', date: '2026-12-20', created: Date.now() - 86400000 * 3 },
  { id: 4, title: 'Xác minh tính năng 5 sản phẩm', desc: 'Kiểm tra KanbanFlow, FocusTimer, WeatherNow, ExpenseCLI, NotebookMD', priority: 'low', status: 'done', date: '2026-12-11', created: Date.now() - 86400000 * 5 },
  { id: 5, title: 'Thêm chế độ dark/light', desc: 'Đổi theme lưu localStorage', priority: 'medium', status: 'todo', date: '2026-12-15', created: Date.now() - 86400000 * 4 },
];

let tasks = load();
let editId = null;
let draggingId = null;
let query = '';
let priority = 'all';

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_TASKS];
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.tasks)) return [...DEFAULT_TASKS];
    return parsed.tasks;
  } catch {
    return [...DEFAULT_TASKS];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, tasks }));
}

function applyTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  document.body.dataset.theme = saved;
  document.documentElement.dataset.theme = saved;
  document.getElementById('themeBtn').textContent = saved === 'dark' ? '🌙' : '☀️';
}

window.toggleTheme = function () {
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  document.body.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  document.getElementById('themeBtn').textContent = next === 'dark' ? '🌙' : '☀️';
};

function renderStats() {
  const s = computeStats(tasks);
  document.getElementById('stTotal').textContent = s.total;
  document.getElementById('stTodo').textContent = s.todo;
  document.getElementById('stDoing').textContent = s.inProgress;
  document.getElementById('stDone').textContent = s.done;
  document.getElementById('stProgress').textContent = s.progress + '%';
  document.getElementById('stOverdue').textContent = s.overdue + ' trễ hạn';
}

function renderBoard() {
  const visible = filterTasks(tasks, { query, priority });
  ['todo', 'doing', 'done'].forEach((col) => {
    const list = sortTasks(visible.filter((t) => t.status === col));
    document.getElementById('cnt-' + col).textContent = list.length;
    const container = document.getElementById('col-' + col);
    container.innerHTML = '';
    if (!list.length) {
      container.innerHTML = `<div class="empty">Chưa có việc nào.<br>Kéo thả hoặc bấm <b>＋ Thêm việc</b></div>`;
      return;
    }
    list.forEach((t) => container.appendChild(renderCard(t)));
  });
  renderStats();
}

function renderCard(t) {
  const div = document.createElement('div');
  div.className = 'card';
  div.draggable = true;
  div.tabIndex = 0;
  div.dataset.id = t.id;
  div.setAttribute('role', 'listitem');
  div.setAttribute('aria-label', `${t.title} — ${priorityLabel(t.priority)}`);

  const overdue = t.status !== 'done' && isOverdue(t.date);
  const dueToday = isDueToday(t.date);
  const dueSoon = t.status !== 'done' && isDueSoon(t.date, new Date(), 2);

  let dueTag = '';
  if (t.date) {
    const cls = overdue ? 'due-over' : dueToday ? 'due-today' : dueSoon ? 'due-today' : 'due';
    const label = overdue ? '⚠️ Trễ' : dueToday ? '📅 Hôm nay' : formatDate(t.date);
    dueTag = `<span class="tag ${cls}">${label}</span>`;
  }

  div.innerHTML = `
    <div class="card-title">${escapeHtml(t.title)}</div>
    ${t.desc ? `<div class="card-desc">${escapeHtml(t.desc)}</div>` : ''}
    <div class="card-meta">
      <span class="tag p-${t.priority}">${priorityLabel(t.priority)}</span>
      ${dueTag}
      <span class="card-actions">
        <button data-act="edit" title="Sửa" aria-label="Sửa ${escapeHtml(t.title)}">✏️</button>
        <button data-act="del" title="Xóa" aria-label="Xóa ${escapeHtml(t.title)}">🗑️</button>
      </span>
    </div>`;
  div.querySelector('[data-act="edit"]').addEventListener('click', (e) => { e.stopPropagation(); openModal(t.id); });
  div.querySelector('[data-act="del"]').addEventListener('click', (e) => { e.stopPropagation(); deleteTask(t.id); });

  div.addEventListener('dragstart', (e) => {
    draggingId = t.id;
    div.classList.add('dragging');
    e.dataTransfer.setData('text/plain', String(t.id));
    e.dataTransfer.effectAllowed = 'move';
  });
  div.addEventListener('dragend', () => { div.classList.remove('dragging'); draggingId = null; });
  div.addEventListener('click', () => openModal(t.id));
  return div;
}

function openModal(id = null) {
  editId = id;
  const title = document.getElementById('modalTitle');
  const form = document.getElementById('taskForm');
  form.reset();
  document.getElementById('formError').textContent = '';
  if (id) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    title.textContent = 'Chỉnh sửa công việc';
    document.getElementById('fTitle').value = t.title;
    document.getElementById('fDesc').value = t.desc || '';
    document.getElementById('fPriority').value = t.priority;
    document.getElementById('fDate').value = t.date || '';
    document.getElementById('fStatus').value = t.status;
  } else {
    title.textContent = 'Thêm công việc mới';
    document.getElementById('fStatus').value = 'todo';
    document.getElementById('fPriority').value = 'medium';
  }
  document.getElementById('modal').classList.add('open');
  setTimeout(() => document.getElementById('fTitle').focus(), 60);
}

window.openModal = openModal;

window.closeModal = function () {
  document.getElementById('modal').classList.remove('open');
  editId = null;
};

function saveTask(e) {
  e.preventDefault();
  const title = document.getElementById('fTitle').value.trim();
  const desc = document.getElementById('fDesc').value.trim();
  const priority = document.getElementById('fPriority').value;
  const status = document.getElementById('fStatus').value;
  const date = document.getElementById('fDate').value;
  const data = { id: editId ?? nextId(tasks), title, desc, priority, status, date, created: Date.now() };
  const errors = validateTask(data);
  if (errors.length) {
    document.getElementById('formError').textContent = errors.join(' • ');
    return;
  }
  if (editId) {
    tasks = tasks.map((t) => (t.id === editId ? { ...t, title, desc, priority, status, date, created: t.created } : t));
    toast('Đã lưu thay đổi');
  } else {
    tasks.unshift(data);
    toast('Đã thêm công việc');
  }
  save(); renderBoard(); window.closeModal();
}

function deleteTask(id) {
  const t = tasks.find((x) => x.id === id);
  if (!t) return;
  if (!confirm(`Xóa "${t.title}"?`)) return;
  tasks = tasks.filter((x) => x.id !== id);
  save(); renderBoard();
  toast('Đã xóa công việc');
}

// Drag & drop
document.querySelectorAll('.cards').forEach((col) => {
  col.addEventListener('dragover', (e) => {
    e.preventDefault();
    col.classList.add('over');
  });
  col.addEventListener('dragleave', () => col.classList.remove('over'));
  col.addEventListener('drop', (e) => {
    e.preventDefault();
    col.classList.remove('over');
    const id = Number(e.dataTransfer.getData('text/plain')) || draggingId;
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    const nextStatus = col.dataset.col;
    if (t.status !== nextStatus) {
      t.status = nextStatus;
      save(); renderBoard();
      toast(`Đã chuyển sang "${nextStatus === 'done' ? 'Hoàn thành' : nextStatus === 'doing' ? 'Đang làm' : 'Cần làm'}"`);
    }
  });
});
// add drop indicator via dragover on .column (better hit area)
document.querySelectorAll('.column').forEach((col) => {
  col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('over'); });
  col.addEventListener('dragleave', (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('over'); });
  col.addEventListener('drop', (e) => { e.preventDefault(); col.classList.remove('over'); });
});

// Events
document.getElementById('taskForm').addEventListener('submit', saveTask);
document.getElementById('search').addEventListener('input', (e) => { query = e.target.value; renderBoard(); });
document.getElementById('priorityFilter').addEventListener('change', (e) => { priority = e.target.value; renderBoard(); });

// Search shortcut
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
    e.preventDefault();
    document.getElementById('search').focus();
  }
  if (e.key === 'Escape') window.closeModal();
});

// Backup / Restore
window.exportJson = function () {
  const blob = new Blob([exportBackup(tasks)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kanbanflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Đã xuất backup JSON');
};

function downloadCsv() {
  const blob = new Blob([taskToCsv(tasks)], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `kanbanflow-tasks-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  URL.revokeObjectURL(url);
  toast('Đã xuất CSV');
}
window.downloadCsv = downloadCsv;

document.getElementById('importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const json = await file.text();
    const imported = importBackup(json);
    if (!imported.length) throw new Error('Backup rỗng');
    const existing = new Set(tasks.map((t) => t.id));
    imported.forEach((t) => { if (existing.has(t.id)) t.id = nextId(tasks); });
    tasks = [...imported, ...tasks];
    save(); renderBoard();
    toast(`Đã nhập ${imported.length} công việc`);
  } catch (err) {
    toast('Lỗi nhập: ' + err.message);
  } finally {
    e.target.value = '';
  }
});

// Init
applyTheme();
renderBoard();
