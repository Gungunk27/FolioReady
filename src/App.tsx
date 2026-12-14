/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Header } from './components/Header';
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
import { CandidateProfile, AtsAnalysis, LinkedInReview } from './types';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

export default function App() {
  const defaultSample = SAMPLE_RESUMES[0];

  const [activeTab, setActiveTab] = useState<'intake' | 'portfolio' | 'pdf' | 'ats' | 'career-path' | 'linkedin' | 'interview' | 'quiz' | 'community'>('intake');
  const [resumeText, setResumeText] = useState(defaultSample.resumeText);
  const [targetRoles, setTargetRoles] = useState<string[]>(defaultSample.targetRoles);
  const [projectLinks, setProjectLinks] = useState<string[]>(defaultSample.projectLinks);
  
  const [profile, setProfile] = useState<CandidateProfile | null>(defaultSample.defaultProfile);
  const [atsAnalysis, setAtsAnalysis] = useState<AtsAnalysis | null>(null);
  const [linkedinReview, setLinkedinReview] = useState<LinkedInReview | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [showPublicView, setShowPublicView] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Automatically generate initial ATS and LinkedIn data on first mount for instant testability
  useEffect(() => {
    generateInitialAnalysis(defaultSample.resumeText, defaultSample.targetRoles, defaultSample.defaultProfile);
  }, []);

  const generateInitialAnalysis = async (text: string, roles: string[], parsedData: CandidateProfile) => {
    try {
      const [atsRes, linkedinRes] = await Promise.all([
        fetch('/api/ats/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText: text, targetRoles: roles, parsedData })
        }),
        fetch('/api/linkedin/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ parsedData, targetRoles: roles })
        })
      ]);

      if (atsRes.ok) {
        const atsData = await atsRes.json();
        setAtsAnalysis(atsData);
      }
      if (linkedinRes.ok) {
        const liData = await linkedinRes.json();
        setLinkedinReview(liData);
      }
    } catch (err) {
      console.error('Initial analysis setup:', err);
    }
  };

  const handleSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      if (user) {
        confetti({ particleCount: 40, spread: 60, origin: { y: 0.8 } });
      }
    } catch (err) {
      console.error('Sign-in failed:', err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (err) {
      console.error('Sign-out failed:', err);
    }
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_RESUMES.find(s => s.id === sampleId) || SAMPLE_RESUMES[0];
    setResumeText(sample.resumeText);
    setTargetRoles(sample.targetRoles);
    setProjectLinks(sample.projectLinks);
    setProfile(sample.defaultProfile);
    generateInitialAnalysis(sample.resumeText, sample.targetRoles, sample.defaultProfile);
    confetti({ particleCount: 35, spread: 50, origin: { y: 0.8 } });
  };

  const handleAnalyzeResume = async () => {
    if (!resumeText.trim()) return;
    setIsLoading(true);

    try {
      // 1. Parse Resume
      const parseRes = await fetch('/api/resume/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          projectLinks,
          targetRoles
        })
      });

      const parseJson = await parseRes.json();
      const extractedProfile: CandidateProfile = parseJson.parsed;
      setProfile(extractedProfile);

      // 2. Concurrently run ATS audit and LinkedIn review
      const [atsRes, linkedinRes] = await Promise.all([
        fetch('/api/ats/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeText,
            targetRoles,
            parsedData: extractedProfile
          })
        }),
        fetch('/api/linkedin/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            parsedData: extractedProfile,
            targetRoles
          })
        })
      ]);

      if (atsRes.ok) {
        const atsData = await atsRes.json();
        setAtsAnalysis(atsData);
      }

      if (linkedinRes.ok) {
        const liData = await linkedinRes.json();
        setLinkedinReview(liData);
      }

      confetti({ particleCount: 80, spread: 90, origin: { y: 0.6 } });
      setActiveTab('portfolio');
    } catch (err) {
      console.error('Error during full analysis:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReanalyzeAts = async () => {
    if (!profile) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/ats/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          targetRoles,
          parsedData: profile
        })
      });
      if (res.ok) {
        const data = await res.json();
        setAtsAnalysis(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshLinkedIn = async () => {
    if (!profile) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/linkedin/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parsedData: profile,
          targetRoles
        })
      });
      if (res.ok) {
        const data = await res.json();
        setLinkedinReview(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Global Navigation Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        profile={profile}
        currentUser={currentUser}
        onOpenPublicView={() => setShowPublicView(true)}
        onLoadSample={handleLoadSample}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {/* Main Tab Routing */}
      <main className="flex-1 pb-16">
        {activeTab === 'intake' && (
          <ResumeDropZone
            resumeText={resumeText}
            setResumeText={setResumeText}
            targetRoles={targetRoles}
            setTargetRoles={setTargetRoles}
            projectLinks={projectLinks}
            setProjectLinks={setProjectLinks}
            onAnalyze={handleAnalyzeResume}
            isLoading={isLoading}
            onLoadSample={handleLoadSample}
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
            targetRoles={targetRoles}
            isLoading={isLoading}
            onReanalyze={handleReanalyzeAts}
            profile={profile}
          />
        )}

        {activeTab === 'career-path' && (
          <CareerPathGenerator
            profile={profile}
            resumeText={resumeText}
            targetRoles={targetRoles}
            onNavigateToTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'linkedin' && (
          <LinkedInReviewDashboard
            review={linkedinReview}
            targetRoles={targetRoles}
            isLoading={isLoading}
            onRefresh={handleRefreshLinkedIn}
            profile={profile}
          />
        )}

        {activeTab === 'interview' && (
          <MockInterviewStudio
            defaultRole={targetRoles[0] || 'Full Stack Engineer'}
            targetRoles={targetRoles}
          />
        )}

        {activeTab === 'quiz' && (
          <QuestionBankAndQuizzes
            targetRoles={targetRoles}
          />
        )}

        {activeTab === 'community' && (
          <CommunityAndChallenges
            targetRoles={targetRoles}
            currentUser={currentUser}
            onSignIn={handleSignIn}
          />
        )}
      </main>

      {/* Fullscreen Live View Overlay */}
      {showPublicView && profile && (
        <PublicPortfolioView
          profile={profile}
          onClose={() => setShowPublicView(false)}
        />
      )}
    </div>
  );
}
