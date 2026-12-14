import React, { useState } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Copy, 
  Check, 
  ArrowRight, 
  TrendingUp, 
  Target, 
  Award,
  Zap,
  RefreshCw
} from 'lucide-react';
import { AtsAnalysis, CandidateProfile } from '../types';

interface AtsScoreDashboardProps {
  analysis: AtsAnalysis | null;
  targetRoles: string[];
  isLoading: boolean;
  onReanalyze: () => void;
  profile: CandidateProfile | null;
}

export const AtsScoreDashboard: React.FC<AtsScoreDashboardProps> = ({
  analysis,
  targetRoles,
  isLoading,
  onReanalyze,
  profile
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [checklist, setChecklist] = useState<Array<{ item: string; done: boolean }>>(
    analysis?.actionChecklist || []
  );

  // Sync checklist when analysis updates
  React.useEffect(() => {
    if (analysis?.actionChecklist) {
      setChecklist(analysis.actionChecklist);
    }
  }, [analysis]);

  const toggleChecklist = (idx: number) => {
    setChecklist(prev => 
      prev.map((item, i) => i === idx ? { ...item, done: !item.done } : item)
    );
  };

  const handleCopyBullet = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (!analysis) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 mx-auto flex items-center justify-center mb-4">
          <Target className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">No ATS Analysis Generated Yet</h2>
        <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
          Drop your resume and specify target roles in Step 1 to calculate your ATS pass probability and get one-click metric rewrites.
        </p>
        <button
          onClick={onReanalyze}
          disabled={isLoading}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold cursor-pointer transition-all inline-flex items-center gap-2"
        >
          {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>Run ATS Analysis</span>
        </button>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400 from-emerald-500 to-teal-400 border-emerald-500/30';
    if (score >= 65) return 'text-amber-400 from-amber-500 to-yellow-400 border-amber-500/30';
    return 'text-red-400 from-red-500 to-rose-400 border-red-500/30';
  };

  const scoreLevel = 
    analysis.overallScore >= 80 ? 'High Interview Probability' :
    analysis.overallScore >= 65 ? 'Moderate Pass Rate' : 'Needs Optimization';

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              ATS Audit Engine
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Targeting: {targetRoles.join(', ') || 'Software Engineer'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Applicant Tracking System (ATS) Scorecard
          </h1>
        </div>

        <button
          onClick={onReanalyze}
          disabled={isLoading}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Re-score Resume</span>
        </button>
      </div>

      {/* Main Score Metrics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Big Overall Score Card (4 cols) */}
        <div className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between items-center text-center relative overflow-hidden backdrop-blur-sm">
          <div className="w-full flex justify-between items-center text-xs text-slate-400">
            <span>Overall Score</span>
            <span className="font-semibold text-emerald-400">Target: 80+</span>
          </div>

          <div className="my-6">
            <div className="relative inline-flex items-center justify-center">
              <svg className="w-40 h-40 transform -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-slate-800"
                  fill="transparent"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  stroke="currentColor"
                  strokeWidth="12"
                  strokeDasharray={427}
                  strokeDashoffset={427 - (427 * analysis.overallScore) / 100}
                  strokeLinecap="round"
                  className={analysis.overallScore >= 80 ? 'text-emerald-500' : analysis.overallScore >= 65 ? 'text-amber-500' : 'text-red-500'}
                  fill="transparent"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-4xl font-black text-white">{analysis.overallScore}</span>
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">out of 100</span>
              </div>
            </div>

            <div className="mt-2">
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${getScoreColor(analysis.overallScore)}`}>
                {scoreLevel}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Based on Fortune 500 ATS screening heuristics (Workday, Greenhouse, Lever, Taleo) benchmarked against {targetRoles[0] || 'Software Engineer'} specifications.
          </p>
        </div>

        {/* 4 Category Breakdown Bars (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              Category Breakdown
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Weighted algorithms evaluating semantic keyword relevance, quantified impact bullets, and machine readability.
            </p>

            <div className="space-y-4">
              {/* 1. Keyword Match */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-300">Target Role Keyword Match</span>
                  <span className="text-indigo-400 font-mono">{analysis.categories.keywordMatch}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-500"
                    style={{ width: `${analysis.categories.keywordMatch}%` }}
                  />
                </div>
              </div>

              {/* 2. Quantifiable Impact */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-300">Quantifiable Metrics & STAR Format</span>
                  <span className="text-pink-400 font-mono">{analysis.categories.quantifiableImpact}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-pink-500 to-rose-400 rounded-full transition-all duration-500"
                    style={{ width: `${analysis.categories.quantifiableImpact}%` }}
                  />
                </div>
              </div>

              {/* 3. ATS Formatting */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-300">ATS Machine Parser Readability</span>
                  <span className="text-emerald-400 font-mono">{analysis.categories.atsFormatting}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${analysis.categories.atsFormatting}%` }}
                  />
                </div>
              </div>

              {/* 4. Role Alignment */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-300">Industry & Seniority Alignment</span>
                  <span className="text-amber-400 font-mono">{analysis.categories.roleAlignment}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-500"
                    style={{ width: `${analysis.categories.roleAlignment}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Missing Keywords Quick Strip */}
          <div className="mt-6 pt-4 border-t border-slate-800">
            <span className="text-xs font-semibold text-slate-400 mb-2 block">
              Critical Keywords to Consider Adding:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {analysis.missingKeywords?.map((kw, i) => (
                <span
                  key={i}
                  className="text-xs px-2.5 py-1 rounded-lg bg-red-500/10 text-red-300 border border-red-500/20 font-medium"
                >
                  + {kw}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Weak Bullets -> AI High-Impact Rewrites */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-amber-400" />
          <h2 className="text-lg font-bold text-white">
            1-Click Bullet Rewrites (Google's XYZ Formula)
          </h2>
        </div>
        <p className="text-xs text-slate-400 mb-4">
          Replace passive task descriptions with recruiter-converting impact bullets: <span className="text-slate-200 italic">"Accomplished [X], as measured by [Y], by doing [Z]"</span>.
        </p>

        <div className="space-y-4">
          {analysis.bulletFixes?.map((fix, idx) => (
            <div
              key={idx}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Before */}
                <div className="bg-slate-950/70 border border-red-500/20 rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-xs text-red-400 font-semibold mb-1.5">
                    <span>Original (Low Impact)</span>
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-xs text-slate-300 font-mono leading-relaxed">
                    "{fix.original}"
                  </p>
                </div>

                {/* After */}
                <div className="bg-slate-950/70 border border-emerald-500/30 rounded-xl p-3.5 relative group">
                  <div className="flex items-center justify-between text-xs text-emerald-400 font-semibold mb-1.5">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      ATS Optimized
                    </span>
                    <button
                      onClick={() => handleCopyBullet(fix.improved, idx)}
                      className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                      title="Copy improved bullet point"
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

              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 bg-slate-950/40 px-3 py-1.5 rounded-lg border border-slate-800/60">
                <span className="font-semibold text-indigo-400">Why this works:</span>
                <span>{fix.reason}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actionable Checklist */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
          <Award className="w-4 h-4 text-emerald-400" />
          ATS Action Checklist
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Complete these essential steps to ensure your resume passes both automated parsers and hiring managers' 6-second skim.
        </p>

        <div className="space-y-2.5">
          {checklist.map((item, idx) => (
            <div
              key={idx}
              onClick={() => toggleChecklist(idx)}
              className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                item.done 
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200' 
                  : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border transition-all ${
                item.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-600'
              }`}>
                {item.done && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
              <span className={`flex-1 ${item.done ? 'line-through opacity-80' : ''}`}>
                {item.item}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
