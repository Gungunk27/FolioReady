import React, { useState, useEffect } from 'react';
import {
  Linkedin,
  Sparkles,
  Copy,
  Check,
  Pin,
  Search,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LinkedInReview, CandidateProfile } from '../types';

interface LinkedInReviewDashboardProps {
  review: LinkedInReview | null;
  targetRoles: string[];
  isLoading: boolean;
  onRefresh: (opts?: {
    linkedinUrl?: string;
    currentHeadline?: string;
    currentAbout?: string;
  }) => void;
  profile: CandidateProfile | null;
  setProfile: React.Dispatch<React.SetStateAction<CandidateProfile | null>>;
}

function normalizeLinkedinInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(www\.)?linkedin\.com\//i.test(trimmed)) return `https://${trimmed}`;
  const cleanHandle = trimmed.replace(/^@/, '').replace(/^\/+|\/+$/g, '');
  return `https://linkedin.com/in/${cleanHandle}`;
}

export const LinkedInReviewDashboard: React.FC<LinkedInReviewDashboardProps> = ({
  review,
  targetRoles,
  isLoading,
  onRefresh,
  profile,
  setProfile,
}) => {
  const [linkedinInput, setLinkedinInput] = useState(profile?.linkedin || '');
  const [currentHeadline, setCurrentHeadline] = useState('');
  const [currentAbout, setCurrentAbout] = useState('');
  const [showOptionalCurrent, setShowOptionalCurrent] = useState(false);

  const [copiedHeadline, setCopiedHeadline] = useState<number | null>(null);
  const [copiedAbout, setCopiedAbout] = useState(false);

  useEffect(() => {
    setLinkedinInput(profile?.linkedin || '');
  }, [profile?.linkedin]);

  const handleSubmitReview = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const normalized = normalizeLinkedinInput(linkedinInput);
    setLinkedinInput(normalized);
    if (profile && normalized !== profile.linkedin) {
      setProfile({ ...profile, linkedin: normalized });
    }
    onRefresh({
      linkedinUrl: normalized,
      currentHeadline: currentHeadline.trim(),
      currentAbout: currentAbout.trim(),
    });
  };

  const handleCopyHeadline = (headline: string, index: number) => {
    navigator.clipboard.writeText(headline);
    setCopiedHeadline(index);
    setTimeout(() => setCopiedHeadline(null), 2000);
  };

  const handleCopyAbout = () => {
    if (!review?.optimizedAbout) return;
    navigator.clipboard.writeText(review.optimizedAbout);
    setCopiedAbout(true);
    setTimeout(() => setCopiedAbout(false), 2000);
  };

  const linkedinInputCard = (
    <form
      onSubmit={handleSubmitReview}
      className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl mb-8 space-y-4 text-left"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Linkedin className="w-4 h-4 text-blue-400" />
            <span>Your LinkedIn ID or Profile URL</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Enter your LinkedIn handle (e.g. <span className="font-mono text-slate-300">alex-morgan</span>) or full URL to evaluate your profile link and save it to your portfolio & resume.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowOptionalCurrent((v) => !v)}
          className="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 self-start sm:self-center cursor-pointer shrink-0"
        >
          <span>{showOptionalCurrent ? 'Hide Current Bio Inputs' : 'Paste Current Headline / About (Optional)'}</span>
          {showOptionalCurrent ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Linkedin className="w-4 h-4 text-blue-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={linkedinInput}
            onChange={(e) => setLinkedinInput(e.target.value)}
            placeholder="e.g. https://linkedin.com/in/your-id or just your-id"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 shrink-0"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Reviewing...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{review ? 'Save & Re-analyze' : 'Generate LinkedIn Review'}</span>
            </>
          )}
        </button>
      </div>

      {showOptionalCurrent && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Current LinkedIn Headline (Optional)
            </label>
            <input
              type="text"
              value={currentHeadline}
              onChange={(e) => setCurrentHeadline(e.target.value)}
              placeholder="Paste what your LinkedIn headline currently says..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Current LinkedIn About Summary (Optional)
            </label>
            <textarea
              value={currentAbout}
              onChange={(e) => setCurrentAbout(e.target.value)}
              rows={2}
              placeholder="Paste your current LinkedIn About text for tailored improvements..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      )}
    </form>
  );

  if (!review) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-400 mx-auto flex items-center justify-center mb-4">
          <Linkedin className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">LinkedIn Profile Review & Strategy</h2>
        <p className="text-slate-400 text-sm max-w-lg mx-auto mb-8">
          Add your LinkedIn ID or profile URL below (and optionally paste your current headline or bio) to get search-optimized headlines, a stronger About section, and recruiter visibility tips.
        </p>
        {linkedinInputCard}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Recruiter Conversion Audit
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Role: {targetRoles[0] || 'Software Engineer'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            LinkedIn Profile Review & Strategy
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {profile?.linkedin && (
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <Linkedin className="w-3.5 h-3.5 text-blue-400" />
              <span>Open Profile</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
          )}
          <button
            onClick={() => handleSubmitReview()}
            disabled={isLoading}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Re-analyze</span>
          </button>
        </div>
      </div>

      {/* LinkedIn ID / URL Input Card */}
      {linkedinInputCard}

      {/* Top Banner: Profile Score & Overview */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-indigo-950/40 border border-blue-900/40 rounded-2xl p-6 shadow-xl mb-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Linkedin className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Profile Attractiveness Rating</h2>
            <p className="text-xs text-slate-400 mt-1">
              Evaluates keyword placement for LinkedIn Recruiter search filters, narrative storytelling, and credibility markers.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-3xl font-black text-white">{review.profileScore}</span>
            <span className="text-slate-400 text-xs block">/ 100</span>
          </div>
          <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
            All-Star Potential
          </div>
        </div>
      </div>

      {/* Section 1: High-Converting Headline Alternatives */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-blue-400" />
            <h2 className="text-base font-bold text-white">
              3 High-Search-Intent Headline Options
            </h2>
          </div>
          <span className="text-xs text-slate-400">Targeting 220-char max</span>
        </div>
        <p className="text-xs text-slate-400 mb-4">
          Your LinkedIn headline is the single most indexed field on LinkedIn search. These options combine your target job title, core tech keywords, and unique value proposition.
        </p>

        <div className="space-y-3">
          {review.headlineAlternatives?.map((headline, idx) => (
            <div
              key={idx}
              className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:border-blue-500/40 transition-all"
            >
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="text-xs sm:text-sm text-slate-200 font-medium leading-snug">
                  {headline}
                </p>
              </div>

              <button
                onClick={() => handleCopyHeadline(headline, idx)}
                className="px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 self-end sm:self-center"
              >
                {copiedHeadline === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedHeadline === idx ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Optimized "About / Summary" Section */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">
              Optimized First-Person "About" Section
            </h2>
          </div>

          <button
            onClick={handleCopyAbout}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-indigo-600/20"
          >
            {copiedAbout ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedAbout ? 'Copied to Clipboard!' : 'Copy Entire About'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-4">
          Written in a warm, authoritative first-person voice with concrete technical pillars and a clear call-to-action for recruiters and collaborators.
        </p>

        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
          {review.optimizedAbout}
        </div>
      </div>

      {/* Section 3: Featured & Checklist Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Featured Section Strategy */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center gap-2 mb-3">
            <Pin className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-white">
              Recommended "Featured" Items
            </h3>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Pin these assets to the top of your LinkedIn profile to give recruiters instant proof of skill:
          </p>

          <ul className="space-y-3">
            {review.featuredRecommendations?.map((rec, i) => (
              <li key={i} className="text-xs text-slate-300 flex items-start gap-2.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                <span className="text-amber-400 font-bold mt-0.5">📌</span>
                <span className="leading-relaxed">{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Recruiter Visibility Tips */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              Recruiter Algorithm Checklist
            </h3>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Maximize your appearance in LinkedIn Recruiter candidate searches:
          </p>

          <ul className="space-y-3">
            {review.profileCompletenessTips?.map((tip, i) => (
              <li key={i} className="text-xs text-slate-300 flex items-start gap-2.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                <span className="leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
