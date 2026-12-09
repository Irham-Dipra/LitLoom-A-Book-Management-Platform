// backend/routes/addBook.js
// Adding a book is a multi-step form. New genres, languages, publishers and authors created
// along the way are NOT written to the database right away: each step returns a placeholder id
// ("new-..."), and the final POST /books creates everything in one transaction. This keeps the
// API stateless (it runs on serverless functions) and nothing half-finished is ever saved.
const express = require('express');
const crypto = require('crypto');
const pool = require('../db');
const { requireModerator } = require('../middleware/auth');
const router = express.Router();

const PLACEHOLDER = 'new-';
const placeholderId = (type, fields) =>
  PLACEHOLDER + Buffer.from(JSON.stringify({ type, ...fields })).toString('base64url');

const readPlaceholder = (id, type) => {
  if (typeof id !== 'string' || !id.startsWith(PLACEHOLDER)) return null;
  const data = JSON.parse(Buffer.from(id.slice(PLACEHOLDER.length), 'base64url').toString());
  if (data.type !== type) throw new Error(`Invalid ${type} id`);
  return data;
};

// The form still opens a "session"; it is only a marker now, nothing is held on the server.
router.post('/start-session', requireModerator, (req, res) => {
  res.json({ success: true, sessionId: `session_${req.user.id}_${crypto.randomUUID()}` });
});
router.post('/rollback-session', (req, res) => res.json({ success: true, message: 'Session rolled back' }));
router.post('/commit-session', (req, res) => res.json({ success: true, message: 'Session committed' }));

// Lists for the pickers (public, read-only).
router.get('/genres', async (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT id, name FROM genres';
    let params = [];
    
    if (search) {
      // Search with prefix priority: names starting with search term come first
      query += ` WHERE LOWER(name) LIKE LOWER($1)
                 ORDER BY 
                   CASE WHEN LOWER(name) LIKE LOWER($2) THEN 1 ELSE 2 END,
                   name`;
      params = [`%${search}%`, `${search}%`];
    } else {
      query += ' ORDER BY name';
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching genres:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching genres' });
  }
});

router.get('/languages', async (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT id, name, iso_code FROM languages';
    let params = [];
    
    if (search) {
      query += ` WHERE LOWER(name) LIKE LOWER($1)
                 ORDER BY 
                   CASE WHEN LOWER(name) LIKE LOWER($2) THEN 1 ELSE 2 END,
                   name`;
      params = [`%${search}%`, `${search}%`];
    } else {
      query += ' ORDER BY name';
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching languages:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching languages' });
  }
});

router.get('/publication_houses', async (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT id, name FROM publication_houses';
    let params = [];
    
    if (search) {
      query += ` WHERE LOWER(name) LIKE LOWER($1)
                 ORDER BY 
                   CASE WHEN LOWER(name) LIKE LOWER($2) THEN 1 ELSE 2 END,
                   name`;
      params = [`%${search}%`, `${search}%`];
    } else {
      query += ' ORDER BY name';
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching publication houses:', error);
    res.status(500).json({ success: false, message: 'Error fetching publication houses' });
  }
});

router.get('/authors', async (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT id, name FROM authors';
    let params = [];
    
    if (search) {
      query += ` WHERE LOWER(name) LIKE LOWER($1)
                 ORDER BY 
                   CASE WHEN LOWER(name) LIKE LOWER($2) THEN 1 ELSE 2 END,
                   name`;
      params = [`%${search}%`, `${search}%`];
    } else {
      query += ' ORDER BY name';
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching authors:', error);
    res.status(500).json({ success: false, message: 'Error fetching authors' });
  }
});

router.post('/genres', requireModerator, async (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ success: false, message: 'Genre name required' });
  try {
    const dup = await pool.query('SELECT 1 FROM genres WHERE LOWER(TRIM(name)) = LOWER($1)', [name]);
    if (dup.rows.length) return res.status(400).json({ success: false, message: 'Genre already exists' });
    res.status(201).json({ success: true, genre: { id: placeholderId('genre', { name }), name }, autoNext: true });
  } catch (error) {
    console.error('Error checking genre:', error);
    res.status(500).json({ success: false, message: 'Error adding genre: ' + error.message });
  }
});

