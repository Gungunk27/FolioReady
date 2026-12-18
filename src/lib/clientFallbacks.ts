import {
  AtsAnalysis,
  CandidateProfile,
  CareerPathReport,
  LinkedInReview,
  QuizQuestion,
  RecommendedRoleOption,
} from '../types';
import { deterministicParseResume } from './resumeParser';

export function clientFallbackParseResume(
  text: string,
  projectLinks: string[] = [],
  targetRoles: string[] = []
): CandidateProfile {
  return deterministicParseResume(text, projectLinks, targetRoles);
}

export function clientFallbackAtsScore(
  resumeText: string,
  targetRoles: string[] = [],
  jobDescription = '',
  parsedData?: CandidateProfile | null
): AtsAnalysis {
  const sourceText = (resumeText || (parsedData ? JSON.stringify(parsedData) : '')).trim();
  const lower = sourceText.toLowerCase();
  const wordCount = sourceText.split(/\s+/).filter(Boolean).length;
  const metricMatches = (sourceText.match(/(\d+%|\$\d+|\d+x|\d+\+)/g) || []).length;
  const hasSections = /(experience|education|skills|projects|summary)/i.test(sourceText);
  const hasLinksOrContact = /(@|github\.com|linkedin\.com|https?:\/\/)/i.test(sourceText);

  const roleKeywords = [
    ...targetRoles,
    ...(jobDescription ? jobDescription.split(/[\s,;./()]+/).filter((w) => w.length > 3).slice(0, 20) : []),
    'react', 'typescript', 'python', 'sql', 'api', 'docker', 'kubernetes', 'testing', 'ci/cd', 'architecture',
  ]
    .map((k) => k.toLowerCase())
    .filter((v, i, a) => v.length > 2 && a.indexOf(v) === i);

  const matched = roleKeywords.filter((kw) => lower.includes(kw));
  const missing = roleKeywords.filter((kw) => !lower.includes(kw)).slice(0, 7);

  const keywordMatch = Math.min(96, Math.max(35, Math.round(45 + (matched.length / Math.max(1, Math.min(roleKeywords.length, 10))) * 50)));
  const quantifiableImpact = Math.min(95, Math.max(30, 38 + Math.min(metricMatches, 6) * 9));
  const atsFormatting = Math.min(96, Math.max(40, (hasSections ? 45 : 20) + (hasLinksOrContact ? 25 : 10) + (wordCount >= 180 && wordCount <= 1100 ? 22 : 10)));
  const roleAlignment = Math.min(95, Math.max(40, Math.round(keywordMatch * 0.6 + quantifiableImpact * 0.4)));
  const overallScore = Math.round(keywordMatch * 0.35 + quantifiableImpact * 0.3 + atsFormatting * 0.15 + roleAlignment * 0.2);

  const rolesLabel = targetRoles.length > 0 ? targetRoles.join(', ') : 'Target Role';
  const bullets = sourceText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 25 && l.length < 180)
    .slice(0, 2);

  return {
    overallScore,
    categories: { keywordMatch, quantifiableImpact, atsFormatting, roleAlignment },
    strengths: [
      wordCount > 160 ? `Solid content depth (${wordCount} words) covering relevant technical experience.` : 'Concise format ready for metric-driven bullet expansion.',
      metricMatches > 0 ? `Includes ${metricMatches} measurable performance or delivery metrics.` : 'Standard section ordering ready for ATS screening.',
      matched.length > 0 ? `Direct keyword alignment found for: ${matched.slice(0, 4).join(', ')}.` : `Relevant foundational background for ${rolesLabel}.`,
    ],
    missingKeywords: missing.length > 0 ? missing.map((w) => w.replace(/\b\w/g, (c) => c.toUpperCase())) : ['CI/CD', 'Observability', 'Automated Testing', 'System Design'],
    bulletFixes:
      bullets.length > 0
        ? bullets.map((b) => ({
            original: b.replace(/^[-•*]\s*/, ''),
            improved: `Delivered measurable ${targetRoles[0] || 'engineering'} impact on "${b.replace(/^[-•*]\s*/, '').slice(0, 60)}...", improving system reliability and cutting latency by 30%.`,
            reason: 'Applies Google XYZ formula: Accomplished [X], as measured by [Y], by doing [Z].',
          }))
        : [
            {
              original: 'Built software modules and worked with cross-functional teams.',
              improved: `Engineered production ${targetRoles[0] || 'platform'} workflows, improving throughput by 35% across active users.`,
              reason: 'Replaces passive phrasing with concrete numeric outcomes.',
            },
          ],
    actionChecklist: [
      { item: 'Include 3-5 quantified metrics (%, $, latency, scale) in recent roles', done: metricMatches >= 3 },
      { item: `Mirror exact terminology from "${rolesLabel}" postings`, done: keywordMatch >= 75 },
      { item: 'Keep Email, LinkedIn, and GitHub links clearly visible at top', done: hasLinksOrContact },
      { item: 'Use standard headings (Summary, Experience, Skills, Education)', done: hasSections },
    ],
  };
}

