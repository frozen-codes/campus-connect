import { Router } from 'express';
import { db, sanitizeUser } from '../db.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

const VALID_STATUSES = ['Applied', 'Under Review', 'Shortlisted', 'Rejected', 'Selected'] as const;

router.use(requireAuth, requireRole('admin'));

router.get('/stats', (_req, res) => {
  const totalStudents = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get() as { c: number }).c;
  const totalCompanies = (db.prepare('SELECT COUNT(*) as c FROM companies').get() as { c: number }).c;
  const totalJobs = (db.prepare('SELECT COUNT(*) as c FROM jobs').get() as { c: number }).c;
  const openJobs = (db.prepare("SELECT COUNT(*) as c FROM jobs WHERE status = 'Open'").get() as { c: number }).c;
  const totalApplications = (db.prepare('SELECT COUNT(*) as c FROM applications').get() as { c: number }).c;
  const selectedStudents = (
    db.prepare("SELECT COUNT(*) as c FROM applications WHERE status = 'Selected'").get() as { c: number }
  ).c;
  const shortlistedStudents = (
    db.prepare("SELECT COUNT(*) as c FROM applications WHERE status = 'Shortlisted'").get() as { c: number }
  ).c;

  const statusBreakdown = db
    .prepare('SELECT status, COUNT(*) as count FROM applications GROUP BY status')
    .all() as Array<{ status: string; count: number }>;

  const categoryBreakdown = db
    .prepare(`
      SELECT j.category, COUNT(a.id) as count
      FROM jobs j
      LEFT JOIN applications a ON a.job_id = j.id
      GROUP BY j.category
      ORDER BY count DESC
    `)
    .all() as Array<{ category: string; count: number }>;

  const departmentBreakdown = db
    .prepare(`
      SELECT u.department,
        COUNT(DISTINCT u.id) as student_count,
        SUM(CASE WHEN a.status = 'Selected' THEN 1 ELSE 0 END) as selected_count,
        SUM(CASE WHEN a.status = 'Shortlisted' THEN 1 ELSE 0 END) as shortlisted_count
      FROM users u
      LEFT JOIN applications a ON a.student_id = u.id
      WHERE u.role = 'student'
      GROUP BY u.department
      ORDER BY student_count DESC
    `)
    .all() as Array<{ department: string; student_count: number; selected_count: number; shortlisted_count: number }>;

  res.json({
    summary: {
      totalStudents,
      totalCompanies,
      totalJobs,
      openJobs,
      totalApplications,
      selectedStudents,
      shortlistedStudents,
    },
    statusBreakdown,
    categoryBreakdown,
    departmentBreakdown,
  });
});

