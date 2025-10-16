const express = require("express");
const { v4: uuidv4 } = require("uuid");
const pool = require("../config/database");
const router = express.Router();

router.get("/api/showtime/:id", async (req, res) => {
  try {
    const showtimeId = req.params.id;

    const query = `
            SELECT s.id, s.show_date, s.show_time, s.hall, s.total_seats, m.price,
                   m.title, m.poster_url, m.duration, m.genre
            FROM showtimes s 
            JOIN movies m ON s.movie_id = m.id 
            WHERE s.id = '${showtimeId}'
        `;

    const result = await pool.query(query);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Сеанс не найден" });
    }

    const showtime = result.rows[0];

    const bookedSeatsQuery = `
            SELECT UNNEST(STRING_TO_ARRAY(seats, ','))::INTEGER as seat_number 
            FROM bookings 
            WHERE showtime_id = '${showtimeId}' AND status = 'confirmed'
        `;

    const bookedResult = await pool.query(bookedSeatsQuery);
    const bookedSeats = bookedResult.rows.map((row) => row.seat_number);

    res.json({
      showtime: showtime,
      bookedSeats: bookedSeats,
    });
  } catch (error) {
    console.error("Ошибка получения сеанса:", error);
    res.status(500).json({ error: "Внутренняя ошибка сервера" });
  }
});

router.post("/create", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    const { showtime_id, seats, total_price } = req.body;
    const user_id = req.session.user.id;
    const booking_id = uuidv4();

    if (!showtime_id || !seats || !total_price || seats.length === 0) {
      return res.status(400).json({ error: "Некорректные данные" });
    }

    const seatsStr = seats.join(",");
    const query = `
            INSERT INTO bookings (id, user_id, showtime_id, seats, total_price, status, created_at)
            VALUES ('${booking_id}', '${user_id}', '${showtime_id}', '${seatsStr}', ${total_price}, 'confirmed', NOW())
        `;

    await pool.query(query);

    res.json({
      success: true,
      booking_id: booking_id,
      message: "Билеты успешно забронированы",
    });
  } catch (error) {
    console.error("Ошибка создания бронирования:", error);

    if (error.message.includes("duplicate")) {
      res.status(409).json({ error: "Некоторые места уже заняты" });
    } else {
      res.status(500).json({ error: "Ошибка бронирования" });
    }
  }
});

router.get("/my", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    const userId = req.session.user.id;

    const query = `
            SELECT b.id, b.seats, b.total_price, b.status, b.created_at,
                   s.show_date, s.show_time, s.hall,
                   m.title, m.poster_url, m.genre
            FROM bookings b
            JOIN showtimes s ON b.showtime_id = s.id
            JOIN movies m ON s.movie_id = m.id
            WHERE b.user_id = '${userId}'
            ORDER BY b.created_at DESC
        `;

    const result = await pool.query(query);

    res.json({
      bookings: result.rows,
    });
  } catch (error) {
    console.error("Ошибка получения билетов:", error);
    res.status(500).json({ error: "Ошибка получения билетов" });
  }
});

router.get("/search", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    const { search, status, date } = req.query;
    const userId = req.session.user.id;

    let query = `
            SELECT b.id, b.seats, b.total_price, b.status, b.created_at,
                   s.show_date, s.show_time, s.hall,
                   m.title, m.poster_url, m.genre
            FROM bookings b
            JOIN showtimes s ON b.showtime_id = s.id
            JOIN movies m ON s.movie_id = m.id
            WHERE b.user_id = '${userId}'
        `;

    if (search) {
      query += ` AND m.title ILIKE '%${search}%'`;
    }

    if (status) {
      query += ` AND b.status = '${status}'`;
    }

    if (date) {
      query += ` AND s.show_date = '${date}'`;
    }

    query += ` ORDER BY b.created_at DESC`;

    const result = await pool.query(query);

    res.json({
      bookings: result.rows,
    });
  } catch (error) {
    console.error("Ошибка поиска билетов:", error);
    res.status(500).json({ error: "Ошибка поиска" });
  }
});

router.post("/cancel/:id", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    const bookingId = req.params.id;
    const userId = req.session.user.id;

    const checkQuery = `
            SELECT b.*, s.show_date, s.show_time 
            FROM bookings b
            JOIN showtimes s ON b.showtime_id = s.id
            WHERE b.id = '${bookingId}' AND b.user_id = '${userId}'
        `;

    const result = await pool.query(checkQuery);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Бронирование не найдено" });
    }

    const booking = result.rows[0];

    const showDateTime = new Date(booking.show_date + "T" + booking.show_time);
    if (showDateTime <= new Date()) {
      return res
        .status(400)
        .json({ error: "Нельзя отменить билет на прошедший сеанс" });
    }

    if (booking.status !== "confirmed") {
      return res.status(400).json({ error: "Бронирование уже отменено" });
    }

    const updateQuery = `
            UPDATE bookings 
            SET status = 'cancelled', updated_at = NOW() 
            WHERE id = '${bookingId}' AND user_id = '${userId}'
        `;

    await pool.query(updateQuery);

    res.json({ success: true, message: "Бронирование отменено" });
  } catch (error) {
    console.error("Ошибка отмены бронирования:", error);
    res.status(500).json({ error: "Ошибка отмены бронирования" });
  }
});

router.get("/ticket/:id", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    const bookingId = req.params.id;
    const userId = req.session.user.id;

    const query = `
            SELECT b.*, s.show_date, s.show_time, s.hall,
                   m.title, m.poster_url, m.genre, m.duration,
                   u.name as user_name, u.email as user_email
            FROM bookings b
            JOIN showtimes s ON b.showtime_id = s.id
            JOIN movies m ON s.movie_id = m.id
            JOIN users u ON b.user_id = u.id
            WHERE b.id = '${bookingId}' AND b.user_id = '${userId}'
        `;

    const result = await pool.query(query);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Билет не найден" });
    }

    res.json({
      ticket: result.rows[0],
    });
  } catch (error) {
    console.error("Ошибка получения билета:", error);
    res.status(500).json({ error: "Ошибка получения билета" });
  }
});

router.get("/stats", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Требуется авторизация" });
  }

  try {
    const userId = req.session.user.id;
    const { period } = req.query;

    let dateFilter = "";

    if (period === "month") {
      dateFilter = `AND b.created_at >= NOW() - INTERVAL '1 month'`;
    } else if (period === "year") {
      dateFilter = `AND b.created_at >= NOW() - INTERVAL '1 year'`;
    } else if (period) {
      dateFilter = `AND b.created_at >= '${period}'`;
    }

    const statsQuery = `
            SELECT 
                COUNT(*) as total_bookings,
                COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_bookings,
                COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_bookings,
                SUM(CASE WHEN status = 'confirmed' THEN total_price ELSE 0 END) as total_spent,
                AVG(CASE WHEN status = 'confirmed' THEN total_price ELSE NULL END) as avg_booking_price
            FROM bookings b
            WHERE b.user_id = '${userId}' ${dateFilter}
        `;

    const result = await pool.query(statsQuery);

    res.json({
      stats: result.rows[0],
    });
  } catch (error) {
    console.error("Ошибка получения статистики:", error);
    res.status(500).json({ error: "Ошибка получения статистики" });
  }
});

module.exports = router;
