import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  FolderGit2,
  Sparkles,
} from 'lucide-react';
import { VERIFIED_LEARNING_OPPORTUNITIES } from '../../data/catalogs.ts';
import { loadDemonstrationDataForUser } from '../../lib/firestoreStore.ts';
import type {
  AssessmentResult,
  CandidateProfile,
  CandidateSkill,
  DashboardTab,
  NotificationItem,
  OpportunityApplication,
  ProjectShowcase,
  Qualification,
} from '../../types/passport.ts';

interface OverviewPanelProps {
  uid: string;
  email: string;
  displayName: string;
  profile: CandidateProfile | null;
  skills: CandidateSkill[];
  qualifications: Qualification[];
  projects: ProjectShowcase[];
  assessments: AssessmentResult[];
  applications: OpportunityApplication[];
  notifications: NotificationItem[];
  completionPct: number;
  onNavigate: (tab: DashboardTab) => void;
  onOpenAiAssistant: () => void;
}

export const OverviewPanel: React.FC<OverviewPanelProps> = ({
  uid,
  email,
  displayName,
  profile,
  skills,
  qualifications,
  projects,
  assessments,
  applications,
  notifications,
  completionPct,
  onNavigate,
  onOpenAiAssistant,
}) => {
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const featuredProject = projects.find((p) => p.isFeatured) ?? projects[0] ?? null;
  const verifiedSkillsCount = skills.filter((s) => s.verificationSource === 'assessor_verified').length;
  const aiSkillsCount = skills.filter((s) => s.verificationSource === 'ai_assisted').length;
  const completedAssessments = assessments.filter((a) => a.status === 'completed').length;

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    setDemoNotice(null);
    try {
      await loadDemonstrationDataForUser(uid, email, displayName);
      setDemoNotice('Demonstration records loaded. Explore any module in the sidebar to edit or verify.');
    } catch (err) {
      setDemoNotice(err instanceof Error ? err.message : 'Unable to load demonstration data.');
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1">
            Candidate Workspace
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Welcome, {profile?.fullName || displayName}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Manage your portable skills record, submit qualifications for mapping, connect a GitHub
            project showcase, and export your verified digital passport.
          </p>
          {profile?.isDemo && (
            <p className="text-xs text-amber-800 mt-2 font-medium">
              Demonstration Data Active — You can edit every field or replace with your own records.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {skills.length === 0 && qualifications.length === 0 && projects.length === 0 && (
            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={loadingDemo}
              className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {loadingDemo ? 'Loading Demo...' : 'Load Demonstration Data'}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAiAssistant}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Open AI Assistant
          </button>
        </div>
      </section>

      {demoNotice && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-3 text-xs text-blue-900">
          {demoNotice}
        </div>
      )}

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Profile Completion</span>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-blue-700 hover:underline font-medium"
            >
              Edit
            </button>
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mb-2">
            {completionPct}%
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-700 transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Recorded Skills</span>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="text-blue-700 hover:underline font-medium"
            >
              Manage
            </button>
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {skills.length}
          </div>
          <div className="text-xs text-slate-500 mt-2 tabular-nums">
            {verifiedSkillsCount} verified · {aiSkillsCount} AI-assisted
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Qualifications</span>
            <button
              type="button"
              onClick={() => onNavigate('qualifications')}
              className="text-blue-700 hover:underline font-medium"
            >
              Open
            </button>
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {qualifications.length}
          </div>
          <div className="text-xs text-slate-500 mt-2 tabular-nums">
            {qualifications.filter((q) => q.reviewStatus === 'verified').length} assessor verified
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Project Showcase</span>
            <button
              type="button"
              onClick={() => onNavigate('project')}
              className="text-blue-700 hover:underline font-medium"
            >
              View
            </button>
          </div>
          <div className="font-display text-lg font-bold text-slate-900 capitalize truncate">
            {featuredProject ? featuredProject.reviewStatus.replace('_', ' ') : 'Not Submitted'}
          </div>
          <div className="text-xs text-slate-500 mt-2 truncate">
            {featuredProject ? featuredProject.title : 'Submit 1 featured project'}
          </div>
        </div>
      </section>

      {/* Assessment Progress + Quick Module Links */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Verification &amp; Assessment Progress
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track portfolio readiness across modules
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              Open Assessments
            </button>
          </div>

          <div className="space-y-4">
            {[
              {
                label: 'Profile Completeness',
                value: completionPct,
                detail: `${completionPct}% fields populated`,
              },
              {
                label: 'Micro-Assessments Completed',
                value: Math.min(100, Math.round((completedAssessments / 4) * 100)),
                detail: `${completedAssessments} of 4 standard checks`,
              },
              {
                label: 'Skills with Evidence or AI Review',
                value:
                  skills.length > 0
                    ? Math.round(
                        (skills.filter((s) => s.assessmentStatus !== 'not_started' || s.evidenceUrl || s.evidenceNotes).length /
                          skills.length) *
                          100
                      )
                    : 0,
                detail: `${skills.filter((s) => s.evidenceUrl || s.evidenceNotes).length} with supporting evidence`,
              },
              {
                label: 'Bridging Applications Tracked',
                value: Math.min(100, applications.length * 33),
                detail: `${applications.length} active opportunity tracker(s)`,
              },
            ].map((bar) => (
              <div key={bar.label}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-800">{bar.label}</span>
                  <span className="text-slate-500 tabular-nums">{bar.detail}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-900 transition-all duration-300"
                    style={{ width: `${bar.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 grid sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('project')}
              className="p-3.5 text-left rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <FolderGit2 className="w-4 h-4 text-blue-700 mb-1.5" />
              <div className="text-xs font-semibold text-slate-900">Project Showcase</div>
              <div className="text-[11px] text-slate-500">GitHub &amp; evidence</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('credential-mapper')}
              className="p-3.5 text-left rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <Award className="w-4 h-4 text-blue-700 mb-1.5" />
              <div className="text-xs font-semibold text-slate-900">Credential Mapper</div>
              <div className="text-[11px] text-slate-500">Equivalency pathways</div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('passport')}
              className="p-3.5 text-left rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-1.5" />
              <div className="text-xs font-semibold text-slate-900">Digital Passport</div>
              <div className="text-[11px] text-slate-500">PDF &amp; public link</div>
            </button>
          </div>
        </section>

        {/* Recent Activities & Notifications */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Recent Activity</h2>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                All Notifications
              </button>
            </div>
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                No activity recorded yet. Save your profile, add a skill, or analyze a GitHub
                repository to populate your activity log.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.slice(0, 5).map((item) => (
                  <div key={item.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                      {!item.isRead && (
                        <span className="text-[11px] font-medium text-blue-700">New</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Recommended Verified Learning Opportunities */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-blue-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Verified Bridging &amp; Learning Opportunities
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('bridging')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
          >
            Explore All Pathways
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {VERIFIED_LEARNING_OPPORTUNITIES.slice(0, 3).map((opp) => (
            <div
              key={opp.id}
              className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-[11px] font-medium text-emerald-700 mb-1">
                  Verified External · {opp.category}
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900 mb-1">{opp.title}</h3>
                <p className="text-xs text-slate-600">{opp.provider}</p>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
                <span className="text-slate-500">{opp.cost}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('bridging')}
                  className="font-semibold text-blue-700 hover:underline"
                >
                  Track
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
