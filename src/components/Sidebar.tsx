import React, { useState } from 'react';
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
  LogOut,
  Flame,
  Compass,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { AppTabId, CandidateProfile } from '../types';
import { User } from 'firebase/auth';

interface SidebarShellProps {
  activeTab: AppTabId;
  setActiveTab: (tab: AppTabId) => void;
  profile: CandidateProfile | null;
  targetRoles: string[];
  currentUser: User;
  onOpenPublicView: () => void;
  onSignOut: () => void;
  isSyncingCloud?: boolean;
  children: React.ReactNode;
}

interface NavItem {
  id: AppTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Workspace' | 'Optimization' | 'Preparation';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'intake', label: 'Resume & Roles', icon: FileText, group: 'Workspace' },
  { id: 'portfolio', label: 'Portfolio Studio', icon: Layout, group: 'Workspace' },
  { id: 'pdf', label: 'PDF Resume', icon: FileDown, group: 'Workspace' },
  { id: 'ats', label: 'ATS Score', icon: CheckCircle2, group: 'Optimization' },
  { id: 'career-path', label: 'AI Career Path', icon: Compass, group: 'Optimization' },
  { id: 'linkedin', label: 'LinkedIn Review', icon: Linkedin, group: 'Optimization' },
  { id: 'interview', label: 'Mock Prep', icon: Mic, group: 'Preparation' },
  { id: 'quiz', label: 'Prep Bank', icon: BookOpen, group: 'Preparation' },
  { id: 'community', label: 'Streak & Tribes', icon: Flame, group: 'Preparation' },
];

export const SidebarShell: React.FC<SidebarShellProps> = ({
  activeTab,
  setActiveTab,
  profile,
  targetRoles,
  currentUser,
  onOpenPublicView,
  onSignOut,
  isSyncingCloud = false,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentItem = NAV_ITEMS.find((i) => i.id === activeTab) || NAV_ITEMS[0];
  const groups: Array<'Workspace' | 'Optimization' | 'Preparation'> = ['Workspace', 'Optimization', 'Preparation'];

  const handleSelectTab = (tab: AppTabId) => {
    setActiveTab(tab);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-950 border-r border-slate-800/90 w-64">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80 shrink-0">
        <button
          onClick={() => handleSelectTab('intake')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-white block leading-none">
              FolioReady
            </span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              Career Studio
            </span>
          </div>
        </button>

        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {groups.map((group) => (
          <div key={group}>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {group}
            </div>
            <div className="space-y-1">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Account & Logout Footer */}
      <div className="p-3 border-t border-slate-800/80 space-y-2.5 shrink-0">
        {profile && (
          <button
            onClick={() => {
              setMobileOpen(false);
              onOpenPublicView();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Portfolio Site</span>
          </button>
        )}

        <div className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-900/90 border border-slate-800">
          {currentUser.photoURL ? (
            <img
              src={currentUser.photoURL}
              alt={currentUser.displayName || 'User'}
              className="w-8 h-8 rounded-full shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">
              {currentUser.displayName || 'Signed In User'}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {currentUser.email}
            </div>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-red-950/50 text-slate-300 hover:text-red-300 border border-slate-800 hover:border-red-500/30 text-xs font-semibold transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block sticky top-0 h-screen shrink-0">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{renderSidebarContent()}</div>
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Slim Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline">FolioReady</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600 hidden sm:inline shrink-0" />
              <span className="font-bold text-white truncate">{currentItem.label}</span>
              {targetRoles.length > 0 && (
                <span className="hidden md:inline-block text-xs text-slate-400 truncate border-l border-slate-800 pl-2.5 ml-1">
                  Target: {targetRoles[0]}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isSyncingCloud && (
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Saving workspace...
              </span>
            )}

            {profile && (
              <button
                onClick={onOpenPublicView}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Open your Portfolio Site in full view"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Portfolio Site</span>
              </button>
            )}

            <button
              onClick={onSignOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-red-950/40 text-slate-300 hover:text-red-300 border border-slate-800 hover:border-red-500/30 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Viewport */}
        <main className="flex-1 pb-16 min-w-0">{children}</main>
      </div>
    </div>
  );
};
