import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { DashboardShell } from './components/DashboardShell.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { PublicPassportView } from './components/PublicPassportView.tsx';
import { AdminDashboardPanel } from './components/modules/AdminDashboardPanel.tsx';
import { AiAssistantDrawer } from './components/modules/AiAssistantDrawer.tsx';
import { AssessmentPanel } from './components/modules/AssessmentPanel.tsx';
import { BridgingPanel } from './components/modules/BridgingPanel.tsx';
import { CredentialMapperPanel } from './components/modules/CredentialMapperPanel.tsx';
import { DigitalPassportPanel } from './components/modules/DigitalPassportPanel.tsx';
import { GithubAnalysisPanel } from './components/modules/GithubAnalysisPanel.tsx';
import {
  NotificationsPanel,
  SettingsPanel,
} from './components/modules/NotificationsSettingsPanels.tsx';
import { OverviewPanel } from './components/modules/OverviewPanel.tsx';
import { ProfilePanel } from './components/modules/ProfilePanel.tsx';
import { ProjectShowcasePanel } from './components/modules/ProjectShowcasePanel.tsx';
import { QualificationsPanel } from './components/modules/QualificationsPanel.tsx';
import { SkillsPanel } from './components/modules/SkillsPanel.tsx';
import { VERIFIED_LEARNING_OPPORTUNITIES } from './data/catalogs.ts';
import { fetchServerHealth } from './lib/api.ts';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase.ts';
import { computeProfileCompletion } from './lib/firestoreStore.ts';
import type {
  AssessmentResult,
  BridgingRecommendation,
  CandidateProfile,
  CandidateSkill,
  DashboardTab,
  GithubRepositoryRecord,
  LearningOpportunity,
  NotificationItem,
  OpportunityApplication,
  ProjectEvidence,
  ProjectShowcase,
  PublicPassport,
  Qualification,
  RepositoryAnalysisRecord,
  UserAccount,
  UserRole,
} from './types/passport.ts';

function getTimestampMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function parseHashRoute(): { mode: 'landing' | 'dashboard' | 'public'; slug: string } {
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/passport\/([a-zA-Z0-9-]+)$/);
  if (match) {
    return { mode: 'public', slug: match[1] };
  }
  if (hash === '#/dashboard') {
    return { mode: 'dashboard', slug: '' };
  }
  return { mode: 'landing', slug: '' };
}

