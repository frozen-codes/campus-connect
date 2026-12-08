import { Router } from 'express';
import { db } from '../db.ts';
import { optionalAuth, type AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

router.get('/stats/public', (_req, res) => {
  const openJobs = (db.prepare("SELECT COUNT(*) as c FROM jobs WHERE status = 'Open'").get() as { c: number }).c;
  const companies = (db.prepare('SELECT COUNT(*) as c FROM companies').get() as { c: number }).c;
  const students = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get() as { c: number }).c;
  const placements = (
    db.prepare("SELECT COUNT(*) as c FROM applications WHERE status IN ('Selected', 'Shortlisted')").get() as { c: number }
  ).c;

  res.json({
    openJobs,
    companies,
    students,
    placements,
  });
});

router.get('/companies', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT c.*,
        (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.id AND j.status = 'Open') as open_roles
      FROM companies c
      ORDER BY c.name ASC
    `)
    .all();

  res.json({ companies: rows });
});

router.get('/jobs', optionalAuth, (req: AuthenticatedRequest, res) => {
  const { search, category, jobType, location, companyId, includeClosed } = req.query;

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (!(req.user?.role === 'admin' && includeClosed === 'true')) {
    conditions.push("j.status = 'Open'");
  }

  if (typeof search === 'string' && search.trim()) {
    const term = `%${search.trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(j.title) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(j.required_skills) LIKE ? OR LOWER(j.location) LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  if (typeof category === 'string' && category.trim() && category !== 'All') {
    conditions.push('j.category = ?');
    params.push(category.trim());
  }

  if (typeof jobType === 'string' && jobType.trim() && jobType !== 'All') {
    conditions.push('j.job_type = ?');
    params.push(jobType.trim());
  }

  if (typeof location === 'string' && location.trim() && location !== 'All') {
    conditions.push('LOWER(j.location) LIKE ?');
    params.push(`%${location.trim().toLowerCase()}%`);
  }

  if (typeof companyId === 'string' && Number(companyId) > 0) {
    conditions.push('j.company_id = ?');
    params.push(Number(companyId));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(`
      SELECT j.*,
        c.name as company_name,
        c.industry as company_industry,
        c.location as company_hq,
        c.website as company_website,
        c.description as company_description,
        c.brand_color as company_color,
        c.monogram as company_monogram,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) as applicant_count
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      ${whereClause}
      ORDER BY j.status ASC, j.id DESC
    `)
    .all(...params) as Array<Record<string, unknown>>;

  let appliedJobIds = new Set<number>();
  if (req.user?.role === 'student') {
    const appRows = db
      .prepare('SELECT job_id FROM applications WHERE student_id = ?')
      .all(req.user.id) as Array<{ job_id: number }>;
    appliedJobIds = new Set(appRows.map((a) => a.job_id));
  }

  const jobs = rows.map((row) => ({
    ...row,
    required_skills: JSON.parse(String(row.required_skills || '[]')),
    has_applied: appliedJobIds.has(Number(row.id)),
  }));

  res.json({ jobs });
});

router.get('/jobs/:id', optionalAuth, (req: AuthenticatedRequest, res) => {
  const jobId = Number(req.params.id);
  if (!Number.isInteger(jobId) || jobId <= 0) {
    res.status(400).json({ error: 'Invalid job ID.' });
    return;
  }

  const row = db
    .prepare(`
      SELECT j.*,
        c.name as company_name,
        c.industry as company_industry,
        c.location as company_hq,
        c.website as company_website,
        c.description as company_description,
        c.brand_color as company_color,
        c.monogram as company_monogram,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) as applicant_count
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE j.id = ?
    `)
    .get(jobId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }

  let application: Record<string, unknown> | null = null;
  if (req.user?.role === 'student') {
    application =
      (db
        .prepare('SELECT * FROM applications WHERE job_id = ? AND student_id = ?')
        .get(jobId, req.user.id) as Record<string, unknown> | undefined) ?? null;
  }

  res.json({
    job: {
      ...row,
      required_skills: JSON.parse(String(row.required_skills || '[]')),
      has_applied: Boolean(application),
      my_application: application,
    },
  });
});

export default router;
