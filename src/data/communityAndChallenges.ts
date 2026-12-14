import { CommunityChannel, CommunityPost, DailyCareerChallenge } from '../types';

export const INITIAL_COMMUNITIES: CommunityChannel[] = [
  {
    id: 'frontend-craft',
    name: 'Frontend & UI Craftsmen',
    roleCategory: 'Frontend',
    description: 'Master modern React 19, CSS architecture, accessible design systems, and sub-100ms interaction performance.',
    memberCount: 2450,
    icon: 'Layout',
    tags: ['React', 'TypeScript', 'Next.js', 'Tailwind', 'Design Systems', 'Web Vitals'],
    isJoined: true
  },
  {
    id: 'fullstack-cloud',
    name: 'Full Stack & Cloud Navigators',
    roleCategory: 'Full Stack',
    description: 'Bridge frontend interfaces and robust backend microservices. Discuss distributed state, Docker, and AWS architecture.',
    memberCount: 3890,
    icon: 'Layers',
    tags: ['Full Stack', 'Node.js', 'TypeScript', 'AWS', 'Docker', 'GraphQL'],
    isJoined: true
  },
  {
    id: 'ai-ml-guild',
    name: 'AI & ML Engineers Guild',
    roleCategory: 'AI / Machine Learning',
    description: 'Deploy foundation models, design low-latency RAG architectures, and fine-tune models for high-impact production apps.',
    memberCount: 1980,
    icon: 'Cpu',
    tags: ['LLMs', 'PyTorch', 'RAG', 'Vector DBs', 'Python', 'vLLM', 'LangChain']
  },
  {
    id: 'backend-systems',
    name: 'Backend & Distributed Systems',
    roleCategory: 'Backend',
    description: 'Deep dive into database locking, message queues, distributed consensus, sub-millisecond caching, and Go/Rust.',
    memberCount: 2120,
    icon: 'Server',
    tags: ['PostgreSQL', 'Redis', 'Kafka', 'System Design', 'Scalability']
  },
  {
    id: 'career-growth',
    name: 'Job Search & Interview War Room',
    roleCategory: 'All Roles',
    description: 'Peer resume audits, behavioral STAR practice, salary negotiation breakdowns, and real offer deconstructions.',
    memberCount: 4620,
    icon: 'Flame',
    tags: ['Resume Review', 'STAR Method', 'Interview Prep', 'Offer Negotiation', 'Hiring']
  }
];

export const INITIAL_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    channelId: 'frontend-craft',
    userId: 'user-sample-1',
    authorName: 'Sarah Jenkins',
    authorPhoto: '',
    title: 'How I reduced our React app LCP from 3.8s to 1.1s using Route Preloading & WebP',
    content: `Hey everyone! We just wrapped up a 2-week performance sprint at my company. Our biggest win was auditing large hero images and implementing dynamic component code-splitting.

Three specific takeaways that boosted our Lighthouse score to 99:
1. Replaced PNG banners with responsive WebP <picture> tags with fetchpriority="high".
2. Converted heavy charting libraries to load strictly on-demand when the user scrolls near the container.
3. Switched our client font to use font-display: swap with preconnect headers.

Happy to answer any questions or review anyone's Lighthouse report in the comments!`,
    likesCount: 34,
    categoryTag: 'Performance',
    createdAt: '2 hours ago'
  },
  {
    id: 'post-2',
    channelId: 'career-growth',
    userId: 'user-sample-2',
    authorName: 'David Kim',
    authorPhoto: '',
    title: 'Passed Meta E5 Staff Behavioral Round: The 3 Questions they REALLY asked',
    content: `Just signed my offer! In behavioral rounds, senior interviewers aren't testing technical definitions—they want to see how you navigate ambiguity, resolve conflict without burning bridges, and mentor engineers.

The key questions:
1. "Tell me about an initiative where you had to influence without formal authority." -> Frame around data benchmarks, not opinions.
2. "Describe a time you shipped something that failed in production." -> Emphasize fast containment, blameless post-mortem, and automated safeguards.
3. "How do you decide what technical debt to pay down?" -> Tie tech debt to velocity and bug regression rates.

Use Google's XYZ formula on your resume bullets and in your answers!`,
    likesCount: 52,
    categoryTag: 'Interview Tips',
    createdAt: '5 hours ago'
  },
  {
    id: 'post-3',
    channelId: 'fullstack-cloud',
    userId: 'user-sample-3',
    authorName: 'Elena Rostova',
    authorPhoto: '',
    title: 'Preventing Race Conditions in Redis Rate Limiters using Lua Scripts',
    content: `A common junior mistake in designing rate limiters is doing a separate GET then INCR in Redis. If 1,000 requests arrive concurrently, multiple requests read the old counter before any can increment, breaching the limit!

By executing your check-and-increment logic inside a single Redis Lua script, Redis executes it atomically on a single thread. No locks needed, sub-millisecond execution.`,
    likesCount: 28,
    categoryTag: 'Architecture',
    createdAt: '1 day ago'
  }
];

