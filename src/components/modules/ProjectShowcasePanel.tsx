import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  FolderGit2,
  Github,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { uploadEvidenceFile } from '../../lib/api.ts';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import {
  createUserNotification,
  makeSafeId,
  normalizeUrl,
  removeDocument,
} from '../../lib/firestoreStore.ts';
import type {
  DashboardTab,
  ProjectEvidence,
  ProjectShowcase,
  RepositoryAnalysisRecord,
} from '../../types/passport.ts';

interface ProjectShowcasePanelProps {
  uid: string;
  projects: ProjectShowcase[];
  projectEvidence: ProjectEvidence[];
  repoAnalyses: RepositoryAnalysisRecord[];
  onNavigate: (tab: DashboardTab) => void;
}

function isValidGithubUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    const parts = parsed.pathname.split('/').filter(Boolean);
    return (
      (parsed.hostname === 'github.com' || parsed.hostname === 'www.github.com') &&
      parts.length >= 2
    );
  } catch {
    return false;
  }
}

export const ProjectShowcasePanel: React.FC<ProjectShowcasePanelProps> = ({
  uid,
  projects,
  projectEvidence,
  repoAnalyses,
  onNavigate,
}) => {
  const featured = projects.find((p) => p.isFeatured) ?? projects[0] ?? null;

  const [title, setTitle] = useState(featured?.title ?? '');
  const [description, setDescription] = useState(featured?.description ?? '');
  const [problemSolved, setProblemSolved] = useState(featured?.problemSolved ?? '');
  const [proposedSolution, setProposedSolution] = useState(featured?.proposedSolution ?? '');
  const [technologiesInput, setTechnologiesInput] = useState(
    (featured?.technologies ?? []).join(', ')
  );
  const [contributions, setContributions] = useState(featured?.contributions ?? '');
  const [githubUrl, setGithubUrl] = useState(featured?.githubUrl ?? '');
  const [liveDemoUrl, setLiveDemoUrl] = useState(featured?.liveDemoUrl ?? '');
  const [screenshotUrl, setScreenshotUrl] = useState(featured?.screenshotUrl ?? '');
  const [skillsInput, setSkillsInput] = useState(
    (featured?.skillsDemonstrated ?? []).join(', ')
  );
  const [completionDate, setCompletionDate] = useState(featured?.completionDate ?? '');
  const [saving, setSaving] = useState(false);
  const [uploadingShot, setUploadingShot] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Evidence attachment state
  const [evTitle, setEvTitle] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [evUrl, setEvUrl] = useState('');
  const [uploadingEv, setUploadingEv] = useState(false);
  const [addingEv, setAddingEv] = useState(false);

  useEffect(() => {
    if (!featured) return;
    setTitle(featured.title ?? '');
    setDescription(featured.description ?? '');
    setProblemSolved(featured.problemSolved ?? '');
    setProposedSolution(featured.proposedSolution ?? '');
    setTechnologiesInput((featured.technologies ?? []).join(', '));
    setContributions(featured.contributions ?? '');
    setGithubUrl(featured.githubUrl ?? '');
    setLiveDemoUrl(featured.liveDemoUrl ?? '');
    setScreenshotUrl(featured.screenshotUrl ?? '');
    setSkillsInput((featured.skillsDemonstrated ?? []).join(', '));
    setCompletionDate(featured.completionDate ?? '');
  }, [featured]);

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingShot(true);
    setStatusMessage(null);
    try {
      const uploaded = await uploadEvidenceFile(file);
      setScreenshotUrl(uploaded.url);
      setStatusMessage({ type: 'ok', text: 'Project screenshot uploaded. Save project to apply.' });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Screenshot upload failed.',
      });
    } finally {
      setUploadingShot(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent, submitForReview = false) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setStatusMessage({ type: 'err', text: 'Project title and description are required.' });
      return;
    }
    if (githubUrl.trim() && !isValidGithubUrl(githubUrl)) {
      setStatusMessage({
        type: 'err',
        text: 'Please enter a valid public GitHub repository URL (https://github.com/owner/repo).',
      });
      return;
    }

    setSaving(true);
    setStatusMessage(null);

    try {
      const technologies = technologiesInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 30);
      const skillsDemonstrated = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30);

      const safeShot =
        screenshotUrl.startsWith('/src/assets/') || screenshotUrl.startsWith('/api/uploads/')
          ? screenshotUrl
          : normalizeUrl(screenshotUrl);

      if (featured) {
        const nextStatus = submitForReview
          ? 'submitted'
          : featured.reviewStatus === 'verified'
          ? 'verified'
          : featured.reviewStatus || 'draft';

        if (featured.reviewStatus === 'verified') {
          setStatusMessage({
            type: 'err',
            text: 'This project has already been verified by a human assessor and is locked.',
          });
          setSaving(false);
          return;
        }

        await updateDoc(doc(db, 'projects', featured.id), {
          title: title.trim().slice(0, 200),
          description: description.trim().slice(0, 3000),
          problemSolved: problemSolved.trim().slice(0, 2000),
          proposedSolution: proposedSolution.trim().slice(0, 2000),
          technologies,
          contributions: contributions.trim().slice(0, 2000),
          githubUrl: normalizeUrl(githubUrl).slice(0, 500),
          liveDemoUrl: normalizeUrl(liveDemoUrl).slice(0, 500),
          screenshotUrl: safeShot.slice(0, 1000),
          skillsDemonstrated,
          completionDate: completionDate.trim().slice(0, 30),
          isFeatured: true,
          reviewStatus: nextStatus === 'needs_revision' ? 'submitted' : nextStatus,
          updatedAt: serverTimestamp(),
        });
        setStatusMessage({
          type: 'ok',
          text: submitForReview
            ? 'Featured project submitted for assessor review.'
            : 'Featured project saved.',
        });
      } else {
        const projectId = makeSafeId('proj');
        await setDoc(doc(db, 'projects', projectId), {
          userId: uid,
          title: title.trim().slice(0, 200),
          description: description.trim().slice(0, 3000),
          problemSolved: problemSolved.trim().slice(0, 2000),
          proposedSolution: proposedSolution.trim().slice(0, 2000),
          technologies,
          contributions: contributions.trim().slice(0, 2000),
          githubUrl: normalizeUrl(githubUrl).slice(0, 500),
          liveDemoUrl: normalizeUrl(liveDemoUrl).slice(0, 500),
          screenshotUrl: safeShot.slice(0, 1000),
          skillsDemonstrated,
          completionDate: completionDate.trim().slice(0, 30),
          isFeatured: true,
          reviewStatus: submitForReview ? 'submitted' : 'draft',
          assessorNotes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await createUserNotification(
          uid,
          'Featured Project Saved',
          `Your project "${title.trim()}" has been recorded in My Project Showcase.`,
          'project',
          'project'
        );
        setStatusMessage({
          type: 'ok',
          text: submitForReview
            ? 'Featured project created and submitted for assessor review.'
            : 'Featured project created.',
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'projects');
    } finally {
      setSaving(false);
    }
  };

  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingEv(true);
    try {
      const uploaded = await uploadEvidenceFile(file);
      setEvUrl(uploaded.url);
      if (!evTitle.trim()) setEvTitle(uploaded.fileName);
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Evidence upload failed.',
      });
    } finally {
      setUploadingEv(false);
    }
  };

  const handleAddEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!featured || !evTitle.trim()) return;
    setAddingEv(true);
    try {
      const evidenceId = makeSafeId('ev');
      await setDoc(doc(db, 'projectEvidence', evidenceId), {
        userId: uid,
        projectId: featured.id,
        title: evTitle.trim().slice(0, 200),
        fileType: evUrl.endsWith('.pdf') ? 'PDF Document' : 'Supporting Artifact',
        fileUrl: normalizeUrl(evUrl).slice(0, 1000),
        notes: evNotes.trim().slice(0, 1000),
        status: 'submitted',
        createdAt: serverTimestamp(),
      });
      setEvTitle('');
      setEvNotes('');
      setEvUrl('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'projectEvidence');
    } finally {
      setAddingEv(false);
    }
  };

  const linkedAnalysis = featured
    ? repoAnalyses.find((a) => a.projectId === featured.id) ?? repoAnalyses[0] ?? null
    : repoAnalyses[0] ?? null;

  const currentEvidence = featured
    ? projectEvidence.filter((ev) => ev.projectId === featured.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1">
            Featured Evidence · MVP Single Featured Project
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">MY PROJECT SHOWCASE</h1>
          <p className="text-sm text-slate-600 mt-1">
            Present one real, verifiable project with problem framing, personal contributions,
            GitHub link, live demonstration, and supporting evidence for human review.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('github')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 whitespace-nowrap shrink-0"
        >
          <Github className="w-4 h-4" />
          Analyze GitHub Repository
        </button>
      </div>

      {statusMessage && (
        <div
          className={`rounded-xl px-5 py-3 text-sm border ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Project Card Preview */}
      {featured && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <FolderGit2 className="w-4 h-4 text-blue-700" />
              <span>Featured Project Card</span>
            </div>
            {featured.reviewStatus === 'verified' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Human Assessor Verified
              </span>
            ) : (
              <span className="text-xs font-semibold text-amber-800 capitalize">
                Review Status: {featured.reviewStatus.replace('_', ' ')}
              </span>
            )}
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              {featured.screenshotUrl ? (
                <img
                  src={featured.screenshotUrl}
                  alt={featured.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-56 object-cover rounded-lg border border-slate-200 bg-slate-100"
                />
              ) : (
                <div className="w-full h-56 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-xs text-slate-500 p-4 text-center">
                  <FolderGit2 className="w-8 h-8 text-slate-300 mb-2" />
                  Upload a project screenshot below to complete your showcase card.
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-900">{featured.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{featured.description}</p>
              {featured.technologies && featured.technologies.length > 0 && (
                <div className="text-xs text-slate-500">
                  Technologies: <span className="text-slate-800">{featured.technologies.join(' · ')}</span>
                </div>
              )}
              {featured.skillsDemonstrated && featured.skillsDemonstrated.length > 0 && (
                <div className="text-xs text-slate-500">
                  Skills Demonstrated:{' '}
                  <span className="text-slate-800">{featured.skillsDemonstrated.join(' · ')}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {featured.githubUrl && (
                  <a
                    href={featured.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
                  >
                    <Github className="w-3.5 h-3.5" />
                    View Repository
                  </a>
                )}
                {featured.liveDemoUrl && (
                  <a
                    href={featured.liveDemoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Live Demonstration
                  </a>
                )}
              </div>

              {featured.assessorNotes && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong>Assessor Feedback:</strong> {featured.assessorNotes}
                </div>
              )}

              {linkedAnalysis && (
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
                  <strong>AI Repository Summary:</strong> {linkedAnalysis.summary}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Project Editor Form */}
      <form
        onSubmit={(e) => void handleSaveProject(e, false)}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <h2 className="font-display text-base font-bold text-slate-900">
          {featured ? 'Edit Featured Project Details' : 'Create Featured Project'}
        </h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Project Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., CivicBridge Supply Logistics Platform"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Completion Date
            </label>
            <input
              type="text"
              value={completionDate}
              onChange={(e) => setCompletionDate(e.target.value)}
              placeholder="YYYY-MM"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Project Description *
          </label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what the project does, who uses it, and its technical scope..."
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Problem Being Solved
            </label>
            <textarea
              rows={3}
              value={problemSolved}
              onChange={(e) => setProblemSolved(e.target.value)}
              placeholder="What real-world problem or operational bottleneck did this project address?"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Proposed Solution
            </label>
            <textarea
              rows={3}
              value={proposedSolution}
              onChange={(e) => setProposedSolution(e.target.value)}
              placeholder="Explain the architectural and product solution you implemented..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Personal Contributions
          </label>
          <textarea
            rows={2}
            value={contributions}
            onChange={(e) => setContributions(e.target.value)}
            placeholder="Specify the exact components, APIs, database schemas, or testing you authored..."
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Technologies Used (comma-separated)
            </label>
            <input
              type="text"
              value={technologiesInput}
              onChange={(e) => setTechnologiesInput(e.target.value)}
              placeholder="TypeScript, React, Python, PostgreSQL"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Skills Demonstrated (comma-separated)
            </label>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="REST API Design, Data Modeling, UI Engineering"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Public GitHub Repository URL
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username/repository"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Live Demonstration URL
            </label>
            <input
              type="url"
              value={liveDemoUrl}
              onChange={(e) => setLiveDemoUrl(e.target.value)}
              placeholder="https://your-live-demo.org"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Project Screenshot (Upload or URL)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={screenshotUrl}
              onChange={(e) => setScreenshotUrl(e.target.value)}
              placeholder="/api/uploads/... or https://..."
              className="flex-1 min-w-[220px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingShot ? 'Uploading...' : 'Upload Screenshot'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleScreenshotUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={saving || featured?.reviewStatus === 'verified'}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving || featured?.reviewStatus === 'verified'}
            onClick={(e) => void handleSaveProject(e, true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            Submit for Assessor Review
          </button>
        </div>
      </form>

      {/* Supporting Project Evidence */}
      {featured && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Supporting Project Evidence ({currentEvidence.length})
          </h2>

          <form onSubmit={handleAddEvidence} className="grid md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Evidence Title *
              </label>
              <input
                type="text"
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Architecture diagram, test report..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                value={evNotes}
                onChange={(e) => setEvNotes(e.target.value)}
                placeholder="Context for assessor"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                File or URL
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={evUrl}
                  onChange={(e) => setEvUrl(e.target.value)}
                  placeholder="https://... or upload"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <label className="px-2.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg cursor-pointer shrink-0">
                  {uploadingEv ? '...' : 'File'}
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                    onChange={handleEvidenceUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={addingEv}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Attach
              </button>
            </div>
          </form>

          {currentEvidence.length > 0 && (
            <div className="divide-y divide-slate-100 pt-2">
              {currentEvidence.map((ev) => (
                <div key={ev.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{ev.title}</div>
                    <div className="text-slate-500">
                      Status: <span className="capitalize">{ev.status}</span>
                      {ev.notes ? ` · ${ev.notes}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {ev.fileUrl && (
                      <a
                        href={ev.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 hover:underline font-medium"
                      >
                        Open File
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void removeDocument('projectEvidence', ev.id)}
                      className="text-red-600 hover:text-red-700"
                      aria-label="Delete evidence"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
