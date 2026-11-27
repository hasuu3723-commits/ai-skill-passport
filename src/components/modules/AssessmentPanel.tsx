import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { CheckCircle2, ClipboardCheck, Play, Sparkles } from 'lucide-react';
import { MICRO_ASSESSMENTS } from '../../data/catalogs.ts';
import { runAiSkillsAnalysis } from '../../lib/api.ts';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import { createUserNotification, makeSafeId } from '../../lib/firestoreStore.ts';
import type {
  AssessmentResult,
  CandidateProfile,
  CandidateSkill,
  MicroAssessment,
  ProjectShowcase,
  Qualification,
} from '../../types/passport.ts';

interface AssessmentPanelProps {
  uid: string;
  profile: CandidateProfile | null;
  skills: CandidateSkill[];
  qualifications: Qualification[];
  projects: ProjectShowcase[];
  assessments: AssessmentResult[];
}

export const AssessmentPanel: React.FC<AssessmentPanelProps> = ({
  uid,
  profile,
  skills,
  qualifications,
  projects,
  assessments,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'ai-analysis' | 'micro-assessments'>(
    'ai-analysis'
  );
  const [runningAi, setRunningAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiReport, setAiReport] = useState<{
    professionalSummary: string;
    demonstratedSkills: Array<{ skill: string; evidenceBasis: string; confidenceNote: string }>;
    missingCompetencies: Array<{ competency: string; priority: string; rationale: string }>;
    learningRecommendations: Array<{
      title: string;
      provider: string;
      pathwayType: string;
      estimatedWeeks: number;
      rationale: string;
    }>;
    competencyReport: string;
  } | null>(null);

  // Interactive Micro-Assessment runner state
  const [selectedAssessment, setSelectedAssessment] = useState<MicroAssessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [reflectionNotes, setReflectionNotes] = useState('');
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const handleRunAiAnalysis = async () => {
    setRunningAi(true);
    setAiError(null);
    try {
      const result = await runAiSkillsAnalysis({
        profile: (profile ?? {}) as Record<string, unknown>,
        skills: skills.map((s) => ({
          name: s.name,
          category: s.category,
          proficiency: s.proficiency,
          evidenceNotes: s.evidenceNotes,
          verificationSource: s.verificationSource,
        })),
        qualifications: qualifications.map((q) => ({
          title: q.title,
          institution: q.institution,
          country: q.country,
          level: q.level,
          reviewStatus: q.reviewStatus,
        })),
        projects: projects.map((p) => ({
          title: p.title,
          description: p.description,
          technologies: p.technologies,
          contributions: p.contributions,
          githubUrl: p.githubUrl,
        })),
      });

      setAiReport(result);

      // Persist AI summary on profile if profile exists
      if (profile) {
        await updateDoc(doc(db, 'profiles', uid), {
          aiSummary: result.professionalSummary.slice(0, 3000),
          updatedAt: serverTimestamp(),
        });
      }

      // Persist missing competencies as bridging recommendations
      for (const gap of (result.missingCompetencies || []).slice(0, 4)) {
        const rec = (result.learningRecommendations || [])[0];
        const recId = makeSafeId('brec');
        await setDoc(doc(db, 'bridgingRecommendations', recId), {
          userId: uid,
          missingCompetency: gap.competency.slice(0, 200),
          priority:
            gap.priority.toLowerCase() === 'high'
              ? 'high'
              : gap.priority.toLowerCase() === 'low'
              ? 'low'
              : 'medium',
          pathwayType: rec?.pathwayType?.slice(0, 100) || 'Bridging Course',
          recommendedCourse: rec?.title?.slice(0, 250) || `Targeted training in ${gap.competency}`,
          provider: rec?.provider?.slice(0, 150) || 'Verified Partner Catalog',
          estimatedWeeks: Number(rec?.estimatedWeeks || 4),
          rationale: gap.rationale.slice(0, 1500),
          createdAt: serverTimestamp(),
        });
      }

      await createUserNotification(
        uid,
        'AI Competency Report Ready',
        'AI-assisted skills analysis generated a professional summary and bridging recommendations.',
        'assessment',
        'assessment'
      );
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        handleFirestoreError(err, OperationType.WRITE, 'bridgingRecommendations');
      }
      setAiError(err instanceof Error ? err.message : 'Unable to run AI skills analysis.');
    } finally {
      setRunningAi(false);
    }
  };

  const handleSubmitMicroAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessment) return;
    setSubmittingQuiz(true);
    try {
      let correct = 0;
      for (const q of selectedAssessment.questions) {
        if (answers[q.id] === q.correctIndex) correct += 1;
      }
      const maxScore = selectedAssessment.questions.length;
      const pct = Math.round((correct / maxScore) * 100);
      const resultId = makeSafeId('ares');

      await setDoc(doc(db, 'assessmentResults', resultId), {
        userId: uid,
        assessmentId: selectedAssessment.id,
        assessmentTitle: selectedAssessment.title.slice(0, 200),
        status: 'completed',
        score: correct,
        maxScore,
        submissionNotes: reflectionNotes.trim().slice(0, 2000),
        aiFeedback: `Automated micro-assessment completed (${correct}/${maxScore}, ${pct}%). Ready for optional assessor verification.`,
        assessorDecision: 'Pending optional human review',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await createUserNotification(
        uid,
        'Micro-Assessment Completed',
        `Scored ${correct}/${maxScore} (${pct}%) on ${selectedAssessment.title}.`,
        'assessment',
        'assessment'
      );

      setSelectedAssessment(null);
      setAnswers({});
      setReflectionNotes('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'assessmentResults');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Skills Assessment</h1>
          <p className="text-sm text-slate-600 mt-1">
            Run AI-assisted evidence analysis and complete interactive micro-assessments. AI
            insights are advisory and separated from human-verified credentials.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setActiveSubTab('ai-analysis')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeSubTab === 'ai-analysis'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            AI Skills Analysis
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('micro-assessments')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeSubTab === 'micro-assessments'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Micro-Assessments ({assessments.length})
          </button>
        </div>
      </div>

      {activeSubTab === 'ai-analysis' ? (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Evidence-Grounded Competency Report
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Analyzes {skills.length} registered skills, {qualifications.length} qualifications,
                and {projects.length} project showcase record(s) using Gemini AI.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunAiAnalysis}
              disabled={runningAi}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {runningAi ? 'Analyzing Portfolio...' : 'Generate AI Competency Report'}
            </button>
          </section>

          {aiError && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950">
              {aiError}
            </div>
          )}

          {aiReport ? (
            <div className="space-y-6">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider">
                  AI-Generated Professional Summary (Saved to Profile)
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {aiReport.professionalSummary}
                </p>
                <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                  <strong>Competency Report:</strong> {aiReport.competencyReport}
                </div>
              </section>

              <div className="grid lg:grid-cols-2 gap-6">
                <section className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-bold text-slate-900 mb-3">
                    Demonstrated Skills (AI Evidence Review)
                  </h3>
                  <div className="space-y-3">
                    {aiReport.demonstratedSkills.map((item, i) => (
                      <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="font-semibold text-sm text-slate-900">{item.skill}</div>
                        <div className="text-xs text-slate-600 mt-1">{item.evidenceBasis}</div>
                        <div className="text-[11px] text-blue-700 mt-1">{item.confidenceNote}</div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-base font-bold text-slate-900 mb-3">
                    Missing Competencies &amp; Gaps
                  </h3>
                  <div className="space-y-3">
                    {aiReport.missingCompetencies.map((gap, i) => (
                      <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-slate-900">
                            {gap.competency}
                          </span>
                          <span className="text-[11px] font-semibold uppercase text-amber-800">
                            {gap.priority}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{gap.rationale}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Click <strong>Generate AI Competency Report</strong> to analyze your submitted skills,
              evidence, and projects. Your existing AI summary:{' '}
              <span className="text-slate-700">
                {profile?.aiSummary || 'Not generated yet.'}
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {selectedAssessment ? (
            <form
              onSubmit={handleSubmitMicroAssessment}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {selectedAssessment.title}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedAssessment.skillArea} · {selectedAssessment.durationMinutes} min
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAssessment(null)}
                  className="text-xs font-medium text-slate-600 hover:underline"
                >
                  Cancel
                </button>
              </div>

              <div className="space-y-5">
                {selectedAssessment.questions.map((q, qIdx) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => (
                        <label
                          key={oIdx}
                          className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-sm text-slate-700"
                        >
                          <input
                            type="radio"
                            name={q.id}
                            required
                            checked={answers[q.id] === oIdx}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                            }
                            className="mt-0.5"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Practical Context / Reflection Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={reflectionNotes}
                  onChange={(e) => setReflectionNotes(e.target.value)}
                  placeholder="Share how you applied this competency in a real project..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingQuiz}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submittingQuiz ? 'Submitting...' : 'Submit Assessment'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {MICRO_ASSESSMENTS.map((item) => {
                const completed = assessments.find((a) => a.assessmentId === item.id);
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                        <span className="capitalize">
                          {item.category} · {item.difficulty}
                        </span>
                        <span className="tabular-nums">{item.durationMinutes} min</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 mb-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      {completed ? (
                        <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                          Completed: {completed.score}/{completed.maxScore}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">Not started</span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAssessment(item);
                          setAnswers({});
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {completed ? 'Retake' : 'Start Check'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Completed Assessment Results History */}
          {assessments.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <ClipboardCheck className="w-4 h-4 text-blue-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Recorded Assessment Results
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {assessments.map((res) => (
                  <div
                    key={res.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{res.assessmentTitle}</div>
                      <div className="text-slate-500 mt-0.5">{res.aiFeedback}</div>
                    </div>
                    <div className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      {res.score}/{res.maxScore} · {res.status}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
