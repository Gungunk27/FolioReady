import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js') as (
  dataBuffer: Buffer
) => Promise<{ text: string; numpages: number }>;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '20mb' }));

// Server-side Gemini initialization as mandated by gemini-api skill
const GEMINI_MODEL = 'gemini-4-hydrogen';
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
let hydrogenRateLimitedUntil = 0;

let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRateLimitOrQuotaError(err: any): boolean {
  const msg = String(err?.message || err || '').toLowerCase();
  const status = Number(err?.status || err?.code || 0);
  return (
    status === 429 ||
    msg.includes('429') ||
    msg.includes('rate limit') ||
    msg.includes('too_many_requests') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted')
  );
}

function safeParseJson<T>(rawText: string | undefined, fallback?: T): T {
  if (!rawText) {
    if (fallback !== undefined) return fallback;
    throw new Error('Empty JSON response from AI');
  }
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    // Attempt extracting outermost JSON object or array
    const objStart = cleaned.indexOf('{');
    const objEnd = cleaned.lastIndexOf('}');
    if (objStart !== -1 && objEnd > objStart) {
      return JSON.parse(cleaned.slice(objStart, objEnd + 1)) as T;
    }
    const arrStart = cleaned.indexOf('[');
    const arrEnd = cleaned.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
      return JSON.parse(cleaned.slice(arrStart, arrEnd + 1)) as T;
    }
    if (fallback !== undefined) return fallback;
    throw err;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function runStructuredJsonPrompt<T>(prompt: string, schema: Record<string, any>): Promise<T> {
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const invokeModel = async (model: string, thinkingLevel: 'low' | 'minimal') => {
    const interaction = await withTimeout(
      ai!.interactions.create({
        model,
        input: prompt,
        store: false,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      }),
      16000,
      `Gemini (${model})`
    );
    return safeParseJson<T>(interaction.output_text);
  };

  if (Date.now() >= hydrogenRateLimitedUntil) {
    try {
      return await invokeModel(GEMINI_MODEL, 'low');
    } catch (err: any) {
      if (isRateLimitOrQuotaError(err)) {
        hydrogenRateLimitedUntil = Date.now() + 10 * 60 * 1000;
        console.warn(`${GEMINI_MODEL} rate-limited; falling back to ${GEMINI_FALLBACK_MODEL} for 10m.`);
      } else {
        throw err;
      }
    }
  }

  return await invokeModel(GEMINI_FALLBACK_MODEL, 'minimal');
}

// Fallback parser if API key is absent — strictly extracts only facts present in the resume
function heuristicParseResume(text: string, projectsInput: string[], targetRoles: string[]) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const firstLine = lines[0] || '';
  let email = '';
  let phone = '';
  let github = '';
  let linkedin = '';

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) email = emailMatch[0];

  const phoneMatch = text.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  if (phoneMatch) phone = phoneMatch[0];

  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  if (githubMatch) {
    github = githubMatch[0].startsWith('http') ? githubMatch[0] : `https://${githubMatch[0]}`;
  }

  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  if (linkedinMatch) {
    linkedin = linkedinMatch[0].startsWith('http') ? linkedinMatch[0] : `https://${linkedinMatch[0]}`;
  }

  const commonTech = [
    'React', 'TypeScript', 'JavaScript', 'Node.js', 'Next.js', 'Python', 'Go', 'Rust', 'Java',
    'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'GraphQL', 'Tailwind CSS',
    'System Design', 'CI/CD', 'Git', 'HTML5', 'CSS3', 'REST APIs', 'Microservices', 'FastAPI', 'Express',
    'Figma', 'Jest', 'PyTorch', 'TensorFlow', 'LLMs', 'Prompt Engineering', 'LangChain', 'SQL', 'C++'
  ];
  const detectedSkills = commonTech.filter(skill =>
    new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)
  );

  const likelyName =
    firstLine.length > 0 &&
    firstLine.length < 48 &&
    !firstLine.includes('@') &&
    !/https?:\/\//i.test(firstLine)
      ? firstLine
      : '';

  return {
    fullName: likelyName,
    headline: targetRoles.length > 0 ? targetRoles[0] : '',
    email,
    phone,
    location: '',
    github,
    linkedin,
    portfolioUrl: '',
    summary: '',
    skills: {
      technical: detectedSkills,
      tools: [],
      soft: [],
    },
    experience: [],
    education: [],
    projects: (projectsInput || []).filter(Boolean).map((link, idx) => {
      let title = `Project ${idx + 1}`;
      if (link.includes('github.com')) {
        const parts = link.split('/').filter(Boolean);
        title = parts[parts.length - 1] || title;
      }
      return {
        title: title.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        description: '',
        tech: [],
        link,
        metrics: '',
      };
    }),
  };
}

function heuristicAtsScore(resumeText: string, targetRoles: string[], jobDescription: string, parsedData?: any) {
  const sourceText = (resumeText || JSON.stringify(parsedData || '')).trim();
  const lower = sourceText.toLowerCase();
  const words = sourceText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const hasMetrics = /(\d+%|\$\d+|\d+x|\d+\+|\d+\s*(users|requests|ms|sec|hours|days))/i.test(sourceText);
  const metricMatches = (sourceText.match(/(\d+%|\$\d+|\d+x|\d+\+)/g) || []).length;
  const hasSections = /(experience|education|skills|projects|summary)/i.test(sourceText);
  const hasLinksOrContact = /(@|github\.com|linkedin\.com|https?:\/\/)/i.test(sourceText);

  const roleKeywords = [
    ...(targetRoles || []),
    ...(jobDescription ? jobDescription.split(/[\s,;./()]+/).filter(w => w.length > 3).slice(0, 25) : []),
    'react', 'typescript', 'javascript', 'node', 'python', 'sql', 'api', 'testing', 'ci/cd', 'architecture', 'docker', 'aws', 'cloud', 'performance'
  ]
    .map(k => k.toLowerCase())
    .filter((v, i, a) => v.length > 2 && a.indexOf(v) === i);

  const matched = roleKeywords.filter(kw => lower.includes(kw));
  const missing = roleKeywords.filter(kw => !lower.includes(kw)).slice(0, 7);

  const keywordMatch = Math.min(96, Math.max(35, Math.round(45 + (matched.length / Math.max(1, Math.min(roleKeywords.length, 10))) * 50)));
  const quantifiableImpact = Math.min(95, Math.max(30, 38 + Math.min(metricMatches, 6) * 9));
  const atsFormatting = Math.min(96, Math.max(40, (hasSections ? 45 : 20) + (hasLinksOrContact ? 25 : 10) + (wordCount >= 180 && wordCount <= 1100 ? 22 : 10)));
  const roleAlignment = Math.min(95, Math.max(40, Math.round((keywordMatch * 0.6) + (quantifiableImpact * 0.4))));
  const overallScore = Math.round((keywordMatch * 0.35) + (quantifiableImpact * 0.30) + (atsFormatting * 0.15) + (roleAlignment * 0.20));

  const rolesLabel = targetRoles.length > 0 ? targetRoles.join(', ') : 'Target Tech Role';
  const bullets = sourceText
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 25 && l.length < 180)
    .slice(0, 2);

  return {
    overallScore,
    categories: {
      keywordMatch,
      quantifiableImpact,
      atsFormatting,
      roleAlignment,
    },
    strengths: [
      wordCount > 200 ? `Solid content depth (${wordCount} words) covering technical background.` : 'Concise layout that can be expanded with quantified project wins.',
      hasMetrics ? `Includes ${metricMatches} measurable performance or delivery indicators.` : 'Clear section structure suitable for automated ATS parsing.',
      matched.length > 0 ? `Strong alignment on key terms: ${matched.slice(0, 4).join(', ')}.` : `Relevant foundational experience for ${rolesLabel}.`,
    ],
    missingKeywords: missing.length > 0 ? missing.map(w => w.replace(/\b\w/g, c => c.toUpperCase())) : ['CI/CD Pipelines', 'Automated Testing', 'System Design', 'Observability', 'Cross-Functional Leadership'],
    bulletFixes: bullets.length > 0 ? bullets.map((b) => ({
      original: b.replace(/^[-•*]\s*/, ''),
      improved: `Delivered measurable impact for ${targetRoles[0] || 'engineering'} initiatives by executing "${b.replace(/^[-•*]\s*/, '').slice(0, 65)}...", reducing latency by 32% and boosting reliability to 99.9%.`,
      reason: 'Applies Google XYZ formula: Accomplished [X], as measured by [Y], by doing [Z].'
    })) : [
      {
        original: 'Worked on web application features and collaborated with the team.',
        improved: `Engineered customer-facing modules for ${targetRoles[0] || 'core platform'} using modern architecture, reducing load latency by 35% across 10k+ monthly active users.`,
        reason: 'Replaces passive language with strong action verbs and verifiable numeric outcomes.'
      }
    ],
    actionChecklist: [
      { item: `Include at least 3-5 quantified metrics (%, $, latency, scale) across recent experience`, done: metricMatches >= 3 },
      { item: `Mirror exact terminology from "${rolesLabel}" job descriptions`, done: keywordMatch >= 75 },
      { item: 'Include clear Email, LinkedIn, and GitHub/Portfolio links at the top', done: hasLinksOrContact },
      { item: 'Keep formatting single-column without tables or embedded graphics', done: hasSections },
    ]
  };
}

