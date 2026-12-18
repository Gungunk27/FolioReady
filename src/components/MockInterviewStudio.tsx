import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Play,
  Pause,
  Square,
  RotateCcw,
  Send,
  Sparkles,
  Clock,
  Award,
  CheckCircle2,
  ArrowRight,
  MessageSquare,
  Zap,
  HelpCircle,
  Volume2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { InterviewQuestionItem } from '../types';
import { saveInterviewEvaluationToCloud } from '../lib/firebase';
import { User } from 'firebase/auth';
import { isApiUnavailableError, safeFetchJson } from '../lib/safeFetchJson';
import {
  clientFallbackInterviewEvaluation,
  clientFallbackInterviewQuestion,
} from '../lib/clientFallbacks';

interface MockInterviewStudioProps {
  defaultRole: string;
  targetRoles?: string[];
  currentUser: User;
}

export const MockInterviewStudio: React.FC<MockInterviewStudioProps> = ({
  defaultRole,
  targetRoles = [],
  currentUser,
}) => {
  const [role, setRole] = useState(defaultRole || targetRoles[0] || 'Full Stack Engineer');

  useEffect(() => {
    if (defaultRole) {
      setRole(defaultRole);
    } else if (targetRoles.length > 0) {
      setRole(targetRoles[0]);
    }
  }, [defaultRole, targetRoles]);

  const allAvailableRoles = Array.from(
    new Set(
      [
        ...targetRoles,
        defaultRole,
        'Senior Frontend Engineer',
        'Full Stack Engineer',
        'Backend Engineer',
        'AI / Machine Learning Engineer',
        'DevOps / Cloud Engineer',
        'Product Manager',
      ].filter(Boolean)
    )
  );

  const [category, setCategory] = useState<'Technical' | 'Behavioral' | 'System Design' | 'Culture Fit'>('Technical');
  const [difficulty, setDifficulty] = useState<'Junior' | 'Mid-Level' | 'Senior' | 'Staff'>('Senior');

  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestionItem | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [isLoadingQuestion, setIsLoadingQuestion] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sessionHistory, setSessionHistory] = useState<InterviewQuestionItem[]>([]);

  // Text-to-Speech (TTS) playback controls
  const [speechStatus, setSpeechStatus] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [autoSpeakOnLoad, setAutoSpeakOnLoad] = useState(false);

  // Microphone permission & Speech Recognition
  const [micPermission, setMicPermission] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Timer
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((s) => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  // Cleanup speech & mic on unmount
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current && isListening) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [isListening]);

  // Check speech recognition & mic permission status
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMicPermission('unsupported');
      return;
    }

    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((res) => {
          if (res.state === 'granted') setMicPermission('granted');
          else if (res.state === 'denied') setMicPermission('denied');
          else setMicPermission('prompt');
          res.onchange = () => {
            if (res.state === 'granted') setMicPermission('granted');
            else if (res.state === 'denied') setMicPermission('denied');
            else setMicPermission('prompt');
          };
        })
        .catch(() => {
          setMicPermission('prompt');
        });
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        }
      }
      if (finalTranscript.trim()) {
        setUserAnswer((prev) =>
          prev + (prev.length > 0 && !prev.endsWith(' ') ? ' ' : '') + finalTranscript.trim()
        );
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicPermission('denied');
        setMicNotice('Microphone access was denied. Enable microphone permission in your browser settings.');
      } else {
        setMicNotice(`Voice input stopped (${event.error}). You can type or retry voice recording.`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, []);

  const handleRequestMicPermission = async (): Promise<boolean> => {
    setMicNotice(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicPermission('unsupported');
      setMicNotice('Microphone API is unavailable in this browser.');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicPermission('granted');
      return true;
    } catch (err: any) {
      setMicPermission('denied');
      setMicNotice('Microphone permission was blocked. Allow microphone access in browser site settings to speak answers.');
      return false;
    }
  };

  const toggleVoiceRecording = async () => {
    setMicNotice(null);
    if (!recognitionRef.current || micPermission === 'unsupported') {
      setMicNotice('Speech-to-text requires Chrome, Edge, or Safari. You can still type your answer below.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    if (micPermission !== 'granted') {
      const granted = await handleRequestMicPermission();
      if (!granted) return;
    }

    // Pause AI voice if currently speaking so mic doesn't record the AI
    if ('speechSynthesis' in window && speechStatus !== 'idle') {
      window.speechSynthesis.cancel();
      setSpeechStatus('idle');
    }

    try {
      recognitionRef.current.start();
      setIsListening(true);
      if (!isTimerRunning) setIsTimerRunning(true);
    } catch (err) {
      console.error('Error starting speech recognition:', err);
      setMicNotice('Could not start voice recording. Try stopping and starting again.');
    }
  };

  // Explicit TTS Audio Controls (Start / Pause / Resume / Stop / Re-hear)
  const startSpeakingQuestion = (text: string) => {
    if (!('speechSynthesis' in window)) {
      setErrorMsg('Audio playback is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onstart = () => setSpeechStatus('speaking');
    utterance.onpause = () => setSpeechStatus('paused');
    utterance.onresume = () => setSpeechStatus('speaking');
    utterance.onend = () => setSpeechStatus('idle');
    utterance.onerror = () => setSpeechStatus('idle');
    window.speechSynthesis.speak(utterance);
  };

  const handlePauseOrResume = () => {
    if (!('speechSynthesis' in window)) return;
    if (speechStatus === 'speaking') {
      window.speechSynthesis.pause();
      setSpeechStatus('paused');
    } else if (speechStatus === 'paused') {
      window.speechSynthesis.resume();
      setSpeechStatus('speaking');
    }
  };

  const handleStopSpeech = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechStatus('idle');
  };

  const handleFetchQuestion = async () => {
    handleStopSpeech();
    setIsLoadingQuestion(true);
    setErrorMsg(null);
    setUserAnswer('');
    setTimerSeconds(0);
    setIsTimerRunning(true);

    try {
      const data = await safeFetchJson<any>(
        '/api/interview/ask',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role,
            category,
            difficulty,
            questionIndex: sessionHistory.length + 1,
            previousQuestions: sessionHistory.map((q) => q.question),
          }),
        },
        'Failed to load interview question'
      );

      const newQ: InterviewQuestionItem = {
        id: `q-${Date.now()}`,
        question: data.question,
        role: data.role || role,
        category: data.category || category,
        difficulty: data.difficulty || difficulty,
        tip: data.tip,
      };

      setCurrentQuestion(newQ);
      if (autoSpeakOnLoad) {
        startSpeakingQuestion(newQ.question);
      }
    } catch (err: any) {
      if (isApiUnavailableError(err)) {
        const fallbackData = clientFallbackInterviewQuestion(role, category, difficulty);
        const newQ: InterviewQuestionItem = {
          id: `q-${Date.now()}`,
          question: fallbackData.question,
          role: fallbackData.role,
          category: fallbackData.category,
          difficulty: fallbackData.difficulty,
          tip: fallbackData.tip,
        };
        setCurrentQuestion(newQ);
        if (autoSpeakOnLoad) startSpeakingQuestion(newQ.question);
      } else {
        console.error('Error fetching question:', err);
        setErrorMsg(err?.message || 'Unable to generate question. Please retry.');
        setIsTimerRunning(false);
      }
    } finally {
      setIsLoadingQuestion(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || !userAnswer.trim()) return;

    handleStopSpeech();
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    setIsTimerRunning(false);
    setIsEvaluating(true);
    setErrorMsg(null);

    try {
      const evaluation = await safeFetchJson<any>(
        '/api/interview/evaluate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: currentQuestion.question,
            answer: userAnswer,
            role,
            category,
          }),
        },
        'Failed to evaluate answer'
      );

      const evaluatedItem: InterviewQuestionItem = {
        ...currentQuestion,
        userAnswer,
        evaluation,
      };

      setCurrentQuestion(evaluatedItem);
      setSessionHistory((prev) => [evaluatedItem, ...prev]);

      // Persist session record to Firestore
      await saveInterviewEvaluationToCloud(currentUser.uid, currentQuestion.id, {
        role,
        category,
        difficulty,
        question: currentQuestion.question,
        userAnswer,
        score: evaluation.score,
      });
    } catch (err: any) {
      if (isApiUnavailableError(err)) {
        const evaluation = clientFallbackInterviewEvaluation(userAnswer, role);
        const evaluatedItem: InterviewQuestionItem = {
          ...currentQuestion,
          userAnswer,
          evaluation,
        };
        setCurrentQuestion(evaluatedItem);
        setSessionHistory((prev) => [evaluatedItem, ...prev]);
        await saveInterviewEvaluationToCloud(currentUser.uid, currentQuestion.id, {
          role,
          category,
          difficulty,
          question: currentQuestion.question,
          userAnswer,
          score: evaluation.score,
        });
      } else {
        console.error('Error evaluating answer:', err);
        setErrorMsg(err?.message || 'Failed to score your answer. Please retry.');
      }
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
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Interactive Mock Interview Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Control question audio playback, enable your microphone to speak responses, and get structured STAR feedback.
          </p>
        </div>

        {/* Auto-read preference & Mic Permission Quick Button */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSpeakOnLoad}
              onChange={(e) => setAutoSpeakOnLoad(e.target.checked)}
              className="rounded border-slate-700 accent-indigo-600"
            />
            <span>Auto-read new questions</span>
          </label>

          <button
            type="button"
            onClick={handleRequestMicPermission}
            disabled={micPermission === 'unsupported'}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              micPermission === 'granted'
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : micPermission === 'denied'
                ? 'bg-red-500/10 text-red-300 border-red-500/30'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
            }`}
          >
            {micPermission === 'granted' ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Microphone Allowed</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-indigo-400" />
                <span>Allow Microphone</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Configuration Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Target Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-medium"
          >
            {allAvailableRoles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Interview Type
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="Technical">Technical & Architecture</option>
            <option value="Behavioral">Behavioral (STAR Method)</option>
            <option value="System Design">System Design & Scalability</option>
            <option value="Culture Fit">Culture & Leadership Fit</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Seniority Level
          </label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as any)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="Junior">Junior (0-2 YOE)</option>
            <option value="Mid-Level">Mid-Level (2-5 YOE)</option>
            <option value="Senior">Senior (5-8 YOE)</option>
            <option value="Staff">Staff / Principal (8+ YOE)</option>
          </select>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Interview Card */}
      {!currentQuestion ? (
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-10 text-center">
          <div className="w-14 h-14 rounded-xl bg-indigo-500/10 text-indigo-400 mx-auto flex items-center justify-center mb-4">
            <Mic className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-white mb-2">Ready to Practice?</h2>
          <p className="text-slate-400 text-xs sm:text-sm max-w-md mx-auto mb-6">
            Start Question #1 calibrated for {role} ({difficulty}). You can listen, pause, re-hear the prompt, and respond via voice or keyboard.
          </p>
          <button
            onClick={handleFetchQuestion}
            disabled={isLoadingQuestion}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            {isLoadingQuestion ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Generating Question...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Start Question #1</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Question Box with Complete Audio Playback Controls */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono tabular-nums">
                  Question #{sessionHistory.length + 1}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {currentQuestion.category} • {currentQuestion.difficulty}
                </span>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 text-slate-300 font-mono tabular-nums text-xs border border-slate-800">
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                <span>{formatTimer(timerSeconds)}</span>
              </div>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
              "{currentQuestion.question}"
            </h2>

            {/* Question Audio Playback Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mr-1">
                <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>Question Audio:</span>
              </span>

              {speechStatus === 'idle' ? (
                <button
                  type="button"
                  onClick={() => startSpeakingQuestion(currentQuestion.question)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Question Audio</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handlePauseOrResume}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {speechStatus === 'speaking' ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Resume</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleStopSpeech}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => startSpeakingQuestion(currentQuestion.question)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
                <span>Re-hear</span>
              </button>
            </div>

            {currentQuestion.tip && (
              <div className="flex items-start gap-2 bg-indigo-950/30 border border-indigo-500/20 rounded-lg p-3 text-xs text-indigo-200">
                <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="font-semibold">Interviewer Tip: </strong>
                  {currentQuestion.tip}
                </span>
              </div>
            )}
          </div>

          {/* User Answer Area */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span>Your Response</span>
              </label>

              <div className="flex items-center gap-2">
                {micPermission !== 'granted' && micPermission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleRequestMicPermission}
                    className="px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Allow Microphone</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleVoiceRecording}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-red-600 text-white border border-red-500'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-3.5 h-3.5" />
                      <span>Stop Voice Recording</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Speak Answer (Microphone)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {micNotice && (
              <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{micNotice}</span>
              </div>
            )}

            <textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Type or speak your answer here. Cover constraints, trade-offs, or STAR outcomes..."
              rows={6}
              disabled={isEvaluating}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-4 text-xs sm:text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 leading-relaxed"
            />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {userAnswer.trim().split(/\s+/).filter(Boolean).length} words
              </span>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={handleFetchQuestion}
                  disabled={isLoadingQuestion || isEvaluating}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Skip Question
                </button>

                <button
                  type="button"
                  onClick={handleSubmitAnswer}
                  disabled={!userAnswer.trim() || isEvaluating}
                  className={`px-5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors ${
                    !userAnswer.trim() || isEvaluating
                      ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                  }`}
                >
                  {isEvaluating ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Evaluating Response...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Answer</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Evaluation Card */}
          {currentQuestion.evaluation && (
            <div className="bg-slate-900 border border-indigo-500/30 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center font-black font-mono tabular-nums text-xl border ${
                      currentQuestion.evaluation.score >= 8.0
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : currentQuestion.evaluation.score >= 6.5
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-red-500/10 text-red-400 border-red-500/30'
                    }`}
                  >
                    {currentQuestion.evaluation.score}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Candidate Evaluation</h3>
                    <p className="text-xs text-slate-400">
                      {currentQuestion.evaluation.score >= 8.0
                        ? 'Strong Hire Quality Response'
                        : 'Solid foundation with concrete optimization opportunities'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleFetchQuestion}
                  disabled={isLoadingQuestion}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950/70 border border-emerald-500/20 rounded-lg p-4">
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Key Strengths</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {currentQuestion.evaluation.strengths?.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-400">+</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-slate-950/70 border border-amber-500/20 rounded-lg p-4">
                  <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Zap className="w-4 h-4" />
                    <span>How to Make it 10/10</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {currentQuestion.evaluation.improvements?.map((imp, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-400">-</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-slate-950/80 border border-indigo-500/20 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                    Model Candidate Answer
                  </h4>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  "{currentQuestion.evaluation.idealAnswer}"
                </p>
              </div>

              {currentQuestion.evaluation.suggestedFollowUp && (
                <div className="text-xs text-slate-400 bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                  <span className="font-semibold text-slate-200">Suggested Follow-up: </span>
                  <span>"{currentQuestion.evaluation.suggestedFollowUp}"</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Session History */}
      {sessionHistory.length > 0 && (
        <div className="pt-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            <span>Session History ({sessionHistory.length} Saved)</span>
          </h3>
          <div className="space-y-2">
            {sessionHistory.map((item, idx) => (
              <div
                key={item.id}
                className="bg-slate-900 border border-slate-800 rounded-lg p-3.5 flex items-center justify-between text-xs gap-4"
              >
                <div className="truncate flex-1">
                  <span className="text-slate-500 font-mono mr-2">#{sessionHistory.length - idx}</span>
                  <span className="font-semibold text-white">{item.question}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-slate-400 font-mono">{item.category}</span>
                  <span
                    className={`px-2 py-0.5 rounded font-mono tabular-nums font-bold ${
                      (item.evaluation?.score || 0) >= 8.0
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-amber-500/10 text-amber-400'
                    }`}
                  >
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
