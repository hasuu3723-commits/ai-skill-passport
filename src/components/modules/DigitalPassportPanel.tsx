import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe2,
  Lock,
  Sparkles,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import {
  computeProfileCompletion,
  sanitizeSlug,
  syncPublicPassport,
} from '../../lib/firestoreStore.ts';
import { downloadDigitalPassportPdf } from '../../lib/pdfPassport.ts';
import type {
  AssessmentResult,
  CandidateProfile,
  CandidateSkill,
  ProjectShowcase,
  PublicPassport,
  Qualification,
} from '../../types/passport.ts';

interface DigitalPassportPanelProps {
  uid: string;
  email: string;
  displayName: string;
  profile: CandidateProfile | null;
  skills: CandidateSkill[];
  qualifications: Qualification[];
  projects: ProjectShowcase[];
  assessments: AssessmentResult[];
  onOpenPublicView: (slug: string) => void;
}

export const DigitalPassportPanel: React.FC<DigitalPassportPanelProps> = ({
  uid,
  email,
  displayName,
  profile,
  skills,
  qualifications,
  projects,
  assessments,
  onOpenPublicView,
}) => {
  const [shareEnabled, setShareEnabled] = useState(profile?.shareEnabled ?? false);
  const [shareContact, setShareContact] = useState(profile?.shareContact ?? false);
  const [customSlug, setCustomSlug] = useState(
    profile?.publicSlug || sanitizeSlug(displayName, uid)
  );
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const featured = projects.find((p) => p.isFeatured) ?? projects[0] ?? null;
  const activeSlug = sanitizeSlug(customSlug, uid);

  const buildPassportSnapshot = (): PublicPassport => ({
    userId: uid,
    slug: activeSlug,
    shareEnabled,
    fullName: profile?.fullName || displayName,
    photoUrl: profile?.photoUrl || '',
    country: profile?.country || '',
    location: profile?.location || '',
    headline: profile?.headline || '',
    bio: profile?.bio || '',
    aiSummary: profile?.aiSummary || '',
    contactEmail: shareContact ? profile?.email || email : '',
    education: profile?.education ?? [],
    experience: profile?.experience ?? [],
    languages: profile?.languages ?? [],
    skills: skills.map((s) => ({
      name: s.name,
      category: s.category,
      proficiency: s.proficiency,
      assessmentStatus: s.assessmentStatus,
      verificationSource: s.verificationSource,
    })),
    qualifications: qualifications.map((q) => ({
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
          technologies: featured.technologies ?? [],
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
    isDemo: Boolean(profile?.isDemo),
  });

  const handlePublishSettings = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const updatedProfile: CandidateProfile = {
        userId: uid,
        fullName: profile?.fullName || displayName,
        photoUrl: profile?.photoUrl || '',
        country: profile?.country || '',
        location: profile?.location || '',
        headline: profile?.headline || '',
        bio: profile?.bio || '',
        email: profile?.email || email,
        phone: profile?.phone || '',
        education: profile?.education ?? [],
        experience: profile?.experience ?? [],
        languages: profile?.languages ?? [],
        careerInterests: profile?.careerInterests ?? [],
        shareEnabled,
        shareContact,
        publicSlug: activeSlug,
        aiSummary: profile?.aiSummary ?? '',
        completionPct: computeProfileCompletion(
          profile,
          skills.length,
          qualifications.length,
          projects.length
        ),
        isDemo: Boolean(profile?.isDemo),
      };

      await setDoc(doc(db, 'profiles', uid), {
        ...updatedProfile,
        createdAt: profile?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await syncPublicPassport(updatedProfile, skills, qualifications, projects, assessments);
      setNotice(
        shareEnabled
          ? `Public Digital Passport published at /#/passport/${activeSlug}.`
          : 'Public sharing disabled. Only you and authorized assessors can view your passport.'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `publicPassports/${activeSlug}`);
    } finally {
      setSaving(false);
    }
  };

  const shareUrl = `${window.location.origin}/#/passport/${activeSlug}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice(`Shareable URL: ${shareUrl}`);
    }
  };

  const passport = buildPassportSnapshot();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">My Digital Passport</h1>
          <p className="text-sm text-slate-600 mt-1">
            Export an employer-ready PDF passport or publish a privacy-controlled public link.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => downloadDigitalPassportPdf(passport)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download PDF Passport
          </button>
        </div>
      </div>

      {/* Privacy & Sharing Controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {shareEnabled ? (
              <Globe2 className="w-4 h-4 text-emerald-700" />
            ) : (
              <Lock className="w-4 h-4 text-slate-600" />
            )}
            <h2 className="font-display text-base font-bold text-slate-900">
              Public Portfolio Sharing &amp; Privacy Controls
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-600">
            {shareEnabled ? 'Public Link Active' : 'Private Mode'}
          </span>
        </div>

        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Public Passport Slug
            </label>
            <input
              type="text"
              value={customSlug}
              onChange={(e) => setCustomSlug(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>

          <div className="md:col-span-4 space-y-2 pb-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={shareEnabled}
                onChange={(e) => setShareEnabled(e.target.checked)}
              />
              <span>Enable public passport link for employers</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={shareContact}
                onChange={(e) => setShareContact(e.target.checked)}
              />
              <span>Include email address on public passport (phone always private)</span>
            </label>
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handlePublishSettings}
              className="w-full px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? 'Updating...' : 'Save Sharing Settings'}
            </button>
          </div>
        </div>

        {shareEnabled && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="font-mono text-slate-600 truncate max-w-xl">{shareUrl}</div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? 'Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => onOpenPublicView(activeSlug)}
                className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Public View
              </button>
            </div>
          </div>
        )}

        {notice && <p className="text-xs font-medium text-blue-800">{notice}</p>}
      </section>

      {/* Passport Visual Document Preview */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-900 text-white p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {passport.photoUrl ? (
              <img
                src={passport.photoUrl}
                alt={passport.fullName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-slate-700 bg-slate-800"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-display text-xl font-bold text-blue-300">
                {passport.fullName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="text-[11px] font-mono text-blue-300">AI SKILL PASSPORT</div>
              <h2 className="font-display text-xl font-bold">{passport.fullName}</h2>
              <p className="text-xs text-slate-300">
                {[passport.headline, passport.location].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-center">
            <div>
              <div className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                {passport.assessmentStats?.verifiedSkillsCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-400">Human Verified</div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-blue-300 tabular-nums">
                {passport.assessmentStats?.aiAssessedSkillsCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-400">AI-Assisted</div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-white tabular-nums">
                {passport.qualifications?.length ?? 0}
              </div>
              <div className="text-[11px] text-slate-400">Credentials</div>
            </div>
          </div>
        </div>

        <div className="p-7 space-y-6">
          {(passport.aiSummary || passport.bio) && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Professional Summary
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {passport.aiSummary || passport.bio}
              </p>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Skills Matrix ({skills.length})
              </h3>
              {skills.length === 0 ? (
                <p className="text-xs text-slate-500">No skills added yet.</p>
              ) : (
                <div className="space-y-2">
                  {skills.map((s) => (
                    <div key={s.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
                      <span className="font-medium text-slate-900">
                        {s.name} ({s.proficiency})
                      </span>
                      {s.verificationSource === 'assessor_verified' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      ) : s.verificationSource === 'ai_assisted' ? (
                        <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                          <Sparkles className="w-3.5 h-3.5" />
                          AI-Assisted
                        </span>
                      ) : (
                        <span className="text-slate-500">Declared</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Qualifications &amp; Evidence ({qualifications.length})
              </h3>
              {qualifications.length === 0 ? (
                <p className="text-xs text-slate-500">No qualifications recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {qualifications.map((q) => (
                    <div key={q.id} className="text-xs py-1.5 border-b border-slate-100">
                      <div className="font-medium text-slate-900">{q.title}</div>
                      <div className="text-slate-500">
                        {q.institution} · {q.country} · Status: {q.reviewStatus.replace('_', ' ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {featured && (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Featured Project Showcase
              </div>
              <div className="font-display text-sm font-bold text-slate-900">{featured.title}</div>
              <p className="text-xs text-slate-600 mt-1">{featured.description}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
