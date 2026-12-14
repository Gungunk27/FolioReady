import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Users, 
  Trophy, 
  Sparkles, 
  CheckCircle, 
  ArrowRight, 
  MessageSquare, 
  ThumbsUp, 
  Plus, 
  Send, 
  Award, 
  BookOpen, 
  Zap, 
  Calendar,
  Lock,
  Unlock,
  Check,
  Share2,
  ChevronRight,
  Filter
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { 
  CommunityChannel, 
  CommunityPost, 
  DailyCareerChallenge, 
  UserProgressStats 
} from '../types';
import { 
  INITIAL_COMMUNITIES, 
  INITIAL_POSTS, 
  DAILY_CHALLENGES 
} from '../data/communityAndChallenges';
import { User } from 'firebase/auth';

interface CommunityAndChallengesProps {
  targetRoles: string[];
  currentUser: User | null;
  onSignIn: () => void;
}

export const CommunityAndChallenges: React.FC<CommunityAndChallengesProps> = ({
  targetRoles,
  currentUser,
  onSignIn
}) => {
  const [activeTab, setActiveTab] = useState<'challenges' | 'communities' | 'leaderboard'>('challenges');
  
  // Communities state
  const [communities, setCommunities] = useState<CommunityChannel[]>(() => {
    const saved = localStorage.getItem('folioready_communities');
    return saved ? JSON.parse(saved) : INITIAL_COMMUNITIES;
  });
  const [selectedChannelId, setSelectedChannelId] = useState<string>(communities[0].id);

  // Discussions state
  const [posts, setPosts] = useState<CommunityPost[]>(() => {
    const saved = localStorage.getItem('folioready_posts');
    return saved ? JSON.parse(saved) : INITIAL_POSTS;
  });
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [showPostModal, setShowPostModal] = useState(false);

  // Challenges & Streak state
  const [challenges, setChallenges] = useState<DailyCareerChallenge[]>(() => {
    const saved = localStorage.getItem('folioready_challenges');
    return saved ? JSON.parse(saved) : DAILY_CHALLENGES;
  });
  const [selectedChallenge, setSelectedChallenge] = useState<DailyCareerChallenge>(challenges[0]);
  const [userSubmission, setUserSubmission] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Automatically anchor to the community corresponding to targetRoles
  useEffect(() => {
    if (targetRoles.length > 0) {
      const r = targetRoles[0].toLowerCase();
      let matchedId = 'fullstack-cloud';
      if (r.includes('frontend') || r.includes('ui') || r.includes('design')) matchedId = 'frontend-craft';
      else if (r.includes('ai') || r.includes('machine learning') || r.includes('ml')) matchedId = 'ai-ml-guild';
      else if (r.includes('backend') || r.includes('system') || r.includes('database')) matchedId = 'backend-systems';
      else if (r.includes('product') || r.includes('lead') || r.includes('manager')) matchedId = 'career-growth';

      setSelectedChannelId(matchedId);

      // Also pick a matching challenge
      const matchingChallenge = challenges.find(ch => 
        ch.roleCategory.toLowerCase().includes(r.slice(0, 5)) || 
        r.includes(ch.roleCategory.toLowerCase().slice(0, 5))
      );
      if (matchingChallenge) {
        setSelectedChallenge(matchingChallenge);
      }
    }
  }, [targetRoles]);

  // User Stats & Streak
  const [stats, setStats] = useState<UserProgressStats>(() => {
    const saved = localStorage.getItem('folioready_stats');
    if (saved) return JSON.parse(saved);
    return {
      streakCount: 3,
      totalXp: 180,
      level: 2,
      levelTitle: 'Rising Contributor',
      completedChallengeIds: ['ch-1'],
      joinedCommunityIds: ['frontend-craft', 'fullstack-cloud'],
      streakDays: [
        { day: 'Mon', date: 'Oct 28', active: true },
        { day: 'Tue', date: 'Oct 29', active: true },
        { day: 'Wed', date: 'Oct 30', active: true },
        { day: 'Thu', date: 'Oct 31', active: false },
        { day: 'Fri', date: 'Nov 1', active: false },
        { day: 'Sat', date: 'Nov 2', active: false },
        { day: 'Sun', date: 'Nov 3', active: false }
      ]
    };
  });

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('folioready_communities', JSON.stringify(communities));
  }, [communities]);

  useEffect(() => {
    localStorage.setItem('folioready_posts', JSON.stringify(posts));
  }, [posts]);

  useEffect(() => {
    localStorage.setItem('folioready_challenges', JSON.stringify(challenges));
  }, [challenges]);

  useEffect(() => {
    localStorage.setItem('folioready_stats', JSON.stringify(stats));
  }, [stats]);

  // Toggle Join Community
  const handleToggleJoin = (channelId: string) => {
    setCommunities(prev => prev.map(c => {
      if (c.id === channelId) {
        const joined = !c.isJoined;
        return {
          ...c,
          isJoined: joined,
          memberCount: joined ? c.memberCount + 1 : c.memberCount - 1
        };
      }
      return c;
    }));

    setStats(prev => {
      const already = prev.joinedCommunityIds.includes(channelId);
      return {
        ...prev,
        joinedCommunityIds: already 
          ? prev.joinedCommunityIds.filter(id => id !== channelId)
          : [...prev.joinedCommunityIds, channelId]
      };
    });

    confetti({ particleCount: 30, spread: 50, origin: { y: 0.8 } });
  };

  // Toggle Post Like
  const handleToggleLike = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const liked = !p.userHasLiked;
        return {
          ...p,
          userHasLiked: liked,
          likesCount: liked ? p.likesCount + 1 : p.likesCount - 1
        };
      }
      return p;
    }));
  };

  // Submit Post
  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostContent.trim()) return;

    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      channelId: selectedChannelId,
      userId: currentUser?.uid || 'guest-user',
      authorName: currentUser?.displayName || 'Anonymous Developer',
      authorPhoto: currentUser?.photoURL || '',
      title: newPostTitle.trim() || 'Question / Discussion',
      content: newPostContent.trim(),
      likesCount: 1,
      userHasLiked: true,
      categoryTag: 'Discussion',
      createdAt: 'Just now'
    };

    setPosts([newPost, ...posts]);
    setNewPostTitle('');
    setNewPostContent('');
    setShowPostModal(false);
    confetti({ particleCount: 40, spread: 60, origin: { y: 0.7 } });
  };

  // Submit Challenge Solution
  const handleCompleteChallenge = () => {
    if (!userSubmission.trim()) return;
    setIsSubmitting(true);

    setTimeout(() => {
      const updatedChallenges = challenges.map(c => 
        c.id === selectedChallenge.id ? { ...c, isCompleted: true, userSolution: userSubmission } : c
      );
      setChallenges(updatedChallenges);
      setSelectedChallenge(prev => ({ ...prev, isCompleted: true, userSolution: userSubmission }));

      // Update Streak and XP
      setStats(prev => {
        const alreadyDone = prev.completedChallengeIds.includes(selectedChallenge.id);
        const newXp = alreadyDone ? prev.totalXp : prev.totalXp + selectedChallenge.xp;
        const newStreak = alreadyDone ? prev.streakCount : prev.streakCount + 1;
        const newLevel = Math.floor(newXp / 150) + 1;
        const titles = ['Apprentice', 'Practitioner', 'Rising Contributor', 'Senior Craftsman', 'Staff Mentor'];
        
        return {
          ...prev,
          totalXp: newXp,
          streakCount: newStreak,
          level: newLevel,
          levelTitle: titles[Math.min(newLevel - 1, titles.length - 1)],
          completedChallengeIds: alreadyDone ? prev.completedChallengeIds : [...prev.completedChallengeIds, selectedChallenge.id],
          streakDays: prev.streakDays.map((d, i) => i === 3 ? { ...d, active: true } : d)
        };
      });

      setIsSubmitting(false);
      confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 } });
    }, 600);
  };

  const selectedChannel = communities.find(c => c.id === selectedChannelId) || communities[0];
  const channelPosts = posts.filter(p => p.channelId === selectedChannelId);

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6">
      {/* Top Streak & Level HUD Strip */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl mb-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Streak Flame & Rank */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
                <Flame className="w-9 h-9 fill-amber-500 text-amber-400 animate-pulse" />
              </div>
              <span className="absolute -bottom-2 -right-1 bg-amber-500 text-slate-950 font-black text-xs px-2 py-0.5 rounded-full">
                {stats.streakCount}d
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-black text-white">
                  {stats.streakCount} Day Streak!
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                  🔥 Burning Strong
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Level {stats.level} • <span className="text-indigo-300 font-semibold">{stats.levelTitle}</span> ({stats.totalXp} Total Career XP)
              </p>
            </div>
          </div>

          {/* 7-Day Interactive Streak Calendar Dots */}
          <div className="flex items-center gap-2 sm:gap-3 bg-slate-950/80 px-4 py-3 rounded-2xl border border-slate-800">
            {stats.streakDays.map((d, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-mono text-slate-500 uppercase">{d.day}</span>
                <div 
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                    d.active 
                      ? 'bg-gradient-to-tr from-amber-500 to-orange-400 text-slate-950 shadow-md shadow-amber-500/30 scale-105' 
                      : 'bg-slate-900 text-slate-600 border border-slate-800'
                  }`}
                  title={`${d.day}: ${d.active ? 'Streak Maintained!' : 'Pending today'}`}
                >
                  {d.active ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : i + 1}
                </div>
              </div>
            ))}
          </div>

          {/* Tab Navigation Controls */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-2xl border border-slate-800">
            <button
              onClick={() => setActiveTab('challenges')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'challenges'
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>Daily Challenges</span>
            </button>

            <button
              onClick={() => setActiveTab('communities')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'communities'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Career Communities</span>
            </button>

            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'leaderboard'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Leaderboard</span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: DAILY CAREER CHALLENGES */}
      {activeTab === 'challenges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Challenges List (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  Today's Challenge Queue
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  {challenges.filter(c => c.isCompleted).length}/{challenges.length} Done
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-4">
                Complete at least one micro-challenge each day to maintain your streak and unlock verified recruiter badges.
              </p>

              <div className="space-y-2.5">
                {challenges.map((ch) => {
                  const isSelected = selectedChallenge.id === ch.id;
                  return (
                    <div
                      key={ch.id}
                      onClick={() => {
                        setSelectedChallenge(ch);
                        setUserSubmission(ch.userSolution || '');
                      }}
                      className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-indigo-600/10 border-indigo-500 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-slate-200 line-clamp-1">
                          Day {ch.dayNumber}: {ch.title}
                        </span>
                        {ch.isCompleted ? (
                          <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-500/30 shrink-0">
                            <Check className="w-3 h-3" /> Done
                          </span>
                        ) : (
                          <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                            +{ch.xp} XP
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span>{ch.roleCategory}</span>
                        <span>•</span>
                        <span className={`${
                          ch.difficulty === 'Easy' ? 'text-emerald-400' :
                          ch.difficulty === 'Medium' ? 'text-amber-400' : 'text-red-400'
                        }`}>
                          {ch.difficulty}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Challenge Workspace (8 cols) */}
          <div className="lg:col-span-8">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      Day #{selectedChallenge.dayNumber} Challenge
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      Reward: +{selectedChallenge.xp} XP
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-white">
                    {selectedChallenge.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2.5 py-1 rounded-lg border font-semibold ${
                    selectedChallenge.isCompleted 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  }`}>
                    {selectedChallenge.isCompleted ? '✓ Completed' : 'Pending Submission'}
                  </span>
                </div>
              </div>

              {/* Prompt */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 mb-6">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Challenge Exercise:
                </span>
                <div className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
                  {selectedChallenge.prompt}
                </div>
              </div>

              {/* Submission Area */}
              <div className="mb-6">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Your Proposed Solution / Analysis:
                </label>
                <textarea
                  value={userSubmission}
                  onChange={(e) => setUserSubmission(e.target.value)}
                  placeholder="Type your architectural reasoning, code snippet, or STAR response here..."
                  rows={6}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs sm:text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-mono leading-relaxed"
                />

                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-slate-500 font-mono">
                    {userSubmission.trim().split(/\s+/).filter(Boolean).length} words
                  </span>

                  <button
                    onClick={handleCompleteChallenge}
                    disabled={!userSubmission.trim() || isSubmitting}
                    className={`px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      !userSubmission.trim() || isSubmitting
                        ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                        : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-lg shadow-amber-500/25'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Verifying Solution...</span>
                      </>
                    ) : (
                      <>
                        <Flame className="w-4 h-4 fill-current" />
                        <span>Submit & Maintain Streak (+{selectedChallenge.xp} XP)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Unlocked Solution & Takeaway */}
              {selectedChallenge.isCompleted ? (
                <div className="space-y-4 pt-6 border-t border-slate-800 animate-in fade-in duration-300">
                  <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-5">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">
                      <Unlock className="w-4 h-4" />
                      Staff Engineer Reference Solution
                    </div>
                    <div className="text-xs sm:text-sm text-slate-200 font-mono whitespace-pre-wrap leading-relaxed">
                      {selectedChallenge.sampleSolution}
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-indigo-500/20 rounded-xl p-4 text-xs text-indigo-300 flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span><strong>Staff Takeaway:</strong> {selectedChallenge.keyTakeaway}</span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Lock className="w-4 h-4" />
                  <span>Submit your answer above to unlock the Staff Engineer benchmark solution.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: ROLE COMMUNITIES & DISCUSSIONS */}
      {activeTab === 'communities' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Channels Sidebar (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-2">Your Career Tribes</h3>
              <p className="text-xs text-slate-400 mb-4">
                Join role-specific channels to connect with peers, get resume feedback, and review interview experiences.
              </p>

              <div className="space-y-3">
                {communities.map((c) => {
                  const isSelected = selectedChannelId === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedChannelId(c.id)}
                      className={`p-4 rounded-2xl border text-xs cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-slate-950 border-indigo-500 ring-1 ring-indigo-500/50 shadow-lg'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="font-bold text-slate-100 text-sm">{c.name}</h4>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleJoin(c.id);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                            c.isJoined
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                          }`}
                        >
                          {c.isJoined ? 'Joined' : '+ Join'}
                        </button>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 mb-3">
                        {c.description}
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/80">
                        <span className="flex items-center gap-1 font-mono text-cyan-400">
                          <Users className="w-3 h-3" />
                          {c.memberCount.toLocaleString()} members
                        </span>
                        <span className="font-mono text-slate-400">{c.roleCategory}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Community Feed (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Channel Banner */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    #{selectedChannel.roleCategory}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {selectedChannel.memberCount} members
                  </span>
                </div>
                <h2 className="text-xl font-black text-white">{selectedChannel.name}</h2>
                <p className="text-xs text-slate-400 mt-1">{selectedChannel.description}</p>
              </div>

              <button
                onClick={() => setShowPostModal(true)}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>New Discussion</span>
              </button>
            </div>

            {/* Post Creation Modal / Box */}
            {showPostModal && (
              <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 shadow-2xl animate-in fade-in duration-200">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-sm text-white">Create New Discussion Post</h3>
                  <button 
                    onClick={() => setShowPostModal(false)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>

                <form onSubmit={handleCreatePost} className="space-y-3">
                  <div>
                    <input
                      type="text"
                      value={newPostTitle}
                      onChange={(e) => setNewPostTitle(e.target.value)}
                      placeholder="Title: What would you like to ask or share?"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-medium"
                    />
                  </div>

                  <div>
                    <textarea
                      value={newPostContent}
                      onChange={(e) => setNewPostContent(e.target.value)}
                      placeholder="Write your question, interview tips, or request peer resume feedback..."
                      rows={4}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-sans leading-relaxed"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={!newPostContent.trim()}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Post to {selectedChannel.name}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Posts Stream */}
            <div className="space-y-4">
              {channelPosts.map((post) => (
                <div
                  key={post.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl hover:border-slate-700/80 transition-all"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center text-xs font-bold text-white shadow-sm">
                        {post.authorName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{post.authorName}</span>
                          <span className="text-[10px] text-slate-500 font-mono">• {post.createdAt}</span>
                        </div>
                        <span className="text-[10px] font-semibold text-indigo-400 bg-indigo-950/40 px-2 py-0.2 rounded border border-indigo-500/20">
                          {post.categoryTag}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleLike(post.id)}
                      className={`px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        post.userHasLiked
                          ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                          : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      <ThumbsUp className={`w-3.5 h-3.5 ${post.userHasLiked ? 'fill-current' : ''}`} />
                      <span>{post.likesCount}</span>
                    </button>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-white mb-2">
                    {post.title}
                  </h3>

                  <div className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans whitespace-pre-wrap mb-4">
                    {post.content}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500 pt-3 border-t border-slate-800/80">
                    <span className="flex items-center gap-1.5 hover:text-slate-300 cursor-pointer">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Reply</span>
                    </span>
                    <span className="flex items-center gap-1.5 hover:text-slate-300 cursor-pointer">
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share Discussion</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: LEADERBOARD & MILESTONES */}
      {activeTab === 'leaderboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Global Leaderboard (7 cols) */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Community Streak Warriors</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">This Week</span>
            </div>
            <p className="text-xs text-slate-400 mb-6">
              Candidates who completed consecutive daily architectural challenges and mock prep sessions.
            </p>

            <div className="space-y-3">
              {[
                { rank: 1, name: 'Elena Rostova', role: 'Full Stack Engineer', streak: 42, xp: 2450, medal: '🥇' },
                { rank: 2, name: 'Marcus Vance', role: 'AI / ML Engineer', streak: 31, xp: 1890, medal: '🥈' },
                { rank: 3, name: 'Alex Chen', role: 'Staff Backend', streak: 28, xp: 1720, medal: '🥉' },
                { rank: 4, name: 'Sophia Rivera', role: 'Senior Frontend', streak: 19, xp: 1240, medal: '' },
                { rank: 5, name: 'You', role: targetRoles[0] || 'Software Engineer', streak: stats.streakCount, xp: stats.totalXp, medal: '⭐', isYou: true }
              ].map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
                    item.isYou
                      ? 'bg-indigo-950/30 border-indigo-500/50 shadow-md ring-1 ring-indigo-500/30'
                      : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-bold text-sm text-slate-400">
                      {item.medal || `#${item.rank}`}
                    </span>
                    <div>
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span>{item.name}</span>
                        {item.isYou && (
                          <span className="text-[10px] bg-indigo-600 text-white px-1.5 py-0.2 rounded font-semibold">
                            You
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">{item.role}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-bold text-amber-400 flex items-center gap-1 font-mono">
                      <Flame className="w-3.5 h-3.5 fill-current" />
                      {item.streak}d
                    </span>
                    <span className="font-mono text-indigo-300 font-semibold">{item.xp} XP</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Career Milestones (5 cols) */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-bold text-white">Unlockable Badges</h3>
            </div>
            <p className="text-xs text-slate-400 mb-6">
              Milestone accomplishments verified on your live developer portfolio.
            </p>

            <div className="space-y-3">
              {[
                { name: 'First Challenge Solved', desc: 'Completed your first daily architectural problem', unlocked: true, icon: '⚡' },
                { name: '3-Day Streak Initiate', desc: 'Maintained 3 consecutive days of career preparation', unlocked: stats.streakCount >= 3, icon: '🔥' },
                { name: '7-Day Streak Warrior', desc: 'A full week of non-stop technical readiness', unlocked: stats.streakCount >= 7, icon: '⚔️' },
                { name: 'Tribe Builder', desc: 'Joined 2 or more specialized engineering communities', unlocked: stats.joinedCommunityIds.length >= 2, icon: '🌐' },
                { name: 'Discussion Leader', desc: 'Posted an insightful discussion in the community', unlocked: posts.some(p => p.userId === (currentUser?.uid || 'guest-user')), icon: '💡' }
              ].map((badge, i) => (
                <div
                  key={i}
                  className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs transition-all ${
                    badge.unlocked
                      ? 'bg-slate-950 border-emerald-500/30 text-slate-200'
                      : 'bg-slate-950/40 border-slate-800 text-slate-500 opacity-60'
                  }`}
                >
                  <span className="text-2xl">{badge.icon}</span>
                  <div className="flex-1">
                    <div className="font-bold flex items-center gap-2">
                      <span className={badge.unlocked ? 'text-white' : 'text-slate-400'}>{badge.name}</span>
                      {badge.unlocked && <span className="text-[10px] text-emerald-400 bg-emerald-950/40 px-1.5 py-0.2 rounded font-semibold">Unlocked</span>}
                    </div>
                    <p className="text-[11px] opacity-75">{badge.desc}</p>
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
