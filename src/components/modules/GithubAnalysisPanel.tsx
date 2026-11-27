import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AlertCircle, CheckSquare, ExternalLink, FileCode2, Github, Search, Sparkles } from 'lucide-react';
import { analyzeGithubRepository } from '../../lib/api.ts';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import { createUserNotification, makeSafeId } from '../../lib/firestoreStore.ts';
import type {
  GithubRepositoryRecord,
  ProjectShowcase,
  RepositoryAnalysisRecord,
} from '../../types/passport.ts';

interface GithubAnalysisPanelProps {
  uid: string;
  projects: ProjectShowcase[];
  githubRepos: GithubRepositoryRecord[];
  repoAnalyses: RepositoryAnalysisRecord[];
}

export const GithubAnalysisPanel: React.FC<GithubAnalysisPanelProps> = ({
  uid,
  projects,
  githubRepos,
  repoAnalyses,
}) => {
  const featuredProject = projects.find((p) => p.isFeatured) ?? projects[0] ?? null;
  const [repoUrl, setRepoUrl] = useState(featuredProject?.githubUrl || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupWarning, setSetupWarning] = useState<string | null>(null);

  const latestRepo = githubRepos[0] ?? null;
  const latestAnalysis = latestRepo
    ? repoAnalyses.find((a) => a.repoId === latestRepo.id) ?? repoAnalyses[0] ?? null
    : repoAnalyses[0] ?? null;

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    setLoading(true);
    setError(null);
    setSetupWarning(null);

    try {
      const result = await analyzeGithubRepository(repoUrl.trim());
      const repoId = makeSafeId('ghrepo');

      await setDoc(doc(db, 'githubRepositories', repoId), {
        userId: uid,
        projectId: featuredProject?.id ?? '',
        repoUrl: result.repository.repoUrl.slice(0, 500),
        owner: result.repository.owner.slice(0, 120),
        name: result.repository.name.slice(0, 120),
        description: result.repository.description.slice(0, 1000),
        languages: result.repository.languages,
        readmeExcerpt: result.repository.readmeExcerpt.slice(0, 6000),
        fileTree: result.repository.fileTree.slice(0, 100),
        stars: result.repository.stars,
        defaultBranch: result.repository.defaultBranch.slice(0, 100),
        repoUpdatedAt: result.repository.repoUpdatedAt.slice(0, 60),
        createdAt: serverTimestamp(),
      });

      if (result.analysis) {
        const analysisId = makeSafeId('ghana');
        await setDoc(doc(db, 'repositoryAnalyses', analysisId), {
          userId: uid,
          repoId,
          projectId: featuredProject?.id ?? '',
          summary: result.analysis.summary.slice(0, 3000),
          architectureNotes: result.analysis.architectureNotes.slice(0, 2000),
          detectedSkills: result.analysis.detectedSkills.slice(0, 25),
          proficiencyCaveat: result.analysis.proficiencyCaveat.slice(0, 1000),
          verificationChecklist: result.analysis.verificationChecklist.slice(0, 15),
          createdAt: serverTimestamp(),
        });
        await createUserNotification(
          uid,
          'GitHub Repository Analyzed',
          `Retrieved ${result.repository.owner}/${result.repository.name} and generated AI-assisted repository summary.`,
          'project',
          'github'
        );
      } else if (result.setupMessage) {
        setSetupWarning(result.setupMessage);
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        handleFirestoreError(err, OperationType.WRITE, 'githubRepositories');
      }
      setError(err instanceof Error ? err.message : 'GitHub repository analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const languageEntries = latestRepo?.languages ? Object.entries(latestRepo.languages) : [];
  const totalBytes = languageEntries.reduce((sum, [, val]) => sum + val, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">GitHub Analysis</h1>
        <p className="text-sm text-slate-600 mt-1">
          Connect a public GitHub repository to retrieve live metadata, language composition,
          README documentation, and file architecture for AI-assisted technical analysis.
        </p>
      </div>

      {/* Repository Input Form */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <label className="block text-xs font-semibold text-slate-700">
          Public GitHub Repository URL *
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Github className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="url"
              required
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/username/repository"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Fetching & Analyzing...' : 'Analyze Repository'}
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Example public repos to test: <span className="font-mono">https://github.com/fastapi/fastapi</span> or your own public project URL.
        </p>
      </form>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {setupWarning && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
          {setupWarning}
        </div>
      )}

      {latestRepo && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Retrieved Repo Metadata */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {latestRepo.owner} / {latestRepo.name}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  Repository Telemetry
                </h2>
              </div>
              <a
                href={latestRepo.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline shrink-0"
              >
                Open GitHub
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {latestRepo.description && (
              <p className="text-sm text-slate-600">{latestRepo.description}</p>
            )}

            <div className="grid grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div>
                <div className="text-slate-500">Branch</div>
                <div className="font-mono font-semibold text-slate-900">
                  {latestRepo.defaultBranch || 'main'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Stars</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums">
                  {latestRepo.stars ?? 0}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Updated</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums">
                  {(latestRepo.repoUpdatedAt || '').slice(0, 10)}
                </div>
              </div>
            </div>

            {/* Language Distribution */}
            {languageEntries.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Programming Languages
                </h3>
                <div className="space-y-2.5">
                  {languageEntries.slice(0, 6).map(([lang, bytes]) => {
                    const pct = totalBytes > 0 ? Math.round((bytes / totalBytes) * 100) : 0;
                    return (
                      <div key={lang}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-slate-800">{lang}</span>
                          <span className="font-mono text-slate-500 tabular-nums">{pct}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-700" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* File Tree Sample */}
            {latestRepo.fileTree && latestRepo.fileTree.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5" />
                  File Structure Sample ({latestRepo.fileTree.length} files scanned)
                </h3>
                <div className="max-h-44 overflow-y-auto bg-slate-900 text-slate-200 rounded-lg p-3 font-mono text-[11px] space-y-1">
                  {latestRepo.fileTree.slice(0, 35).map((fp) => (
                    <div key={fp} className="truncate">
                      {fp}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {latestRepo.readmeExcerpt && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  README Excerpt
                </h3>
                <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 font-sans">
                  {latestRepo.readmeExcerpt.slice(0, 1200)}
                </pre>
              </div>
            )}
          </section>

          {/* AI Repository Analysis */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>AI-Assisted Project Analysis</span>
            </div>

            {!latestAnalysis ? (
              <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                AI analysis output will appear here once generated with a configured Gemini API key.
              </div>
            ) : (
              <>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
                    Technical Summary
                  </h2>
                  <p className="text-sm text-slate-700 leading-relaxed">{latestAnalysis.summary}</p>
                </div>

                {latestAnalysis.architectureNotes && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Architecture &amp; Code Signals
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {latestAnalysis.architectureNotes}
                    </p>
                  </div>
                )}

                {latestAnalysis.detectedSkills && latestAnalysis.detectedSkills.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Potential Skills Demonstrated (AI-Identified)
                    </h3>
                    <div className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3">
                      {latestAnalysis.detectedSkills.join(' · ')}
                    </div>
                  </div>
                )}

                {latestAnalysis.verificationChecklist &&
                  latestAnalysis.verificationChecklist.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                        Assessor Verification Checklist
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {latestAnalysis.verificationChecklist.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckSquare className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {/* Mandatory Caveat */}
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                  <strong>Verification Caveat:</strong>{' '}
                  {latestAnalysis.proficiencyCaveat ||
                    'A public GitHub repository provides supporting project evidence, but does not by itself prove complete individual proficiency without structured assessment or human review.'}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
