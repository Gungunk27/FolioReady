import React from 'react';
import { 
  Sparkles, 
  FileText, 
  Layout, 
  CheckCircle2, 
  Linkedin, 
  Mic, 
  BookOpen, 
  Globe,
  FileDown,
  LogIn,
  LogOut,
  User as UserIcon,
  Flame,
  Users,
  Compass
} from 'lucide-react';
import { CandidateProfile } from '../types';
import { User } from 'firebase/auth';

interface HeaderProps {
  activeTab: 'intake' | 'portfolio' | 'ats' | 'linkedin' | 'interview' | 'quiz' | 'pdf' | 'community' | 'career-path';
  setActiveTab: (tab: 'intake' | 'portfolio' | 'ats' | 'linkedin' | 'interview' | 'quiz' | 'pdf' | 'community' | 'career-path') => void;
  profile: CandidateProfile | null;
  currentUser: User | null;
  onOpenPublicView: () => void;
  onLoadSample: (sampleId: string) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  profile,
  currentUser,
  onOpenPublicView,
  onLoadSample,
  onSignIn,
  onSignOut
}) => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('intake')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-400 p-[2px] shadow-lg shadow-indigo-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-indigo-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                  FolioReady
                </span>
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  AI Career Studio
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Resume Drop • Portfolio • ATS • PDF Resume • Mock Prep
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-900/60 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('intake')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'intake'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>1. Resume & Roles</span>
            </button>

            <button
              onClick={() => setActiveTab('portfolio')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'portfolio'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Layout className="w-3.5 h-3.5" />
              <span>2. Portfolio</span>
            </button>

            <button
              onClick={() => setActiveTab('pdf')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'pdf'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileDown className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold text-white">3. PDF Resume</span>
            </button>

            <button
              onClick={() => setActiveTab('ats')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'ats'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>4. ATS Score</span>
            </button>

            <button
              onClick={() => setActiveTab('career-path')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'career-path'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-purple-300 hover:text-purple-200 hover:bg-purple-950/40'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-purple-400" />
              <span className="font-semibold">5. AI Career Path</span>
            </button>

            <button
              onClick={() => setActiveTab('linkedin')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'linkedin'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Linkedin className="w-3.5 h-3.5" />
              <span>6. LinkedIn</span>
            </button>

            <button
              onClick={() => setActiveTab('interview')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'interview'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>7. Mock Prep</span>
            </button>

            <button
              onClick={() => setActiveTab('quiz')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'quiz'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>8. Bank</span>
            </button>

            <button
              onClick={() => setActiveTab('community')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'community'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-amber-400 hover:text-amber-300 hover:bg-amber-950/40'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span className="font-semibold text-white">9. Streak & Tribes</span>
            </button>
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Firebase Auth Google Sign In Button */}
            {currentUser ? (
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-xl">
                {currentUser.photoURL ? (
                  <img src={currentUser.photoURL} alt="" className="w-6 h-6 rounded-full" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
                    {currentUser.displayName ? currentUser.displayName[0] : 'U'}
                  </div>
                )}
                <span className="text-xs font-medium text-slate-200 truncate max-w-[90px] sm:max-w-[120px]">
                  {currentUser.displayName?.split(' ')[0] || currentUser.email}
                </span>
                <button
                  onClick={onSignOut}
                  className="text-slate-500 hover:text-red-400 p-0.5 rounded cursor-pointer"
                  title="Sign out of Firebase"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onSignIn}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-medium transition-all cursor-pointer"
                title="Sign in with Google to sync resumes and interview history across devices"
              >
                <LogIn className="w-3.5 h-3.5 text-indigo-400" />
                <span>Google Sign In</span>
              </button>
            )}

            {profile && (
              <button
                onClick={onOpenPublicView}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-medium transition-all cursor-pointer"
                title="View live portfolio site in full browser view"
              >
                <Globe className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Live Site</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Sub-Navigation */}
        <div className="lg:hidden flex items-center gap-1 overflow-x-auto pb-2 scrollbar-none">
          {[
            { id: 'intake', label: '1. Resume', icon: FileText },
            { id: 'portfolio', label: '2. Portfolio', icon: Layout },
            { id: 'pdf', label: '3. PDF Resume', icon: FileDown },
            { id: 'ats', label: '4. ATS Score', icon: CheckCircle2 },
            { id: 'career-path', label: '5. AI Career Path', icon: Compass },
            { id: 'linkedin', label: '6. LinkedIn', icon: Linkedin },
            { id: 'interview', label: '7. Mock Prep', icon: Mic },
            { id: 'quiz', label: '8. Bank', icon: BookOpen },
            { id: 'community', label: '9. Streak & Tribes', icon: Flame },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 rounded-md text-[11px] font-medium shrink-0 ${
                  isActive ? 'bg-indigo-600 text-white' : 'text-slate-400 bg-slate-900/80 border border-slate-800'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
