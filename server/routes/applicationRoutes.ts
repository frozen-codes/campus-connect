import { Router } from 'express';
import { db } from '../db.ts';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

router.get('/my', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare(`
      SELECT a.*,
        j.title as job_title,
        j.job_type,
        j.category,
        j.location as job_location,
        j.compensation,
        j.deadline,
        c.name as company_name,
        c.brand_color as company_color,
        c.monogram as company_monogram
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE a.student_id = ?
      ORDER BY a.applied_at DESC, a.id DESC
    `)
    .all(req.user!.id);

  res.json({ applications: rows });
});

router.post('/', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
  const { jobId, coverNote } = req.body ?? {};
  const parsedJobId = Number(jobId);

  if (!Number.isInteger(parsedJobId) || parsedJobId <= 0) {
    res.status(400).json({ error: 'Valid job selection is required.' });
    return;
  }

  const job = db
    .prepare("SELECT id, title, status, min_cgpa FROM jobs WHERE id = ?")
    .get(parsedJobId) as { id: number; title: string; status: string; min_cgpa: number } | undefined;

  if (!job) {
    res.status(404).json({ error: 'Selected opportunity no longer exists.' });
    return;
  }

  if (job.status !== 'Open') {
    res.status(400).json({ error: 'Applications for this opportunity are closed.' });
    return;
  }

  const student = db
    .prepare('SELECT id, cgpa, resume_filename FROM users WHERE id = ?')
    .get(req.user!.id) as { id: number; cgpa: number; resume_filename: string };

  if (student.cgpa > 0 && student.cgpa < job.min_cgpa) {
    res.status(400).json({
      error: `Minimum CGPA requirement is ${job.min_cgpa.toFixed(1)} (your profile shows ${student.cgpa.toFixed(2)}).`,
    });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM applications WHERE job_id = ? AND student_id = ?')
    .get(parsedJobId, req.user!.id);

  if (existing) {
    res.status(409).json({ error: 'You have already applied for this opportunity.' });
    return;
  }

  const now = new Date().toISOString();
  const safeCover = typeof coverNote === 'string' ? coverNote.trim().slice(0, 1000) : '';

  const info = db
    .prepare(`
      INSERT INTO applications (job_id, student_id, status, cover_note, applied_at, updated_at)
      VALUES (?, ?, 'Applied', ?, ?, ?)
    `)
    .run(parsedJobId, req.user!.id, safeCover, now, now);

  const created = db.prepare('SELECT * FROM applications WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ application: created, message: `Application submitted for ${job.title}.` });
});

router.delete('/:id', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
  const appId = Number(req.params.id);
  if (!Number.isInteger(appId) || appId <= 0) {
    res.status(400).json({ error: 'Invalid application ID.' });
    return;
  }

  const existing = db
    .prepare('SELECT id, student_id, status FROM applications WHERE id = ?')
    .get(appId) as { id: number; student_id: number; status: string } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }

  if (existing.student_id !== req.user!.id) {
    res.status(403).json({ error: 'You can only withdraw your own applications.' });
    return;
  }

  if (existing.status !== 'Applied') {
    res.status(400).json({ error: 'Only applications with status "Applied" can be withdrawn.' });
    return;
  }

  db.prepare('DELETE FROM applications WHERE id = ?').run(appId);
  res.json({ message: 'Application withdrawn.' });
});

export default router;
