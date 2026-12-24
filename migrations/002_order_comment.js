exports.up = async function (knex) {
  await knex.schema.raw(
    'ALTER TABLE orders ADD COLUMN IF NOT EXISTS comment TEXT;'
  );
};

exports.down = async function (knex) {
  await knex.schema.raw(
    'ALTER TABLE orders DROP COLUMN IF EXISTS comment;'
  );
};