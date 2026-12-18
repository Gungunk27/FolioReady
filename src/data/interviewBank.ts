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
  },
  {
    id: 'acc-1',
    title: 'Month-End & Year-End Closing Process and Balance Sheet Substantiation',
    category: 'Technical',
    roleTag: 'Accountant / Finance',
    difficulty: 'Mid',
    question: 'Walk me through your end-to-end month-end and year-end closing checklist. How do you perform balance sheet substantiation and catch cut-off errors before publishing financial statements?',
    whatInterviewersLookFor: 'Structured close discipline (accruals, prepayments, fixed asset depreciation, bank/AP/AR sub-ledger tie-out), IFRS cut-off testing, and zero unverified suspense balances.',
    keyPoints: [
      'Lock sub-ledgers (AP, AR, Inventory, Payroll) and reconcile control accounts to the General Ledger.',
      'Post recurring accruals, deferred revenue/prepayment amortizations, and fixed asset depreciation runs.',
      'Perform bank reconciliations and clear aging reconciling items or suspense accounts.',
      'Substantiate every balance sheet line with supporting schedules and run variance/flux analysis against prior periods and budget.'
    ],
    sampleStarAnswer: 'I follow a T+5 structured close calendar. First, we enforce cut-off on Day 1 by locking operational sub-ledgers (AP, AR, payroll, and fixed assets) and reconciling every control account back to the trial balance. Next, I review open POs and GRNs to book unbilled accruals, amortize prepaid expenses, and run monthly depreciation schedules. For balance sheet substantiation, every asset and liability account must have a signed-off supporting schedule—such as bank reconciliations, aged debtors/creditors, and tax payable tie-outs—with no unexplained suspense balances. Finally, I run a P&L and balance sheet flux analysis (flagging variances over 5% or threshold) before issuing the final IFRS management pack.',
    redFlags: [
      'Reconciling only bank accounts while leaving AP/AR or accrual accounts unsubstantiated',
      'Ignoring period cut-off for unbilled revenue or goods received not invoiced (GRNI)',
      'Leaving unexplained balances sitting in suspense or clearing accounts across closes'
    ]
  },
  {
    id: 'acc-2',
    title: 'Group Accounting, Multi-Entity Consolidation & Elimination Entries',
    category: 'Technical',
    roleTag: 'Accountant / Group Reporting',
    difficulty: 'Senior',
    question: 'How do you handle multi-entity financial consolidation under IFRS? What intercompany reconciliations and elimination entries must be posted before finalizing group statements?',
    whatInterviewersLookFor: 'Practical mastery of intercompany matching (AR/AP, loans, management fees, dividends), unrealized profit elimination in inventory/fixed assets, and FX translation.',
    keyPoints: [
      'Align chart of accounts and reporting period cut-offs across all subsidiaries and branches.',
      'Reconcile intercompany balances (Intercompany AR vs AP, due-to/due-from, intercompany revenue/expense) to zero net difference before consolidation.',
      'Eliminate intercompany sales, unrealized profit in closing inventory/fixed assets, intercompany dividends, and parent investment against subsidiary equity (recognizing goodwill and NCI).',
      'Translate foreign subsidiary statements using closing rate for balance sheet and average rate for P&L (OCI translation reserve).'
    ],
    sampleStarAnswer: 'Before consolidating multi-entity financials, I standardize the chart of accounts and enforce a strict intercompany cut-off matrix so every entity agrees on balances by Day 2 of close. We match intercompany receivables against payables, loans, and management fee recharges—resolving FX timing or goods-in-transit differences early. During consolidation, I post elimination entries to remove 100% of intercompany revenue and COGS, eliminate unrealized profit sitting in closing inventory or transferred fixed assets, and offset parent investment against subsidiary share capital and pre-acquisition reserves. For foreign branches, assets and liabilities translate at the closing spot rate, income and expenses at the period average rate, with translation differences captured in Other Comprehensive Income.',
    redFlags: [
      'Only eliminating intercompany AR/AP while forgetting unrealized profit in closing inventory',
      'Ignoring non-controlling interest (NCI) or goodwill when consolidating partially owned subsidiaries',
      'Using the same exchange rate indiscriminately for equity, balance sheet, and P&L'
    ]
  },
  {
    id: 'acc-3',
    title: 'UAE VAT, Corporate Tax, Transfer Pricing & DTAA Compliance',
    category: 'Technical',
    roleTag: 'Accountant / Tax & Audit',
    difficulty: 'Mid',
    question: 'Explain how you ensure compliance across UAE VAT returns, UAE Corporate Tax (including Transfer Pricing), and cross-border withholding/DTAA assessments.',
    whatInterviewersLookFor: 'Accuracy on UAE VAT categories (standard 5%, zero-rated, exempt, reverse charge), UAE Corporate Tax 0%/9% threshold & non-deductible adjustments, and arm’s-length Transfer Pricing documentation.',
    keyPoints: [
      'UAE VAT: Differentiate 5% standard-rated, 0% zero-rated (e.g., exports outside GCC, qualifying international transport), and exempt supplies (impacting input tax recovery/apportionment).',
      'Apply Reverse Charge Mechanism (RCM) properly on imported services and verify valid TRNs on tax invoices.',
      'UAE Corporate Tax: Reconcile accounting profit to taxable income (adjusting non-deductible entertainment, unrealized gains/losses, exempt dividends/participations, and 30% EBITDA net interest limitation).',
      'Transfer Pricing & DTAA: Benchmark related-party transactions using arm’s-length principle and maintain Tax Residency Certificates for Double Taxation Avoidance relief.'
    ],
    sampleStarAnswer: 'For UAE VAT compliance, I maintain GL tax-code mapping that separates 5% standard-rated, 0% zero-rated, out-of-scope, and exempt transactions, and I reconcile Box 1–12 of the FTA return back to the trial balance every quarter. Special attention goes to imported services under the Reverse Charge Mechanism and ensuring input VAT is blocked on non-recoverable expenses like employee entertainment or non-business motor vehicles. For UAE Corporate Tax, I start from IFRS net profit and prepare a tax computation schedule adding back disallowable items, applying the 50% entertainment cap and interest deduction limits, and validating arm’s-length pricing with related parties alongside valid Tax Residency Certificates when claiming DTAA benefits.',
    redFlags: [
      'Confusing zero-rated supplies (input VAT recoverable) with exempt supplies (input VAT blocked)',
      'Forgetting Reverse Charge Mechanism accounting on cross-border software or consulting invoices',
      'Treating IFRS accounting profit as taxable profit without statutory adjustments'
    ]
  },
  {
    id: 'acc-4',
    title: 'Cash Flow Statement Preparation & Financial Statement Analysis',
    category: 'Technical',
    roleTag: 'Accountant / Financial Analyst',
    difficulty: 'Mid',
    question: 'Walk through building a Cash Flow Statement using the indirect method under IAS 7. Why might a profitable company still face a severe cash crunch?',
    whatInterviewersLookFor: 'Clear command of Operating, Investing, and Financing cash flows, non-cash add-backs, working capital movements, and distinguishing accrual profit from liquidity.',
    keyPoints: [
      'Start with Profit Before Tax/Net Income, add back non-cash charges (depreciation, amortization, provisions, unrealized FX, loss on asset disposal).',
      'Adjust for working capital changes: increases in AR/Inventory consume cash; increases in AP/Accruals generate cash.',
      'Separate Investing cash flows (CapEx, acquisitions, asset sale proceeds) and Financing cash flows (debt drawdowns/repayments, dividends, lease principal under IFRS 16).',
      'Explain profit vs cash divergence: aggressive revenue recognition/slow AR collections, inventory buildup, heavy CapEx, or debt repayments.'
    ],
    sampleStarAnswer: 'Under the IAS 7 indirect method, Operating Cash Flow begins with net profit, adds back non-cash items like depreciation, amortization, and bad-debt provisions, removes investing/financing gains such as profit on fixed-asset sales, and adjusts for working capital movements—subtracting increases in receivables and inventory while adding increases in payables. Next, Investing captures cash spent on CapEx or earned from disposals, and Financing reflects loan inflows, repayments, lease liability principal payments, and dividends. A business can report strong net profit yet suffer a cash crunch if cash is tied up in lengthening DSO (slow customer collections), bloated inventory, high upfront CapEx, or front-loaded debt service.',
    redFlags: [
      'Adding increases in Accounts Receivable instead of subtracting them',
      'Misclassifying fixed-asset CapEx or loan principal repayments inside Operating Cash Flow',
      'Not reconciling ending cash & cash equivalents back to the balance sheet'
    ]
  },
  {
    id: 'acc-5',
    title: 'Statutory Audit, Internal Controls & Audit Documentation Readiness',
    category: 'Leadership',
    roleTag: 'Accountant / Audit',
    difficulty: 'Mid',
    question: 'How do you coordinate a smooth statutory or internal audit and design strong internal controls around financial reporting?',
    whatInterviewersLookFor: 'Proactive PBC (Prepared-By-Client) management, Segregation of Duties (SoD), 3-way matching, approval matrices, and clear audit trail documentation.',
    keyPoints: [
      'Establish Segregation of Duties (separating invoice entry, payment approval, and bank reconciliation).',
      'Enforce 3-way matching (PO, Goods Receipt Note, Vendor Invoice) before AP payment release.',
      'Maintain audit-ready PBC folders linking every lead schedule directly to trial balance codes and supporting vouchers.',
      'Address audit observations quickly with root-cause control fixes rather than one-off journal patches.'
    ],
    sampleStarAnswer: 'To keep audits smooth year-round, I embed audit readiness into monthly close rather than scrambling at year-end. Every balance sheet reconciliation and material journal entry includes dual sign-off, rationale, and attached source documents indexed by GL code. On internal controls, we enforce Segregation of Duties—the person creating a vendor or entering an invoice cannot authorize bank payments or perform the bank reconciliation—and apply automated 3-way matching in AP. During statutory and tax audits, I own the PBC tracker, pre-validate sample invoices and cut-off evidence before uploading, and hold twice-weekly status check-ins with the audit manager to close queries quickly with zero qualified adjustments.',
    redFlags: [
      'Allowing the same team member to enter vendors, approve payments, and reconcile the bank',
      'Scrambling to recreate working papers from scratch months after transactions occurred',
      'Posting manual top-side adjustments without supporting documentation or reviewer approval'
    ]
  },
  {
    id: 'acc-6',
    title: 'Automating Accounting Workflows with Power Query, Power Pivot & Power BI',
    category: 'Technical',
    roleTag: 'Accountant / Financial Analyst',
    difficulty: 'Mid',
    question: 'How have you used Advanced Excel, Power Query, Power Pivot, or Power BI to streamline reconciliations, management reporting, or multi-entity financial analysis?',
    whatInterviewersLookFor: 'Hands-on ability to replace error-prone manual VLOOKUP/copy-paste sheets with repeatable ETL pipelines, DAX measures, and auditable reconciliation workbooks.',
    keyPoints: [
      'Power Query: Automate ingestion and cleaning of raw ERP trial balances, bank statements, and intercompany dumps without manual copy-paste.',
      'Power Pivot & DAX: Build star-schema relationships across Chart of Accounts, Cost Centers, and Entities with dynamic YTD, MoM, and variance measures.',
      'Reconciliation controls: Add automated checksums so debits equal credits and trial balance totals tie back 100% to ERP exports.',
      'Power BI: Deliver interactive P&L, cash flow, and AR/AP aging dashboards for management.'
    ],
    sampleStarAnswer: 'Previously, our monthly multi-branch consolidation required manually combining six ERP exports with fragile nested VLOOKUPs, taking nearly two days. I rebuilt the workflow using Power Query to ingest all entity trial balances automatically, standardize account codes, and flag unmapped GL accounts through an exception check. Using Power Pivot and DAX measures, I linked the normalized general ledger to a standardized mapping table and budget model, automatically generating group P&L, balance sheet, and branch variance views in Power BI. Close reporting time dropped from 2 days to 20 minutes with a built-in trial balance checksum ensuring zero rounding or copy-paste errors.',
    redFlags: [
      'Relying purely on hard-coded numbers and manual copy-paste across spreadsheets',
      'No tie-out checksum verifying transformed output matches raw ERP trial balance',
      'Confusing visual formatting with auditable data integrity'
    ]
  },
  {
    id: 'acc-7',
    title: 'Resolving a Material Intercompany or Reconciliation Discrepancy Under Deadline (STAR)',
    category: 'Behavioral',
    roleTag: 'Accountant / Finance',
    difficulty: 'Mid',
    question: 'Tell me about a time you discovered a significant accounting discrepancy or reconciliation variance right before a reporting or audit deadline. How did you investigate and resolve it?',
    whatInterviewersLookFor: 'Calm forensic triage, structured drill-down into source entries, stakeholder coordination, and implementing preventive controls.',
    keyPoints: [
      'Situation: Specific reporting/audit deadline and exact nature of the variance.',
      'Task: Your ownership in isolating root cause without delaying the close.',
      'Action: Systematic check of cut-off dates, duplicate postings, FX rates, or sub-ledger mapping.',
      'Result: Variance reconciled cleanly, timely submission achieved, and a permanent check added.'
    ],
    sampleStarAnswer: 'Situation: Two days before our group quarterly consolidation sign-off, an intercompany balance between two subsidiaries showed an unexplained variance of AED 185,000.\n\nTask: I needed to trace the exact source of the variance and align both entities before statutory reporting lock.\n\nAction: Rather than forcing an arbitrary write-off, I exported both entities’ intercompany ledgers into Excel Power Query and ran an automated match by invoice number and amount. I isolated two root causes: a batch of goods-in-transit invoiced on the 30th that the receiving branch had not accrued at month-end, plus one supplier credit note posted to an operating expense account instead of the intercompany clearing account. I shared the reconciled breakdown with both branch controllers, documented the supporting shipping notes, and posted the cut-off accrual and reclassification entry with controller sign-off.\n\nResult: Both ledgers balanced to zero ahead of the deadline, auditors signed off without adjustments, and we implemented a mandatory Day-2 intercompany cutoff checklist that prevented recurring variances.',
    redFlags: [
      'Plugging or writing off an unexplained variance into miscellaneous expense just to close',
      'Waiting until the last hour to escalate cross-entity discrepancies',
      'Blaming another branch without building a repeatable reconciliation check'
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
  },
  {
    id: 'accounting-ifrs',
    title: 'Financial Accounting, IFRS & Consolidation',
    category: 'Accounting & Finance',
    description: 'Assess month-end closing, accrual cut-off, intercompany eliminations, and IAS 7 cash flow mastery.',
    questions: [
      {
        id: 1,
        question: 'During group consolidation under IFRS, Subsidiary A sells inventory to Subsidiary B at a 25% markup, and 40% of that inventory remains unsold at year-end. What consolidation adjustment is required?',
        options: [
          'No adjustment is needed because both subsidiaries are separate legal entities.',
          'Eliminate 100% of the intercompany revenue/COGS AND eliminate the unrealized profit embedded in the 40% closing inventory.',
          'Eliminate only 40% of intercompany revenue and leave inventory at transfer price.',
          'Capitalize the markup as Group Goodwill.'
        ],
        correctIndex: 1,
        explanation: 'Under IFRS 10, intra-group sales and cost of sales are eliminated in full, and unrealized profit sitting in unsold closing inventory (40% share of the profit margin) must be eliminated so group inventory is stated at original cost.'
      },
      {
        id: 2,
        question: 'Under IAS 7 (Indirect Method), how should a $50,000 increase in Accounts Receivable during the period be treated in Operating Cash Flow?',
        options: [
          'Added (+$50,000) to Net Income.',
          'Subtracted (-$50,000) from Net Income because revenue was recorded without yet collecting cash.',
          'Classified under Investing Cash Flows.',
          'Ignored unless bad debt is confirmed.'
        ],
        correctIndex: 1,
        explanation: 'An increase in Accounts Receivable means credit sales included in net profit have not yet been collected in cash, so it is deducted when reconciling Net Income to Operating Cash Flow.'
      },
      {
        id: 3,
        question: 'A company receives goods on December 29 (GRN dated Dec 29), while the supplier invoice arrives on January 4. Under accrual accounting for December close, what entry is required?',
        options: [
          'Record nothing in December and wait until the invoice arrives in January.',
          'Debit Inventory / Expense and Credit Accrued Expenses (GRNI) in December, then reverse upon booking the invoice in January.',
          'Debit Accounts Receivable and Credit Deferred Revenue.',
          'Debit Cash and Credit Accounts Payable in December.'
        ],
        correctIndex: 1,
        explanation: 'Proper period cut-off requires recognizing Goods Received Not Invoiced (GRNI) in December so inventory/expenses and liabilities are accurately matched to the period.'
      },
      {
        id: 4,
        question: 'Which balance sheet substantiation item represents the highest audit risk if left uninvestigated across consecutive month-end closes?',
        options: [
          'Matching bank balance tied to a confirmed statement.',
          'An unexplained debit balance sitting in a Suspense / Clearing account.',
          'Monthly straight-line depreciation recorded per approved asset register.',
          'Scheduled amortization of annual software insurance prepaid.'
        ],
        correctIndex: 1,
        explanation: 'Unclear suspense or clearing accounts often hide misclassified expenses, unrecorded liabilities, or cut-off errors and are immediate red flags during statutory audits.'
      },
      {
        id: 5,
        question: 'Which statement accurately describes a Fixed Asset revaluation increase above historical cost under IAS 16 (Revaluation Model)?',
        options: [
          'It is always credited directly to Profit & Loss Revenue.',
          'It is recognized in Other Comprehensive Income (Revaluation Surplus), unless reversing a prior revaluation decrease recognized in P&L.',
          'It reduces Accumulated Depreciation without affecting Equity.',
          'It must be amortized over 12 months into Cash Flow from Financing.'
        ],
        correctIndex: 1,
        explanation: 'Under IAS 16, upward revaluations are credited to Other Comprehensive Income (Revaluation Reserve) unless they reverse a previous impairment/revaluation loss on the same asset charged to P&L.'
      }
    ]
  },
  {
    id: 'uae-tax-audit',
    title: 'UAE VAT, Corporate Tax & Audit Readiness',
    category: 'Taxation & Audit',
    description: 'Test UAE VAT recovery rules, Reverse Charge Mechanism, Corporate Tax adjustments, Transfer Pricing, and internal controls.',
    questions: [
      {
        id: 1,
        question: 'Under UAE VAT Law, what is the critical difference between a Zero-Rated (0%) supply and an Exempt supply for a VAT-registered business?',
        options: [
          'There is no difference; neither recovers input VAT.',
          'Input VAT incurred on costs directly attributable to Zero-Rated supplies is recoverable, whereas input VAT attributable to Exempt supplies is generally blocked.',
          'Exempt supplies charge 5% VAT while Zero-Rated supplies charge 0%.',
          'Zero-Rated supplies never appear on the FTA VAT return.'
        ],
        correctIndex: 1,
        explanation: 'Zero-rated supplies are taxable supplies at 0%, allowing full input tax recovery on related business expenses. Exempt supplies do not permit input VAT recovery.'
      },
      {
        id: 2,
        question: 'A UAE VAT-registered company purchases cloud software services from a US vendor outside the UAE. How should this be accounted for on the UAE VAT return?',
        options: [
          'Ignore it because the vendor is outside the UAE.',
          'Apply the Reverse Charge Mechanism (RCM): report output VAT and claim corresponding recoverable input VAT (subject to recovery rules) in the same return.',
          'Wait for the US vendor to register with the UAE FTA.',
          'Record it as an Exempt local purchase.'
        ],
        correctIndex: 1,
        explanation: 'Imported services from non-resident suppliers are subject to the Reverse Charge Mechanism, where the UAE recipient self-accounts for output VAT and claims eligible input VAT simultaneously.'
      },
      {
        id: 3,
        question: 'Under UAE Corporate Tax (Federal Decree-Law No. 47), what is the standard statutory tax rate on taxable income exceeding AED 375,000 (for non-Qualifying Free Zone income)?',
        options: [
          '5%',
          '9%',
          '15%',
          '21%'
        ],
        correctIndex: 1,
        explanation: 'UAE Corporate Tax applies at 0% on taxable income up to AED 375,000 and 9% on taxable income exceeding AED 375,000.'
      },
      {
        id: 4,
        question: 'Which principle governs related-party and connected-person transactions under UAE Corporate Tax Transfer Pricing rules?',
        options: [
          'Historical Cost Principle',
          'Arm’s Length Principle (pricing comparable to independent third parties)',
          'Cash Basis Allocation',
          'Zero-Markup Mandatory Rule'
        ],
        correctIndex: 1,
        explanation: 'Transfer Pricing rules require transactions between Related Parties to satisfy the Arm’s Length Principle, matching terms independent parties would agree under comparable circumstances.'
      },
      {
        id: 5,
        question: 'In Accounts Payable internal controls, what does a "3-way match" compare before releasing vendor payment?',
        options: [
          'Bank Statement, Sales Invoice, and Trial Balance',
          'Purchase Order (PO), Goods Receipt Note (GRN), and Vendor Invoice',
          'Payroll Register, Tax Return, and Budget Forecast',
          'Balance Sheet, Cash Flow, and Equity Statement'
        ],
        correctIndex: 1,
        explanation: 'A 3-way match verifies that quantities, prices, and terms agree across the approved Purchase Order, physical Goods Receipt Note, and Vendor Invoice, preventing duplicate or fraudulent disbursements.'
      }
    ]
  }
];
