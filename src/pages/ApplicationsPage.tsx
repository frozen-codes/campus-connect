import { useEffect, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AppPage, Application, ApplicationStatus } from '../types';
import { CompanyLogo } from '../components/CompanyLogo';
import { StatusLabel } from '../components/StatusLabel';

interface ApplicationsPageProps {
  onNavigate: (page: AppPage, jobId?: number) => void;
}

export function ApplicationsPage({ onNavigate }: ApplicationsPageProps) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [withdrawingId, setWithdrawingId] = useState<number | null>(null);

  function loadApplications() {
    setLoading(true);
    setError(null);
    apiRequest<{ applications: Application[] }>('/api/applications/my')
      .then((res) => setApplications(res.applications))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load applications.'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadApplications();
  }, []);

  async function handleWithdraw(appId: number) {
    setWithdrawingId(appId);
    try {
      await apiRequest(`/api/applications/${appId}`, { method: 'DELETE' });
      setApplications((prev) => prev.filter((a) => a.id !== appId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not withdraw application.');
    } finally {
      setWithdrawingId(null);
    }
  }

  const filtered =
    statusFilter === 'All'
      ? applications
      : applications.filter((a) => a.status === statusFilter);

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950">
            Application Tracking
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track every submitted job and internship application along with placement officer feedback.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('jobs')}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Browse More Roles
        </button>
      </div>

      {/* Status Segmented Filter */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(['All', 'Applied', 'Under Review', 'Shortlisted', 'Selected', 'Rejected'] as const).map(
          (status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === status
                  ? 'bg-white text-blue-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          )
        )}
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-blue-800" />
          <span className="text-sm">Loading application history...</span>
        </div>
      ) : error ? (
        <div className="p-5 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 bg-white border border-slate-200 rounded-xl text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            {applications.length === 0
              ? 'You have not applied to any roles yet'
              : `No applications with status "${statusFilter}"`}
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            Explore active internships and graduate postings in the CampusConnect portal.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('jobs')}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            Explore Opportunities
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5">Opportunity &amp; Company</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Applied Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Officer Update</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <CompanyLogo
                          monogram={app.company_monogram || 'CC'}
                          color={app.company_color || '#1E3A8A'}
                          name={app.company_name || 'Company'}
                          size="sm"
                        />
                        <div>
                          <button
                            type="button"
                            onClick={() => onNavigate('job-details', app.job_id)}
                            className="font-semibold text-slate-950 hover:text-blue-800 text-left cursor-pointer"
                          >
                            {app.job_title}
                          </button>
                          <div className="text-xs text-slate-500">{app.company_name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {app.job_type}
                    </td>
                    <td className="py-4 px-4 text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {new Date(app.applied_at).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-4">
                      <StatusLabel status={app.status} />
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-600 max-w-xs">
                      {app.officer_note || 'Awaiting placement review'}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      {app.status === 'Applied' ? (
                        <button
                          type="button"
                          disabled={withdrawingId === app.id}
                          onClick={() => handleWithdraw(app.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 hover:text-rose-900 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Withdraw</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onNavigate('job-details', app.job_id)}
                          className="text-xs font-semibold text-blue-900 hover:underline cursor-pointer"
                        >
                          View Role
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
