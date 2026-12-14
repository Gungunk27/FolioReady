import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  MicOff, 
  Play, 
  Send, 
  Sparkles, 
  Clock, 
  Award, 
  CheckCircle2, 
  RotateCcw, 
  ArrowRight,
  ChevronRight,
  MessageSquare,
  Zap,
  HelpCircle,
  Volume2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { InterviewQuestionItem } from '../types';

interface MockInterviewStudioProps {
  defaultRole: string;
  targetRoles?: string[];
}

export const MockInterviewStudio: React.FC<MockInterviewStudioProps> = ({
  defaultRole,
  targetRoles = []
}) => {
  const [role, setRole] = useState(defaultRole || targetRoles[0] || 'Full Stack Engineer');

  useEffect(() => {
    if (defaultRole) {
      setRole(defaultRole);
    } else if (targetRoles.length > 0) {
      setRole(targetRoles[0]);
    }
  }, [defaultRole, targetRoles]);

  const allAvailableRoles = Array.from(new Set([
    ...targetRoles,
    defaultRole,
    'Senior Frontend Engineer',
    'Full Stack Engineer',
    'Backend Engineer',
    'AI / Machine Learning Engineer',
    'DevOps / Cloud Engineer',
    'Product Manager'
  ].filter(Boolean)));
  const [category, setCategory] = useState<'Technical' | 'Behavioral' | 'System Design' | 'Culture Fit'>('Technical');
  const [difficulty, setDifficulty] = useState<'Junior' | 'Mid-Level' | 'Senior' | 'Staff'>('Senior');
  
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestionItem | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [isLoadingQuestion, setIsLoadingQuestion] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [sessionHistory, setSessionHistory] = useState<InterviewQuestionItem[]>([]);
  
  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  // Speech Recognition setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setUserAnswer(prev => prev + (prev.length > 0 && !prev.endsWith(' ') ? ' ' : '') + transcript);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser. Please type your answer or use Chrome/Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
        if (!isTimerRunning) setIsTimerRunning(true);
      } catch (err) {
        console.error('Error starting speech:', err);
      }
    }
  };

  const handleSpeakQuestion = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleFetchQuestion = async () => {
    setIsLoadingQuestion(true);
    setUserAnswer('');
    setTimerSeconds(0);
    setIsTimerRunning(true);

    try {
      const res = await fetch('/api/interview/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          category,
          difficulty,
          questionIndex: sessionHistory.length + 1,
          previousQuestions: sessionHistory.map(q => q.question)
        })
      });
      const data = await res.json();
      
      const newQ: InterviewQuestionItem = {
        id: `q-${Date.now()}`,
        question: data.question,
        role: data.role || role,
        category: data.category || category,
        difficulty: data.difficulty || difficulty,
        tip: data.tip
      };

      setCurrentQuestion(newQ);
      // Auto speak question softly
      handleSpeakQuestion(newQ.question);
    } catch (err) {
      console.error('Error fetching question:', err);
    } finally {
      setIsLoadingQuestion(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || !userAnswer.trim()) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    setIsTimerRunning(false);
    setIsEvaluating(true);

    try {
      const res = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: currentQuestion.question,
          answer: userAnswer,
          role,
          category
        })
      });

      const evaluation = await res.json();
      const evaluatedItem: InterviewQuestionItem = {
        ...currentQuestion,
        userAnswer,
        evaluation
      };

      setCurrentQuestion(evaluatedItem);
      setSessionHistory(prev => [evaluatedItem, ...prev]);

      if (evaluation.score >= 8.0) {
        confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
      }
    } catch (err) {
      console.error('Error evaluating answer:', err);
    } finally {
      setIsEvaluating(false);
    }
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>100% Free AI Interview Simulator</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white mb-2">
          Interactive Mock Interview Studio
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Practice answering authentic technical, behavioral, and system design questions. Speak or type your answer for instant scoring and masterclass STAR model answers.
        </p>
      </div>

      {/* Configuration Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl mb-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Role Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Target Role:
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-medium"
          >
            {allAvailableRoles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        {/* Category */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Interview Type:
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="Technical">Technical & Architecture</option>
            <option value="Behavioral">Behavioral (STAR Method)</option>
            <option value="System Design">System Design & Scalability</option>
            <option value="Culture Fit">Culture & Leadership Fit</option>
          </select>
        </div>

        {/* Seniority */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Seniority Level:
          </label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as any)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="Junior">Junior (0-2 YOE)</option>
            <option value="Mid-Level">Mid-Level (2-5 YOE)</option>
            <option value="Senior">Senior (5-8 YOE)</option>
            <option value="Staff">Staff / Principal (8+ YOE)</option>
          </select>
        </div>
      </div>

      {/* Main Interview Card */}
      {!currentQuestion ? (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-12 text-center shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 mx-auto flex items-center justify-center mb-4">
            <Mic className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Ready to Start Mock Interview?</h2>
          <p className="text-slate-400 text-xs sm:text-sm max-w-md mx-auto mb-6">
            The AI interviewer will ask you realistic questions calibrated to {role} ({difficulty}).
          </p>
          <button
            onClick={handleFetchQuestion}
            disabled={isLoadingQuestion}
            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            {isLoadingQuestion ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Generating Question...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Begin Question #1</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Question Box */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  Question #{sessionHistory.length + 1}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {currentQuestion.category} • {currentQuestion.difficulty}
                </span>
              </div>

              {/* Timer & Speech Button */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleSpeakQuestion(currentQuestion.question)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1 cursor-pointer transition-all"
                  title="Listen to question"
                >
                  <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-[11px] hidden sm:inline">Listen</span>
                </button>

                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 text-slate-300 font-mono text-xs border border-slate-800">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{formatTimer(timerSeconds)}</span>
                </div>
              </div>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-white mb-3 leading-relaxed">
              "{currentQuestion.question}"
            </h2>

            {currentQuestion.tip && (
              <div className="flex items-start gap-2 bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-3 text-xs text-indigo-200">
                <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span><strong className="font-semibold">Interviewer Pro-Tip:</strong> {currentQuestion.tip}</span>
              </div>
            )}
          </div>

          {/* User Answer Area */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                Your Response:
              </label>

              {/* Speech to text toggle */}
              <button
                onClick={toggleListening}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isListening
                    ? 'bg-red-500/20 text-red-300 border border-red-500/40 animate-pulse'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
                title="Speak your answer using microphone"
              >
                {isListening ? (
                  <>
                    <MicOff className="w-3.5 h-3.5 text-red-400" />
                    <span>Listening (Click to Stop)...</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Voice Input (Speak Answer)</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Type or speak your answer here. Use the STAR framework for behavioral questions (Situation, Task, Action, Result) or discuss trade-offs for technical questions..."
              rows={6}
              disabled={isEvaluating}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-xs sm:text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-sans leading-relaxed"
            />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
              <span className="text-xs text-slate-500 font-mono">
                {userAnswer.trim().split(/\s+/).filter(Boolean).length} words
              </span>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={handleFetchQuestion}
                  disabled={isLoadingQuestion || isEvaluating}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                >
                  Skip Question
                </button>

                <button
                  onClick={handleSubmitAnswer}
                  disabled={!userAnswer.trim() || isEvaluating}
                  className={`px-6 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                    !userAnswer.trim() || isEvaluating
                      ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 cursor-pointer'
                  }`}
                >
                  {isEvaluating ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>AI Evaluating Response...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit For AI Score & Feedback</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Evaluation Results Card (If evaluated) */}
          {currentQuestion.evaluation && (
            <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-2xl space-y-6 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl border ${
                    currentQuestion.evaluation.score >= 8.0 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                      : currentQuestion.evaluation.score >= 6.5
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      : 'bg-red-500/10 text-red-400 border-red-500/30'
                  }`}>
                    {currentQuestion.evaluation.score}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Candidate Evaluation</h3>
                    <p className="text-xs text-slate-400">
                      {currentQuestion.evaluation.score >= 8.0 ? 'Strong Hire Quality Response' : 'Solid foundation with specific optimization areas'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleFetchQuestion}
                  disabled={isLoadingQuestion}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer self-start sm:self-auto shadow-md shadow-indigo-600/20"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Strengths & Improvements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Strengths */}
                <div className="bg-slate-950/70 border border-emerald-500/20 rounded-xl p-4">
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Key Strengths
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {currentQuestion.evaluation.strengths?.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-400 mt-0.5">✓</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Improvements */}
                <div className="bg-slate-950/70 border border-amber-500/20 rounded-xl p-4">
                  <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Zap className="w-4 h-4" />
                    How to Make it 10/10
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {currentQuestion.evaluation.improvements?.map((imp, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-400 mt-0.5">›</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Masterclass Model Ideal Answer */}
              <div className="bg-slate-950/80 border border-indigo-500/20 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                    Model 1% Candidate Answer (STAR Framework)
                  </h4>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans italic">
                  "{currentQuestion.evaluation.idealAnswer}"
                </p>
              </div>

              {/* Suggested Follow-up */}
              {currentQuestion.evaluation.suggestedFollowUp && (
                <div className="text-xs text-slate-400 flex items-center gap-2 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
                  <span className="font-semibold text-slate-200">Interviewer Follow-up:</span>
                  <span>"{currentQuestion.evaluation.suggestedFollowUp}"</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Past Questions in Session */}
      {sessionHistory.length > 0 && (
        <div className="mt-12">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            Session History ({sessionHistory.length} Answered)
          </h3>
          <div className="space-y-3">
            {sessionHistory.map((item, idx) => (
              <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between text-xs">
                <div className="truncate max-w-xl pr-4">
                  <span className="text-slate-500 font-mono mr-2">#{sessionHistory.length - idx}</span>
                  <span className="font-semibold text-white">{item.question}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-slate-400 font-mono">{item.category}</span>
                  <span className={`px-2 py-0.5 rounded font-bold ${
                    (item.evaluation?.score || 0) >= 8.0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                  }`}>
                    {item.evaluation?.score} / 10
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
