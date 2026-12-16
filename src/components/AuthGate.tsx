import React, { useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Database,
  FileText,
  Target,
  Compass,
  Mic,
  Flame,
  LogIn,
  AlertCircle,
} from 'lucide-react';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onSignIn }) => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await onSignIn();
    } catch (err: any) {
      const msg = err?.message || 'Unable to complete Google sign-in.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completing authentication. Please try again.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Browser blocked the sign-in popup. Please allow popups for this site and retry.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/70">
        {/* Left: Workspace Overview */}
        <div className="lg:col-span-7 p-8 sm:p-10 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="font-extrabold text-xl tracking-tight text-white">
                FolioReady
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight mb-3">
              Your Private AI Career & Portfolio Workspace
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed mb-8">
              Sign in with Google to unlock your career studio. All your resumes, ATS score audits, custom career roadmaps, interview history, and daily challenge streaks are saved securely in your private cloud workspace.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-3">
                <FileText className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">Portfolio & PDF Builder</div>
                  <div className="text-slate-400 mt-0.5">Live site hosting & editable PDF templates</div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-3">
                <Target className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">ATS Score & LinkedIn Audit</div>
                  <div className="text-slate-400 mt-0.5">Real keyword matching & XYZ rewrites</div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-3">
                <Compass className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">Career Path & Role Finder</div>
                  <div className="text-slate-400 mt-0.5">Discover fields, salary ranges & skill gaps</div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-3">
                <Mic className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">Mock Prep, Bank & Streaks</div>
                  <div className="text-slate-400 mt-0.5">Voice interviews, Prep Bank & daily tribes</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-400">
            <Database className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-slate-200">How your data is stored:</strong> Every profile update, saved PDF resume, daily streak, and mock interview evaluation is stored in your isolated Firebase Cloud Firestore record tied strictly to your verified Google account.
            </span>
          </div>
        </div>

        {/* Right: Sign In Card */}
        <div className="lg:col-span-5 p-8 sm:p-10 bg-slate-950/80 flex flex-col justify-center">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-5">
            <ShieldCheck className="w-6 h-6" />
          </div>

          <h2 className="text-xl font-bold text-white mb-2">Sign in to get started</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            Authenticate once with Google so your workspace syncs reliably across tabs and sessions.
          </p>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            onClick={handleGoogleSignIn}
            disabled={isSigningIn}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60"
          >
            {isSigningIn ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-400 border-t-slate-900 rounded-full animate-spin" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4 text-indigo-600" />
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <div className="mt-6 space-y-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Syncs daily challenge streaks & tribe memberships</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Private owner-only Firestore rules enforcement</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
