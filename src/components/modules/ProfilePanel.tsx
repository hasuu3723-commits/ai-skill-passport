import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import { uploadEvidenceFile } from '../../lib/api.ts';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase.ts';
import {
  computeProfileCompletion,
  makeSafeId,
  normalizeUrl,
  sanitizeSlug,
  syncPublicPassport,
} from '../../lib/firestoreStore.ts';
import type {
  AssessmentResult,
  CandidateProfile,
  CandidateSkill,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  ProjectShowcase,
  Qualification,
} from '../../types/passport.ts';

interface ProfilePanelProps {
  uid: string;
  email: string;
  displayName: string;
  profile: CandidateProfile | null;
  skills: CandidateSkill[];
  qualifications: Qualification[];
  projects: ProjectShowcase[];
  assessments: AssessmentResult[];
}

export const ProfilePanel: React.FC<ProfilePanelProps> = ({
  uid,
  email,
  displayName,
  profile,
  skills,
  qualifications,
  projects,
  assessments,
}) => {
  const [fullName, setFullName] = useState(profile?.fullName || displayName);
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [location, setLocation] = useState(profile?.location || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [contactEmail, setContactEmail] = useState(profile?.email || email);
  const [phone, setPhone] = useState(profile?.phone || '');
  const [education, setEducation] = useState<EducationItem[]>(profile?.education ?? []);
  const [experience, setExperience] = useState<ExperienceItem[]>(profile?.experience ?? []);
  const [languages, setLanguages] = useState<LanguageItem[]>(profile?.languages ?? []);
  const [interestsInput, setInterestsInput] = useState(
    (profile?.careerInterests ?? []).join(', ')
  );
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName || displayName);
    setPhotoUrl(profile.photoUrl || '');
    setCountry(profile.country || '');
    setLocation(profile.location || '');
    setHeadline(profile.headline || '');
    setBio(profile.bio || '');
    setContactEmail(profile.email || email);
    setPhone(profile.phone || '');
    setEducation(profile.education ?? []);
    setExperience(profile.experience ?? []);
    setLanguages(profile.languages ?? []);
    setInterestsInput((profile.careerInterests ?? []).join(', '));
  }, [profile, displayName, email]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setStatusMessage(null);
    try {
      const uploaded = await uploadEvidenceFile(file);
      setPhotoUrl(uploaded.url);
      setStatusMessage({ type: 'ok', text: 'Profile photo uploaded. Click Save Profile to persist.' });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Photo upload failed.',
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !contactEmail.trim()) {
      setStatusMessage({ type: 'err', text: 'Full name and email are required.' });
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    try {
      const careerInterests = interestsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);
      const slug = sanitizeSlug(profile?.publicSlug || fullName, uid);
      const draft: CandidateProfile = {
        userId: uid,
        fullName: fullName.trim().slice(0, 120),
        photoUrl: normalizeUrl(photoUrl) || (photoUrl.startsWith('/src/assets/') ? photoUrl : ''),
        country: country.trim().slice(0, 100),
        location: location.trim().slice(0, 120),
        headline: headline.trim().slice(0, 180),
        bio: bio.trim().slice(0, 3000),
        email: contactEmail.trim().slice(0, 254),
        phone: phone.trim().slice(0, 40),
        education: education.slice(0, 20),
        experience: experience.slice(0, 25),
        languages: languages.slice(0, 20),
        careerInterests,
        shareEnabled: profile?.shareEnabled ?? false,
        shareContact: profile?.shareContact ?? false,
        publicSlug: slug,
        aiSummary: profile?.aiSummary ?? '',
        completionPct: 0,
        isDemo: false,
      };
      draft.completionPct = computeProfileCompletion(
        draft,
        skills.length,
        qualifications.length,
        projects.length
      );

      await setDoc(doc(db, 'profiles', uid), {
        ...draft,
        createdAt: profile?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (draft.shareEnabled) {
        await syncPublicPassport(draft, skills, qualifications, projects, assessments);
      }

      setStatusMessage({ type: 'ok', text: 'Candidate profile saved to database.' });
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('{')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, `profiles/${uid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">My Profile</h1>
          <p className="text-sm text-slate-600 mt-1">
            Personal identity, background, education, work history, languages, and career interests.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Profile'}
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

      {/* Identity & Photo */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="font-display text-base font-bold text-slate-900">
          Identity &amp; Professional Summary
        </h2>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-4 border-b border-slate-100">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={fullName}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-display text-xl font-bold text-slate-500 shrink-0">
              {fullName?.slice(0, 2).toUpperCase() || 'ID'}
            </div>
          )}
          <div className="space-y-2 flex-1">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingPhoto ? 'Uploading...' : 'Upload Photograph'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            <p className="text-xs text-slate-500">
              PNG, JPG, or WEBP up to 2 MB, or paste a verified HTTPS image URL below.
            </p>
            <input
              type="text"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://... or /api/uploads/..."
              className="w-full max-w-md px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Professional Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g., Full-Stack Software Engineer · Data Systems"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Country of Origin / Nationality
            </label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g., Syria, Ukraine, Sudan, Afghanistan"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Current City &amp; Country
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Berlin, Germany"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number (Optional &amp; Private)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+49 ..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Professional Biography
          </label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Summarize your core background, domain strengths, and target roles..."
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Career Interests (comma-separated)
          </label>
          <input
            type="text"
            value={interestsInput}
            onChange={(e) => setInterestsInput(e.target.value)}
            placeholder="Backend Engineering, Cloud Infrastructure, Data Analytics"
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </section>

      {/* Languages */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">Languages</h2>
          <button
            type="button"
            onClick={() =>
              setLanguages((prev) => [
                ...prev,
                { id: makeSafeId('lang'), language: '', proficiency: 'Professional' },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Language
          </button>
        </div>

        {languages.length === 0 ? (
          <p className="text-xs text-slate-500">No languages recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {languages.map((lang, idx) => (
              <div key={lang.id} className="grid sm:grid-cols-12 gap-3 items-center">
                <input
                  type="text"
                  value={lang.language}
                  placeholder="Language (e.g. English, Arabic)"
                  onChange={(e) =>
                    setLanguages((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, language: e.target.value } : item
                      )
                    )
                  }
                  className="sm:col-span-6 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={lang.proficiency}
                  onChange={(e) =>
                    setLanguages((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              proficiency: e.target.value as LanguageItem['proficiency'],
                            }
                          : item
                      )
                    )
                  }
                  className="sm:col-span-5 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Basic">Basic</option>
                  <option value="Conversational">Conversational</option>
                  <option value="Professional">Professional</option>
                  <option value="Native / Bilingual">Native / Bilingual</option>
                </select>
                <button
                  type="button"
                  onClick={() => setLanguages((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 p-2 text-slate-400 hover:text-red-600"
                  aria-label="Remove language"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Education */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">Education History</h2>
          <button
            type="button"
            onClick={() =>
              setEducation((prev) => [
                ...prev,
                {
                  id: makeSafeId('edu'),
                  institution: '',
                  degree: '',
                  field: '',
                  country: '',
                  startYear: '',
                  endYear: '',
                },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Education
          </button>
        </div>

        {education.length === 0 ? (
          <p className="text-xs text-slate-500">No education entries added yet.</p>
        ) : (
          <div className="space-y-4">
            {education.map((edu, idx) => (
              <div
                key={edu.id}
                className="p-4 bg-slate-50 border border-slate-200 rounded-lg grid md:grid-cols-6 gap-3"
              >
                <input
                  type="text"
                  placeholder="Institution"
                  value={edu.institution}
                  onChange={(e) =>
                    setEducation((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, institution: e.target.value } : item
                      )
                    )
                  }
                  className="md:col-span-3 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="Degree / Certificate"
                  value={edu.degree}
                  onChange={(e) =>
                    setEducation((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, degree: e.target.value } : item))
                    )
                  }
                  className="md:col-span-3 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="Field of Study"
                  value={edu.field}
                  onChange={(e) =>
                    setEducation((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, field: e.target.value } : item))
                    )
                  }
                  className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="Country"
                  value={edu.country}
                  onChange={(e) =>
                    setEducation((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, country: e.target.value } : item
                      )
                    )
                  }
                  className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <div className="md:col-span-2 flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Start"
                    value={edu.startYear}
                    onChange={(e) =>
                      setEducation((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, startYear: e.target.value } : item
                        )
                      )
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="End"
                    value={edu.endYear}
                    onChange={(e) =>
                      setEducation((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, endYear: e.target.value } : item
                        )
                      )
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setEducation((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 text-slate-400 hover:text-red-600 shrink-0"
                    aria-label="Remove education"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Work Experience */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">Work Experience</h2>
          <button
            type="button"
            onClick={() =>
              setExperience((prev) => [
                ...prev,
                {
                  id: makeSafeId('exp'),
                  role: '',
                  organization: '',
                  location: '',
                  startDate: '',
                  endDate: '',
                  summary: '',
                },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Experience
          </button>
        </div>

        {experience.length === 0 ? (
          <p className="text-xs text-slate-500">No work experience recorded yet.</p>
        ) : (
          <div className="space-y-4">
            {experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
              >
                <div className="grid md:grid-cols-4 gap-3">
                  <input
                    type="text"
                    placeholder="Role / Job Title"
                    value={exp.role}
                    onChange={(e) =>
                      setExperience((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, role: e.target.value } : item))
                      )
                    }
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Organization"
                    value={exp.organization}
                    onChange={(e) =>
                      setExperience((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, organization: e.target.value } : item
                        )
                      )
                    }
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={exp.location}
                    onChange={(e) =>
                      setExperience((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, location: e.target.value } : item
                        )
                      )
                    }
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Start"
                      value={exp.startDate}
                      onChange={(e) =>
                        setExperience((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, startDate: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                    <input
                      type="text"
                      placeholder="End"
                      value={exp.endDate}
                      onChange={(e) =>
                        setExperience((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, endDate: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setExperience((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-2 text-slate-400 hover:text-red-600 shrink-0"
                      aria-label="Remove experience"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  placeholder="Key responsibilities and measurable impact..."
                  value={exp.summary}
                  onChange={(e) =>
                    setExperience((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, summary: e.target.value } : item
                      )
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </form>
  );
};
