import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  getDoc,
  collection,
  getDocs,
  query,
  limit,
  orderBy,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { CommunityPost, UserProgressStats, UserWorkspaceData } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client offline warning.');
    }
  }
}
testConnection();

export async function signInWithGoogle() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (result.user) {
      const userRef = doc(db, 'users', result.user.uid);
      const existingSnap = await getDoc(userRef);
      const now = new Date().toISOString();
      if (existingSnap.exists()) {
        await setDoc(
          userRef,
          {
            uid: result.user.uid,
            email: result.user.email || '',
            displayName: (result.user.displayName || '').slice(0, 128),
            photoURL: (result.user.photoURL || '').slice(0, 512),
            updatedAt: now,
          },
          { merge: true }
        );
      } else {
        await setDoc(userRef, {
          uid: result.user.uid,
          email: result.user.email || '',
          displayName: (result.user.displayName || '').slice(0, 128),
          photoURL: (result.user.photoURL || '').slice(0, 512),
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    return result.user;
  } catch (error) {
    console.error('Error signing in with Google:', error);
    throw error;
  }
}

export async function signOutUser() {
  await firebaseSignOut(auth);
}

// Workspace persistence (users/{uid}/workspace/current)
export async function saveWorkspaceToCloud(userId: string, data: Partial<UserWorkspaceData>) {
  const path = `users/${userId}/workspace/current`;
  try {
    const ref = doc(db, 'users', userId, 'workspace', 'current');
    await setDoc(
      ref,
      {
        userId,
        resumeText: (data.resumeText ?? '').slice(0, 50000),
        targetRoles: (data.targetRoles ?? []).slice(0, 25),
        projectLinks: (data.projectLinks ?? []).slice(0, 30),
        parsedProfile: data.parsedProfile ?? null,
        atsAnalysis: data.atsAnalysis ?? null,
        linkedinReview: data.linkedinReview ?? null,
        careerPathReport: data.careerPathReport ?? null,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadWorkspaceFromCloud(userId: string): Promise<UserWorkspaceData | null> {
  const path = `users/${userId}/workspace/current`;
  try {
    const ref = doc(db, 'users', userId, 'workspace', 'current');
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data() as UserWorkspaceData;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

// PDF Resume persistence
export async function saveResumeToCloud(userId: string, resumeId: string, data: any) {
  const safeId = resumeId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  const path = `users/${userId}/resumes/${safeId}`;
  try {
    const resumeRef = doc(db, 'users', userId, 'resumes', safeId);
    await setDoc(
      resumeRef,
      {
        userId,
        templateId: String(data.templateId || 'harvard').slice(0, 64),
        title: String(data.title || 'Resume').slice(0, 128),
        fullName: String(data.fullName || 'Candidate').slice(0, 128),
        headline: String(data.headline || '').slice(0, 256),
        email: String(data.email || '').slice(0, 128),
        phone: String(data.phone || '').slice(0, 64),
        location: String(data.location || '').slice(0, 128),
        github: String(data.github || '').slice(0, 256),
        linkedin: String(data.linkedin || '').slice(0, 256),
        portfolioUrl: String(data.portfolioUrl || '').slice(0, 256),
        summary: String(data.summary || '').slice(0, 4096),
        skills: data.skills || { technical: [], tools: [], soft: [] },
        experience: Array.isArray(data.experience) ? data.experience : [],
        education: Array.isArray(data.education) ? data.education : [],
        projects: Array.isArray(data.projects) ? data.projects : [],
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadUserResumes(userId: string) {
  const path = `users/${userId}/resumes`;
  try {
    const colRef = collection(db, 'users', userId, 'resumes');
    const q = query(colRef, limit(25));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// Mock Interview Session persistence
export async function saveInterviewEvaluationToCloud(
  userId: string,
  interviewId: string,
  payload: {
    role: string;
    category: string;
    difficulty: string;
    question: string;
    userAnswer: string;
    score: number;
  }
) {
  const safeId = interviewId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  const path = `users/${userId}/interviews/${safeId}`;
  try {
    const ref = doc(db, 'users', userId, 'interviews', safeId);
    await setDoc(ref, {
      userId,
      role: payload.role.slice(0, 128),
      category: payload.category.slice(0, 64),
      difficulty: payload.difficulty.slice(0, 64),
      question: payload.question.slice(0, 2048),
      userAnswer: payload.userAnswer.slice(0, 8192),
      score: Math.max(0, Math.min(10, Number(payload.score) || 0)),
      createdAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Progress & Daily Streak persistence (users/{uid}/progress/current)
export async function loadProgressFromCloud(userId: string): Promise<UserProgressStats | null> {
  const path = `users/${userId}/progress/current`;
  try {
    const ref = doc(db, 'users', userId, 'progress', 'current');
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data() as UserProgressStats;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveProgressToCloud(userId: string, progress: UserProgressStats) {
  const path = `users/${userId}/progress/current`;
  try {
    const ref = doc(db, 'users', userId, 'progress', 'current');
    await setDoc(
      ref,
      {
        userId,
        streakCount: Math.max(0, Number(progress.streakCount) || 0),
        totalXp: Math.max(0, Number(progress.totalXp) || 0),
        level: Math.max(1, Number(progress.level) || 1),
        levelTitle: String(progress.levelTitle || 'Apprentice').slice(0, 64),
        streakStartDate: String(progress.streakStartDate || '').slice(0, 32),
        lastCompletedDate: String(progress.lastCompletedDate || '').slice(0, 32),
        completedChallengeIds: (progress.completedChallengeIds || []).slice(0, 500),
        completedEntries: progress.completedEntries || {},
        joinedCommunityIds: (progress.joinedCommunityIds || []).slice(0, 50),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Community Posts (only readable/writable when channel is in user's joinedCommunityIds)
export async function loadChannelPostsFromCloud(channelId: string): Promise<CommunityPost[]> {
  const path = `channels/${channelId}/posts`;
  try {
    const colRef = collection(db, 'channels', channelId, 'posts');
    const q = query(colRef, orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityPost, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createChannelPostInCloud(
  channelId: string,
  postId: string,
  post: Omit<CommunityPost, 'id' | 'userHasLiked'>
) {
  const safePostId = postId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  const path = `channels/${channelId}/posts/${safePostId}`;
  try {
    const ref = doc(db, 'channels', channelId, 'posts', safePostId);
    await setDoc(ref, {
      channelId,
      userId: post.userId,
      authorName: (post.authorName || 'Member').slice(0, 128),
      authorPhoto: (post.authorPhoto || '').slice(0, 512),
      title: (post.title || '').slice(0, 256),
      content: post.content.slice(0, 4096),
      categoryTag: (post.categoryTag || 'Discussion').slice(0, 64),
      likesCount: post.likesCount || 0,
      likedBy: post.likedBy || [],
      createdAt: post.createdAt || new Date().toISOString(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleChannelPostLikeInCloud(
  channelId: string,
  postId: string,
  userId: string,
  currentlyLiked: boolean,
  newLikesCount: number
) {
  const path = `channels/${channelId}/posts/${postId}`;
  try {
    const ref = doc(db, 'channels', channelId, 'posts', postId);
    await updateDoc(ref, {
      likesCount: Math.max(0, newLikesCount),
      likedBy: currentlyLiked ? arrayRemove(userId) : arrayUnion(userId),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
