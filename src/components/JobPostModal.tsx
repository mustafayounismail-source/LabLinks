import React, { useState } from 'react';
import { Briefcase, UserSearch, X } from 'lucide-react';
import { createJobPost, updateJobPost } from '../lib/firestoreActions';
import { useJobsI18n } from '../lib/jobsI18n';
import {
  JOB_EMPLOYMENT_TYPES,
  JOB_EXPERIENCE_LEVELS,
  JOB_ROLE_CATEGORIES,
  type JobEmploymentType,
  type JobExperienceLevel,
  type JobPost,
  type JobPostType,
  type UserProfile,
} from '../types/models';

interface JobPostModalProps {
  profile: UserProfile;
  defaultType: JobPostType;
  editingPost?: JobPost | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function JobPostModal({
  profile,
  defaultType,
  editingPost = null,
  onClose,
  onSaved,
}: JobPostModalProps) {
  const jt = useJobsI18n();
  const [type, setType] = useState<JobPostType>(editingPost?.type || defaultType);
  const [title, setTitle] = useState(editingPost?.title || '');
  const [roleCategory, setRoleCategory] = useState(
    editingPost?.roleCategory || JOB_ROLE_CATEGORIES[0],
  );
  const [employmentType, setEmploymentType] = useState<JobEmploymentType>(
    editingPost?.employmentType || 'full_time',
  );
  const [experience, setExperience] = useState<JobExperienceLevel>(
    editingPost?.experience || '1_3_years',
  );
  const [location, setLocation] = useState(editingPost?.location || profile.regionName || '');
  const [salary, setSalary] = useState(editingPost?.salary || '');
  const [description, setDescription] = useState(editingPost?.description || '');
  const [phone, setPhone] = useState(editingPost?.phone || profile.phone || '');
  const [whatsapp, setWhatsapp] = useState(
    editingPost?.whatsapp || profile.whatsapp || profile.phone || '',
  );
  const [email, setEmail] = useState(editingPost?.email || profile.email || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 3) {
      setError(jt.errTitle);
      return;
    }
    if (location.trim().length < 2) {
      setError(jt.errLocation);
      return;
    }
    if (!phone.trim() && !whatsapp.trim() && !email.trim()) {
      setError(jt.errContact);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type,
        title: title.trim(),
        roleCategory,
        employmentType,
        experience,
        location: location.trim(),
        salary: salary.trim(),
        description: description.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        email: email.trim(),
      };
      if (editingPost) {
        await updateJobPost(editingPost.id, payload);
        onSaved(jt.updatedMsg);
      } else {
        await createJobPost({ profile, input: payload });
        onSaved(jt.publishedMsg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save job post.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingPost ? jt.modalEditTitle : jt.modalNewTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{jt.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label={jt.cancelBtn}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto clean-scroll p-6 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">{jt.typeLabel}</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('offering')}
                className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                  type === 'offering'
                    ? 'border-teal-600 bg-teal-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <Briefcase
                  className={`w-4 h-4 mb-1.5 ${
                    type === 'offering' ? 'text-teal-700' : 'text-slate-500'
                  }`}
                />
                <p className="text-sm font-semibold text-slate-900">{jt.typeOfferingLabel}</p>
                <p className="text-xs text-slate-500 mt-0.5">{jt.typeOfferingHint}</p>
              </button>
              <button
                type="button"
                onClick={() => setType('seeking')}
                className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                  type === 'seeking'
                    ? 'border-teal-600 bg-teal-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <UserSearch
                  className={`w-4 h-4 mb-1.5 ${
                    type === 'seeking' ? 'text-teal-700' : 'text-slate-500'
                  }`}
                />
                <p className="text-sm font-semibold text-slate-900">{jt.typeSeekingLabel}</p>
                <p className="text-xs text-slate-500 mt-0.5">{jt.typeSeekingHint}</p>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {jt.titleLabel} *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'offering' ? jt.titlePlaceholderOffering : jt.titlePlaceholderSeeking
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {jt.categoryLabel}
              </label>
              <select
                value={roleCategory}
                onChange={(e) => setRoleCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              >
                {JOB_ROLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {jt.categoryLabels[cat] || cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {jt.employmentLabel}
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as JobEmploymentType)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              >
                {JOB_EMPLOYMENT_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {jt.employmentLabels[et]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {jt.experienceLabel}
              </label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value as JobExperienceLevel)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              >
                {JOB_EXPERIENCE_LEVELS.map((exp) => (
                  <option key={exp} value={exp}>
                    {jt.experienceLabels[exp]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {jt.locationLabel} *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={jt.locationPlaceholder}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {jt.salaryLabel}
              </label>
              <input
                type="text"
                maxLength={60}
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder={jt.salaryPlaceholder}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {jt.descriptionLabel}
            </label>
            <textarea
              rows={4}
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'offering'
                  ? jt.descriptionPlaceholderOffering
                  : jt.descriptionPlaceholderSeeking
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {jt.phoneLabel}
              </label>
              <input
                type="tel"
                dir="ltr"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+964 770 ..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {jt.whatsappLabel}
              </label>
              <input
                type="tel"
                dir="ltr"
                maxLength={40}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+964 770 ..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {jt.emailLabel}
              </label>
              <input
                type="email"
                dir="ltr"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              {jt.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving
                ? editingPost
                  ? jt.savingBtn
                  : jt.publishingBtn
                : editingPost
                  ? jt.saveBtn
                  : jt.publishBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
