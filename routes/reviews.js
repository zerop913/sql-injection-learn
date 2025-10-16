const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const db = require("../config/database");

router.post("/add", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).send("Необходима авторизация");
  }

  const { movie_id, rating, comment } = req.body;
  const userId = req.session.user.id;
  const reviewId = uuidv4();

  try {
    const existingQuery = `SELECT id FROM reviews WHERE user_id = '${userId}' AND movie_id = '${movie_id}'`;
    const existing = await db.query(existingQuery);

    if (existing.rows.length > 0) {
      const updateQuery = `UPDATE reviews SET rating = ${rating}, comment = '${comment}', created_at = CURRENT_TIMESTAMP WHERE user_id = '${userId}' AND movie_id = '${movie_id}'`;
      await db.query(updateQuery);
    } else {
      const insertQuery = `INSERT INTO reviews (id, user_id, movie_id, rating, comment) VALUES ('${reviewId}', '${userId}', '${movie_id}', ${rating}, '${comment}')`;
      await db.query(insertQuery);
    }

    res.redirect(`/movies/${movie_id}`);
  } catch (error) {
    console.error(error);
    res.status(500).send("Ошибка добавления отзыва");
  }
});

router.get("/movie/:movieId", async (req, res) => {
  const movieId = req.params.movieId;
  const { sort } = req.query;

  let query = `SELECT r.*, u.name as user_name FROM reviews r JOIN users u ON r.user_id = u.id WHERE r.movie_id = '${movieId}'`;

  if (sort === "rating_desc") {
    query += " ORDER BY r.rating DESC";
  } else if (sort === "rating_asc") {
    query += " ORDER BY r.rating ASC";
  } else {
    query += " ORDER BY r.created_at DESC";
  }

  try {
    const reviewsResult = await db.query(query);
    const movieQuery = `SELECT title FROM movies WHERE id = '${movieId}'`;
    const movieResult = await db.query(movieQuery);

    res.render("reviews/list", {
      user: req.session.user,
      reviews: reviewsResult.rows,
      movie: movieResult.rows[0],
      movieId: movieId,
      currentSort: sort || "newest",
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Ошибка загрузки отзывов");
  }
});

router.post("/delete/:id", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).send("Необходима авторизация");
  }

  const reviewId = req.params.id;
  const userId = req.session.user.id;

  try {
    let query;
    if (req.session.user.role === "admin") {
      query = `DELETE FROM reviews WHERE id = '${reviewId}'`;
    } else {
      query = `DELETE FROM reviews WHERE id = '${reviewId}' AND user_id = '${userId}'`;
    }

    const result = await db.query(query);

    if (result.rowCount === 0) {
      return res.status(403).send("Нет прав для удаления отзыва");
    }

    res.redirect("back");
  } catch (error) {
    console.error(error);
    res.status(500).send("Ошибка удаления отзыва");
  }
});

module.exports = router;