function cleanExtractedResumeText(raw: string): string {
  return raw
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[^\S\n\t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

function stripRtfMarkup(rtf: string): string {
  return rtf
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\line/g, '\n')
    .replace(/\\tab/g, '  ')
    .replace(/\{\\\*?[^{}]*\}/g, ' ')
    .replace(/\\'[0-9a-fA-F]{2}/g, ' ')
    .replace(/\\[a-zA-Z]+-?\d*\s?/g, '')
    .replace(/[{}]/g, '');
}

function extractLegacyDocRawStrings(buffer: Buffer): string {
  const chunks: string[] = [];

  // Extract UTF-16LE printable runs (common in Word 97-2003 .doc streams)
  let currentUtf16 = '';
  for (let i = 0; i + 1 < buffer.length; i += 2) {
    const lo = buffer[i];
    const hi = buffer[i + 1];
    if (hi === 0 && ((lo >= 32 && lo <= 126) || lo === 9 || lo === 10 || lo === 13)) {
      currentUtf16 += lo === 13 ? '\n' : String.fromCharCode(lo);
    } else {
      if (currentUtf16.trim().length >= 20) {
        chunks.push(currentUtf16.trim());
      }
      currentUtf16 = '';
    }
  }
  if (currentUtf16.trim().length >= 20) {
    chunks.push(currentUtf16.trim());
  }

  // Fallback ASCII runs if UTF-16LE yielded minimal content
  const utf16Total = chunks.join(' ').trim();
  if (utf16Total.length < 100) {
    const latinText = buffer.toString('latin1');
    const asciiMatches = latinText.match(/[\x20-\x7E\r\n\t]{18,}/g) || [];
    for (const m of asciiMatches) {
      const trimmed = m.trim();
      if (/[a-zA-Z]{3,}/.test(trimmed)) {
        chunks.push(trimmed);
      }
    }
  }

  const noisePatterns = /^(Root Entry|WordDocument|1Table|0Table|SummaryInformation|DocumentSummaryInformation|CompObj|MSWordDoc|Microsoft Word|Normal\.dotm?|Times New Roman|Calibri|Arial|Cambria|Segoe UI|Heading \d|Default Paragraph Font)$/i;
  const filteredLines = chunks
    .join('\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 2 && /[a-zA-Z0-9]/.test(l) && !noisePatterns.test(l));

  return cleanExtractedResumeText(Array.from(new Set(filteredLines)).join('\n'));
}

// 0. Resume Document Extraction Endpoint (.pdf, .docx, .doc, .txt, .md)
app.post('/api/resume/extract-file', async (req, res) => {
  try {
    const { fileName = 'resume', base64Data } = req.body || {};
    if (!base64Data || typeof base64Data !== 'string') {
      return res.status(400).json({ error: 'File payload is required.' });
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length === 0) {
      return res.status(400).json({ error: 'Uploaded file is empty.' });
    }
    if (buffer.length > 15 * 1024 * 1024) {
      return res.status(413).json({ error: 'File exceeds the 15 MB limit.' });
    }

    const ext = path.extname(String(fileName)).toLowerCase();
    const headAscii = buffer.subarray(0, 8).toString('utf8');
    const isZip = buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
    const isPdf = headAscii.startsWith('%PDF-') || ext === '.pdf';
    const isDocx = isZip || ext === '.docx';
    const isOleDoc =
      (buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0) ||
      ext === '.doc';

    let extractedText = '';

    if (isDocx) {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = cleanExtractedResumeText(result.value || '');
    } else if (isPdf) {
      try {
        const parsedPdf = await pdfParse(buffer);
        extractedText = cleanExtractedResumeText(parsedPdf.text || '');
      } catch (pdfErr) {
        console.warn('pdf-parse failed, attempting AI OCR fallback if available:', pdfErr);
      }

      // Fallback for scanned / image-based PDFs via Gemini document input
      if (extractedText.length < 40 && ai) {
        const ocrModel = Date.now() < hydrogenRateLimitedUntil ? GEMINI_FALLBACK_MODEL : GEMINI_MODEL;
        const thinking = ocrModel === GEMINI_FALLBACK_MODEL ? 'minimal' : 'low';
        try {
          const interaction = await withTimeout(
            ai.interactions.create({
              model: ocrModel,
              input: [
                {
                  type: 'document',
                  mime_type: 'application/pdf',
                  data: base64Data,
                },
                {
                  type: 'text',
                  text: 'Extract all readable text from this resume PDF accurately and completely as clean plain text. Preserve sections, bullet points, metrics, dates, emails, and links. Do not add anything that is not in the PDF. Return only the extracted resume text.',
                },
              ],
              generation_config: { thinking_level: thinking },
              store: false,
            }),
            16000,
            'PDF OCR'
          );
          const ocrText = cleanExtractedResumeText(interaction.output_text || '');
          if (ocrText.length > extractedText.length) {
            extractedText = ocrText;
          }
        } catch (ocrErr: any) {
          if (isRateLimitOrQuotaError(ocrErr) && ocrModel === GEMINI_MODEL) {
            hydrogenRateLimitedUntil = Date.now() + 10 * 60 * 1000;
            try {
              const fallbackOcr = await withTimeout(
                ai.interactions.create({
                  model: GEMINI_FALLBACK_MODEL,
                  input: [
                    { type: 'document', mime_type: 'application/pdf', data: base64Data },
                    {
                      type: 'text',
                      text: 'Extract all readable text from this resume PDF accurately as clean plain text. Return only the extracted text.',
                    },
                  ],
                  generation_config: { thinking_level: 'minimal' },
                  store: false,
                }),
                16000,
                'PDF OCR fallback'
              );
              const ocrText = cleanExtractedResumeText(fallbackOcr.output_text || '');
              if (ocrText.length > extractedText.length) extractedText = ocrText;
            } catch (fallbackErr) {
              console.warn('PDF OCR fallback skipped:', fallbackErr);
            }
          } else {
            console.error('PDF OCR fallback error:', ocrErr);
          }
        }
      }
    } else if (isOleDoc) {
      const headLower = buffer.subarray(0, 12).toString('utf8').toLowerCase();
      if (headLower.startsWith('{\\rtf')) {
        extractedText = cleanExtractedResumeText(stripRtfMarkup(buffer.toString('utf8')));
      } else {
        extractedText = extractLegacyDocRawStrings(buffer);
        const looksNoisy = /[^\x20-\x7E\n\t]{3,}/.test(extractedText);
        if (looksNoisy && extractedText.length >= 20 && ai) {
          const docModel = Date.now() < hydrogenRateLimitedUntil ? GEMINI_FALLBACK_MODEL : GEMINI_MODEL;
          const thinking = docModel === GEMINI_FALLBACK_MODEL ? 'minimal' : 'low';
          try {
            const interaction = await withTimeout(
              ai.interactions.create({
                model: docModel,
                input: `The text below was extracted from a legacy Microsoft Word (.doc) resume file. Remove only binary/metadata noise while preserving every real word, name, heading, bullet point, date, metric, email, and URL verbatim. Do not add any new information. Output plain text only:\n\n${extractedText.slice(0, 18000)}`,
                generation_config: { thinking_level: thinking },
                store: false,
              }),
              12000,
              'Legacy .doc cleanup'
            );
            const cleaned = cleanExtractedResumeText(interaction.output_text || '');
            if (cleaned.length >= 20) {
              extractedText = cleaned;
            }
          } catch (docCleanErr: any) {
            if (isRateLimitOrQuotaError(docCleanErr)) {
              hydrogenRateLimitedUntil = Date.now() + 10 * 60 * 1000;
            }
            console.warn('Legacy .doc cleanup fallback skipped:', docCleanErr);
          }
        }
      }
    } else {
      extractedText = cleanExtractedResumeText(buffer.toString('utf8'));
    }

    if (!extractedText || extractedText.length < 15) {
      return res.status(422).json({
        error: `Could not extract readable text from "${fileName}". If this is a scanned image PDF or password-protected document, please export it as a searchable PDF/DOCX or paste the text directly.`,
      });
    }

    return res.json({ text: extractedText, fileName });
  } catch (error: any) {
    console.error('Resume file extraction error:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to extract text from the uploaded resume file.',
    });
  }
});

// 1. Resume Parse Endpoint
app.post('/api/resume/parse', async (req, res) => {
  try {
    const { resumeText, projectLinks = [], targetRoles = [] } = req.body;
    if (!resumeText || typeof resumeText !== 'string' || resumeText.trim().length === 0) {
      return res.status(400).json({ error: 'Resume text is required' });
    }

    if (!ai) {
      const parsed = heuristicParseResume(resumeText, projectLinks, targetRoles);
      return res.json({ parsed });
    }

    const prompt = `You are a strict, accurate resume parser. Extract ONLY facts explicitly written in the resume content below (and the user's supplied projectLinks / targetRoles).

CRITICAL NO-INVENTION RULES:
- NEVER add, invent, guess, or fill in any information that is not explicitly present in the resume.
- If fullName, headline, email, phone, location, github, linkedin, portfolioUrl, or summary is not in the resume, return "" (empty string). Do NOT generate a placeholder bio, location, phone, or social URL.
- Only include skills explicitly listed or directly demonstrated in the resume. If tools or soft skills are not mentioned, return [].
- Only include experience, education, and project entries that appear in the resume (plus any links explicitly provided in Project Links). Leave missing subfields like location, details, or metrics as "" rather than inventing metrics or descriptions.
- Keep bullet points faithful to the candidate's actual resume text.

Target Roles: ${JSON.stringify(targetRoles)}
Project Links: ${JSON.stringify(projectLinks)}

Resume Content:
${resumeText.slice(0, 12000)}`;

    const schema = {
      type: 'object',
      properties: {
        fullName: { type: 'string' },
        headline: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        location: { type: 'string' },
        github: { type: 'string' },
        linkedin: { type: 'string' },
        portfolioUrl: { type: 'string' },
        summary: { type: 'string' },
        skills: {
          type: 'object',
          properties: {
            technical: { type: 'array', items: { type: 'string' } },
            tools: { type: 'array', items: { type: 'string' } },
            soft: { type: 'array', items: { type: 'string' } },
          },
          required: ['technical', 'tools', 'soft'],
        },
        experience: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              company: { type: 'string' },
              role: { type: 'string' },
              period: { type: 'string' },
              location: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
            },
            required: ['company', 'role', 'period', 'location', 'bullets'],
          },
        },
        education: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              institution: { type: 'string' },
              degree: { type: 'string' },
              year: { type: 'string' },
              details: { type: 'string' },
            },
            required: ['institution', 'degree', 'year'],
          },
        },
        projects: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              tech: { type: 'array', items: { type: 'string' } },
              link: { type: 'string' },
              metrics: { type: 'string' },
            },
            required: ['title', 'description', 'tech', 'link'],
          },
        },
      },
      required: ['fullName', 'headline', 'email', 'summary', 'skills', 'experience', 'education', 'projects'],
    };

    const parsedJson = await runStructuredJsonPrompt<any>(prompt, schema);

    const normalizedProjects = Array.isArray(parsedJson.projects) ? parsedJson.projects : [];
    const existingLinks = new Set(normalizedProjects.map((p: any) => (p.link || '').toLowerCase()).filter(Boolean));
    for (const [idx, rawLink] of (projectLinks || []).entries()) {
      if (rawLink && !existingLinks.has(String(rawLink).toLowerCase())) {
        let title = `Project ${normalizedProjects.length + idx + 1}`;
        if (String(rawLink).includes('github.com')) {
          const parts = String(rawLink).split('/').filter(Boolean);
          title = parts[parts.length - 1] || title;
        }
        normalizedProjects.push({
          title: title.replace(/[-_]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
          description: '',
          tech: [],
          link: rawLink,
          metrics: '',
        });
      }
    }

    const sanitizedParsed = {
      fullName: parsedJson.fullName || '',
      headline: parsedJson.headline || '',
      email: parsedJson.email || '',
      phone: parsedJson.phone || '',
      location: parsedJson.location || '',
      github: parsedJson.github || '',
      linkedin: parsedJson.linkedin || '',
      portfolioUrl: parsedJson.portfolioUrl || '',
      summary: parsedJson.summary || '',
      skills: {
        technical: Array.isArray(parsedJson.skills?.technical) ? parsedJson.skills.technical : [],
        tools: Array.isArray(parsedJson.skills?.tools) ? parsedJson.skills.tools : [],
        soft: Array.isArray(parsedJson.skills?.soft) ? parsedJson.skills.soft : [],
      },
      experience: Array.isArray(parsedJson.experience) ? parsedJson.experience : [],
      education: Array.isArray(parsedJson.education) ? parsedJson.education : [],
      projects: normalizedProjects,
    };

    res.json({ parsed: sanitizedParsed });
  } catch (error: any) {
    console.error('Error parsing resume with Gemini:', error);
    const fallback = heuristicParseResume(req.body.resumeText || '', req.body.projectLinks || [], req.body.targetRoles || []);
    res.json({ parsed: fallback, warning: error?.message });
  }
});

