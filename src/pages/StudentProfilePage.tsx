import { useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, Eye, FileText, Loader2, Save, Upload } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { User } from '../types';
import { ResumeViewerModal } from '../components/ResumeViewerModal';

interface StudentProfilePageProps {
  user: User;
  onUserUpdated: (user: User) => void;
}

export function StudentProfilePage({ user, onUserUpdated }: StudentProfilePageProps) {
  const [name, setName] = useState(user.name);
  const [rollNumber, setRollNumber] = useState(user.roll_number);
  const [department, setDepartment] = useState(user.department || 'Computer Science');
  const [graduationYear, setGraduationYear] = useState(String(user.graduation_year || 2026));
  const [cgpa, setCgpa] = useState(String(user.cgpa || ''));
  const [phone, setPhone] = useState(user.phone);
  const [skillsText, setSkillsText] = useState(user.skills.join(', '));
  const [bio, setBio] = useState(user.bio);
  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedin_url);
  const [portfolioUrl, setPortfolioUrl] = useState(user.portfolio_url);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [showResumeModal, setShowResumeModal] = useState(false);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);

    try {
      const res = await apiRequest<{ user: User; profileCompletion: number }>(
        '/api/student/profile',
        {
          method: 'PUT',
          body: JSON.stringify({
            name,
            roll_number: rollNumber,
            department,
            graduation_year: Number(graduationYear),
            cgpa: Number(cgpa),
            phone,
            skills: skillsText,
            bio,
            linkedin_url: linkedinUrl,
            portfolio_url: portfolioUrl,
          }),
        }
      );
      onUserUpdated(res.user);
      setSaveMessage(`Profile saved (${res.profileCompletion}% complete).`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleResumeUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Please choose a valid PDF (.pdf) document.');
      return;
    }

    setUploading(true);
    setUploadMessage(null);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append('resume', file);
      const res = await apiRequest<{ user: User; message: string }>('/api/student/resume', {
        method: 'POST',
        body: formData,
      });
      onUserUpdated(res.user);
      setUploadMessage(res.message);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Resume upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-8">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="font-display text-2xl font-bold text-slate-950">
          Student Profile &amp; Resume
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your academic credentials, technical skills, and PDF resume current for campus recruiters.
        </p>
      </div>

      {/* PDF Resume Management */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950">
                Curriculum Vitae / Resume (PDF)
              </h2>
              {user.has_resume ? (
                <p className="mt-1 text-xs text-slate-600">
                  Uploaded file:{' '}
                  <span className="font-mono font-medium text-slate-900">
                    {user.resume_original_name || 'resume.pdf'}
                  </span>
                  {user.resume_uploaded_at && (
                    <>
                      {' · '}
                      <span className="font-mono tabular-nums">
                        {new Date(user.resume_uploaded_at).toLocaleDateString()}
                      </span>
                    </>
                  )}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  No PDF resume uploaded yet. Maximum file size: 5 MB.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {user.has_resume && (
              <button
                type="button"
                onClick={() => setShowResumeModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View / Download PDF</span>
              </button>
            )}

            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer">
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{user.has_resume ? 'Replace PDF Resume' : 'Upload PDF Resume'}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleResumeUpload}
                disabled={uploading}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {uploadError && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {uploadError}
          </div>
        )}
        {uploadMessage && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{uploadMessage}</span>
          </div>
        )}
      </section>

      {/* Academic & Personal Details Form */}
      <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <h2 className="font-display text-base font-semibold text-slate-950">
          Academic &amp; Personal Information
        </h2>

        {saveError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {saveError}
          </div>
        )}
        {saveMessage && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">College Email</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Roll Number</label>
            <input
              type="text"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
            >
              <option value="Computer Science">Computer Science</option>
              <option value="Information Technology">Information Technology</option>
              <option value="Data Science">Data Science</option>
              <option value="Electronics & Comm">Electronics &amp; Comm</option>
              <option value="Business Analytics">Business Analytics</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Graduation Year
              </label>
              <input
                type="number"
                min={2024}
                max={2030}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">CGPA (0–10)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Skills (comma-separated)
          </label>
          <input
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="Python, SQL, React, TypeScript, Docker"
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Academic Bio &amp; Project Summary
          </label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Summarize your technical coursework, internship experience, and key college projects..."
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              LinkedIn Profile URL
            </label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              GitHub / Portfolio URL
            </label>
            <input
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://github.com/username"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save Profile Changes</span>
          </button>
        </div>
      </form>

      {showResumeModal && (
        <ResumeViewerModal
          studentId={user.id}
          studentName={user.name}
          fileName={user.resume_original_name}
          onClose={() => setShowResumeModal(false)}
        />
      )}
    </div>
  );
}
