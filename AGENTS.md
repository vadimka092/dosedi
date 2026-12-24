# Правила для ИИ-агентов

- Стек: Node.js 20.11.1, Express 4.18.2, EJS 3.1.9, PostgreSQL 16, `pg`, Knex 3.1.0, Bootstrap 5.3.3.
- Основные команды:
  - `npm install`
  - `npm start`
  - `docker compose up -d`
  - `docker build --platform linux/amd64 -t vadimka092/fooddelivery-app:<тег> .`
- Запрещено:
  - изменять уже применённые миграции (`migrations/001_initial.js`, `002_order_comment.js`);
  - перезаписывать теги образов предыдущих версий (`0.0.1`–`0.0.6`);
  - коммитить `node_modules/` и `backup/`.