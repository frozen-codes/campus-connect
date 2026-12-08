import { useEffect, useState } from 'react';
import { ArrowRight, FileText, Loader2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AppPage, StudentDashboardData, User } from '../types';
import { CompanyLogo } from '../components/CompanyLogo';

interface StudentDashboardProps {
  user: User;
  onNavigate: (page: AppPage, jobId?: number) => void;
}

export function StudentDashboard({ user, onNavigate }: StudentDashboardProps) {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<StudentDashboardData>('/api/student/dashboard')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  if (loading) {
    return (
      <div className="p-12 flex items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin text-blue-800" />
        <span className="text-sm">Loading student dashboard...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8">
        <div className="p-5 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800">
          {error || 'Dashboard unavailable.'}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-8">
      {/* Welcome & Profile Completion */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
            {!avatarFailed ? (
              <img
                src="/src/assets/images/avatar_student_default_1796700845218.jpg"
                alt={user.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-blue-900 text-white font-display font-bold">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <h1 className="font-display text-xl lg:text-2xl font-bold text-slate-950">
              Welcome back, {user.name}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {user.roll_number || 'Roll Pending'} · {user.department || 'Department'} · Batch of{' '}
              <span className="font-mono tabular-nums">{user.graduation_year}</span> · CGPA{' '}
              <span className="font-mono font-semibold text-slate-800 tabular-nums">
                {user.cgpa.toFixed(2)}
              </span>
            </p>
          </div>
        </div>

        <div className="w-full lg:w-72">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-700">Profile Completion</span>
            <span className="font-mono font-semibold text-blue-900 tabular-nums">
              {data.profileCompletion}%
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-900 transition-all duration-300"
              style={{ width: `${data.profileCompletion}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {user.has_resume ? 'PDF Resume Uploaded' : 'PDF Resume Missing'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="font-semibold text-blue-900 hover:underline cursor-pointer"
            >
              Update Profile
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Available Opportunities</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-950 tabular-nums">
            {data.stats.availableOpportunities}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Applications Submitted</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-950 tabular-nums">
            {data.stats.applicationsSubmitted}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Shortlisted</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-blue-900 tabular-nums">
            {data.stats.shortlistedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Offers / Selected</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-emerald-700 tabular-nums">
            {data.stats.selectedCount}
          </p>
        </div>
      </div>

      {/* Recent Opportunities Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Recent Job &amp; Internship Listings
            </h2>
            <p className="text-xs text-slate-500">
              Open campus drives matching active placement schedules.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Manage Resume</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {data.recentJobs.map((job) => (
            <div
              key={job.id}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <CompanyLogo
                  monogram={job.company_monogram}
                  color={job.company_color}
                  name={job.company_name}
                  size="sm"
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-950 truncate">{job.title}</h3>
                  <p className="text-xs text-slate-500 truncate">
                    {job.company_name} · {job.job_type} · {job.location} ·{' '}
                    <span className="font-mono tabular-nums">{job.compensation}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Due {job.deadline}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('job-details', job.id)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {job.has_applied ? 'Applied' : 'View Role'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
