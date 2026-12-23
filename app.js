const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.locals.version = '0.0.5';
  next();
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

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

    CREATE TABLE IF NOT EXISTS order_events (
      id SERIAL PRIMARY KEY,
      event_type TEXT NOT NULL DEFAULT 'order_created',
      order_id INTEGER NOT NULL REFERENCES orders(id),
      dish TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

// Главная
app.get('/', (req, res) => {
  res.render('index');
});

// Форма создания
app.get('/orders/new', (req, res) => {
  res.render('new');
});

// Обработка формы создания заказа + запись события
app.post('/orders', async (req, res, next) => {
  const { dish, quantity, address, name, phone } = req.body;

  if (!dish || dish.trim() === '') {
    return res.render('error', {
      message: 'Название блюда не может быть пустым. Заказ не создан.'
    });
  }

  const qty = parseInt(quantity, 10) || 1;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const customerName = name || 'Без имени';

    const customerResult = await client.query(
      'INSERT INTO customers (name, phone) VALUES ($1, $2) RETURNING id',
      [customerName, phone || 'Не указан']
    );

    const orderResult = await client.query(
      `INSERT INTO orders (dish, quantity, address, customer_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [
        dish.trim(),
        qty,
        address || 'Самовывоз',
        customerResult.rows[0].id
      ]
    );

    const orderId = orderResult.rows[0].id;
    const message = `Создан заказ №${orderId}: «${dish.trim()}» (${qty} шт.) для клиента ${customerName}`;

    await client.query(
      `INSERT INTO order_events (event_type, order_id, dish, customer_name, message)
       VALUES ('order_created', $1, $2, $3, $4)`,
      [orderId, dish.trim(), customerName, message]
    );

    await client.query('COMMIT');
    res.redirect('/events');
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Список заказов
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

// Новый экран ЛР5: уведомления о событиях
app.get('/events', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT id, event_type, order_id, dish, customer_name, message, status, created_at
      FROM order_events
      ORDER BY id DESC
    `);
    res.render('events', { events: result.rows });
  } catch (err) {
    next(err);
  }
});

// Страница /error
app.get('/error', (req, res) => {
  res.render('error', {
    message: 'Пример отказа: название блюда не может быть пустым. Заказ не создан.'
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', {
    message: 'Ошибка базы данных. Заказ не создан.'
  });
});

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