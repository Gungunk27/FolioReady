import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  HelpCircle, 
  Search, 
  CheckCircle, 
  Bookmark, 
  ChevronDown, 
  ChevronUp, 
  AlertCircle, 
  Sparkles, 
  Check, 
  X, 
  RotateCcw, 
  Award,
  Zap,
  ArrowRight
} from 'lucide-react';
import { INTERVIEW_QUESTION_BANK, PRESET_QUIZZES } from '../data/interviewBank';
import { BankQuestion, CandidateProfile, QuizQuestion } from '../types';
import { isApiUnavailableError, safeFetchJson } from '../lib/safeFetchJson';
import { clientFallbackPrepBank, clientFallbackQuiz } from '../lib/clientFallbacks';

interface QuestionBankAndQuizzesProps {
  targetRoles?: string[];
  profile?: CandidateProfile | null;
}

const FINANCE_DOMAIN_RE =
  /(account|finance|financial|audit|tax|ifrs|gaap|vat|gst|tds|tcs|ledger|consolidation|bookkeep|reconcil|controller|payroll|sap|treasury)/i;

export const QuestionBankAndQuizzes: React.FC<QuestionBankAndQuizzesProps> = ({
  targetRoles = [],
  profile = null,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'bank' | 'quiz'>('bank');

  const profileSkillsList = [
    ...(profile?.skills?.technical || []),
    ...(profile?.skills?.tools || []),
  ];
  const profileContextStr = `${targetRoles.join(' ')} ${profile?.headline || ''} ${profile?.summary || ''} ${profileSkillsList.join(' ')}`;
  const isFinanceProfile = FINANCE_DOMAIN_RE.test(profileContextStr);

  const detectedRole =
    targetRoles[0] ||
    (isFinanceProfile ? 'Accountant' : '') ||
    profile?.headline ||
    'Full Stack Engineer';

  // Question Bank State
  const [customBankQuestions, setCustomBankQuestions] = useState<BankQuestion[]>([]);
  const [prepTopicInput, setPrepTopicInput] = useState('');
  const [prepRoleInput, setPrepRoleInput] = useState(detectedRole);
  const [isGeneratingPrep, setIsGeneratingPrep] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(
    INTERVIEW_QUESTION_BANK[0]?.id || null
  );
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  // Quiz State
  const defaultQuiz =
    (isFinanceProfile ? PRESET_QUIZZES.find((q) => q.id === 'accounting-ifrs') : undefined) ||
    PRESET_QUIZZES[0];
  const [selectedQuizId, setSelectedQuizId] = useState<string>(defaultQuiz.id);
  const [activeQuizQuestions, setActiveQuizQuestions] = useState<QuizQuestion[]>(defaultQuiz.questions);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Custom Quiz Generator State
  const [customTopic, setCustomTopic] = useState('');
  const [customRole, setCustomRole] = useState(detectedRole);
  const [isGeneratingCustom, setIsGeneratingCustom] = useState(false);

  useEffect(() => {
    setCustomRole(detectedRole);
    setPrepRoleInput(detectedRole);
  }, [detectedRole]);

  // Auto-select relevant preset quiz when profile shifts to finance/accounting
  useEffect(() => {
    if (isFinanceProfile && selectedQuizId === 'react-frontend') {
      const accQuiz = PRESET_QUIZZES.find((q) => q.id === 'accounting-ifrs');
      if (accQuiz) {
        setSelectedQuizId(accQuiz.id);
        setActiveQuizQuestions(accQuiz.questions);
        resetQuizState();
      }
    }
  }, [isFinanceProfile]);

  // Bank Handlers
  const toggleMastered = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMasteredIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleBookmarked = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarkedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const isRoleMatch = (q: BankQuestion) => {
    const rolesToMatch = targetRoles.length > 0 ? targetRoles : detectedRole ? [detectedRole] : [];
    const lowerTag = q.roleTag.toLowerCase();
    const qText = `${q.title} ${q.question} ${q.roleTag}`.toLowerCase();

    if (rolesToMatch.length === 0 && !isFinanceProfile) return true;

    return (
      rolesToMatch.some((r) => {
        const lowerR = r.toLowerCase();
        if (lowerTag.includes('all')) return false;
        if (FINANCE_DOMAIN_RE.test(lowerR) && FINANCE_DOMAIN_RE.test(qText)) return true;
        if (lowerR.includes('frontend') && lowerTag.includes('frontend')) return true;
        if (lowerR.includes('backend') && lowerTag.includes('backend')) return true;
        if (lowerR.includes('full') && lowerTag.includes('full stack')) return true;
        if ((lowerR.includes('ai') || lowerR.includes('machine learning')) && /\b(ai|ml|rag|llm)\b/i.test(qText)) return true;
        return lowerTag.includes(lowerR) || lowerR.includes(lowerTag);
      }) ||
      (isFinanceProfile && FINANCE_DOMAIN_RE.test(qText))
    );
  };

  const allBankQuestions = [...customBankQuestions, ...INTERVIEW_QUESTION_BANK];

  // Prioritize role-matching questions first so Accountant / Finance candidates see Accountant questions right away
  const sortedBankQuestions = [...allBankQuestions].sort((a, b) => {
    const aMatch = isRoleMatch(a) ? 1 : 0;
    const bMatch = isRoleMatch(b) ? 1 : 0;
    return bMatch - aMatch;
  });

  // Auto-expand top matching question when role/domain changes
  useEffect(() => {
    const firstMatch = sortedBankQuestions[0];
    if (firstMatch && (isFinanceProfile || targetRoles.length > 0)) {
      setExpandedQuestionId(firstMatch.id);
    }
  }, [detectedRole, isFinanceProfile, customBankQuestions.length]);

  const filteredQuestions = sortedBankQuestions.filter((q) => {
    let matchesCat = true;
    if (categoryFilter === 'Target Roles') {
      matchesCat = isRoleMatch(q) || q.roleTag.toLowerCase().includes('all');
    } else if (categoryFilter !== 'All') {
      matchesCat = q.category === categoryFilter;
    }
    const lowerSearch = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !lowerSearch ||
      q.title.toLowerCase().includes(lowerSearch) ||
      q.question.toLowerCase().includes(lowerSearch) ||
      q.roleTag.toLowerCase().includes(lowerSearch);
    return matchesCat && matchesSearch;
  });

  const handleGeneratePrepQuestions = async () => {
    const roleToUse = prepRoleInput.trim() || detectedRole;
    setIsGeneratingPrep(true);
    try {
      const data = await safeFetchJson<{ questions?: BankQuestion[] }>(
        '/api/prep-bank/generate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: roleToUse,
            skills: profileSkillsList,
            topic: prepTopicInput.trim(),
            count: 4,
          }),
        },
        'Failed to generate tailored Prep Bank questions'
      );
      if (data?.questions && data.questions.length > 0) {
        setCustomBankQuestions((prev) => [...data.questions!, ...prev]);
        setExpandedQuestionId(data.questions[0].id);
        setCategoryFilter('All');
      }
    } catch (err) {
      if (isApiUnavailableError(err)) {
        const localQs = clientFallbackPrepBank(roleToUse, profileSkillsList, prepTopicInput.trim());
        setCustomBankQuestions((prev) => [...localQs, ...prev]);
        if (localQs[0]) setExpandedQuestionId(localQs[0].id);
        setCategoryFilter('All');
      } else {
        console.error('Error generating prep bank questions:', err);
      }
    } finally {
      setIsGeneratingPrep(false);
    }
  };

  // Quiz Handlers
  const handleSelectQuiz = (quizId: string) => {
    const found = PRESET_QUIZZES.find(q => q.id === quizId);
    if (found) {
      setSelectedQuizId(quizId);
      setActiveQuizQuestions(found.questions);
      resetQuizState();
    }
  };

  const resetQuizState = () => {
    setCurrentQuizIndex(0);
    setSelectedOption(null);
    setIsAnswerSubmitted(false);
    setScore(0);
    setQuizFinished(false);
  };

  const handleOptionClick = (index: number) => {
    if (isAnswerSubmitted) return;
    setSelectedOption(index);
  };

  const handleSubmitOption = () => {
    if (selectedOption === null) return;
    setIsAnswerSubmitted(true);
    if (selectedOption === activeQuizQuestions[currentQuizIndex].correctIndex) {
      setScore(s => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuizIndex + 1 < activeQuizQuestions.length) {
      setCurrentQuizIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
    } else {
      setQuizFinished(true);
    }
  };

  const handleGenerateCustomQuiz = async () => {
    if (!customTopic.trim()) return;
    setIsGeneratingCustom(true);

    try {
      const data = await safeFetchJson<{ questions?: QuizQuestion[] }>(
        '/api/quiz/generate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: customRole,
            topic: customTopic,
            count: 5
          })
        },
        'Failed to generate custom quiz'
      );
      if (data.questions && data.questions.length > 0) {
        setActiveQuizQuestions(data.questions);
        setSelectedQuizId('custom');
        resetQuizState();
      }
    } catch (err) {
      if (isApiUnavailableError(err)) {
        const fallback = clientFallbackQuiz(customRole, customTopic);
        setActiveQuizQuestions(fallback.questions);
        setSelectedQuizId('custom');
        resetQuizState();
      } else {
        console.error('Error generating custom quiz:', err);
      }
    } finally {
      setIsGeneratingCustom(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6">
      {/* Sub Tabs: Prep Bank vs Quiz */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Prep Bank & Skills Quizzes
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Master authentic interview questions in your Prep Bank and test technical intuition with instant assessments.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setActiveSubTab('bank')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'bank'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Prep Bank ({allBankQuestions.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('quiz')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'quiz'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Interactive Quizzes</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: PREP BANK */}
      {activeSubTab === 'bank' && (
        <div className="space-y-6">
          {/* Tailor Prep Bank Generator */}
          <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-4 sm:p-5 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="max-w-xl">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <h2 className="text-sm font-bold text-white">
                    Tailor Prep Bank to Your Role & Resume Skills
                  </h2>
                </div>
                <p className="text-xs text-slate-400">
                  Generate custom interview questions, model STAR answers, and red flags for any profession (e.g., Accountant, Tax & Audit, Financial Analyst, Software Engineer).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
                <input
                  type="text"
                  value={prepRoleInput}
                  onChange={(e) => setPrepRoleInput(e.target.value)}
                  placeholder="Role (e.g. Accountant)"
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 sm:w-44"
                />
                <input
                  type="text"
                  value={prepTopicInput}
                  onChange={(e) => setPrepTopicInput(e.target.value)}
                  placeholder={isFinanceProfile ? 'Optional topic (e.g. UAE VAT, IFRS)' : 'Optional focus topic'}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 sm:w-52"
                />
                <button
                  type="button"
                  onClick={handleGeneratePrepQuestions}
                  disabled={isGeneratingPrep}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0 transition-all"
                >
                  {isGeneratingPrep ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Generate Questions</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search questions by keyword or role..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
              {['All', ...((targetRoles.length > 0 || isFinanceProfile) ? ['Target Roles'] : []), 'Technical', 'System Design', 'Behavioral', 'Leadership'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    categoryFilter === cat
                      ? cat === 'Target Roles' ? 'bg-amber-600 text-white font-bold' : 'bg-indigo-600 text-white'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {cat === 'Target Roles' ? `For ${detectedRole}` : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Questions Accordion List */}
          <div className="space-y-3">
            {filteredQuestions.map((q) => {
              const isExpanded = expandedQuestionId === q.id;
              const isMastered = masteredIds.includes(q.id);
              const isBookmarked = bookmarkedIds.includes(q.id);

              return (
                <div
                  key={q.id}
                  className={`bg-slate-900 border rounded-2xl transition-all overflow-hidden ${
                    isExpanded ? 'border-indigo-500/50 shadow-xl' : 'border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  {/* Header Row */}
                  <div
                    onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                    className="p-5 flex items-center justify-between gap-4 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={(e) => toggleMastered(q.id, e)}
                        className={`p-1.5 rounded-lg border transition-all ${
                          isMastered
                            ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                            : 'border-slate-800 text-slate-600 hover:text-slate-400'
                        }`}
                        title={isMastered ? 'Marked as Mastered' : 'Mark as Mastered'}
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>

                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            q.category === 'Technical' ? 'bg-indigo-500/10 text-indigo-400' :
                            q.category === 'System Design' ? 'bg-cyan-500/10 text-cyan-400' :
                            q.category === 'Behavioral' ? 'bg-pink-500/10 text-pink-400' :
                            'bg-amber-500/10 text-amber-400'
                          }`}>
                            {q.category}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {q.roleTag} • {q.difficulty}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm sm:text-base text-white">
                          {q.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => toggleBookmarked(q.id, e)}
                        className={`p-1.5 rounded-lg transition-all ${
                          isBookmarked ? 'text-amber-400' : 'text-slate-600 hover:text-slate-400'
                        }`}
                        title="Bookmark"
                      >
                        <Bookmark className="w-4 h-4 fill-current" />
                      </button>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </div>
                  </div>

                  {/* Expanded Body */}
                  {isExpanded && (
                    <div className="px-5 pb-6 pt-2 border-t border-slate-800 space-y-5 bg-slate-950/40">
                      {/* Full Question Statement */}
                      <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                          Full Interview Question:
                        </span>
                        <p className="text-xs sm:text-sm text-slate-200 font-medium leading-relaxed">
                          "{q.question}"
                        </p>
                      </div>

                      {/* What Interviewers Look For & Key Points */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-xl">
                          <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            What Interviewers Evaluate
                          </h4>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {q.whatInterviewersLookFor}
                          </p>
                        </div>

                        <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-xl">
                          <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5" />
                            Key Points to Cover
                          </h4>
                          <ul className="space-y-1.5 text-xs text-slate-300">
                            {q.keyPoints.map((point, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-cyan-400 font-bold">›</span>
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Masterclass Model Response */}
                      <div className="bg-slate-900/90 border border-emerald-500/20 p-4 rounded-xl">
                        <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5" />
                          High-Scoring Sample Answer
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed italic font-sans">
                          {q.sampleStarAnswer}
                        </p>
                      </div>

                      {/* Red Flags to Avoid */}
                      {q.redFlags && (
                        <div className="bg-red-950/20 border border-red-500/20 p-4 rounded-xl">
                          <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Red Flags to Avoid
                          </h4>
                          <ul className="space-y-1 text-xs text-red-200">
                            {q.redFlags.map((flag, i) => (
                              <li key={i} className="flex items-center gap-2">
                                <span className="text-red-400 font-bold">✕</span>
                                <span>{flag}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: INTERACTIVE QUIZZES */}
      {activeSubTab === 'quiz' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Preset Quiz Selector & Custom AI Generator (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-3">Preset Job Quizzes</h3>
              <div className="space-y-2">
                {PRESET_QUIZZES.map((quiz) => (
                  <button
                    key={quiz.id}
                    onClick={() => handleSelectQuiz(quiz.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                      selectedQuizId === quiz.id
                        ? 'bg-indigo-600/10 border-indigo-500 text-white'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-slate-200 mb-0.5">{quiz.title}</div>
                    <div className="text-[11px] text-slate-500 line-clamp-1">{quiz.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom AI Quiz Generator */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">Generate Custom AI Quiz</h3>
              </div>
              <p className="text-xs text-slate-400 mb-4">
                Want to test a specific skill or standard? Generate a 5-question quiz tailored to your role.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Target Skill / Topic</label>
                  <input
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder={isFinanceProfile ? 'e.g. IFRS, UAE VAT, Group Consolidation, Power BI' : 'e.g. Financial Reporting, React, SQL, Audit'}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Target Role</label>
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="e.g. Accountant"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <button
                  onClick={handleGenerateCustomQuiz}
                  disabled={isGeneratingCustom || !customTopic.trim()}
                  className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                >
                  {isGeneratingCustom ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Generating AI Questions...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generate 5 Questions</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Quiz Active Player (8 cols) */}
          <div className="lg:col-span-8">
            {!quizFinished ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
                {/* Progress Header */}
                <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
                  <span className="font-semibold text-indigo-400">
                    Question {currentQuizIndex + 1} of {activeQuizQuestions.length}
                  </span>
                  <span className="font-mono">Current Score: {score}/{currentQuizIndex + (isAnswerSubmitted ? 1 : 0)}</span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2 bg-slate-950 rounded-full mb-6 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${((currentQuizIndex + 1) / activeQuizQuestions.length) * 100}%` }}
                  />
                </div>

                {/* Question Text */}
                <h2 className="text-base sm:text-lg font-bold text-white mb-6 leading-relaxed">
                  {activeQuizQuestions[currentQuizIndex]?.question}
                </h2>

                {/* Options List */}
                <div className="space-y-3 mb-6">
                  {activeQuizQuestions[currentQuizIndex]?.options.map((option, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrect = idx === activeQuizQuestions[currentQuizIndex].correctIndex;

                    let optionStyle = 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700';
                    if (isSelected) {
                      optionStyle = 'bg-indigo-950/40 border-indigo-500 text-white ring-1 ring-indigo-500';
                    }
                    if (isAnswerSubmitted) {
                      if (isCorrect) {
                        optionStyle = 'bg-emerald-950/30 border-emerald-500 text-emerald-200 ring-1 ring-emerald-500';
                      } else if (isSelected && !isCorrect) {
                        optionStyle = 'bg-red-950/30 border-red-500 text-red-200 ring-1 ring-red-500';
                      }
                    }

                    return (
                      <div
                        key={idx}
                        onClick={() => handleOptionClick(idx)}
                        className={`p-4 rounded-xl border text-xs sm:text-sm font-medium transition-all flex items-start gap-3 cursor-pointer ${optionStyle}`}
                      >
                        <span className="w-6 h-6 rounded-full border border-inherit flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="leading-relaxed flex-1">{option}</span>

                        {isAnswerSubmitted && isCorrect && (
                          <Check className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                        {isAnswerSubmitted && isSelected && !isCorrect && (
                          <X className="w-5 h-5 text-red-400 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Box (When Submitted) */}
                {isAnswerSubmitted && (
                  <div className="bg-slate-950 border border-indigo-500/20 rounded-xl p-4 mb-6 animate-in fade-in duration-200">
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Explanation:
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeQuizQuestions[currentQuizIndex]?.explanation}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex justify-end gap-3">
                  {!isAnswerSubmitted ? (
                    <button
                      onClick={handleSubmitOption}
                      disabled={selectedOption === null}
                      className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all ${
                        selectedOption === null
                          ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 cursor-pointer'
                      }`}
                    >
                      Check Answer
                    </button>
                  ) : (
                    <button
                      onClick={handleNextQuestion}
                      className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <span>{currentQuizIndex + 1 === activeQuizQuestions.length ? 'See Final Score' : 'Next Question'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* Quiz Finished Scorecard */
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-12 text-center shadow-xl">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 mx-auto flex items-center justify-center mb-4">
                  <Award className="w-8 h-8" />
                </div>

                <h2 className="text-2xl font-black text-white mb-2">Quiz Completed!</h2>
                <p className="text-xs text-slate-400 mb-6">
                  Here is how you scored on this assessment:
                </p>

                <div className="inline-flex items-center justify-center p-6 rounded-2xl bg-slate-950 border border-slate-800 mb-6">
                  <div className="text-center">
                    <span className="text-5xl font-black text-indigo-400">{score}</span>
                    <span className="text-2xl font-bold text-slate-600"> / {activeQuizQuestions.length}</span>
                    <p className="text-xs font-semibold text-slate-400 mt-2">
                      {Math.round((score / activeQuizQuestions.length) * 100)}% Accuracy
                    </p>
                  </div>
                </div>

                <div>
                  <button
                    onClick={resetQuizState}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-indigo-600/20 cursor-pointer transition-all"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retake Quiz</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
