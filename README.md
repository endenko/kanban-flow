# 🗂️ KanbanFlow

> Ứng dụng Kanban kéo-thả cho quản lý công việc, **không cần backend**. Lưu dữ liệu trên trình duyệt (localStorage), xuất/nhập backup JSON + CSV, có CI và trang demo trên GitHub Pages.

[![CI](https://github.com/YOUR-USER/kanban-flow/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR-USER/kanban-flow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

## ✨ Tính năng
- **3 cột** Cần làm / Đang làm / Hoàn thành — kéo thả mượt với drop indicator, `drag & drop` + `draggable`
- **CRUD công việc**: thêm, sửa, xóa, ưu tiên (Cao/TB/Thấp), hạn chót
- **Thống kê thời gian thực**: tổng, đang làm, xong, trễ hạn, % tiến độ
- **Tìm kiếm + lọc ưu tiên**, phím tắt `/` để tìm kiếm
- **Dark/Light theme** lưu localStorage
- **Backup/Restore JSON** — tải backup xuống, nhập lại sau này
- **Xuất CSV** toàn bộ task
- **Unit test** 13 case bằng `node:test` (không cần cài dependency)
- **Responsive** mobile + có aria/focus cho keyboard

## 🚀 Chạy nhanh
```bash
# không cần build — mở trực tiếp
open index.html

# hoặc serve tĩnh
python3 -m http.server 8080
# → http://localhost:8080

# hoặc (nếu có Node)
npx serve .
```

## 🧪 Test
```bash
npm test    # node --test tests/
```

## 🛫 Deploy (GitHub Pages)
1. Repo đã bật Pages → tab **Settings → Pages → Source: GitHub Actions**
2. Workflow `.github/workflows/deploy.yml` tự build & deploy khi push lên `main`
3. Trang live: `https://YOUR-USER.github.io/kanban-flow/`

## 📁 Cấu trúc
```
kanban-flow/
├── index.html          # Entry & layout
├── css/styles.css      # Dark/light theme + responsive
├── js/utils.js         # Logic thuần: sort, filter, validate, backup (testable)
├── js/app.js           # UI wiring: render, DnD, modal, import/export
├── tests/utils.test.js # 13 unit test (node:test)
├── .github/workflows/  # CI (test) + deploy (Pages)
├── package.json
├── LICENSE
└── README.md
```

## 🛠️ Công nghệ
Vanilla JS (ES Modules) • CSS Grid • localStorage • `node:test`. Không cần backend, không framework, 0 runtime dependency.

## 📄 License
MIT — xem [LICENSE](./LICENSE).
