import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { AMINA_AVATAR_URL, CIVIC_BRIDGE_IMAGE_URL } from '../data/catalogs.ts';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  AssessmentResult,
  CandidateProfile,
  CandidateSkill,
  ProjectShowcase,
  PublicPassport,
  Qualification,
} from '../types/passport.ts';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeSlug(input: string, fallbackUid: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  if (cleaned.length >= 3) return cleaned;
  return `candidate-${fallbackUid.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'user'}`;
}

export function computeProfileCompletion(
  profile: Partial<CandidateProfile> | null,
  skillsCount: number,
  qualsCount: number,
  projectsCount: number
): number {
  if (!profile) return 0;
  let score = 0;
  if (profile.fullName?.trim()) score += 12;
  if (profile.headline?.trim()) score += 10;
  if (profile.country?.trim() && profile.location?.trim()) score += 10;
  if (profile.bio?.trim()) score += 12;
  if ((profile.education?.length ?? 0) > 0) score += 10;
  if ((profile.experience?.length ?? 0) > 0) score += 10;
  if ((profile.languages?.length ?? 0) > 0) score += 8;
  if ((profile.careerInterests?.length ?? 0) > 0) score += 6;
  if (skillsCount > 0) score += 8;
  if (qualsCount > 0) score += 7;
  if (projectsCount > 0) score += 7;
  return Math.min(100, score);
}

