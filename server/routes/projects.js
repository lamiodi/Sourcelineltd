const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const verifyToken = require('../middleware/authMiddleware');
const db = require('../db');
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Optional Supabase Storage for image uploads. When configured
// (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY and a public bucket), uploads get
// a permanent public URL — the only storage that works in production, since
// Render's disk is ephemeral and the Vercel frontend cannot serve files
// written to the API server's filesystem.
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
const supabaseBucket = process.env.SUPABASE_UPLOAD_BUCKET || 'uploads';
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// Inline data URIs bloat every GET /api/projects response, so limit them.
const DATA_URI_MAX_BYTES = 2 * 1024 * 1024; // 2MB

// In-memory response cache (60s TTL) to avoid repeated DB round-trips on hot list/detail reads.
const CACHE_TTL_MS = 60 * 1000;
const projectsCache = new Map();

const ORDER_BY_RANK =
  'ORDER BY CASE WHEN display_order IS NOT NULL AND display_order > 0 THEN 0 ELSE 1 END ASC, display_order ASC, id ASC';

function getCached(key) {
  const entry = projectsCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    projectsCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data) {
  projectsCache.set(key, { ts: Date.now(), data });
}

function invalidateProjectsCache() {
  projectsCache.clear();
}

function parseStringArray(value) {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item || '').trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item || '').trim()).filter(Boolean);
        }
      } catch {
        // Fall through to delimiter split
      }
    }
    return trimmed
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function parseDisplayOrder(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number.parseInt(value, 10);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

const MAX_EXTRA_IMAGES = 6;
const MAX_PROJECT_IMAGES = 1 + MAX_EXTRA_IMAGES; // 1 cover + 6 extra gallery images

function dedupeStrings(arr) {
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const val = String(item || '').trim();
    if (val && !seen.has(val)) {
      seen.add(val);
      out.push(val);
    }
  }
  return out;
}

function normalizeProjectMedia({ uploadedUrl = '', bodyImage, bodyGallery, existingImage = '', existingGallery = [] }) {
  const rawGallery =
    bodyGallery !== undefined
      ? dedupeStrings(parseStringArray(bodyGallery))
      : dedupeStrings(Array.isArray(existingGallery) ? existingGallery : []);

  let cover = '';
  if (uploadedUrl) {
    cover = String(uploadedUrl).trim();
  } else if (bodyImage !== undefined) {
    cover = String(bodyImage || '').trim();
  } else {
    cover = rawGallery[0] || String(existingImage || '').trim();
  }

  const extra = rawGallery
    .filter((img) => img && img !== cover)
    .slice(0, MAX_EXTRA_IMAGES);

  const gallery = cover ? [cover, ...extra] : extra.slice(0, MAX_PROJECT_IMAGES);
  const image = gallery[0] || '';

  return { image, gallery };
}

const sanitizedFileStem = (originalname) => {
  const ext = path.extname(originalname || '').toLowerCase() || '.jpg';
  const base = path.basename(originalname || 'project', ext).replace(/[^a-zA-Z0-9_-]/g, '_');
  return { ext, base };
};

async function uploadToSupabaseStorage(file) {
  if (!supabase) return null;
  const { ext, base } = sanitizedFileStem(file.originalname);
  const storagePath = `projects/${Date.now()}_${base}${ext}`;
  const { error } = await supabase.storage
    .from(supabaseBucket)
    .upload(storagePath, file.buffer, { contentType: file.mimetype, upsert: true });
  if (error) {
    console.warn('[Projects] Supabase Storage upload failed:', error.message);
    return null;
  }
  const { data } = supabase.storage.from(supabaseBucket).getPublicUrl(storagePath);
  return data.publicUrl;
}