router.get('/students', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT u.*,
        (SELECT COUNT(*) FROM applications a WHERE a.student_id = u.id) as application_count,
        (SELECT COUNT(*) FROM applications a WHERE a.student_id = u.id AND a.status = 'Selected') as selected_count
      FROM users u
      WHERE u.role = 'student'
      ORDER BY u.created_at DESC, u.id DESC
    `)
    .all() as Array<Record<string, unknown>>;

  const students = rows.map((row) => ({
    ...sanitizeUser(row)!,
    application_count: Number(row.application_count || 0),
    selected_count: Number(row.selected_count || 0),
  }));

  res.json({ students });
});

router.patch('/students/:id', (req, res) => {
  const studentId = Number(req.params.id);
  if (!Number.isInteger(studentId) || studentId <= 0) {
    res.status(400).json({ error: 'Invalid student ID.' });
    return;
  }

  const existing = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'student'").get(studentId);
  if (!existing) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }

  const { placement_verified, cgpa, department } = req.body ?? {};
  if (typeof placement_verified === 'boolean') {
    db.prepare('UPDATE users SET placement_verified = ? WHERE id = ?').run(placement_verified ? 1 : 0, studentId);
  }
  if (cgpa !== undefined && !Number.isNaN(Number(cgpa)) && Number(cgpa) >= 0 && Number(cgpa) <= 10) {
    db.prepare('UPDATE users SET cgpa = ? WHERE id = ?').run(Number(cgpa), studentId);
  }
  if (typeof department === 'string' && department.trim()) {
    db.prepare('UPDATE users SET department = ? WHERE id = ?').run(department.trim(), studentId);
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as Record<string, unknown>;
  res.json({ student: sanitizeUser(updated) });
});

router.post('/companies', (req, res) => {
  const { name, industry, location, website, description, brand_color } = req.body ?? {};
  if (typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Company name is required.' });
    return;
  }
  if (typeof industry !== 'string' || !industry.trim()) {
    res.status(400).json({ error: 'Industry is required.' });
    return;
  }
  if (typeof location !== 'string' || !location.trim()) {
    res.status(400).json({ error: 'Location is required.' });
    return;
  }

  const words = name.trim().split(/\s+/);
  const monogram =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : name.trim().slice(0, 2).toUpperCase();

  let safeWebsite = '';
  if (typeof website === 'string' && website.trim()) {
    try {
      const url = new URL(website.trim());
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        safeWebsite = url.toString();
      }
    } catch {
      safeWebsite = '';
    }
  }

  const color = typeof brand_color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(brand_color) ? brand_color : '#1E3A8A';

  try {
    const info = db
      .prepare(`
        INSERT INTO companies (name, industry, location, website, description, brand_color, monogram)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        name.trim(),
        industry.trim(),
        location.trim(),
        safeWebsite,
        typeof description === 'string' ? description.trim() : '',
        color,
        monogram
      );

    const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ company });
  } catch {
    res.status(409).json({ error: 'A company with this name already exists.' });
  }
});

router.delete('/companies/:id', (req, res) => {
  const companyId = Number(req.params.id);
  if (!Number.isInteger(companyId) || companyId <= 0) {
    res.status(400).json({ error: 'Invalid company ID.' });
    return;
  }
  db.prepare('DELETE FROM companies WHERE id = ?').run(companyId);
  res.json({ message: 'Company removed.' });
});

