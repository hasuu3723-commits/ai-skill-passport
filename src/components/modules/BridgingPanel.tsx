import React, { useMemo, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Compass, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { VERIFIED_LEARNING_OPPORTUNITIES } from '../../data/catalogs.ts';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import { createUserNotification, makeSafeId, removeDocument } from '../../lib/firestoreStore.ts';
import type {
  BridgingRecommendation,
  LearningOpportunity,
  OpportunityApplication,
  TrackingStatus,
} from '../../types/passport.ts';

interface BridgingPanelProps {
  uid: string;
  recommendations: BridgingRecommendation[];
  firestoreOpportunities: LearningOpportunity[];
  applications: OpportunityApplication[];
}

const TRACKING_STAGES: TrackingStatus[] = [
  'not_started',
  'in_progress',
  'submitted',
  'under_review',
  'completed',
];

export const BridgingPanel: React.FC<BridgingPanelProps> = ({
  uid,
  recommendations,
  firestoreOpportunities,
  applications,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [savingId, setSavingId] = useState<string | null>(null);

  const verifiedCatalog = useMemo(() => {
    const merged = [...firestoreOpportunities];
    for (const staticOpp of VERIFIED_LEARNING_OPPORTUNITIES) {
      if (!merged.some((m) => m.id === staticOpp.id || m.title === staticOpp.title)) {
        merged.push(staticOpp);
      }
    }
    return merged.filter((o) => o.isVerifiedExternal);
  }, [firestoreOpportunities]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(verifiedCatalog.map((o) => o.category)))],
    [verifiedCatalog]
  );

  const filteredCatalog = verifiedCatalog.filter((opp) => {
    const matchesCat = categoryFilter === 'all' || opp.category === categoryFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      opp.title.toLowerCase().includes(q) ||
      opp.provider.toLowerCase().includes(q) ||
      (opp.targetSkills ?? []).some((s) => s.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  const handleStartTracking = async (opp: LearningOpportunity) => {
    setSavingId(opp.id);
    try {
      const appId = makeSafeId('app');
      await setDoc(doc(db, 'applications', appId), {
        userId: uid,
        opportunityId: opp.id,
        opportunityTitle: opp.title.slice(0, 200),
        provider: opp.provider.slice(0, 150),
        status: 'not_started',
        referralStatus: 'none',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await createUserNotification(
        uid,
        'Opportunity Added to Tracker',
        `Started tracking "${opp.title}" (${opp.provider}).`,
        'bridging',
        'bridging'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'applications');
    } finally {
      setSavingId(null);
    }
  };

  const handleUpdateApplication = async (
    app: OpportunityApplication,
    updates: Partial<Pick<OpportunityApplication, 'status' | 'referralStatus' | 'notes'>>
  ) => {
    try {
      await updateDoc(doc(db, 'applications', app.id), {
        status: updates.status ?? app.status,
        referralStatus: updates.referralStatus ?? app.referralStatus,
        notes: (updates.notes ?? app.notes ?? '').slice(0, 1500),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `applications/${app.id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1">
          Module Three · Gap Closure &amp; Verified Pathways
        </p>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Bridging &amp; Certification Support
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Review AI-identified skills gaps, explore exclusively verified external bridging programs
          and support scholarships, and track your applications and referrals.
        </p>
      </div>

      {/* AI Skills Gap Recommendations */}
      {recommendations.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-slate-900 mb-4">
            Recommended Bridging Priorities ({recommendations.length})
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-blue-700">{rec.pathwayType || 'Bridging'}</span>
                  <span className="font-semibold uppercase text-amber-800">{rec.priority}</span>
                </div>
                <div className="font-semibold text-sm text-slate-900">{rec.missingCompetency}</div>
                <div className="text-xs text-slate-700">
                  Suggested: <strong>{rec.recommendedCourse}</strong>
                  {rec.provider ? ` · ${rec.provider}` : ''}
                </div>
                {rec.rationale && <p className="text-xs text-slate-600">{rec.rationale}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Application & Referral Tracker */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900">
          Application &amp; Referral Tracker ({applications.length})
        </h2>

        {applications.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
            No active applications tracked yet. Select a verified opportunity below to begin tracking.
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map((app) => (
              <div
                key={app.id}
                className="p-4 rounded-lg border border-slate-200 bg-slate-50 grid lg:grid-cols-12 gap-3 items-center"
              >
                <div className="lg:col-span-4">
                  <div className="font-semibold text-sm text-slate-900">{app.opportunityTitle}</div>
                  <div className="text-xs text-slate-500">{app.provider}</div>
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Application Progress
                  </label>
                  <select
                    value={app.status}
                    onChange={(e) =>
                      void handleUpdateApplication(app, {
                        status: e.target.value as TrackingStatus,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {TRACKING_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Referral Status
                  </label>
                  <select
                    value={app.referralStatus}
                    onChange={(e) =>
                      void handleUpdateApplication(app, {
                        referralStatus: e.target.value as OpportunityApplication['referralStatus'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="none">Direct Application</option>
                    <option value="requested">Referral Requested</option>
                    <option value="referred">Partner Referred</option>
                    <option value="confirmed">Placement Confirmed</option>
                  </select>
                </div>

                <div className="lg:col-span-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void removeDocument('applications', app.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-700 border border-red-200 rounded-lg bg-white hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Verified External Opportunities Catalog */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-blue-700" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Verified External Bridging &amp; Support Programs
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search skill or provider..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {filteredCatalog.map((opp) => {
            const alreadyTracked = applications.some((a) => a.opportunityId === opp.id);
            return (
              <div
                key={opp.id}
                className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-emerald-700">Verified External · {opp.category}</span>
                    <span className="text-slate-500">{opp.region || 'Global'}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{opp.title}</h3>
                  <div className="text-xs font-medium text-slate-700">
                    {opp.provider} · {opp.format || 'Online'} · {opp.duration || 'Flexible'}
                  </div>
                  {opp.description && (
                    <p className="text-xs text-slate-600 leading-relaxed">{opp.description}</p>
                  )}
                  {opp.targetSkills && opp.targetSkills.length > 0 && (
                    <div className="text-[11px] text-slate-500 pt-1">
                      Skills: {opp.targetSkills.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <a
                    href={opp.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Official Program
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    disabled={alreadyTracked || savingId === opp.id}
                    onClick={() => void handleStartTracking(opp)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {alreadyTracked ? 'Tracked' : savingId === opp.id ? 'Adding...' : 'Track Application'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
