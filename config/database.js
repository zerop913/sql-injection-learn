const { Pool } = require("pg");

const pool = new Pool({
  connectionString:
    "postgresql://your_username:your_password@your_host:your_port/your_database",
  ssl: {
    rejectUnauthorized: false,
  },
});

module.exports = pool;
