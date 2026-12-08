import { useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AppPage, Company, Job } from '../types';
import { CompanyLogo } from '../components/CompanyLogo';

interface JobsPortalProps {
  companies: Company[];
  onNavigate: (page: AppPage, jobId?: number) => void;
}

export function JobsPortal({ companies, onNavigate }: JobsPortalProps) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [jobType, setJobType] = useState<'All' | 'Internship' | 'Full-Time'>('All');
  const [category, setCategory] = useState('All');
  const [companyId, setCompanyId] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (jobType !== 'All') params.set('jobType', jobType);
    if (category !== 'All') params.set('category', category);
    if (companyId !== 'All') params.set('companyId', companyId);

    apiRequest<{ jobs: Job[] }>(`/api/jobs?${params.toString()}`)
      .then((res) => {
        if (active) setJobs(res.jobs);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load opportunities.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, jobType, category, companyId]);

  const categories = useMemo(
    () => [
      'All',
      'Data & Analytics',
      'Backend Engineering',
      'Web Development',
      'AI & Machine Learning',
      'Software Engineering',
      'Cloud & DevOps',
      'Marketing & Growth',
      'Security',
    ],
    []
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-950">
            Job &amp; Internship Portal
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Search verified campus openings by role, skill, category, or recruiting company.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 tabular-nums">
          {jobs.length} open position{jobs.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by role, company, skill, or city..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          {(['All', 'Internship', 'Full-Time'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setJobType(type)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                jobType === type
                  ? 'bg-white text-blue-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-800"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>

        <select
          value={companyId}
          onChange={(e) => setCompanyId(e.target.value)}
          aria-label="Filter by company"
          className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-800"
        >
          <option value="All">All Companies</option>
          {companies.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Results */}
      {loading ? (
        <div className="mt-10 flex items-center justify-center py-16 text-slate-500 gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-blue-800" />
          <span className="text-sm">Loading opportunities...</span>
        </div>
      ) : error ? (
        <div className="mt-8 p-6 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800">
          {error}
        </div>
      ) : jobs.length === 0 ? (
        <div className="mt-8 p-12 bg-white border border-slate-200 rounded-xl text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No opportunities match your filters
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            Clear your search terms or switch job type to see all available postings.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setJobType('All');
              setCategory('All');
              setCompanyId('All');
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-blue-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <CompanyLogo
                      monogram={job.company_monogram}
                      color={job.company_color}
                      name={job.company_name}
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-semibold text-slate-950 truncate">
                        {job.title}
                      </h2>
                      <p className="text-sm text-slate-600 truncate">
                        {job.company_name} · {job.category}
                      </p>
                    </div>
                  </div>
                  {job.has_applied && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>Applied</span>
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="font-semibold text-blue-900">{job.job_type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{job.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{job.compensation}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">Min CGPA {job.min_cgpa.toFixed(1)}</span>
                </div>

                <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-2">
                  {job.description}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 truncate">
                  Skills: {job.required_skills.join(' · ')}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-4">
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Apply by {job.deadline}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('job-details', job.id)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {job.has_applied ? 'View Application' : 'View & Apply'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