export default function App() {
  const [route, setRoute] = useState(parseHashRoute);
  const [demoPreview, setDemoPreview] = useState<PublicPassport | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole>('candidate');
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(true);

  // User-scoped Firestore state
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [qualifications, setQualifications] = useState<Qualification[]>([]);
  const [skills, setSkills] = useState<CandidateSkill[]>([]);
  const [projects, setProjects] = useState<ProjectShowcase[]>([]);
  const [projectEvidence, setProjectEvidence] = useState<ProjectEvidence[]>([]);
  const [githubRepos, setGithubRepos] = useState<GithubRepositoryRecord[]>([]);
  const [repoAnalyses, setRepoAnalyses] = useState<RepositoryAnalysisRecord[]>([]);
  const [assessments, setAssessments] = useState<AssessmentResult[]>([]);
  const [bridgingRecs, setBridgingRecs] = useState<BridgingRecommendation[]>([]);
  const [firestoreOpps, setFirestoreOpps] = useState<LearningOpportunity[]>([]);
  const [applications, setApplications] = useState<OpportunityApplication[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    void fetchServerHealth().then((h) => setAiConfigured(h.aiConfigured));
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setRole('candidate');
        setProfile(null);
        setQualifications([]);
        setSkills([]);
        setProjects([]);
        setProjectEvidence([]);
        setGithubRepos([]);
        setRepoAnalyses([]);
        setAssessments([]);
        setBridgingRecs([]);
        setApplications([]);
        setNotifications([]);
        return;
      }

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);
        const isBootAdmin =
          firebaseUser.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase() &&
          firebaseUser.emailVerified;

        if (!snap.exists()) {
          const assignedRole: UserRole = isBootAdmin ? 'admin' : 'candidate';
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            email: firebaseUser.email || 'unknown@example.com',
            displayName: firebaseUser.displayName || 'Candidate',
            role: assignedRole,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setRole(assignedRole);
        } else {
          const data = snap.data() as UserAccount;
          setRole(isBootAdmin ? 'admin' : data.role || 'candidate');
        }

        if (isBootAdmin) {
          await setDoc(doc(db, 'admins', firebaseUser.uid), {
            email: firebaseUser.email,
            createdAt: serverTimestamp(),
          });
          // Ensure verified learning opportunities catalog exists in Firestore for admin editing
          for (const opp of VERIFIED_LEARNING_OPPORTUNITIES) {
            const oppRef = doc(db, 'learningOpportunities', opp.id);
            const oppSnap = await getDoc(oppRef);
            if (!oppSnap.exists()) {
              await setDoc(oppRef, {
                title: opp.title,
                provider: opp.provider,
                category: opp.category,
                format: opp.format || 'Online',
                duration: opp.duration || 'Flexible',
                cost: opp.cost || 'Free',
                url: opp.url,
                targetSkills: opp.targetSkills || [],
                isVerifiedExternal: true,
                region: opp.region || 'Global',
                description: opp.description || '',
                createdAt: serverTimestamp(),
              });
            }
          }
        }
      } catch (err) {
        console.error('Failed to sync user account record:', err);
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const unsubs = [
      onSnapshot(
        doc(db, 'profiles', uid),
        (snap) => setProfile(snap.exists() ? (snap.data() as CandidateProfile) : null),
        (err) => handleFirestoreError(err, OperationType.GET, `profiles/${uid}`)
      ),
      onSnapshot(
        query(collection(db, 'qualifications'), where('userId', '==', uid)),
        (snap) =>
          setQualifications(
            snap.docs
              .map((d) => ({ ...(d.data() as Omit<Qualification, 'id'>), id: d.id }))
              .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'qualifications')
      ),
      onSnapshot(
        query(collection(db, 'candidateSkills'), where('userId', '==', uid)),
        (snap) =>
          setSkills(
            snap.docs
              .map((d) => ({ ...(d.data() as Omit<CandidateSkill, 'id'>), id: d.id }))
              .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'candidateSkills')
      ),
      onSnapshot(
        query(collection(db, 'projects'), where('userId', '==', uid)),
        (snap) =>
          setProjects(
            snap.docs
              .map((d) => ({ ...(d.data() as Omit<ProjectShowcase, 'id'>), id: d.id }))
              .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'projects')
      ),
      onSnapshot(
        query(collection(db, 'projectEvidence'), where('userId', '==', uid)),
        (snap) =>
          setProjectEvidence(
            snap.docs.map((d) => ({ ...(d.data() as Omit<ProjectEvidence, 'id'>), id: d.id }))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'projectEvidence')
      ),
      onSnapshot(
        query(collection(db, 'githubRepositories'), where('userId', '==', uid)),
        (snap) =>
          setGithubRepos(
            snap.docs
              .map((d) => ({ ...(d.data() as Omit<GithubRepositoryRecord, 'id'>), id: d.id }))
              .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'githubRepositories')
      ),
      onSnapshot(
        query(collection(db, 'repositoryAnalyses'), where('userId', '==', uid)),
        (snap) =>
          setRepoAnalyses(
            snap.docs
              .map((d) => ({ ...(d.data() as Omit<RepositoryAnalysisRecord, 'id'>), id: d.id }))
              .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'repositoryAnalyses')
      ),
      onSnapshot(
        query(collection(db, 'assessmentResults'), where('userId', '==', uid)),
        (snap) =>
          setAssessments(
            snap.docs
              .map((d) => ({ ...(d.data() as Omit<AssessmentResult, 'id'>), id: d.id }))
              .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'assessmentResults')
      ),
      onSnapshot(
        query(collection(db, 'bridgingRecommendations'), where('userId', '==', uid)),
        (snap) =>
          setBridgingRecs(
            snap.docs.map((d) => ({
              ...(d.data() as Omit<BridgingRecommendation, 'id'>),
              id: d.id,
            }))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'bridgingRecommendations')
      ),
      onSnapshot(
        query(collection(db, 'learningOpportunities'), where('isVerifiedExternal', '==', true)),
        (snap) =>
          setFirestoreOpps(
            snap.docs.map((d) => ({
              ...(d.data() as Omit<LearningOpportunity, 'id'>),
              id: d.id,
            }))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'learningOpportunities')
      ),
      onSnapshot(
        query(collection(db, 'applications'), where('userId', '==', uid)),
        (snap) =>
          setApplications(
            snap.docs
              .map((d) => ({ ...(d.data() as Omit<OpportunityApplication, 'id'>), id: d.id }))
              .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'applications')
      ),
      onSnapshot(
        query(collection(db, 'notifications'), where('userId', '==', uid)),
        (snap) =>
          setNotifications(
            snap.docs
              .map((d) => ({ ...(d.data() as Omit<NotificationItem, 'id'>), id: d.id }))
              .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, [authReady, user]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
      window.location.hash = '#/dashboard';
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In could not be completed.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    window.location.hash = '';
  };

  const openPublicPassport = (slug: string, demo?: PublicPassport) => {
    setDemoPreview(demo ?? null);
    window.location.hash = `#/passport/${slug}`;
  };

  const completionPct = useMemo(
    () =>
      computeProfileCompletion(
        profile,
        skills.length,
        qualifications.length,
        projects.length
      ),
    [profile, skills.length, qualifications.length, projects.length]
  );

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <ErrorBoundary>
      {route.mode === 'public' ? (
        <PublicPassportView
          slug={route.slug}
          initialDemo={demoPreview}
          onBack={() => {
            setDemoPreview(null);
            window.location.hash = user ? '#/dashboard' : '';
          }}
        />
      ) : route.mode === 'dashboard' && user ? (
        <>
          <DashboardShell
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            userEmail={user.email || ''}
            userName={profile?.fullName || user.displayName || 'Candidate'}
            role={role}
            unreadNotifications={unreadCount}
            onOpenAiAssistant={() => setAiDrawerOpen(true)}
            onGoLanding={() => {
              window.location.hash = '';
            }}
            onSignOut={() => void handleSignOut()}
          >
            {activeTab === 'overview' && (
              <OverviewPanel
                uid={user.uid}
                email={user.email || ''}
                displayName={user.displayName || 'Candidate'}
                profile={profile}
                skills={skills}
                qualifications={qualifications}
                projects={projects}
                assessments={assessments}
                applications={applications}
                notifications={notifications}
                completionPct={completionPct}
                onNavigate={setActiveTab}
                onOpenAiAssistant={() => setAiDrawerOpen(true)}
              />
            )}
            {activeTab === 'profile' && (
              <ProfilePanel
                uid={user.uid}
                email={user.email || ''}
                displayName={user.displayName || 'Candidate'}
                profile={profile}
                skills={skills}
                qualifications={qualifications}
                projects={projects}
                assessments={assessments}
              />
            )}
            {activeTab === 'qualifications' && (
              <QualificationsPanel
                uid={user.uid}
                qualifications={qualifications}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'skills' && <SkillsPanel uid={user.uid} skills={skills} />}
            {activeTab === 'project' && (
              <ProjectShowcasePanel
                uid={user.uid}
                projects={projects}
                projectEvidence={projectEvidence}
                repoAnalyses={repoAnalyses}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'github' && (
              <GithubAnalysisPanel
                uid={user.uid}
                projects={projects}
                githubRepos={githubRepos}
                repoAnalyses={repoAnalyses}
              />
            )}
            {activeTab === 'assessment' && (
              <AssessmentPanel
                uid={user.uid}
                profile={profile}
                skills={skills}
                qualifications={qualifications}
                projects={projects}
                assessments={assessments}
              />
            )}
            {activeTab === 'credential-mapper' && (
              <CredentialMapperPanel
                qualifications={qualifications}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'bridging' && (
              <BridgingPanel
                uid={user.uid}
                recommendations={bridgingRecs}
                firestoreOpportunities={firestoreOpps}
                applications={applications}
              />
            )}
            {activeTab === 'passport' && (
              <DigitalPassportPanel
                uid={user.uid}
                email={user.email || ''}
                displayName={user.displayName || 'Candidate'}
                profile={profile}
                skills={skills}
                qualifications={qualifications}
                projects={projects}
                assessments={assessments}
                onOpenPublicView={(slug) => openPublicPassport(slug)}
              />
            )}
            {activeTab === 'notifications' && (
              <NotificationsPanel notifications={notifications} onNavigate={setActiveTab} />
            )}
            {activeTab === 'settings' && (
              <SettingsPanel
                email={user.email || ''}
                uid={user.uid}
                role={role}
                profile={profile}
                aiConfigured={aiConfigured}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'admin' && (role === 'admin' || role === 'assessor') && (
              <AdminDashboardPanel
                adminUid={user.uid}
                adminName={profile?.fullName || user.displayName || 'Platform Assessor'}
                adminEmail={user.email || ''}
              />
            )}
          </DashboardShell>

          <AiAssistantDrawer
            open={aiDrawerOpen}
            onClose={() => setAiDrawerOpen(false)}
            aiConfigured={aiConfigured}
            profile={profile}
            skills={skills}
            qualifications={qualifications}
            projects={projects}
          />
        </>
      ) : (
        <LandingPage
          onSignIn={() => void handleSignIn()}
          signingIn={signingIn}
          authError={authError}
          onViewPublicPassport={openPublicPassport}
          isSignedIn={Boolean(user)}
          onOpenDashboard={() => {
            window.location.hash = '#/dashboard';
          }}
        />
      )}
    </ErrorBoundary>
  );
}
