import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { CheckCircle2, Plus, ShieldCheck, Users } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import { createUserNotification, makeSafeId, normalizeUrl } from '../../lib/firestoreStore.ts';
import type {
  CandidateProfile,
  CandidateSkill,
  LearningOpportunity,
  ProjectShowcase,
  Qualification,
  UserAccount,
  UserRole,
} from '../../types/passport.ts';

interface AdminDashboardPanelProps {
  adminUid: string;
  adminName: string;
  adminEmail: string;
}

export const AdminDashboardPanel: React.FC<AdminDashboardPanelProps> = ({
  adminUid,
  adminName,
}) => {
  const [subTab, setSubTab] = useState<'candidates' | 'qualifications' | 'projects' | 'skills' | 'opportunities'>('qualifications');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [profiles, setProfiles] = useState<CandidateProfile[]>([]);
  const [qualifications, setQualifications] = useState<Qualification[]>([]);
  const [projects, setProjects] = useState<ProjectShowcase[]>([]);
  const [skills, setSkills] = useState<CandidateSkill[]>([]);
  const [opportunities, setOpportunities] = useState<LearningOpportunity[]>([]);
  const [reviewComments, setReviewComments] = useState<Record<string, string>>({});
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Add Learning Opportunity form
  const [oppTitle, setOppTitle] = useState('');
  const [oppProvider, setOppProvider] = useState('');
  const [oppCategory, setOppCategory] = useState('Bridging Course');
  const [oppUrl, setOppUrl] = useState('');
  const [oppCost, setOppCost] = useState('Free for Refugees');
  const [oppDesc, setOppDesc] = useState('');

  useEffect(() => {
    const unsubs = [
      onSnapshot(
        collection(db, 'users'),
        (snap) => setUsers(snap.docs.map((d) => d.data() as UserAccount)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      ),
      onSnapshot(
        collection(db, 'profiles'),
        (snap) => setProfiles(snap.docs.map((d) => d.data() as CandidateProfile)),
        (err) => handleFirestoreError(err, OperationType.LIST, 'profiles')
      ),
      onSnapshot(
        query(collection(db, 'qualifications'), orderBy('updatedAt', 'desc')),
        (snap) =>
          setQualifications(
            snap.docs.map((d) => ({ ...(d.data() as Omit<Qualification, 'id'>), id: d.id }))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'qualifications')
      ),
      onSnapshot(
        query(collection(db, 'projects'), orderBy('updatedAt', 'desc')),
        (snap) =>
          setProjects(
            snap.docs.map((d) => ({ ...(d.data() as Omit<ProjectShowcase, 'id'>), id: d.id }))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'projects')
      ),
      onSnapshot(
        query(collection(db, 'candidateSkills'), orderBy('updatedAt', 'desc')),
        (snap) =>
          setSkills(
            snap.docs.map((d) => ({ ...(d.data() as Omit<CandidateSkill, 'id'>), id: d.id }))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'candidateSkills')
      ),
      onSnapshot(
        collection(db, 'learningOpportunities'),
        (snap) =>
          setOpportunities(
            snap.docs.map((d) => ({ ...(d.data() as Omit<LearningOpportunity, 'id'>), id: d.id }))
          ),
        (err) => handleFirestoreError(err, OperationType.LIST, 'learningOpportunities')
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const handleRoleChange = async (targetUser: UserAccount, nextRole: UserRole) => {
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        role: nextRole,
        updatedAt: serverTimestamp(),
      });
      setActionMsg(`Updated role for ${targetUser.email} to ${nextRole}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const handleQualificationDecision = async (
    q: Qualification,
    decision: 'verified' | 'needs_info' | 'rejected'
  ) => {
    const comments = (reviewComments[q.id] ?? '').trim();
    try {
      await updateDoc(doc(db, 'qualifications', q.id), {
        reviewStatus: decision,
        assessorNotes: comments || `Assessor marked qualification as ${decision}.`,
        updatedAt: serverTimestamp(),
      });

      const revId = makeSafeId('crev');
      await setDoc(doc(db, 'credentialReviews', revId), {
        qualificationId: q.id,
        candidateId: q.userId,
        assessorId: adminUid,
        assessorName: adminName,
        decision,
        equivalencyNotes: comments || 'Reviewed by platform assessor.',
        comments,
        createdAt: serverTimestamp(),
      });

      await createUserNotification(
        q.userId,
        `Qualification ${decision.replace('_', ' ')}`,
        `Assessor reviewed "${q.title}": ${comments || decision}`,
        'credential',
        'qualifications'
      );
      setActionMsg(`Qualification "${q.title}" marked ${decision}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `qualifications/${q.id}`);
    }
  };

  const handleProjectDecision = async (
    p: ProjectShowcase,
    decision: 'verified' | 'needs_revision' | 'rejected'
  ) => {
    const comments = (reviewComments[p.id] ?? '').trim();
    try {
      await updateDoc(doc(db, 'projects', p.id), {
        reviewStatus: decision,
        assessorNotes: comments || `Assessor decision: ${decision}.`,
        updatedAt: serverTimestamp(),
      });

      const revId = makeSafeId('arev');
      await setDoc(doc(db, 'assessorReviews', revId), {
        targetType: 'project',
        targetId: p.id,
        candidateId: p.userId,
        assessorId: adminUid,
        assessorName: adminName,
        decision: decision === 'verified' ? 'approved' : decision === 'rejected' ? 'rejected' : 'needs_revision',
        comments,
        createdAt: serverTimestamp(),
      });

      await createUserNotification(
        p.userId,
        `Project Showcase ${decision.replace('_', ' ')}`,
        `Assessor reviewed "${p.title}": ${comments || decision}`,
        'project',
        'project'
      );
      setActionMsg(`Project "${p.title}" updated to ${decision}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `projects/${p.id}`);
    }
  };

  const handleSkillDecision = async (
    s: CandidateSkill,
    decision: 'verified' | 'rejected'
  ) => {
    const comments = (reviewComments[s.id] ?? '').trim();
    try {
      await updateDoc(doc(db, 'candidateSkills', s.id), {
        assessmentStatus: decision,
        verificationSource: decision === 'verified' ? 'assessor_verified' : 'self_declared',
        aiNotes: comments || (decision === 'verified' ? 'Verified by human assessor.' : 'Evidence insufficient.'),
        updatedAt: serverTimestamp(),
      });

      const revId = makeSafeId('arev');
      await setDoc(doc(db, 'assessorReviews', revId), {
        targetType: 'skill',
        targetId: s.id,
        candidateId: s.userId,
        assessorId: adminUid,
        assessorName: adminName,
        decision: decision === 'verified' ? 'approved' : 'rejected',
        comments,
        createdAt: serverTimestamp(),
      });

      await createUserNotification(
        s.userId,
        `Skill ${decision}: ${s.name}`,
        comments || `Your skill "${s.name}" was marked ${decision} by an assessor.`,
        'assessment',
        'skills'
      );
      setActionMsg(`Skill "${s.name}" marked ${decision}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `candidateSkills/${s.id}`);
    }
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeUrl(oppUrl);
    if (!oppTitle.trim() || !oppProvider.trim() || !safeUrl) {
      setActionMsg('Title, provider, and a valid HTTPS URL are required.');
      return;
    }
    try {
      const oppId = makeSafeId('opp');
      await setDoc(doc(db, 'learningOpportunities', oppId), {
        title: oppTitle.trim().slice(0, 200),
        provider: oppProvider.trim().slice(0, 150),
        category: oppCategory.trim().slice(0, 100),
        format: 'Online',
        duration: 'Self-Paced',
        cost: oppCost.trim().slice(0, 80),
        url: safeUrl,
        targetSkills: [],
        isVerifiedExternal: true,
        region: 'Global',
        description: oppDesc.trim().slice(0, 1500),
        createdAt: serverTimestamp(),
      });
      setOppTitle('');
      setOppProvider('');
      setOppUrl('');
      setOppDesc('');
      setActionMsg('Verified learning opportunity published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'learningOpportunities');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 text-white rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-300 uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Administrator &amp; Assessor Governance Console</span>
          </div>
          <h1 className="font-display text-2xl font-bold">Platform Verification &amp; Oversight</h1>
          <p className="text-xs text-slate-300 mt-1">
            Review candidate profiles, verify qualifications and project evidence, manage
            opportunities, and audit RBAC roles.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-4 text-center shrink-0">
          <div>
            <div className="font-mono text-lg font-bold tabular-nums">{users.length}</div>
            <div className="text-[11px] text-slate-400">Users</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold tabular-nums">{qualifications.length}</div>
            <div className="text-[11px] text-slate-400">Credentials</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold tabular-nums">{projects.length}</div>
            <div className="text-[11px] text-slate-400">Projects</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold tabular-nums">{skills.length}</div>
            <div className="text-[11px] text-slate-400">Skills</div>
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {[
          { id: 'qualifications', label: `Qualifications (${qualifications.length})` },
          { id: 'projects', label: `Projects (${projects.length})` },
          { id: 'skills', label: `Skills (${skills.length})` },
          { id: 'candidates', label: `Candidates (${profiles.length})` },
          { id: 'opportunities', label: `Opportunities (${opportunities.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as typeof subTab)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {actionMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 font-medium">
          {actionMsg}
        </div>
      )}

      {subTab === 'qualifications' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Qualification Review Queue
          </h2>
          {qualifications.length === 0 ? (
            <p className="text-xs text-slate-500">No qualifications submitted yet.</p>
          ) : (
            <div className="space-y-4">
              {qualifications.map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-slate-900">{q.title}</div>
                      <div className="text-xs text-slate-600">
                        {q.institution} · {q.country} · {q.level} · User:{' '}
                        <span className="font-mono">{q.userId.slice(0, 10)}</span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold capitalize text-blue-700">
                      {q.reviewStatus.replace('_', ' ')}
                    </span>
                  </div>
                  {q.supportingDocUrl && (
                    <a
                      href={q.supportingDocUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs text-blue-700 hover:underline font-medium"
                    >
                      Inspect Supporting Document
                    </a>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={reviewComments[q.id] ?? q.assessorNotes ?? ''}
                      onChange={(e) =>
                        setReviewComments((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Assessor comment / equivalency note..."
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleQualificationDecision(q, 'verified')}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQualificationDecision(q, 'needs_info')}
                        className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 rounded-lg hover:bg-amber-200"
                      >
                        Request Info
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQualificationDecision(q, 'rejected')}
                        className="px-3 py-1.5 text-xs font-semibold text-red-800 bg-red-100 rounded-lg hover:bg-red-200"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {subTab === 'projects' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Project Showcase &amp; Evidence Review
          </h2>
          {projects.length === 0 ? (
            <p className="text-xs text-slate-500">No projects submitted yet.</p>
          ) : (
            <div className="space-y-4">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-slate-900">{p.title}</div>
                      <div className="text-xs text-slate-600">{p.description.slice(0, 180)}</div>
                    </div>
                    <span className="text-xs font-semibold capitalize text-blue-700">
                      {p.reviewStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.githubUrl && (
                      <a
                        href={p.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        GitHub Repo
                      </a>
                    )}
                    {p.liveDemoUrl && (
                      <a
                        href={p.liveDemoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        Live Demo
                      </a>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={reviewComments[p.id] ?? p.assessorNotes ?? ''}
                      onChange={(e) =>
                        setReviewComments((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="Assessor verification notes..."
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleProjectDecision(p, 'verified')}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                      >
                        Verify Project
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleProjectDecision(p, 'needs_revision')}
                        className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 rounded-lg hover:bg-amber-200"
                      >
                        Needs Revision
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleProjectDecision(p, 'rejected')}
                        className="px-3 py-1.5 text-xs font-semibold text-red-800 bg-red-100 rounded-lg hover:bg-red-200"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {subTab === 'skills' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Skill Evidence Verification
          </h2>
          {skills.length === 0 ? (
            <p className="text-xs text-slate-500">No candidate skills submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {skills.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-slate-900">
                      {s.name} ({s.proficiency})
                    </div>
                    <div className="text-xs text-slate-600">
                      {s.evidenceNotes || 'No evidence description'} · Status:{' '}
                      <span className="font-medium">{s.assessmentStatus}</span>
                    </div>
                    {s.evidenceUrl && (
                      <a
                        href={s.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-blue-700 hover:underline"
                      >
                        Open Evidence
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="text"
                      value={reviewComments[s.id] ?? ''}
                      onChange={(e) =>
                        setReviewComments((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                      placeholder="Optional note..."
                      className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSkillDecision(s, 'verified')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSkillDecision(s, 'rejected')}
                      className="px-3 py-1.5 text-xs font-semibold text-red-800 bg-red-100 rounded-lg hover:bg-red-200"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {subTab === 'candidates' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Registered Users &amp; Candidate Profiles
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {users.map((u) => {
              const p = profiles.find((prof) => prof.userId === u.uid);
              return (
                <div
                  key={u.uid}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {p?.fullName || u.displayName} ({u.email})
                    </div>
                    <div className="text-slate-500">
                      {p?.location || 'Location unset'} · Profile Completion:{' '}
                      <span className="font-mono tabular-nums">{p?.completionPct ?? 0}%</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-500">Role:</span>
                    <select
                      value={u.role}
                      onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                      className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="candidate">candidate</option>
                      <option value="assessor">assessor</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {subTab === 'opportunities' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="font-display text-base font-bold text-slate-900">
            Add Verified External Learning Opportunity
          </h2>
          <form onSubmit={handleCreateOpportunity} className="grid md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={oppTitle}
              onChange={(e) => setOppTitle(e.target.value)}
              placeholder="Program Title"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              value={oppProvider}
              onChange={(e) => setOppProvider(e.target.value)}
              placeholder="Provider (e.g. UNHCR, Coursera, Kiron)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={oppCategory}
              onChange={(e) => setOppCategory(e.target.value)}
              placeholder="Category"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="url"
              required
              value={oppUrl}
              onChange={(e) => setOppUrl(e.target.value)}
              placeholder="https://official-program-url.org"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={oppCost}
              onChange={(e) => setOppCost(e.target.value)}
              placeholder="Cost / Scholarship info"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={oppDesc}
              onChange={(e) => setOppDesc(e.target.value)}
              placeholder="Short description"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Publish Verified Opportunity
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
};
