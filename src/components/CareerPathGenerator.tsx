import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  Sparkles, 
  Target, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Layers, 
  Code, 
  ArrowRight, 
  Zap, 
  Calendar, 
  ExternalLink,
  Users,
  BookOpen,
  Mic,
  RefreshCw,
  Award,
  ChevronRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { CandidateProfile, CareerPathReport } from '../types';

interface CareerPathGeneratorProps {
  profile: CandidateProfile | null;
  resumeText: string;
  targetRoles: string[];
  onNavigateToTab: (tab: 'interview' | 'quiz' | 'community' | 'portfolio') => void;
}

export const CareerPathGenerator: React.FC<CareerPathGeneratorProps> = ({
  profile,
  resumeText,
  targetRoles,
  onNavigateToTab
}) => {
  const [selectedRole, setSelectedRole] = useState(targetRoles[0] || 'Full Stack Engineer');
  const [jobDescription, setJobDescription] = useState('');
  const [report, setReport] = useState<CareerPathReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [completedMilestones, setCompletedMilestones] = useState<string[]>([]);

  // Update selected role if targetRoles change
  useEffect(() => {
    if (targetRoles.length > 0 && !targetRoles.includes(selectedRole)) {
      setSelectedRole(targetRoles[0]);
    }
  }, [targetRoles]);

  // Generate Career Path
  const handleGenerateRoadmap = async () => {
    setIsLoading(true);

    try {
      const res = await fetch('/api/career-path/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parsedProfile: profile,
          resumeText,
          targetRoles: [selectedRole, ...targetRoles.filter(r => r !== selectedRole)],
          targetJobDescription: jobDescription
        })
      });

      if (res.ok) {
        const data = await res.json();
        setReport(data);
        confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
      }
    } catch (err) {
      console.error('Error generating career path:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMilestone = (milestoneKey: string) => {
    setCompletedMilestones(prev => 
      prev.includes(milestoneKey) ? prev.filter(k => k !== milestoneKey) : [...prev, milestoneKey]
    );
  };

  // Initial auto-generation if report is null and profile exists
  useEffect(() => {
    if (!report && profile) {
      handleGenerateRoadmap();
    }
  }, [profile, selectedRole]);

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6">
      {/* Top Banner */}
      <div className="text-center max-w-3xl mx-auto mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-3">
          <Compass className="w-3.5 h-3.5" />
          <span>AI Skill Gap & Career Roadmap Engine</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white mb-2">
          Personalized Career Path & Learning Roadmap
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Discovers exact skill discrepancies between your resume and your target job roles, providing a structured phased roadmap to reach top 1% candidate readiness.
        </p>
      </div>

      {/* Target Role Selector & Optional Job Spec Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="w-full sm:w-auto flex-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-indigo-400" />
              Target Role to Bridge:
            </label>
            <div className="flex gap-2">
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-semibold focus:outline-none focus:border-indigo-500"
              >
                {targetRoles.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
                {targetRoles.length === 0 && (
                  <option value="Full Stack Engineer">Full Stack Engineer</option>
                )}
              </select>
            </div>
          </div>

          <div className="self-end w-full sm:w-auto">
            <button
              onClick={handleGenerateRoadmap}
              disabled={isLoading}
              className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Analyzing Discrepancies...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Regenerate AI Roadmap</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Optional Job Description Paste */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Optional: Paste a specific Job Description to pinpoint niche requirements:
          </label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="e.g. Paste requirements from a Stripe, Google, or startup job posting to run custom discrepancy matching..."
            rows={2}
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-sans"
          />
        </div>
      </div>

      {report && (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* Readiness Gauge & Summary Strip */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              {/* Circular Match Gauge */}
              <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                <svg className="w-24 h-24 transform -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-slate-800"
                    fill="transparent"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeDasharray={251}
                    strokeDashoffset={251 - (251 * report.matchScore) / 100}
                    strokeLinecap="round"
                    className="text-indigo-400"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-2xl font-black text-white">{report.matchScore}%</span>
                  <span className="text-[9px] text-slate-400 block font-semibold">MATCH</span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-black text-white">{report.targetRole}</h2>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/30">
                    Est. Time: {report.estimatedTimeToReady}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed max-w-xl">
                  {report.executiveSummary}
                </p>
              </div>
            </div>

            {/* Quick Cross-Feature Shortcuts */}
            <div className="flex flex-wrap md:flex-col gap-2 shrink-0 w-full md:w-auto justify-end">
              <button
                onClick={() => onNavigateToTab('interview')}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5 text-indigo-400" />
                <span>Mock Prep for {report.targetRole.split(' ')[0]}</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </button>

              <button
                onClick={() => onNavigateToTab('community')}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>Join Role Tribe</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </button>
            </div>
          </div>

          {/* Section 1: Skill Gap Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Critical Missing Skills Gaps (8 cols) */}
            <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Identified Competency Gaps</h3>
              </div>
              <p className="text-xs text-slate-400 mb-5">
                Skills required by {report.targetRole} listings that are currently missing or under-emphasized in your resume.
              </p>

              <div className="space-y-4">
                {report.skillGapAnalysis.criticalGaps.map((gap, i) => (
                  <div key={i} className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-white">{gap.skill}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          gap.importance === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/30' :
                          gap.importance === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                          'bg-slate-800 text-slate-400'
                        }`}>
                          {gap.importance} Priority
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      <span className="font-semibold text-slate-300">Why it matters:</span> {gap.whyItMatters}
                    </p>

                    <div className="text-xs text-indigo-300 bg-indigo-950/30 p-2.5 rounded-lg border border-indigo-500/20 flex items-start gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                      <span><strong>Recommended Action:</strong> {gap.recommendedAction}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Foundational Matches & Emerging Tech (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              {/* Strong Matches */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Your Strong Matches</h3>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Skills you already possess that directly align with this role:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {report.skillGapAnalysis.strongMatches.map((m, idx) => (
                    <span key={idx} className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-medium">
                      ✓ {m}
                    </span>
                  ))}
                </div>
              </div>

              {/* Emerging Trends */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <h3 className="text-sm font-bold text-white">Top 1% Differentiators</h3>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Emerging skills that distinguish senior candidates:
                </p>
                <div className="space-y-1.5">
                  {report.skillGapAnalysis.emergingTrends.map((t, idx) => (
                    <div key={idx} className="text-xs p-2 rounded-lg bg-slate-950 border border-purple-500/20 text-purple-200 flex items-center gap-2">
                      <span className="text-purple-400">★</span>
                      <span>{t}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Phased Action Learning Roadmap */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-xl font-bold text-white">Phased Step-by-Step Learning Roadmap</h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Follow this structured curriculum to bridge all critical gaps and build production-grade capstones.
                </p>
              </div>

              <span className="text-xs font-mono text-indigo-300 bg-indigo-950/40 px-3 py-1 rounded-xl border border-indigo-500/30 self-start sm:self-auto">
                {report.learningRoadmap.length} Sequential Phases
              </span>
            </div>

            <div className="space-y-6">
              {report.learningRoadmap.map((phase, pIdx) => (
                <div 
                  key={pIdx}
                  className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 block mb-0.5">
                        {phase.duration}
                      </span>
                      <h3 className="text-base font-bold text-white">{phase.phase}</h3>
                    </div>
                    <span className="text-xs text-slate-400 italic">Goal: {phase.goal}</span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Milestones (6 cols) */}
                    <div className="lg:col-span-6 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                        Key Milestones to Complete:
                      </h4>
                      {phase.milestones.map((milestone, mIdx) => {
                        const mKey = `${pIdx}-${mIdx}`;
                        const isDone = completedMilestones.includes(mKey);
                        return (
                          <div
                            key={mIdx}
                            onClick={() => toggleMilestone(mKey)}
                            className={`p-2.5 rounded-xl border text-xs flex items-start gap-2.5 cursor-pointer transition-all ${
                              isDone 
                                ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200 line-through' 
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                              isDone ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'border-slate-600'
                            }`}>
                              {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                            </div>
                            <span className="leading-snug">{milestone}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Recommended Project & Interview Checklist (6 cols) */}
                    <div className="lg:col-span-6 space-y-4">
                      {/* Project Card */}
                      <div className="bg-slate-900 border border-indigo-500/20 rounded-xl p-4">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 block mb-1">
                          Recommended Portfolio Project
                        </span>
                        <h5 className="font-bold text-xs text-white mb-1">
                          {phase.recommendedProject.title}
                        </h5>
                        <p className="text-xs text-slate-400 leading-relaxed mb-3">
                          {phase.recommendedProject.description}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {phase.recommendedProject.techStack.map((tech, tIdx) => (
                            <span key={tIdx} className="text-[10px] bg-slate-950 border border-slate-800 px-2 py-0.5 rounded text-indigo-300 font-mono">
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Interview Questions Tested */}
                      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-1.5 flex items-center gap-1">
                          <Mic className="w-3 h-3" />
                          Tested in Interviews:
                        </span>
                        <ul className="space-y-1 text-xs text-slate-300">
                          {phase.interviewChecklist.map((item, cIdx) => (
                            <li key={cIdx} className="flex items-start gap-1.5">
                              <span className="text-amber-400 font-bold">›</span>
                              <span className="leading-snug">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