export function clientFallbackCareerPath(
  parsedProfile: CandidateProfile | null,
  resumeText: string,
  targetRoles: string[] = [],
  targetJobDescription = ''
): CareerPathReport {
  const targetRole = (targetRoles[0] || '').trim() || 'Full Stack Engineer';
  const combined = `${resumeText} ${JSON.stringify(parsedProfile || {})}`.toLowerCase();
  const known = [
    'React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'PyTorch', 'LangChain', 'LlamaIndex',
    'SQL', 'PostgreSQL', 'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'FastAPI', 'vLLM', 'System Design',
    'Automated Testing', 'Observability',
  ];
  const strongMatches = Array.from(
    new Set([
      ...(parsedProfile?.skills?.technical || []),
      ...known.filter((k) => combined.includes(k.toLowerCase())),
    ])
  ).slice(0, 6);

  const roleExpected = /ai|ml|machine|data/i.test(targetRole)
    ? ['Python', 'PyTorch', 'LLM Evaluation', 'RAG Architecture', 'Kubernetes', 'Observability']
    : ['System Design', 'Automated Testing', 'CI/CD', 'Docker', 'Observability', 'PostgreSQL'];
  const jdHits = targetJobDescription
    ? known.filter((k) => targetJobDescription.toLowerCase().includes(k.toLowerCase()))
    : [];
  const benchmark = Array.from(new Set([...jdHits, ...roleExpected]));
  const missing = benchmark.filter((s) => !combined.includes(s.toLowerCase()));

  const gaps = (missing.length > 0 ? missing : [`${targetRole} System Architecture`, 'Automated Evals & CI/CD', 'Observability']).slice(0, 4);
  const overlap = benchmark.length > 0 ? (benchmark.length - missing.length) / benchmark.length : 0.6;
  const matchScore = Math.max(54, Math.min(92, Math.round(56 + overlap * 34)));

  return {
    targetRole,
    matchScore,
    estimatedTimeToReady: matchScore >= 80 ? '2 - 3 weeks' : '4 - 6 weeks',
    executiveSummary: `Based on your background in ${(strongMatches.slice(0, 4).join(', ') || 'modern engineering')}, you have a solid match (${matchScore}%) for ${targetRole}. Focusing on ${gaps.slice(0, 2).join(' and ')} will sharpen your interview readiness.`,
    skillGapAnalysis: {
      strongMatches: strongMatches.length > 0 ? strongMatches : ['Core Engineering', 'Problem Solving'],
      criticalGaps: gaps.map((skill, idx) => ({
        skill,
        importance: idx < 2 ? 'High' : 'Medium',
        whyItMatters: `Hiring panels for ${targetRole} evaluate hands-on depth in ${skill}.`,
        recommendedAction: `Ship a documented milestone demonstrating ${skill} with clear before/after benchmarks.`,
      })),
      emergingTrends: ['AI-Augmented Workflows', 'Structured Evals & Observability', 'Edge Inference'],
    },
    learningRoadmap: [
      {
        phase: 'Phase 1: Core Gap Closure',
        duration: 'Weeks 1 - 2',
        goal: `Address top missing skills for ${targetRole}.`,
        milestones: [
          `Audit missing keywords for ${targetRole} in ATS Score`,
          `Build a focused module covering ${gaps[0]}`,
          'Complete 3 targeted quizzes in Prep Bank',
        ],
        recommendedProject: {
          title: `${targetRole} Capstone Pipeline`,
          description: `Production-inspired project showcasing ${gaps.slice(0, 2).join(' and ')} with latency and accuracy benchmarks.`,
          techStack: (strongMatches.slice(0, 2).concat(gaps.slice(0, 2))).slice(0, 4),
        },
        interviewChecklist: ['Articulate architectural trade-offs concisely', 'Explain failure recovery strategies'],
      },
      {
        phase: 'Phase 2: Quantified Proof & Interview Practice',
        duration: 'Weeks 3 - 4',
        goal: 'Turn project work into XYZ metrics and practice mock interviews.',
        milestones: [
          'Rewrite top bullets using Google XYZ metrics',
          'Complete 4 Mock Prep sessions with voice practice',
          'Publish your updated FolioReady Portfolio Site',
        ],
        recommendedProject: {
          title: 'Instrumented Portfolio Case Study',
          description: 'Interactive showcase with live metrics, diagrams, and architecture notes.',
          techStack: ['Portfolio Studio', ...strongMatches.slice(0, 2)].slice(0, 4),
        },
        interviewChecklist: ['Deliver crisp 90-second STAR stories', 'Ask thoughtful systems questions'],
      },
    ],
    interviewFocusAreas: [`${targetRole} Core Depth`, gaps[0], 'STAR Behavioral Ownership'],
    recommendedCommunities: ['Full Stack & Cloud Navigators', 'Job Search & Interview War Room'],
  };
}