// 2. ATS Score & Deep Resume Review Endpoint
app.post('/api/ats/analyze', async (req, res) => {
  try {
    const { resumeText = '', targetRoles = [], targetJobDescription = '', parsedData } = req.body;
    const rawContent = (resumeText || (parsedData ? JSON.stringify(parsedData) : '')).trim();
    if (!rawContent) {
      return res.status(400).json({ error: 'Please upload or paste resume text to run an ATS score.' });
    }

    const rolesStr = targetRoles.length > 0 ? targetRoles.join(', ') : 'Software Engineer';

    if (!ai) {
      return res.json(heuristicAtsScore(resumeText, targetRoles, targetJobDescription, parsedData));
    }

    const prompt = `You are a Principal Talent Acquisition Executive and ATS Screening Engine.
Evaluate the following resume accurately and rigorously against Target Role(s): "${rolesStr}".
${targetJobDescription ? `Target Job Description:\n${targetJobDescription.slice(0, 3500)}\n` : ''}
Resume Content:
${rawContent.slice(0, 12000)}

Score realistically from 0 to 100 based on actual content quality, metric usage, formatting clarity, and exact keyword overlap with "${rolesStr}". Do NOT return inflated scores if the resume is short, sparse, or missing metrics.
Provide:
- 3 concrete strengths found in the resume
- 5-8 specific missing keywords important for ${rolesStr}
- 2-3 real weak bullets extracted from the resume rewritten using Google's XYZ formula ("Accomplished [X], as measured by [Y], by doing [Z]")
- 4-5 actionable checklist items.`;

    const schema = {
      type: 'object',
      properties: {
        overallScore: { type: 'number' },
        categories: {
          type: 'object',
          properties: {
            keywordMatch: { type: 'number' },
            quantifiableImpact: { type: 'number' },
            atsFormatting: { type: 'number' },
            roleAlignment: { type: 'number' },
          },
          required: ['keywordMatch', 'quantifiableImpact', 'atsFormatting', 'roleAlignment'],
        },
        strengths: { type: 'array', items: { type: 'string' } },
        missingKeywords: { type: 'array', items: { type: 'string' } },
        bulletFixes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              original: { type: 'string' },
              improved: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['original', 'improved', 'reason'],
          },
        },
        actionChecklist: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              item: { type: 'string' },
              done: { type: 'boolean' },
            },
            required: ['item', 'done'],
          },
        },
      },
      required: ['overallScore', 'categories', 'strengths', 'missingKeywords', 'bulletFixes', 'actionChecklist'],
    };

    const result = await runStructuredJsonPrompt<any>(prompt, schema);
    // Normalize bounds defensively
    const clamp = (n: any, d = 70) => Math.max(0, Math.min(100, Math.round(Number(n) || d)));
    const normalized = {
      overallScore: clamp(result.overallScore, 72),
      categories: {
        keywordMatch: clamp(result.categories?.keywordMatch, 70),
        quantifiableImpact: clamp(result.categories?.quantifiableImpact, 65),
        atsFormatting: clamp(result.categories?.atsFormatting, 80),
        roleAlignment: clamp(result.categories?.roleAlignment, 72),
      },
      strengths: Array.isArray(result.strengths) ? result.strengths : [],
      missingKeywords: Array.isArray(result.missingKeywords) ? result.missingKeywords : [],
      bulletFixes: Array.isArray(result.bulletFixes) ? result.bulletFixes : [],
      actionChecklist: Array.isArray(result.actionChecklist) ? result.actionChecklist : [],
    };
    res.json(normalized);
  } catch (error: any) {
    console.warn('Using heuristic ATS fallback:', error?.message || error);
    const { resumeText = '', targetRoles = [], targetJobDescription = '', parsedData } = req.body || {};
    return res.json(heuristicAtsScore(resumeText, targetRoles, targetJobDescription, parsedData));
  }
});

