CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    genre VARCHAR(100),
    duration INTEGER,
    rating VARCHAR(10),
    director VARCHAR(255),
    actors TEXT,
    price DECIMAL(10, 2),
    release_date DATE,
    poster_url TEXT,
    trailer_url TEXT,
    featured BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS showtimes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    movie_id UUID REFERENCES movies(id) ON DELETE CASCADE,
    show_date DATE NOT NULL,
    show_time TIME NOT NULL,
    hall VARCHAR(50),
    total_seats INTEGER DEFAULT 100,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    showtime_id UUID REFERENCES showtimes(id) ON DELETE CASCADE,
    seats TEXT NOT NULL,
    total_price DECIMAL(10, 2),
    status VARCHAR(20) DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    movie_id UUID REFERENCES movies(id) ON DELETE CASCADE,
    rating INTEGER CHECK (
        rating >= 1
        AND rating <= 5
    ),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, movie_id)
);

INSERT INTO
    users (id, name, email, password, role)
VALUES
    (
        '550e8400-e29b-41d4-a716-446655440000',
        'Администратор',
        'admin@cinema.ru',
        'admin123',
        'admin'
    ) ON CONFLICT (email) DO NOTHING;

INSERT INTO
    users (name, email, password, phone, role)
VALUES
    (
        'Иван Петров',
        'ivan@test.ru',
        'test123',
        '+79161234567',
        'user'
    ),
    (
        'Мария Сидорова',
        'maria@test.ru',
        'test123',
        '+79167654321',
        'user'
    ) ON CONFLICT (email) DO NOTHING;

INSERT INTO
    movies (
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
        featured
    )
VALUES
    (
        'Мстители: Финал',
        'Эпическое завершение саги о Мстителях. Герои сражаются с Таносом в финальной битве за спасение вселенной.',
        'Боевик',
        181,
        'PG-13',
        'Энтони Руссо',
        'Роберт Дауни мл., Крис Эванс, Скарлетт Йоханссон',
        450.00,
        '2019-04-26',
        'https://upload.wikimedia.org/wikipedia/ru/thumb/0/0d/Avengers_Endgame_poster.jpg/250px-Avengers_Endgame_poster.jpg',
        true
    ),
    (
        'Интерстеллар',
        'Группа исследователей использует червоточину для путешествия в космосе в попытке обеспечить выживание человечества.',
        'Фантастика',
        169,
        'PG-13',
        'Кристофер Нолан',
        'Мэттью МакКонахи, Энн Хэтэуэй, Джессика Честейн',
        400.00,
        '2014-11-07',
        'https://upload.wikimedia.org/wikipedia/ru/c/c3/Interstellar_2014.jpg',
        true
    ),
    (
        'Джокер',
        'История происхождения культового злодея, рассказанная в совершенно новом свете.',
        'Драма',
        122,
        'R',
        'Тодд Филлипс',
        'Хоакин Феникс, Роберт Де Ниро, Зази Битц',
        350.00,
        '2019-10-04',
        'https://upload.wikimedia.org/wikipedia/ru/thumb/6/6f/Джокер_%28фильм_Тодда_Филлипса%29.jpg/250px-Джокер_%28фильм_Тодда_Филлипса%29.jpg',
        true
    ),
    (
        'Паразиты',
        'Бедная семья внедряется в жизнь богатых домовладельцев.',
        'Триллер',
        132,
        'R',
        'Пон Чжун Хо',
        'Сон Кан Хо, Ли Сон Гён, Чо Ё Чжон',
        300.00,
        '2019-05-30',
        'https://upload.wikimedia.org/wikipedia/ru/thumb/7/77/Фильм_Паразиты_%28Gisaengchung%29.png/250px-Фильм_Паразиты_%28Gisaengchung%29.png',
        false
    ),
    (
        '1917',
        'Два британских солдата получают невыполнимое задание во время Первой мировой войны.',
        'Военный',
        119,
        'R',
        'Сэм Мендес',
        'Джордж МакКей, Дин-Чарльз Чепмен',
        380.00,
        '2019-12-25',
        'https://upload.wikimedia.org/wikipedia/ru/thumb/e/ef/1917_%28фильм%29.jpeg/250px-1917_%28фильм%29.jpeg',
        true
    ) ON CONFLICT DO NOTHING;

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '10:00',
    'Зал 1'
FROM
    movies
WHERE
    title = 'Мстители: Финал';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '13:30',
    'Зал 2'
FROM
    movies
WHERE
    title = 'Мстители: Финал';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '17:00',
    'Зал 1'
FROM
    movies
WHERE
    title = 'Мстители: Финал';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '20:30',
    'Зал 3'
FROM
    movies
WHERE
    title = 'Мстители: Финал';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '11:00',
    'Зал 2'
FROM
    movies
WHERE
    title = 'Интерстеллар';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '15:00',
    'Зал 1'
FROM
    movies
WHERE
    title = 'Интерстеллар';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '19:00',
    'Зал 3'
FROM
    movies
WHERE
    title = 'Интерстеллар';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '12:00',
    'Зал 1'
FROM
    movies
WHERE
    title = 'Джокер';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '16:00',
    'Зал 2'
FROM
    movies
WHERE
    title = 'Джокер';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE,
    '21:00',
    'Зал 3'
FROM
    movies
WHERE
    title = 'Джокер';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE + 1,
    '10:30',
    'Зал 1'
FROM
    movies
WHERE
    title = 'Паразиты';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE + 1,
    '14:30',
    'Зал 2'
FROM
    movies
WHERE
    title = '1917';

INSERT INTO
    showtimes (movie_id, show_date, show_time, hall)
SELECT
    id,
    CURRENT_DATE + 1,
    '18:30',
    'Зал 1'
FROM
    movies
WHERE
    title = 'Паразиты';