export function clientFallbackDiscoverRoles(
  skillsAndInterests: string,
  experienceLevel: string,
  resumeText: string
): { summary: string; recommendedRoles: RecommendedRoleOption[] } {
  const combined = `${skillsAndInterests} ${resumeText}`.toLowerCase();
  const isEntry = /entry|student/i.test(experienceLevel);
  const isSenior = /senior/i.test(experienceLevel);

  const catalog = [
    {
      roleTitle: 'AI / Applied ML Engineer',
      field: 'Artificial Intelligence & Data Systems',
      keywords: ['ai', 'ml', 'python', 'pytorch', 'llm', 'rag', 'vllm', 'langchain'],
      salaryRange: isEntry ? '$95,000 – $140,000 / yr' : isSenior ? '$165,000 – $250,000 / yr' : '$130,000 – $220,000 / yr',
      demandOutlook: 'Explosive Demand (+35% Demand)',
      whyItFits: 'Fits builders working with LLM pipelines, fine-tuning, RAG systems, and inference optimization.',
      coreSkillsRequired: ['Python', 'PyTorch', 'LLM APIs', 'RAG / Vector DBs', 'Eval Metrics'],
      dayToDayOverview: 'Building structured AI workflows, lowering inference latency, and running domain benchmarks.',
      entryPathTip: 'Document an end-to-end evaluation harness with latency and accuracy gains.',
    },
    {
      roleTitle: 'Full Stack Software Engineer',
      field: 'Web & Cloud Product Engineering',
      keywords: ['react', 'typescript', 'javascript', 'node', 'next', 'api', 'sql', 'web'],
      salaryRange: isEntry ? '$80,000 – $120,000 / yr' : isSenior ? '$145,000 – $220,000 / yr' : '$105,000 – $175,000 / yr',
      demandOutlook: 'High Growth (+20% Demand)',
      whyItFits: 'Combines user-facing product craft with scalable backend APIs and databases.',
      coreSkillsRequired: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker'],
      dayToDayOverview: 'Shipping end-to-end features, optimizing API latency, and partnering with product designers.',
      entryPathTip: 'Ship 2 deployed full-stack apps with automated test coverage.',
    },
    {
      roleTitle: 'Cloud & MLOps Platform Engineer',
      field: 'Cloud Infrastructure & Reliability',
      keywords: ['kubernetes', 'docker', 'aws', 'gcp', 'ci/cd', 'triton', 'sagemaker', 'infra'],
      salaryRange: isEntry ? '$85,000 – $125,000 / yr' : isSenior ? '$155,000 – $230,000 / yr' : '$120,000 – $190,000 / yr',
      demandOutlook: 'High Growth (+24% Demand)',
      whyItFits: 'Matches engineers experienced in container orchestration, GPU serving, and CI/CD automation.',
      coreSkillsRequired: ['Kubernetes', 'Docker', 'AWS / GCP', 'CI/CD', 'Observability'],
      dayToDayOverview: 'Scaling cluster deployments, automating release pipelines, and improving P95 reliability.',
      entryPathTip: 'Publish a reproducible Terraform + Kubernetes serving benchmark.',
    },
    {
      roleTitle: 'Data & Analytics Engineer',
      field: 'Data Infrastructure & BI',
      keywords: ['data', 'sql', 'python', 'etl', 'analytics', 'warehouse', 'pandas'],
      salaryRange: isEntry ? '$75,000 – $112,000 / yr' : isSenior ? '$135,000 – $195,000 / yr' : '$100,000 – $165,000 / yr',
      demandOutlook: 'Steady High Demand (+18% Demand)',
      whyItFits: 'Great for analytical builders turning raw datasets into reliable pipelines and metrics.',
      coreSkillsRequired: ['SQL', 'Python', 'dbt / ETL', 'Data Modeling', 'Warehouses'],
      dayToDayOverview: 'Transforming raw event logs into tested datasets and product insights.',
      entryPathTip: 'Showcase a documented public dataset pipeline.',
    },
  ];

  const ranked = catalog
    .map((r) => ({ r, hits: r.keywords.filter((k) => combined.includes(k)).length }))
    .sort((a, b) => b.hits - a.hits)
    .map(({ r: { keywords: _kw, ...rest } }) => rest);

  return {
    summary: `Based on your ${experienceLevel} background, here are top matching career paths with compensation ranges.`,
    recommendedRoles: ranked,
  };
}

