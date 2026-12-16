import React, { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Sparkles,
  Copy,
  Check,
  TrendingUp,
  Target,
  Award,
  Zap,
  RefreshCw,
  Upload,
  FileText,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import { AtsAnalysis, CandidateProfile } from '../types';
import { extractTextFromResumeFile } from '../lib/extractResumeFile';

interface AtsScoreDashboardProps {
  analysis: AtsAnalysis | null;
  resumeText: string;
  targetRoles: string[];
  isLoading: boolean;
  errorMsg: string | null;
  onRunAtsScore: (customResumeText: string, customRole: string, jobDescription: string) => Promise<void>;
  profile: CandidateProfile | null;
}

export const AtsScoreDashboard: React.FC<AtsScoreDashboardProps> = ({
  analysis,
  resumeText,
  targetRoles,
  isLoading,
  errorMsg,
  onRunAtsScore,
}) => {
  const [localResumeText, setLocalResumeText] = useState(resumeText);
  const [localRole, setLocalRole] = useState(targetRoles[0] || 'Full Stack Engineer');
  const [jobDescription, setJobDescription] = useState('');
  const [showUploadPanel, setShowUploadPanel] = useState(!analysis);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [checklist, setChecklist] = useState<Array<{ item: string; done: boolean }>>(
    analysis?.actionChecklist || []
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalResumeText(resumeText);
  }, [resumeText]);

  useEffect(() => {
    if (targetRoles.length > 0) {
      setLocalRole(targetRoles[0]);
    }
  }, [targetRoles]);

  useEffect(() => {
    if (analysis?.actionChecklist) {
      setChecklist(analysis.actionChecklist);
    }
  }, [analysis]);

  const processFile = async (file: File) => {
    setFileNotice(null);
    setUploadedFileName(file.name);
    setIsExtractingFile(true);
    try {
      const extracted = await extractTextFromResumeFile(file);
      setLocalResumeText(extracted);
    } catch (err: any) {
      setUploadedFileName(null);
      setFileNotice(err?.message || `Could not read "${file.name}". Please try another file or paste the text directly.`);
    } finally {
      setIsExtractingFile(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = e.target.files[0];
      e.target.value = '';
      void processFile(selected);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localResumeText.trim()) return;
    await onRunAtsScore(localResumeText, localRole.trim() || 'Software Engineer', jobDescription);
  };

  const toggleChecklist = (idx: number) => {
    setChecklist((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, done: !item.done } : item))
    );
  };

  const handleCopyBullet = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const overallScore = analysis?.overallScore ?? 0;
  const keywordMatch = analysis?.categories?.keywordMatch ?? 0;
  const quantifiableImpact = analysis?.categories?.quantifiableImpact ?? 0;
  const atsFormatting = analysis?.categories?.atsFormatting ?? 0;
  const roleAlignment = analysis?.categories?.roleAlignment ?? 0;

  const getScoreBadgeClass = (score: number) => {
    if (score >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    if (score >= 65) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    return 'text-red-400 bg-red-500/10 border-red-500/30';
  };

  const scoreLevel =
    overallScore >= 80
      ? 'High Interview Probability'
      : overallScore >= 65
      ? 'Moderate Pass Rate'
      : 'Needs Optimization';

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            ATS Score & Resume Scanner
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Upload or paste any resume and optional job description to measure real ATS keyword match and get metric rewrites.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowUploadPanel((v) => !v)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-400" />
            <span>{showUploadPanel ? 'Hide Resume Input' : 'Upload / Edit Resume'}</span>
            {showUploadPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {analysis && (
            <button
              onClick={() => onRunAtsScore(localResumeText, localRole, jobDescription)}
              disabled={isLoading || !localResumeText.trim()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Scoring...' : 'Re-score'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Resume Upload & Job Description Scanner Panel */}
      {showUploadPanel && (
        <form
          onSubmit={handleSubmitScore}
          className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-bold text-white">Upload Resume & Target Role for ATS Scoring</h2>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isExtractingFile}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isExtractingFile ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                    <span>Extracting text from {uploadedFileName}...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5 text-indigo-400" />
                    <span>
                      {uploadedFileName ? `File: ${uploadedFileName}` : 'Upload Resume (PDF, DOCX, DOC, TXT)'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {fileNotice && (
            <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{fileNotice}</span>
            </div>
          )}

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Resume Content (Drag & drop a file or paste text)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {localResumeText.trim().split(/\s+/).filter(Boolean).length} words
                </span>
              </div>
              <textarea
                value={localResumeText}
                onChange={(e) => setLocalResumeText(e.target.value)}
                rows={7}
                placeholder="Paste your full resume text here (experience, skills, education, metrics)..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-mono leading-relaxed"
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Target Job Title
                </label>
                <input
                  type="text"
                  value={localRole}
                  onChange={(e) => setLocalRole(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Optional: Paste Target Job Description
                </label>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  rows={4}
                  placeholder="Paste the job posting requirements to score keyword overlap precisely..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={isLoading || isExtractingFile || !localResumeText.trim()}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Calculating ATS Score...</span>
                </>
              ) : (
                <>
                  <Target className="w-4 h-4" />
                  <span>Calculate ATS Score</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={() => onRunAtsScore(localResumeText, localRole, jobDescription)}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 font-semibold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!analysis && !isLoading && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 mx-auto flex items-center justify-center mb-3">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">Ready to Score Your Resume</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Upload a file or paste your resume above, enter your target role, and click Calculate ATS Score.
          </p>
        </div>
      )}

      {analysis && (
        <>
          {/* Main Score Metrics Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Overall Score Card */}
            <div className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-xl p-6 flex flex-col justify-between items-center text-center">
              <div className="w-full flex justify-between items-center text-xs text-slate-400">
                <span className="font-medium">Overall ATS Score</span>
                <span className="font-mono tabular-nums text-emerald-400">Target: 80+</span>
              </div>

              <div className="my-6">
                <div className="relative inline-flex items-center justify-center">
                  <svg className="w-36 h-36 transform -rotate-90">
                    <circle
                      cx="72"
                      cy="72"
                      r="60"
                      stroke="currentColor"
                      strokeWidth="10"
                      className="text-slate-800"
                      fill="transparent"
                    />
                    <circle
                      cx="72"
                      cy="72"
                      r="60"
                      stroke="currentColor"
                      strokeWidth="10"
                      strokeDasharray={377}
                      strokeDashoffset={377 - (377 * overallScore) / 100}
                      strokeLinecap="round"
                      className={
                        overallScore >= 80
                          ? 'text-emerald-500'
                          : overallScore >= 65
                          ? 'text-amber-500'
                          : 'text-red-500'
                      }
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-4xl font-black font-mono tabular-nums text-white">
                      {overallScore}
                    </span>
                    <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                      / 100
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <span className={`inline-block px-3 py-1 rounded-md text-xs font-bold border ${getScoreBadgeClass(overallScore)}`}>
                    {scoreLevel}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Evaluated against {localRole || targetRoles[0] || 'Software Engineer'} screening criteria.
              </p>
            </div>

            {/* Category Breakdown Bars */}
            <div className="lg:col-span-8 bg-slate-900/80 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-400" />
                  <span>Category Breakdown</span>
                </h3>
                <p className="text-xs text-slate-400 mb-5">
                  Weighted evaluation of role keywords, quantified impact bullets, parser formatting, and seniority fit.
                </p>

                <div className="space-y-4">
                  {[
                    { label: 'Target Role Keyword Match', value: keywordMatch, bar: 'bg-indigo-500', text: 'text-indigo-400' },
                    { label: 'Quantifiable Metrics & Impact', value: quantifiableImpact, bar: 'bg-pink-500', text: 'text-pink-400' },
                    { label: 'ATS Machine Parser Readability', value: atsFormatting, bar: 'bg-emerald-500', text: 'text-emerald-400' },
                    { label: 'Industry & Seniority Alignment', value: roleAlignment, bar: 'bg-amber-500', text: 'text-amber-400' },
                  ].map((cat) => (
                    <div key={cat.label}>
                      <div className="flex justify-between text-xs font-semibold mb-1.5">
                        <span className="text-slate-300">{cat.label}</span>
                        <span className={`${cat.text} font-mono tabular-nums`}>{cat.value}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${cat.bar} rounded-full transition-all duration-500`}
                          style={{ width: `${cat.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800">
                <span className="text-xs font-semibold text-slate-300 mb-2 block">
                  Missing Keywords to Consider Adding:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(analysis.missingKeywords || []).map((kw, i) => (
                    <span
                      key={i}
                      className="text-xs px-2.5 py-1 rounded-md bg-red-500/10 text-red-300 border border-red-500/20 font-medium"
                    >
                      + {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Weak Bullets -> XYZ Rewrites */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-4 h-4 text-amber-400" />
                <h2 className="text-base font-bold text-white">
                  High-Impact Bullet Rewrites (XYZ Formula)
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                Frame accomplishments as "Accomplished [X], as measured by [Y], by doing [Z]".
              </p>
            </div>

            <div className="space-y-4">
              {(analysis.bulletFixes || []).map((fix, idx) => (
                <div
                  key={idx}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-950/70 border border-red-500/20 rounded-lg p-3.5">
                      <div className="flex items-center justify-between text-xs text-red-400 font-semibold mb-1.5">
                        <span>Original Bullet</span>
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-xs text-slate-300 font-mono leading-relaxed">
                        "{fix.original}"
                      </p>
                    </div>

                    <div className="bg-slate-950/70 border border-emerald-500/30 rounded-lg p-3.5">
                      <div className="flex items-center justify-between text-xs text-emerald-400 font-semibold mb-1.5">
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>ATS Optimized</span>
                        </span>
                        <button
                          onClick={() => handleCopyBullet(fix.improved, idx)}
                          className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          {copiedIndex === idx ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedIndex === idx ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="text-xs text-emerald-100 font-mono leading-relaxed font-medium">
                        "{fix.improved}"
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-slate-400 bg-slate-950/50 px-3 py-2 rounded-lg border border-slate-800/60">
                    <span className="font-semibold text-indigo-400">Why it works: </span>
                    <span>{fix.reason}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actionable Checklist */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6">
            <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              <span>ATS Action Checklist</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Verify these formatting and impact items before submitting applications.
            </p>

            <div className="space-y-2">
              {checklist.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => toggleChecklist(idx)}
                  className={`flex items-start gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                    item.done
                      ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                      item.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-600'
                    }`}
                  >
                    {item.done && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                  <span className={`flex-1 ${item.done ? 'line-through opacity-80' : ''}`}>
                    {item.item}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
