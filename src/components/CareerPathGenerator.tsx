import React, { useState, useEffect, useRef } from 'react';
import {
  Compass,
  Sparkles,
  Target,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Calendar,
  Users,
  Mic,
  RefreshCw,
  ChevronRight,
  Search,
  DollarSign,
  TrendingUp,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import {
  AppTabId,
  CandidateProfile,
  CareerPathReport,
  RecommendedRoleOption,
} from '../types';
import { isApiUnavailableError, safeFetchJson } from '../lib/safeFetchJson';
import { clientFallbackCareerPath, clientFallbackDiscoverRoles } from '../lib/clientFallbacks';

interface CareerPathGeneratorProps {
  profile: CandidateProfile | null;
  resumeText: string;
  targetRoles: string[];
  savedReport: CareerPathReport | null;
  onReportGenerated: (report: CareerPathReport) => void;
  onSelectTargetRole: (roleTitle: string) => void;
  onNavigateToTab: (tab: AppTabId) => void;
}

export const CareerPathGenerator: React.FC<CareerPathGeneratorProps> = ({
  profile,
  resumeText,
  targetRoles,
  savedReport,
  onReportGenerated,
  onSelectTargetRole,
  onNavigateToTab,
}) => {
  const [mode, setMode] = useState<'roadmap' | 'discover'>('roadmap');

  // Roadmap mode state
  const [selectedRole, setSelectedRole] = useState(targetRoles[0] || 'Full Stack Engineer');
  const [customRoleInput, setCustomRoleInput] = useState(targetRoles[0] || '');
  const [jobDescription, setJobDescription] = useState('');
  const [report, setReport] = useState<CareerPathReport | null>(savedReport);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedMilestones, setCompletedMilestones] = useState<string[]>([]);

  // Role discovery mode state (skills & interests -> roles + fields + salary)
  const [skillsAndInterests, setSkillsAndInterests] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<'Entry / Student' | 'Mid-Level' | 'Senior'>('Mid-Level');
  const [discoverySummary, setDiscoverySummary] = useState('');
  const [discoveredRoles, setDiscoveredRoles] = useState<RecommendedRoleOption[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);

  const hasAutoLoadedRef = useRef(false);

  useEffect(() => {
    if (savedReport) {
      setReport(savedReport);
      setSelectedRole(savedReport.targetRole || targetRoles[0] || 'Full Stack Engineer');
      setCustomRoleInput(savedReport.targetRole || targetRoles[0] || '');
    }
  }, [savedReport]);

  useEffect(() => {
    if (targetRoles.length > 0 && !targetRoles.includes(selectedRole)) {
      setSelectedRole(targetRoles[0]);
      setCustomRoleInput(targetRoles[0]);
    }
  }, [targetRoles]);

  const handleGenerateRoadmap = async (roleOverride?: string) => {
    const activeRole = (roleOverride || customRoleInput || selectedRole || 'Full Stack Engineer').trim();
    if (!activeRole) return;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const data = await safeFetchJson<CareerPathReport>(
        '/api/career-path/generate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            parsedProfile: profile,
            resumeText,
            targetRoles: [activeRole, ...targetRoles.filter((r) => r !== activeRole)],
            targetJobDescription: jobDescription,
          }),
        },
        'Failed to generate career roadmap'
      );

      setReport(data);
      onReportGenerated(data);
    } catch (err: any) {
      if (isApiUnavailableError(err)) {
        const fallback = clientFallbackCareerPath(
          profile,
          resumeText,
          [activeRole, ...targetRoles.filter((r) => r !== activeRole)],
          jobDescription
        );
        setReport(fallback);
        onReportGenerated(fallback);
      } else {
        console.error('Error generating career path:', err);
        setErrorMsg(err?.message || 'Unable to analyze discrepancies right now. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Initial auto-generation once if no report exists yet
  useEffect(() => {
    if (!hasAutoLoadedRef.current && !report && (profile || resumeText.trim())) {
      hasAutoLoadedRef.current = true;
      handleGenerateRoadmap(selectedRole);
    }
  }, []);

  const handleDiscoverRoles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillsAndInterests.trim() && !resumeText.trim()) {
      setDiscoverError('Enter a few skills or interests to discover matching career paths.');
      return;
    }

    setIsDiscovering(true);
    setDiscoverError(null);

    try {
      const data = await safeFetchJson<{ summary?: string; recommendedRoles?: RecommendedRoleOption[] }>(
        '/api/roles/discover',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            skillsAndInterests: skillsAndInterests.trim(),
            experienceLevel,
            resumeText,
          }),
        },
        'Failed to discover roles'
      );

      setDiscoverySummary(data.summary || '');
      setDiscoveredRoles(Array.isArray(data.recommendedRoles) ? data.recommendedRoles : []);
    } catch (err: any) {
      if (isApiUnavailableError(err)) {
        const fallback = clientFallbackDiscoverRoles(skillsAndInterests.trim(), experienceLevel, resumeText);
        setDiscoverySummary(fallback.summary);
        setDiscoveredRoles(fallback.recommendedRoles);
      } else {
        console.error('Error discovering roles:', err);
        setDiscoverError(err?.message || 'Could not analyze roles right now. Please retry.');
      }
    } finally {
      setIsDiscovering(false);
    }
  };

  const handleChooseDiscoveredRole = (roleTitle: string) => {
    onSelectTargetRole(roleTitle);
    setSelectedRole(roleTitle);
    setCustomRoleInput(roleTitle);
    setMode('roadmap');
    handleGenerateRoadmap(roleTitle);
  };

  const toggleMilestone = (milestoneKey: string) => {
    setCompletedMilestones((prev) =>
      prev.includes(milestoneKey) ? prev.filter((k) => k !== milestoneKey) : [...prev, milestoneKey]
    );
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            AI Career Path & Role Discovery
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Not sure which role fits best? Discover fields & salary ranges from your skills, or build a step-by-step roadmap for a specific target role.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl shrink-0 self-start md:self-auto">
          <button
            onClick={() => setMode('roadmap')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'roadmap'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Target Role Roadmap</span>
          </button>

          <button
            onClick={() => setMode('discover')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'discover'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Find Roles & Pay</span>
          </button>
        </div>
      </div>

      {/* MODE 1: ROLE DISCOVERY BY SKILLS & INTERESTS */}
      {mode === 'discover' && (
        <div className="space-y-6">
          <form
            onSubmit={handleDiscoverRoles}
            className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-bold text-white">
                Explore Career Fields, Roles & Market Compensation
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              List your current skills, favorite topics, tools, or career interests. We will match you to real industry roles with salary pay ranges, day-to-day responsibilities, and an instant learning roadmap.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Your Skills, Tools & Interests
                </label>
                <textarea
                  value={skillsAndInterests}
                  onChange={(e) => setSkillsAndInterests(e.target.value)}
                  rows={3}
                  placeholder="e.g. React, UI design, solving data puzzles, Python, building helpful tools for users, interested in healthcare or AI startups..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-4 flex flex-col justify-between gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Experience Level
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Entry / Student">Entry / Student (0-2 yrs)</option>
                    <option value="Mid-Level">Mid-Level (2-5 yrs)</option>
                    <option value="Senior">Senior (5+ yrs)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isDiscovering}
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isDiscovering ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Matching Roles & Pay...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Discover Roles & Salary Ranges</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {discoverError && (
              <div className="p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{discoverError}</span>
              </div>
            )}
          </form>

          {discoveredRoles.length > 0 && (
            <div className="space-y-4">
              {discoverySummary && (
                <p className="text-xs sm:text-sm text-slate-300 bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  {discoverySummary}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {discoveredRoles.map((opt, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400 block">
                            {opt.field}
                          </span>
                          <h3 className="text-base font-bold text-white mt-0.5">
                            {opt.roleTitle}
                          </h3>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold tabular-nums">
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>{opt.salaryRange}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-end gap-1">
                            <TrendingUp className="w-3 h-3 text-cyan-400" />
                            <span>{opt.demandOutlook}</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        <strong className="text-white">Why it fits: </strong>
                        {opt.whyItFits}
                      </p>

                      <p className="text-xs text-slate-400 leading-relaxed">
                        <strong className="text-slate-200">Day-to-day: </strong>
                        {opt.dayToDayOverview}
                      </p>

                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                          Core Skills Required:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {opt.coreSkillsRequired.map((sk, sIdx) => (
                            <span
                              key={sIdx}
                              className="text-[11px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-xs text-indigo-300 bg-indigo-950/30 border border-indigo-500/20 rounded-lg p-2.5">
                        <strong>Entry Tip: </strong>
                        {opt.entryPathTip}
                      </div>
                    </div>

                    <button
                      onClick={() => handleChooseDiscoveredRole(opt.roleTitle)}
                      className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Select Role & Generate Roadmap</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: TARGET ROLE SKILL GAP & ROADMAP */}
      {mode === 'roadmap' && (
        <div className="space-y-6">
          {/* Role Input & Target Job Description Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Saved Target Roles
                </label>
                <select
                  value={targetRoles.includes(selectedRole) ? selectedRole : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedRole(e.target.value);
                      setCustomRoleInput(e.target.value);
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-medium focus:outline-none focus:border-indigo-500"
                >
                  {targetRoles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                  {!targetRoles.includes(customRoleInput) && customRoleInput && (
                    <option value="">Custom: {customRoleInput}</option>
                  )}
                </select>
              </div>

              <div className="md:col-span-5">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Or Enter Any Specific Role Title
                </label>
                <input
                  type="text"
                  value={customRoleInput}
                  onChange={(e) => setCustomRoleInput(e.target.value)}
                  placeholder="e.g. Solutions Architect, AI Product Engineer..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-3">
                <button
                  onClick={() => handleGenerateRoadmap(customRoleInput)}
                  disabled={isLoading}
                  className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Building Roadmap...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generate Roadmap</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Optional: Paste a Specific Job Description to Pinpoint Niche Skill Gaps
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste requirements from a target job posting..."
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
              <span>Unsure which role matches your strengths and salary goals?</span>
              <button
                type="button"
                onClick={() => setMode('discover')}
                className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Explore Roles by Skills & Interests</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                onClick={() => handleGenerateRoadmap(customRoleInput)}
                disabled={isLoading}
                className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {isLoading && !report && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-10 text-center space-y-3">
              <RefreshCw className="w-7 h-7 text-indigo-400 animate-spin mx-auto" />
              <div className="text-sm font-semibold text-white">
                Analyzing skill gaps against {customRoleInput || selectedRole}...
              </div>
              <p className="text-xs text-slate-400">
                Building phased milestones, recommended projects, and interview prep focus areas.
              </p>
            </div>
          )}

          {report && (
            <div className="space-y-6">
              {/* Readiness Strip */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-5">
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
                        strokeDashoffset={251 - (251 * (report.matchScore || 0)) / 100}
                        strokeLinecap="round"
                        className="text-indigo-400"
                        fill="transparent"
                      />
                    </svg>
                    <div className="absolute text-center">
                      <span className="text-2xl font-black font-mono tabular-nums text-white">
                        {report.matchScore}%
                      </span>
                      <span className="text-[10px] text-slate-400 block font-semibold">MATCH</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold text-white">{report.targetRole}</h2>
                      <span className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/30">
                        Est. Ready: {report.estimatedTimeToReady}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed max-w-xl">
                      {report.executiveSummary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap md:flex-col gap-2 shrink-0 w-full md:w-auto justify-end">
                  <button
                    onClick={() => onNavigateToTab('interview')}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Practice Mock Prep</span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                  </button>

                  <button
                    onClick={() => onNavigateToTab('community')}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-amber-400" />
                    <span>Join Career Tribe</span>
                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                  </button>
                </div>
              </div>

              {/* Skill Gap Matrix */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <h3 className="text-base font-bold text-white">Identified Competency Gaps</h3>
                  </div>
                  <p className="text-xs text-slate-400 mb-4">
                    Skills expected for {report.targetRole} that need stronger evidence in your resume or projects.
                  </p>

                  <div className="space-y-3">
                    {(report.skillGapAnalysis?.criticalGaps || []).map((gap, i) => (
                      <div key={i} className="bg-slate-950/80 border border-slate-800 rounded-lg p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs sm:text-sm text-white">{gap.skill}</span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                              gap.importance === 'High'
                                ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                                : gap.importance === 'Medium'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {gap.importance} Priority
                          </span>
                        </div>

                        <p className="text-xs text-slate-400 leading-relaxed">
                          <span className="font-semibold text-slate-300">Why it matters: </span>
                          {gap.whyItMatters}
                        </p>

                        <div className="text-xs text-indigo-300 bg-indigo-950/30 p-2.5 rounded-lg border border-indigo-500/20 flex items-start gap-2">
                          <Zap className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                          <span>
                            <strong>Action: </strong>
                            {gap.recommendedAction}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-6">
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-sm font-bold text-white">Your Strong Matches</h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {(report.skillGapAnalysis?.strongMatches || []).map((m, idx) => (
                        <span
                          key={idx}
                          className="text-xs px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-medium"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <h3 className="text-sm font-bold text-white">Differentiator Skills</h3>
                    </div>
                    <div className="space-y-1.5 mt-3">
                      {(report.skillGapAnalysis?.emergingTrends || []).map((t, idx) => (
                        <div
                          key={idx}
                          className="text-xs p-2 rounded-lg bg-slate-950 border border-purple-500/20 text-purple-200"
                        >
                          {t}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Phased Learning Roadmap */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-indigo-400" />
                      <h2 className="text-lg font-bold text-white">Phased Learning Roadmap</h2>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Check off milestones as you complete projects and prep steps.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-indigo-300 bg-indigo-950/40 px-3 py-1 rounded-lg border border-indigo-500/30 self-start sm:self-auto">
                    {(report.learningRoadmap || []).length} Phases
                  </span>
                </div>

                <div className="space-y-5">
                  {(report.learningRoadmap || []).map((phase, pIdx) => (
                    <div
                      key={pIdx}
                      className="bg-slate-950/80 border border-slate-800 rounded-xl p-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 block">
                            {phase.duration}
                          </span>
                          <h3 className="text-base font-bold text-white">{phase.phase}</h3>
                        </div>
                        <span className="text-xs text-slate-400">Goal: {phase.goal}</span>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        <div className="lg:col-span-6 space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                            Milestones
                          </h4>
                          {(phase.milestones || []).map((milestone, mIdx) => {
                            const mKey = `${pIdx}-${mIdx}`;
                            const isDone = completedMilestones.includes(mKey);
                            return (
                              <div
                                key={mIdx}
                                onClick={() => toggleMilestone(mKey)}
                                className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 cursor-pointer transition-colors ${
                                  isDone
                                    ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200 line-through'
                                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                <div
                                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                                    isDone
                                      ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                                      : 'border-slate-600'
                                  }`}
                                >
                                  {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                                </div>
                                <span className="leading-snug">{milestone}</span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="lg:col-span-6 space-y-4">
                          {phase.recommendedProject && (
                            <div className="bg-slate-900 border border-indigo-500/20 rounded-lg p-4">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 block mb-1">
                                Recommended Project
                              </span>
                              <h5 className="font-bold text-xs text-white mb-1">
                                {phase.recommendedProject.title}
                              </h5>
                              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                                {phase.recommendedProject.description}
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {(phase.recommendedProject.techStack || []).map((tech, tIdx) => (
                                  <span
                                    key={tIdx}
                                    className="text-[11px] bg-slate-950 border border-slate-800 px-2 py-0.5 rounded text-indigo-300 font-mono"
                                  >
                                    {tech}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 block mb-1.5">
                              Tested in Interviews
                            </span>
                            <ul className="space-y-1 text-xs text-slate-300">
                              {(phase.interviewChecklist || []).map((item, cIdx) => (
                                <li key={cIdx} className="flex items-start gap-1.5">
                                  <span className="text-amber-400 font-bold">-</span>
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
      )}
    </div>
  );
};
