const express = require('express');
const path = require('path');
const { Pool } = require('pg');
const knex = require('knex')(require('./knexfile'));

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.locals.version = '0.0.7';
  next();
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Главная со статистикой
app.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COALESCE(SUM(quantity), 0) FROM orders) AS items,
        (SELECT COUNT(*) FROM order_events) AS events,
        (SELECT COUNT(*) FROM customers) AS customers
    `);

    const row = result.rows[0];
    const stats = {
      orders: Number(row.orders),
      items: Number(row.items),
      events: Number(row.events),
      customers: Number(row.customers)
    };

    res.render('index', { stats });
  } catch (err) {
    next(err);
  }
});

// Форма создания
app.get('/orders/new', (req, res) => {
  res.render('new');
});

// Создание заказа + событие
app.post('/orders', async (req, res, next) => {
  const { dish, quantity, address, name, phone, comment } = req.body;

  if (!dish || dish.trim() === '') {
    return res.render('error', {
      message: 'Название блюда не может быть пустым. Заказ не создан.'
    });
  }

  const qty = parseInt(quantity, 10) || 1;
  const cleanComment = comment && comment.trim() !== '' ? comment.trim() : null;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const customerName = name || 'Без имени';

    const customerResult = await client.query(
      'INSERT INTO customers (name, phone) VALUES ($1, $2) RETURNING id',
      [customerName, phone || 'Не указан']
    );

    const orderResult = await client.query(
      `INSERT INTO orders (dish, quantity, address, customer_id, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [
        dish.trim(),
        qty,
        address || 'Самовывоз',
        customerResult.rows[0].id,
        cleanComment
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
    res.redirect('/orders');
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Список заказов + поиск
app.get('/orders', async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();

    let result;
    if (q) {
      const pattern = `%${q}%`;
      result = await pool.query(
        `SELECT
          o.id,
          o.dish,
          o.quantity,
          o.address,
          o.comment,
          o.created_at,
          o.status,
          c.name AS customer_name,
          c.phone AS customer_phone
        FROM orders o
        JOIN customers c ON c.id = o.customer_id
        WHERE o.dish ILIKE $1 OR c.name ILIKE $1
        ORDER BY o.id DESC`,
        [pattern]
      );
    } else {
      result = await pool.query(`
        SELECT
          o.id,
          o.dish,
          o.quantity,
          o.address,
          o.comment,
          o.created_at,
          o.status,
          c.name AS customer_name,
          c.phone AS customer_phone
        FROM orders o
        JOIN customers c ON c.id = o.customer_id
        ORDER BY o.id DESC
      `);
    }

    res.render('list', { orders: result.rows, query: q });
  } catch (err) {
    next(err);
  }
});

// Уведомления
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

// Ошибка-пример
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

knex.migrate.latest()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Migration error:', err);
    process.exit(1);
  });