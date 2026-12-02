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
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    const cached = getCached(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const columns = isSummary
      ? 'id, title, category, location, image, description, created_at'
      : '*';
    const result = await db.query(`SELECT ${columns} FROM projects ORDER BY id ASC`);
    setCached(cacheKey, result.rows);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET single project (Public)
router.get('/:id', async (req, res) => {
  const cacheKey = `detail:${req.params.id}`;
  try {
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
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

  let image;
  try {
    image = await resolveUploadedImage(req.file, req.body.image);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  try {
    const result = await db.query(
      'INSERT INTO projects (title, category, location, image, description, details) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [title, category, location, image, description, details || description || '']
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
    let image;
    try {
      image = req.file
        ? await resolveUploadedImage(req.file, req.body.image)
        : (req.body.image !== undefined && req.body.image !== '' ? req.body.image : existing.image);
    } catch (err) {
      return res.status(err.status || 500).json({ message: err.message });
    }

    const result = await db.query(
      'UPDATE projects SET title = $1, category = $2, location = $3, image = $4, description = $5, details = $6, updated_at = NOW() WHERE id = $7 RETURNING *',
      [
        title ?? existing.title,
        category ?? existing.category,
        location ?? existing.location,
        image,
        description ?? existing.description,
        details !== undefined ? details : existing.details,
        req.params.id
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
