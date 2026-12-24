exports.up = async function (knex) {
  await knex.schema.raw(`
    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL
    );
  `);

  await knex.schema.raw(`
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

  await knex.schema.raw(`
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
};

exports.down = async function (knex) {
  await knex.schema.raw('DROP TABLE IF EXISTS order_events;');
  await knex.schema.raw('DROP TABLE IF EXISTS orders;');
  await knex.schema.raw('DROP TABLE IF EXISTS customers;');
};