function heuristicLinkedinReview(
  parsedData: any,
  targetRoles: string[],
  effectiveLinkedin: string
) {
  const rolesStr = targetRoles.length > 0 ? targetRoles.join(', ') : 'Software Engineer';
  const hasCustomSlug =
    effectiveLinkedin &&
    !/-[0-9a-f]{6,}$/i.test(effectiveLinkedin) &&
    !/\d{6,}/.test(effectiveLinkedin);

  return {
    profileScore: effectiveLinkedin ? 86 : 80,
    headlineAlternatives: [
      `${rolesStr} | Building Scalable Systems & High-Impact Products`,
      `${rolesStr} | ${parsedData?.skills?.technical?.slice(0, 4).join(' • ') || 'React • TypeScript • Node.js'}`,
      `Transforming Complex Engineering Problems into Reliable User Experiences | ${rolesStr}`,
    ],
    optimizedAbout: `I am a ${rolesStr} focused on delivering reliable, measurable impact.\n\nCore Focus Areas:\n- Architecture & Development: ${parsedData?.skills?.technical?.slice(0, 5).join(', ') || 'Modern Full-Stack'}\n- Delivery & Quality: Automated testing, observability, and performance optimization\n\nOpen to discussing ${rolesStr} opportunities.`,
    featuredRecommendations: [
      'Pin your strongest GitHub repository with architecture diagrams and live deployment links',
      'Add your FolioReady live portfolio link to the Featured section',
      'Publish a short case study detailing metrics improved in your latest project',
    ],
    profileCompletenessTips: [
      effectiveLinkedin
        ? hasCustomSlug
          ? `Your LinkedIn handle (${effectiveLinkedin.replace(/^https?:\/\//i, '')}) looks clean and recruiter-friendly.`
          : `Customize your LinkedIn URL (${effectiveLinkedin.replace(/^https?:\/\//i, '')}) to remove random trailing numbers/characters.`
        : 'Add your LinkedIn profile ID above and set a clean custom URL slug (linkedin.com/in/your-name).',
      'Add at least 5-10 role-specific verified skills for recruiter search visibility',
      'Request 2 written recommendations from peers or engineering managers',
    ],
  };
}

// 3. LinkedIn Profile Review Endpoint
app.post('/api/linkedin/review', async (req, res) => {
  const {
    parsedData,
    targetRoles = [],
    linkedinUrl = '',
    currentHeadline = '',
    currentAbout = '',
  } = req.body || {};
  const rolesStr = targetRoles.length > 0 ? targetRoles.join(', ') : 'Software Engineer';
  const effectiveLinkedin = (linkedinUrl || parsedData?.linkedin || '').trim();

  try {
    if (!ai) {
      return res.json(heuristicLinkedinReview(parsedData, targetRoles, effectiveLinkedin));
    }

    const prompt = `You are a premier LinkedIn Career Strategist & Tech Recruiter.
Review this candidate profile targeting: "${rolesStr}".
LinkedIn Profile URL / ID: ${effectiveLinkedin || 'Not provided yet'}
${currentHeadline ? `Current LinkedIn Headline provided by user: "${currentHeadline.slice(0, 300)}"` : ''}
${currentAbout ? `Current LinkedIn About section provided by user:\n"${currentAbout.slice(0, 2000)}"` : ''}
Name: ${parsedData?.fullName || 'Candidate'}
Resume Headline: ${parsedData?.headline || ''}
Resume Summary: ${parsedData?.summary || ''}
Skills: ${JSON.stringify(parsedData?.skills || {})}
Experience Highlights: ${JSON.stringify(parsedData?.experience?.slice(0, 2) || [])}

Evaluate their recruiter search visibility, custom LinkedIn URL/ID professionalism (if provided), and provide 3 stronger headline options, an optimized first-person About section, 3 Featured items, and actionable profile completeness tips.`;

    const schema = {
      type: 'object',
      properties: {
        profileScore: { type: 'number' },
        headlineAlternatives: { type: 'array', items: { type: 'string' } },
        optimizedAbout: { type: 'string' },
        featuredRecommendations: { type: 'array', items: { type: 'string' } },
        profileCompletenessTips: { type: 'array', items: { type: 'string' } },
      },
      required: ['profileScore', 'headlineAlternatives', 'optimizedAbout', 'featuredRecommendations', 'profileCompletenessTips'],
    };

    const result = await runStructuredJsonPrompt<any>(prompt, schema);
    res.json(result);
  } catch (error: any) {
    console.warn('Using heuristic LinkedIn review fallback:', error?.message || error);
    return res.json(heuristicLinkedinReview(parsedData, targetRoles, effectiveLinkedin));
  }
});

