import React, { useState } from 'react';
import { ArrowLeft, Share2, Download, Check, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { CandidateProfile, PortfolioThemeId } from '../types';
import { PortfolioThemeView } from './PortfolioThemes';

interface PublicPortfolioViewProps {
  profile: CandidateProfile;
  theme?: PortfolioThemeId;
  onClose: () => void;
}

export const PublicPortfolioView: React.FC<PublicPortfolioViewProps> = ({
  profile,
  theme = 'obsidian',
  onClose
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    confetti({ particleCount: 30, spread: 60, origin: { y: 0.8 } });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950">
      {/* Floating Studio Control Header */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 px-4 py-2 rounded-full shadow-2xl">
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer mr-2 pr-3 border-r border-slate-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Studio</span>
        </button>

        <span className="text-xs text-slate-400 font-mono hidden sm:inline">
          Live Recruiter View
        </span>

        <button
          onClick={handleCopyLink}
          className="flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all cursor-pointer shadow-sm"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-300" /> : <Share2 className="w-3 h-3" />}
          <span>{copied ? 'Link Copied!' : 'Share Portfolio'}</span>
        </button>
      </div>

      {/* Render the full website view */}
      <PortfolioThemeView profile={profile} theme={theme} />
    </div>
  );
};
