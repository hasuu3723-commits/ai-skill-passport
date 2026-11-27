import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  FileText,
  FolderGit2,
  Github,
  Globe2,
  ShieldCheck,
} from 'lucide-react';
import { DEMO_PASSPORTS, HERO_IMAGE_URL } from '../data/catalogs.ts';
import type { PublicPassport } from '../types/passport.ts';

interface LandingPageProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
  onViewPublicPassport: (slug: string, demoPassport?: PublicPassport) => void;
  isSignedIn: boolean;
  onOpenDashboard: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onSignIn,
  signingIn,
  authError,
  onViewPublicPassport,
  isSignedIn,
  onOpenDashboard,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AI Skill Passport
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#modules" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Modules
            </a>
            <a href="#showcase" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Project Showcase
            </a>
            <a href="#verification" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Verification
            </a>
            <a href="#demo-passports" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Public Demo
            </a>
          </nav>

          <div className="shrink-0">
            {isSignedIn ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                Open Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {signingIn ? 'Connecting...' : 'Sign In with Google'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase mb-3">
                Portable Talent &amp; Credential Recognition Platform
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.1] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Prove your real skills across borders with verifiable evidence.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-7">
                Designed for refugees, displaced professionals, and international job seekers.
                Document academic qualifications, connect public GitHub repositories, receive
                transparent AI-assisted competency reports, and share a verified digital passport
                with employers worldwide.
              </p>

              {authError && (
                <div className="mb-5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800">
                  {authError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                {isSignedIn ? (
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    Go to Workspace
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={signingIn}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    {signingIn ? 'Signing in...' : 'Create Your Skill Passport'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                <a
                  href="#demo-passports"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  Inspect Demo Passport
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>AI-assisted analysis separated from human verification</span>
                <span aria-hidden="true">·</span>
                <span>Privacy-first public sharing</span>
                <span aria-hidden="true">·</span>
                <span>Instant PDF passport export</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-200 relative">
                <img
                  src={HERO_IMAGE_URL}
                  alt="Diverse software engineers and international specialists collaborating in a sunlit modern workspace"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Structured Capability Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1">Integrated Modules</div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">3 Core</div>
              <div className="text-xs text-slate-600 mt-1">Passport · Credentials · Bridging</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1">Repository Evidence</div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">GitHub API</div>
              <div className="text-xs text-slate-600 mt-1">Live language, README &amp; tree scan</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1">Human Governance</div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">Assessor RBAC</div>
              <div className="text-xs text-slate-600 mt-1">Independent qualification review</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1">Employer Portability</div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">PDF + Link</div>
              <div className="text-xs text-slate-600 mt-1">Consent-controlled public record</div>
            </div>
          </div>
        </section>

        {/* Three Integrated Modules */}
        <section id="modules" className="border-t border-slate-200 bg-white py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase mb-2">
                Platform Architecture
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                Three connected modules built for recognition and mobility.
              </h2>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <article className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-4">
                    <span>01. Module One</span>
                    <ShieldCheck className="w-4 h-4 text-blue-700" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 mb-2">
                    AI Skill Passport
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    Build a structured professional profile with education, experience, languages,
                    and categorized technical or workplace skills backed by uploaded evidence and
                    AI competency summaries.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">
                  Outputs: Verifiable PDF Passport · Consented Public URL
                </div>
              </article>

              <article className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-4">
                    <span>02. Module Two</span>
                    <Award className="w-4 h-4 text-blue-700" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 mb-2">
                    Credential Mapper
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    Record international degrees and vocational certificates, attach supporting
                    documents, receive AI classification &amp; missing-document checklists, and
                    submit records for human assessor verification.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">
                  Safeguard: AI guidance explicitly separated from formal equivalency
                </div>
              </article>

              <article className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-4">
                    <span>03. Module Three</span>
                    <Compass className="w-4 h-4 text-blue-700" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 mb-2">
                    Bridging &amp; Assessment Support
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    Identify missing competencies through interactive micro-assessments, browse
                    verified external scholarships and bridging courses (Kiron, Coursera/UNHCR,
                    ENIC-NARIC, UNESCO), and track referrals from start to completion.
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">
                  Tracking: Not started · In progress · Submitted · Under review · Completed
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Project Showcase + Verification */}
        <section id="showcase" className="border-t border-slate-200 bg-slate-50 py-16">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-7">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-2">
                <FolderGit2 className="w-4 h-4" />
                <span>My Project Showcase &amp; GitHub Integration</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 mb-3">
                Turn real engineering repositories into structured proof of work.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Candidates submit a featured project detailing the problem solved, proposed
                solution, personal contributions, live demonstration link, and supporting evidence.
                Our backend connects directly to the GitHub REST API to inspect languages, README
                documentation, and file architecture—producing an objective AI-assisted technical
                review while reserving final verification for human assessors.
              </p>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                    <Github className="w-4 h-4 text-slate-700" />
                    Live Repository Validation
                  </div>
                  <p className="text-xs text-slate-600">
                    Retrieves real repository metadata, byte-weighted language distribution, and
                    file structure from public GitHub URLs.
                  </p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-700" />
                    Proficiency Integrity Guard
                  </div>
                  <p className="text-xs text-slate-600">
                    Every repository report displays an explicit notice that code hosting alone
                    does not establish full proficiency without practical assessment.
                  </p>
                </div>
              </div>
            </div>

            <div id="verification" className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-7">
              <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-2">
                Trust &amp; Governance Model
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 mb-4">
                Clear separation between AI indicators and verified credentials
              </h3>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Self-Declared vs. AI-Assisted:</strong>{' '}
                    AI-generated competency insights are clearly marked as advisory indicators.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Human Assessor Verification:</strong>{' '}
                    Authorized assessors review documents, projects, and evidence through a dedicated
                    administrator console.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Candidate Privacy Controls:</strong>{' '}
                    Private contact details remain locked unless a candidate explicitly enables public
                    passport sharing.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Live Demonstration Passports */}
        <section id="demo-passports" className="border-t border-slate-200 bg-white py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase mb-2">
                  Demonstration Data · Public Portfolio Preview
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                  Explore sample Digital Skill Passports
                </h2>
              </div>
              <p className="text-xs text-slate-500 max-w-sm">
                The profiles below are clearly labeled demonstration records showing how employers
                view shared candidate portfolios and export PDF passports.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {DEMO_PASSPORTS.map((demo) => (
                <div
                  key={demo.slug}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-amber-800 font-medium mb-4">
                      <span>Demonstration Record</span>
                      <span>
                        {demo.assessmentStats?.verifiedSkillsCount ?? 0} Assessor-Verified Skills
                      </span>
                    </div>

                    <div className="flex items-center gap-4 mb-4">
                      <img
                        src={demo.photoUrl}
                        alt={demo.fullName}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-slate-200 shrink-0"
                      />
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {demo.fullName}
                        </h3>
                        <p className="text-sm text-slate-700">{demo.headline}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {demo.location} · Origin: {demo.country}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed mb-4">{demo.bio}</p>

                    <div className="text-xs text-slate-500">
                      Featured Project:{' '}
                      <span className="font-medium text-slate-800">
                        {demo.featuredProject?.title}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Globe2 className="w-3.5 h-3.5" />
                      <span className="font-mono">/passport/{demo.slug}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewPublicPassport(demo.slug, demo)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      Open Public Passport
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="font-medium text-slate-700">
            AI Skill Passport — Digital Skills Verification &amp; Credential Mobility Platform
          </div>
          <div className="flex items-center gap-5">
            <span>Privacy-Gated Public Sharing</span>
            <span aria-hidden="true">·</span>
            <span>AI Advisory Disclaimers Enforced</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
