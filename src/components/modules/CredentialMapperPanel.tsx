import React, { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { AlertTriangle, Compass, Scale, Sparkles } from 'lucide-react';
import { runAiQualificationAssist } from '../../lib/api.ts';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import type { DashboardTab, Qualification } from '../../types/passport.ts';

interface CredentialMapperPanelProps {
  qualifications: Qualification[];
  onNavigate: (tab: DashboardTab) => void;
}

export const CredentialMapperPanel: React.FC<CredentialMapperPanelProps> = ({
  qualifications,
  onNavigate,
}) => {
  const [selectedId, setSelectedId] = useState(qualifications[0]?.id ?? '');
  const [targetCountry, setTargetCountry] = useState('Germany / European Union');
  const [targetOccupation, setTargetOccupation] = useState('Software / Systems Engineering');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedQual = qualifications.find((q) => q.id === selectedId) ?? qualifications[0] ?? null;

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQual) return;
    setLoading(true);
    setError(null);

    try {
      const result = await runAiQualificationAssist({
        qualification: {
          title: selectedQual.title,
          institution: selectedQual.institution,
          country: selectedQual.country,
          level: selectedQual.level,
          startDate: selectedQual.startDate,
          completionDate: selectedQual.completionDate,
          certificateInfo: selectedQual.certificateInfo,
        },
        targetCountry,
        targetOccupation,
      });

      await updateDoc(doc(db, 'qualifications', selectedQual.id), {
        aiAnalysis: {
          classification: result.classification,
          informationAnalysis: result.informationAnalysis,
          comparisonAssistance: result.comparisonAssistance,
          missingDocuments: result.missingDocuments,
          recognitionPathways: result.recognitionPathways,
          bridgingRecommendations: result.bridgingRecommendations,
          disclaimer: result.disclaimer,
        },
        reviewStatus: selectedQual.reviewStatus === 'verified' ? 'verified' : 'under_review',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        handleFirestoreError(err, OperationType.UPDATE, `qualifications/${selectedQual.id}`);
      }
      setError(err instanceof Error ? err.message : 'Unable to run credential mapping.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1">
            Module Two · International Recognition Guidance
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">Credential Mapper</h1>
          <p className="text-sm text-slate-600 mt-1">
            Map overseas qualifications to target frameworks, identify missing documentation, and
            discover recognition or bridging pathways.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('qualifications')}
          className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 whitespace-nowrap"
        >
          Manage Qualifications
        </button>
      </div>

      {/* Mandatory Equivalency Disclaimer */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-950">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong>Official Recognition Notice:</strong> AI qualification mapping suggestions are
          advisory orientation tools only and are <strong>not</strong> official qualification
          equivalency decisions. Authorized human assessors and national recognition bodies
          (such as ENIC-NARIC, Anabin, or WES) issue binding equivalency determinations.
        </div>
      </div>

      {qualifications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Scale className="w-8 h-8 text-slate-300 mx-auto" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            No Qualifications Submitted Yet
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Add at least one academic degree, vocational diploma, or certificate in My
            Qualifications to generate credential mapping guidance.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('qualifications')}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
          >
            Add First Qualification
          </button>
        </div>
      ) : (
        <>
          <form
            onSubmit={handleAnalyze}
            className="bg-white border border-slate-200 rounded-xl p-6 grid md:grid-cols-12 gap-4 items-end"
          >
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Qualification
              </label>
              <select
                value={selectedQual?.id || ''}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {qualifications.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title} ({q.country})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Country / Region
              </label>
              <input
                type="text"
                value={targetCountry}
                onChange={(e) => setTargetCountry(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Occupation
              </label>
              <input
                type="text"
                value={targetOccupation}
                onChange={(e) => setTargetOccupation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? 'Mapping...' : 'Analyze'}
              </button>
            </div>
          </form>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-900">
              {error}
            </div>
          )}

          {selectedQual?.aiAnalysis && (
            <div className="grid lg:grid-cols-12 gap-6">
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider">
                  AI Classification &amp; Comparison Assistance
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {selectedQual.aiAnalysis.classification}
                  </h2>
                  <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                    {selectedQual.aiAnalysis.informationAnalysis}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Framework Comparison Notes
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedQual.aiAnalysis.comparisonAssistance}
                  </p>
                </div>
              </section>

              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Missing Documents Checklist
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {selectedQual.aiAnalysis.missingDocuments.map((docItem, idx) => (
                      <li key={idx}>{docItem}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Official Recognition Pathways
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {selectedQual.aiAnalysis.recognitionPathways.map((p, idx) => (
                      <li key={idx}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-blue-700" />
                    Bridging &amp; Re-Certification Options
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {selectedQual.aiAnalysis.bridgingRecommendations.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
};
