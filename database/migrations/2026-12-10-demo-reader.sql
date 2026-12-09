-- Public demo account ("Demo Reader") and its nightly reset.
-- The website signs visitors in as this user through POST /auth/demo; nobody knows its password.
-- reset_demo_user() removes everything visitors did as the demo user and restores a sample library.
-- It runs every night from the API's daily cron (/internal/daily).

CREATE OR REPLACE FUNCTION reset_demo_user() RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  d integer;
  voted_reviews integer[];
  voted_comments integer[];
  parent_comments integer[];
  r_dune integer; r_phm integer; r_rotd integer;
BEGIN
  SELECT id INTO d FROM users WHERE username = 'demo';
  IF d IS NULL THEN RETURN; END IF;

  -- What the demo user voted on or replied to, so only those counters are recounted.
  SELECT array_agg(review_id) INTO voted_reviews FROM votes WHERE user_id = d AND review_id IS NOT NULL;
  SELECT array_agg(comment_id) INTO voted_comments FROM votes WHERE user_id = d AND comment_id IS NOT NULL;
  SELECT array_agg(parent_comment_id) INTO parent_comments FROM comments WHERE user_id = d AND parent_comment_id IS NOT NULL;

  DELETE FROM votes WHERE user_id = d;
  DELETE FROM comments WHERE user_id = d;
  DELETE FROM user_books WHERE user_id = d;
  DELETE FROM ratings WHERE user_id = d;
  DELETE FROM reviews WHERE user_id = d;
  DELETE FROM login_history WHERE user_id = d;

  UPDATE reviews r SET
    upvotes = (SELECT count(*) FROM votes v WHERE v.review_id = r.id AND v.vote_type = 'upvote'),
    downvotes = (SELECT count(*) FROM votes v WHERE v.review_id = r.id AND v.vote_type = 'downvote')
  WHERE r.id = ANY (coalesce(voted_reviews, '{}'));
  UPDATE comments c SET
    upvotes = (SELECT count(*) FROM votes v WHERE v.comment_id = c.id AND v.vote_type = 'upvote'),
    downvotes = (SELECT count(*) FROM votes v WHERE v.comment_id = c.id AND v.vote_type = 'downvote')
  WHERE c.id = ANY (coalesce(voted_comments, '{}'));
  UPDATE comments c SET
    reply_count = (SELECT count(*) FROM comments x WHERE x.parent_comment_id = c.id)
  WHERE c.id = ANY (coalesce(parent_comments, '{}'));

  UPDATE users SET first_name = 'Demo', last_name = 'Reader',
    bio = 'A shared demo account. Everything here resets every night.',
    profile_picture_url = NULL, reading_goal = 24, is_active = true, active_status = false,
    deactivation_reason = NULL, deactivated_by = NULL, deactivated_at = NULL,
    deactivation_duration_days = NULL, auto_reactivate_at = NULL
  WHERE id = d;

  -- Sample library (book ids from the catalogue; missing books are skipped).
  INSERT INTO user_books (user_id, book_id, shelf, date_added, date_read)
  SELECT d, s.book_id, s.shelf, NOW() - s.added, CASE WHEN s.shelf = 'read' THEN NOW() - s.read_ago END
  FROM (VALUES
    (7496, 'read', interval '300 days', interval '280 days'),            -- Dune
    (7477, 'read', interval '260 days', interval '240 days'),            -- The Hobbit
    (473,  'read', interval '200 days', interval '170 days'),            -- Project Hail Mary
    (7459, 'read', interval '160 days', interval '140 days'),            -- 1984
    (7461, 'read', interval '130 days', interval '120 days'),            -- The Great Gatsby
    (7460, 'read', interval '110 days', interval '90 days'),             -- Pride and Prejudice
    (7500, 'read', interval '80 days',  interval '60 days'),             -- The Martian
    (7519, 'read', interval '50 days',  interval '30 days'),             -- The Remains of the Day
    (183,  'currently-reading', interval '20 days', NULL::interval),     -- Dune Messiah
    (7522, 'currently-reading', interval '10 days', NULL),               -- Crime and Punishment
    (1390, 'want-to-read', interval '9 days', NULL),                     -- Hamnet
    (1007, 'want-to-read', interval '7 days', NULL),                     -- The Midnight Library
    (7466, 'want-to-read', interval '5 days', NULL),                     -- Brave New World
    (7584, 'want-to-read', interval '3 days', NULL),                     -- Fourth Wing
    (1242, 'want-to-read', interval '1 day', NULL)                       -- Where the Crawdads Sing
  ) AS s(book_id, shelf, added, read_ago)
  WHERE EXISTS (SELECT 1 FROM books b WHERE b.id = s.book_id);

  INSERT INTO ratings (user_id, book_id, value, created_at)
  SELECT d, s.book_id, s.value, NOW() - s.ago
  FROM (VALUES (7496, 5, interval '280 days'), (7477, 5, interval '240 days'), (473, 5, interval '170 days'),
               (7459, 4, interval '140 days'), (7461, 3, interval '120 days'), (7519, 4, interval '30 days')
  ) AS s(book_id, value, ago)
  WHERE EXISTS (SELECT 1 FROM books b WHERE b.id = s.book_id);

  INSERT INTO reviews (book_id, user_id, title, body, rating, created_at, updated_at)
  SELECT s.book_id, d, s.title, s.body, s.rating, NOW() - s.ago, NOW() - s.ago
  FROM (VALUES
    (7496, 'Worth the slow start', 'The first hundred pages are heavy with names and politics, but once Paul reaches the desert the book becomes impossible to put down. The ecology of Arrakis is the real main character.', 5, interval '279 days'),
    (473, 'Pure fun science', 'A lone astronaut solving one problem after another, with real maths behind every fix. The friendship at the centre of it is what made me finish it in two days.', 5, interval '169 days'),
    (7519, 'Quiet and devastating', 'Nothing much happens on the surface: a butler drives across England and remembers. Underneath, it is a careful portrait of a man who gave his whole life to the wrong thing.', 4, interval '29 days')
  ) AS s(book_id, title, body, rating, ago)
  WHERE EXISTS (SELECT 1 FROM books b WHERE b.id = s.book_id);
END;
$$;

-- The demo user itself (password is a random hash nobody knows; sign-in only through /auth/demo).
INSERT INTO users (email, password, username, first_name, last_name, reading_goal)
SELECT 'demo@litloom.invalid', '$2b$10$' || substr(md5(random()::text) || md5(random()::text), 1, 53), 'demo', 'Demo', 'Reader', 24
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'demo');

SELECT reset_demo_user();
