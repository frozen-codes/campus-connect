import { useState } from 'react';
import { ArrowRight, Building2, GraduationCap } from 'lucide-react';
import type { AppPage, Company, Job, PublicStats } from '../types';
import { CompanyLogo } from '../components/CompanyLogo';

interface LandingPageProps {
  stats: PublicStats | null;
  featuredJobs: Job[];
  companies: Company[];
  onNavigate: (page: AppPage, jobId?: number) => void;
}

export function LandingPage({
  stats,
  featuredJobs,
  companies,
  onNavigate,
}: LandingPageProps) {
  const [heroPrimaryFailed, setHeroPrimaryFailed] = useState(false);
  const [heroAerialFailed, setHeroAerialFailed] = useState(false);
  const [prepImgFailed, setPrepImgFailed] = useState(false);

  return (
    <div className="bg-slate-50 text-slate-900">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-blue-800 mb-3">
                Haridwar University · Career &amp; Placement Cell
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-950 text-balance leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
              >
                Your Career Journey Starts Here
              </h1>
              <p className="mt-5 text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl">
                The official Haridwar University placement portal connecting B.Tech, BCA, MCA, and management students with verified corporate recruiters, summer internships, and full-time graduate roles.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => onNavigate('jobs')}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore Opportunities</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-login')}
                  className="text-sm font-medium text-slate-700 hover:text-blue-900 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Placement Officer Portal
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-3">
              <div className="relative h-60 sm:h-64 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroPrimaryFailed ? (
                  <>
                    <img
                      src="/assets/aistudio/WhatsApp_Image_2026-12-08_at_09.24.23__1__8825f442.jpeg"
                      alt="Haridwar University Academic Block and main campus buildings"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroPrimaryFailed(true)}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent px-4 py-3">
                      <p className="text-xs font-medium text-white">
                        Haridwar University — Academic Block
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-blue-950 via-blue-900 to-slate-800 flex flex-col items-center justify-center p-8 text-white">
                    <GraduationCap className="w-12 h-12 mb-3 text-blue-200" />
                    <p className="font-display font-semibold text-lg">Haridwar University</p>
                  </div>
                )}
              </div>

              <div className="relative h-44 sm:h-48 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroAerialFailed ? (
                  <>
                    <img
                      src="/assets/aistudio/WhatsApp_Image_2026-12-08_at_09.24.23_4a2d4206.jpeg"
                      alt="Aerial panoramic view of Haridwar University campus grounds and main entrance"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroAerialFailed(true)}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent px-4 py-3">
                      <p className="text-xs font-medium text-white">
                        Main Campus &amp; Grounds — Roorkee, Haridwar
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full bg-slate-200 flex items-center justify-center text-slate-600 text-sm">
                    Haridwar University Campus
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width 4-column Platform Statistics */}
          <div className="mt-14 pt-10 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="font-mono text-3xl lg:text-4xl font-semibold text-blue-950 tabular-nums">
                {stats ? stats.openJobs : '12'}
              </div>
              <div className="mt-1 text-sm font-medium text-slate-600">
                Active Job &amp; Internship Drives
              </div>
            </div>
            <div>
              <div className="font-mono text-3xl lg:text-4xl font-semibold text-blue-950 tabular-nums">
                {stats ? stats.companies : '6'}
              </div>
              <div className="mt-1 text-sm font-medium text-slate-600">
                Verified Hiring Partners
              </div>
            </div>
            <div>
              <div className="font-mono text-3xl lg:text-4xl font-semibold text-blue-950 tabular-nums">
                {stats ? stats.students : '10'}
              </div>
              <div className="mt-1 text-sm font-medium text-slate-600">
                Registered Campus Candidates
              </div>
            </div>
            <div>
              <div className="font-mono text-3xl lg:text-4xl font-semibold text-blue-950 tabular-nums">
                {stats ? stats.placements : '10'}
              </div>
              <div className="mt-1 text-sm font-medium text-slate-600">
                Shortlisted &amp; Placed Students
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Opportunities */}
      <section id="opportunities" className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-950 text-balance">
              Featured Internships &amp; Campus Roles
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Current openings verified by the Career &amp; Placement Cell for the 2026–2027 recruiting cycle.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('jobs')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-900 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Browse all opportunities</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredJobs.slice(0, 6).map((job) => (
            <article
              key={job.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-blue-300 transition-colors"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <CompanyLogo
                    monogram={job.company_monogram}
                    color={job.company_color}
                    name={job.company_name}
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold text-slate-950 truncate">
                      {job.title}
                    </h3>
                    <p className="text-sm text-slate-600 truncate">{job.company_name}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="font-medium text-blue-900">{job.job_type}</span>
                  <span aria-hidden="true">·</span>
                  <span>{job.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{job.compensation}</span>
                </div>

                <p className="mt-3 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 truncate">
                  {job.required_skills.slice(0, 4).join(' · ')}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-4">
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Deadline {job.deadline}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('job-details', job.id)}
                  className="px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View Details
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How CampusConnect Works */}
      <section id="how-it-works" className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-72 lg:h-full min-h-[300px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!prepImgFailed ? (
                  <img
                    src="/src/assets/images/campus_interview_prep_1796700845005.jpg"
                    alt="Student reviewing printed resume and laptop screen inside university library"
                    referrerPolicy="no-referrer"
                    onError={() => setPrepImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-200 flex items-center justify-center">
                    <Building2 className="w-10 h-10 text-slate-500" />
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                Structured Placement Workflow for Students &amp; Officers
              </h2>
              <p className="mt-3 text-sm text-slate-600 max-w-2xl">
                Every student record, PDF resume, eligibility check, and interview shortlist stays synchronized across one centralized campus portal.
              </p>

              <div className="mt-8 divide-y divide-slate-200 border-t border-slate-200">
                <div className="py-5">
                  <h3 className="font-display text-base font-semibold text-slate-950">
                    01. Complete Academic &amp; Skill Profile
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Register with your university roll number, department, CGPA, and technical skills to unlock automatic eligibility verification across open drives.
                  </p>
                </div>
                <div className="py-5">
                  <h3 className="font-display text-base font-semibold text-slate-950">
                    02. Upload PDF Resume &amp; Check Role Fit
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Store your verified PDF resume securely for placement officers and run optional Gemini skill-gap analysis against any job description before applying.
                  </p>
                </div>
                <div className="py-5">
                  <h3 className="font-display text-base font-semibold text-slate-950">
                    03. Apply &amp; Track Every Shortlist Stage
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Monitor real-time status updates from Applied and Under Review through Shortlisted and Selected, complete with placement officer remarks.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partner Companies */}
      <section id="companies" className="max-w-7xl mx-auto px-6 py-16">
        <div className="mb-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
            Campus Recruiting Partners
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Companies actively hiring interns and final-year graduates through CampusConnect.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {companies.map((company) => (
            <div
              key={company.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-4"
            >
              <CompanyLogo
                monogram={company.monogram}
                color={company.brand_color}
                name={company.name}
              />
              <div className="min-w-0">
                <h3 className="font-display text-sm font-semibold text-slate-950 truncate">
                  {company.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {company.industry} · {company.location}
                </p>
                <p className="text-xs font-mono text-blue-900 mt-2 tabular-nums">
                  {company.open_roles ?? 0} open role{(company.open_roles ?? 0) === 1 ? '' : 's'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="font-display text-lg font-bold text-white">
              CampusConnect — Haridwar University
            </div>
            <p className="mt-1.5 text-xs text-slate-400 max-w-md">
              Training &amp; Placement Cell · Haridwar University, Roorkee, Uttarakhand · placement@huroorkee.ac.in
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Opportunities
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Student Register
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-login')}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Officer Portal
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
