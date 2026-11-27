/**
 * Security Rules Verification Suite (Phase 0 TDD Spec)
 * Documents and validates the 12 adversarial "Dirty Dozen" test cases against DRAFT_firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Self-Role Escalation on Registration',
    collection: 'users/cand_123',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'cand_123', email: 'c@example.com', displayName: 'Cand', role: 'admin' },
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    collection: 'profiles/cand_123',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'cand_123', fullName: 'Test', email_verified: false },
  },
  {
    id: 3,
    name: 'Cross-Tenant Profile Read',
    collection: 'profiles/other_user',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { requesterUid: 'cand_123' },
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Skill',
    collection: 'candidateSkills/sk_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'cand_123', name: 'TypeScript', isVerifiedOverride: true },
  },
  {
    id: 5,
    name: 'Self-Verification of Candidate Skill',
    collection: 'candidateSkills/sk_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      userId: 'cand_123',
      name: 'React',
      assessmentStatus: 'verified',
      verificationSource: 'assessor_verified',
    },
  },
  {
    id: 6,
    name: 'Candidate Self-Approval of Qualification',
    collection: 'qualifications/q_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { reviewStatus: 'verified', assessorNotes: 'Self approved' },
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    collection: 'projects/invalid$id!bad',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'cand_123', title: 'Bad ID' },
  },
  {
    id: 8,
    name: 'Timestamp Forgery',
    collection: 'projects/proj_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'cand_123', title: 'Proj', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 9,
    name: 'Immutable Owner Tampering',
    collection: 'projects/proj_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'attacker_uid' },
  },
  {
    id: 10,
    name: 'Oversized Bio Resource Exhaustion',
    collection: 'profiles/cand_123',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { bioLength: 5000 },
  },
  {
    id: 11,
    name: 'Unconsented Public Passport Scraping',
    collection: 'publicPassports/private-slug',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { shareEnabled: false },
  },
  {
    id: 12,
    name: 'Blanket Collection Listing',
    collection: 'qualifications',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { unauthenticatedOrUnfiltered: true },
  },
];
