const express = require("express");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const router = express.Router();
const db = require("../config/database");

router.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "../views", "login.html"));
});

router.get("/register", (req, res) => {
  res.sendFile(path.join(__dirname, "../views", "register.html"));
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const query = `SELECT * FROM users WHERE email = '${email}' AND password = '${password}'`;

  try {
    const result = await db.query(query);

    if (result.rows.length > 0) {
      const user = result.rows[0];

      req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      };

      if (user.role === "admin") {
        res.json({ success: true, redirect: "/admin/dashboard" });
      } else {
        res.json({ success: true, redirect: "/" });
      }
    } else {
      res.status(400).json({ error: "Неверный email или пароль" });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка входа" });
  }
});

router.post("/register", async (req, res) => {
  const { name, email, password, phone } = req.body;

  try {
    const userId = uuidv4();

    const checkQuery = `SELECT id FROM users WHERE email = '${email}'`;
    const existingUser = await db.query(checkQuery);

    if (existingUser.rows.length > 0) {
      return res
        .status(400)
        .json({ error: "Пользователь с таким email уже существует" });
    }

    const insertQuery = `INSERT INTO users (id, name, email, password, phone, role) VALUES ('${userId}', '${name}', '${email}', '${password}', '${phone}', 'user')`;

    await db.query(insertQuery);

    req.session.user = {
      id: userId,
      name: name,
      email: email,
      role: "user",
    };

    res.json({ success: true, redirect: "/" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка регистрации" });
  }
});

router.get("/check", (req, res) => {
  res.json({ user: req.session.user || null });
});

router.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/");
});

router.get("/profile", (req, res) => {
  if (!req.session.user) {
    return res.redirect("/auth/login");
  }

  const userId = req.session.user.id;
  const query = `SELECT * FROM bookings b JOIN movies m ON b.movie_id = m.id JOIN showtimes s ON b.showtime_id = s.id WHERE b.user_id = '${userId}' ORDER BY b.created_at DESC`;

  db.query(query)
    .then((result) => {
      res.render("auth/profile", {
        user: req.session.user,
        bookings: result.rows,
      });
    })
    .catch((error) => {
      console.error(error);
      res.render("auth/profile", {
        user: req.session.user,
        bookings: [],
      });
    });
});

router.post("/update-profile", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    const { name, email, password } = req.body;
    const userId = req.session.user.id;

    if (!name || !email) {
      return res.status(400).json({ error: "Имя и email обязательны" });
    }

    const checkQuery = `SELECT id FROM users WHERE email = '${email}' AND id != '${userId}'`;
    const existingUser = await db.query(checkQuery);

    if (existingUser.rows.length > 0) {
      return res
        .status(400)
        .json({ error: "Пользователь с таким email уже существует" });
    }

    let updateQuery;
    if (password) {
      updateQuery = `UPDATE users SET name = '${name}', email = '${email}', password = '${password}' WHERE id = '${userId}'`;
    } else {
      updateQuery = `UPDATE users SET name = '${name}', email = '${email}' WHERE id = '${userId}'`;
    }

    await db.query(updateQuery);

    req.session.user.name = name;
    req.session.user.email = email;

    res.json({
      success: true,
      user: req.session.user,
      message: "Профиль обновлен",
    });
  } catch (error) {
    console.error("Ошибка обновления профиля:", error);
    res.status(500).json({ error: "Ошибка обновления профиля" });
  }
});

module.exports = router;
