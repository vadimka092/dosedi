# Сервис доставки еды (Food Delivery Service)

Веб-приложение для приёма заказов на доставку еды, просмотра списка заказов и уведомлений о событиях.

Текущая версия: **0.0.6**.

## Реализованные функции

1. **Создание заказа** (`/orders/new` + `POST /orders`) — название блюда, количество, адрес, имя и телефон клиента, необязательный комментарий. Данные сохраняются в PostgreSQL.
2. **Список заказов** (`/orders`) — таблица всех заказов с клиентом, комментарием, статусом и датой.
3. **Уведомления о событиях** (`/events`) — сообщение о создании заказа, запись в таблице `order_events`.
4. **Сценарий отказа** (`/error`) — при пустом названии блюда выводится страница отказа, запись не создаётся.

## Технологии

- Node.js 20.11.1
- Express 4.18.2, EJS 3.1.9
- PostgreSQL 16, драйвер `pg` 8.13.0
- Knex 3.1.0 — миграции базы данных
- Bootstrap 5.3.3 (локальные файлы в `public/css`)
- Docker Compose — приложение, база, сервисы `backup` и `restore`

## Миграции и резервная копия

Структура базы создаётся и обновляется миграциями Knex при запуске приложения (`knex.migrate.latest`):

- `migrations/001_initial.js` — таблицы `customers`, `orders`, `order_events`;
- `migrations/002_order_comment.js` — добавление поля `comment` в `orders`.

Резервная копия: `docker compose run --rm backup` → файл `backup/app.sql`.
Восстановление: `docker compose run --rm restore`.

## Запуск

Репозиторий: https://github.com/vadimka092/dosedi
Ветка: lab6
Pull Request: https://github.com/vadimka092/dosedi/pull/4
Образ: vadimka092/fooddelivery-app:0.0.6

```bash
git clone -b lab5 https://github.com/vadimka092/dosedi
cd dosedi
docker compose up -d
git checkout lab6
docker compose up -d
docker compose run --rm backup
docker compose down -v
docker compose up -d db
docker compose run --rm restore
docker compose up -d