router.post('/jobs', (req, res) => {
  const {
    company_id,
    title,
    job_type,
    category,
    location,
    compensation,
    required_skills,
    eligibility_criteria,
    min_cgpa,
    deadline,
    description,
    status,
  } = req.body ?? {};

  const parsedCompanyId = Number(company_id);
  if (!Number.isInteger(parsedCompanyId) || parsedCompanyId <= 0) {
    res.status(400).json({ error: 'Please select a valid company.' });
    return;
  }

  const companyExists = db.prepare('SELECT id FROM companies WHERE id = ?').get(parsedCompanyId);
  if (!companyExists) {
    res.status(404).json({ error: 'Selected company does not exist.' });
    return;
  }

  if (typeof title !== 'string' || title.trim().length < 2) {
    res.status(400).json({ error: 'Job title is required.' });
    return;
  }

  const validType = job_type === 'Full-Time' ? 'Full-Time' : 'Internship';
  const validStatus = status === 'Closed' ? 'Closed' : 'Open';
  const parsedCgpa = Number(min_cgpa) || 6.5;

  const skillsArr = Array.isArray(required_skills)
    ? required_skills.map((s) => String(s).trim()).filter(Boolean)
    : typeof required_skills === 'string'
      ? required_skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const info = db
    .prepare(`
      INSERT INTO jobs (
        company_id, title, job_type, category, location, compensation,
        required_skills, eligibility_criteria, min_cgpa, deadline, description, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      parsedCompanyId,
      title.trim(),
      validType,
      typeof category === 'string' && category.trim() ? category.trim() : 'Software Engineering',
      typeof location === 'string' && location.trim() ? location.trim() : 'Remote',
      typeof compensation === 'string' && compensation.trim() ? compensation.trim() : 'Competitive',
      JSON.stringify(skillsArr),
      typeof eligibility_criteria === 'string' && eligibility_criteria.trim()
        ? eligibility_criteria.trim()
        : 'Open to eligible final-year students.',
      parsedCgpa,
      typeof deadline === 'string' && deadline.trim() ? deadline.trim() : '2027-03-31',
      typeof description === 'string' && description.trim() ? description.trim() : 'Role description pending.',
      validStatus
    );

  const created = db.prepare('SELECT * FROM jobs WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ job: created });
});

router.put('/jobs/:id', (req, res) => {
  const jobId = Number(req.params.id);
  if (!Number.isInteger(jobId) || jobId <= 0) {
    res.status(400).json({ error: 'Invalid job ID.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Job posting not found.' });
    return;
  }

  const {
    title,
    job_type,
    category,
    location,
    compensation,
    required_skills,
    eligibility_criteria,
    min_cgpa,
    deadline,
    description,
    status,
  } = req.body ?? {};

  const skillsArr = Array.isArray(required_skills)
    ? required_skills.map((s) => String(s).trim()).filter(Boolean)
    : typeof required_skills === 'string'
      ? required_skills.split(',').map((s) => s.trim()).filter(Boolean)
      : JSON.parse(String(existing.required_skills || '[]'));

  db.prepare(`
    UPDATE jobs SET
      title = ?,
      job_type = ?,
      category = ?,
      location = ?,
      compensation = ?,
      required_skills = ?,
      eligibility_criteria = ?,
      min_cgpa = ?,
      deadline = ?,
      description = ?,
      status = ?
    WHERE id = ?
  `).run(
    typeof title === 'string' && title.trim() ? title.trim() : String(existing.title),
    job_type === 'Full-Time' || job_type === 'Internship' ? job_type : String(existing.job_type),
    typeof category === 'string' && category.trim() ? category.trim() : String(existing.category),
    typeof location === 'string' && location.trim() ? location.trim() : String(existing.location),
    typeof compensation === 'string' && compensation.trim() ? compensation.trim() : String(existing.compensation),
    JSON.stringify(skillsArr),
    typeof eligibility_criteria === 'string' && eligibility_criteria.trim()
      ? eligibility_criteria.trim()
      : String(existing.eligibility_criteria),
    min_cgpa !== undefined && !Number.isNaN(Number(min_cgpa)) ? Number(min_cgpa) : Number(existing.min_cgpa),
    typeof deadline === 'string' && deadline.trim() ? deadline.trim() : String(existing.deadline),
    typeof description === 'string' && description.trim() ? description.trim() : String(existing.description),
    status === 'Closed' || status === 'Open' ? status : String(existing.status),
    jobId
  );

  const updated = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  res.json({ job: updated });
});

router.delete('/jobs/:id', (req, res) => {
  const jobId = Number(req.params.id);
  if (!Number.isInteger(jobId) || jobId <= 0) {
    res.status(400).json({ error: 'Invalid job ID.' });
    return;
  }

  db.prepare('DELETE FROM jobs WHERE id = ?').run(jobId);
  res.json({ message: 'Job posting deleted.' });
});

router.get('/applications', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT a.*,
        j.title as job_title,
        j.job_type,
        j.category,
        c.name as company_name,
        u.name as student_name,
        u.email as student_email,
        u.roll_number as student_roll,
        u.department as student_department,
        u.cgpa as student_cgpa,
        u.resume_filename as student_resume_filename,
        u.resume_original_name as student_resume_name
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN companies c ON c.id = j.company_id
      JOIN users u ON u.id = a.student_id
      ORDER BY a.updated_at DESC, a.id DESC
    `)
    .all() as Array<Record<string, unknown>>;

  const applications = rows.map((row) => ({
    ...row,
    has_resume: Boolean(row.student_resume_filename),
  }));

  res.json({ applications });
});

router.patch('/applications/:id/status', (req, res) => {
  const appId = Number(req.params.id);
  if (!Number.isInteger(appId) || appId <= 0) {
    res.status(400).json({ error: 'Invalid application ID.' });
    return;
  }

  const { status, officer_note } = req.body ?? {};
  if (!VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid status value.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM applications WHERE id = ?').get(appId);
  if (!existing) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE applications SET
      status = ?,
      officer_note = ?,
      updated_at = ?
    WHERE id = ?
  `).run(status, typeof officer_note === 'string' ? officer_note.trim().slice(0, 500) : '', now, appId);

  const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(appId);
  res.json({ application: updated });
});

export default router;
