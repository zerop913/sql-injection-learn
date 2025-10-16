const express = require("express");
const path = require("path");
const router = express.Router();
const db = require("../config/database");

router.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../views", "movies.html"));
});

router.get("/api", async (req, res) => {
  const { search, genre, sort } = req.query;

  let query =
    "SELECT DISTINCT m.*, AVG(r.rating) as avg_rating FROM movies m LEFT JOIN reviews r ON m.id = r.movie_id";
  let whereConditions = [];

  if (search) {
    whereConditions.push(
      `(m.title ILIKE '%${search}%' OR m.description ILIKE '%${search}%')`
    );
  }

  if (genre && genre !== "all") {
    whereConditions.push(`m.genre = '${genre}'`);
  }

  if (whereConditions.length > 0) {
    query += " WHERE " + whereConditions.join(" AND ");
  }

  query += " GROUP BY m.id";

  if (sort === "rating") {
    query += " ORDER BY avg_rating DESC NULLS LAST";
  } else if (sort === "newest") {
    query += " ORDER BY m.created_at DESC";
  } else {
    query += " ORDER BY m.title ASC";
  }

  try {
    const result = await db.query(query);
    const genresResult = await db.query(
      "SELECT DISTINCT genre FROM movies ORDER BY genre"
    );

    res.json({
      user: req.session.user,
      movies: result.rows,
      genres: genresResult.rows,
      currentSearch: search || "",
      currentGenre: genre || "all",
      currentSort: sort || "title",
    });
  } catch (error) {
    console.error(error);
    res.json({
      user: req.session.user,
      movies: [],
      genres: [],
      currentSearch: "",
      currentGenre: "all",
      currentSort: "title",
    });
  }
});

router.get("/detail/:id", async (req, res) => {
  const movieId = req.params.id;

  const movieQuery = `SELECT m.*, AVG(r.rating) as avg_rating, COUNT(r.id) as review_count FROM movies m LEFT JOIN reviews r ON m.id = r.movie_id WHERE m.id = '${movieId}' GROUP BY m.id`;
  const showtimesQuery = `SELECT * FROM showtimes WHERE movie_id = '${movieId}' AND show_date >= CURRENT_DATE ORDER BY show_date, show_time`;
  const reviewsQuery = `SELECT r.*, u.name as user_name FROM reviews r JOIN users u ON r.user_id = u.id WHERE r.movie_id = '${movieId}' ORDER BY r.created_at DESC LIMIT 10`;

  try {
    const [movieResult, showtimesResult, reviewsResult] = await Promise.all([
      db.query(movieQuery),
      db.query(showtimesQuery),
      db.query(reviewsQuery),
    ]);

    if (movieResult.rows.length === 0) {
      return res.status(404).json({ error: "Фильм не найден" });
    }

    res.json({
      user: req.session.user,
      movie: movieResult.rows[0],
      showtimes: showtimesResult.rows,
      reviews: reviewsResult.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка загрузки фильма" });
  }
});

router.get("/:id", (req, res) => {
  res.sendFile(path.join(__dirname, "../views", "movie-detail.html"));
});

module.exports = router;
