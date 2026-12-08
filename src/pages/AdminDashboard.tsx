import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Edit3,
  FileText,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  AdminStatsData,
  Application,
  ApplicationStatus,
  Company,
  Job,
  User,
} from '../types';
import {
  ApplicationStatusChart,
  CategoryApplicationsChart,
} from '../components/Charts';
import { StatusLabel } from '../components/StatusLabel';
import { ResumeViewerModal } from '../components/ResumeViewerModal';

interface AdminDashboardProps {
  user: User;
  activeTab: 'overview' | 'jobs' | 'applications' | 'students';
  onTabChange: (tab: 'overview' | 'jobs' | 'applications' | 'students') => void;
  onPublicDataChanged: () => void;
}

export function AdminDashboard({
  user,
  activeTab,
  onTabChange,
  onPublicDataChanged,
}: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStatsData | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Filters
  const [appStatusFilter, setAppStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Resume viewer state
  const [resumeTarget, setResumeTarget] = useState<{
    studentId: number;
    studentName: string;
    fileName: string;
  } | null>(null);

  // Application inline edit drafts
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<number, ApplicationStatus>>({});
  const [updatingAppId, setUpdatingAppId] = useState<number | null>(null);

  // Job Modal state
  const [showJobModal, setShowJobModal] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [jobForm, setJobForm] = useState({
    company_id: '',
    title: '',
    job_type: 'Internship' as 'Internship' | 'Full-Time',
    category: 'Software Engineering',
    location: 'Bengaluru (Hybrid)',
    compensation: 'INR 30,000 / month',
    required_skills: 'Python, SQL, Git',
    eligibility_criteria: 'Open to final-year engineering and science students.',
    min_cgpa: '7.0',
    deadline: '2027-03-15',
    description: '',
    status: 'Open' as 'Open' | 'Closed',
  });

  // Company Modal state
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    name: '',
    industry: '',
    location: '',
    website: '',
    description: '',
    brand_color: '#1E3A8A',
  });

  async function loadAllAdminData() {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, jobsRes, companiesRes, appsRes, studentsRes] = await Promise.all([
        apiRequest<AdminStatsData>('/api/admin/stats'),
        apiRequest<{ jobs: Job[] }>('/api/jobs?includeClosed=true'),
        apiRequest<{ companies: Company[] }>('/api/companies'),
        apiRequest<{ applications: Application[] }>('/api/admin/applications'),
        apiRequest<{ students: User[] }>('/api/admin/students'),
      ]);

      setStats(statsRes);
      setJobs(jobsRes.jobs);
      setCompanies(companiesRes.companies);
      setApplications(appsRes.applications);
      setStudents(studentsRes.students);

      const initialNotes: Record<number, string> = {};
      const initialStatuses: Record<number, ApplicationStatus> = {};
      for (const a of appsRes.applications) {
        initialNotes[a.id] = a.officer_note || '';
        initialStatuses[a.id] = a.status;
      }
      setNoteDrafts(initialNotes);
      setStatusDrafts(initialStatuses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllAdminData();
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  function openNewJobModal() {
    setEditingJob(null);
    setJobForm({
      company_id: companies[0] ? String(companies[0].id) : '',
      title: '',
      job_type: 'Internship',
      category: 'Software Engineering',
      location: 'Bengaluru (Hybrid)',
      compensation: 'INR 30,000 / month',
      required_skills: 'Python, SQL, React',
      eligibility_criteria: 'Open to final-year and pre-final undergraduates.',
      min_cgpa: '7.0',
      deadline: '2027-03-15',
      description: '',
      status: 'Open',
    });
    setShowJobModal(true);
  }

  function openEditJobModal(job: Job) {
    setEditingJob(job);
    setJobForm({
      company_id: String(job.company_id),
      title: job.title,
      job_type: job.job_type,
      category: job.category,
      location: job.location,
      compensation: job.compensation,
      required_skills: job.required_skills.join(', '),
      eligibility_criteria: job.eligibility_criteria,
      min_cgpa: String(job.min_cgpa),
      deadline: job.deadline,
      description: job.description,
      status: job.status,
    });
    setShowJobModal(true);
  }

  async function handleSaveJob(e: FormEvent) {
    e.preventDefault();
    try {
      if (editingJob) {
        await apiRequest(`/api/admin/jobs/${editingJob.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            ...jobForm,
            min_cgpa: Number(jobForm.min_cgpa),
          }),
        });
        notify(`Updated "${jobForm.title}".`);
      } else {
        await apiRequest('/api/admin/jobs', {
          method: 'POST',
          body: JSON.stringify({
            ...jobForm,
            company_id: Number(jobForm.company_id),
            min_cgpa: Number(jobForm.min_cgpa),
          }),
        });
        notify(`Published "${jobForm.title}".`);
      }
      setShowJobModal(false);
      await loadAllAdminData();
      onPublicDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save job posting.');
    }
  }

  async function handleDeleteJob(jobId: number, title: string) {
    try {
      await apiRequest(`/api/admin/jobs/${jobId}`, { method: 'DELETE' });
      notify(`Deleted "${title}".`);
      await loadAllAdminData();
      onPublicDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete job.');
    }
  }

  async function handleCreateCompany(e: FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/companies', {
        method: 'POST',
        body: JSON.stringify(companyForm),
      });
      notify(`Added partner company "${companyForm.name}".`);
      setCompanyForm({
        name: '',
        industry: '',
        location: '',
        website: '',
        description: '',
        brand_color: '#1E3A8A',
      });
      setShowCompanyModal(false);
      await loadAllAdminData();
      onPublicDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add company.');
    }
  }

  async function handleUpdateApplicationStatus(appId: number) {
    setUpdatingAppId(appId);
    try {
      await apiRequest(`/api/admin/applications/${appId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: statusDrafts[appId],
          officer_note: noteDrafts[appId] ?? '',
        }),
      });
      notify('Application status updated.');
      await loadAllAdminData();
      onPublicDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingAppId(null);
    }
  }

  async function handleToggleStudentVerification(student: User) {
    try {
      await apiRequest(`/api/admin/students/${student.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ placement_verified: !student.placement_verified }),
      });
      setStudents((prev) =>
        prev.map((s) =>
          s.id === student.id ? { ...s, placement_verified: !s.placement_verified } : s
        )
      );
      notify(`Updated verification for ${student.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update student.');
    }
  }

  const filteredApplications = applications.filter((a) => {
    const matchesStatus = appStatusFilter === 'All' || a.status === appStatusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (a.student_name || '').toLowerCase().includes(q) ||
      (a.job_title || '').toLowerCase().includes(q) ||
      (a.company_name || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const filteredStudents = students.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.roll_number.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  if (loading && !stats) {
    return (
      <div className="p-12 flex items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin text-blue-800" />
        <span className="text-sm">Loading placement officer dashboard...</span>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Officer Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
            {!avatarFailed ? (
              <img
                src="/src/assets/images/avatar_officer_default_1796700845402.jpg"
                alt={user.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-blue-900 text-white font-display font-bold text-sm">
                PO
              </div>
            )}
          </div>
          <div>
            <h1 className="font-display text-xl lg:text-2xl font-bold text-slate-950">
              Placement Office Control Center
            </h1>
            <p className="text-xs text-slate-500">
              Signed in as {user.name} · {user.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowCompanyModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Add Company</span>
          </button>
          <button
            type="button"
            onClick={openNewJobModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Post Opportunity</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-rose-700 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 6 KPI Summary Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Students</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              {stats.summary.totalStudents}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Companies</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              {stats.summary.totalCompanies}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Job Postings</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              {stats.summary.totalJobs}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Applications</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              {stats.summary.totalApplications}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Shortlisted</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-blue-900 tabular-nums">
              {stats.summary.shortlistedStudents}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-500">Selected</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
              {stats.summary.selectedStudents}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            { id: 'overview', label: 'Analytics Overview' },
            { id: 'applications', label: `Applications (${applications.length})` },
            { id: 'jobs', label: `Jobs & Companies (${jobs.length})` },
            { id: 'students', label: `Students (${students.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-blue-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYTICS OVERVIEW */}
      {activeTab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Application Pipeline Distribution
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Live breakdown across all five placement review stages.
              </p>
              <ApplicationStatusChart data={stats.statusBreakdown} />
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Applications by Domain Category
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Candidate demand across engineering, analytics, and growth roles.
              </p>
              <CategoryApplicationsChart data={stats.categoryBreakdown} />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Department-Wise Placement Summary
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Department</th>
                    <th className="py-3 px-4 text-right">Registered Students</th>
                    <th className="py-3 px-4 text-right">Shortlisted</th>
                    <th className="py-3 px-6 text-right">Selected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {stats.departmentBreakdown.map((dept) => (
                    <tr key={dept.department || 'Unassigned'}>
                      <td className="py-3.5 px-6 font-medium text-slate-900">
                        {dept.department || 'General'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {dept.student_count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-900">
                        {dept.shortlisted_count || 0}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {dept.selected_count || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REVIEW APPLICATIONS */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, job title, or company..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>

            <select
              value={appStatusFilter}
              onChange={(e) => setAppStatusFilter(e.target.value as 'All' | ApplicationStatus)}
              aria-label="Filter applications by status"
              className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-800"
            >
              <option value="All">All Statuses</option>
              <option value="Applied">Applied</option>
              <option value="Under Review">Under Review</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-5">Student</th>
                    <th className="py-3.5 px-4">Role &amp; Company</th>
                    <th className="py-3.5 px-4">Resume</th>
                    <th className="py-3.5 px-4">Current Status</th>
                    <th className="py-3.5 px-4">Update Stage &amp; Remarks</th>
                    <th className="py-3.5 px-5 text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredApplications.map((app) => (
                    <tr key={app.id} className="align-top hover:bg-slate-50/50">
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-950">{app.student_name}</div>
                        <div className="text-xs text-slate-500">
                          {app.student_roll} · {app.student_department} · CGPA{' '}
                          <span className="font-mono tabular-nums">
                            {Number(app.student_cgpa || 0).toFixed(2)}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-medium text-slate-900">{app.job_title}</div>
                        <div className="text-xs text-slate-500">
                          {app.company_name} · {app.job_type}
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        {app.has_resume ? (
                          <button
                            type="button"
                            onClick={() =>
                              setResumeTarget({
                                studentId: app.student_id,
                                studentName: app.student_name || 'Student',
                                fileName: app.student_resume_name || 'resume.pdf',
                              })
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>View PDF</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">No file</span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <StatusLabel status={app.status} />
                      </td>
                      <td className="py-4 px-4 space-y-2 min-w-[240px]">
                        <select
                          value={statusDrafts[app.id] || app.status}
                          onChange={(e) =>
                            setStatusDrafts((prev) => ({
                              ...prev,
                              [app.id]: e.target.value as ApplicationStatus,
                            }))
                          }
                          aria-label={`Change status for ${app.student_name}`}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
                        >
                          <option value="Applied">Applied</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Selected">Selected</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                        <input
                          type="text"
                          value={noteDrafts[app.id] ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          placeholder="Officer remark (optional)"
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-800"
                        />
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={updatingAppId === app.id}
                          onClick={() => handleUpdateApplicationStatus(app.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                        >
                          {updatingAppId === app.id ? 'Saving...' : 'Update'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: JOBS & COMPANIES */}
      {activeTab === 'jobs' && (
        <div className="space-y-8">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Manage Job &amp; Internship Postings
              </h2>
              <button
                type="button"
                onClick={openNewJobModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Posting</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Job Title</th>
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Type &amp; Location</th>
                    <th className="py-3 px-4 text-right">Applicants</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-semibold text-slate-950">{job.title}</td>
                      <td className="py-3.5 px-4 text-slate-700">{job.company_name}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {job.job_type} · {job.location}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {job.applicant_count ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span
                          className={
                            job.status === 'Open' ? 'text-emerald-700' : 'text-slate-500'
                          }
                        >
                          {job.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => openEditJobModal(job)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteJob(job.id, job.title)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Registered Partner Companies
              </h2>
              <button
                type="button"
                onClick={() => setShowCompanyModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Company</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Company</th>
                    <th className="py-3 px-4">Industry</th>
                    <th className="py-3 px-4">Headquarters</th>
                    <th className="py-3 px-6 text-right">Open Roles</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {companies.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3.5 px-6 font-semibold text-slate-950">{c.name}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{c.industry}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{c.location}</td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums text-slate-800">
                        {c.open_roles ?? 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STUDENT DIRECTORY */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student name, roll number, or department..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-6">Student</th>
                    <th className="py-3.5 px-4">Roll &amp; Dept</th>
                    <th className="py-3.5 px-4 text-right">CGPA</th>
                    <th className="py-3.5 px-4 text-right">Apps</th>
                    <th className="py-3.5 px-4">Resume</th>
                    <th className="py-3.5 px-6 text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredStudents.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-slate-950">{st.name}</div>
                        <div className="text-xs text-slate-500">{st.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <span className="font-mono">{st.roll_number || '—'}</span> ·{' '}
                        {st.department} ({st.graduation_year})
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-800">
                        {st.cgpa.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {st.application_count ?? 0}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {st.has_resume ? (
                          <button
                            type="button"
                            onClick={() =>
                              setResumeTarget({
                                studentId: st.id,
                                studentName: st.name,
                                fileName: st.resume_original_name,
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:underline cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>View PDF</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Missing</span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleStudentVerification(st)}
                          className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                            st.placement_verified
                              ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {st.placement_verified ? 'Verified' : 'Unverified'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* JOB CREATE / EDIT MODAL */}
      {showJobModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="font-display text-lg font-bold text-slate-950">
                {editingJob ? 'Edit Job Posting' : 'Post New Opportunity'}
              </h2>
              <button
                type="button"
                onClick={() => setShowJobModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company
                  </label>
                  <select
                    required
                    disabled={Boolean(editingJob)}
                    value={jobForm.company_id}
                    onChange={(e) => setJobForm({ ...jobForm, company_id: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Title
                  </label>
                  <input
                    type="text"
                    required
                    value={jobForm.title}
                    onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                    placeholder="e.g. Software Developer Intern"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Type
                  </label>
                  <select
                    value={jobForm.job_type}
                    onChange={(e) =>
                      setJobForm({
                        ...jobForm,
                        job_type: e.target.value as 'Internship' | 'Full-Time',
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Internship">Internship</option>
                    <option value="Full-Time">Full-Time</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={jobForm.category}
                    onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={jobForm.status}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, status: e.target.value as 'Open' | 'Closed' })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Open">Open</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    required
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stipend / CTC
                  </label>
                  <input
                    type="text"
                    required
                    value={jobForm.compensation}
                    onChange={(e) => setJobForm({ ...jobForm, compensation: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Min CGPA
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    value={jobForm.min_cgpa}
                    onChange={(e) => setJobForm({ ...jobForm, min_cgpa: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Required Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={jobForm.required_skills}
                    onChange={(e) => setJobForm({ ...jobForm, required_skills: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Application Deadline
                  </label>
                  <input
                    type="date"
                    required
                    value={jobForm.deadline}
                    onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Eligibility Criteria
                </label>
                <input
                  type="text"
                  required
                  value={jobForm.eligibility_criteria}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, eligibility_criteria: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Role Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowJobModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  {editingJob ? 'Save Changes' : 'Publish Posting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD COMPANY MODAL */}
      {showCompanyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Add Recruiting Partner
              </h2>
              <button
                type="button"
                onClick={() => setShowCompanyModal(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCompany} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                  placeholder="e.g. Summit Robotics"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Industry
                  </label>
                  <input
                    type="text"
                    required
                    value={companyForm.industry}
                    onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })}
                    placeholder="Enterprise Software"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Headquarters
                  </label>
                  <input
                    type="text"
                    required
                    value={companyForm.location}
                    onChange={(e) => setCompanyForm({ ...companyForm, location: e.target.value })}
                    placeholder="Bengaluru, India"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Website URL
                </label>
                <input
                  type="url"
                  value={companyForm.website}
                  onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
                  placeholder="https://company.example.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={companyForm.description}
                  onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCompanyModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Add Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resumeTarget && (
        <ResumeViewerModal
          studentId={resumeTarget.studentId}
          studentName={resumeTarget.studentName}
          fileName={resumeTarget.fileName}
          onClose={() => setResumeTarget(null)}
        />
      )}
    </div>
  );
}
