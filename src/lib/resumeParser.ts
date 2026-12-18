import { CandidateProfile } from '../types';

const SECTION_PATTERNS: Array<{
  key: 'summary' | 'experience' | 'education' | 'projects' | 'skills' | 'certifications';
  re: RegExp;
}> = [
  {
    key: 'summary',
    re: /^(?:professional\s+summary|executive\s+summary|career\s+summary|summary|career\s+objective|objective|profile|about\s*me|overview)$/i,
  },
  {
    key: 'experience',
    re: /^(?:work\s+experience|professional\s+experience|employment\s+history|employment|experience|work\s+history|career\s+history|internships?|relevant\s+experience)$/i,
  },
  {
    key: 'education',
    re: /^(?:education|educational\s+background|academic\s+background|academics|academic\s+qualifications|qualifications|degrees?|scholastic\s+record)$/i,
  },
  {
    key: 'projects',
    re: /^(?:projects|personal\s+projects|key\s+projects|academic\s+projects|selected\s+projects|notable\s+projects)$/i,
  },
  {
    key: 'skills',
    re: /^(?:skills\s*(?:&|and)\s*certifications?|certifications?\s*(?:&|and)\s*skills|skills\s*(?:&|and)\s*tools|skills\s*(?:&|and)\s*expertise|skills|technical\s+skills|core\s+skills|professional\s+skills|key\s+skills|core\s+competencies|competencies|areas\s+of\s+expertise|domain\s+expertise|functional\s+skills|systems\s*(?:&|and)\s*(?:reporting\s+)?tools|technologies|tech\s+stack|tools\s*(?:&|and)\s*technologies|proficiencies|expertise)$/i,
  },
  {
    key: 'certifications',
    re: /^(?:certifications?|licenses?\s*(?:&|and)\s*certifications?|courses?\s*(?:&|and)\s*certifications?|awards?\s*(?:&|and)\s*honors?|achievements?|publications?|languages?)$/i,
  },
];

const INLINE_SECTION_RE =
  /^(Skills\s*(?:&|and)\s*Certifications?|Certifications?\s*(?:&|and)\s*Skills|Technical\s+Skills|Core\s+Competencies|Areas\s+of\s+Expertise|Skills\s*(?:&|and)\s*Tools|Professional\s+Summary|Executive\s+Summary|Work\s+Experience|Professional\s+Experience|Employment\s+History|Academic\s+Qualifications|Personal\s+Projects|Key\s+Projects|Skills|Summary|Experience|Education|Projects|Certifications?)\s*(?:[:•\-–—|]+\s*|\s+(?=[•▪◦➢➤]))(.+)$/i;

function normalizeHeading(line: string): string {
  return line
    .replace(/^#+\s*/, '')
    .replace(/[*_`]/g, '')
    .replace(/[:\-–—|•]+$/, '')
    .trim();
}

function detectSection(
  line: string
): { section: 'summary' | 'experience' | 'education' | 'projects' | 'skills' | 'certifications'; remainder: string } | null {
  const cleaned = normalizeHeading(line);
  if (cleaned && cleaned.length <= 54) {
    for (const { key, re } of SECTION_PATTERNS) {
      if (re.test(cleaned)) {
        return { section: key, remainder: '' };
      }
    }
  }

  const inlineMatch = line.replace(/^#+\s*/, '').replace(/[*_`]/g, '').trim().match(INLINE_SECTION_RE);
  if (inlineMatch) {
    const headingCandidate = normalizeHeading(inlineMatch[1]);
    const remainder = (inlineMatch[2] || '').trim();
    if (headingCandidate && remainder) {
      for (const { key, re } of SECTION_PATTERNS) {
        if (re.test(headingCandidate)) {
          return { section: key, remainder };
        }
      }
    }
  }

  return null;
}

const DATE_RANGE_RE =
  /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{2,4}|\b(?:19|20)\d{2}\b)\s*(?:[-–—to]+\s*(?:present|current|now|ongoing|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{2,4}|\b(?:19|20)\d{2}\b))?/i;

const DEGREE_RE =
  /\b(?:b\.?\s?tech|b\.?\s?e\.?|b\.?\s?s\.?|b\.?\s?sc|b\.?\s?com|b\.?\s?a\.?|b\.?\s?b\.?\s?a|m\.?\s?tech|m\.?\s?s\.?|m\.?\s?sc|m\.?\s?b\.?\s?a|m\.?\s?c\.?\s?a|bachelor|master|ph\.?\s?d|doctorate|diploma|associate|higher\s+secondary|high\s+school|sslc|hsc|plus\s+two|12th|10th|state\s+board|cbse|icse|university|college|institute|school)\b/i;

