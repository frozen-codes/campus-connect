import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { db, sanitizeUser, UPLOADS_DIR } from '../db.ts';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf' && !file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(new Error('Only PDF files are accepted for resumes.'));
      return;
    }
    cb(null, true);
  },
});

function sanitizeHttpUrl(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return '';
  const trimmed = value.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function computeProfileCompletion(user: ReturnType<typeof sanitizeUser>): number {
  if (!user) return 0;
  let score = 0;
  if (user.name) score += 15;
  if (user.roll_number) score += 10;
  if (user.department) score += 10;
  if (user.cgpa > 0) score += 15;
  if (user.phone) score += 10;
  if (user.skills.length >= 2) score += 15;
  if (user.bio.trim().length >= 20) score += 10;
  if (user.has_resume) score += 15;
  return Math.min(100, score);
}

router.get('/dashboard', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
  const studentRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
  const student = sanitizeUser(studentRow)!;

  const openJobsCount = (
    db.prepare("SELECT COUNT(*) as count FROM jobs WHERE status = 'Open'").get() as { count: number }
  ).count;

  const appCounts = db
    .prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'Shortlisted' THEN 1 ELSE 0 END) as shortlisted,
        SUM(CASE WHEN status = 'Selected' THEN 1 ELSE 0 END) as selected,
        SUM(CASE WHEN status = 'Under Review' THEN 1 ELSE 0 END) as under_review
      FROM applications
      WHERE student_id = ?
    `)
    .get(student.id) as { total: number; shortlisted: number | null; selected: number | null; under_review: number | null };

  const recentJobsRaw = db
    .prepare(`
      SELECT j.*, c.name as company_name, c.industry as company_industry, c.brand_color as company_color, c.monogram as company_monogram
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE j.status = 'Open'
      ORDER BY j.created_at DESC, j.id DESC
      LIMIT 6
    `)
    .all() as Array<Record<string, unknown>>;

  const appliedJobIds = new Set(
    (
      db.prepare('SELECT job_id FROM applications WHERE student_id = ?').all(student.id) as Array<{ job_id: number }>
    ).map((r) => r.job_id)
  );

  const recentJobs = recentJobsRaw.map((j) => ({
    ...j,
    required_skills: JSON.parse(String(j.required_skills || '[]')),
    has_applied: appliedJobIds.has(Number(j.id)),
  }));

  res.json({
    profileCompletion: computeProfileCompletion(student),
    stats: {
      availableOpportunities: openJobsCount,
      applicationsSubmitted: appCounts.total || 0,
      shortlistedCount: appCounts.shortlisted || 0,
      selectedCount: appCounts.selected || 0,
      underReviewCount: appCounts.under_review || 0,
    },
    recentJobs,
  });
});

router.put('/profile', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
  const { name, roll_number, department, graduation_year, cgpa, phone, skills, bio, linkedin_url, portfolio_url } =
    req.body ?? {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }

  const parsedCgpa = Number(cgpa);
  if (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10) {
    res.status(400).json({ error: 'CGPA must be a number between 0 and 10.' });
    return;
  }

  const parsedGradYear = Number(graduation_year) || 2026;
  const skillArray = Array.isArray(skills)
    ? skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 30)
    : typeof skills === 'string'
      ? skills.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 30)
      : [];

  db.prepare(`
    UPDATE users SET
      name = ?,
      roll_number = ?,
      department = ?,
      graduation_year = ?,
      cgpa = ?,
      phone = ?,
      skills = ?,
      bio = ?,
      linkedin_url = ?,
      portfolio_url = ?
    WHERE id = ?
  `).run(
    name.trim(),
    typeof roll_number === 'string' ? roll_number.trim() : '',
    typeof department === 'string' ? department.trim() : '',
    parsedGradYear,
    parsedCgpa,
    typeof phone === 'string' ? phone.trim() : '',
    JSON.stringify(skillArray),
    typeof bio === 'string' ? bio.trim().slice(0, 2000) : '',
    sanitizeHttpUrl(linkedin_url),
    sanitizeHttpUrl(portfolio_url),
    req.user!.id
  );

  const updatedRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
  const safeUser = sanitizeUser(updatedRow)!;

  res.json({
    user: safeUser,
    profileCompletion: computeProfileCompletion(safeUser),
  });
});

router.post(
  '/resume',
  requireAuth,
  requireRole('student'),
  (req, res, next) => {
    upload.single('resume')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Resume upload failed.' });
        return;
      }
      next();
    });
  },
  (req: AuthenticatedRequest, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a PDF file to upload.' });
      return;
    }

    // Verify PDF magic header
    if (file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      res.status(400).json({ error: 'Invalid PDF file. Please upload a valid PDF document.' });
      return;
    }

    const existing = db
      .prepare('SELECT resume_filename FROM users WHERE id = ?')
      .get(req.user!.id) as { resume_filename: string } | undefined;

    const generatedName = `resume_${req.user!.id}_${crypto.randomUUID()}.pdf`;
    const targetPath = path.resolve(UPLOADS_DIR, generatedName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, file.buffer);

    if (existing?.resume_filename) {
      const oldPath = path.resolve(UPLOADS_DIR, path.basename(existing.resume_filename));
      if (oldPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(oldPath)) {
        try {
          fs.unlinkSync(oldPath);
        } catch {
          // Ignore non-fatal cleanup error
        }
      }
    }

    const uploadedAt = new Date().toISOString();
    const safeOriginalName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');

    db.prepare(`
      UPDATE users SET
        resume_filename = ?,
        resume_original_name = ?,
        resume_uploaded_at = ?
      WHERE id = ?
    `).run(generatedName, safeOriginalName, uploadedAt, req.user!.id);

    const updatedRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
    const safeUser = sanitizeUser(updatedRow)!;

    res.json({
      user: safeUser,
      profileCompletion: computeProfileCompletion(safeUser),
      message: 'Resume uploaded successfully.',
    });
  }
);

router.get('/resumes/:studentId', requireAuth, (req: AuthenticatedRequest, res) => {
  const targetId = Number(req.params.studentId);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    res.status(400).json({ error: 'Invalid student ID.' });
    return;
  }

  if (req.user!.role !== 'admin' && req.user!.id !== targetId) {
    res.status(403).json({ error: 'You are not authorized to access this resume.' });
    return;
  }

  const row = db
    .prepare('SELECT resume_filename, resume_original_name FROM users WHERE id = ?')
    .get(targetId) as { resume_filename: string; resume_original_name: string } | undefined;

  if (!row || !row.resume_filename) {
    res.status(404).json({ error: 'No resume uploaded for this student.' });
    return;
  }

  const filePath = path.resolve(UPLOADS_DIR, path.basename(row.resume_filename));
  if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Resume file not found on server.' });
    return;
  }

  const downloadName = row.resume_original_name || 'student_resume.pdf';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
  res.sendFile(filePath);
});

export default router;