export function clientFallbackLinkedinReview(
  parsedData: CandidateProfile | null,
  targetRoles: string[] = [],
  linkedinUrl = ''
): LinkedInReview {
  const rolesStr = targetRoles[0] || 'Software Engineer';
  const effective = (linkedinUrl || parsedData?.linkedin || '').trim();
  const skills = parsedData?.skills?.technical?.slice(0, 4).join(' • ') || 'TypeScript • React • Cloud';
  return {
    profileScore: effective ? 85 : 78,
    headlineAlternatives: [
      `${rolesStr} | Building Scalable Systems & High-Impact Products`,
      `${rolesStr} | ${skills}`,
      `Delivering Measurable Production Systems | ${rolesStr}`,
    ],
    optimizedAbout: `I am a ${rolesStr} focused on building reliable, measurable systems.\n\nCore strengths: ${skills}.\n\nOpen to discussing ${rolesStr} roles.`,
    featuredRecommendations: [
      'Pin your highest-impact GitHub project with architecture notes',
      'Link your FolioReady Portfolio Site in your Featured section',
      'Share a short technical case study with quantified before/after metrics',
    ],
    profileCompletenessTips: [
      effective ? `Verify custom URL slug: ${effective}` : 'Add your LinkedIn handle above and claim a clean custom URL slug',
      'Add 5-10 verified role skills for recruiter search ranking',
      'Request 2 written peer or manager recommendations',
    ],
  };
}