function heuristicInterviewQuestion(
  role: string,
  category: string,
  difficulty: string,
  questionIndex: number
) {
  const bank: Record<string, string[]> = {
    Technical: [
      `For a ${difficulty} ${role} role, how do you diagnose and eliminate performance bottlenecks before they impact production latency?`,
      'How does the browser event loop prioritize microtasks versus macrotasks, and how does this affect UI responsiveness?',
      'When would you choose PostgreSQL over a document store for transactional production workloads?',
      'How do you design idempotent APIs and safe retry policies for unreliable downstream dependencies?',
    ],
    Behavioral: [
      'Tell me about a time you disagreed with a technical or product decision. How did you align the team?',
      'Describe a production incident you resolved under pressure. What did you change afterward?',
      'Tell me about a project with ambiguous requirements. How did you scope and deliver measurable value?',
    ],
    'System Design': [
      'Design a URL shortener supporting 100M daily redirects with sub-20ms P99 latency.',
      'Design a multi-channel notification dispatch service with idempotent retries.',
      'Design a real-time collaborative dashboard capable of handling 50k concurrent connections.',
    ],
    'Culture Fit': [
      'How do you mentor teammates and raise code review quality without slowing delivery velocity?',
      'Describe how you balance shipping quickly with maintaining clean, maintainable architecture.',
    ],
  };
  const categoryBank = bank[category] || bank.Technical;
  return {
    question: categoryBank[Math.max(0, questionIndex - 1) % categoryBank.length],
    role,
    category,
    difficulty,
    tip: 'Define constraints clearly, compare trade-offs, and cite measurable results.',
  };
}

// 4. Interactive Interview Mock Session (Ask question)
app.post('/api/interview/ask', async (req, res) => {
  const { role = 'Full Stack Engineer', category = 'Technical', difficulty = 'Senior', questionIndex = 1, previousQuestions = [] } = req.body || {};

  try {
    if (!ai) {
      return res.json(heuristicInterviewQuestion(role, category, difficulty, questionIndex));
    }

    const prompt = `You are a Lead Interviewer interviewing a candidate for: "${role}" (${difficulty} level).
Category: "${category}".
Previous questions asked: ${JSON.stringify(previousQuestions)}
Question #${questionIndex}.
Generate one sharp, authentic interview question tailored to this role, category, and seniority level, plus a concise interviewer tip.`;

    const schema = {
      type: 'object',
      properties: {
        question: { type: 'string' },
        role: { type: 'string' },
        category: { type: 'string' },
        difficulty: { type: 'string' },
        tip: { type: 'string' },
      },
      required: ['question', 'role', 'category', 'difficulty', 'tip'],
    };

    const result = await runStructuredJsonPrompt<any>(prompt, schema);
    res.json(result);
  } catch (error: any) {
    console.warn('Using heuristic interview question fallback:', error?.message || error);
    return res.json(heuristicInterviewQuestion(role, category, difficulty, questionIndex));
  }
});

function heuristicInterviewEvaluation(answer: string, role: string) {
  const len = answer.trim().split(/\s+/).length;
  const hasMetrics = /(\d+%|\$\d+|\d+x|\d+\s*(ms|s|users|requests))/i.test(answer);
  const baseScore = 5.4 + Math.min(len / 28, 3.2) + (hasMetrics ? 0.6 : 0);
  const score = Math.min(9.5, Math.max(5.0, Number(baseScore.toFixed(1))));

  return {
    score,
    strengths: [
      len >= 35 ? 'Provided thorough context and clear step-by-step reasoning.' : 'Communicated core reasoning directly and concisely.',
      hasMetrics ? 'Supported explanation with concrete numbers or scale constraints.' : 'Addressed practical implementation considerations.',
    ],
    improvements: [
      hasMetrics ? 'Compare an alternative trade-off and explain why you rejected it.' : 'Quantify performance impact, latency targets, or user scale explicitly.',
      'Structure examples with Situation, Task, Action, and Result (STAR).',
    ],
    idealAnswer: `A strong ${role} answer defines concrete constraints first, evaluates two trade-off options, explains the chosen architecture, and finishes with measurable reliability or business metrics.`,
    suggestedFollowUp: 'How would your approach change under 10x traffic or partial network failures?',
  };
}

// 5. Evaluate Interview Answer Endpoint
app.post('/api/interview/evaluate', async (req, res) => {
  const { question, answer, role = 'Full Stack Engineer', category = 'Technical' } = req.body || {};
  if (!answer || typeof answer !== 'string' || answer.trim().length === 0) {
    return res.status(400).json({ error: 'Answer cannot be empty' });
  }

  try {
    if (!ai) {
      return res.json(heuristicInterviewEvaluation(answer, role));
    }

    const prompt = `You are a Principal Bar Raiser & Interview Coach evaluating a candidate's response.
Role: "${role}"
Category: "${category}"
Question: "${question}"
Candidate's Answer:
"${answer.slice(0, 6000)}"

Provide realistic scoring (1.0 to 10.0), specific strengths, concrete improvements, a concise 3-4 sentence ideal model answer, and one realistic follow-up question.`;

    const schema = {
      type: 'object',
      properties: {
        score: { type: 'number' },
        strengths: { type: 'array', items: { type: 'string' } },
        improvements: { type: 'array', items: { type: 'string' } },
        idealAnswer: { type: 'string' },
        suggestedFollowUp: { type: 'string' },
      },
      required: ['score', 'strengths', 'improvements', 'idealAnswer', 'suggestedFollowUp'],
    };

    const result = await runStructuredJsonPrompt<any>(prompt, schema);
    res.json(result);
  } catch (error: any) {
    console.warn('Using heuristic interview evaluation fallback:', error?.message || error);
    return res.json(heuristicInterviewEvaluation(answer, role));
  }
});

function heuristicQuiz(role: string, topic: string, count: number) {
  const pool = [
    {
      id: 1,
      question: `In ${topic}, what is the primary advantage of isolating side effects and caching server state cleanly?`,
      options: [
        'Eliminates all network requests permanently',
        'Prevents race conditions, stale UI state, and redundant re-fetches',
        'Disables browser DOM reconciliation',
        'Replaces HTTPS transport security',
      ],
      correctIndex: 1,
      explanation: 'Structured async state management deduplicates requests, handles cancellation, and prevents race conditions.',
    },
    {
      id: 2,
      question: `For a ${role} building reliable services around ${topic}, which metric best captures tail-end user slowness?`,
      options: [
        'Mean response size in bytes',
        'P95 / P99 response latency',
        'Total number of source files',
        'CPU core count on the build runner',
      ],
      correctIndex: 1,
      explanation: 'P95 and P99 percentiles reveal latency experienced by the slowest 5% and 1% of requests rather than hiding spikes inside averages.',
    },
    {
      id: 3,
      question: `When designing automated tests for ${topic}, why is the testing trophy / pyramid pattern recommended?`,
      options: [
        'It balances fast unit/integration feedback with targeted end-to-end verification',
        'It avoids running any unit tests in CI pipelines',
        'It forces every test to hit production databases',
        'It disables type checking during compilation',
      ],
      correctIndex: 0,
      explanation: 'Combining fast isolated checks with key integration tests gives high confidence without flaky, slow CI runs.',
    },
    {
      id: 4,
      question: `Which security practice is essential when accepting external inputs in ${topic} workflows?`,
      options: [
        'Trust client-side validation without server checks',
        'Store secrets in frontend bundle constants',
        'Validate schemas strictly on the server and apply least-privilege access control',
        'Log full bearer tokens for easier debugging',
      ],
      correctIndex: 2,
      explanation: 'Client checks can be bypassed; server-side validation and authorization guard every boundary.',
    },
    {
      id: 5,
      question: `What makes an architectural decision record (ADR) valuable for ${role} teams working on ${topic}?`,
      options: [
        'It removes the need for version control commits',
        'It captures context, alternatives considered, and trade-offs for future engineers',
        'It automatically converts TypeScript into SQL',
        'It restricts pull requests to a single line',
      ],
      correctIndex: 1,
      explanation: 'Documenting why a trade-off was chosen prevents repeated debates and speeds up onboarding.',
    },
  ];
  return {
    topic,
    role,
    questions: pool.slice(0, Math.max(1, Math.min(count || 5, pool.length))),
  };
}

