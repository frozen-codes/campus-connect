import { useEffect, useState } from 'react';
import { Download, FileText, Loader2, X } from 'lucide-react';
import { fetchResumeBlobUrl } from '../lib/api';

interface ResumeViewerModalProps {
  studentId: number;
  studentName: string;
  fileName: string;
  onClose: () => void;
}

export function ResumeViewerModal({
  studentId,
  studentName,
  fileName,
  onClose,
}: ResumeViewerModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    setLoading(true);
    setError(null);

    fetchResumeBlobUrl(studentId)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setBlobUrl(url);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load resume.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [studentId]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Resume preview for ${studentName}`}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-xl">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 text-blue-800 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900 truncate">
                {studentName} — Resume
              </h3>
              <p className="text-xs text-slate-500 truncate">{fileName || 'resume.pdf'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {blobUrl && (
              <a
                href={blobUrl}
                download={fileName || `${studentName.replace(/\s+/g, '_')}_Resume.pdf`}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition-colors"
              aria-label="Close resume viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center gap-3 text-slate-600">
              <Loader2 className="w-6 h-6 animate-spin text-blue-800" />
              <span className="text-sm">Loading PDF document...</span>
            </div>
          ) : error ? (
            <div className="max-w-md text-center p-6 bg-white border border-slate-200 rounded-lg">
              <p className="text-sm font-medium text-rose-700">{error}</p>
            </div>
          ) : blobUrl ? (
            <iframe
              src={blobUrl}
              title={`${studentName} Resume PDF`}
              className="w-full h-full border-0"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