function splitSkillTokens(raw: string, allowPipe = false): string[] {
  const sepRe = allowPipe ? /[,;|•]+/ : /[,;•]+/;
  return raw
    .replace(/^[•\-*▪◦]\s*/, '')
    .split(sepRe)
    .map((t) => t.replace(/\.+$/, '').trim())
    .filter((t) => t.length > 0 && t.length <= 75);
}

export function deterministicParseResume(
  text: string,
  projectsInput: string[] = [],
  targetRoles: string[] = []
): CandidateProfile {
  const rawLines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const email = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] || '';
  const phone =
    text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,6}/)?.[0]?.trim() || '';
  const ghMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_.-]+/i);
  const liMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_.-]+/i);

  const allUrls = text.match(/https?:\/\/[^\s,;|)]+/gi) || [];
  const portfolioCandidate = allUrls.find((u) => !/linkedin\.com|github\.com/i.test(u));

  // Split into header lines (before first recognized section) + section buckets
  const headerLines: string[] = [];
  const sections: Record<'summary' | 'experience' | 'education' | 'projects' | 'skills' | 'certifications', string[]> = {
    summary: [],
    experience: [],
    education: [],
    projects: [],
    skills: [],
    certifications: [],
  };

  let activeSection: keyof typeof sections | null = null;
  for (const line of rawLines) {
    const detected = detectSection(line);
    if (detected) {
      activeSection = detected.section;
      if (detected.remainder) {
        const subChunks = detected.remainder
          .split(/\s*[•▪◦➢➤]\s+/)
          .map((c) => c.trim())
          .filter(Boolean);
        sections[activeSection].push(...subChunks);
      }
      continue;
    }
    if (!activeSection) {
      headerLines.push(line);
    } else if (activeSection === 'skills' && /[•▪◦➢➤]/.test(line)) {
      const subChunks = line
        .split(/\s*[•▪◦➢➤]\s+/)
        .map((c) => c.trim())
        .filter(Boolean);
      sections[activeSection].push(...subChunks);
    } else {
      sections[activeSection].push(line);
    }
  }

  // Name & Location & Headline from header lines
  let fullName = '';
  let location = '';
  let headerHeadline = '';
  for (const line of headerLines.slice(0, 6)) {
    const withoutLinks = line
      .split(/[|•]/)
      .map((s) => s.trim())
      .filter(
        (s) =>
          s &&
          !s.includes('@') &&
          !/https?:\/\/|linkedin\.com|github\.com/i.test(s) &&
          !/^\+?\d[\d\s\-()]{6,}$/.test(s)
      );

    if (!fullName && withoutLinks.length > 0 && withoutLinks[0].length <= 48 && !/\d{4}/.test(withoutLinks[0])) {
      fullName = withoutLinks[0].replace(/^#+\s*/, '');
      for (const token of withoutLinks.slice(1)) {
        if (!location && /,/.test(token) && token.length <= 50) {
          location = token;
        }
      }
      continue;
    }

    for (const token of withoutLinks) {
      if (!location && /,/.test(token) && token.length <= 50 && !/\d{4}/.test(token)) {
        location = token;
      } else if (!headerHeadline && token.length >= 4 && token.length <= 80 && token !== fullName) {
        headerHeadline = token;
      }
    }
  }

  const summary = sections.summary.join(' ').trim();

  // Skills extraction (preserves domain skills such as Finance, Accounting, Audit, Tax, Software, Tools, Certifications)
  const technicalSet = new Set<string>();
  const toolsSet = new Set<string>();
  const softSet = new Set<string>();

  for (const line of sections.skills) {
    const lower = line.toLowerCase();
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx < 45) {
      const label = line.slice(0, colonIdx).toLowerCase();
      const rest = line.slice(colonIdx + 1);
      if (/soft|interpersonal|leadership|communication/.test(label)) {
        splitSkillTokens(rest, true).forEach((t) => softSet.add(t));
      } else if (/\b(?:tools?|systems?|platforms?|software|frameworks?|clouds?|databases?|erp)\b|reporting\s+tools?/i.test(label)) {
        splitSkillTokens(rest, true).forEach((t) => toolsSet.add(t));
      } else if (/certif|course|license/.test(label)) {
        rest
          .split(/[|;•]+/)
          .map((t) => t.replace(/\.+$/, '').trim())
          .filter((t) => t.length > 0 && t.length <= 95)
          .forEach((t) => technicalSet.add(t));
      } else {
        splitSkillTokens(rest, true).forEach((t) => technicalSet.add(t));
      }
    } else if (/soft\s+skills/i.test(lower)) {
      splitSkillTokens(line.replace(/soft\s+skills/i, ''), true).forEach((t) => softSet.add(t));
    } else {
      splitSkillTokens(line, true).forEach((t) => technicalSet.add(t));
    }
  }

  for (const certLine of sections.certifications) {
    certLine
      .replace(/^[•\-*▪◦➢➤]\s*/, '')
      .split(/[|;•]+/)
      .map((t) => t.replace(/\.+$/, '').trim())
      .filter((t) => t.length > 0 && t.length <= 95)
      .forEach((t) => technicalSet.add(t));
  }

  // Experience extraction
  const experience: CandidateProfile['experience'] = [];
  let currentExp: CandidateProfile['experience'][number] | null = null;

  for (const line of sections.experience) {
    const isBullet = /^[•\-*▪◦➢➤]/.test(line);
    const hasDate = DATE_RANGE_RE.test(line);
    const hasPipe = /\s[|@–—]\s|\s+at\s+/i.test(line);

    if (!isBullet && (hasDate || (hasPipe && line.length < 110))) {
      if (currentExp) experience.push(currentExp);
      const dateMatch = line.match(DATE_RANGE_RE);
      const period = dateMatch ? dateMatch[0].trim() : '';
      const stripped = line.replace(DATE_RANGE_RE, '').replace(/[()]/g, '').replace(/[|,\-–—]\s*$/, '').trim();
      const parts = stripped.split(/\s*[|@]\s*|\s+at\s+|\s+[–—]\s+|\s+-\s+/i).map((p) => p.trim()).filter(Boolean);

      currentExp = {
        role: parts[0] || stripped || 'Role',
        company: parts[1] || '',
        period,
        location: parts[2] || '',
        bullets: [],
      };
    } else if (currentExp) {
      const cleanedBullet = line.replace(/^[•\-*▪◦➢➤]\s*/, '').trim();
      if (cleanedBullet) {
        if (
          !currentExp.company &&
          !isBullet &&
          currentExp.bullets.length === 0 &&
          cleanedBullet.length < 70 &&
          !/[.!?]$/.test(cleanedBullet)
        ) {
          const dateMatch = cleanedBullet.match(DATE_RANGE_RE);
          if (dateMatch && !currentExp.period) {
            currentExp.period = dateMatch[0].trim();
            const rest = cleanedBullet.replace(DATE_RANGE_RE, '').replace(/[()|,\-–—]+$/g, '').trim();
            if (rest) currentExp.company = rest;
          } else {
            currentExp.company = cleanedBullet;
          }
        } else {
          currentExp.bullets.push(cleanedBullet);
        }
      }
    } else {
      currentExp = {
        role: line.replace(/^[•\-*▪◦➢➤]\s*/, '').trim(),
        company: '',
        period: '',
        location: '',
        bullets: [],
      };
    }
  }
  if (currentExp) experience.push(currentExp);

  // Education extraction (strictly academic institutions/degrees — never skills or certifications)
  const education: CandidateProfile['education'] = [];
  let currentEdu: CandidateProfile['education'][number] | null = null;
  for (const line of sections.education) {
    const cleanLine = line.replace(/^[•\-*▪◦➢➤]\s*/, '').trim();
    if (!cleanLine) continue;
    const yearMatch = cleanLine.match(/(?:19|20)\d{2}(?:\s*[-–—]\s*(?:present|current|(?:19|20)\d{2}))?/i);
    const looksLikeDegree =
      /\b(?:b\.?\s?tech|b\.?\s?e\.?|b\.?\s?s\.?|b\.?\s?sc|b\.?\s?com|b\.?\s?a\.?|b\.?\s?b\.?\s?a|m\.?\s?tech|m\.?\s?s\.?|m\.?\s?sc|m\.?\s?b\.?\s?a|m\.?\s?c\.?\s?a|bachelor|master|ph\.?\s?d|doctorate|diploma|associate|higher\s+secondary|high\s+school|sslc|hsc|plus\s+two|12th|10th)\b/i.test(
        cleanLine
      );
    const looksLikeInstitution = /\b(?:university|college|institute|school|board|academy|cbse|icse)\b/i.test(cleanLine);
    const looksLikeNewEntry =
      !currentEdu ||
      (looksLikeDegree && Boolean(currentEdu.degree) && currentEdu.degree !== currentEdu.institution) ||
      (looksLikeInstitution &&
        Boolean(currentEdu.institution) &&
        Boolean(currentEdu.degree) &&
        !/^(?:gpa|cgpa|grade|score|percentage)/i.test(cleanLine)) ||
      Boolean(yearMatch && cleanLine.length > 15 && DEGREE_RE.test(cleanLine));

    if (looksLikeNewEntry) {
      if (currentEdu) education.push(currentEdu);
      const year = yearMatch ? yearMatch[0].trim() : '';
      const rest = cleanLine.replace(yearMatch?.[0] || '', '').replace(/[()]/g, '').replace(/[|,\-–—]\s*$/, '').trim();
      const parts = rest.split(/\s*[|–—]\s*|\s+-\s+|\s+from\s+|\s+at\s+/i).map((p) => p.trim()).filter(Boolean);
      const degreePart =
        parts.find((p) =>
          /\b(?:b\.?|m\.?|bachelor|master|ph\.?d|diploma|sslc|hsc|high\s+school|higher\s+secondary|science|commerce|arts|engineering|computer|accounting|finance)\b/i.test(
            p
          )
        ) || '';
      const instPart = parts.find((p) => p !== degreePart) || (degreePart ? '' : parts[0] || cleanLine);

      currentEdu = {
        degree: degreePart || (looksLikeInstitution ? '' : cleanLine),
        institution: instPart,
        year,
        details: '',
      };
    } else if (currentEdu) {
      if (!currentEdu.degree && looksLikeDegree) {
        currentEdu.degree = cleanLine;
      } else if (!currentEdu.institution && (looksLikeInstitution || cleanLine.length < 80)) {
        currentEdu.institution = cleanLine;
      } else {
        currentEdu.details = currentEdu.details ? `${currentEdu.details} • ${cleanLine}` : cleanLine;
      }
    }
  }
  if (currentEdu) {
    if (!currentEdu.degree && currentEdu.institution) {
      currentEdu.degree = currentEdu.institution;
      currentEdu.institution = '';
    }
    education.push(currentEdu);
  }

  // Projects extraction strictly from resume PROJECTS section + explicit user-supplied projectLinks
  const projects: CandidateProfile['projects'] = [];
  let currentProj: CandidateProfile['projects'][number] | null = null;
  for (const line of sections.projects) {
    const isBullet = /^[•\-*▪◦➢➤]/.test(line);
    const cleanLine = line.replace(/^[•\-*▪◦➢➤]\s*/, '').trim();
    if (!cleanLine) continue;
    const urlMatch = cleanLine.match(/https?:\/\/[^\s)]+/i);

    if (!isBullet && (cleanLine.length < 85 || /\s[|–—]\s/.test(cleanLine))) {
      if (currentProj) projects.push(currentProj);
      const parts = cleanLine
        .replace(urlMatch?.[0] || '', '')
        .split(/\s*[|–—]\s*/)
        .map((p) => p.trim())
        .filter(Boolean);
      const techCandidates = parts[1] ? splitSkillTokens(parts[1]) : [];
      currentProj = {
        title: parts[0] || cleanLine,
        description: '',
        tech: techCandidates,
        link: urlMatch?.[0] || '',
        metrics: '',
      };
    } else if (currentProj) {
      if (urlMatch && !currentProj.link) currentProj.link = urlMatch[0];
      const textOnly = cleanLine.replace(urlMatch?.[0] || '', '').trim();
      if (textOnly) {
        currentProj.description = currentProj.description ? `${currentProj.description} ${textOnly}` : textOnly;
      }
    } else {
      currentProj = {
        title: cleanLine.slice(0, 60),
        description: cleanLine,
        tech: [],
        link: urlMatch?.[0] || '',
        metrics: '',
      };
    }
  }
  if (currentProj) projects.push(currentProj);

  const existingLinks = new Set(projects.map((p) => (p.link || '').toLowerCase()).filter(Boolean));
  for (const [idx, rawLink] of (projectsInput || []).entries()) {
    const cleanLink = typeof rawLink === 'string' ? rawLink.trim() : '';
    if (cleanLink && !existingLinks.has(cleanLink.toLowerCase())) {
      let title = `Project ${projects.length + idx + 1}`;
      if (cleanLink.includes('github.com')) {
        const parts = cleanLink.split('/').filter(Boolean);
        title = parts[parts.length - 1] || title;
      }
      projects.push({
        title: title.replace(/[-_]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        description: '',
        tech: [],
        link: cleanLink,
        metrics: '',
      });
    }
  }

  return {
    fullName,
    headline: headerHeadline || targetRoles[0] || '',
    email,
    phone,
    location,
    github: ghMatch ? (ghMatch[0].startsWith('http') ? ghMatch[0] : `https://${ghMatch[0]}`) : '',
    linkedin: liMatch ? (liMatch[0].startsWith('http') ? liMatch[0] : `https://${liMatch[0]}`) : '',
    portfolioUrl: portfolioCandidate || '',
    summary,
    skills: {
      technical: Array.from(technicalSet),
      tools: Array.from(toolsSet),
      soft: Array.from(softSet),
    },
    experience,
    education,
    projects,
  };
}
