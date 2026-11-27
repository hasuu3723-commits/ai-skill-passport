import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { CheckCircle2, Edit3, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { SKILLS_TAXONOMY } from '../../data/catalogs.ts';
import { uploadEvidenceFile } from '../../lib/api.ts';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import { makeSafeId, normalizeUrl, removeDocument } from '../../lib/firestoreStore.ts';
import type { CandidateSkill } from '../../types/passport.ts';

interface SkillsPanelProps {
  uid: string;
  skills: CandidateSkill[];
}

export const SkillsPanel: React.FC<SkillsPanelProps> = ({ uid, skills }) => {
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CandidateSkill['category']>('technical');
  const [proficiency, setProficiency] = useState<CandidateSkill['proficiency']>('intermediate');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceName, setEvidenceName] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('technical');
    setProficiency('intermediate');
    setEvidenceUrl('');
    setEvidenceName('');
    setEvidenceNotes('');
  };

  const handleEdit = (skill: CandidateSkill) => {
    setEditingId(skill.id);
    setName(skill.name);
    setCategory(skill.category);
    setProficiency(skill.proficiency);
    setEvidenceUrl(skill.evidenceUrl ?? '');
    setEvidenceName(skill.evidenceName ?? '');
    setEvidenceNotes(skill.evidenceNotes ?? '');
  };

  const handleUploadEvidence = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      const uploaded = await uploadEvidenceFile(file);
      setEvidenceUrl(uploaded.url);
      setEvidenceName(uploaded.fileName);
      setMessage(`Uploaded evidence: ${uploaded.fileName}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setMessage(null);

    try {
      const safeUrl = normalizeUrl(evidenceUrl);
      if (editingId) {
        const existing = skills.find((s) => s.id === editingId);
        const safeStatus =
          existing?.assessmentStatus === 'verified' ? 'under_review' : existing?.assessmentStatus || 'not_started';
        const safeSource =
          existing?.verificationSource === 'assessor_verified'
            ? 'ai_assisted'
            : existing?.verificationSource || 'self_declared';

        await updateDoc(doc(db, 'candidateSkills', editingId), {
          name: name.trim().slice(0, 120),
          category,
          proficiency,
          evidenceUrl: safeUrl,
          evidenceName: evidenceName.trim().slice(0, 200),
          evidenceNotes: evidenceNotes.trim().slice(0, 1000),
          assessmentStatus: safeStatus === 'rejected' ? 'under_review' : safeStatus,
          verificationSource: safeSource,
          aiNotes: existing?.aiNotes ?? '',
          updatedAt: serverTimestamp(),
        });
        setMessage('Skill updated.');
      } else {
        const skillId = makeSafeId('skill');
        await setDoc(doc(db, 'candidateSkills', skillId), {
          userId: uid,
          name: name.trim().slice(0, 120),
          category,
          proficiency,
          evidenceUrl: safeUrl,
          evidenceName: evidenceName.trim().slice(0, 200),
          evidenceNotes: evidenceNotes.trim().slice(0, 1000),
          assessmentStatus: safeUrl || evidenceNotes.trim() ? 'under_review' : 'not_started',
          verificationSource: 'self_declared',
          aiNotes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setMessage('Skill added to passport.');
      }
      resetForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'candidateSkills');
    } finally {
      setSaving(false);
    }
  };

  const filtered =
    filterCategory === 'all' ? skills : skills.filter((s) => s.category === filterCategory);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">My Skills</h1>
        <p className="text-sm text-slate-600 mt-1">
          Register technical, professional, language, and domain skills with supporting evidence.
          AI-assisted indicators are clearly separated from independent human verification.
        </p>
      </div>

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">
            {editingId ? 'Edit Skill' : 'Add New Skill'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-600 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Skill Name *</label>
            <input
              type="text"
              required
              list="skills-taxonomy-list"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., TypeScript, FastAPI, CAD"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <datalist id="skills-taxonomy-list">
              {SKILLS_TAXONOMY.map((t) => (
                <option key={t.id} value={t.name} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CandidateSkill['category'])}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="technical">Technical</option>
              <option value="professional">Professional</option>
              <option value="language">Language</option>
              <option value="domain">Domain</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Proficiency Level
            </label>
            <select
              value={proficiency}
              onChange={(e) => setProficiency(e.target.value as CandidateSkill['proficiency'])}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="expert">Expert</option>
            </select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Supporting Evidence Description
            </label>
            <input
              type="text"
              value={evidenceNotes}
              onChange={(e) => setEvidenceNotes(e.target.value)}
              placeholder="Describe practical application, work sample, or credential..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Evidence File or Link (PDF, Image, URL)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://... or upload file"
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? '...' : 'Upload'}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                  onChange={handleUploadEvidence}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {message && <p className="text-xs text-blue-800 font-medium">{message}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving...' : editingId ? 'Update Skill' : 'Add Skill'}
          </button>
        </div>
      </form>

      {/* Skills Inventory */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h2 className="font-display text-base font-bold text-slate-900">
            Registered Skills ({filtered.length})
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {['all', 'technical', 'professional', 'language', 'domain'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                  filterCategory === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
            No skills found in this category. Add your first skill above.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((skill) => (
              <div
                key={skill.id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">{skill.name}</span>
                    <span className="text-xs text-slate-500 capitalize">
                      · {skill.category} · {skill.proficiency}
                    </span>
                  </div>
                  {skill.evidenceNotes && (
                    <p className="text-xs text-slate-600">{skill.evidenceNotes}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    {skill.verificationSource === 'assessor_verified' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Independently Verified
                      </span>
                    ) : skill.verificationSource === 'ai_assisted' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-blue-700">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI-Assisted Indicator
                      </span>
                    ) : (
                      <span className="text-slate-500">Self-Declared</span>
                    )}
                    <span className="text-slate-400 capitalize">
                      Progress: {skill.assessmentStatus.replace('_', ' ')}
                    </span>
                    {skill.evidenceUrl && (
                      <a
                        href={skill.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        View Evidence{skill.evidenceName ? ` (${skill.evidenceName})` : ''}
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(skill)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeDocument('candidateSkills', skill.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
