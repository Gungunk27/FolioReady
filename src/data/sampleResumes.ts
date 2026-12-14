import { CandidateProfile } from '../types';

export interface SampleResumeOption {
  id: string;
  name: string;
  roleTitle: string;
  targetRoles: string[];
  projectLinks: string[];
  resumeText: string;
  defaultProfile: CandidateProfile;
}

export const SAMPLE_RESUMES: SampleResumeOption[] = [
  {
    id: 'fullstack',
    name: 'Alex Chen',
    roleTitle: 'Full Stack Engineer (TypeScript, React, Node, Cloud)',
    targetRoles: ['Full Stack Engineer', 'Senior Frontend Engineer', 'Cloud Software Engineer'],
    projectLinks: [
      'https://github.com/alexchen/devflow-collaborative-ide',
      'https://github.com/alexchen/scale-query-cache',
      'https://devflow-live.demo.app'
    ],
    resumeText: `ALEX CHEN
San Francisco, CA | (415) 555-0192 | alex.chen.eng@gmail.com | linkedin.com/in/alexchen-dev | github.com/alexchen

PROFESSIONAL SUMMARY
Results-driven Full Stack Software Engineer with 4+ years of experience architecting distributed cloud applications, resilient microservices, and slick client-side user interfaces. Experienced in modern TypeScript, React, Next.js, Node.js, PostgreSQL, and AWS.

WORK EXPERIENCE
Senior Full Stack Engineer | CloudScale Systems, SF (2022 - Present)
- Architected and delivered a multi-tenant observability dashboard used by 120,000+ daily active enterprise users, reducing client rendering latency by 45%.
- Implemented asynchronous event-driven microservices with Node.js, Redis queues, and PostgreSQL handling 25M daily webhook requests with 99.99% uptime.
- Led migration from a legacy monolithic frontend to Vite + React 18 with modular module federation, decreasing developer build and hot-reload times by 65%.
- Mentored 5 mid and junior engineers, establishing code review rubrics and automated end-to-end testing with Playwright.

Software Engineer | Apex FinTech, Austin, TX (2020 - 2022)
- Built interactive financial ledger interfaces in TypeScript and Tailwind CSS, integrating real-time WebSocket market feeds.
- Automated CI/CD deployment pipelines on AWS ECS and GitHub Actions, cutting release cycles from bi-weekly to multiple times per day.
- Reduced database query bottlenecks by 60% through query plan inspection and Redis multi-layer caching.

TECHNICAL SKILLS
- Languages: TypeScript, JavaScript, Python, Go, SQL
- Frontend: React 18/19, Next.js, Tailwind CSS, Redux Toolkit, WebSockets, HTML5/CSS3
- Backend & Cloud: Node.js, Express, PostgreSQL, Redis, Docker, Kubernetes, AWS (S3, ECS, Lambda, CloudFront)
- Tooling: Git, Vite, Jest, Playwright, GitHub Actions, Terraform

EDUCATION
B.S. in Computer Science | University of Texas at Austin (2016 - 2020)
- Dean's Distinguished Graduate, President of Web Development Club`,
    defaultProfile: {
      fullName: 'Alex Chen',
      headline: 'Senior Full Stack Engineer | High-Scale Cloud & Modern Web Applications',
      email: 'alex.chen.eng@gmail.com',
      phone: '(415) 555-0192',
      location: 'San Francisco, CA (Open to Remote)',
      github: 'https://github.com/alexchen',
      linkedin: 'https://linkedin.com/in/alexchen-dev',
      portfolioUrl: 'https://alexchen.dev',
      availableForHire: true,
      summary: 'Results-driven Full Stack Engineer with 4+ years architecting distributed cloud platforms and snappy web experiences. Passionate about developer tooling, performance engineering, and scalable distributed architectures.',
      skills: {
        technical: ['TypeScript', 'React 19', 'Next.js', 'Node.js', 'PostgreSQL', 'Redis', 'AWS', 'Docker', 'GraphQL', 'Tailwind CSS'],
        tools: ['Git', 'Vite', 'Docker', 'GitHub Actions', 'Playwright', 'Jest', 'Postman', 'Figma'],
        soft: ['Technical Leadership', 'Cross-Functional Collaboration', 'System Architecture', 'Agile/Scrum', 'Mentorship']
      },
      experience: [
        {
          company: 'CloudScale Systems',
          role: 'Senior Full Stack Engineer',
          period: '2022 - Present',
          location: 'San Francisco, CA',
          bullets: [
            'Architected and delivered multi-tenant observability dashboard used by 120,000+ daily active enterprise users, reducing render latency by 45%.',
            'Implemented asynchronous event-driven microservices with Node.js and Redis handling 25M daily webhook requests with 99.99% uptime.',
            'Spearheaded migration to React 18 and Vite, decreasing developer build and hot-reload times by 65%.',
            'Mentored 5 junior engineers and established automated end-to-end testing standards.'
          ]
        },
        {
          company: 'Apex FinTech',
          role: 'Software Engineer',
          period: '2020 - 2022',
          location: 'Austin, TX',
          bullets: [
            'Built interactive financial ledger interfaces in TypeScript with real-time WebSocket market updates.',
            'Automated CI/CD pipelines on AWS ECS and GitHub Actions, cutting release cycles from 2 weeks to continuous delivery.',
            'Optimized PostgreSQL queries and Redis multi-layer caching, accelerating API responses by 60%.'
          ]
        }
      ],
      education: [
        {
          institution: 'University of Texas at Austin',
          degree: 'B.S. in Computer Science',
          year: '2016 - 2020',
          details: "Dean's Distinguished Graduate, President of Web Development Club"
        }
      ],
      projects: [
        {
          title: 'DevFlow Collaborative IDE',
          description: 'Browser-based real-time collaborative coding sandbox featuring CRDT synchronization, terminal execution via WebContainers, and AI code assistance.',
          tech: ['React', 'TypeScript', 'Node.js', 'WebSockets', 'Tailwind CSS'],
          link: 'https://github.com/alexchen/devflow-collaborative-ide',
          metrics: '4.2k GitHub Stars, 15k monthly active users'
        },
        {
          title: 'ScaleQuery Redis Cache',
          description: 'Lightweight distributed caching middleware for PostgreSQL queries with automatic TTL invalidation and sub-millisecond lookups.',
          tech: ['Node.js', 'TypeScript', 'Redis', 'PostgreSQL', 'Docker'],
          link: 'https://github.com/alexchen/scale-query-cache',
          metrics: 'Used in 10+ production microservices'
        },
        {
          title: 'CloudOps Live Monitor',
          description: 'Real-time telemetry and alerting dashboard displaying cluster health, error budgets, and latency heatmaps across multi-region deployments.',
          tech: ['Next.js', 'Tailwind CSS', 'Chart.js', 'AWS CloudWatch'],
          link: 'https://devflow-live.demo.app',
          metrics: 'Sub-second real-time alert dispatch'
        }
      ]
    }
  },
  {
    id: 'aiml',
    name: 'Maya Patel',
    roleTitle: 'AI / Machine Learning Engineer (LLMs, Python, PyTorch, RAG)',
    targetRoles: ['AI Engineer', 'Machine Learning Engineer', 'Applied AI Researcher'],
    projectLinks: [
      'https://github.com/mayapatel/rag-docu-agent',
      'https://github.com/mayapatel/llm-eval-benchmark',
      'https://huggingface.co/mayapatel/small-reasoning-model'
    ],
    resumeText: `MAYA PATEL
Seattle, WA | (206) 555-0144 | maya.patel.ai@gmail.com | linkedin.com/in/mayapatel-ai | github.com/mayapatel

SUMMARY
Applied AI Engineer with 3+ years experience fine-tuning foundation models, designing low-latency Retrieval-Augmented Generation (RAG) pipelines, and deploying production machine learning workflows on Kubernetes.

EXPERIENCE
AI Engineer | Synapse Intelligence, Seattle, WA (2023 - Present)
- Designed and deployed enterprise multi-agent RAG system indexing 5M+ enterprise documents using vector embeddings and hybrid BM25 search, reducing hallucinations by 64%.
- Fine-tuned open-source LLMs using LoRA/QLoRA on specialized legal & compliance datasets, outperforming generic models by 28% on domain benchmarks.
- Cut inference latency from 1.8s to 420ms by implementing model quantization (vLLM, TensorRT-LLM) and response streaming.

Machine Learning Engineer | DataVision Labs (2021 - 2023)
- Built computer vision defect-detection pipeline using PyTorch and OpenCV deployed on edge IoT devices, improving inspection precision to 99.2%.
- Created automated dataset synthesis and labeling workflows reducing manual annotation costs by $70,000 annually.

SKILLS
Python, PyTorch, LangChain, LlamaIndex, vLLM, HuggingFace, FastAPI, Docker, Kubernetes, AWS SageMaker, Vector DBs (Pinecone, Qdrant, Chroma), Triton Inference Server.

EDUCATION
M.S. in Computer Science (Machine Learning Specialization) | University of Washington (2019 - 2021)`,
    defaultProfile: {
      fullName: 'Maya Patel',
      headline: 'Applied AI & ML Engineer | Production LLMs, Agentic Systems & Scalable RAG',
      email: 'maya.patel.ai@gmail.com',
      phone: '(206) 555-0144',
      location: 'Seattle, WA (Remote Friendly)',
      github: 'https://github.com/mayapatel',
      linkedin: 'https://linkedin.com/in/mayapatel-ai',
      portfolioUrl: 'https://mayapatel.ai',
      availableForHire: true,
      summary: 'Applied AI Engineer specializing in production LLM inference, autonomous agents, and low-latency RAG architectures. Committed to turning cutting-edge AI breakthroughs into reliable, cost-efficient enterprise software.',
      skills: {
        technical: ['Python', 'PyTorch', 'LLMs & RAG', 'LangChain', 'vLLM', 'FastAPI', 'Vector Databases', 'Hugging Face', 'Quantization (LoRA)'],
        tools: ['Docker', 'Kubernetes', 'AWS SageMaker', 'Weights & Biases', 'Pinecone', 'Qdrant', 'Git'],
        soft: ['Research Translation', 'Experimentation Rigor', 'Technical Writing', 'Cross-Disciplinary Teamwork']
      },
      experience: [
        {
          company: 'Synapse Intelligence',
          role: 'AI Engineer',
          period: '2023 - Present',
          location: 'Seattle, WA',
          bullets: [
            'Designed and deployed enterprise multi-agent RAG system indexing 5M+ documents, reducing hallucinations by 64%.',
            'Fine-tuned open-source foundation models via LoRA/QLoRA, improving domain benchmark scores by 28%.',
            'Reduced average model inference latency from 1.8s to 420ms using vLLM and response streaming.'
          ]
        },
        {
          company: 'DataVision Labs',
          role: 'Machine Learning Engineer',
          period: '2021 - 2023',
          location: 'Remote',
          bullets: [
            'Built computer vision defect detection pipeline using PyTorch achieving 99.2% inspection precision.',
            'Created automated synthetic dataset generation workflow saving $70,000 in annotation expenses.'
          ]
        }
      ],
      education: [
        {
          institution: 'University of Washington',
          degree: 'M.S. in Computer Science (Machine Learning)',
          year: '2019 - 2021',
          details: 'Graduate Research in Representation Learning & NLP'
        }
      ],
      projects: [
        {
          title: 'DocuAgent Multi-Modal RAG',
          description: 'High-throughput enterprise document intelligence agent capable of semantic chunking, hybrid keyword/vector search, and citations.',
          tech: ['Python', 'LangChain', 'Qdrant', 'FastAPI', 'React'],
          link: 'https://github.com/mayapatel/rag-docu-agent',
          metrics: 'Sub-500ms retrieval across 5M+ pages'
        },
        {
          title: 'LLM Eval Benchmark Suite',
          description: 'Automated test harness assessing LLM reasoning accuracy, safety guardrails, and hallucination rates across customized test prompts.',
          tech: ['Python', 'PyTorch', 'HuggingFace', 'Streamlit'],
          link: 'https://github.com/mayapatel/llm-eval-benchmark',
          metrics: 'Used by 25+ open-source AI teams'
        }
      ]
    }
  },
  {
    id: 'frontend-design',
    name: 'Sophia Rivera',
    roleTitle: 'Senior Frontend & Product Designer (React, Design Systems, Animation)',
    targetRoles: ['Senior Frontend Engineer', 'Staff UI/UX Engineer', 'Design Systems Architect'],
    projectLinks: [
      'https://github.com/sophiarivera/aurora-design-system',
      'https://github.com/sophiarivera/spatial-canvas-ui',
      'https://aurora-ui.dev'
    ],
    resumeText: `SOPHIA RIVERA
New York, NY | (917) 555-0812 | sophia.rivera.ui@gmail.com | linkedin.com/in/sophiarivera | github.com/sophiarivera

SUMMARY
Senior Frontend Engineer with 5+ years of experience bridging engineering and design. Creator of accessible design systems, fluid micro-interactions, and high-performance WebGL/canvas web applications.

EXPERIENCE
Lead Frontend Engineer | Loomis Interactive, NY (2022 - Present)
- Created company-wide Design System adopted by 14 distinct product teams, accelerating feature development velocity by 35% and guaranteeing WCAG AAA compliance.
- Architected fluid interactive 3D product visualizer in Three.js and React Three Fiber, generating $1.2M in incremental e-commerce transactions.
- Championed Web Vitals optimization initiative, improving Core Web Vitals to 99% across all customer touchpoints.

UI Engineer | Canvas Studio (2019 - 2022)
- Rebuilt customer portal from scratch in React, TypeScript, and Tailwind CSS with sub-100ms transitions.
- Designed comprehensive Figma component library synced with code tokens via automated GitHub Action workflows.`,
    defaultProfile: {
      fullName: 'Sophia Rivera',
      headline: 'Senior Frontend Engineer & Design Systems Architect | React, TypeScript, Creative UI',
      email: 'sophia.rivera.ui@gmail.com',
      phone: '(917) 555-0812',
      location: 'New York, NY',
      github: 'https://github.com/sophiarivera',
      linkedin: 'https://linkedin.com/in/sophiarivera',
      portfolioUrl: 'https://sophiarivera.design',
      availableForHire: true,
      summary: 'Senior Frontend Engineer bridging the gap between pixel-perfect aesthetics and engineering scalability. Specialized in accessible design systems, fluid micro-interactions, and blazing fast web apps.',
      skills: {
        technical: ['React 19', 'TypeScript', 'Tailwind CSS', 'Next.js', 'Framer Motion', 'Three.js / WebGL', 'Web Accessibility (a11y)', 'State Machines'],
        tools: ['Figma', 'Storybook', 'Vite', 'Git', 'Lighthouse', 'Chromatic', 'Tailwind'],
        soft: ['Product Sense', 'Design-to-Code Translation', 'Team Mentorship', 'UX Research']
      },
      experience: [
        {
          company: 'Loomis Interactive',
          role: 'Lead Frontend Engineer',
          period: '2022 - Present',
          location: 'New York, NY',
          bullets: [
            'Created company-wide Design System adopted across 14 product squads, increasing engineering sprint velocity by 35%.',
            'Architected 3D visualizer using React Three Fiber that drove $1.2M in incremental conversions.',
            'Optimized Core Web Vitals to achieve 99% good score across all mobile and desktop web traffic.'
          ]
        },
        {
          company: 'Canvas Studio',
          role: 'UI Engineer',
          period: '2019 - 2022',
          location: 'New York, NY',
          bullets: [
            'Engineered high-performance customer portal in React/TypeScript with sub-100ms page transitions.',
            'Automated design token synchronizer from Figma variables directly to Tailwind CSS configs.'
          ]
        }
      ],
      education: [
        {
          institution: 'Rhode Island School of Design / Brown University',
          degree: 'B.S. in Computer Science & Digital Media',
          year: '2015 - 2019',
          details: 'Honors in Human-Computer Interaction'
        }
      ],
      projects: [
        {
          title: 'Aurora Design System',
          description: 'Accessible, tokenized component library built with Tailwind CSS, Radix UI, and motion, supporting light/dark themes and keyboard navigation.',
          tech: ['React', 'TypeScript', 'Tailwind CSS', 'Radix UI', 'Storybook'],
          link: 'https://github.com/sophiarivera/aurora-design-system',
          metrics: 'Over 80,000 monthly npm downloads'
        },
        {
          title: 'Spatial Canvas Studio',
          description: 'Infinite collaborative canvas for interactive prototyping with real-time multiplayer cursors, gesture handling, and SVG export.',
          tech: ['TypeScript', 'Canvas API', 'WebSockets', 'Tailwind CSS'],
          link: 'https://github.com/sophiarivera/spatial-canvas-ui',
          metrics: 'Featured on Product Hunt #2 Product of the Day'
        }
      ]
    }
  }
];
