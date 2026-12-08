import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Loader2,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AiMatchResult, AppPage, Job, User } from '../types';
import { CompanyLogo } from '../components/CompanyLogo';
import { StatusLabel } from '../components/StatusLabel';

interface JobDetailPageProps {
  jobId: number;
  user: User | null;
  onNavigate: (page: AppPage, jobId?: number) => void;
}

export function JobDetailPage({ jobId, user, onNavigate }: JobDetailPageProps) {
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);

  const [resumeNotes, setResumeNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiMatchResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  function loadJob() {
    setLoading(true);
    setError(null);
    apiRequest<{ job: Job }>(`/api/jobs/${jobId}`)
      .then((res) => setJob(res.job))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load job details.'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadJob();
  }, [jobId, user?.id]);

  async function handleApply(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      onNavigate('login');
      return;
    }
    setApplying(true);
    setApplyError(null);
    setApplySuccess(null);

    try {
      const res = await apiRequest<{ message: string }>('/api/applications', {
        method: 'POST',
        body: JSON.stringify({ jobId, coverNote }),
      });
      setApplySuccess(res.message);
      setCoverNote('');
      loadJob();
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Could not submit application.');
    } finally {
      setApplying(false);
    }
  }

  async function handleAiMatch() {
    if (!user) {
      onNavigate('login');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);

    try {
      const res = await apiRequest<{ match: AiMatchResult }>('/api/ai/match', {
        method: 'POST',
        body: JSON.stringify({ jobId, resumeNotes }),
      });
      setAiResult(res.match);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI analysis unavailable.');
    } finally {
      setAiLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-16 flex items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin text-blue-800" />
        <span className="text-sm">Loading opportunity details...</span>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-12">
        <button
          type="button"
          onClick={() => onNavigate('jobs')}
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-900 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Opportunities</span>
        </button>
        <div className="mt-6 p-6 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800">
          {error || 'Opportunity not found.'}
        </div>
      </div>
    );
  }

  const meetsCgpa = !user || user.role !== 'student' || user.cgpa === 0 || user.cgpa >= job.min_cgpa;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <button
        type="button"
        onClick={() => onNavigate('jobs')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>All Opportunities</span>
      </button>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Job Description */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-start gap-4 pb-6 border-b border-slate-200">
            <CompanyLogo
              monogram={job.company_monogram}
              color={job.company_color}
              name={job.company_name}
              size="lg"
            />
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold text-slate-950">{job.title}</h1>
              <p className="mt-1 text-sm font-medium text-slate-700">
                {job.company_name} · {job.company_industry}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span className="font-semibold text-blue-900">{job.job_type}</span>
                <span aria-hidden="true">·</span>
                <span>{job.location}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{job.compensation}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Deadline {job.deadline}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-6">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                Role Description
              </h2>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">{job.description}</p>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Required Skills
              </h2>
              <p className="mt-2 text-sm text-slate-700 font-medium">
                {job.required_skills.join(' · ')}
              </p>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-950">
                Eligibility Criteria
              </h2>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                {job.eligibility_criteria}
              </p>
              <p className="mt-2 text-xs font-mono text-slate-600 tabular-nums">
                Minimum CGPA Required: {job.min_cgpa.toFixed(1)}
              </p>
            </div>

            {job.company_description && (
              <div className="pt-5 border-t border-slate-100">
                <h2 className="font-display text-base font-semibold text-slate-950">
                  About {job.company_name}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {job.company_description}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Application Action & Optional AI Matcher */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-slate-950">
              Application Status
            </h2>

            {!user ? (
              <div className="mt-4">
                <p className="text-sm text-slate-600">
                  Sign in as a student to submit your application and attach your uploaded resume.
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Student Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="px-4 py-2.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Register
                  </button>
                </div>
              </div>
            ) : user.role === 'admin' ? (
              <p className="mt-3 text-sm text-slate-600">
                Signed in as Placement Officer. Manage applicants for this drive from the Admin Dashboard.
              </p>
            ) : job.has_applied && job.my_application ? (
              <div className="mt-4 space-y-3">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">Current Stage</span>
                    <StatusLabel status={job.my_application.status} />
                  </div>
                  <p className="mt-2 text-xs font-mono text-slate-500 tabular-nums">
                    Submitted {new Date(job.my_application.applied_at).toLocaleDateString()}
                  </p>
                  {job.my_application.officer_note && (
                    <p className="mt-2 text-xs text-slate-700 pt-2 border-t border-slate-200">
                      Officer Note: {job.my_application.officer_note}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('applications')}
                  className="w-full px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                >
                  Open Application Tracker
                </button>
              </div>
            ) : (
              <form onSubmit={handleApply} className="mt-4 space-y-4">
                {!user.has_resume && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    Tip: You have not uploaded a PDF resume yet.{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('profile')}
                      className="font-semibold underline cursor-pointer"
                    >
                      Upload Resume
                    </button>{' '}
                    before applying so recruiters can review your CV.
                  </div>
                )}

                {!meetsCgpa && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Your current CGPA ({user.cgpa.toFixed(2)}) is below the minimum requirement ({job.min_cgpa.toFixed(1)}).
                    </span>
                  </div>
                )}

                {applyError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    {applyError}
                  </div>
                )}
                {applySuccess && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{applySuccess}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Cover Note (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Briefly highlight relevant projects or coursework..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
                  />
                </div>

                <button
                  type="submit"
                  disabled={applying || !meetsCgpa || job.status !== 'Open'}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Apply Now</span>
                </button>
              </form>
            )}
          </div>

          {/* Optional Gemini AI Resume & Job Matching */}
          {user && user.role === 'student' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center gap-2 text-blue-900">
                <Cpu className="w-4 h-4" />
                <h2 className="font-display text-base font-semibold text-slate-950">
                  AI Resume &amp; Role Matcher
                </h2>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Analyze your profile skills and uploaded PDF resume against this role description using Gemini.
              </p>

              <div className="mt-4 space-y-3">
                <textarea
                  rows={2}
                  value={resumeNotes}
                  onChange={(e) => setResumeNotes(e.target.value)}
                  placeholder="Optional: paste extra project details or resume bullets to include..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
                />
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAiMatch}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4" />}
                  <span>{aiLoading ? 'Analyzing Compatibility...' : 'Check Skill Compatibility'}</span>
                </button>
              </div>

              {aiError && (
                <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                  {aiError}
                </div>
              )}

              {aiResult && (
                <div className="mt-5 pt-5 border-t border-slate-200 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-slate-600">
                      Estimated Role Compatibility
                    </span>
                    <span className="font-mono text-2xl font-bold text-blue-950 tabular-nums">
                      {aiResult.compatibilityScore}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{aiResult.summary}</p>

                  {aiResult.matchingSkills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-emerald-800">Matching Skills</p>
                      <p className="mt-1 text-xs text-slate-600">
                        {aiResult.matchingSkills.join(' · ')}
                      </p>
                    </div>
                  )}

                  {aiResult.missingSkills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-amber-800">Skills to Strengthen</p>
                      <p className="mt-1 text-xs text-slate-600">
                        {aiResult.missingSkills.join(' · ')}
                      </p>
                    </div>
                  )}

                  {aiResult.improvementSuggestions.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-800">Recommended Actions</p>
                      <ul className="mt-1.5 space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                        {aiResult.improvementSuggestions.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
