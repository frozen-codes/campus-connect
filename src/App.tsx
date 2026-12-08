import { useEffect, useState } from 'react';
import {
  Briefcase,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { apiRequest, setAuthToken } from './lib/api';
import type { AppPage, Company, Job, PublicStats, User } from './types';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { JobsPortal } from './pages/JobsPortal';
import { JobDetailPage } from './pages/JobDetailPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { AdminDashboard } from './pages/AdminDashboard';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<AppPage>('landing');
  const [selectedJobId, setSelectedJobId] = useState<number>(1);
  const [adminTab, setAdminTab] = useState<'overview' | 'jobs' | 'applications' | 'students'>(
    'overview'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);

  function refreshPublicData() {
    Promise.all([
      apiRequest<PublicStats>('/api/stats/public'),
      apiRequest<{ jobs: Job[] }>('/api/jobs'),
      apiRequest<{ companies: Company[] }>('/api/companies'),
    ])
      .then(([statsRes, jobsRes, companiesRes]) => {
        setPublicStats(statsRes);
        setFeaturedJobs(jobsRes.jobs);
        setCompanies(companiesRes.companies);
      })
      .catch(() => {
        // Handled cleanly in child views if offline
      });
  }

  useEffect(() => {
    refreshPublicData();
  }, []);

  function handleNavigate(target: AppPage, jobId?: number) {
    if (jobId !== undefined) {
      setSelectedJobId(jobId);
    }
    setPage(target);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAuthSuccess(loggedInUser: User, token: string) {
    setAuthToken(token);
    setUser(loggedInUser);
    if (loggedInUser.role === 'admin') {
      setAdminTab('overview');
      setPage('admin-dashboard');
    } else {
      setPage('student-dashboard');
    }
  }

  function handleSignOut() {
    setAuthToken(null);
    setUser(null);
    setPage('landing');
    setMobileMenuOpen(false);
  }

  const isWorkspaceRoute =
    user !== null &&
    (page === 'student-dashboard' ||
      page === 'profile' ||
      page === 'applications' ||
      page === 'admin-dashboard' ||
      page === 'jobs' ||
      page === 'job-details');

  // Authenticated Workspace Layout (Sidebar + Contextual Breadcrumb Top Bar)
  if (isWorkspaceRoute && user) {
    const breadcrumbLabel =
      page === 'student-dashboard'
        ? 'Dashboard'
        : page === 'jobs'
          ? 'Opportunities'
          : page === 'job-details'
            ? 'Opportunities / Role Details'
            : page === 'profile'
              ? 'Profile & Resume'
              : page === 'applications'
                ? 'My Applications'
                : adminTab === 'overview'
                  ? 'Analytics Overview'
                  : adminTab === 'applications'
                    ? 'Review Applications'
                    : adminTab === 'jobs'
                      ? 'Jobs & Companies'
                      : 'Student Directory';

    return (
      <div className="min-h-screen bg-slate-50 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-blue-950 text-slate-200 shrink-0 border-r border-blue-900">
          <div className="px-6 py-5 border-b border-blue-900/80">
            <button
              type="button"
              onClick={() => handleNavigate('landing')}
              className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
            >
              CampusConnect
            </button>
          </div>

          <nav className="flex-1 px-3 py-5 space-y-1">
            {user.role === 'student' ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNavigate('student-dashboard')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'student-dashboard'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('jobs')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'jobs' || page === 'job-details'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <Briefcase className="w-4 h-4 shrink-0" />
                  <span>Opportunities</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('applications')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'applications'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <ClipboardList className="w-4 h-4 shrink-0" />
                  <span>My Applications</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('profile')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'profile'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <UserIcon className="w-4 h-4 shrink-0" />
                  <span>Profile &amp; Resume</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('overview');
                    handleNavigate('admin-dashboard');
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'admin-dashboard' && adminTab === 'overview'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Analytics Overview</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('applications');
                    handleNavigate('admin-dashboard');
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'admin-dashboard' && adminTab === 'applications'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <ClipboardList className="w-4 h-4 shrink-0" />
                  <span>Review Applications</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('jobs');
                    handleNavigate('admin-dashboard');
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'admin-dashboard' && adminTab === 'jobs'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <Briefcase className="w-4 h-4 shrink-0" />
                  <span>Jobs &amp; Companies</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('students');
                    handleNavigate('admin-dashboard');
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'admin-dashboard' && adminTab === 'students'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>Student Directory</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('jobs')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    page === 'jobs' || page === 'job-details'
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-300 hover:bg-blue-900/50 hover:text-white'
                  }`}
                >
                  <Briefcase className="w-4 h-4 shrink-0" />
                  <span>Public Job Board</span>
                </button>
              </>
            )}
          </nav>

          <div className="p-4 border-t border-blue-900/80">
            <div className="mb-3 px-2">
              <div className="text-xs font-semibold text-white truncate">{user.name}</div>
              <div className="text-xs text-blue-200 truncate">
                {user.role === 'admin' ? 'Placement Officer' : user.department}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-blue-900 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
              <div className="text-xs sm:text-sm font-medium text-slate-600 truncate">
                <span className="text-slate-400">
                  {user.role === 'admin' ? 'Admin' : 'Student'} /{' '}
                </span>
                <span className="text-slate-950 font-semibold">{breadcrumbLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {user.role === 'student' ? (
                <button
                  type="button"
                  onClick={() => handleNavigate('jobs')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Browse Jobs
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign Out
                </button>
              )}
            </div>
          </header>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden bg-blue-950 text-white px-4 py-4 space-y-1 border-b border-blue-900">
              {user.role === 'student' ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNavigate('student-dashboard')}
                    className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-blue-900"
                  >
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('jobs')}
                    className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-blue-900"
                  >
                    Opportunities
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('applications')}
                    className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-blue-900"
                  >
                    My Applications
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('profile')}
                    className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-blue-900"
                  >
                    Profile &amp; Resume
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminTab('overview');
                      handleNavigate('admin-dashboard');
                    }}
                    className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-blue-900"
                  >
                    Analytics Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminTab('applications');
                      handleNavigate('admin-dashboard');
                    }}
                    className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-blue-900"
                  >
                    Review Applications
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminTab('jobs');
                      handleNavigate('admin-dashboard');
                    }}
                    className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-blue-900"
                  >
                    Jobs &amp; Companies
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminTab('students');
                      handleNavigate('admin-dashboard');
                    }}
                    className="block w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-blue-900"
                  >
                    Student Directory
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="block w-full text-left px-3 py-2 text-sm text-rose-200 rounded-lg hover:bg-blue-900"
              >
                Sign Out
              </button>
            </div>
          )}

          <main className="flex-1">
            {page === 'student-dashboard' && user.role === 'student' && (
              <StudentDashboard user={user} onNavigate={handleNavigate} />
            )}
            {page === 'profile' && user.role === 'student' && (
              <StudentProfilePage user={user} onUserUpdated={setUser} />
            )}
            {page === 'applications' && user.role === 'student' && (
              <ApplicationsPage onNavigate={handleNavigate} />
            )}
            {page === 'jobs' && <JobsPortal companies={companies} onNavigate={handleNavigate} />}
            {page === 'job-details' && (
              <JobDetailPage jobId={selectedJobId} user={user} onNavigate={handleNavigate} />
            )}
            {page === 'admin-dashboard' && user.role === 'admin' && (
              <AdminDashboard
                user={user}
                activeTab={adminTab}
                onTabChange={setAdminTab}
                onPublicDataChanged={refreshPublicData}
              />
            )}
          </main>
        </div>
      </div>
    );
  }

  // Public Top Bar Layout (Strict 3-zone contract: Wordmark — 4 Nav Links — 1 Primary Action)
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('landing')}
            className="font-display text-lg font-bold tracking-tight text-blue-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            CampusConnect
          </button>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => handleNavigate('jobs')}
              className="hover:text-blue-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Opportunities
            </button>
            <a
              href="#companies"
              onClick={() => {
                if (page !== 'landing') handleNavigate('landing');
              }}
              className="hover:text-blue-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Companies
            </a>
            <button
              type="button"
              onClick={() => handleNavigate('register')}
              className="hover:text-blue-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin-login')}
              className="hover:text-blue-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Officer Portal
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (user) {
                  handleNavigate(user.role === 'admin' ? 'admin-dashboard' : 'student-dashboard');
                } else {
                  handleNavigate('login');
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? 'Open Dashboard' : 'Student Sign In'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden px-6 pb-4 pt-2 border-t border-slate-200 bg-white flex flex-col gap-2 text-sm font-medium text-slate-700">
            <button
              type="button"
              onClick={() => handleNavigate('jobs')}
              className="text-left py-2 hover:text-blue-900"
            >
              Opportunities
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('register')}
              className="text-left py-2 hover:text-blue-900"
            >
              Student Registration
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin-login')}
              className="text-left py-2 hover:text-blue-900"
            >
              Officer Portal
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {page === 'landing' && (
          <LandingPage
            stats={publicStats}
            featuredJobs={featuredJobs}
            companies={companies}
            onNavigate={handleNavigate}
          />
        )}
        {(page === 'login' || page === 'register' || page === 'admin-login') && (
          <AuthPage mode={page} onAuthSuccess={handleAuthSuccess} onNavigate={handleNavigate} />
        )}
        {page === 'jobs' && <JobsPortal companies={companies} onNavigate={handleNavigate} />}
        {page === 'job-details' && (
          <JobDetailPage jobId={selectedJobId} user={user} onNavigate={handleNavigate} />
        )}
      </main>
    </div>
  );
}
