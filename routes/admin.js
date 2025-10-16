const express = require("express");
const path = require("path");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const db = require("../config/database");

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") {
    return res.status(403).send("Доступ запрещен");
  }
  next();
}

router.get("/dashboard", requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "../views", "admin.html"));
});

router.get("/movies.html", requireAdmin, (req, res) => {
  res.redirect("/admin/dashboard");
});

router.get("/users.html", requireAdmin, (req, res) => {
  res.redirect("/admin/dashboard");
});

router.get("/bookings.html", requireAdmin, (req, res) => {
  res.redirect("/admin/dashboard");
});

router.get("/", requireAdmin, (req, res) => {
  res.redirect("/admin/dashboard");
});

router.get("/api/dashboard", requireAdmin, async (req, res) => {
  try {
    const statsQuery = `
            SELECT 
                (SELECT COUNT(*) FROM users WHERE role = 'user') as total_users,
                (SELECT COUNT(*) FROM movies) as total_movies,
                (SELECT COUNT(*) FROM bookings WHERE status = 'confirmed') as total_bookings,
                (SELECT SUM(total_price) FROM bookings WHERE status = 'confirmed') as total_revenue
        `;

    const recentBookingsQuery = `
            SELECT b.*, u.name as user_name, m.title as movie_title, s.show_date, s.show_time
            FROM bookings b 
            JOIN users u ON b.user_id = u.id 
            JOIN showtimes s ON b.showtime_id = s.id 
            JOIN movies m ON s.movie_id = m.id 
            ORDER BY b.created_at DESC 
            LIMIT 10
        `;

    const [statsResult, bookingsResult] = await Promise.all([
      db.query(statsQuery),
      db.query(recentBookingsQuery),
    ]);

    res.json({
      user: req.session.user,
      stats: statsResult.rows[0],
      recentBookings: bookingsResult.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка загрузки панели администратора" });
  }
});

router.get("/api/movies", requireAdmin, async (req, res) => {
  try {
    const query = "SELECT * FROM movies ORDER BY created_at DESC";
    const result = await db.query(query);

    res.json({
      user: req.session.user,
      movies: result.rows,
    });
  } catch (error) {
    console.error(error);
    res.json({
      user: req.session.user,
      movies: [],
    });
  }
});

router.get("/movies/new", requireAdmin, (req, res) => {
  res.render("admin/movies-form", {
    user: req.session.user,
    movie: null,
    action: "create",
  });
});

router.get("/movies/edit/:id", requireAdmin, async (req, res) => {
  const movieId = req.params.id;
  const query = `SELECT * FROM movies WHERE id = '${movieId}'`;

  try {
    const result = await db.query(query);

    if (result.rows.length === 0) {
      return res.status(404).send("Фильм не найден");
    }

    res.render("admin/movies-form", {
      user: req.session.user,
      movie: result.rows[0],
      action: "edit",
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Ошибка загрузки фильма");
  }
});

router.post("/api/movies", requireAdmin, async (req, res) => {
  const {
    title,
    description,
    genre,
    duration,
    rating,
    director,
    actors,
    price,
    release_date,
    poster_url,
    trailer_url,
    featured,
  } = req.body;
  const movieId = uuidv4();

  try {
    const query = `INSERT INTO movies (id, title, description, genre, duration, rating, director, actors, price, release_date, poster_url, trailer_url, featured) 
                       VALUES ('${movieId}', '${title}', '${description}', '${genre}', ${duration}, '${rating}', '${director}', '${actors}', ${price}, '${release_date}', '${poster_url}', '${trailer_url}', ${featured})`;

    await db.query(query);
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка создания фильма" });
  }
});

router.delete("/api/movies/:id", requireAdmin, async (req, res) => {
  const movieId = req.params.id;

  try {
    await db.query(`DELETE FROM reviews WHERE movie_id = '${movieId}'`);
    await db.query(`DELETE FROM showtimes WHERE movie_id = '${movieId}'`);
    await db.query(`DELETE FROM movies WHERE id = '${movieId}'`);

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка удаления фильма" });
  }
});

router.post("/movies/edit/:id", requireAdmin, async (req, res) => {
  const movieId = req.params.id;
  const {
    title,
    description,
    genre,
    duration,
    rating,
    director,
    cast,
    price,
    release_date,
    poster_url,
    trailer_url,
    featured,
  } = req.body;

  try {
    const query = `UPDATE movies SET title = '${title}', description = '${description}', genre = '${genre}', duration = ${duration}, rating = '${rating}', director = '${director}', actors = '${cast}', price = ${price}, release_date = '${release_date}', poster_url = '${poster_url}', trailer_url = '${trailer_url}', featured = ${
      featured === "on"
    } WHERE id = '${movieId}'`;

    await db.query(query);
    res.redirect("/admin/movies");
  } catch (error) {
    console.error(error);
    res.status(500).send("Ошибка обновления фильма");
  }
});

router.post("/movies/delete/:id", requireAdmin, async (req, res) => {
  const movieId = req.params.id;

  try {
    await db.query(`DELETE FROM reviews WHERE movie_id = '${movieId}'`);
    await db.query(`DELETE FROM showtimes WHERE movie_id = '${movieId}'`);
    await db.query(`DELETE FROM movies WHERE id = '${movieId}'`);

    res.redirect("/admin/movies");
  } catch (error) {
    console.error(error);
    res.status(500).send("Ошибка удаления фильма");
  }
});

router.get("/api/users", requireAdmin, async (req, res) => {
  const { search, role } = req.query;

  let query = "SELECT * FROM users WHERE 1=1";

  if (search) {
    query += ` AND (name ILIKE '%${search}%' OR email ILIKE '%${search}%')`;
  }

  if (role && role !== "all") {
    query += ` AND role = '${role}'`;
  }

  query += " ORDER BY created_at DESC";

  try {
    const result = await db.query(query);

    res.json({
      user: req.session.user,
      users: result.rows,
      currentSearch: search || "",
      currentRole: role || "all",
    });
  } catch (error) {
    console.error(error);
    res.json({
      user: req.session.user,
      users: [],
      currentSearch: "",
      currentRole: "all",
    });
  }
});

module.exports = router;