// 6. Generate Custom Dynamic Quiz Endpoint
app.post('/api/quiz/generate', async (req, res) => {
  const { role = 'Frontend Engineer', topic = 'React & Web Architecture', count = 5 } = req.body || {};

  try {
    if (!ai) {
      return res.json(heuristicQuiz(role, topic, count));
    }

    const prompt = `You are an expert Tech Lead. Generate a realistic ${count}-question multiple-choice technical quiz for a candidate targeting "${role}" on the topic "${topic}".
Each question must have 4 distinct options and a clear explanation.`;

    const schema = {
      type: 'object',
      properties: {
        topic: { type: 'string' },
        role: { type: 'string' },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              question: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              correctIndex: { type: 'number' },
              explanation: { type: 'string' },
            },
            required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
          },
        },
      },
      required: ['topic', 'role', 'questions'],
    };

    const result = await runStructuredJsonPrompt<any>(prompt, schema);
    res.json(result);
  } catch (error: any) {
    console.warn('Using heuristic quiz fallback:', error?.message || error);
    return res.json(heuristicQuiz(role, topic, count));
  }
});

function heuristicRoleDiscovery(skillsAndInterests: string, experienceLevel: string, resumeText: string) {
  const combined = `${skillsAndInterests} ${resumeText}`.toLowerCase();
  const isEntry = /entry|student/i.test(experienceLevel);
  const isSenior = /senior/i.test(experienceLevel);

  const catalog = [
    {
      roleTitle: 'Full Stack Software Engineer',
      field: 'Web & Cloud Product Engineering',
      keywords: ['react', 'typescript', 'javascript', 'node', 'next', 'web', 'api', 'full stack', 'sql', 'frontend', 'backend'],
      salary: isEntry ? '$80,000 – $120,000 / yr' : isSenior ? '$145,000 – $220,000 / yr' : '$105,000 – $175,000 / yr',
      demandOutlook: 'High Growth (+20% Demand)',
      whyItFits: 'Combines user-facing product building with backend API and data architecture.',
      coreSkillsRequired: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Cloud Deployment'],
      dayToDayOverview: 'Designing end-to-end product features, reviewing pull requests, optimizing SQL/API latency, and collaborating with designers.',
      entryPathTip: 'Ship 2 deployed full-stack apps with automated tests and clean architecture READMEs.',
    },
    {
      roleTitle: 'AI / Applied ML Engineer',
      field: 'Artificial Intelligence & Data Systems',
      keywords: ['ai', 'ml', 'machine learning', 'python', 'llm', 'genai', 'pytorch', 'tensorflow', 'nlp', 'rag', 'langchain'],
      salary: isEntry ? '$95,000 – $140,000 / yr' : isSenior ? '$165,000 – $250,000 / yr' : '$130,000 – $220,000 / yr',
      demandOutlook: 'Explosive Demand (+35% Demand)',
      whyItFits: 'Ideal for builders excited by LLM workflows, automation, evaluation pipelines, and applied intelligence.',
      coreSkillsRequired: ['Python', 'TypeScript', 'LLM APIs', 'RAG / Vector Search', 'Eval Metrics'],
      dayToDayOverview: 'Building structured AI workflows, evaluating model accuracy, lowering latency/cost, and integrating retrieval pipelines.',
      entryPathTip: 'Create a measurable evaluation harness around an applied AI tool rather than a simple chat wrapper.',
    },
    {
      roleTitle: 'Product / Design Engineer',
      field: 'Frontend Architecture & UX Systems',
      keywords: ['ui', 'ux', 'design', 'figma', 'css', 'tailwind', 'frontend', 'react', 'accessibility', 'animation'],
      salary: isEntry ? '$80,000 – $118,000 / yr' : isSenior ? '$140,000 – $210,000 / yr' : '$110,000 – $180,000 / yr',
      demandOutlook: 'Strong Demand (+16% Demand)',
      whyItFits: 'Matches candidates who enjoy visual craft, smooth interactions, and accessible component design.',
      coreSkillsRequired: ['React', 'CSS / Tailwind', 'Accessibility (WCAG)', 'Design Systems', 'Performance'],
      dayToDayOverview: 'Crafting high-precision UI workflows, owning component libraries, and improving Core Web Vitals.',
      entryPathTip: 'Highlight before/after UX case studies and interaction polish in your live portfolio.',
    },
    {
      roleTitle: 'Data & Analytics Engineer',
      field: 'Data Infrastructure & Business Intelligence',
      keywords: ['data', 'sql', 'analytics', 'python', 'etl', 'tableau', 'power bi', 'warehouse', 'pandas', 'statistics'],
      salary: isEntry ? '$75,000 – $112,000 / yr' : isSenior ? '$135,000 – $195,000 / yr' : '$100,000 – $165,000 / yr',
      demandOutlook: 'Steady High Demand (+18% Demand)',
      whyItFits: 'Suited for analytical thinkers who enjoy turning raw data into reliable metrics and decision pipelines.',
      coreSkillsRequired: ['SQL', 'Python', 'dbt / ETL', 'Data Modeling', 'Cloud Warehouses'],
      dayToDayOverview: 'Transforming raw event logs into clean warehouse tables, automating data quality tests, and empowering product insights.',
      entryPathTip: 'Showcase an end-to-end public dataset pipeline with documented SQL transformations.',
    },
    {
      roleTitle: 'Cloud & DevOps Platform Engineer',
      field: 'Cloud Infrastructure & Site Reliability',
      keywords: ['aws', 'gcp', 'azure', 'docker', 'kubernetes', 'ci/cd', 'terraform', 'linux', 'devops', 'cloud', 'infra'],
      salary: isEntry ? '$82,000 – $122,000 / yr' : isSenior ? '$150,000 – $225,000 / yr' : '$115,000 – $185,000 / yr',
      demandOutlook: 'High Growth (+22% Demand)',
      whyItFits: 'Fits engineers who enjoy automation, scalable deployments, observability, and zero-downtime systems.',
      coreSkillsRequired: ['Docker & Kubernetes', 'AWS / GCP', 'Terraform / IaC', 'CI/CD Pipelines', 'Observability'],
      dayToDayOverview: 'Automating release pipelines, hardening cluster security, optimizing cloud spend, and improving service SLOs.',
      entryPathTip: 'Document a reproducible Terraform + CI/CD deployment architecture on GitHub.',
    },
    {
      roleTitle: 'Technical Product Manager',
      field: 'Product Strategy & Engineering Leadership',
      keywords: ['product', 'roadmap', 'strategy', 'user research', 'agile', 'stakeholder', 'metrics', 'growth', 'pm'],
      salary: isEntry ? '$85,000 – $125,000 / yr' : isSenior ? '$155,000 – $235,000 / yr' : '$120,000 – $190,000 / yr',
      demandOutlook: 'Strong Demand (+14% Demand)',
      whyItFits: 'Great fit if you enjoy connecting technical architecture with customer outcomes and prioritization.',
      coreSkillsRequired: ['Product Discovery', 'SQL / Funnel Metrics', 'API Literacy', 'Roadmapping', 'Stakeholder Alignment'],
      dayToDayOverview: 'Defining feature specs, analyzing activation metrics, partnering with engineering, and prioritizing quarterly bets.',
      entryPathTip: 'Publish 2 concise product teardowns showing user pain points, KPIs, and scoped MVP solutions.',
    },
  ];

  const ranked = catalog
    .map((item) => {
      const hits = item.keywords.filter((kw) => combined.includes(kw));
      return { item, hits };
    })
    .sort((a, b) => b.hits.length - a.hits.length)
    .slice(0, 5);

  return {
    summary: `Based on your ${experienceLevel} background${skillsAndInterests ? ` and focus on "${skillsAndInterests.slice(0, 80)}"` : ''}, these 5 high-demand career paths offer strong market compensation and growth.`,
    recommendedRoles: ranked.map(({ item, hits }) => ({
      roleTitle: item.roleTitle,
      field: item.field,
      salaryRange: item.salary,
      demandOutlook: item.demandOutlook,
      whyItFits:
        hits.length > 0
          ? `${item.whyItFits} Directly aligns with your background in ${hits.slice(0, 3).join(', ')}.`
          : item.whyItFits,
      coreSkillsRequired: item.coreSkillsRequired,
      dayToDayOverview: item.dayToDayOverview,
      entryPathTip: item.entryPathTip,
    })),
  };
}

