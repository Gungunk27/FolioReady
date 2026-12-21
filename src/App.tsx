/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SidebarShell } from './components/Sidebar';
import { AuthGate } from './components/AuthGate';
import { ResumeDropZone } from './components/ResumeDropZone';
import { PortfolioStudio } from './components/PortfolioStudio';
import { PdfResumeStudio } from './components/PdfResumeStudio';
import { AtsScoreDashboard } from './components/AtsScoreDashboard';
import { LinkedInReviewDashboard } from './components/LinkedInReviewDashboard';
import { MockInterviewStudio } from './components/MockInterviewStudio';
import { QuestionBankAndQuizzes } from './components/QuestionBankAndQuizzes';
import { CommunityAndChallenges } from './components/CommunityAndChallenges';
import { CareerPathGenerator } from './components/CareerPathGenerator';
import { PublicPortfolioView } from './components/PublicPortfolioView';
import { SAMPLE_RESUMES } from './data/sampleResumes';
import {
  AppTabId,
  CandidateProfile,
  AtsAnalysis,
  LinkedInReview,
  CareerPathReport,
} from './types';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  loadWorkspaceFromCloud,
  saveWorkspaceToCloud,
} from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { isApiUnavailableError, safeFetchJson } from './lib/safeFetchJson';
import {
  clientFallbackAtsScore,
  clientFallbackLinkedinReview,
  clientFallbackParseResume,
} from './lib/clientFallbacks';

