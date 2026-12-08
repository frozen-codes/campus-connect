import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'campusconnect.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function createMinimalPdfBuffer(title: string, lines: string[]): Buffer {
  const escapePdfText = (str: string) =>
    str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, ' ');

  const textOps: string[] = [
    'BT',
    '/F1 16 Tf',
    '50 750 Td',
    `(${escapePdfText(title)}) Tj`,
    '/F1 10 Tf',
    '0 -24 Td',
  ];

  for (const line of lines) {
    textOps.push(`(${escapePdfText(line)}) Tj`);
    textOps.push('0 -16 Td');
  }
  textOps.push('ET');

  const streamContent = textOps.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'admin')),
      roll_number TEXT DEFAULT '',
      department TEXT DEFAULT '',
      graduation_year INTEGER DEFAULT 2026,
      cgpa REAL DEFAULT 0,
      phone TEXT DEFAULT '',
      skills TEXT DEFAULT '[]',
      bio TEXT DEFAULT '',
      linkedin_url TEXT DEFAULT '',
      portfolio_url TEXT DEFAULT '',
      resume_filename TEXT DEFAULT '',
      resume_original_name TEXT DEFAULT '',
      resume_uploaded_at TEXT DEFAULT '',
      placement_verified INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      industry TEXT NOT NULL,
      location TEXT NOT NULL,
      website TEXT DEFAULT '',
      description TEXT DEFAULT '',
      brand_color TEXT DEFAULT '#1E40AF',
      monogram TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      job_type TEXT NOT NULL CHECK(job_type IN ('Internship', 'Full-Time')),
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      compensation TEXT NOT NULL,
      required_skills TEXT NOT NULL DEFAULT '[]',
      eligibility_criteria TEXT NOT NULL,
      min_cgpa REAL NOT NULL DEFAULT 6.5,
      deadline TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open' CHECK(status IN ('Open', 'Closed')),
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Applied' CHECK(status IN ('Applied', 'Under Review', 'Shortlisted', 'Rejected', 'Selected')),
      cover_note TEXT DEFAULT '',
      officer_note TEXT DEFAULT '',
      applied_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(job_id, student_id),
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  seedSampleData();
}

