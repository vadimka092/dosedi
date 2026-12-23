# Сервис доставки еды (Food Delivery Service)

Веб-приложение для автоматизации приема заказов и отслеживания доставки.

В рамках Лабораторной работы №5 реализованы три ключевые функции и уведомления:
1. Создать заказ (`/orders/new` + `POST /orders`) — данные проверяются и сохраняются в PostgreSQL.
2. Посмотреть заказы (`/orders`) — отображается таблица со всеми оформленными заказами.
3. Уведомления о событиях (`/events`) — показывается сообщение о создании заказа.
4. Ошибочный сценарий — при пустом названии блюда выводится страница отказа (`/error`), запись не создается.

## Запуск

Репозиторий: https://github.com/vadimka092/dosedi
Ветка: lab5
Pull Request: https://github.com/vadimka092/dosedi/pull/3
Образ: vadimka092/fooddelivery-app:0.0.5

```bash
git clone -b lab5 https://github.com/vadimka092/dosedi
cd dosedi
docker compose up -d