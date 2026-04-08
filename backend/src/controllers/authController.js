const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { v4: uuid } = require('uuid');
const db      = require('../config/db');

/* ── helpers ─────────────────────────────────────────────── */
const signAccess = (userId) =>
  jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

const signRefresh = (userId) =>
  jwt.sign({ sub: userId }, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
  });

const saveRefreshToken = async (userId, token) => {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await db.query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at)
     VALUES ($1, $2, $3)
     ON CONFLICT DO NOTHING`,
    [userId, token, expiresAt]
  );
};

/* ── REGISTER ────────────────────────────────────────────── */
exports.register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length) {
    return res.status(409).json({ message: 'Email already in use' });
  }

  const hashed = await bcrypt.hash(password, 12);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3) RETURNING id, name, email, role`,
    [name.trim(), email.toLowerCase().trim(), hashed]
  );

  const user         = rows[0];
  const accessToken  = signAccess(user.id);
  const refreshToken = signRefresh(user.id);
  await saveRefreshToken(user.id, refreshToken);

  res.status(201).json({ user, accessToken, refreshToken });
};

/* ── LOGIN ───────────────────────────────────────────────── */
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password required' });
  }

  const { rows } = await db.query(
    'SELECT id, name, email, role, password FROM users WHERE email = $1',
    [email.toLowerCase().trim()]
  );
  const user = rows[0];

  if (!user || !user.password) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

  const accessToken  = signAccess(user.id);
  const refreshToken = signRefresh(user.id);
  await saveRefreshToken(user.id, refreshToken);

  const { password: _, ...safeUser } = user;
  res.json({ user: safeUser, accessToken, refreshToken });
};

/* ── REFRESH TOKEN ───────────────────────────────────────── */
exports.refreshToken = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ message: 'Refresh token required' });

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired refresh token' });
  }

  const { rows } = await db.query(
    `SELECT * FROM refresh_tokens
     WHERE token = $1 AND user_id = $2 AND expires_at > NOW()`,
    [refreshToken, decoded.sub]
  );
  if (!rows.length) return res.status(401).json({ message: 'Refresh token not found or expired' });

  const newAccess  = signAccess(decoded.sub);
  const newRefresh = signRefresh(decoded.sub);

  // rotate refresh token
  await db.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
  await saveRefreshToken(decoded.sub, newRefresh);

  res.json({ accessToken: newAccess, refreshToken: newRefresh });
};

/* ── LOGOUT ──────────────────────────────────────────────── */
exports.logout = async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await db.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
  }
  res.json({ message: 'Logged out successfully' });
};

/* ── ME ──────────────────────────────────────────────────── */
exports.me = async (req, res) => {
  const { rows } = await db.query(
    'SELECT id, name, email, role, avatar_url, created_at FROM users WHERE id = $1',
    [req.user.id]
  );
  res.json(rows[0]);
};

/* ── UPDATE PROFILE ──────────────────────────────────────── */
exports.updateProfile = async (req, res) => {
  const { name } = req.body;
  const { rows } = await db.query(
    `UPDATE users SET name = $1, updated_at = NOW()
     WHERE id = $2 RETURNING id, name, email, role, avatar_url`,
    [name, req.user.id]
  );
  res.json(rows[0]);
};

/* ── CHANGE PASSWORD ─────────────────────────────────────── */
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Both passwords required' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }

  const { rows } = await db.query(
    'SELECT password FROM users WHERE id = $1', [req.user.id]
  );
  const valid = await bcrypt.compare(currentPassword, rows[0].password);
  if (!valid) return res.status(401).json({ message: 'Current password is wrong' });

  const hashed = await bcrypt.hash(newPassword, 12);
  await db.query(
    'UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2',
    [hashed, req.user.id]
  );
  // invalidate all refresh tokens
  await db.query('DELETE FROM refresh_tokens WHERE user_id = $1', [req.user.id]);

  res.json({ message: 'Password updated. Please log in again.' });
};
