const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Shared JWT secret. Never fall back to a hard-coded value: this code lives in
// a public repo, so a constant fallback would let anyone forge admin tokens.
// If JWT_SECRET is missing we use a random per-boot secret instead — tokens
// cannot be forged from the source, but sessions will not survive restarts
// until JWT_SECRET is properly set.
let randomSecret = null;
const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!randomSecret) {
    randomSecret = crypto.randomBytes(32).toString('hex');
    console.error(
      '[AUTH] JWT_SECRET is not set — using a random per-boot secret. ' +
      'Admin sessions will not survive restarts. Set JWT_SECRET in the environment.'
    );
  }
  return randomSecret;
};

const verifyToken = (req, res, next) => {
  // Get token from header
  const authHeader = req.header('Authorization');
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = decoded; // Add user payload to request
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

module.exports = verifyToken;
module.exports.getJwtSecret = getJwtSecret;