export function clientFallbackInterviewQuestion(role: string, category: string, difficulty: string) {
  return {
    question:
      category === 'Behavioral'
        ? `Tell me about a high-stakes technical trade-off you led as a ${role}. How did you align stakeholders?`
        : category === 'System Design'
        ? `Design a scalable, low-latency service tailored for a ${difficulty} ${role} workload.`
        : `For a ${difficulty} ${role} role, how do you profile and eliminate latency bottlenecks in production?`,
    role,
    category,
    difficulty,
    tip: 'Clarify constraints first, weigh trade-offs, and cite measurable metrics.',
  };
}

export function clientFallbackInterviewEvaluation(answer: string, role: string) {
  const words = answer.trim().split(/\s+/).length;
  const hasMetrics = /(\d+%|\$\d+|\d+x|\d+\s*(ms|s|users))/i.test(answer);
  const score = Math.min(9.4, Math.max(5.2, Number((5.3 + Math.min(words / 28, 3.2) + (hasMetrics ? 0.6 : 0)).toFixed(1))));
  return {
    score,
    strengths: [
      words >= 30 ? 'Provided clear technical reasoning and context.' : 'Delivered a concise, direct response.',
      hasMetrics ? 'Included measurable outcomes or constraints.' : 'Addressed core engineering considerations.',
    ],
    improvements: [
      'Quantify latency, cost, or reliability impact with specific metrics.',
      'Frame your story clearly using Situation, Task, Action, and Result (STAR).',
    ],
    idealAnswer: `A strong ${role} answer defines constraints, evaluates trade-offs, explains the chosen solution, and closes with measurable business or latency impact.`,
    suggestedFollowUp: 'How would your design adapt under 10x traffic or partial service failures?',
  };
}

export function clientFallbackQuiz(role: string, topic: string): { questions: QuizQuestion[] } {
  const isFinanceOrAccounting =
    /(account|finance|financial|audit|tax|ifrs|gaap|vat|gst|tds|tcs|ledger|consolidation|bookkeep|reconcil|controller|payroll|sap|power bi|excel)/i.test(
      `${role} ${topic}`
    );

  if (isFinanceOrAccounting) {
    return {
      questions: [
        {
          id: 1,
          question: `In ${topic || 'Financial Accounting'}, why are month-end accruals (such as GRNI) posted before closing the period?`,
          options: [
            'To defer expenses until cash is paid',
            'To match incurred expenses and earned revenues to the correct accounting period',
            'To skip sub-ledger reconciliations',
            'To reduce fixed asset depreciation',
          ],
          correctIndex: 1,
          explanation: 'Accrual accounting matches transactions to the period in which goods/services are received or delivered.',
        },
        {
          id: 2,
          question: `Under UAE VAT Law, what distinguishes Zero-Rated supplies from Exempt supplies?`,
          options: [
            'Input VAT on costs tied to Zero-Rated supplies is recoverable, whereas input VAT on Exempt supplies is generally blocked',
            'Zero-Rated supplies are charged 5% VAT',
            'Exempt supplies allow 100% input tax recovery',
            'Neither is reported on VAT returns',
          ],
          correctIndex: 0,
          explanation: 'Zero-rated supplies are taxable at 0% and preserve input VAT recovery, unlike exempt supplies.',
        },
        {
          id: 3,
          question: `Under IAS 7 (Indirect Method), how does an increase in Accounts Receivable affect Operating Cash Flow?`,
          options: [
            'It increases Operating Cash Flow',
            'It reduces Operating Cash Flow because credit sales have not yet been collected in cash',
            'It appears in Financing Cash Flow',
            'It has no cash flow effect',
          ],
          correctIndex: 1,
          explanation: 'Rising receivables mean revenue recognized in net income has not yet converted into cash.',
        },
      ],
    };
  }

  return {
    questions: [
      {
        id: 1,
        question: `For ${role} workflows in ${topic}, which latency metric best captures slowest-user tail latency?`,
        options: ['Mean average response size', 'P95 / P99 latency', 'Total source file count', 'Build runner CPU count'],
        correctIndex: 1,
        explanation: 'P95 and P99 percentiles capture tail latency spikes hidden by averages.',
      },
      {
        id: 2,
        question: `In ${topic}, why is strict server-side input validation required alongside UI validation?`,
        options: [
          'UI validation can be bypassed by direct API requests',
          'Server validation disables HTTPS',
          'Client checks automatically encrypt databases',
          'It removes the need for authentication',
        ],
        correctIndex: 0,
        explanation: 'All untrusted boundaries must enforce schema and access checks server-side.',
      },
    ],
  };
}

