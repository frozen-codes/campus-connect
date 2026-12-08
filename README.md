# CampusConnect — College Placement & Internship Management Portal

CampusConnect is a full-stack web application connecting college students, recruiting companies, and placement officers in a centralized placement management portal.

## Core Features

- **Landing Page & Public Portal**: Live campus placement statistics, featured internships and graduate roles, partner company directory, and structured workflow overview.
- **Role-Based Authentication**: Student registration and sign-in, quick sample student preview session, and Placement Officer (Admin) setup and sign-in protected by `bcryptjs` password hashing and JWT bearer tokens.
- **Student Dashboard & Profile**: Profile completion tracker, academic details (roll number, department, batch, CGPA, skills), and secure PDF resume upload (`multer`, 5 MB limit) with in-app PDF preview and download.
- **Job & Internship Portal**: Real-time search and filtering by role, skill, job type (`Internship` / `Full-Time`), category, and recruiting company, plus CGPA eligibility verification and one-click application submission.
- **Application Tracking**: Dedicated tracker showing Applied, Under Review, Shortlisted, Selected, and Rejected statuses, placement officer remarks, and withdrawal for pending applications.
- **Placement Officer Admin Dashboard**: Summary metrics, interactive Chart.js analytics (pipeline distribution and category breakdown), department placement summary, job & company management, student directory verification, and application status & PDF resume review.
- **Optional AI Resume & Job Matcher**: Uses Gemini (`@google/genai` on the server) when `GEMINI_API_KEY` is configured to analyze student skills and uploaded PDF resumes against a target job description. Core portal features work independently without an API key.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Chart.js
- **Backend**: Node.js (v22+), Express, Multer, JSON Web Tokens, bcryptjs
- **Database**: Persistent embedded SQLite (`node:sqlite`, stored in `data/campusconnect.db`) with automatic sample seeding (6 companies, 12 job listings, 10 students, and 16 applications)

## Local Setup & Execution

1. Install dependencies:
   ```bash
   npm install
   ```

2. Optional environment variables (see `.env.example`):
   - `GEMINI_API_KEY`: Enables the optional AI Resume & Job Matcher.
   - `ADMIN_ACCESS_CODE`: Optional Placement Officer passcode override. If omitted, the Placement Officer portal guides you through creating your admin credentials on first visit.

3. Start the development server on port 3000:
   ```bash
   npm run dev
   ```

4. Production build and start:
   ```bash
   npm run build
   npm start
   ```