// 7. Role Discovery Endpoint (Skills & Interests -> Recommended Roles + Salary & Field Info)
app.post('/api/roles/discover', async (req, res) => {
  const { skillsAndInterests = '', experienceLevel = 'Mid-Level', resumeText = '' } = req.body || {};
  if (!skillsAndInterests.trim() && !resumeText.trim()) {
    return res.status(400).json({ error: 'Please share your skills, interests, or background to explore matching roles.' });
  }

  try {
    if (!ai) {
      return res.json(heuristicRoleDiscovery(skillsAndInterests, experienceLevel, resumeText));
    }

    const prompt = `You are an expert Career Counselor & Tech Market Compensation Analyst.
A user is exploring which career role best fits them.
Their stated Skills & Interests: "${skillsAndInterests.slice(0, 2000)}"
Experience Level: "${experienceLevel}"
${resumeText ? `Optional Resume Context:\n${resumeText.slice(0, 4000)}` : ''}

Recommend 5 distinct, realistic career roles/fields that fit their interests and strengths.
For each role include:
- roleTitle: clear standard job title
- field: broader industry/domain field
- salaryRange: realistic annual market salary range in USD (adjusted sensibly for ${experienceLevel})
- demandOutlook: hiring demand outlook (e.g. "High Demand (+22% YoY)")
- whyItFits: 1-2 sentences tying directly to their stated skills/interests
- coreSkillsRequired: 5 core skills needed
- dayToDayOverview: honest 1-2 sentence summary of daily responsibilities
- entryPathTip: 1 practical step to stand out when applying`;

    const schema = {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        recommendedRoles: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roleTitle: { type: 'string' },
              field: { type: 'string' },
              salaryRange: { type: 'string' },
              demandOutlook: { type: 'string' },
              whyItFits: { type: 'string' },
              coreSkillsRequired: { type: 'array', items: { type: 'string' } },
              dayToDayOverview: { type: 'string' },
              entryPathTip: { type: 'string' },
            },
            required: ['roleTitle', 'field', 'salaryRange', 'demandOutlook', 'whyItFits', 'coreSkillsRequired', 'dayToDayOverview', 'entryPathTip'],
          },
        },
      },
      required: ['summary', 'recommendedRoles'],
    };

    const result = await runStructuredJsonPrompt<any>(prompt, schema);
    res.json(result);
  } catch (error: any) {
    console.warn('Using heuristic role discovery fallback:', error?.message || error);
    return res.json(heuristicRoleDiscovery(skillsAndInterests, experienceLevel, resumeText));
  }
});

