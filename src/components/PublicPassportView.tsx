import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderGit2,
  Github,
  Globe2,
  Mail,
  MapPin,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DEMO_PASSPORTS } from '../data/catalogs.ts';
import { db } from '../lib/firebase.ts';
import { downloadDigitalPassportPdf } from '../lib/pdfPassport.ts';
import type { PublicPassport } from '../types/passport.ts';

interface PublicPassportViewProps {
  slug: string;
  initialDemo?: PublicPassport | null;
  onBack: () => void;
}

export const PublicPassportView: React.FC<PublicPassportViewProps> = ({
  slug,
  initialDemo,
  onBack,
}) => {
  const [passport, setPassport] = useState<PublicPassport | null>(initialDemo ?? null);
  const [loading, setLoading] = useState(!initialDemo);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const demoMatch = DEMO_PASSPORTS.find((d) => d.slug === slug);
    if (demoMatch) {
      setPassport(demoMatch);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    async function loadPublicPassport() {
      setLoading(true);
      setError(null);
      try {
        const snap = await getDoc(doc(db, 'publicPassports', slug));
        if (cancelled) return;
        if (!snap.exists()) {
          setError('This public passport was not found or sharing has been disabled by the candidate.');
          setPassport(null);
        } else {
          setPassport(snap.data() as PublicPassport);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? 'This passport is private or unavailable for public viewing.'
              : 'Unable to load public passport.'
          );
          setPassport(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadPublicPassport();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="text-xs font-mono text-slate-500 truncate">
            AI Skill Passport · /passport/{slug}
          </div>
          {passport && (
            <button
              type="button"
              onClick={() => downloadDigitalPassportPdf(passport)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {loading && (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Loading verified public passport...
          </div>
        )}

        {!loading && error && (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto mb-3" />
            <h1 className="font-display text-xl font-bold text-slate-900 mb-2">
              Passport Unavailable
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">{error}</p>
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Return Home
            </button>
          </div>
        )}

        {!loading && passport && (
          <div className="space-y-6">
            {passport.isDemo && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-xs text-amber-900 flex items-center justify-between gap-4">
                <span>
                  <strong>Demonstration Data:</strong> This sample portfolio illustrates how
                  verified skills, AI-assisted indicators, and qualifications appear to employers.
                </span>
                <span className="font-mono shrink-0">DEMO-RECORD</span>
              </div>
            )}

            {/* Identity Card */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-900 text-white px-7 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-center gap-5">
                  {passport.photoUrl ? (
                    <img
                      src={passport.photoUrl}
                      alt={passport.fullName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-xl object-cover border border-slate-700 bg-slate-800 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-display text-2xl font-bold text-blue-300 shrink-0">
                      {passport.fullName?.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-mono text-blue-300 mb-1">
                      AI SKILL PASSPORT · PUBLIC RECORD
                    </div>
                    <h1 className="font-display text-2xl font-bold text-white">
                      {passport.fullName}
                    </h1>
                    {passport.headline && (
                      <p className="text-sm text-slate-300 mt-0.5">{passport.headline}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mt-2">
                      {(passport.location || passport.country) && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {[passport.location, passport.country].filter(Boolean).join(' · ')}
                        </span>
                      )}
                      {passport.contactEmail && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5" />
                          {passport.contactEmail}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {passport.assessmentStats && (
                  <div className="grid grid-cols-3 gap-4 border-t sm:border-t-0 sm:border-l border-slate-800 pt-4 sm:pt-0 sm:pl-6 text-center shrink-0">
                    <div>
                      <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums">
                        {passport.assessmentStats.verifiedSkillsCount}
                      </div>
                      <div className="text-[11px] text-slate-400">Verified</div>
                    </div>
                    <div>
                      <div className="font-mono text-xl font-bold text-blue-300 tabular-nums">
                        {passport.assessmentStats.aiAssessedSkillsCount}
                      </div>
                      <div className="text-[11px] text-slate-400">AI-Assisted</div>
                    </div>
                    <div>
                      <div className="font-mono text-xl font-bold text-white tabular-nums">
                        {passport.assessmentStats.completedCount}
                      </div>
                      <div className="text-[11px] text-slate-400">Assessments</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-7 space-y-6">
                {(passport.aiSummary || passport.bio) && (
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Professional Summary
                    </h2>
                    {passport.bio && (
                      <p className="text-sm text-slate-700 leading-relaxed mb-3">{passport.bio}</p>
                    )}
                    {passport.aiSummary && (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mb-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>AI-Generated Competency Summary (Advisory)</span>
                        </div>
                        <p className="leading-relaxed">{passport.aiSummary}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Skills Verification Matrix */}
            {passport.skills && passport.skills.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-xl p-7">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Skills &amp; Evidence Verification
                  </h2>
                  <div className="text-xs text-slate-500">
                    Human Assessor Verified vs. AI-Assisted Indicators
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {passport.skills.map((skill, idx) => (
                    <div
                      key={`${skill.name}-${idx}`}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-sm text-slate-900">{skill.name}</div>
                        <div className="text-xs text-slate-500 capitalize">
                          {skill.category} · Proficiency: {skill.proficiency}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-medium">
                        {skill.verificationSource === 'assessor_verified' ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" />
                            Human Assessor Verified
                          </span>
                        ) : skill.verificationSource === 'ai_assisted' ? (
                          <span className="inline-flex items-center gap-1.5 text-blue-700">
                            <Sparkles className="w-4 h-4" />
                            AI-Assisted Indicator
                          </span>
                        ) : (
                          <span className="text-slate-600">Candidate Self-Declared</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Featured Project Showcase */}
            {passport.featuredProject && (
              <section className="bg-white border border-slate-200 rounded-xl p-7">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <FolderGit2 className="w-5 h-5 text-blue-700" />
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Featured Project Showcase
                    </h2>
                  </div>
                  {passport.featuredProject.reviewStatus && (
                    <span className="text-xs font-medium text-slate-600 capitalize">
                      Review status: {passport.featuredProject.reviewStatus.replace('_', ' ')}
                    </span>
                  )}
                </div>

                <div className="grid md:grid-cols-12 gap-6 items-start">
                  {passport.featuredProject.screenshotUrl && (
                    <div className="md:col-span-5 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={passport.featuredProject.screenshotUrl}
                        alt={passport.featuredProject.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-48 object-cover"
                      />
                    </div>
                  )}
                  <div className={passport.featuredProject.screenshotUrl ? 'md:col-span-7' : 'md:col-span-12'}>
                    <h3 className="font-display text-base font-bold text-slate-900 mb-2">
                      {passport.featuredProject.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-3">
                      {passport.featuredProject.description}
                    </p>
                    {passport.featuredProject.technologies &&
                      passport.featuredProject.technologies.length > 0 && (
                        <div className="text-xs text-slate-500 mb-4">
                          Stack: {passport.featuredProject.technologies.join(' · ')}
                        </div>
                      )}
                    <div className="flex flex-wrap items-center gap-3">
                      {passport.featuredProject.githubUrl && (
                        <a
                          href={passport.featuredProject.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors"
                        >
                          <Github className="w-3.5 h-3.5" />
                          GitHub Repository
                        </a>
                      )}
                      {passport.featuredProject.liveDemoUrl && (
                        <a
                          href={passport.featuredProject.liveDemoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Live Demonstration
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Qualifications & Background */}
            <div className="grid md:grid-cols-2 gap-6">
              {passport.qualifications && passport.qualifications.length > 0 && (
                <section className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Award className="w-4 h-4 text-blue-700" />
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Qualifications
                    </h2>
                  </div>
                  <div className="space-y-4">
                    {passport.qualifications.map((q, i) => (
                      <div key={i} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                        <div className="font-medium text-sm text-slate-900">{q.title}</div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          {q.institution} · {q.country}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {q.level} · Status: {q.reviewStatus.replace('_', ' ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                {passport.languages && passport.languages.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Globe2 className="w-4 h-4 text-blue-700" />
                      <h2 className="font-display text-base font-bold text-slate-900">Languages</h2>
                    </div>
                    <div className="space-y-1 text-sm text-slate-700">
                      {passport.languages.map((lang, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>{lang.language}</span>
                          <span className="text-xs text-slate-500">{lang.proficiency}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {passport.experience && passport.experience.length > 0 && (
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 mb-2">
                      Experience
                    </h2>
                    <div className="space-y-3">
                      {passport.experience.map((exp, idx) => (
                        <div key={idx}>
                          <div className="font-medium text-sm text-slate-900">
                            {exp.role} · {exp.organization}
                          </div>
                          <div className="text-xs text-slate-500">
                            {exp.location} · {exp.startDate} – {exp.endDate}
                          </div>
                          {exp.summary && (
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {exp.summary}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
