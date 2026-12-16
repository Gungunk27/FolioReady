export type PortfolioThemeId = 'obsidian' | 'minimalist' | 'emerald' | 'sunset' | 'executive';
export type ResumeTemplateId = 'harvard' | 'modern' | 'minimalist' | 'techsidebar' | 'executive';

export type AppTabId =
  | 'intake'
  | 'portfolio'
  | 'pdf'
  | 'ats'
  | 'career-path'
  | 'linkedin'
  | 'interview'
  | 'quiz'
  | 'community';

export interface CandidateProfile {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  github: string;
  linkedin: string;
  portfolioUrl?: string;
  summary: string;
  avatarUrl?: string;
  availableForHire?: boolean;
  skills: {
    technical: string[];
    tools: string[];
    soft: string[];
  };
  experience: {
    company: string;
    role: string;
    period: string;
    location: string;
    bullets: string[];
  }[];
  education: {
    institution: string;
    degree: string;
    year: string;
    details?: string;
  }[];
  projects: {
    title: string;
    description: string;
    tech: string[];
    link: string;
    metrics?: string;
    github?: string;
  }[];
}

export interface AtsAnalysis {
  overallScore: number;
  categories: {
    keywordMatch: number;
    quantifiableImpact: number;
    atsFormatting: number;
    roleAlignment: number;
  };
  strengths: string[];
  missingKeywords: string[];
  bulletFixes: {
    original: string;
    improved: string;
    reason: string;
  }[];
  actionChecklist: {
    item: string;
    done: boolean;
  }[];
}

export interface LinkedInReview {
  profileScore: number;
  headlineAlternatives: string[];
  optimizedAbout: string;
  featuredRecommendations: string[];
  profileCompletenessTips: string[];
}

export interface InterviewEvaluation {
  score: number;
  strengths: string[];
  improvements: string[];
  idealAnswer: string;
  suggestedFollowUp?: string;
}

export interface InterviewQuestionItem {
  id: string;
  question: string;
  role: string;
  category: string;
  difficulty: string;
  tip?: string;
  userAnswer?: string;
  evaluation?: InterviewEvaluation;
  isEvaluating?: boolean;
}

export interface BankQuestion {
  id: string;
  title: string;
  category: 'Technical' | 'Behavioral' | 'System Design' | 'Leadership';
  roleTag: string;
  difficulty: 'Junior' | 'Mid' | 'Senior' | 'Staff';
  question: string;
  whatInterviewersLookFor: string;
  keyPoints: string[];
  sampleStarAnswer: string;
  redFlags: string[];
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CommunityChannel {
  id: string;
  name: string;
  roleCategory: string;
  description: string;
  memberCount: number;
  icon: string;
  tags: string[];
  isJoined?: boolean;
}

export interface CommunityPost {
  id: string;
  channelId: string;
  userId: string;
  authorName: string;
  authorPhoto?: string;
  title: string;
  content: string;
  likesCount: number;
  likedBy?: string[];
  categoryTag: string;
  createdAt: string;
  userHasLiked?: boolean;
}

export interface DailyCareerChallenge {
  id: string;
  dayNumber: number;
  roleCategory: string;
  title: string;
  description: string;
  prompt: string;
  sampleSolution: string;
  keyTakeaway: string;
  xp: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  isCompleted?: boolean;
  userSolution?: string;
}

export interface ChallengeCompletionEntry {
  challengeId: string;
  dayNumber: number;
  date: string; // YYYY-MM-DD
  solution: string;
  xp: number;
  completedAt: string;
}

export interface UserProgressStats {
  streakCount: number;
  totalXp: number;
  level: number;
  levelTitle: string;
  streakStartDate: string; // YYYY-MM-DD
  lastCompletedDate?: string; // YYYY-MM-DD
  completedChallengeIds: string[];
  completedEntries?: Record<string, ChallengeCompletionEntry>;
  joinedCommunityIds: string[];
  streakDays?: { day: string; date: string; active: boolean }[];
}

export interface RecommendedRoleOption {
  roleTitle: string;
  field: string;
  salaryRange: string;
  demandOutlook: string;
  whyItFits: string;
  coreSkillsRequired: string[];
  dayToDayOverview: string;
  entryPathTip: string;
}

export interface CareerPathReport {
  targetRole: string;
  matchScore: number;
  estimatedTimeToReady: string;
  executiveSummary: string;
  skillGapAnalysis: {
    strongMatches: string[];
    criticalGaps: {
      skill: string;
      importance: 'High' | 'Medium' | 'Low';
      whyItMatters: string;
      recommendedAction: string;
    }[];
    emergingTrends: string[];
  };
  learningRoadmap: {
    phase: string;
    duration: string;
    goal: string;
    milestones: string[];
    recommendedProject: {
      title: string;
      description: string;
      techStack: string[];
    };
    interviewChecklist: string[];
  }[];
  interviewFocusAreas: string[];
  recommendedCommunities: string[];
}

export interface UserWorkspaceData {
  userId: string;
  resumeText: string;
  targetRoles: string[];
  projectLinks: string[];
  parsedProfile: CandidateProfile | null;
  atsAnalysis: AtsAnalysis | null;
  linkedinReview: LinkedInReview | null;
  careerPathReport: CareerPathReport | null;
  updatedAt: string;
}
