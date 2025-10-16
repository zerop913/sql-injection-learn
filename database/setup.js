const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

const pool = new Pool({
  connectionString:
    "postgresql://your_username:your_password@your_host:your_port/your_database",
  ssl: {
    rejectUnauthorized: false,
  },
});

async function initDatabase() {
  try {
    console.log("Инициализация базы данных...");

    const sqlScript = fs.readFileSync(path.join(__dirname, "init.sql"), "utf8");

    await pool.query(sqlScript);

    console.log("База данных успешно инициализирована!");
    console.log("Тестовые данные:");
    console.log("Администратор: admin@cinema.ru / admin123");
    console.log("Пользователь 1: ivan@test.ru / test123");
    console.log("Пользователь 2: maria@test.ru / test123");
  } catch (error) {
    console.error("Ошибка инициализации базы данных:", error);
  } finally {
    await pool.end();
  }
}

initDatabase();