export default function App() {
  const defaultSample = SAMPLE_RESUMES[0];

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTabId>('intake');
  const [resumeText, setResumeText] = useState(defaultSample.resumeText);
  const [targetRoles, setTargetRoles] = useState<string[]>(defaultSample.targetRoles);
  const [projectLinks, setProjectLinks] = useState<string[]>(defaultSample.projectLinks);

  const [profile, setProfile] = useState<CandidateProfile | null>(defaultSample.defaultProfile);
  const [atsAnalysis, setAtsAnalysis] = useState<AtsAnalysis | null>(null);
  const [atsError, setAtsError] = useState<string | null>(null);
  const [linkedinReview, setLinkedinReview] = useState<LinkedInReview | null>(null);
  const [careerPathReport, setCareerPathReport] = useState<CareerPathReport | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isAtsLoading, setIsAtsLoading] = useState(false);
  const [isLinkedinLoading, setIsLinkedinLoading] = useState(false);
  const [showPublicView, setShowPublicView] = useState(false);

  const saveTimeoutRef = useRef<any>(null);

  const sampleLinkSet = new Set(
    SAMPLE_RESUMES.flatMap((s) => s.projectLinks.map((l) => l.trim().toLowerCase()))
  );
  const isSampleText = (text: string) =>
    SAMPLE_RESUMES.some((s) => s.resumeText.trim() === text.trim());
  const stripSampleLinks = (links: string[]) =>
    links.filter((l) => !sampleLinkSet.has(l.trim().toLowerCase()));
  const matchesAnySampleRoles = (roles: string[]) =>
    SAMPLE_RESUMES.some(
      (s) =>
        s.targetRoles.length === roles.length &&
        s.targetRoles.every((r, idx) => r === roles[idx])
    );

  // Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (!user) {
        setWorkspaceLoaded(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Load workspace from Firestore once authenticated
  useEffect(() => {
    if (!authReady || !currentUser) return;

    let cancelled = false;
    async function initWorkspace() {
      try {
        const cloud = await loadWorkspaceFromCloud(currentUser!.uid);
        if (cancelled) return;

        if (cloud) {
          const loadedText = cloud.resumeText || '';
          const usingSample = loadedText ? isSampleText(loadedText) : false;
          if (loadedText) setResumeText(loadedText);
          if (Array.isArray(cloud.targetRoles) && cloud.targetRoles.length > 0) {
            setTargetRoles(cloud.targetRoles);
          }
          if (Array.isArray(cloud.projectLinks)) {
            setProjectLinks(usingSample ? cloud.projectLinks : stripSampleLinks(cloud.projectLinks));
          }
          if (cloud.parsedProfile) {
            setProfile(cloud.parsedProfile);
          }
          if (cloud.atsAnalysis) setAtsAnalysis(cloud.atsAnalysis);
          if (cloud.linkedinReview) setLinkedinReview(cloud.linkedinReview);
          if (cloud.careerPathReport) setCareerPathReport(cloud.careerPathReport);
        } else {
          // Brand new signed-in user: keep sample workspace ready without burning Gemini quota on sample text
          setAtsAnalysis(null);
          setLinkedinReview(null);
        }
      } catch (err) {
        console.error('Error loading cloud workspace:', err);
      } finally {
        if (!cancelled) setWorkspaceLoaded(true);
      }
    }

    initWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, currentUser?.uid]);

  // Debounced Firestore workspace persistence (only after initial load)
  useEffect(() => {
    if (!authReady || !currentUser || !workspaceLoaded) return;

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      setIsSyncingCloud(true);
      try {
        await saveWorkspaceToCloud(currentUser.uid, {
          resumeText,
          targetRoles,
          projectLinks,
          parsedProfile: profile,
          atsAnalysis,
          linkedinReview,
          careerPathReport,
        });
      } catch (err) {
        console.error('Failed saving workspace to Firestore:', err);
      } finally {
        setIsSyncingCloud(false);
      }
    }, 1200);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [
    authReady,
    currentUser?.uid,
    workspaceLoaded,
    resumeText,
    targetRoles,
    projectLinks,
    profile,
    atsAnalysis,
    linkedinReview,
    careerPathReport,
  ]);

  const runAtsRequest = async (
    customResumeText: string,
    customRole: string,
    jobDescription: string
  ) => {
    setIsAtsLoading(true);
    setAtsError(null);
    const rolesPayload = customRole ? [customRole, ...targetRoles.filter((r) => r !== customRole)] : targetRoles;
    try {
      const data = await safeFetchJson<AtsAnalysis>(
        '/api/ats/analyze',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeText: customResumeText,
            targetRoles: rolesPayload,
            targetJobDescription: jobDescription,
            parsedData: profile,
          }),
        },
        'Failed to calculate ATS score'
      );
      setAtsAnalysis(data);
      if (customResumeText.trim() && customResumeText !== resumeText) {
        setResumeText(customResumeText);
      }
      if (customRole.trim() && !targetRoles.includes(customRole.trim())) {
        setTargetRoles((prev) => [customRole.trim(), ...prev]);
      }
    } catch (err: any) {
      if (isApiUnavailableError(err)) {
        const fallback = clientFallbackAtsScore(customResumeText, rolesPayload, jobDescription, profile);
        setAtsAnalysis(fallback);
        if (customResumeText.trim() && customResumeText !== resumeText) setResumeText(customResumeText);
        if (customRole.trim() && !targetRoles.includes(customRole.trim())) {
          setTargetRoles((prev) => [customRole.trim(), ...prev]);
        }
      } else {
        console.error('ATS request error:', err);
        setAtsError(err?.message || 'Unable to compute ATS score. Please try again.');
      }
    } finally {
      setIsAtsLoading(false);
    }
  };

  const generateInitialAnalysis = async (
    text: string,
    roles: string[],
    parsedData: CandidateProfile
  ) => {
    setIsAtsLoading(true);
    setIsLinkedinLoading(true);
    try {
      const atsPromise = safeFetchJson<AtsAnalysis>(
        '/api/ats/analyze',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText: text, targetRoles: roles, parsedData }),
        },
        'ATS scoring returned an error'
      )
        .then((data) => setAtsAnalysis(data))
        .catch((err: any) => {
          if (isApiUnavailableError(err)) {
            setAtsAnalysis(clientFallbackAtsScore(text, roles, '', parsedData));
          } else {
            console.error('ATS analysis error:', err);
            setAtsError(err?.message || 'ATS scoring returned an error.');
          }
        })
        .finally(() => setIsAtsLoading(false));

      const linkedinPromise = safeFetchJson<LinkedInReview>(
        '/api/linkedin/review',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ parsedData, targetRoles: roles }),
        },
        'LinkedIn review returned an error'
      )
        .then((data) => setLinkedinReview(data))
        .catch((err) => {
          if (isApiUnavailableError(err)) {
            setLinkedinReview(clientFallbackLinkedinReview(parsedData, roles));
          } else {
            console.error('LinkedIn review error:', err);
          }
        })
        .finally(() => setIsLinkedinLoading(false));

      await Promise.all([atsPromise, linkedinPromise]);
    } catch (err) {
      console.error('Initial analysis setup:', err);
      setIsAtsLoading(false);
      setIsLinkedinLoading(false);
    }
  };

  const handleSignIn = async () => {
    await signInWithGoogle();
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setShowPublicView(false);
      setActiveTab('intake');
    } catch (err) {
      console.error('Sign-out failed:', err);
    }
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_RESUMES.find((s) => s.id === sampleId) || SAMPLE_RESUMES[0];
    setResumeText(sample.resumeText);
    setTargetRoles(sample.targetRoles);
    setProjectLinks(sample.projectLinks);
    setProfile(sample.defaultProfile);
    setAtsAnalysis(null);
    setLinkedinReview(null);
    setCareerPathReport(null);
  };

  const handleResumeTextChange = (nextText: string) => {
    const wasSample = isSampleText(resumeText);
    const willBeSample = isSampleText(nextText);
    setResumeText(nextText);
    if (wasSample && !willBeSample) {
      setProjectLinks((prev) => stripSampleLinks(prev));
      setTargetRoles((prev) => (matchesAnySampleRoles(prev) ? [] : prev));
    }
  };

  const handleFileLoaded = (extractedText: string) => {
    setResumeText(extractedText);
    setProjectLinks((prev) => stripSampleLinks(prev));
    setTargetRoles((prev) => (matchesAnySampleRoles(prev) ? [] : prev));
    setAtsAnalysis(null);
    setLinkedinReview(null);
    setCareerPathReport(null);
  };

  const handleClearResume = () => {
    setResumeText('');
    setProjectLinks((prev) => stripSampleLinks(prev));
    setTargetRoles((prev) => (matchesAnySampleRoles(prev) ? [] : prev));
    setProfile(null);
    setAtsAnalysis(null);
    setLinkedinReview(null);
    setCareerPathReport(null);
  };

  const handleAnalyzeResume = async () => {
    if (!resumeText.trim()) return;
    setIsLoading(true);
    setAtsError(null);

    const effectiveProjectLinks = isSampleText(resumeText)
      ? projectLinks
      : stripSampleLinks(projectLinks);
    if (effectiveProjectLinks.length !== projectLinks.length) {
      setProjectLinks(effectiveProjectLinks);
    }

    try {
      const parseJson = await safeFetchJson<{ parsed: CandidateProfile }>(
        '/api/resume/parse',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeText,
            projectLinks: effectiveProjectLinks,
            targetRoles,
          }),
        },
        'Failed to parse resume'
      );
      const extractedProfile: CandidateProfile = parseJson.parsed;
      setProfile(extractedProfile);
      setAtsAnalysis(null);
      setLinkedinReview(null);
      setCareerPathReport(null);

      // Navigate immediately to Portfolio Studio once resume parsing completes
      setIsLoading(false);
      setActiveTab('portfolio');

      // Compute ATS & LinkedIn review concurrently in the background
      void generateInitialAnalysis(resumeText, targetRoles, extractedProfile);
    } catch (err: any) {
      if (isApiUnavailableError(err)) {
        const extractedProfile = clientFallbackParseResume(resumeText, effectiveProjectLinks, targetRoles);
        setProfile(extractedProfile);
        setAtsAnalysis(null);
        setLinkedinReview(null);
        setCareerPathReport(null);
        setIsLoading(false);
        setActiveTab('portfolio');
        void generateInitialAnalysis(resumeText, targetRoles, extractedProfile);
      } else {
        console.error('Error during resume parsing:', err);
        setIsLoading(false);
      }
    }
  };

  const handleRefreshLinkedIn = async (opts?: {
    linkedinUrl?: string;
    currentHeadline?: string;
    currentAbout?: string;
  }) => {
    if (!profile) return;
    setIsLinkedinLoading(true);
    const updatedProfile =
      opts?.linkedinUrl !== undefined
        ? { ...profile, linkedin: opts.linkedinUrl }
        : profile;
    if (opts?.linkedinUrl !== undefined && opts.linkedinUrl !== profile.linkedin) {
      setProfile(updatedProfile);
    }
    try {
      const reviewData = await safeFetchJson<LinkedInReview>(
        '/api/linkedin/review',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            parsedData: updatedProfile,
            targetRoles,
            linkedinUrl: opts?.linkedinUrl ?? updatedProfile.linkedin ?? '',
            currentHeadline: opts?.currentHeadline ?? '',
            currentAbout: opts?.currentAbout ?? '',
          }),
        },
        'Failed to generate LinkedIn review'
      );
      setLinkedinReview(reviewData);
    } catch (e: any) {
      if (isApiUnavailableError(e)) {
        setLinkedinReview(
          clientFallbackLinkedinReview(
            updatedProfile,
            targetRoles,
            opts?.linkedinUrl ?? updatedProfile.linkedin ?? ''
          )
        );
      } else {
        console.error(e);
      }
    } finally {
      setIsLinkedinLoading(false);
    }
  };

  const handleSelectTargetRole = (roleTitle: string) => {
    const clean = roleTitle.trim();
    if (!clean) return;
    setTargetRoles((prev) => [clean, ...prev.filter((r) => r !== clean)]);
  };

  // Loading state while verifying Firebase Auth
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-400">
          <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span>Loading FolioReady workspace...</span>
        </div>
      </div>
    );
  }

  // Mandatory Google Sign-In Gate
  if (!currentUser) {
    return <AuthGate onSignIn={handleSignIn} />;
  }

  return (
    <>
      <SidebarShell
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        profile={profile}
        targetRoles={targetRoles}
        currentUser={currentUser}
        onOpenPublicView={() => setShowPublicView(true)}
        onSignOut={handleSignOut}
        isSyncingCloud={isSyncingCloud}
      >
        {activeTab === 'intake' && (
          <ResumeDropZone
            resumeText={resumeText}
            setResumeText={handleResumeTextChange}
            targetRoles={targetRoles}
            setTargetRoles={setTargetRoles}
            projectLinks={projectLinks}
            setProjectLinks={setProjectLinks}
            onAnalyze={handleAnalyzeResume}
            isLoading={isLoading}
            onLoadSample={handleLoadSample}
            onFileLoaded={handleFileLoaded}
            onClearResume={handleClearResume}
          />
        )}

        {activeTab === 'portfolio' && profile && (
          <PortfolioStudio
            profile={profile}
            setProfile={setProfile}
            onOpenPublicView={() => setShowPublicView(true)}
            onNavigateToPdf={() => setActiveTab('pdf')}
          />
        )}

        {activeTab === 'pdf' && profile && (
          <PdfResumeStudio
            profile={profile}
            setProfile={setProfile}
            atsAnalysis={atsAnalysis}
            currentUser={currentUser}
            onSignIn={handleSignIn}
          />
        )}

        {activeTab === 'ats' && (
          <AtsScoreDashboard
            analysis={atsAnalysis}
            resumeText={resumeText}
            targetRoles={targetRoles}
            isLoading={isAtsLoading}
            errorMsg={atsError}
            onRunAtsScore={runAtsRequest}
            profile={profile}
          />
        )}

        {activeTab === 'career-path' && (
          <CareerPathGenerator
            profile={profile}
            resumeText={resumeText}
            targetRoles={targetRoles}
            savedReport={careerPathReport}
            onReportGenerated={setCareerPathReport}
            onSelectTargetRole={handleSelectTargetRole}
            onNavigateToTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'linkedin' && (
          <LinkedInReviewDashboard
            review={linkedinReview}
            targetRoles={targetRoles}
            isLoading={isLinkedinLoading}
            onRefresh={handleRefreshLinkedIn}
            profile={profile}
            setProfile={setProfile}
          />
        )}

        {activeTab === 'interview' && (
          <MockInterviewStudio
            defaultRole={targetRoles[0] || 'Full Stack Engineer'}
            targetRoles={targetRoles}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'quiz' && (
          <QuestionBankAndQuizzes targetRoles={targetRoles} profile={profile} />
        )}

        {activeTab === 'community' && (
          <CommunityAndChallenges
            targetRoles={targetRoles}
            currentUser={currentUser}
          />
        )}
      </SidebarShell>

      {showPublicView && profile && (
        <PublicPortfolioView
          profile={profile}
          onClose={() => setShowPublicView(false)}
        />
      )}
      
      <Analytics />
    </>
  );
}
