import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserSearch,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { deleteJobPost, setJobPostStatus } from '../lib/firestoreActions';
import { useJobsI18n } from '../lib/jobsI18n';
import {
  JOB_EMPLOYMENT_TYPES,
  JOB_EXPERIENCE_LEVELS,
  JOB_ROLE_CATEGORIES,
  formatRelativeTime,
  sanitizeMailtoHref,
  sanitizeTelHref,
  sanitizeWhatsAppHref,
  type JobPost,
  type JobPostType,
  type UserProfile,
} from '../types/models';
import { JobPostModal } from './JobPostModal';

interface JobsViewProps {
  profile: UserProfile;
  isAdmin: boolean;
  onNotice: (message: string) => void;
}

type JobsFilterTab = 'offering' | 'seeking' | 'all' | 'mine';

function getMillis(ts: { toMillis?: () => number } | null | undefined): number {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  return ts.toMillis();
}

export function JobsView({ profile, isAdmin, onNotice }: JobsViewProps) {
  const jt = useJobsI18n();
  const [posts, setPosts] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState<JobsFilterTab>('offering');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [experienceFilter, setExperienceFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('');
  const [showClosed, setShowClosed] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<JobPost | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'jobPosts'), limit(150));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as JobPost)
          .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
        setPosts(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'jobPosts');
      },
    );
    return unsub;
  }, []);

  const counts = useMemo(() => {
    let offering = 0;
    let seeking = 0;
    let mine = 0;
    posts.forEach((p) => {
      if (p.ownerUid === profile.uid) mine += 1;
      if (p.status === 'open' || showClosed) {
        if (p.type === 'offering') offering += 1;
        else seeking += 1;
      }
    });
    return { offering, seeking, mine, all: offering + seeking };
  }, [posts, profile.uid, showClosed]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();
    return posts.filter((p) => {
      if (activeSubTab === 'mine') {
        if (p.ownerUid !== profile.uid) return false;
      } else {
        if (!showClosed && p.status !== 'open') return false;
        if (activeSubTab !== 'all' && p.type !== activeSubTab) return false;
      }
      if (categoryFilter !== 'all' && p.roleCategory !== categoryFilter) return false;
      if (typeFilter !== 'all' && p.employmentType !== typeFilter) return false;
      if (experienceFilter !== 'all' && p.experience !== experienceFilter) return false;
      if (loc && !p.location.toLowerCase().includes(loc)) return false;
      if (q) {
        const hay = `${p.title} ${p.roleCategory} ${p.location} ${p.description} ${p.ownerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    posts,
    activeSubTab,
    profile.uid,
    showClosed,
    categoryFilter,
    typeFilter,
    experienceFilter,
    locationFilter,
    search,
  ]);

  const hasFilters =
    Boolean(search.trim()) ||
    Boolean(locationFilter.trim()) ||
    categoryFilter !== 'all' ||
    typeFilter !== 'all' ||
    experienceFilter !== 'all' ||
    showClosed;

  const clearFilters = () => {
    setSearch('');
    setLocationFilter('');
    setCategoryFilter('all');
    setTypeFilter('all');
    setExperienceFilter('all');
    setShowClosed(false);
  };

  const handleToggleStatus = async (post: JobPost) => {
    const next = post.status === 'open' ? 'closed' : 'open';
    await setJobPostStatus(post.id, next);
    onNotice(next === 'closed' ? jt.closedMsg : jt.reopenedMsg);
  };

  const handleDelete = async (id: string) => {
    await deleteJobPost(id);
    setConfirmDeleteId(null);
    onNotice(jt.deletedMsg);
  };

  const defaultModalType: JobPostType = activeSubTab === 'seeking' ? 'seeking' : 'offering';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
            {jt.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{jt.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingPost(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          {jt.postBtn}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'offering', label: jt.tabOffering, count: counts.offering, icon: Briefcase },
              { key: 'seeking', label: jt.tabSeeking, count: counts.seeking, icon: UserSearch },
              { key: 'all', label: jt.tabAll, count: counts.all },
              { key: 'mine', label: jt.tabMine, count: counts.mine },
            ] as {
              key: JobsFilterTab;
              label: string;
              count: number;
              icon?: typeof Briefcase;
            }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveSubTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-teal-600 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-teal-100' : 'text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {filteredPosts.length} {jt.postsCountSuffix}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={jt.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
        >
          <option value="all">{jt.allCategories}</option>
          {JOB_ROLE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {jt.categoryLabels[cat] || cat}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
        >
          <option value="all">{jt.allTypes}</option>
          {JOB_EMPLOYMENT_TYPES.map((et) => (
            <option key={et} value={et}>
              {jt.employmentLabels[et]}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          placeholder={jt.locationFilterPlaceholder}
          className="px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
        />
        <div className="sm:col-span-2 lg:col-span-5 flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={experienceFilter}
              onChange={(e) => setExperienceFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
            >
              <option value="all">{jt.allExperience}</option>
              {JOB_EXPERIENCE_LEVELS.map((exp) => (
                <option key={exp} value={exp}>
                  {jt.experienceLabels[exp]}
                </option>
              ))}
            </select>
            {activeSubTab !== 'mine' && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showClosed}
                  onChange={(e) => setShowClosed(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                {jt.showClosed}
              </label>
            )}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              {jt.clearFilters}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          ...
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="font-display text-base font-semibold text-slate-900">{jt.emptyTitle}</p>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {activeSubTab === 'mine' ? jt.emptyMine : jt.emptyBody}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredPosts.map((post) => {
            const isOwner = post.ownerUid === profile.uid;
            const canManage = isOwner || isAdmin;
            const telHref = sanitizeTelHref(post.phone);
            const waHref = sanitizeWhatsAppHref(
              post.whatsapp,
              `${
                post.type === 'offering' ? jt.whatsappGreetingOffering : jt.whatsappGreetingSeeking
              } ${post.title}`,
            );
            const mailHref = sanitizeMailtoHref(post.email);

            return (
              <article
                key={post.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  post.status === 'closed'
                    ? 'border-slate-200 opacity-75'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span
                          className={
                            post.type === 'offering' ? 'text-teal-700' : 'text-indigo-700'
                          }
                        >
                          {post.type === 'offering' ? jt.badgeOffering : jt.badgeSeeking}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500">
                          {jt.categoryLabels[post.roleCategory] || post.roleCategory}
                        </span>
                        {post.status === 'closed' && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="text-rose-700">{jt.statusClosed}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 mt-1 break-words">
                        {post.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {jt.postedBy}: {post.ownerName}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                      {formatRelativeTime(post.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {post.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {jt.employmentLabels[post.employmentType]} ·{' '}
                      {jt.experienceLabels[post.experience]}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900">
                    {post.salary || jt.salaryNotSpecified}
                  </p>

                  {post.description && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line line-clamp-4">
                      {post.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    {telHref && (
                      <a
                        href={telHref}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        {jt.callBtn}
                      </a>
                    )}
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        {jt.whatsappBtn}
                      </a>
                    )}
                    {mailHref && (
                      <a
                        href={mailHref}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        {jt.emailBtn}
                      </a>
                    )}
                  </div>

                  {canManage && (
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPost(post);
                          setModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        {jt.editBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(post)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                      >
                        {post.status === 'open' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {jt.closePostBtn}
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" />
                            {jt.reopenPostBtn}
                          </>
                        )}
                      </button>
                      {confirmDeleteId === post.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-[11px] text-rose-700">{jt.confirmDelete}</span>
                          <button
                            type="button"
                            onClick={() => void handleDelete(post.id)}
                            className="px-2 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer"
                          >
                            {jt.deleteBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            {jt.cancelBtn}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(post.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {jt.deleteBtn}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <JobPostModal
          profile={profile}
          defaultType={defaultModalType}
          editingPost={editingPost}
          onClose={() => {
            setModalOpen(false);
            setEditingPost(null);
          }}
          onSaved={(msg) => {
            setModalOpen(false);
            setEditingPost(null);
            onNotice(msg);
          }}
        />
      )}
    </div>
  );
}
