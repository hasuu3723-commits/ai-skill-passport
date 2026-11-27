import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Award, CheckCircle2, Edit3, Plus, Trash2, Upload } from 'lucide-react';
import { uploadEvidenceFile } from '../../lib/api.ts';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import { makeSafeId, normalizeUrl, removeDocument } from '../../lib/firestoreStore.ts';
import type { DashboardTab, Qualification } from '../../types/passport.ts';

interface QualificationsPanelProps {
  uid: string;
  qualifications: Qualification[];
  onNavigate: (tab: DashboardTab) => void;
}

export const QualificationsPanel: React.FC<QualificationsPanelProps> = ({
  uid,
  qualifications,
  onNavigate,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [institution, setInstitution] = useState('');
  const [country, setCountry] = useState('');
  const [level, setLevel] = useState('Bachelor Degree');
  const [startDate, setStartDate] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [certificateInfo, setCertificateInfo] = useState('');
  const [supportingDocUrl, setSupportingDocUrl] = useState('');
  const [supportingDocName, setSupportingDocName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setInstitution('');
    setCountry('');
    setLevel('Bachelor Degree');
    setStartDate('');
    setCompletionDate('');
    setCertificateInfo('');
    setSupportingDocUrl('');
    setSupportingDocName('');
  };

  const handleEdit = (q: Qualification) => {
    setEditingId(q.id);
    setTitle(q.title);
    setInstitution(q.institution);
    setCountry(q.country);
    setLevel(q.level);
    setStartDate(q.startDate ?? '');
    setCompletionDate(q.completionDate ?? '');
    setCertificateInfo(q.certificateInfo ?? '');
    setSupportingDocUrl(q.supportingDocUrl ?? '');
    setSupportingDocName(q.supportingDocName ?? '');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice(null);
    try {
      const uploaded = await uploadEvidenceFile(file);
      setSupportingDocUrl(uploaded.url);
      setSupportingDocName(uploaded.fileName);
      setNotice(`Uploaded supporting document: ${uploaded.fileName}`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !institution.trim() || !country.trim()) return;
    setSaving(true);
    setNotice(null);
    try {
      const safeUrl = normalizeUrl(supportingDocUrl);
      if (editingId) {
        await updateDoc(doc(db, 'qualifications', editingId), {
          title: title.trim().slice(0, 200),
          institution: institution.trim().slice(0, 200),
          country: country.trim().slice(0, 100),
          level: level.trim().slice(0, 80),
          startDate: startDate.trim().slice(0, 30),
          completionDate: completionDate.trim().slice(0, 30),
          certificateInfo: certificateInfo.trim().slice(0, 1000),
          supportingDocUrl: safeUrl,
          supportingDocName: supportingDocName.trim().slice(0, 200),
          reviewStatus: 'pending',
          updatedAt: serverTimestamp(),
        });
        setNotice('Qualification updated and queued for review.');
      } else {
        const qualId = makeSafeId('qual');
        await setDoc(doc(db, 'qualifications', qualId), {
          userId: uid,
          title: title.trim().slice(0, 200),
          institution: institution.trim().slice(0, 200),
          country: country.trim().slice(0, 100),
          level: level.trim().slice(0, 80),
          startDate: startDate.trim().slice(0, 30),
          completionDate: completionDate.trim().slice(0, 30),
          certificateInfo: certificateInfo.trim().slice(0, 1000),
          supportingDocUrl: safeUrl,
          supportingDocName: supportingDocName.trim().slice(0, 200),
          aiAnalysis: null,
          reviewStatus: 'pending',
          assessorNotes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setNotice('Qualification recorded. Use Credential Mapper for AI pathway guidance.');
      }
      resetForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'qualifications');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">My Qualifications</h1>
          <p className="text-sm text-slate-600 mt-1">
            Record academic degrees, vocational diplomas, and professional licenses for credential
            mapping and assessor review.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('credential-mapper')}
          className="px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
        >
          Open AI Credential Mapper
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">
            {editingId ? 'Edit Qualification Record' : 'Add Qualification Record'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-600 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Qualification Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., B.Sc. in Computer Engineering"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Issuing Institution *
            </label>
            <input
              type="text"
              required
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="University, Polytechnic, or Licensing Body"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Country *</label>
            <input
              type="text"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Country of issuance"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Qualification Level
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Secondary / High School">Secondary / High School</option>
              <option value="Vocational / TVET Diploma">Vocational / TVET Diploma</option>
              <option value="Associate Degree">Associate Degree</option>
              <option value="Bachelor Degree">Bachelor Degree</option>
              <option value="Master Degree">Master Degree</option>
              <option value="Doctorate / PhD">Doctorate / PhD</option>
              <option value="Professional License / Trade">Professional License / Trade</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
            <input
              type="text"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="YYYY-MM"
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
              placeholder="YYYY-MM or Expected"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Certificate ID / Transcript Details
            </label>
            <textarea
              rows={2}
              value={certificateInfo}
              onChange={(e) => setCertificateInfo(e.target.value)}
              placeholder="Registration number, GPA/honors, or note if physical documents were lost during displacement..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Supporting Document Upload (PDF / Image)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={supportingDocUrl}
                onChange={(e) => setSupportingDocUrl(e.target.value)}
                placeholder="Upload file or paste verified document URL"
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? '...' : 'Upload'}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
            </div>
            {supportingDocName && (
              <p className="text-[11px] text-slate-500 mt-1">Attached: {supportingDocName}</p>
            )}
          </div>
        </div>

        {notice && <p className="text-xs font-medium text-blue-800">{notice}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving...' : editingId ? 'Update Qualification' : 'Save Qualification'}
          </button>
        </div>
      </form>

      {/* Qualifications List */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-base font-bold text-slate-900 mb-4">
          Submitted Qualifications ({qualifications.length})
        </h2>
        {qualifications.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
            No qualifications recorded yet. Add your academic or vocational credentials above.
          </div>
        ) : (
          <div className="space-y-4">
            {qualifications.map((q) => (
              <div
                key={q.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-blue-700 shrink-0" />
                    <span className="font-semibold text-sm text-slate-900">{q.title}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {q.institution} · {q.country} · {q.level}
                    {(q.startDate || q.completionDate) && (
                      <span>
                        {' '}
                        · {q.startDate || '?'} – {q.completionDate || 'Present'}
                      </span>
                    )}
                  </div>
                  {q.certificateInfo && (
                    <p className="text-xs text-slate-600">{q.certificateInfo}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                    {q.reviewStatus === 'verified' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Assessor Verified
                      </span>
                    ) : (
                      <span className="font-medium text-amber-800 capitalize">
                        Review Status: {q.reviewStatus.replace('_', ' ')}
                      </span>
                    )}
                    {q.supportingDocUrl && (
                      <a
                        href={q.supportingDocUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        Document: {q.supportingDocName || 'View Attachment'}
                      </a>
                    )}
                  </div>
                  {q.assessorNotes && (
                    <div className="mt-2 p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700">
                      <strong>Assessor Note:</strong> {q.assessorNotes}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {q.reviewStatus !== 'verified' && (
                    <button
                      type="button"
                      onClick={() => handleEdit(q)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void removeDocument('qualifications', q.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50"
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