export async function syncPublicPassport(
  profile: CandidateProfile,
  skills: CandidateSkill[],
  qualifications: Qualification[],
  projects: ProjectShowcase[],
  assessments: AssessmentResult[]
) {
  const slug = sanitizeSlug(profile.publicSlug, profile.userId);
  const featured = projects.find((p) => p.isFeatured) ?? projects[0] ?? null;

  const payload: Omit<PublicPassport, 'updatedAt'> & { updatedAt: unknown } = {
    userId: profile.userId,
    slug,
    shareEnabled: Boolean(profile.shareEnabled),
    fullName: profile.fullName.slice(0, 120),
    photoUrl: (profile.photoUrl ?? '').slice(0, 1000),
    country: (profile.country ?? '').slice(0, 100),
    location: (profile.location ?? '').slice(0, 120),
    headline: (profile.headline ?? '').slice(0, 180),
    bio: (profile.bio ?? '').slice(0, 3000),
    aiSummary: (profile.aiSummary ?? '').slice(0, 3000),
    contactEmail: profile.shareContact ? profile.email.slice(0, 254) : '',
    education: (profile.education ?? []).slice(0, 20),
    experience: (profile.experience ?? []).slice(0, 25),
    languages: (profile.languages ?? []).slice(0, 20),
    skills: skills.slice(0, 60).map((s) => ({
      name: s.name,
      category: s.category,
      proficiency: s.proficiency,
      assessmentStatus: s.assessmentStatus,
      verificationSource: s.verificationSource,
    })),
    qualifications: qualifications.slice(0, 25).map((q) => ({
      title: q.title,
      institution: q.institution,
      country: q.country,
      level: q.level,
      completionDate: q.completionDate ?? '',
      reviewStatus: q.reviewStatus,
    })),
    featuredProject: featured
      ? {
          title: featured.title,
          description: featured.description,
          technologies: (featured.technologies ?? []).slice(0, 15),
          githubUrl: featured.githubUrl ?? '',
          liveDemoUrl: featured.liveDemoUrl ?? '',
          screenshotUrl: featured.screenshotUrl ?? '',
          reviewStatus: featured.reviewStatus,
        }
      : null,
    assessmentStats: {
      completedCount: assessments.filter((a) => a.status === 'completed').length,
      verifiedSkillsCount: skills.filter((s) => s.verificationSource === 'assessor_verified').length,
      aiAssessedSkillsCount: skills.filter((s) => s.verificationSource === 'ai_assisted').length,
    },
    isDemo: Boolean(profile.isDemo),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'publicPassports', slug), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publicPassports/${slug}`);
  }
}

export async function createUserNotification(
  userId: string,
  title: string,
  message: string,
  type: 'assessment' | 'credential' | 'project' | 'bridging' | 'system',
  linkTab = 'overview'
) {
  const notifId = makeSafeId('notif');
  try {
    await setDoc(doc(db, 'notifications', notifId), {
      userId,
      title: title.slice(0, 200),
      message: message.slice(0, 1000),
      type,
      isRead: false,
      linkTab: linkTab.slice(0, 60),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
  }
}

export async function loadDemonstrationDataForUser(
  uid: string,
  email: string,
  displayName: string
) {
  const batch = writeBatch(db);
  const slug = sanitizeSlug(`demo-${displayName}-${uid.slice(0, 5)}`, uid);

  batch.set(doc(db, 'profiles', uid), {
    userId: uid,
    fullName: displayName || 'Amina Al-Mansoor (Demo)',
    photoUrl: AMINA_AVATAR_URL,
    country: 'Syria',
    location: 'Berlin, Germany',
    headline: 'Full-Stack Civic Systems Engineer (Demonstration Profile)',
    bio: 'DEMONSTRATION DATA: Software engineer with experience in resilient logistics systems, TypeScript, React, and Python REST APIs. Seeking European software engineering roles.',
    email,
    phone: '+49 30 0000 0000',
    education: [
      {
        id: 'edu-demo-1',
        institution: 'University of Damascus',
        degree: 'B.Sc. Information Engineering',
        field: 'Software Systems',
        country: 'Syria',
        startYear: '2016',
        endYear: '2020',
      },
    ],
    experience: [
      {
        id: 'exp-demo-1',
        role: 'Systems Developer',
        organization: 'Regional Relief Operations',
        location: 'Amman / Remote',
        startDate: '2021-03',
        endDate: '2024-06',
        summary: 'Developed offline-first clinic inventory tracking and reporting dashboards.',
      },
    ],
    languages: [
      { id: 'lang-1', language: 'Arabic', proficiency: 'Native / Bilingual' },
      { id: 'lang-2', language: 'English', proficiency: 'Professional' },
      { id: 'lang-3', language: 'German', proficiency: 'Conversational' },
    ],
    careerInterests: ['Full-Stack Engineering', 'TypeScript', 'Cloud APIs', 'Civic Tech'],
    shareEnabled: true,
    shareContact: false,
    publicSlug: slug,
    aiSummary:
      'DEMONSTRATION DATA: Evidence-backed portfolio showcasing full-stack web engineering, API design, and international academic training.',
    completionPct: 95,
    isDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const skillItems = [
    {
      name: 'TypeScript & React',
      category: 'technical',
      proficiency: 'advanced',
      evidenceNotes: 'Demonstrated in CivicBridge frontend architecture.',
      assessmentStatus: 'ai_assessed',
      verificationSource: 'ai_assisted',
    },
    {
      name: 'REST API Design',
      category: 'technical',
      proficiency: 'advanced',
      evidenceNotes: 'Built authenticated endpoints and validation middleware.',
      assessmentStatus: 'under_review',
      verificationSource: 'self_declared',
    },
    {
      name: 'Cross-Cultural Technical Documentation',
      category: 'professional',
      proficiency: 'expert',
      evidenceNotes: 'Bilingual system manuals and onboarding guides.',
      assessmentStatus: 'ai_assessed',
      verificationSource: 'ai_assisted',
    },
  ];

  for (const s of skillItems) {
    const sId = makeSafeId('skill');
    batch.set(doc(db, 'candidateSkills', sId), {
      userId: uid,
      name: s.name,
      category: s.category,
      proficiency: s.proficiency,
      evidenceUrl: '',
      evidenceName: '',
      evidenceNotes: s.evidenceNotes,
      assessmentStatus: s.assessmentStatus,
      verificationSource: s.verificationSource,
      aiNotes: 'Demonstration dataset entry.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const qualId = makeSafeId('qual');
  batch.set(doc(db, 'qualifications', qualId), {
    userId: uid,
    title: 'Bachelor of Science in Information Engineering',
    institution: 'University of Damascus',
    country: 'Syria',
    level: 'Bachelor Degree (EQF Level 6)',
    startDate: '2016-09',
    completionDate: '2020-07',
    certificateInfo: 'Official transcript and translated diploma summary (Demonstration Record).',
    supportingDocUrl: '',
    supportingDocName: 'transcript-summary-demo.pdf',
    aiAnalysis: null,
    reviewStatus: 'pending',
    assessorNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const projId = makeSafeId('proj');
  batch.set(doc(db, 'projects', projId), {
    userId: uid,
    title: 'CivicBridge Resource Allocation Platform (Demo)',
    description:
      'DEMONSTRATION PROJECT: Municipal aid coordination and medical supply routing platform built with TypeScript, React, and REST APIs.',
    problemSolved:
      'Dispersed community clinics lacked real-time visibility into urgent supply inventory across districts.',
    proposedSolution:
      'Built an offline-tolerant inventory dashboard with role-based dispatch workflows and bilingual reporting.',
    technologies: ['TypeScript', 'React', 'Node.js', 'Tailwind CSS', 'PostgreSQL'],
    contributions: 'Designed data model, built interactive dispatch UI, and integrated REST validation.',
    githubUrl: 'https://github.com/vercel/next.js',
    liveDemoUrl: 'https://civicbridge-demo.example.org',
    screenshotUrl: CIVIC_BRIDGE_IMAGE_URL,
    skillsDemonstrated: ['TypeScript', 'React', 'System Architecture', 'REST APIs'],
    completionDate: '2025-11',
    isFeatured: true,
    reviewStatus: 'submitted',
    assessorNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const notifId = makeSafeId('notif');
  batch.set(doc(db, 'notifications', notifId), {
    userId: uid,
    title: 'Demonstration Data Loaded',
    message:
      'Sample profile, skills, qualification, and project showcase records were added to your workspace. You can edit or replace them at any time.',
    type: 'system',
    isRead: false,
    linkTab: 'overview',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${uid}`);
  }
}

export async function removeDocument(collectionName: string, docId: string) {
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

export async function markNotificationRead(notifId: string) {
  try {
    await updateDoc(doc(db, 'notifications', notifId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
  }
}

export function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/api/uploads/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export const firestoreCollection = collection;
