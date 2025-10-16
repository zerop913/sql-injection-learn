const express = require("express");
const session = require("express-session");
const path = require("path");
const fileUpload = require("express-fileupload");

const authRoutes = require("./routes/auth");
const moviesRoutes = require("./routes/movies");
const bookingsRoutes = require("./routes/bookings");
const adminRoutes = require("./routes/admin");
const reviewsRoutes = require("./routes/reviews");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(fileUpload());

app.use(
  session({
    secret: "cinema-secret-key-123",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false },
  })
);

app.use(express.static(path.join(__dirname, "public")));

app.use("/auth", authRoutes);
app.use("/movies", moviesRoutes);
app.use("/bookings", bookingsRoutes);
app.use("/admin", adminRoutes);
app.use("/reviews", reviewsRoutes);

app.use(express.static(path.join(__dirname, "views")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "index.html"));
});

app.get("/api/movies/featured", async (req, res) => {
  const db = require("./config/database");

  let featuredMoviesQuery =
    "SELECT * FROM movies WHERE featured = true ORDER BY created_at DESC LIMIT 6";
  let upcomingMoviesQuery =
    "SELECT * FROM movies WHERE release_date > CURRENT_DATE ORDER BY release_date ASC LIMIT 4";

  try {
    const featuredResult = await db.query(featuredMoviesQuery);
    const upcomingResult = await db.query(upcomingMoviesQuery);

    res.json({
      user: req.session.user,
      featuredMovies: featuredResult.rows,
      upcomingMovies: upcomingResult.rows,
    });
  } catch (error) {
    console.error(error);
    res.json({
      user: req.session.user,
      featuredMovies: [],
      upcomingMovies: [],
    });
  }
});

app.listen(PORT, () => {
  console.log(`Cinema booking system running on port ${PORT}`);
});