function writeToLocalDisk(file) {
  try {
    const uploadsDir = path.join(__dirname, '../../client/public/images/uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    const { ext, base } = sanitizedFileStem(file.originalname);
    const filename = `${Date.now()}_${base}${ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), file.buffer);
    return `/images/uploads/${filename}`;
  } catch (err) {
    console.warn('[Projects] Local disk write failed:', err.message);
    return null;
  }
}

// Resolve the stored image value for an uploaded file.
// Order: Supabase Storage → local disk (development only) → data URI (≤2MB).
async function resolveUploadedImage(file, bodyImage) {
  if (!file) {
    return bodyImage || '';
  }

  const storageUrl = await uploadToSupabaseStorage(file);
  if (storageUrl) return storageUrl;

  if (process.env.NODE_ENV !== 'production') {
    const localPath = writeToLocalDisk(file);
    if (localPath) return localPath;
  }

  if (file.size > DATA_URI_MAX_BYTES) {
    const err = new Error(
      `Image is larger than 2MB and no permanent image storage is configured. ` +
      `Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (and create the "${supabaseBucket}" bucket) to upload larger images.`
    );
    err.status = 413;
    throw err;
  }

  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}

// GET all projects (Public)
router.get('/', async (req, res) => {
  const isSummary = req.query.summary === '1' || req.query.summary === 'true';
  const cacheKey = isSummary ? 'list:summary' : 'list:full';

  try {
    res.set('Cache-Control', 'no-cache');
    const cached = getCached(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const columns = isSummary
      ? 'id, title, category, location, image, description, display_order, gallery, created_at'
      : '*';
    const result = await db.query(`SELECT ${columns} FROM projects ${ORDER_BY_RANK}`);
    setCached(cacheKey, result.rows);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST upload a single project image and return its resolved URL (Protected)
router.post('/upload-image', verifyToken, upload.single('imageFile'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file provided' });
  }

  try {
    const url = await resolveUploadedImage(req.file);
    res.status(201).json({ url });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

// PUT reorder projects (Protected)
router.put('/reorder', verifyToken, async (req, res) => {
  const { orderedIds, rankings } = req.body || {};

  let updates = [];
  if (Array.isArray(orderedIds) && orderedIds.length > 0) {
    updates = orderedIds.map((id, idx) => ({ id, display_order: idx + 1 }));
  } else if (Array.isArray(rankings) && rankings.length > 0) {
    updates = rankings
      .filter((r) => r && r.id !== undefined && r.id !== null)
      .map((r, idx) => ({
        id: r.id,
        display_order: parseDisplayOrder(r.display_order, idx + 1),
      }));
  }

  if (updates.length === 0) {
    return res.status(400).json({ message: 'orderedIds or rankings array is required' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of updates) {
      await client.query(
        'UPDATE projects SET display_order = $1, updated_at = NOW() WHERE id = $2',
        [item.display_order, item.id]
      );
    }
    await client.query('COMMIT');
    invalidateProjectsCache();
    const result = await db.query(`SELECT * FROM projects ${ORDER_BY_RANK}`);
    res.json(result.rows);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
});

// POST sync default website projects into DB if missing (Protected)
router.post('/sync-defaults', verifyToken, async (req, res) => {
  const defaults = Array.isArray(req.body?.projects) ? req.body.projects : [];
  if (defaults.length === 0) {
    return res.status(400).json({ message: 'projects array is required' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const existingRes = await client.query(
      'SELECT LOWER(title) AS lower_title, display_order FROM projects'
    );
    const existingTitles = new Set(existingRes.rows.map((r) => r.lower_title));
    let nextRank = existingRes.rows.reduce(
      (max, r) => Math.max(max, Number(r.display_order) || 0),
      0
    );

    let insertedCount = 0;
    for (const proj of defaults) {
      const title = String(proj?.title || '').trim();
      if (!title || existingTitles.has(title.toLowerCase())) continue;

      nextRank += 1;
      const { image: cover, gallery } = normalizeProjectMedia({
        bodyImage: proj.image || '',
        bodyGallery: Array.isArray(proj.gallery) ? proj.gallery : [],
      });
      const services = parseStringArray(proj.services);

      await client.query(
        'INSERT INTO projects (title, category, location, image, description, details, gallery, services, display_order) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
        [
          title,
          proj.category || 'Residential',
          proj.location || '',
          cover,
          proj.description || '',
          proj.details || proj.description || '',
          gallery.length > 0 ? gallery : null,
          services.length > 0 ? services : null,
          nextRank,
        ]
      );
      existingTitles.add(title.toLowerCase());
      insertedCount += 1;
    }

    await client.query('COMMIT');
    invalidateProjectsCache();
    const allRes = await db.query(`SELECT * FROM projects ${ORDER_BY_RANK}`);
    res.json({ insertedCount, projects: allRes.rows });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: err.message });
  } finally {
    client.release();
  }
});

// GET single project (Public)
router.get('/:id', async (req, res) => {
  const cacheKey = `detail:${req.params.id}`;
  try {
    res.set('Cache-Control', 'no-cache');
    const cached = getCached(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const result = await db.query('SELECT * FROM projects WHERE id = $1', [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    setCached(cacheKey, result.rows[0]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST new project (Protected)
router.post('/', verifyToken, upload.single('imageFile'), async (req, res) => {
  const { title, category, location, description, details } = req.body;

  let uploadedUrl = '';
  if (req.file) {
    try {
      uploadedUrl = await resolveUploadedImage(req.file);
    } catch (err) {
      return res.status(err.status || 500).json({ message: err.message });
    }
  }

  const { image, gallery } = normalizeProjectMedia({
    uploadedUrl,
    bodyImage: req.body.image,
    bodyGallery: req.body.gallery,
  });

  const services = dedupeStrings(parseStringArray(req.body.services));

  let displayOrder = parseDisplayOrder(req.body.display_order, 0);
  if (displayOrder <= 0) {
    try {
      const maxRes = await db.query('SELECT COALESCE(MAX(display_order), 0) AS max_order FROM projects');
      displayOrder = Number(maxRes.rows[0]?.max_order || 0) + 1;
    } catch {
      displayOrder = 1;
    }
  }

  try {
    const result = await db.query(
      'INSERT INTO projects (title, category, location, image, description, details, gallery, services, display_order) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
      [
        title,
        category,
        location,
        image,
        description,
        details || description || '',
        gallery.length > 0 ? gallery : null,
        services.length > 0 ? services : null,
        displayOrder,
      ]
    );
    invalidateProjectsCache();
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT update project (Protected)
router.put('/:id', verifyToken, upload.single('imageFile'), async (req, res) => {
  const { title, category, location, description, details } = req.body;

  try {
    const existingRes = await db.query('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    const existing = existingRes.rows[0];

    let uploadedUrl = '';
    if (req.file) {
      try {
        uploadedUrl = await resolveUploadedImage(req.file);
      } catch (err) {
        return res.status(err.status || 500).json({ message: err.message });
      }
    }

    const { image, gallery } = normalizeProjectMedia({
      uploadedUrl,
      bodyImage: req.body.image,
      bodyGallery: req.body.gallery,
      existingImage: existing.image,
      existingGallery: existing.gallery,
    });

    const services = req.body.services !== undefined
      ? dedupeStrings(parseStringArray(req.body.services))
      : existing.services;

    const displayOrder = req.body.display_order !== undefined
      ? parseDisplayOrder(req.body.display_order, existing.display_order || 0)
      : (existing.display_order || 0);

    const result = await db.query(
      'UPDATE projects SET title = $1, category = $2, location = $3, image = $4, description = $5, details = $6, gallery = $7, services = $8, display_order = $9, updated_at = NOW() WHERE id = $10 RETURNING *',
      [
        title ?? existing.title,
        category ?? existing.category,
        location ?? existing.location,
        image,
        description ?? existing.description,
        details !== undefined ? details : existing.details,
        gallery.length > 0 ? gallery : null,
        Array.isArray(services) && services.length > 0 ? services : null,
        displayOrder,
        req.params.id,
      ]
    );

    invalidateProjectsCache();
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE project (Protected)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    invalidateProjectsCache();
    res.json({ message: 'Project deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
