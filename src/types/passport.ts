export type UserRole = 'candidate' | 'assessor' | 'admin';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field: string;
  country: string;
  startYear: string;
  endYear: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  location: string;
  startDate: string;
  endDate: string;
  summary: string;
}

export interface LanguageItem {
  id: string;
  language: string;
  proficiency: 'Basic' | 'Conversational' | 'Professional' | 'Native / Bilingual';
}

export interface CandidateProfile {
  userId: string;
  fullName: string;
  photoUrl?: string;
  country?: string;
  location?: string;
  headline?: string;
  bio?: string;
  email: string;
  phone?: string;
  education?: EducationItem[];
  experience?: ExperienceItem[];
  languages?: LanguageItem[];
  careerInterests?: string[];
  shareEnabled: boolean;
  shareContact: boolean;
  publicSlug: string;
  aiSummary?: string;
  completionPct: number;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicPassport {
  userId: string;
  slug: string;
  shareEnabled: boolean;
  fullName: string;
  photoUrl?: string;
  country?: string;
  location?: string;
  headline?: string;
  bio?: string;
  aiSummary?: string;
  contactEmail?: string;
  education?: EducationItem[];
  experience?: ExperienceItem[];
  languages?: LanguageItem[];
  skills?: Array<{
    name: string;
    category: string;
    proficiency: string;
    assessmentStatus: string;
    verificationSource: string;
  }>;
  qualifications?: Array<{
    title: string;
    institution: string;
    country: string;
    level: string;
    completionDate?: string;
    reviewStatus: string;
  }>;
  featuredProject?: {
    title: string;
    description: string;
    technologies?: string[];
    githubUrl?: string;
    liveDemoUrl?: string;
    screenshotUrl?: string;
    reviewStatus?: string;
  } | null;
  assessmentStats?: {
    completedCount: number;
    verifiedSkillsCount: number;
    aiAssessedSkillsCount: number;
  };
  isDemo?: boolean;
  updatedAt?: unknown;
}

export interface QualificationAiAnalysis {
  classification: string;
  informationAnalysis: string;
  comparisonAssistance: string;
  missingDocuments: string[];
  recognitionPathways: string[];
  bridgingRecommendations: string[];
  disclaimer: string;
}

export interface Qualification {
  id: string;
  userId: string;
  title: string;
  institution: string;
  country: string;
  level: string;
  startDate?: string;
  completionDate?: string;
  certificateInfo?: string;
  supportingDocUrl?: string;
  supportingDocName?: string;
  aiAnalysis?: QualificationAiAnalysis | null;
  reviewStatus: 'pending' | 'under_review' | 'verified' | 'needs_info' | 'rejected';
  assessorNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CandidateSkill {
  id: string;
  userId: string;
  name: string;
  category: 'technical' | 'professional' | 'language' | 'domain';
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  evidenceUrl?: string;
  evidenceName?: string;
  evidenceNotes?: string;
  assessmentStatus: 'not_started' | 'ai_assessed' | 'under_review' | 'verified' | 'rejected';
  verificationSource: 'self_declared' | 'ai_assisted' | 'assessor_verified';
  aiNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectShowcase {
  id: string;
  userId: string;
  title: string;
  description: string;
  problemSolved?: string;
  proposedSolution?: string;
  technologies?: string[];
  contributions?: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  screenshotUrl?: string;
  skillsDemonstrated?: string[];
  completionDate?: string;
  isFeatured: boolean;
  reviewStatus: 'draft' | 'submitted' | 'under_review' | 'verified' | 'needs_revision' | 'rejected';
  assessorNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectEvidence {
  id: string;
  userId: string;
  projectId: string;
  title: string;
  fileType?: string;
  fileUrl?: string;
  notes?: string;
  status: 'submitted' | 'approved' | 'rejected';
  createdAt?: unknown;
}

export interface GithubRepositoryRecord {
  id: string;
  userId: string;
  projectId?: string;
  repoUrl: string;
  owner: string;
  name: string;
  description?: string;
  languages?: Record<string, number>;
  readmeExcerpt?: string;
  fileTree?: string[];
  stars?: number;
  defaultBranch?: string;
  repoUpdatedAt?: string;
  createdAt?: unknown;
}

export interface RepositoryAnalysisRecord {
  id: string;
  userId: string;
  repoId: string;
  projectId?: string;
  summary: string;
  architectureNotes?: string;
  detectedSkills?: string[];
  proficiencyCaveat: string;
  verificationChecklist?: string[];
  createdAt?: unknown;
}

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface MicroAssessment {
  id: string;
  title: string;
  category: string;
  skillArea: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  durationMinutes: number;
  description: string;
  questions: AssessmentQuestion[];
  isPublic: boolean;
}

export type TrackingStatus = 'not_started' | 'in_progress' | 'submitted' | 'under_review' | 'completed';

export interface AssessmentResult {
  id: string;
  userId: string;
  assessmentId: string;
  assessmentTitle: string;
  status: TrackingStatus;
  score: number;
  maxScore: number;
  submissionNotes?: string;
  aiFeedback?: string;
  assessorDecision?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BridgingRecommendation {
  id: string;
  userId: string;
  missingCompetency: string;
  priority: 'high' | 'medium' | 'low';
  pathwayType?: string;
  recommendedCourse: string;
  provider?: string;
  estimatedWeeks?: number;
  rationale?: string;
  createdAt?: unknown;
}

export interface LearningOpportunity {
  id: string;
  title: string;
  provider: string;
  category: string;
  format?: string;
  duration?: string;
  cost?: string;
  url: string;
  targetSkills?: string[];
  isVerifiedExternal: boolean;
  region?: string;
  description?: string;
  createdAt?: unknown;
}

export interface OpportunityApplication {
  id: string;
  userId: string;
  opportunityId: string;
  opportunityTitle: string;
  provider: string;
  status: TrackingStatus;
  referralStatus: 'none' | 'requested' | 'referred' | 'confirmed';
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'assessment' | 'credential' | 'project' | 'bridging' | 'system';
  isRead: boolean;
  linkTab?: string;
  createdAt?: unknown;
}

export interface AssessorReview {
  id: string;
  targetType: 'project' | 'skill' | 'qualification' | 'evidence' | 'profile';
  targetId: string;
  candidateId: string;
  assessorId: string;
  assessorName: string;
  decision: 'approved' | 'rejected' | 'needs_revision';
  comments?: string;
  createdAt?: unknown;
}

export interface CredentialReview {
  id: string;
  qualificationId: string;
  candidateId: string;
  assessorId: string;
  assessorName: string;
  decision: 'verified' | 'needs_info' | 'rejected';
  equivalencyNotes?: string;
  comments?: string;
  createdAt?: unknown;
}

export type DashboardTab =
  | 'overview'
  | 'profile'
  | 'qualifications'
  | 'skills'
  | 'project'
  | 'github'
  | 'assessment'
  | 'credential-mapper'
  | 'bridging'
  | 'passport'
  | 'notifications'
  | 'settings'
  | 'admin';
