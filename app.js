const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();

// Настройка шаблонизатора EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Чтобы сервер понимал данные из форм
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.locals.version = '0.0.4';
  next();
});

app.get('/error', (req, res) => {
  res.render('error', {
    message: 'Пример отказа: название блюда не может быть пустым. Заказ не создан.'
  });
});

// Подключение к PostgreSQL через переменную окружения из docker-compose.yml
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Создание таблиц при первом запуске
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      dish TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      address TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      status TEXT NOT NULL DEFAULT 'new',
      customer_id INTEGER NOT NULL REFERENCES customers(id)
    );
  `);
}

// 1. Главная страница
app.get('/', (req, res) => {
  res.render('index');
});

// 2. Форма создания заказа (GET)
app.get('/orders/new', (req, res) => {
  res.render('new');
});

// 2. Обработка формы создания заказа (POST)
app.post('/orders', async (req, res, next) => {
  const { dish, quantity, address, name, phone } = req.body;

  // Ошибочный сценарий: пустое название блюда
  if (!dish || dish.trim() === '') {
    return res.render('error', {
      message: 'Название блюда не может быть пустым. Заказ не создан.'
    });
  }

  const qty = parseInt(quantity, 10) || 1;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const customerResult = await client.query(
      'INSERT INTO customers (name, phone) VALUES ($1, $2) RETURNING id',
      [name || 'Без имени', phone || 'Не указан']
    );

    await client.query(
      `INSERT INTO orders (dish, quantity, address, customer_id)
       VALUES ($1, $2, $3, $4)`,
      [
        dish.trim(),
        qty,
        address || 'Самовывоз',
        customerResult.rows[0].id
      ]
    );

    await client.query('COMMIT');
    res.redirect('/orders');
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// 3. Просмотр списка заказов (GET)
app.get('/orders', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id,
        o.dish,
        o.quantity,
        o.address,
        o.created_at,
        o.status,
        c.name AS customer_name,
        c.phone AS customer_phone
      FROM orders o
      JOIN customers c ON c.id = o.customer_id
      ORDER BY o.id DESC
    `);

    res.render('list', { orders: result.rows });
  } catch (err) {
    next(err);
  }
});

// Страница ошибки БД
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', {
    message: 'Ошибка базы данных. Заказ не создан.'
  });
});

// Запуск сервера после создания таблиц
const PORT = process.env.PORT || 8081;

initDb()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('DB init error:', err);
    process.exit(1);
  });