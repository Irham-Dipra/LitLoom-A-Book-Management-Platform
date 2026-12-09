// One place for the token signing key.
// On Vercel the key must be set; the old public fallback would let anyone forge a token.
// Elsewhere (local runs, the old Render server) a missing key falls back with a warning.
const LEGACY_FALLBACK = 'your-secret-key-here';

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  if (process.env.VERCEL) {
    throw new Error('JWT_SECRET is not set');
  }
  console.warn('JWT_SECRET is not set; using the development fallback key');
  JWT_SECRET = LEGACY_FALLBACK;
}

module.exports = { JWT_SECRET };