router.post('/languages', requireModerator, async (req, res) => {
  const name = (req.body.name || '').trim();
  const iso_code = (req.body.iso_code || '').trim().toUpperCase();
  if (!name || !iso_code) {
    return res.status(400).json({ success: false, message: 'Both language name and ISO code are required' });
  }
  try {
    const dup = await pool.query(
      'SELECT LOWER(name) = LOWER($1) AS same_name, UPPER(iso_code) = $2 AS same_code FROM languages WHERE LOWER(name) = LOWER($1) OR UPPER(iso_code) = $2',
      [name, iso_code]);
    if (dup.rows.some(r => r.same_code)) return res.status(400).json({ success: false, message: 'ISO code already exists' });
    if (dup.rows.length) return res.status(400).json({ success: false, message: 'Language already exists' });
    res.status(201).json({ success: true, language: { id: placeholderId('language', { name, iso_code }), name, iso_code } });
  } catch (error) {
    console.error('Error checking language:', error);
    res.status(500).json({ success: false, message: 'Error adding language: ' + error.message });
  }
});

router.post('/publication_houses', requireModerator, (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ success: false, message: 'Publication house name required' });
  res.status(201).json({ success: true, publication_house: { id: placeholderId('publication_house', { name }), name } });
});

router.post('/authors', requireModerator, (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ success: false, message: 'Author name required' });
  const bio = req.body.bio || '';
  res.status(201).json({ success: true, author: { id: placeholderId('author', { name, bio }), name } });
});

// Create the book, plus any new genre/language/publisher/authors, in one transaction.
router.post('/books', requireModerator, async (req, res) => {
  const {
    title, description, publication_date, cover_image, original_country, page,
    genre_id, language_id, publication_house_id, author_ids
  } = req.body;

  if (!title || !genre_id || !language_id || !publication_house_id || !Array.isArray(author_ids) || author_ids.length === 0) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const created = new Map();
    const resolve = async (id, type, insert) => {
      const data = readPlaceholder(id, type);
      if (!data) return Number(id);
      if (!created.has(id)) created.set(id, await insert(data));
      return created.get(id);
    };

    const genreId = await resolve(genre_id, 'genre', async (d) =>
      (await client.query('INSERT INTO genres (name) VALUES ($1) RETURNING id', [d.name])).rows[0].id);
    const languageId = await resolve(language_id, 'language', async (d) =>
      (await client.query('INSERT INTO languages (name, iso_code) VALUES ($1, $2) RETURNING id', [d.name, d.iso_code])).rows[0].id);
    const publisherId = await resolve(publication_house_id, 'publication_house', async (d) =>
      (await client.query('INSERT INTO publication_houses (name) VALUES ($1) RETURNING id', [d.name])).rows[0].id);
    const authorIds = [];
    for (const a of author_ids) {
      authorIds.push(await resolve(a, 'author', async (d) =>
        (await client.query('INSERT INTO authors (name, bio) VALUES ($1, $2) RETURNING id', [d.name, d.bio])).rows[0].id));
    }

    const bookResult = await client.query(`
      INSERT INTO books (
        title, description, publication_date, cover_image, original_country, page,
        language_id, publication_house_id, average_rating, created_at, added_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0,NOW(),$9)
      RETURNING id
    `, [title, description, publication_date || null, cover_image, original_country, page || null,
        languageId, publisherId, req.user.id]);
    const bookId = bookResult.rows[0].id;

    await client.query('INSERT INTO book_genres (book_id, genre_id) VALUES ($1, $2)', [bookId, genreId]);
    for (const authorId of [...new Set(authorIds)]) {
      await client.query('INSERT INTO book_authors (book_id, author_id) VALUES ($1, $2)', [bookId, authorId]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, book_id: bookId });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error adding book:', error);
    if (error.code === '23505') {
      return res.status(400).json({ success: false, message: 'Something with that name already exists' });
    }
    res.status(500).json({ success: false, message: 'Error adding book' });
  } finally {
    client.release();
  }
});

module.exports = router;
