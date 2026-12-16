import React, { useState, useEffect, useMemo } from 'react';
import {
  Flame,
  Users,
  Trophy,
  Sparkles,
  MessageSquare,
  ThumbsUp,
  Plus,
  Send,
  Award,
  Zap,
  Lock,
  Unlock,
  Check,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import {
  CommunityChannel,
  CommunityPost,
  DailyCareerChallenge,
  UserProgressStats,
} from '../types';
import {
  INITIAL_COMMUNITIES,
  INITIAL_POSTS,
  DAILY_CHALLENGES,
} from '../data/communityAndChallenges';
import { User } from 'firebase/auth';
import {
  loadProgressFromCloud,
  saveProgressToCloud,
  loadChannelPostsFromCloud,
  createChannelPostInCloud,
  toggleChannelPostLikeInCloud,
} from '../lib/firebase';

interface CommunityAndChallengesProps {
  targetRoles: string[];
  currentUser: User;
}

// Local calendar YYYY-MM-DD helpers
function toLocalDateStr(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToDateStr(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + offsetDays);
  return toLocalDateStr(dt);
}

function getShortDayName(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

type ChallengeCalendarStatus = 'completed' | 'today' | 'missed' | 'upcoming';

export const CommunityAndChallenges: React.FC<CommunityAndChallengesProps> = ({
  targetRoles,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'challenges' | 'communities' | 'leaderboard'>('challenges');

  const todayStr = useMemo(() => toLocalDateStr(new Date()), []);
  const yesterdayStr = useMemo(() => addDaysToDateStr(todayStr, -1), [todayStr]);

  // Communities state (strictly NOT auto-joined)
  const [communities, setCommunities] = useState<CommunityChannel[]>(() =>
    INITIAL_COMMUNITIES.map((c) => ({ ...c, isJoined: false }))
  );
  const [selectedChannelId, setSelectedChannelId] = useState<string>(INITIAL_COMMUNITIES[0].id);

  // User progress state synced from Firestore
  const [stats, setStats] = useState<UserProgressStats>({
    streakCount: 0,
    totalXp: 0,
    level: 1,
    levelTitle: 'Apprentice',
    streakStartDate: todayStr,
    lastCompletedDate: '',
    completedChallengeIds: [],
    completedEntries: {},
    joinedCommunityIds: [],
  });
  const [isLoadedFromCloud, setIsLoadedFromCloud] = useState(false);

  // Discussions state
  const [cloudPosts, setCloudPosts] = useState<CommunityPost[]>([]);
  const [replyingPostId, setReplyingPostId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [localReplies, setLocalReplies] = useState<Record<string, Array<{ author: string; text: string; createdAt: string }>>>({});
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [showPostModal, setShowPostModal] = useState(false);

  // Challenge selection & submission
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(DAILY_CHALLENGES[0].id);
  const [userSubmission, setUserSubmission] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load user progress from Firestore on sign-in
  useEffect(() => {
    let cancelled = false;
    async function loadProgress() {
      try {
        const remote = await loadProgressFromCloud(currentUser.uid);
        if (cancelled) return;

        if (remote) {
          const anchor = remote.streakStartDate || todayStr;
          const activeStreak =
            remote.lastCompletedDate === todayStr || remote.lastCompletedDate === yesterdayStr
              ? remote.streakCount || 0
              : 0;

          const joinedIds = Array.isArray(remote.joinedCommunityIds) ? remote.joinedCommunityIds : [];
          setStats({
            streakCount: activeStreak,
            totalXp: remote.totalXp || 0,
            level: remote.level || 1,
            levelTitle: remote.levelTitle || 'Apprentice',
            streakStartDate: anchor,
            lastCompletedDate: remote.lastCompletedDate || '',
            completedChallengeIds: remote.completedChallengeIds || [],
            completedEntries: remote.completedEntries || {},
            joinedCommunityIds: joinedIds,
          });
          setCommunities(
            INITIAL_COMMUNITIES.map((c) => ({
              ...c,
              isJoined: joinedIds.includes(c.id),
              memberCount: joinedIds.includes(c.id) ? c.memberCount + 1 : c.memberCount,
            }))
          );
        } else {
          // Initialize brand-new progress doc anchored to todayStr (Day 1 = today)
          const initialProgress: UserProgressStats = {
            streakCount: 0,
            totalXp: 0,
            level: 1,
            levelTitle: 'Apprentice',
            streakStartDate: todayStr,
            lastCompletedDate: '',
            completedChallengeIds: [],
            completedEntries: {},
            joinedCommunityIds: [],
          };
          setStats(initialProgress);
          await saveProgressToCloud(currentUser.uid, initialProgress);
        }
      } catch (err) {
        console.error('Error loading progress:', err);
      } finally {
        if (!cancelled) setIsLoadedFromCloud(true);
      }
    }
    loadProgress();
    return () => {
      cancelled = true;
    };
  }, [currentUser.uid, todayStr, yesterdayStr]);

  // Anchor default community channel to targetRoles (without auto-joining!)
  useEffect(() => {
    if (targetRoles.length > 0) {
      const r = targetRoles[0].toLowerCase();
      let matchedId = 'fullstack-cloud';
      if (r.includes('frontend') || r.includes('ui') || r.includes('design')) matchedId = 'frontend-craft';
      else if (r.includes('ai') || r.includes('machine learning') || r.includes('ml')) matchedId = 'ai-ml-guild';
      else if (r.includes('backend') || r.includes('system') || r.includes('database')) matchedId = 'backend-systems';
      else if (r.includes('product') || r.includes('lead') || r.includes('manager')) matchedId = 'career-growth';
      setSelectedChannelId(matchedId);
    }
  }, [targetRoles]);

  // Compute strict daily calendar gating for each challenge
  const challengeSchedules = useMemo(() => {
    const anchor = stats.streakStartDate || todayStr;
    const completedEntries = stats.completedEntries || {};

    return DAILY_CHALLENGES.map((ch) => {
      const scheduledDate = addDaysToDateStr(anchor, ch.dayNumber - 1);
      const entry = completedEntries[ch.id];
      const isCompleted = Boolean(entry) || stats.completedChallengeIds.includes(ch.id);

      let status: ChallengeCalendarStatus;
      if (isCompleted) {
        status = 'completed';
      } else if (scheduledDate === todayStr) {
        status = 'today';
      } else if (scheduledDate < todayStr) {
        status = 'missed';
      } else {
        status = 'upcoming';
      }

      return {
        ...ch,
        scheduledDate,
        status,
        isCompleted,
        userSolution: entry?.solution || '',
      };
    });
  }, [stats.streakStartDate, stats.completedEntries, stats.completedChallengeIds, todayStr]);

  // Auto-select today's active challenge on initial load
  useEffect(() => {
    const todays = challengeSchedules.find((c) => c.status === 'today');
    if (todays) {
      setSelectedChallengeId(todays.id);
      setUserSubmission(todays.userSolution || '');
    }
  }, [isLoadedFromCloud]);

  const activeChallenge =
    challengeSchedules.find((c) => c.id === selectedChallengeId) || challengeSchedules[0];

  // Build 7-day rolling calendar strip starting from streakStartDate
  const calendarDays = useMemo(() => {
    const anchor = stats.streakStartDate || todayStr;
    const completedDatesSet = new Set(
      Object.values(stats.completedEntries || {}).map((e) => e.date)
    );
    return Array.from({ length: 7 }).map((_, idx) => {
      const dateStr = addDaysToDateStr(anchor, idx);
      const done = completedDatesSet.has(dateStr);
      const isToday = dateStr === todayStr;
      const isMissed = dateStr < todayStr && !done;
      return {
        dayNum: idx + 1,
        dayName: getShortDayName(dateStr),
        dateStr,
        done,
        isToday,
        isMissed,
      };
    });
  }, [stats.streakStartDate, stats.completedEntries, todayStr]);

  // Fetch posts for joined channel only
  const selectedChannel = communities.find((c) => c.id === selectedChannelId) || communities[0];
  const isSelectedChannelJoined = stats.joinedCommunityIds.includes(selectedChannel.id);

  useEffect(() => {
    let cancelled = false;
    async function loadJoinedPosts() {
      if (!isSelectedChannelJoined || !isLoadedFromCloud) {
        setCloudPosts([]);
        return;
      }
      try {
        const fetched = await loadChannelPostsFromCloud(selectedChannelId);
        if (!cancelled) {
          setCloudPosts(
            fetched.map((p) => ({
              ...p,
              userHasLiked: Array.isArray(p.likedBy) ? p.likedBy.includes(currentUser.uid) : false,
            }))
          );
        }
      } catch (err) {
        console.error('Error loading channel posts:', err);
      }
    }
    loadJoinedPosts();
    return () => {
      cancelled = true;
    };
  }, [selectedChannelId, isSelectedChannelJoined, isLoadedFromCloud, currentUser.uid]);

  // Toggle Join Community & persist in Firestore BEFORE reading/posting
  const handleToggleJoin = async (channelId: string) => {
    const alreadyJoined = stats.joinedCommunityIds.includes(channelId);
    const updatedJoined = alreadyJoined
      ? stats.joinedCommunityIds.filter((id) => id !== channelId)
      : [...stats.joinedCommunityIds, channelId];

    const updatedStats: UserProgressStats = {
      ...stats,
      joinedCommunityIds: updatedJoined,
    };

    setStats(updatedStats);
    setCommunities((prev) =>
      prev.map((c) =>
        c.id === channelId
          ? {
              ...c,
              isJoined: !alreadyJoined,
              memberCount: !alreadyJoined ? c.memberCount + 1 : Math.max(0, c.memberCount - 1),
            }
          : c
      )
    );

    await saveProgressToCloud(currentUser.uid, updatedStats);
  };

  // Submit Present-Day Challenge (Strictly blocks missed or future challenges)
  const handleCompleteChallenge = async () => {
    if (!userSubmission.trim() || activeChallenge.status !== 'today') return;
    setIsSubmitting(true);

    try {
      const consecutive = stats.lastCompletedDate === yesterdayStr;
      const newStreak = stats.lastCompletedDate === todayStr
        ? stats.streakCount
        : consecutive
        ? stats.streakCount + 1
        : 1;

      const newXp = stats.totalXp + activeChallenge.xp;
      const newLevel = Math.floor(newXp / 150) + 1;
      const titles = ['Apprentice', 'Practitioner', 'Rising Contributor', 'Senior Craftsman', 'Staff Mentor'];

      const updatedEntries = {
        ...(stats.completedEntries || {}),
        [activeChallenge.id]: {
          challengeId: activeChallenge.id,
          dayNumber: activeChallenge.dayNumber,
          date: todayStr,
          solution: userSubmission.trim(),
          xp: activeChallenge.xp,
          completedAt: new Date().toISOString(),
        },
      };

      const updatedStats: UserProgressStats = {
        ...stats,
        totalXp: newXp,
        streakCount: newStreak,
        level: newLevel,
        levelTitle: titles[Math.min(newLevel - 1, titles.length - 1)],
        lastCompletedDate: todayStr,
        completedChallengeIds: Array.from(new Set([...stats.completedChallengeIds, activeChallenge.id])),
        completedEntries: updatedEntries,
      };

      setStats(updatedStats);
      await saveProgressToCloud(currentUser.uid, updatedStats);
    } catch (err) {
      console.error('Error saving challenge completion:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Create Post (Strictly gated to joined communities)
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostContent.trim() || !isSelectedChannelJoined) return;

    setIsPosting(true);
    try {
      const postId = `post-${Date.now()}`;
      const newPost: CommunityPost = {
        id: postId,
        channelId: selectedChannelId,
        userId: currentUser.uid,
        authorName: currentUser.displayName || currentUser.email?.split('@')[0] || 'Member',
        authorPhoto: currentUser.photoURL || '',
        title: newPostTitle.trim() || 'Career Discussion',
        content: newPostContent.trim(),
        likesCount: 0,
        likedBy: [],
        userHasLiked: false,
        categoryTag: 'Discussion',
        createdAt: new Date().toISOString(),
      };

      await createChannelPostInCloud(selectedChannelId, postId, newPost);
      setCloudPosts((prev) => [newPost, ...prev]);
      setNewPostTitle('');
      setNewPostContent('');
      setShowPostModal(false);
    } catch (err) {
      console.error('Error creating community post:', err);
    } finally {
      setIsPosting(false);
    }
  };

  const handleToggleLike = async (post: CommunityPost) => {
    if (!isSelectedChannelJoined) return;
    const currentlyLiked = Boolean(post.userHasLiked);
    const nextCount = currentlyLiked ? Math.max(0, post.likesCount - 1) : post.likesCount + 1;

    setCloudPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              userHasLiked: !currentlyLiked,
              likesCount: nextCount,
            }
          : p
      )
    );

    if (!post.id.startsWith('seed-')) {
      try {
        await toggleChannelPostLikeInCloud(
          selectedChannelId,
          post.id,
          currentUser.uid,
          currentlyLiked,
          nextCount
        );
      } catch (err) {
        console.error('Error toggling like:', err);
      }
    }
  };

  const handleAddReply = (postId: string) => {
    if (!replyText.trim() || !isSelectedChannelJoined) return;
    setLocalReplies((prev) => ({
      ...prev,
      [postId]: [
        ...(prev[postId] || []),
        {
          author: currentUser.displayName || 'You',
          text: replyText.trim(),
          createdAt: 'Just now',
        },
      ],
    }));
    setReplyText('');
    setReplyingPostId(null);
  };

  // Combined joined channel feed (cloud posts + curated starter posts for context once joined)
  const joinedChannelPosts = useMemo(() => {
    if (!isSelectedChannelJoined) return [];
    const starter = INITIAL_POSTS.filter((p) => p.channelId === selectedChannelId).map((p) => ({
      ...p,
      id: `seed-${p.id}`,
    }));
    return [...cloudPosts, ...starter];
  }, [isSelectedChannelJoined, cloudPosts, selectedChannelId]);

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Top Streak & Sub-Navigation Strip */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Flame className="w-7 h-7 fill-amber-500 text-amber-400" />
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xl sm:text-2xl font-black font-mono tabular-nums text-white">
                {stats.streakCount} Day Streak
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-md bg-slate-950 text-amber-300 font-semibold border border-slate-800">
                Level {stats.level} • {stats.levelTitle}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
              {stats.totalXp} Total Career XP • Today: {todayStr}
            </p>
          </div>
        </div>

        {/* 7-Day Real Calendar Strip */}
        <div className="flex items-center gap-2 bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800">
          {calendarDays.map((d) => (
            <div key={d.dayNum} className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase">{d.dayName}</span>
              <div
                title={`Day ${d.dayNum} (${d.dateStr}): ${
                  d.done ? 'Completed' : d.isToday ? 'Active Today' : d.isMissed ? 'Missed' : 'Upcoming'
                }`}
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold font-mono tabular-nums border ${
                  d.done
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : d.isToday
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400'
                    : d.isMissed
                    ? 'bg-red-950/40 text-red-400 border-red-500/30'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}
              >
                {d.done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : `D${d.dayNum}`}
              </div>
            </div>
          ))}
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('challenges')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'challenges' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Daily Challenges</span>
          </button>

          <button
            onClick={() => setActiveTab('communities')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'communities' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Career Communities</span>
          </button>

          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'leaderboard' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Leaderboard</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: DAILY CHALLENGES (STRICT PRESENT-DAY GATING) */}
      {activeTab === 'challenges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Challenge Schedule Sidebar */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Daily Challenge Schedule</span>
              </h3>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {challengeSchedules.filter((c) => c.isCompleted).length}/{challengeSchedules.length}
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Only the <strong className="text-slate-200">present day</strong> challenge can be completed. Next day's challenge unlocks tomorrow, and missed previous days cannot be completed retroactively.
            </p>

            <div className="space-y-2.5">
              {challengeSchedules.map((ch) => {
                const isSelected = activeChallenge.id === ch.id;
                return (
                  <div
                    key={ch.id}
                    onClick={() => {
                      setSelectedChallengeId(ch.id);
                      setUserSubmission(ch.userSolution || '');
                    }}
                    className={`p-3.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-600/10 border-indigo-500 text-white'
                        : ch.status === 'missed' || ch.status === 'upcoming'
                        ? 'bg-slate-950/40 border-slate-800/80 text-slate-500 hover:border-slate-700'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-slate-200 truncate">
                        Day {ch.dayNumber}: {ch.title}
                      </span>

                      {ch.status === 'completed' && (
                        <span className="text-[11px] text-emerald-400 font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30 shrink-0">
                          Done
                        </span>
                      )}
                      {ch.status === 'today' && (
                        <span className="text-[11px] text-amber-300 font-bold bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30 shrink-0">
                          Today • +{ch.xp} XP
                        </span>
                      )}
                      {ch.status === 'missed' && (
                        <span className="text-[11px] text-red-400 font-semibold bg-red-950/40 px-2 py-0.5 rounded border border-red-500/30 shrink-0 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Missed
                        </span>
                      )}
                      {ch.status === 'upcoming' && (
                        <span className="text-[11px] text-slate-400 font-mono bg-slate-900 px-2 py-0.5 rounded border border-slate-800 shrink-0 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          {ch.scheduledDate}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{ch.roleCategory} • {ch.difficulty}</span>
                      <span className="font-mono tabular-nums">{ch.scheduledDate}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Challenge Workspace */}
          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1 text-xs">
                  <span className="font-mono text-amber-400 font-semibold">
                    Day {activeChallenge.dayNumber} ({activeChallenge.scheduledDate})
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="font-mono text-slate-400">+{activeChallenge.xp} XP</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  {activeChallenge.title}
                </h2>
              </div>

              <div>
                <span
                  className={`text-xs px-2.5 py-1 rounded-md border font-semibold ${
                    activeChallenge.status === 'completed'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : activeChallenge.status === 'today'
                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                      : activeChallenge.status === 'missed'
                      ? 'bg-red-500/10 text-red-400 border-red-500/30'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  {activeChallenge.status === 'completed'
                    ? 'Completed'
                    : activeChallenge.status === 'today'
                    ? 'Active Today'
                    : activeChallenge.status === 'missed'
                    ? 'Missed — Locked'
                    : `Unlocks ${activeChallenge.scheduledDate}`}
                </span>
              </div>
            </div>

            {/* Strictly Locked Notice for Missed or Future Days */}
            {(activeChallenge.status === 'missed' || activeChallenge.status === 'upcoming') ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-8 text-center space-y-3">
                <div
                  className={`w-12 h-12 rounded-xl mx-auto flex items-center justify-center ${
                    activeChallenge.status === 'missed'
                      ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  <Lock className="w-6 h-6" />
                </div>

                <h3 className="text-base font-bold text-white">
                  {activeChallenge.status === 'missed'
                    ? 'Previous Day Challenge Missed'
                    : `Challenge Unlocks on ${activeChallenge.scheduledDate}`}
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  {activeChallenge.status === 'missed'
                    ? 'Daily streak challenges only allow submissions on their scheduled calendar day. Focus on today’s active challenge to restart or keep your streak alive.'
                    : 'To keep daily streaks authentic, future challenges remain locked until their calendar date arrives.'}
                </p>

                {challengeSchedules.some((c) => c.status === 'today') && (
                  <button
                    onClick={() => {
                      const todays = challengeSchedules.find((c) => c.status === 'today');
                      if (todays) {
                        setSelectedChallengeId(todays.id);
                        setUserSubmission('');
                      }
                    }}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Go to Today’s Challenge
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Challenge Exercise
                  </span>
                  <div className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {activeChallenge.prompt}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Your Solution
                  </label>
                  <textarea
                    value={userSubmission}
                    onChange={(e) => setUserSubmission(e.target.value)}
                    disabled={activeChallenge.isCompleted}
                    placeholder="Write your architectural reasoning, code snippet, or STAR response..."
                    rows={6}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-4 text-xs sm:text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 font-mono leading-relaxed disabled:opacity-80"
                  />

                  {!activeChallenge.isCompleted && (
                    <div className="flex justify-between items-center mt-3">
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        {userSubmission.trim().split(/\s+/).filter(Boolean).length} words
                      </span>

                      <button
                        onClick={handleCompleteChallenge}
                        disabled={!userSubmission.trim() || isSubmitting}
                        className={`px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors ${
                          !userSubmission.trim() || isSubmitting
                            ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        }`}
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                            <span>Saving Streak...</span>
                          </>
                        ) : (
                          <>
                            <Flame className="w-4 h-4 fill-current" />
                            <span>Complete Today’s Challenge (+{activeChallenge.xp} XP)</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {activeChallenge.isCompleted ? (
                  <div className="space-y-4 pt-5 border-t border-slate-800">
                    <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">
                        <Unlock className="w-4 h-4" />
                        <span>Reference Solution Unlocked</span>
                      </div>
                      <div className="text-xs sm:text-sm text-slate-200 font-mono whitespace-pre-wrap leading-relaxed">
                        {activeChallenge.sampleSolution}
                      </div>
                    </div>

                    <div className="bg-slate-950 border border-indigo-500/20 rounded-lg p-4 text-xs text-indigo-300 flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>Takeaway: </strong>
                        {activeChallenge.keyTakeaway}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-lg bg-slate-950/40 border border-slate-800 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <Lock className="w-4 h-4" />
                    <span>Submit today’s solution above to unlock the benchmark solution and maintain your streak.</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: JOIN-GATED CAREER COMMUNITIES */}
      {activeTab === 'communities' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Channels List */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white mb-1">Career Tribes</h3>
              <p className="text-xs text-slate-400">
                Join a role channel to unlock peer discussions, post questions, and share interview tips.
              </p>
            </div>

            <div className="space-y-3">
              {communities.map((c) => {
                const isSelected = selectedChannelId === c.id;
                const joined = stats.joinedCommunityIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedChannelId(c.id)}
                    className={`p-4 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-slate-950 border-indigo-500'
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
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                          joined
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-red-950/50 hover:text-red-300 hover:border-red-500/30'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        }`}
                      >
                        {joined ? 'Joined' : 'Join'}
                      </button>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 mb-3">{c.description}</p>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/80">
                      <span className="flex items-center gap-1 font-mono tabular-nums text-cyan-400">
                        <Users className="w-3 h-3" />
                        <span>{c.memberCount.toLocaleString()} members</span>
                      </span>
                      <span>{c.roleCategory}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Community Discussions (Strictly Gated Until Joined) */}
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1 text-xs">
                  <span className="font-semibold text-indigo-400">#{selectedChannel.roleCategory}</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-400 font-mono tabular-nums">
                    {selectedChannel.memberCount.toLocaleString()} members
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-white">{selectedChannel.name}</h2>
                <p className="text-xs text-slate-400 mt-1">{selectedChannel.description}</p>
              </div>

              {isSelectedChannelJoined ? (
                <button
                  onClick={() => setShowPostModal(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Discussion</span>
                </button>
              ) : (
                <button
                  onClick={() => handleToggleJoin(selectedChannel.id)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Users className="w-4 h-4" />
                  <span>Join Community</span>
                </button>
              )}
            </div>

            {!isSelectedChannelJoined ? (
              /* Membership Gate Screen */
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mx-auto flex items-center justify-center">
                  <Lock className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-white">
                  Join {selectedChannel.name} to Access Discussions
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  Discussions, peer resume threads, and reply feeds are members-only. Click below to join this tribe and unlock live conversations.
                </p>

                <div className="flex flex-wrap justify-center gap-1.5 py-2">
                  {selectedChannel.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <button
                  onClick={() => handleToggleJoin(selectedChannel.id)}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Join Community & Unlock Feed</span>
                </button>
              </div>
            ) : (
              <>
                {showPostModal && (
                  <div className="bg-slate-900 border border-indigo-500/40 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-white">Start Discussion in {selectedChannel.name}</h3>
                      <button
                        onClick={() => setShowPostModal(false)}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <form onSubmit={handleCreatePost} className="space-y-3">
                      <input
                        type="text"
                        value={newPostTitle}
                        onChange={(e) => setNewPostTitle(e.target.value)}
                        placeholder="Title: Question, resume audit request, or interview insight..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                      />
                      <textarea
                        value={newPostContent}
                        onChange={(e) => setNewPostContent(e.target.value)}
                        placeholder="Share details with fellow tribe members..."
                        rows={4}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={!newPostContent.trim() || isPosting}
                          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isPosting ? 'Posting...' : 'Publish Discussion'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="space-y-4">
                  {joinedChannelPosts.map((post) => (
                    <div
                      key={post.id}
                      className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                            {post.authorName
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{post.authorName}</span>
                              <span className="text-[11px] text-slate-500 font-mono">
                                {post.createdAt.includes('T')
                                  ? new Date(post.createdAt).toLocaleDateString()
                                  : post.createdAt}
                              </span>
                            </div>
                            <span className="text-[11px] font-medium text-indigo-400">
                              {post.categoryTag}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleToggleLike(post)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border cursor-pointer ${
                            post.userHasLiked
                              ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
                              : 'bg-slate-950 text-slate-400 hover:text-white border-slate-800'
                          }`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${post.userHasLiked ? 'fill-current' : ''}`} />
                          <span className="font-mono tabular-nums">{post.likesCount}</span>
                        </button>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-white">{post.title}</h3>
                      <div className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {post.content}
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 space-y-3">
                        <button
                          type="button"
                          onClick={() => setReplyingPostId(replyingPostId === post.id ? null : post.id)}
                          className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Reply ({(localReplies[post.id] || []).length})</span>
                        </button>

                        {(localReplies[post.id] || []).map((rep, rIdx) => (
                          <div
                            key={rIdx}
                            className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between text-slate-400">
                              <span className="font-semibold text-slate-200">{rep.author}</span>
                              <span className="font-mono text-[11px]">{rep.createdAt}</span>
                            </div>
                            <p className="text-slate-300">{rep.text}</p>
                          </div>
                        ))}

                        {replyingPostId === post.id && (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Write a helpful reply..."
                              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddReply(post.id)}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                            >
                              Send
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* VIEW 3: LEADERBOARD & BADGES */}
      {activeTab === 'leaderboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Streak Standings</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">Active Cycle</span>
            </div>
            <p className="text-xs text-slate-400 mb-5">
              Compare your daily preparation streak against active role benchmarks.
            </p>

            <div className="space-y-2.5">
              {[
                { rank: 1, name: 'Elena Rostova', role: 'Full Stack Engineer', streak: 14, xp: 980 },
                { rank: 2, name: 'Marcus Vance', role: 'AI / ML Engineer', streak: 11, xp: 790 },
                { rank: 3, name: 'Alex Chen', role: 'Backend Engineer', streak: 7, xp: 520 },
                {
                  rank: 4,
                  name: currentUser.displayName || 'You',
                  role: targetRoles[0] || 'Software Engineer',
                  streak: stats.streakCount,
                  xp: stats.totalXp,
                  isYou: true,
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-lg border flex items-center justify-between text-xs ${
                    item.isYou
                      ? 'bg-indigo-950/30 border-indigo-500/50'
                      : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-mono font-bold text-slate-400">
                      #{item.rank}
                    </span>
                    <div>
                      <div className="font-bold text-white">{item.name}</div>
                      <span className="text-[11px] text-slate-400">{item.role}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 font-mono tabular-nums">
                    <span className="font-bold text-amber-400 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 fill-current" />
                      {item.streak}d
                    </span>
                    <span className="text-indigo-300 font-semibold">{item.xp} XP</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-bold text-white">Career Milestones</h3>
            </div>
            <p className="text-xs text-slate-400 mb-5">
              Earned automatically from verified daily challenges and tribe participation.
            </p>

            <div className="space-y-3">
              {[
                {
                  name: 'First Daily Challenge',
                  desc: 'Completed a scheduled daily challenge on its active day',
                  unlocked: stats.completedChallengeIds.length >= 1,
                },
                {
                  name: '3-Day Streak',
                  desc: 'Completed 3 consecutive daily challenges without missing a day',
                  unlocked: stats.streakCount >= 3,
                },
                {
                  name: 'Tribe Member',
                  desc: 'Joined at least 1 Career Community tribe',
                  unlocked: stats.joinedCommunityIds.length >= 1,
                },
                {
                  name: 'Discussion Contributor',
                  desc: 'Published a post inside a joined community channel',
                  unlocked: cloudPosts.some((p) => p.userId === currentUser.uid),
                },
              ].map((badge, i) => (
                <div
                  key={i}
                  className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 text-xs ${
                    badge.unlocked
                      ? 'bg-slate-950 border-emerald-500/30 text-slate-200'
                      : 'bg-slate-950/40 border-slate-800 text-slate-500'
                  }`}
                >
                  <div>
                    <div className={`font-bold ${badge.unlocked ? 'text-white' : 'text-slate-400'}`}>
                      {badge.name}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{badge.desc}</p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                      badge.unlocked
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-slate-900 text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
