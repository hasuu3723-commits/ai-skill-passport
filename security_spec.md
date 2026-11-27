# AI Skill Passport — Firestore Security Specification

## 1. Core Data Invariants
1. **Identity Integrity**: Candidates may only create or modify records whose `userId` matches `request.auth.uid` with `email_verified == true`.
2. **RBAC Anti-Escalation**: New users in `/users/{userId}` can only self-register with `role == 'candidate'`. Only a verified administrator can promote a user to `assessor` or `admin`.
3. **PII Isolation (Split Collection)**: Private contact details (`email`, `phone`) live exclusively in `/users/{userId}` and `/profiles/{userId}`, readable only by the owner or verified administrators/assessors. Public sharing uses `/publicPassports/{slug}` where `shareEnabled == true`, containing only candidate-approved fields.
4. **Immutable Ownership & Timestamps**: `userId` and `createdAt` are immutable after creation; all `createdAt`/`updatedAt` timestamps must match `request.time`.
5. **Strict Payload Boundaries**: Every collection enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, bounded string `.size()`, bounded list `.size()`, and `isValidId()` regex validation on document IDs.
6. **Assessor Authority Separation**: Candidates cannot self-verify skills, qualifications, projects, or evidence (`reviewStatus == 'verified'` or `verificationSource == 'assessor_verified'`). Only verified administrators/assessors can record review decisions in `/assessorReviews` and `/credentialReviews` or update verification status fields.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Role Escalation**: `POST /users/{uid}` with `{"role": "admin"}` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempting `POST /profiles/{uid}` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Profile Read**: Candidate A reading `/profiles/{candidateB}` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Skill**: `POST /candidateSkills/{id}` adding `{"isVerifiedOverride": true}` -> `PERMISSION_DENIED`.
5. **Self-Verification of Skill**: Candidate creating `/candidateSkills/{id}` with `{"verificationSource": "assessor_verified", "assessmentStatus": "verified"}` -> `PERMISSION_DENIED`.
6. **Self-Approval of Qualification**: Candidate updating `/qualifications/{id}` changing `reviewStatus` to `"verified"` -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: Writing document at `/projects/invalid$id!with*bad#chars` or 1.5KB ID -> `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Creating `/projects/{id}` with client-supplied past/future `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
9. **Immutable Owner Tampering**: Updating `/projects/{id}` to reassign `userId` to another UID -> `PERMISSION_DENIED`.
10. **Denial-of-Wallet Oversized Bio**: Writing `/profiles/{uid}` with `bio` > 3000 characters or `careerInterests` > 15 items -> `PERMISSION_DENIED`.
11. **Public Passport Unconsented Scraping**: Reading `/publicPassports/{slug}` when `shareEnabled == false` -> `PERMISSION_DENIED`.
12. **Blanket Collection Listing**: Listing `/qualifications` without filtering by `userId == request.auth.uid` as a non-admin -> `PERMISSION_DENIED`.
