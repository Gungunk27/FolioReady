import { BankQuestion, QuizQuestion } from '../types';

export const INTERVIEW_QUESTION_BANK: BankQuestion[] = [
  {
    id: 'tb-1',
    title: 'Explain the Browser Event Loop, Microtasks vs Macrotasks',
    category: 'Technical',
    roleTag: 'Frontend / Full Stack',
    difficulty: 'Mid',
    question: 'How does the JavaScript single-threaded event loop work? What is the execution precedence between synchronous code, microtasks (Promises, queueMicrotask), and macrotasks (setTimeout, setInterval)?',
    whatInterviewersLookFor: 'Deep understanding of JavaScript execution model, call stack, Web APIs, and how task queues coordinate to prevent UI freezing.',
    keyPoints: [
      'Call stack executes synchronous code to completion.',
      'When stack is empty, the microtask queue is completely drained before checking macrotasks.',
      'Macrotasks (e.g. setTimeout) run one per event loop turn, after which microtasks are drained again.',
      'Rendering steps happen between task queue cycles.'
    ],
    sampleStarAnswer: 'JavaScript executes on a single main thread backed by a call stack and two primary queues: microtasks (Promises, process.nextTick, MutationObserver) and macrotasks (setTimeout, setInterval, I/O events). When synchronous execution on the call stack completes, the event loop immediately inspects and completely drains all pending microtasks before executing the next macrotask. If a microtask continuously schedules another microtask, it will starve macrotasks and freeze the UI thread. Understanding this prevents race conditions in asynchronous state updates.',
    redFlags: [
      'Believing setTimeout(fn, 0) runs immediately on the next line',
      'Confusing multi-threading with asynchronous non-blocking event loop',
      'Thinking Promises run in macrotask queues'
    ]
  },
  {
    id: 'tb-2',
    title: 'Designing a Scalable Rate Limiter',
    category: 'System Design',
    roleTag: 'Backend / Full Stack',
    difficulty: 'Senior',
    question: 'Design an API rate limiter to protect our services against DDoS and abuse. Which algorithms would you consider, and how do you handle distribution across multi-region server clusters?',
    whatInterviewersLookFor: 'Knowledge of Token Bucket, Leaky Bucket, Sliding Window Log, Sliding Window Counter; distributed state synchronization using Redis (Lua scripts) or memory grids; handling race conditions.',
    keyPoints: [
      'Compare Token Bucket vs Sliding Window Counter algorithms.',
      'Use Redis as a centralized distributed cache storing client identifiers (IP, User ID, API Key).',
      'Atomic execution via Redis Lua scripts to eliminate check-then-set race conditions.',
      'Graceful degradation: HTTP 429 Too Many Requests with Retry-After headers and fallback logic.'
    ],
    sampleStarAnswer: 'For high scale, I recommend the Sliding Window Counter algorithm combined with Redis. Token Bucket is also great for allowing controlled traffic bursts. In a multi-server setup, storing counts in local memory leads to inconsistent enforcement, so we use a centralized Redis cluster. To prevent race conditions between read and increment commands, we encapsulate the logic in a Redis Lua script which runs atomically. If rate is exceeded, we respond with HTTP 429 and standard headers: X-RateLimit-Limit, X-RateLimit-Remaining, and Retry-After. If Redis is temporarily degraded, the system should fail-open to avoid breaking legitimate traffic.',
    redFlags: [
      'Using in-memory variables on stateless horizontally scaled servers',
      'Overlooking race conditions without transactions or atomic Redis scripts',
      'No mention of Retry-After headers or HTTP 429'
    ]
  },
  {
    id: 'tb-3',
    title: 'Resolving a Critical Architecture Disagreement (STAR)',
    category: 'Behavioral',
    roleTag: 'All Roles',
    difficulty: 'Mid',
    question: 'Tell me about a time you strongly disagreed with a senior engineer or product manager on a technical or roadmap decision. How did you handle it and what was the outcome?',
    whatInterviewersLookFor: 'Maturity, data-driven persuasion, humility, "disagree and commit" ethos, and commitment to the team and user outcomes over ego.',
    keyPoints: [
      'Situation: Clear context of the disagreement without blaming others.',
      'Task: What needed to be resolved or decided.',
      'Action: How you gathered objective data, benchmarked alternatives, or built a proof-of-concept.',
      'Result: Concrete outcome, lessons learned, and strengthened team relationship.'
    ],
    sampleStarAnswer: 'Situation: At my previous role, our team was deciding whether to rewrite our core search index using Elasticsearch or build onto our existing PostgreSQL database with pg_trgm. Our Tech Lead preferred Elasticsearch, but our launch deadline was in 4 weeks and our team lacked cluster management experience.\n\nTask: I wanted to ensure we delivered search capabilities on time while avoiding unnecessary operational maintenance overhead.\n\nAction: Instead of debating opinion, I built a quick prototype benchmark testing pg_trgm with our anticipated dataset size (500k rows) in 2 days. The benchmark showed sub-15ms queries with 99.8% precision, and required zero new infrastructure provisioning. I scheduled a 30-minute demo, clearly acknowledged the future limits of Postgres search, and proposed launching with Postgres now with a documented migration milestone for Elasticsearch when our catalog exceeded 5M records.\n\nResult: The Tech Lead agreed with the data-driven approach. We launched 1 week ahead of schedule with zero operational incidents, and the Postgres search handled our traffic smoothly for over 18 months.',
    redFlags: [
      'Portraying the other party as incompetent or unreasonable',
      'Giving in immediately without presenting data or alternatives',
      'Holding a grudge or refusing to commit once a decision is made'
    ]
  },
  {
    id: 'tb-4',
    title: 'React Rendering Optimization & Virtual DOM',
    category: 'Technical',
    roleTag: 'Frontend',
    difficulty: 'Senior',
    question: 'How does React determine when to re-render a component? How do hooks like useMemo, useCallback, and React.memo actually work under the hood, and when should you NOT use them?',
    whatInterviewersLookFor: 'Understanding reconciliation, Fiber tree, referential equality, overhead of premature memoization, and profiler-driven optimizations.',
    keyPoints: [
      'State or prop changes trigger re-renders down the subtree by default.',
      'React.memo does a shallow comparison of props; objects and functions break equality unless memoized.',
      'useCallback preserves function identity; useMemo caches expensive computation results.',
      'Premature memoization adds memory overhead and extra comparison cycles on every render.'
    ],
    sampleStarAnswer: 'React re-renders when a component\'s state changes, its context changes, or its parent re-renders. By default, parent re-renders cascade down children regardless of whether props changed. React.memo wraps a component and skips re-rendering if its props are shallowly equal. However, inline objects or callback functions create new references every render, defeating React.memo unless stabilized with useMemo or useCallback. We should not blindly wrap everything in memo: each memoization introduces memory allocation and comparison overhead. We should profile with the React DevTools Profiler, target heavy computations or wide lists, and keep state localized as close to where it is needed as possible.',
    redFlags: [
      'Thinking useMemo speeds up the initial render',
      'Wrapping every single callback in useCallback without passing to a memoized child',
      'Not knowing about shallow reference comparison'
    ]
  },
  {
    id: 'tb-5',
    title: 'Designing a High-Availability URL Shortener (TinyURL)',
    category: 'System Design',
    roleTag: 'Full Stack / Backend',
    difficulty: 'Senior',
    question: 'Walk me through designing a service like TinyURL. Estimate traffic, define schema, discuss hash collision resolution or pre-generation, and explain the redirection caching strategy.',
    whatInterviewersLookFor: 'Capacity estimation, Base62 encoding, unique ID generation (Snowflake or ZooKeeper range), 301 vs 302 redirects, read-heavy caching.',
    keyPoints: [
      'Traffic estimation: 100:1 read-to-write ratio implies heavy caching.',
      'ID generation: Base62 encoding (a-z, A-Z, 0-9) yielding 62^7 (~3.5 trillion) unique 7-character URLs.',
      'Redirect status code: HTTP 301 (Permanent, client caches) vs HTTP 302 (Temporary, enables click tracking analytics).',
      'Multi-layer caching with Redis to achieve sub-10ms redirection.'
    ],
    sampleStarAnswer: 'To design a resilient URL shortener, we start with the core metrics: it is heavily read-dominant (~100 reads per write). With 100M URLs generated yearly, 7 characters using Base62 provides 62^7 = 3.5 trillion keys. To generate unique keys without collisions, we can use an auto-incrementing distributed ID generator like Twitter Snowflake or a centralized ZooKeeper token range allocator. For redirection, we choose HTTP 302 Found if we need real-time click metrics, or HTTP 301 Moved Permanently to offload requests to browser cache. We cache the top 20% most active URLs in Redis using LRU eviction, allowing 95%+ of redirects to resolve without hitting the relational database.',
    redFlags: [
      'Using MD5/SHA256 and checking database sequentially on collision',
      'No consideration of 301 vs 302 HTTP status codes for analytics',
      'Ignoring database read scale bottlenecks'
    ]
  },
  {
    id: 'tb-6',
    title: 'Managing a Production Outage Under Pressure (STAR)',
    category: 'Behavioral',
    roleTag: 'All Roles',
    difficulty: 'Senior',
    question: 'Describe a situation where a severe bug or production outage occurred on a system you owned. How did you communicate with stakeholders and restore service?',
    whatInterviewersLookFor: 'Incident management calmness, rapid triage, clear communication cadence, rollback vs fix-forward decision making, blameless post-mortem.',
    keyPoints: [
      'Immediate action: Stop the bleeding (rollback/kill switch) before root-cause deep diving.',
      'Incident communication: Dedicated status channel, updates every 15-30 minutes.',
      'Resolution & Post-mortem: Root cause analysis (5 Whys), action items to prevent recurrence.'
    ],
    sampleStarAnswer: 'Situation: During a Black Friday promotion, our checkout service experienced a sudden spike in 504 Gateway Timeouts, stalling thousands of orders.\n\nTask: As the on-call engineer, I needed to restore checkout availability immediately and keep executive leadership informed.\n\nAction: I initiated our Incident Commander protocol and posted updates on the company status page. Inspecting APM metrics showed connection pool exhaustion on our primary payment database caused by an unindexed query introduced in a deployment 20 minutes prior. Rather than trying to write and test an emergency hotfix live, I initiated an immediate rollback of the deployment to the last known stable SHA. Within 3 minutes of rollback, connection pools normalized and checkout error rates dropped to zero.\n\nResult: Checkout was fully restored in under 12 minutes. Following the incident, I led a blameless post-mortem where we identified two permanent safeguards: an automated database query linter in CI and circuit-breakers preventing DB connection pool starvation. These safeguards prevented similar incidents during subsequent peak traffic events.',
    redFlags: [
      'Attempting complex code edits directly in production without rollback',
      'Failing to communicate with users and stakeholders during the downtime',
      'Finger-pointing in the post-incident review'
    ]
  },
  {
    id: 'tb-7',
    title: 'SQL vs NoSQL & Relational Database Indexing',
    category: 'Technical',
    roleTag: 'Backend / Full Stack',
    difficulty: 'Mid',
    question: 'When would you select a relational database (PostgreSQL) versus a document/NoSQL database (MongoDB/DynamoDB)? How do B-Tree indexes improve query performance and what are their trade-offs?',
    whatInterviewersLookFor: 'ACID guarantees vs eventual consistency, schema flexibility, B-Tree and Hash indexing mechanics, write penalty of excessive indexing.',
    keyPoints: [
      'Relational (SQL): Strict schemas, foreign key integrity, complex multi-table joins, ACID transactions.',
      'NoSQL: Flexible schemas, horizontal scaling via partitioning, predictable point-lookups.',
      'B-Tree indexes provide O(log N) lookup, range queries, and sorted order.',
      'Trade-offs: Indexes consume disk space and slow down INSERT/UPDATE/DELETE operations.'
    ],
    sampleStarAnswer: 'We select PostgreSQL when our data has clear relational entities requiring foreign key constraints, complex joins, or strict ACID compliance (like payment records or billing). NoSQL databases like DynamoDB or MongoDB are preferred when we need massive horizontal partitioning, flexible document schemas, or high-velocity append-only event logs. In relational databases, B-Tree indexes store sorted keys allowing queries to locate records in O(log N) operations instead of doing full table scans (O(N)). The trade-off is write amplification: every write must update all associated table indexes, and indexes increase disk footprint. Therefore, indexes should be placed deliberately on high-cardinality columns used in WHERE, JOIN, and ORDER BY clauses.',
    redFlags: [
      'Saying NoSQL is always faster than SQL',
      'Index-all-columns mentality without considering write performance',
      'Not knowing how B-Trees support range queries'
    ]
  },
  {
    id: 'tb-8',
    title: 'Handling Technical Debt and Refactoring Legacy Code',
    category: 'Leadership',
    roleTag: 'Senior / Lead',
    difficulty: 'Senior',
    question: 'How do you justify and plan technical debt refactoring to non-technical stakeholders who want new features shipped continuously?',
    whatInterviewersLookFor: 'Ability to translate technical debt into business language (velocity, reliability, bug rates, infrastructure cost), and phased incremental refactoring.',
    keyPoints: [
      'Translate technical health into business metrics: customer churn, cycle time, regression frequency.',
      'The "Boy Scout Rule" (leave the code cleaner than you found it) + dedicated sprint allocation (e.g. 15-20%).',
      'Strangler Fig pattern for incremental refactoring without high-risk multi-month rewrites.'
    ],
    sampleStarAnswer: 'I bridge technical debt to business stakeholders by quantifying its direct cost on product velocity and customer satisfaction. When proposing refactors, I avoid abstract terms like "clean code" and instead highlight that 35% of recent sprint time is lost fixing regressions in a fragile module, or that our page load time is causing customer drop-off. I advocate for the 80/20 rule: allocate 15-20% of each sprint capacity to technical health alongside new features. For larger overhauls, I use the Strangler Fig pattern, incrementally replacing legacy pathways behind feature flags rather than high-risk "stop-the-world" total rewrites.',
    redFlags: [
      'Demanding a complete multi-month pause on feature development for a rewrite',
      'Complaining about previous engineers’ code without taking ownership',
      'Inability to link engineering quality to user or business outcomes'
    ]
  }
];

