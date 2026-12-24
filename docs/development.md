# Разработка

## Стек

Node.js 20.11.1, Express 4.18.2, EJS 3.1.9, PostgreSQL 16, `pg` 8.13.0, Knex 3.1.0, Bootstrap 5.3.3.

## Структура папок

    app.js
    knexfile.js
    package.json
    docker-compose.yml
    Dockerfile
    migrations/
    views/
    public/css/
    docs/

## Сборка образа

    docker build --no-cache --platform linux/amd64 -t vadimka092/fooddelivery-app:0.0.7 .
    docker push vadimka092/fooddelivery-app:0.0.7

## Локальный запуск для разработки

    npm install
    npm start

## Правила веток, коммитов и Pull Request

- ветка на лабораторную: `lab7`;
- осмысленные сообщения коммитов;
- Pull Request в `main`, после слияния ветку `lab7` не удалять;
- теги образов прошлых версий (`0.0.1`–`0.0.6`) не перезаписывать;
- применённые миграции не редактировать, только добавлять новые.