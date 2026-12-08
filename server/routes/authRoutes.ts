import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db, sanitizeUser } from '../db.ts';
import { requireAuth, signAuthToken, type AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

router.post('/register', (req, res) => {
  const { name, email, password, roll_number, department, graduation_year, cgpa, phone, skills } = req.body ?? {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid college email address.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const parsedCgpa = typeof cgpa === 'number' || typeof cgpa === 'string' ? Number(cgpa) : 0;
  if (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10) {
    res.status(400).json({ error: 'CGPA must be between 0.0 and 10.0.' });
    return;
  }

  const parsedGradYear = Number(graduation_year) || 2026;
  const skillArray = Array.isArray(skills)
    ? skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 25)
    : typeof skills === 'string'
      ? skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 25)
      : [];

  const passwordHash = bcrypt.hashSync(password, 10);

  const result = db
    .prepare(`
      INSERT INTO users (
        name, email, password_hash, role, roll_number, department, graduation_year, cgpa, phone, skills
      ) VALUES (?, ?, ?, 'student', ?, ?, ?, ?, ?, ?)
    `)
    .run(
      name.trim(),
      normalizedEmail,
      passwordHash,
      typeof roll_number === 'string' ? roll_number.trim() : '',
      typeof department === 'string' ? department.trim() : 'Computer Science',
      parsedGradYear,
      parsedCgpa,
      typeof phone === 'string' ? phone.trim() : '',
      JSON.stringify(skillArray)
    );

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid)) as Record<string, unknown>;
  const safeUser = sanitizeUser(userRow)!;
  const token = signAuthToken({
    id: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
    name: safeUser.name,
  });

  res.status(201).json({ token, user: safeUser });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!isValidEmail(email) || typeof password !== 'string' || password.length === 0) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const userRow = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(normalizedEmail) as Record<string, unknown> | undefined;

  if (!userRow || !bcrypt.compareSync(password, String(userRow.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const safeUser = sanitizeUser(userRow)!;
  const token = signAuthToken({
    id: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
    name: safeUser.name,
  });

  res.json({ token, user: safeUser });
});

router.post('/demo-student', (_req, res) => {
  const demoStudent = db
    .prepare("SELECT * FROM users WHERE role = 'student' ORDER BY id ASC LIMIT 1")
    .get() as Record<string, unknown> | undefined;

  if (!demoStudent) {
    res.status(404).json({ error: 'No sample student profile available.' });
    return;
  }

  const safeUser = sanitizeUser(demoStudent)!;
  const token = signAuthToken({
    id: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
    name: safeUser.name,
  });

  res.json({ token, user: safeUser });
});

router.get('/admin/status', (_req, res) => {
  const existingAdmin = db.prepare("SELECT id, email FROM users WHERE role = 'admin' LIMIT 1").get() as
    | { id: number; email: string }
    | undefined;
  const envPasscodeActive = Boolean(process.env.ADMIN_ACCESS_CODE && process.env.ADMIN_ACCESS_CODE.trim().length > 0);
  res.json({
    adminConfigured: Boolean(existingAdmin),
    envPasscodeActive,
  });
});

router.post('/admin/setup', (req, res) => {
  const envPasscode = process.env.ADMIN_ACCESS_CODE?.trim();
  if (envPasscode) {
    res.status(403).json({ error: 'Admin access is managed via environment passcode.' });
    return;
  }

  const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (existingAdmin) {
    res.status(403).json({ error: 'Placement Officer account is already configured. Please sign in.' });
    return;
  }

  const { name, email, password } = req.body ?? {};
  if (typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Officer name must be at least 2 characters.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid placement office email.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8) {
    res.status(400).json({ error: 'Officer password must be at least 8 characters.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const conflict = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (conflict) {
    res.status(409).json({ error: 'This email is already registered.' });
    return;
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(`
      INSERT INTO users (name, email, password_hash, role, department)
      VALUES (?, ?, ?, 'admin', 'Career & Placement Cell')
    `)
    .run(name.trim(), normalizedEmail, passwordHash);

  const adminRow = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid)) as Record<string, unknown>;
  const safeUser = sanitizeUser(adminRow)!;
  const token = signAuthToken({
    id: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
    name: safeUser.name,
  });

  res.status(201).json({ token, user: safeUser });
});

router.post('/admin/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof password !== 'string' || password.length === 0) {
    res.status(400).json({ error: 'Password or access passcode is required.' });
    return;
  }

  const envPasscode = process.env.ADMIN_ACCESS_CODE?.trim();
  if (envPasscode && password === envPasscode) {
    let adminRow = db.prepare("SELECT * FROM users WHERE role = 'admin' LIMIT 1").get() as
      | Record<string, unknown>
      | undefined;

    if (!adminRow) {
      const officerEmail = isValidEmail(email) ? email.trim().toLowerCase() : 'placement.office@campus.edu';
      const fallbackHash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);
      const result = db
        .prepare(`
          INSERT INTO users (name, email, password_hash, role, department)
          VALUES ('Placement Officer', ?, ?, 'admin', 'Career & Placement Cell')
        `)
        .run(officerEmail, fallbackHash);
      adminRow = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid)) as Record<string, unknown>;
    }

    const safeUser = sanitizeUser(adminRow)!;
    const token = signAuthToken({
      id: safeUser.id,
      email: safeUser.email,
      role: safeUser.role,
      name: safeUser.name,
    });
    res.json({ token, user: safeUser });
    return;
  }

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please provide your placement officer email and password.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const adminRow = db
    .prepare("SELECT * FROM users WHERE email = ? AND role = 'admin'")
    .get(normalizedEmail) as Record<string, unknown> | undefined;

  if (!adminRow || !bcrypt.compareSync(password, String(adminRow.password_hash))) {
    res.status(401).json({ error: 'Invalid placement officer credentials.' });
    return;
  }

  const safeUser = sanitizeUser(adminRow)!;
  const token = signAuthToken({
    id: safeUser.id,
    email: safeUser.email,
    role: safeUser.role,
    name: safeUser.name,
  });

  res.json({ token, user: safeUser });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const userRow = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(req.user!.id) as Record<string, unknown> | undefined;

  if (!userRow) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  res.json({ user: sanitizeUser(userRow) });
});

export default router;