export const PRESET_QUIZZES: { id: string; title: string; category: string; description: string; questions: QuizQuestion[] }[] = [
  {
    id: 'react-frontend',
    title: 'React & Frontend Mastery',
    category: 'Frontend',
    description: 'Test your understanding of modern React 18/19, state patterns, reconciliation, and web performance.',
    questions: [
      {
        id: 1,
        question: 'What is the primary difference between useEffect and useLayoutEffect?',
        options: [
          'useEffect is for class components while useLayoutEffect is for functional components.',
          'useLayoutEffect fires synchronously after all DOM mutations but before the browser paints.',
          'useEffect runs on the server while useLayoutEffect runs on the client.',
          'useLayoutEffect is deprecated in React 18 and replaced by useInsertionEffect.'
        ],
        correctIndex: 1,
        explanation: 'useLayoutEffect runs synchronously immediately after React mutates the DOM, allowing you to read layout dimensions and synchronously re-render before the browser paints, preventing visual flickers.'
      },
      {
        id: 2,
        question: 'In React 18/19, what does the `useTransition` hook accomplish?',
        options: [
          'It provides CSS transition animations between routed pages.',
          'It lets you mark state updates as non-blocking transitions so urgent inputs (like typing) remain responsive.',
          'It replaces Redux and Zustand with native transitions.',
          'It handles network offline transitions automatically.'
        ],
        correctIndex: 1,
        explanation: 'useTransition marks specific state updates as transitions, allowing React to interrupt low-priority rendering if the user triggers high-priority interactions like keyboard input.'
      },
      {
        id: 3,
        question: 'Which of the following is true about React Server Components (RSC)?',
        options: [
          'They cannot access database connections or file systems.',
          'Their code is bundled into the client JS download.',
          'They execute exclusively on the server and stream serialized JSON/UI descriptions to the browser without client bundle overhead.',
          'They replace standard REST APIs entirely.'
        ],
        correctIndex: 2,
        explanation: 'React Server Components execute purely on the server. They don\'t add to the client bundle size, which keeps initial bundle downloads lean while allowing direct database queries.'
      },
      {
        id: 4,
        question: 'When should you choose `useCallback` on an event handler function?',
        options: [
          'On every function created inside any React component.',
          'Only when passing the callback to an optimized child component that relies on reference equality (e.g. React.memo).',
          'Only when using async/await inside the function.',
          'To make the function execute faster in the V8 engine.'
        ],
        correctIndex: 1,
        explanation: 'useCallback has overhead in allocating dependencies and memory. It is only advantageous when passing callbacks to children wrapped in React.memo or as dependencies of other hooks.'
      },
      {
        id: 5,
        question: 'What is the Core Web Vital metric LCP and what constitutes a "good" score?',
        options: [
          'Largest Contentful Paint; under 2.5 seconds.',
          'Lowest Cumulative Pixels; under 100 milliseconds.',
          'Load Content Protocol; under 1.0 second.',
          'Layout Computation Phase; under 3.5 seconds.'
        ],
        correctIndex: 0,
        explanation: 'Largest Contentful Paint (LCP) measures perceived loading speed by marking when the main content of a page has likely loaded. A good threshold is under 2.5 seconds.'
      }
    ]
  },
  {
    id: 'system-design',
    title: 'System Design & Distributed Scalability',
    category: 'System Design',
    description: 'Assess distributed system trade-offs, caching, partitioning, and reliability.',
    questions: [
      {
        id: 1,
        question: 'According to the CAP Theorem, in the presence of a network partition (P), what trade-off must a distributed system make?',
        options: [
          'Between Performance (P) and Latency (L).',
          'Between Consistency (C) and Availability (A).',
          'Between Durability (D) and Atomicity (A).',
          'Between Encryption (E) and Throughput (T).'
        ],
        correctIndex: 1,
        explanation: 'The CAP theorem states that when network partitions inevitably occur, a distributed system must choose between returning consistent data (CP) or remaining available by serving potentially stale data (AP).'
      },
      {
        id: 2,
        question: 'What is the primary advantage of Consistent Hashing over simple modulo hashing (hash(key) % N)?',
        options: [
          'It guarantees zero memory usage.',
          'When servers are added or removed, only K/N keys need to be remapped on average rather than almost all keys.',
          'It eliminates the need for replication.',
          'It encrypts keys automatically at rest.'
        ],
        correctIndex: 1,
        explanation: 'Consistent Hashing places nodes and keys on a virtual ring. When a node joins or leaves, only a fraction of keys (roughly K/N) migrate, preventing massive cache stampedes.'
      },
      {
        id: 3,
        question: 'What is a "Cache Stampede" (or Thundering Herd problem) and how can it be mitigated?',
        options: [
          'When the cache server runs out of disk space.',
          'When a heavily requested key expires and thousands of concurrent requests all hit the backend database simultaneously; mitigated with mutex locks or probabilistic early expiration.',
          'When invalid keys are cached permanently.',
          'When cache replication lags behind the primary node.'
        ],
        correctIndex: 1,
        explanation: 'A cache stampede happens when a high-traffic cached item expires and many concurrent workers all trigger expensive database queries to regenerate it. Mutual exclusion locks or probabilistic early recomputation solve this.'
      },
      {
        id: 4,
        question: 'What is the purpose of an Idempotency Key in payment processing APIs?',
        options: [
          'To authenticate the user\'s credit card PIN.',
          'To ensure that retrying a failed or timed-out network request does not result in duplicate charges.',
          'To generate random customer IDs.',
          'To compress the HTTP payload size.'
        ],
        correctIndex: 1,
        explanation: 'Idempotency keys allow clients to safely retry requests without fear of double-charging. The server recognizes the unique key and returns the cached result of the original transaction.'
      },
      {
        id: 5,
        question: 'Which database isolation level prevents dirty reads, non-repeatable reads, and phantom reads?',
        options: [
          'Read Uncommitted',
          'Read Committed',
          'Repeatable Read',
          'Serializable'
        ],
        correctIndex: 3,
        explanation: 'Serializable is the strictest SQL transaction isolation level. It guarantees that parallel transactions execute with the same outcome as if they were executed sequentially.'
      }
    ]
  },
  {
    id: 'behavioral-leadership',
    title: 'STAR Behavioral & Interview Strategy',
    category: 'Behavioral',
    description: 'Master the frameworks that top recruiters and hiring managers use to evaluate senior talent.',
    questions: [
      {
        id: 1,
        question: 'In the STAR interview methodology, what percentage of your answer should typically be dedicated to the "Action" phase?',
        options: [
          '10% - Action is just a brief summary.',
          '60-70% - Action details your specific contributions, thought process, and technical decisions.',
          '95% - Situation and Task are irrelevant.',
          '30% - Split equally across all four letters.'
        ],
        correctIndex: 1,
        explanation: 'The Action phase should comprise 60-70% of your response. Interviewers are testing what YOU specifically analyzed, decided, and executed, rather than general background context.'
      },
      {
        id: 2,
        question: 'When asked: "Tell me about your greatest technical weakness", which approach is most effective?',
        options: [
          'State a fake weakness like "I am a perfectionist who works too hard".',
          'Share an authentic growth area you recognized, detail the specific steps you have taken to improve, and how you monitor your progress.',
          'Say you have no major technical weaknesses because you learn quickly.',
          'Blame past managers for not providing training in certain tools.'
        ],
        correctIndex: 1,
        explanation: 'Hiring managers test self-awareness and learning agility. Disclosing a real growth area paired with concrete remedial actions demonstrates maturity and resilience.'
      },
      {
        id: 3,
        question: 'At the end of an interview when asked "Do you have any questions for us?", which question demonstrates the highest candidate caliber?',
        options: [
          '"How many vacation days do I get?"',
          '"What is a critical technical or organizational challenge your team must solve in the next 6 months, and how can the person in this role make an immediate impact?"',
          '"Did I pass the interview?"',
          '"No, everything was covered."'
        ],
        correctIndex: 1,
        explanation: 'Asking about upcoming team bottlenecks and business impact positions you as an active problem-solver and partner, signaling senior mindset.'
      }
    ]
  }
];
