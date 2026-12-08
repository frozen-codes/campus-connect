export type UserRole = 'student' | 'admin';

export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Rejected'
  | 'Selected';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  roll_number: string;
  department: string;
  graduation_year: number;
  cgpa: number;
  phone: string;
  skills: string[];
  bio: string;
  linkedin_url: string;
  portfolio_url: string;
  has_resume: boolean;
  resume_original_name: string;
  resume_uploaded_at: string;
  placement_verified: boolean;
  created_at: string;
  application_count?: number;
  selected_count?: number;
}

export interface Company {
  id: number;
  name: string;
  industry: string;
  location: string;
  website: string;
  description: string;
  brand_color: string;
  monogram: string;
  open_roles?: number;
}

export interface Job {
  id: number;
  company_id: number;
  company_name: string;
  company_industry: string;
  company_hq?: string;
  company_website?: string;
  company_description?: string;
  company_color: string;
  company_monogram: string;
  title: string;
  job_type: 'Internship' | 'Full-Time';
  category: string;
  location: string;
  compensation: string;
  required_skills: string[];
  eligibility_criteria: string;
  min_cgpa: number;
  deadline: string;
  description: string;
  status: 'Open' | 'Closed';
  applicant_count?: number;
  has_applied?: boolean;
  my_application?: Application | null;
  created_at: string;
}

export interface Application {
  id: number;
  job_id: number;
  student_id: number;
  status: ApplicationStatus;
  cover_note: string;
  officer_note: string;
  applied_at: string;
  updated_at: string;
  job_title?: string;
  job_type?: 'Internship' | 'Full-Time';
  category?: string;
  job_location?: string;
  compensation?: string;
  deadline?: string;
  company_name?: string;
  company_color?: string;
  company_monogram?: string;
  student_name?: string;
  student_email?: string;
  student_roll?: string;
  student_department?: string;
  student_cgpa?: number;
  has_resume?: boolean;
  student_resume_name?: string;
}

export interface PublicStats {
  openJobs: number;
  companies: number;
  students: number;
  placements: number;
}

export interface StudentDashboardData {
  profileCompletion: number;
  stats: {
    availableOpportunities: number;
    applicationsSubmitted: number;
    shortlistedCount: number;
    selectedCount: number;
    underReviewCount: number;
  };
  recentJobs: Job[];
}

export interface AdminStatsData {
  summary: {
    totalStudents: number;
    totalCompanies: number;
    totalJobs: number;
    openJobs: number;
    totalApplications: number;
    selectedStudents: number;
    shortlistedStudents: number;
  };
  statusBreakdown: Array<{ status: string; count: number }>;
  categoryBreakdown: Array<{ category: string; count: number }>;
  departmentBreakdown: Array<{
    department: string;
    student_count: number;
    selected_count: number;
    shortlisted_count: number;
  }>;
}

export interface AiMatchResult {
  compatibilityScore: number;
  summary: string;
  matchingSkills: string[];
  missingSkills: string[];
  improvementSuggestions: string[];
}

export type AppPage =
  | 'landing'
  | 'login'
  | 'register'
  | 'admin-login'
  | 'jobs'
  | 'job-details'
  | 'student-dashboard'
  | 'profile'
  | 'applications'
  | 'admin-dashboard';