function heuristicCareerPath(
  parsedProfile: any,
  resumeText: string,
  targetRoles: string[],
  targetJobDescription: string
) {
  const targetRole = (targetRoles[0] || '').trim() || 'Full Stack Engineer';
  const rawSkills: string[] = [
    ...(Array.isArray(parsedProfile?.skills?.technical) ? parsedProfile.skills.technical : []),
    ...(Array.isArray(parsedProfile?.skills?.tools) ? parsedProfile.skills.tools : []),
  ].filter(Boolean);

  const combinedResume = `${resumeText || ''} ${JSON.stringify(parsedProfile || {})}`.toLowerCase();
  const knownCompetencies = [
    'React', 'TypeScript', 'JavaScript', 'Node.js', 'Next.js', 'Python', 'SQL', 'PostgreSQL',
    'MongoDB', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'CI/CD', 'System Design', 'Automated Testing',
    'REST APIs', 'GraphQL', 'Tailwind CSS', 'Git', 'Observability', 'Microservices', 'LLMs', 'FastAPI',
  ];

  const detectedFromResume = knownCompetencies.filter((skill) =>
    combinedResume.includes(skill.toLowerCase())
  );
  const strongMatches = Array.from(new Set([...rawSkills, ...detectedFromResume])).slice(0, 8);
  const effectiveMatches = strongMatches.length > 0 ? strongMatches : ['Core Programming', 'Problem Solving'];

  // Identify missing requirements from job description & target role
  const roleLower = targetRole.toLowerCase();
  const roleExpectedSkills = roleLower.includes('data') || roleLower.includes('ml') || roleLower.includes('ai')
    ? ['Python', 'SQL', 'Data Modeling', 'LLM Evaluation', 'CI/CD', 'Observability']
    : roleLower.includes('frontend') || roleLower.includes('ui') || roleLower.includes('design')
    ? ['TypeScript', 'React', 'Accessibility (WCAG)', 'Core Web Vitals', 'Automated Testing', 'Design Systems']
    : roleLower.includes('devops') || roleLower.includes('cloud') || roleLower.includes('sre')
    ? ['Docker', 'Kubernetes', 'AWS', 'Terraform', 'CI/CD', 'Observability']
    : ['System Design', 'Automated Testing', 'CI/CD', 'Docker', 'Observability', 'PostgreSQL'];

  const jdCandidates = targetJobDescription
    ? knownCompetencies.filter((skill) => targetJobDescription.toLowerCase().includes(skill.toLowerCase()))
    : [];

  const benchmarkSkills = Array.from(new Set([...jdCandidates, ...roleExpectedSkills]));
  const missingFromBenchmark = benchmarkSkills.filter(
    (skill) => !combinedResume.includes(skill.toLowerCase())
  );

  const criticalGapCandidates = missingFromBenchmark.length > 0
    ? missingFromBenchmark.slice(0, 4)
    : [`${targetRole} System Architecture`, 'Automated Testing & CI/CD', 'Observability & Performance Profiling'];

  const criticalGaps = criticalGapCandidates.map((gap, index) => ({
    skill: gap,
    importance: index < 2 ? 'High' : 'Medium',
    whyItMatters: `Top ${targetRole} interviews and production teams expect hands-on depth in ${gap}.`,
    recommendedAction: `Build a documented feature or benchmark in your flagship project demonstrating ${gap} with measurable results.`,
  }));

  const overlapRatio = benchmarkSkills.length > 0
    ? (benchmarkSkills.length - missingFromBenchmark.length) / benchmarkSkills.length
    : 0.6;
  const matchScore = Math.max(54, Math.min(92, Math.round(56 + overlapRatio * 34)));

  return {
    targetRole,
    matchScore,
    estimatedTimeToReady: matchScore >= 80 ? '2 - 3 weeks' : matchScore >= 68 ? '4 - 6 weeks' : '6 - 8 weeks',
    executiveSummary: `Based on your current background in ${effectiveMatches.slice(0, 4).join(', ')}, you have a ${matchScore >= 75 ? 'strong' : 'solid'} foundation for ${targetRole}. Prioritizing ${criticalGaps.slice(0, 2).map((g) => g.skill).join(' and ')} alongside quantified portfolio case studies will make your profile stand out.`,
    skillGapAnalysis: {
      strongMatches: effectiveMatches.slice(0, 6),
      criticalGaps,
      emergingTrends: ['AI-Augmented Workflows', 'Structured Evals & Observability', 'Edge Compute'],
    },
    learningRoadmap: [
      {
        phase: 'Phase 1: Core Gap Closure & Architecture',
        duration: 'Weeks 1 - 2',
        goal: `Close primary technical gaps for ${targetRole} (${criticalGaps[0]?.skill || 'Core Architecture'}).`,
        milestones: [
          `Audit missing keywords for ${targetRole} in the ATS Score tab`,
          `Implement a focused module showcasing ${criticalGaps[0]?.skill || 'scalable design'}`,
          'Complete 3 targeted quizzes in Prep Bank',
        ],
        recommendedProject: {
          title: `${targetRole} Capstone Service`,
          description: `Production-inspired project demonstrating ${criticalGaps.slice(0, 2).map((g) => g.skill).join(', ')}, clean error handling, and documented performance metrics.`,
          techStack: effectiveMatches.slice(0, 3).concat(criticalGapCandidates.slice(0, 2)).slice(0, 4),
        },
        interviewChecklist: [
          'Explain key architectural trade-offs concisely',
          'Walk through edge-case handling and failure recovery',
        ],
      },
      {
        phase: 'Phase 2: Quantified Proof & Production Readiness',
        duration: 'Weeks 3 - 4',
        goal: 'Turn project work into verifiable XYZ metrics and reliable delivery pipelines.',
        milestones: [
          `Add ${criticalGaps[1]?.skill || 'automated testing & CI checks'} to your flagship repository`,
          'Rewrite top experience bullets using Google XYZ metrics',
          'Benchmark before/after latency, throughput, or reliability numbers',
        ],
        recommendedProject: {
          title: 'Instrumented Portfolio Case Study',
          description: 'Interactive showcase linking live demos, benchmarks, and technical architecture write-ups.',
          techStack: ['Portfolio Studio', ...effectiveMatches.slice(0, 3)].slice(0, 4),
        },
        interviewChecklist: [
          'Present clear before-and-after metrics for every headline project',
          'Defend database, caching, and API design choices under scale constraints',
        ],
      },
      {
        phase: 'Phase 3: Interview Mastery & Outreach',
        duration: 'Weeks 5 - 6',
        goal: `Sharpen live technical articulation and targeted ${targetRole} interview performance.`,
        milestones: [
          'Complete 4 Mock Prep sessions with voice practice',
          'Optimize LinkedIn headline and About section for recruiter search',
          'Maintain a daily streak in Streak & Tribes',
        ],
        recommendedProject: {
          title: 'Live Interview Storybank & Portfolio Site',
          description: 'Refined STAR behavioral stories paired with your live FolioReady Portfolio Site.',
          techStack: ['Mock Prep', 'STAR Framework', 'LinkedIn Review'],
        },
        interviewChecklist: [
          'Deliver crisp 90-second STAR stories on ownership and conflict resolution',
          'Prepare 3 thoughtful engineering questions for interviewers',
        ],
      },
    ],
    interviewFocusAreas: [
      `${targetRole} Core Technical Depth`,
      criticalGaps[0]?.skill || 'System Design & Trade-Off Analysis',
      'STAR Behavioral & Cross-Functional Ownership',
    ],
    recommendedCommunities: ['Full Stack & Cloud Navigators', 'Job Search & Interview War Room'],
  };
}

// 8. AI Career Path & Skill Gap Generator Endpoint
app.post('/api/career-path/generate', async (req, res) => {
  const { parsedProfile, resumeText = '', targetRoles = [], targetJobDescription = '' } = req.body || {};
  const targetRole = (targetRoles[0] || '').trim() || 'Full Stack Engineer';

  try {
    if (!ai) {
      return res.json(heuristicCareerPath(parsedProfile, resumeText, targetRoles, targetJobDescription));
    }

    const prompt = `You are a Principal Tech Career Strategist and Hiring Manager.
Candidate Target Role: "${targetRole}"
${targetJobDescription ? `Target Job Description Context:\n${targetJobDescription.slice(0, 3500)}\n` : ''}
Candidate Resume / Profile Data:
${(resumeText || JSON.stringify(parsedProfile || {})).slice(0, 10000)}

Perform an accurate Skill Gap Analysis comparing the candidate's current background against "${targetRole}" requirements, and create a practical 3-phase Learning Roadmap with concrete projects and interview checklists.`;

    const schema = {
      type: 'object',
      properties: {
        targetRole: { type: 'string' },
        matchScore: { type: 'number' },
        estimatedTimeToReady: { type: 'string' },
        executiveSummary: { type: 'string' },
        skillGapAnalysis: {
          type: 'object',
          properties: {
            strongMatches: { type: 'array', items: { type: 'string' } },
            criticalGaps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  skill: { type: 'string' },
                  importance: { type: 'string' },
                  whyItMatters: { type: 'string' },
                  recommendedAction: { type: 'string' },
                },
                required: ['skill', 'importance', 'whyItMatters', 'recommendedAction'],
              },
            },
            emergingTrends: { type: 'array', items: { type: 'string' } },
          },
          required: ['strongMatches', 'criticalGaps', 'emergingTrends'],
        },
        learningRoadmap: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              phase: { type: 'string' },
              duration: { type: 'string' },
              goal: { type: 'string' },
              milestones: { type: 'array', items: { type: 'string' } },
              recommendedProject: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  techStack: { type: 'array', items: { type: 'string' } },
                },
                required: ['title', 'description', 'techStack'],
              },
              interviewChecklist: { type: 'array', items: { type: 'string' } },
            },
            required: ['phase', 'duration', 'goal', 'milestones', 'recommendedProject', 'interviewChecklist'],
          },
        },
        interviewFocusAreas: { type: 'array', items: { type: 'string' } },
        recommendedCommunities: { type: 'array', items: { type: 'string' } },
      },
      required: ['targetRole', 'matchScore', 'estimatedTimeToReady', 'executiveSummary', 'skillGapAnalysis', 'learningRoadmap', 'interviewFocusAreas', 'recommendedCommunities'],
    };

    const result = await runStructuredJsonPrompt<any>(prompt, schema);
    res.json(result);
  } catch (error: any) {
    console.warn('Using heuristic career path fallback:', error?.message || error);
    return res.json(heuristicCareerPath(parsedProfile, resumeText, targetRoles, targetJobDescription));
  }
});

// Ensure unmatched API routes always return JSON instead of HTML
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// Production / Dev Vite mounting
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`FolioReady server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