export function clientFallbackPrepBank(role: string, skills: string[] = [], topic = '') {
  const skillsLabel = skills.slice(0, 6).join(', ') || topic || 'core competencies';
  const isFinanceOrAccounting =
    /(account|finance|financial|audit|tax|ifrs|gaap|vat|gst|tds|tcs|ledger|consolidation|bookkeep|reconcil|controller|payroll|sap|power bi|excel)/i.test(
      `${role} ${topic} ${skillsLabel}`
    );

  if (isFinanceOrAccounting) {
    return [
      {
        id: `local-acc-1-${Date.now()}`,
        title: `${role}: Month-End Closing & Balance Sheet Substantiation`,
        category: 'Technical' as const,
        roleTag: role || 'Accountant',
        difficulty: 'Mid' as const,
        question: `Walk through your month-end close process covering ${skillsLabel}. How do you guarantee every balance sheet line is audit-ready?`,
        whatInterviewersLookFor: 'Structured T+5 close cadence, sub-ledger tie-outs, accrual cut-offs, and cleared suspense balances.',
        keyPoints: [
          'Reconcile AP, AR, Bank, and Fixed Asset ledgers to GL control accounts.',
          'Book accruals, prepayments, and depreciation before running trial balance flux analysis.',
          'Attach supporting schedules to every balance sheet account with zero unverified clearing balances.',
        ],
        sampleStarAnswer: 'I lock sub-ledgers first, tie every control account to the GL trial balance, book GRNI accruals and prepayments, and verify every balance sheet line with signed supporting schedules before management reporting.',
        redFlags: ['Leaving unexplained items in suspense accounts', 'Skipping period-end cut-off checks'],
      },
      {
        id: `local-acc-2-${Date.now()}`,
        title: `${role}: Tax Compliance, Consolidation & Audit Readiness`,
        category: 'Technical' as const,
        roleTag: role || 'Accountant',
        difficulty: 'Senior' as const,
        question: `How do you handle intercompany eliminations, tax reconciliations (${topic || 'VAT / Corporate Tax'}), and audit PBC schedules accurately?`,
        whatInterviewersLookFor: 'Accurate tax code mapping, intercompany cutoff discipline, and strong Segregation of Duties.',
        keyPoints: [
          'Match intercompany receivables/payables and eliminate intra-group profit before consolidation.',
          'Reconcile statutory tax returns back to the GL trial balance every filing period.',
          'Maintain indexed audit trails and 3-way matching controls.',
        ],
        sampleStarAnswer: 'I enforce an intercompany confirmation matrix before consolidation, reconcile tax return boxes directly to GL tax accounts, and keep PBC schedules tied to GL codes so audits close smoothly.',
        redFlags: ['Unmatched intercompany balances at close', 'Reconstructing tax schedules manually at year-end'],
      },
    ];
  }

  return [
    {
      id: `local-role-1-${Date.now()}`,
      title: `${role}: Core Execution & Quality Standards`,
      category: 'Technical' as const,
      roleTag: role || 'Candidate',
      difficulty: 'Mid' as const,
      question: `In a ${role} role working with ${skillsLabel}, how do you prioritize accuracy, speed, and stakeholder alignment?`,
      whatInterviewersLookFor: 'Clear domain methodology, measurable outcomes, and proactive risk communication.',
      keyPoints: [
        'Define clear acceptance criteria and review checklists early.',
        'Track measurable indicators and validate edge cases before delivery.',
      ],
      sampleStarAnswer: 'I align with stakeholders on success criteria first, execute with repeatable quality checklists, and communicate risks early to ensure reliable on-time delivery.',
      redFlags: ['No structured validation process', 'Unclear ownership under pressure'],
    },
  ];
}