function seedSampleData() {
  const companyCount = db.prepare('SELECT COUNT(*) as count FROM companies').get() as { count: number };
  if (companyCount.count > 0) {
    return;
  }

  const insertCompany = db.prepare(`
    INSERT INTO companies (name, industry, location, website, description, brand_color, monogram)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const companies = [
    [
      'Northstar Analytics',
      'Data & Business Intelligence',
      'Bengaluru, India',
      'https://northstaranalytics.example.com',
      'Enterprise telemetry, forecasting, and SQL analytics platforms serving retail and logistics teams.',
      '#1E3A8A',
      'NA',
    ],
    [
      'Meridian Cloud Systems',
      'Cloud Infrastructure & SaaS',
      'Hyderabad, India',
      'https://meridiancloud.example.com',
      'Distributed backend microservices, developer APIs, and scalable multi-region cloud tooling.',
      '#0F4C81',
      'MC',
    ],
    [
      'Horizon AI Studio',
      'Applied Machine Learning',
      'Pune, India',
      'https://horizonai.example.com',
      'Applied computer vision and natural language research lab building production ML pipelines.',
      '#1D4ED8',
      'HA',
    ],
    [
      'Crescent Webworks',
      'Digital Product Engineering',
      'Remote / Mumbai',
      'https://crescentweb.example.com',
      'Modern web applications, accessible design systems, and full-stack TypeScript commerce platforms.',
      '#0369A1',
      'CW',
    ],
    [
      'FinPulse Technologies',
      'FinTech & Payments',
      'Gurugram, India',
      'https://finpulse.example.com',
      'Automated reconciliation, merchant treasury dashboards, and real-time payment risk scoring.',
      '#1E293B',
      'FP',
    ],
    [
      'BlueRidge Commerce',
      'Growth & E-Commerce',
      'Chennai, India',
      'https://blueridge.example.com',
      'Omnichannel consumer retail brand driven by lifecycle analytics and performance marketing.',
      '#2563EB',
      'BC',
    ],
  ];

  const companyIds: number[] = [];
  for (const c of companies) {
    const info = insertCompany.run(...c);
    companyIds.push(Number(info.lastInsertRowid));
  }

  const insertJob = db.prepare(`
    INSERT INTO jobs (company_id, title, job_type, category, location, compensation, required_skills, eligibility_criteria, min_cgpa, deadline, description, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const jobs = [
    [
      companyIds[0],
      'Data Analyst Intern',
      'Internship',
      'Data & Analytics',
      'Bengaluru (Hybrid)',
      'INR 30,000 / month',
      JSON.stringify(['SQL', 'Python', 'Excel', 'Tableau', 'Statistics']),
      'Final-year or pre-final B.Tech / B.Sc / MCA students with strong SQL querying and exploratory data analysis fundamentals.',
      7.0,
      '2027-02-15',
      'Join the Business Intelligence squad at Northstar Analytics to build weekly cohort retention models, clean telemetry tables, and automate executive KPI reports.',
      'Open',
    ],
    [
      companyIds[1],
      'Python Developer Intern',
      'Internship',
      'Backend Engineering',
      'Hyderabad (On-site)',
      'INR 35,000 / month',
      JSON.stringify(['Python', 'FastAPI', 'PostgreSQL', 'REST APIs', 'Git']),
      'Open to CSE, IT, and ECE undergraduates graduating in 2026 or 2027 with working knowledge of Python APIs.',
      7.2,
      '2027-02-28',
      'Assist backend engineers in building asynchronous data ingestion workers, REST endpoints, and automated pytest integration suites for Meridian Cloud.',
      'Open',
    ],
    [
      companyIds[3],
      'Web Developer Intern',
      'Internship',
      'Web Development',
      'Remote',
      'INR 25,000 / month',
      JSON.stringify(['HTML5', 'CSS3', 'JavaScript', 'React', 'Node.js']),
      'Any undergraduate stream with a portfolio of at least two deployed web applications.',
      6.5,
      '2027-03-05',
      'Collaborate with product designers at Crescent Webworks to implement responsive React interfaces, REST integrations, and accessible component libraries.',
      'Open',
    ],
    [
      companyIds[2],
      'Machine Learning Intern',
      'Internship',
      'AI & Machine Learning',
      'Pune (Hybrid)',
      'INR 40,000 / month',
      JSON.stringify(['Python', 'PyTorch', 'Scikit-Learn', 'NLP', 'Pandas']),
      'Strong mathematical foundation in linear algebra and probability; prior academic or hackathon ML project required.',
      7.8,
      '2027-02-20',
      'Work closely with applied researchers at Horizon AI Studio to benchmark document classification models, curate evaluation datasets, and optimize inference latency.',
      'Open',
    ],
    [
      companyIds[4],
      'Software Developer',
      'Full-Time',
      'Software Engineering',
      'Gurugram (On-site)',
      'INR 12.5 LPA',
      JSON.stringify(['Java', 'TypeScript', 'Node.js', 'SQL', 'System Design']),
      'Final-year B.Tech / B.E. / MCA students graduating in 2026 with zero active backlogs.',
      7.5,
      '2027-01-30',
      'Design and ship resilient payment settlement services and internal reconciliation tooling with FinPulse Technologies core engineering.',
      'Open',
    ],
    [
      companyIds[5],
      'Digital Marketing Intern',
      'Internship',
      'Marketing & Growth',
      'Chennai (Hybrid)',
      'INR 20,000 / month',
      JSON.stringify(['SEO', 'Google Analytics', 'Content Strategy', 'Copywriting', 'Excel']),
      'Open to BBA, MBA, and engineering students interested in performance marketing and funnel analytics.',
      6.0,
      '2027-03-10',
      'Support campaign attribution analysis, search keyword audits, and email lifecycle experiments for BlueRidge Commerce seasonal launches.',
      'Open',
    ],
    [
      companyIds[1],
      'Cloud Infrastructure Engineer',
      'Full-Time',
      'Cloud & DevOps',
      'Hyderabad (Hybrid)',
      'INR 11.0 LPA',
      JSON.stringify(['Linux', 'Docker', 'AWS', 'CI/CD', 'Networking']),
      'CSE / IT / ECE 2026 graduates familiar with containerization and Linux shell scripting.',
      7.0,
      '2027-02-18',
      'Maintain automated deployment pipelines, observability dashboards, and container orchestration clusters for Meridian Cloud production workloads.',
      'Open',
    ],
    [
      companyIds[3],
      'Frontend Product Engineer',
      'Full-Time',
      'Web Development',
      'Mumbai (Hybrid)',
      'INR 10.5 LPA',
      JSON.stringify(['TypeScript', 'React', 'Tailwind CSS', 'REST APIs', 'Testing']),
      '2026 graduates with strong JavaScript fundamentals and clean UI engineering habits.',
      6.8,
      '2027-02-25',
      'Own end-to-end client architecture, state management, and performance optimization for enterprise SaaS portals at Crescent Webworks.',
      'Open',
    ],
    [
      companyIds[4],
      'Cybersecurity Analyst Intern',
      'Internship',
      'Security',
      'Gurugram (On-site)',
      'INR 32,000 / month',
      JSON.stringify(['Network Security', 'OWASP', 'Python', 'Linux', 'SIEM']),
      'CSE / IT students with knowledge of web application security fundamentals and TCP/IP.',
      7.0,
      '2027-03-12',
      'Assist FinPulse security engineers with vulnerability triage, API security audits, and automated log anomaly detection.',
      'Open',
    ],
    [
      companyIds[0],
      'Business Analytics Associate',
      'Full-Time',
      'Data & Analytics',
      'Bengaluru (On-site)',
      'INR 9.5 LPA',
      JSON.stringify(['SQL', 'Power BI', 'Python', 'Data Modeling', 'Communication']),
      'Final-year B.Tech, B.Sc, or MBA students with strong analytical problem-solving skills.',
      7.0,
      '2027-03-01',
      'Translate stakeholder requirements into structured SQL data marts and executive dashboards across supply-chain client accounts.',
      'Open',
    ],
    [
      companyIds[2],
      'Data Engineering Intern',
      'Internship',
      'Data & Analytics',
      'Pune (Remote)',
      'INR 32,000 / month',
      JSON.stringify(['Python', 'SQL', 'ETL', 'Airflow', 'Docker']),
      'Pre-final and final-year students comfortable writing modular Python data scripts.',
      7.2,
      '2027-03-18',
      'Build repeatable ETL pipelines and schema validation checks that feed model training clusters at Horizon AI Studio.',
      'Open',
    ],
    [
      companyIds[5],
      'QA Automation Intern',
      'Internship',
      'Software Engineering',
      'Chennai (On-site)',
      'INR 22,000 / month',
      JSON.stringify(['JavaScript', 'Playwright', 'Selenium', 'API Testing', 'Git']),
      'Undergraduate students in CSE, IT, or BCA graduating in 2026 or 2027.',
      6.5,
      '2027-03-22',
      'Write end-to-end browser test suites and API regression checks for BlueRidge Commerce storefront checkout flows.',
      'Open',
    ],
  ];

  const jobIds: number[] = [];
  for (const j of jobs) {
    const info = insertJob.run(...j);
    jobIds.push(Number(info.lastInsertRowid));
  }

  // Generate sample student accounts (with random high-entropy placeholder hashes since demo login uses /api/auth/demo-student)
  const sampleStudents = [
    {
      name: 'Ananya Sharma',
      email: 'ananya.sharma@campus.edu',
      roll_number: 'CS2026-014',
      department: 'Computer Science',
      graduation_year: 2026,
      cgpa: 8.92,
      phone: '+91 98450 11204',
      skills: ['Python', 'React', 'SQL', 'TypeScript', 'Node.js', 'Pandas'],
      bio: 'Final-year Computer Science student focused on full-stack web applications and applied data analytics. Built an automated attendance tracker and campus course scheduler.',
      linkedin_url: 'https://linkedin.com/in/ananya-sharma-campus',
      portfolio_url: 'https://github.com/ananyasharma',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan.kulkarni@campus.edu',
      roll_number: 'CS2026-028',
      department: 'Computer Science',
      graduation_year: 2026,
      cgpa: 8.65,
      phone: '+91 98220 44318',
      skills: ['Java', 'Node.js', 'SQL', 'System Design', 'Docker', 'AWS'],
      bio: 'Backend engineering enthusiast passionate about distributed APIs, database indexing, and cloud deployments.',
      linkedin_url: 'https://linkedin.com/in/rohan-kulkarni',
      portfolio_url: 'https://github.com/rohankulkarni',
    },
    {
      name: 'Meera Nair',
      email: 'meera.nair@campus.edu',
      roll_number: 'DS2026-007',
      department: 'Data Science',
      graduation_year: 2026,
      cgpa: 9.15,
      phone: '+91 97401 33920',
      skills: ['Python', 'PyTorch', 'Scikit-Learn', 'SQL', 'Tableau', 'Statistics'],
      bio: 'Data Science major specializing in NLP classification and predictive modeling. Published undergraduate capstone on transit delay forecasting.',
      linkedin_url: 'https://linkedin.com/in/meera-nair',
      portfolio_url: 'https://github.com/meeranair',
    },
    {
      name: 'Arjun Mehta',
      email: 'arjun.mehta@campus.edu',
      roll_number: 'IT2026-041',
      department: 'Information Technology',
      graduation_year: 2026,
      cgpa: 7.85,
      phone: '+91 99104 77812',
      skills: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS', 'Git'],
      bio: 'Frontend developer creating accessible web interfaces and interactive student club portals.',
      linkedin_url: 'https://linkedin.com/in/arjun-mehta',
      portfolio_url: 'https://github.com/arjunmehta',
    },
    {
      name: 'Priya Deshmukh',
      email: 'priya.deshmukh@campus.edu',
      roll_number: 'EC2026-019',
      department: 'Electronics & Comm',
      graduation_year: 2026,
      cgpa: 8.21,
      phone: '+91 98192 55041',
      skills: ['Python', 'FastAPI', 'PostgreSQL', 'Linux', 'Docker', 'REST APIs'],
      bio: 'ECE senior transitioning into backend systems and embedded telemetry platforms.',
      linkedin_url: 'https://linkedin.com/in/priya-deshmukh',
      portfolio_url: '',
    },
    {
      name: 'Kabir Verma',
      email: 'kabir.verma@campus.edu',
      roll_number: 'BA2026-011',
      department: 'Business Analytics',
      graduation_year: 2026,
      cgpa: 8.05,
      phone: '+91 98711 66409',
      skills: ['SQL', 'Power BI', 'Excel', 'Google Analytics', 'SEO', 'Communication'],
      bio: 'Business Analytics student experienced in cohort funnels, marketing attribution, and executive reporting.',
      linkedin_url: 'https://linkedin.com/in/kabir-verma',
      portfolio_url: '',
    },
    {
      name: 'Sneha Iyer',
      email: 'sneha.iyer@campus.edu',
      roll_number: 'CS2027-052',
      department: 'Computer Science',
      graduation_year: 2027,
      cgpa: 8.74,
      phone: '+91 98409 21873',
      skills: ['Python', 'SQL', 'ETL', 'Airflow', 'Pandas', 'Git'],
      bio: 'Pre-final year CSE student focusing on data pipelines, SQL optimization, and hackathon prototyping.',
      linkedin_url: 'https://linkedin.com/in/sneha-iyer',
      portfolio_url: 'https://github.com/snehaiyer',
    },
    {
      name: 'Devansh Patel',
      email: 'devansh.patel@campus.edu',
      roll_number: 'IT2026-033',
      department: 'Information Technology',
      graduation_year: 2026,
      cgpa: 7.42,
      phone: '+91 98982 14095',
      skills: ['Network Security', 'OWASP', 'Linux', 'Python', 'Playwright', 'API Testing'],
      bio: 'IT senior focused on application security auditing, OWASP Top 10 testing, and automated QA scripts.',
      linkedin_url: 'https://linkedin.com/in/devansh-patel',
      portfolio_url: '',
    },
    {
      name: 'Ishita Banerjee',
      email: 'ishita.banerjee@campus.edu',
      roll_number: 'CS2026-063',
      department: 'Computer Science',
      graduation_year: 2026,
      cgpa: 8.48,
      phone: '+91 98301 90452',
      skills: ['TypeScript', 'React', 'Node.js', 'REST APIs', 'Tailwind CSS', 'Testing'],
      bio: 'Full-stack TypeScript engineer passionate about clean architecture and responsive enterprise interfaces.',
      linkedin_url: 'https://linkedin.com/in/ishita-banerjee',
      portfolio_url: 'https://github.com/ishitabanerjee',
    },
    {
      name: 'Vikramaditya Rao',
      email: 'vikram.rao@campus.edu',
      roll_number: 'DS2027-016',
      department: 'Data Science',
      graduation_year: 2027,
      cgpa: 7.95,
      phone: '+91 97014 88321',
      skills: ['Python', 'SQL', 'Excel', 'Scikit-Learn', 'Power BI'],
      bio: 'Junior Data Science undergraduate exploring predictive churn models and statistical visualization.',
      linkedin_url: 'https://linkedin.com/in/vikram-rao',
      portfolio_url: '',
    },
  ];

  const insertStudent = db.prepare(`
    INSERT INTO users (
      name, email, password_hash, role, roll_number, department, graduation_year, cgpa,
      phone, skills, bio, linkedin_url, portfolio_url, resume_filename, resume_original_name, resume_uploaded_at
    ) VALUES (?, ?, ?, 'student', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const studentIds: number[] = [];
  const placeholderHash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);

  sampleStudents.forEach((s, idx) => {
    const resumeFile = `sample_resume_${idx + 1}.pdf`;
    const resumeOriginal = `${s.name.replace(/\s+/g, '_')}_Resume.pdf`;
    const pdfBuf = createMinimalPdfBuffer(`${s.name} - Curriculum Vitae`, [
      `Roll No: ${s.roll_number}  |  Department: ${s.department}`,
      `Graduation Year: ${s.graduation_year}  |  CGPA: ${s.cgpa.toFixed(2)}`,
      `Email: ${s.email}  |  Phone: ${s.phone}`,
      `Core Skills: ${s.skills.join(', ')}`,
      'Summary:',
      s.bio.slice(0, 88),
      s.bio.slice(88),
    ]);
    fs.writeFileSync(path.join(UPLOADS_DIR, resumeFile), pdfBuf);

    const info = insertStudent.run(
      s.name,
      s.email,
      placeholderHash,
      s.roll_number,
      s.department,
      s.graduation_year,
      s.cgpa,
      s.phone,
      JSON.stringify(s.skills),
      s.bio,
      s.linkedin_url,
      s.portfolio_url,
      resumeFile,
      resumeOriginal,
      new Date().toISOString()
    );
    studentIds.push(Number(info.lastInsertRowid));
  });

  const insertApp = db.prepare(`
    INSERT INTO applications (job_id, student_id, status, cover_note, officer_note, applied_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleApplications: Array<[number, number, string, string, string, string]> = [
    [jobIds[0], studentIds[0], 'Shortlisted', 'Strong SQL and Python coursework; built campus analytics dashboard.', 'Technical round scheduled for Friday 10:00 AM.', '2026-11-18T09:30:00Z'],
    [jobIds[2], studentIds[0], 'Under Review', 'Developed three React + Node.js web apps in college hackathon.', 'Portfolio forwarded to Crescent Webworks lead.', '2026-11-22T14:15:00Z'],
    [jobIds[4], studentIds[0], 'Applied', 'Interested in backend settlement services and SQL workflows.', '', '2026-12-01T11:00:00Z'],
    [jobIds[4], studentIds[1], 'Selected', 'Completed distributed systems internship; proficient in Java and SQL.', 'Offer letter released via placement cell.', '2026-11-10T08:45:00Z'],
    [jobIds[6], studentIds[1], 'Shortlisted', 'Experienced with Docker, AWS EC2, and GitHub Actions CI/CD.', 'Final systems interview confirmed.', '2026-11-19T16:20:00Z'],
    [jobIds[3], studentIds[2], 'Selected', 'Published NLP classification paper and PyTorch benchmarks.', 'Selected for Horizon AI Summer Cohort.', '2026-11-12T10:10:00Z'],
    [jobIds[0], studentIds[2], 'Under Review', 'Strong statistical modeling and SQL background.', 'Screening in progress.', '2026-11-25T12:00:00Z'],
    [jobIds[2], studentIds[3], 'Shortlisted', 'Built accessible React UI components for student union portal.', 'UI coding assignment sent.', '2026-11-21T09:05:00Z'],
    [jobIds[7], studentIds[3], 'Rejected', 'Passionate about frontend product engineering.', 'Role required 2026 full-stack experience.', '2026-11-14T15:30:00Z'],
    [jobIds[1], studentIds[4], 'Shortlisted', 'Built FastAPI telemetry services for lab IoT boards.', 'Panel interview scheduled.', '2026-11-20T11:40:00Z'],
    [jobIds[5], studentIds[5], 'Selected', 'Led college fest digital outreach with 38% conversion lift.', 'Offer accepted.', '2026-11-15T13:20:00Z'],
    [jobIds[9], studentIds[5], 'Under Review', 'Built Power BI supply chain KPI case study.', 'Initial review completed.', '2026-11-28T10:00:00Z'],
    [jobIds[10], studentIds[6], 'Applied', 'Built automated Python ETL scripts for campus sensor logs.', '', '2026-12-02T09:15:00Z'],
    [jobIds[8], studentIds[7], 'Shortlisted', 'Completed OWASP API security audit workshop.', 'Security lab assessment pending.', '2026-11-26T17:10:00Z'],
    [jobIds[7], studentIds[8], 'Selected', 'Production TypeScript and React dashboard experience.', 'Offer accepted by candidate.', '2026-11-16T10:30:00Z'],
    [jobIds[0], studentIds[9], 'Applied', 'Strong foundation in SQL, Excel, and predictive visualization.', '', '2026-12-03T08:50:00Z'],
  ];

  for (const app of sampleApplications) {
    insertApp.run(app[0], app[1], app[2], app[3], app[4], app[5], app[5]);
  }
}

export function sanitizeUser(row: Record<string, unknown> | undefined) {
  if (!row) return null;
  let parsedSkills: string[] = [];
  try {
    parsedSkills = JSON.parse(String(row.skills || '[]'));
    if (!Array.isArray(parsedSkills)) parsedSkills = [];
  } catch {
    parsedSkills = [];
  }
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role) as 'student' | 'admin',
    roll_number: String(row.roll_number || ''),
    department: String(row.department || ''),
    graduation_year: Number(row.graduation_year || 2026),
    cgpa: Number(row.cgpa || 0),
    phone: String(row.phone || ''),
    skills: parsedSkills,
    bio: String(row.bio || ''),
    linkedin_url: String(row.linkedin_url || ''),
    portfolio_url: String(row.portfolio_url || ''),
    has_resume: Boolean(row.resume_filename),
    resume_original_name: String(row.resume_original_name || ''),
    resume_uploaded_at: String(row.resume_uploaded_at || ''),
    placement_verified: Boolean(row.placement_verified),
    created_at: String(row.created_at || ''),
  };
}
