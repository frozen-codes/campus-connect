import { Router } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';
import { db, sanitizeUser, UPLOADS_DIR } from '../db.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

router.post('/match', requireAuth, async (req: AuthenticatedRequest, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      error:
        'AI Resume Matcher is optional and currently inactive because GEMINI_API_KEY is not configured in Settings > Secrets. All core CampusConnect features remain available.',
    });
    return;
  }

  const { jobId, resumeNotes } = req.body ?? {};
  const parsedJobId = Number(jobId);
  if (!Number.isInteger(parsedJobId) || parsedJobId <= 0) {
    res.status(400).json({ error: 'Valid job selection is required.' });
    return;
  }

  const job = db
    .prepare(`
      SELECT j.*, c.name as company_name
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE j.id = ?
    `)
    .get(parsedJobId) as Record<string, unknown> | undefined;

  if (!job) {
    res.status(404).json({ error: 'Job posting not found.' });
    return;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
  const student = sanitizeUser(userRow)!;

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

  if (userRow.resume_filename) {
    const filePath = path.resolve(UPLOADS_DIR, path.basename(String(userRow.resume_filename)));
    if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
      const pdfBytes = fs.readFileSync(filePath);
      if (pdfBytes.length <= 4 * 1024 * 1024) {
        parts.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: pdfBytes.toString('base64'),
          },
        });
      }
    }
  }

  const promptText = [
    'Compare this college student profile and attached PDF resume (if present) against the target job description.',
    '',
    `Student Profile:`,
    `- Name: ${student.name}`,
    `- Department: ${student.department || 'Not specified'}`,
    `- Graduation Year: ${student.graduation_year}`,
    `- CGPA: ${student.cgpa || 'Not specified'}`,
    `- Listed Skills: ${student.skills.join(', ') || 'None listed'}`,
    `- Bio / Summary: ${student.bio || 'Not provided'}`,
    typeof resumeNotes === 'string' && resumeNotes.trim() ? `- Additional Resume Text: ${resumeNotes.trim()}` : '',
    '',
    `Target Job:`,
    `- Company: ${job.company_name}`,
    `- Role: ${job.title} (${job.job_type})`,
    `- Required Skills: ${job.required_skills}`,
    `- Minimum CGPA: ${job.min_cgpa}`,
    `- Eligibility: ${job.eligibility_criteria}`,
    `- Description: ${job.description}`,
  ]
    .filter(Boolean)
    .join('\n');

  parts.push({ text: promptText });

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction:
          'You are a university career placement advisor. Provide an honest, constructive, concise skill compatibility analysis.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            compatibilityScore: {
              type: Type.INTEGER,
              description: 'Integer match percentage from 0 to 100 based on skills, CGPA, and experience.',
            },
            summary: {
              type: Type.STRING,
              description: 'Two-sentence plain-English assessment of fit.',
            },
            matchingSkills: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Skills the candidate demonstrates that match the job.',
            },
            missingSkills: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Required or helpful skills missing from the candidate profile or resume.',
            },
            improvementSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 concrete, actionable steps to strengthen the application.',
            },
          },
          required: [
            'compatibilityScore',
            'summary',
            'matchingSkills',
            'missingSkills',
            'improvementSuggestions',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({ match: parsed });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to complete AI analysis.';
    res.status(502).json({ error: `Gemini AI request failed: ${message}` });
  }
});

export default router;