export const DAILY_CHALLENGES: DailyCareerChallenge[] = [
  {
    id: 'ch-1',
    dayNumber: 1,
    roleCategory: 'Frontend & Full Stack',
    title: 'Memory Leak & Cleanup in useEffect',
    difficulty: 'Medium',
    xp: 50,
    description: 'Identify the memory leak and race condition in an asynchronous data fetching hook and write the corrected implementation.',
    prompt: `Consider this React component that fetches user profile data when \`userId\` changes:

\`\`\`tsx
useEffect(() => {
  fetchUserData(userId).then(data => {
    setUser(data);
  });
}, [userId]);
\`\`\`

Explain the two critical bugs in this code (unmounted component state updates & out-of-order race conditions when userId changes rapidly) and provide the clean cancellation pattern.`,
    sampleSolution: `Solution:
When \`userId\` changes rapidly, the network requests can resolve out of order, causing stale data to overwrite newer data. Additionally, if the component unmounts while the fetch is pending, updating state causes memory leaks.

Correct implementation using an active flag or AbortController:
\`\`\`tsx
useEffect(() => {
  const controller = new AbortController();
  
  async function load() {
    try {
      const data = await fetchUserData(userId, { signal: controller.signal });
      setUser(data);
    } catch (err) {
      if (err.name !== 'AbortError') console.error(err);
    }
  }

  load();

  return () => {
    controller.abort();
  };
}, [userId]);
\`\`\``,
    keyTakeaway: 'Always handle cancellation in async effects using AbortController or a boolean ignore flag to eliminate race conditions.'
  },
  {
    id: 'ch-2',
    dayNumber: 2,
    roleCategory: 'Backend & System Design',
    title: 'Idempotency in Stripe Payment Webhooks',
    difficulty: 'Hard',
    xp: 75,
    description: 'Design a resilient webhook receiver that guarantees zero duplicate charges even when network retries send the same event 5 times.',
    prompt: `Payment providers like Stripe guarantee "at-least-once" delivery, meaning your webhook endpoint may receive the exact same \`payment_intent.succeeded\` payload multiple times during network hiccups.

Walk through:
1. What database table or cache mechanism do you check first?
2. How do you handle database transactions to avoid race conditions between concurrent duplicate webhook calls?
3. What HTTP status code should you return on duplicate events?`,
    sampleSolution: `1. Idempotency Store: Maintain a \`processed_webhook_events\` table with a unique constraint on \`event_id\` and an indexed timestamp.
2. Atomic Check: In PostgreSQL, use \`INSERT INTO processed_webhook_events (event_id, status) VALUES ($1, 'processing') ON CONFLICT (event_id) DO NOTHING RETURNING id;\`.
3. If no row is returned, the event is already handled or in-flight; return HTTP 200 OK immediately so Stripe stops retrying.
4. If row is returned, execute the order fulfillment inside a database transaction and mark status = 'completed'.`,
    keyTakeaway: 'Never execute business logic before claiming an atomic unique idempotency lock, and always acknowledge duplicate webhooks with HTTP 200.'
  },
  {
    id: 'ch-3',
    dayNumber: 3,
    roleCategory: 'Behavioral & Leadership',
    title: 'The 90-Second STAR "Production Outage" Response',
    difficulty: 'Easy',
    xp: 40,
    description: 'Craft a tight, executive-ready response to: "Tell me about a high-severity production incident you resolved."',
    prompt: `Hiring managers test composure, incident communication, rollback bias, and post-mortem ownership.

Structure your response using STAR:
- S (Situation): 1 sentence on the business impact (e.g. checkout errors during peak traffic).
- T (Task): 1 sentence on your role as incident responder.
- A (Action): 3-4 sentences on triage, decision to rollback instead of patching live, and stakeholder communication.
- R (Result): 1 sentence on resolution time (<15 min) and permanent prevention measures.`,
    sampleSolution: `Situation: During our Black Friday promotion, our primary payment service began returning 504 Gateway Timeouts, stalling checkout for thousands of customers.
Task: As the on-call engineer, I stepped in as Incident Commander to stabilize transactions immediately.
Action: Rather than attempting an untested code hotfix in production, I identified that a database connection leak occurred following a recent deployment. I initiated an immediate rollback to the previous stable release within 3 minutes, while dispatching status updates to customer support every 10 minutes.
Result: Full checkout availability was restored in 11 minutes with zero transaction loss, and I led a blameless post-mortem resulting in automated connection-pool limits in CI.`,
    keyTakeaway: 'Prioritize stopping the bleeding (rollback) over finding the root cause live, and quantify both downtime and long-term remediation.'
  },
  {
    id: 'ch-4',
    dayNumber: 4,
    roleCategory: 'AI / Machine Learning',
    title: 'Reducing RAG Hallucinations via Hybrid Search',
    difficulty: 'Medium',
    xp: 60,
    description: 'Explain why pure vector cosine similarity fails on exact keyword lookups and how Reciprocal Rank Fusion (RRF) fixes it.',
    prompt: `A user asks an enterprise RAG agent: "What is the warranty period on part number SKU-X892-A?"

Pure dense vector embeddings (like text-embedding-3) often fail here because embedding models compress exact alphanumeric strings into semantic approximations.

1. Why does BM25 keyword search complement dense vector search?
2. How does Reciprocal Rank Fusion (RRF) combine ranking scores from both approaches?`,
    sampleSolution: `1. BM25 is a term-frequency/inverse-document-frequency algorithm that excels at exact token matches (like part numbers, error codes, and legal terms). Dense embeddings excel at conceptual meaning ("refund policy" matches "return window").
2. Hybrid Search runs both in parallel. Reciprocal Rank Fusion combines them by assigning each document a combined score: \`RRF_Score = 1 / (60 + BM25_Rank) + 1 / (60 + Vector_Rank)\`.
3. Documents that rank well in either exact keyword match or semantic context float to the top, eliminating hallucinations on exact part numbers.`,
    keyTakeaway: 'Always pair semantic vector search with sparse keyword search (BM25) for enterprise RAG to handle exact product identifiers reliably.'
  }
];
