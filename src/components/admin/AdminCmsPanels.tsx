import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import {
  DEFAULT_LOGO_PATH,
  IMG_BUSINESS,
  IMG_ELECTION,
  IMG_NGO,
  IMG_PLAYSCHOOL,
  VERTICAL_LIST,
} from '../../data/catalog';
import type { VerticalSlug } from '../../types/advisory';
import { SITE_CONFIG_MAX_LENGTHS } from '../../utils/firestoreSanitizers';
import {
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  buildTestLeadSheetPayload,
  isValidGoogleSheetsWebhookUrl,
  resolveGoogleSheetsWebhookUrl,
  sendLeadToGoogleSheets,
} from '../../utils/googleSheets';
import { resolveBrandLogoSrc } from '../../utils/brandLogo';
import { hasPermission } from '../../utils/rbac';
import { BrandLogo } from '../BrandLogo';
import { Image } from '../Image';
import { validateFaqInput } from '../../utils/seo';
import { validateSafeUrl } from '../../utils/validators';

export function ServicesManagerPanel() {
  const { services, addService, deleteService, activeRole } = useAdvisory();
  const canEdit = hasPermission(activeRole, 'manage_services');

  const [filterVertical, setFilterVertical] = useState<'all' | VerticalSlug>('all');
  const [search, setSearch] = useState('');

  // New Service form
  const [vertical, setVertical] = useState<VerticalSlug>('business-growth');
  const [subCategory, setSubCategory] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visibleServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (filterVertical !== 'all' && s.vertical !== filterVertical) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        (s.subCategory && s.subCategory.toLowerCase().includes(q))
      );
    });
  }, [services, filterVertical, search]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setFeedback(null);
    setErrorMsg(null);
    if (title.trim().length < 3 || summary.trim().length < 5) {
      setErrorMsg('Please enter a service title (3+ chars) and short description.');
      return;
    }
    setSaving(true);
    try {
      const created = await addService({
        vertical,
        subCategory: subCategory.trim() || undefined,
        title,
        summary,
        featured: true,
      });
      setTitle('');
      setSubCategory('');
      setSummary('');
      setFeedback(
        `Added "${created.title}" to ${created.vertical} and synced to Cloud Firestore.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save service right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteService = async (id: string, svcTitle: string) => {
    setFeedback(null);
    setErrorMsg(null);
    setDeletingId(id);
    try {
      await deleteService(id);
      setConfirmDeleteId(null);
      setFeedback(`Removed "${svcTitle}" successfully.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to remove service right now.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans">
          Services Catalog Manager
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Add new services to any of the four verticals or manage the {services.length} active catalog items.
        </p>
      </div>

      {canEdit ? (
        <form
          onSubmit={handleAdd}
          className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Add New Consulting Service
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="admin-svc-vertical" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Business Vertical
              </label>
              <select
                id="admin-svc-vertical"
                value={vertical}
                onChange={(e) => setVertical(e.target.value as VerticalSlug)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {VERTICAL_LIST.map((v) => (
                  <option key={v.slug} value={v.slug}>
                    {v.indexLabel}. {v.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="admin-svc-subcat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Sub-Category / Section
              </label>
              <input
                id="admin-svc-subcat"
                type="text"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                placeholder="e.g., B. CSR Funding & Corporate Grants"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="admin-svc-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Service Title *
              </label>
              <input
                id="admin-svc-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., ESG Sustainability Audit Advisory"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="admin-svc-summary" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Service Summary *
            </label>
            <textarea
              id="admin-svc-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise scope and deliverables..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {errorMsg ? (
              <p
                role="alert"
                className="text-xs text-rose-700 dark:text-rose-400 flex items-center gap-1.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </p>
            ) : feedback ? (
              <p
                role="status"
                className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Add Service to Catalog'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          Your active RBAC role ({activeRole}) has read-only access to the Services Catalog.
        </div>
      )}

      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterVertical('all')}
              className={`px-2.5 py-1 text-xs rounded-md font-medium ${
                filterVertical === 'all'
                  ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({services.length})
            </button>
            {VERTICAL_LIST.map((v) => (
              <button
                key={v.slug}
                type="button"
                onClick={() => setFilterVertical(v.slug)}
                className={`px-2.5 py-1 text-xs rounded-md font-medium ${
                  filterVertical === v.slug
                    ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {v.shortTitle}
              </button>
            ))}
          </div>
          <input
            type="text"
            aria-label="Filter catalog table"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter services..."
            className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>

        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 sticky top-0">
              <tr>
                <th className="py-2.5 px-4 font-semibold">#</th>
                <th className="py-2.5 px-4 font-semibold">Service Title</th>
                <th className="py-2.5 px-4 font-semibold">Vertical</th>
                <th className="py-2.5 px-4 font-semibold">Section</th>
                <th className="py-2.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleServices.slice(0, 80).map((svc) => (
                <tr
                  key={svc.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                    {svc.number}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                    {svc.title}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                    {svc.vertical}
                  </td>
                  <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">
                    {svc.subCategory || '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {canEdit &&
                      (confirmDeleteId === svc.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === svc.id}
                            onClick={() => void handleDeleteService(svc.id, svc.title)}
                            className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            {deletingId === svc.id ? 'Removing...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === svc.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(svc.id)}
                          aria-label={`Delete ${svc.title}`}
                          className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function BlogCmsPanel() {
  const {
    blogPosts,
    addBlogPost,
    toggleBlogPublish,
    deleteBlogPost,
    activeRole,
  } = useAdvisory();
  const canEdit = hasPermission(activeRole, 'manage_blog');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Business Growth');
  const [author, setAuthor] = useState('TiyaSo Advisory Desk');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState(IMG_BUSINESS);
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setFeedback(null);
    setErrorMsg(null);
    if (title.trim().length < 4 || content.trim().length < 20) {
      setErrorMsg('Please provide a headline (4+ chars) and article body (20+ chars).');
      return;
    }
    setSaving(true);
    try {
      const created = await addBlogPost({
        title,
        category,
        author,
        excerpt: excerpt.trim() || content.trim().slice(0, 160),
        content,
        coverImage,
        readTimeMinutes: Math.max(2, Math.ceil(content.split(/\s+/).length / 180)),
        published,
      });
      setTitle('');
      setExcerpt('');
      setContent('');
      setFeedback(
        `"${created.title}" saved to Cloud Firestore (${created.published ? 'Published live' : 'Draft'}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save blog post right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBlog = async (id: string) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await toggleBlogPublish(id);
      setFeedback('Blog publication status updated in Cloud Firestore.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to update blog publication status.'
      );
    }
  };

  const handleDeleteBlog = async (id: string, postTitle: string) => {
    setFeedback(null);
    setErrorMsg(null);
    setDeletingId(id);
    try {
      await deleteBlogPost(id);
      setConfirmDeleteId(null);
      setFeedback(`Deleted "${postTitle}" successfully.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to delete blog post.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans">
          News &amp; Blog Publishing Desk
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Draft, publish, or archive advisory briefs displayed on the public News &amp; Blog page.
        </p>
      </div>

      {canEdit ? (
        <form
          onSubmit={handlePublish}
          className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Compose New Article
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="admin-blog-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Article Headline *
              </label>
              <input
                id="admin-blog-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 2027 MSME Credit Guarantee & Startup Registration Guide"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="admin-blog-category" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                id="admin-blog-category"
                value={category}
                onChange={(e) => {
                  const val = e.target.value;
                  setCategory(val);
                  if (val === 'Play School Setup') setCoverImage(IMG_PLAYSCHOOL);
                  else if (val === 'Election Campaign') setCoverImage(IMG_ELECTION);
                  else if (val === 'NGO Growth') setCoverImage(IMG_NGO);
                  else setCoverImage(IMG_BUSINESS);
                }}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="Business Growth">Business Growth</option>
                <option value="Play School Setup">Play School Setup</option>
                <option value="Election Campaign">Election Campaign</option>
                <option value="NGO Growth">NGO Growth</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-blog-author" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Author Name
              </label>
              <input
                id="admin-blog-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="admin-blog-excerpt" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Short Excerpt
              </label>
              <input
                id="admin-blog-excerpt"
                type="text"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="1-sentence summary shown on cards..."
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-blog-content" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Article Body *
            </label>
            <textarea
              id="admin-blog-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write full advisory insights here..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
              />
              <span>Publish immediately on live News &amp; Blog page</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Blog Post'}</span>
            </button>
          </div>
          {errorMsg && (
            <p
              role="alert"
              className="text-xs text-rose-700 dark:text-rose-400 flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </p>
          )}
          {feedback && (
            <p
              role="status"
              className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{feedback}</span>
            </p>
          )}
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          Your active RBAC role ({activeRole}) cannot publish or delete blog posts.
        </div>
      )}

      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-2.5 px-4 font-semibold">Headline</th>
              <th className="py-2.5 px-4 font-semibold">Category</th>
              <th className="py-2.5 px-4 font-semibold">Status</th>
              <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {blogPosts.map((post) => (
              <tr key={post.id}>
                <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                  {post.title}
                </td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                  {post.category}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={
                      post.published
                        ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                        : 'text-amber-700 dark:text-amber-400 font-medium'
                    }
                  >
                    {post.published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-3">
                  {canEdit && (
                    <div className="inline-flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleBlog(post.id)}
                        className="text-[#0B2559] dark:text-[#E0A82E] hover:underline font-medium cursor-pointer"
                      >
                        {post.published ? 'Unpublish' : 'Publish'}
                      </button>
                      {confirmDeleteId === post.id ? (
                        <span className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === post.id}
                            onClick={() => void handleDeleteBlog(post.id, post.title)}
                            className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            {deletingId === post.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === post.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(post.id)}
                          aria-label={`Delete ${post.title}`}
                          className="text-rose-600 dark:text-rose-400 hover:underline font-medium cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ContactEditorPanel() {
  const { siteConfig, updateSiteConfig, activeRole, activeActorEmail } = useAdvisory();
  const canEdit = hasPermission(activeRole, 'manage_contact');

  const [contactEmail, setContactEmail] = useState(siteConfig.contactEmail);
  const [contactPhone, setContactPhone] = useState(siteConfig.contactPhone);
  const [whatsappNumber, setWhatsappNumber] = useState(siteConfig.whatsappNumber);
  const [officeAddress, setOfficeAddress] = useState(siteConfig.officeAddress);
  const [workingHours, setWorkingHours] = useState(siteConfig.workingHours);
  const [regionalOffices, setRegionalOffices] = useState(siteConfig.regionalOffices);
  const [linkedinUrl, setLinkedinUrl] = useState(siteConfig.linkedinUrl);
  const [twitterUrl, setTwitterUrl] = useState(siteConfig.twitterUrl);
  const [facebookUrl, setFacebookUrl] = useState(siteConfig.facebookUrl);
  const [instagramUrl, setInstagramUrl] = useState(siteConfig.instagramUrl);
  const [youtubeUrl, setYoutubeUrl] = useState(siteConfig.youtubeUrl);
  const [googleSheetsWebhookUrl, setGoogleSheetsWebhookUrl] = useState(
    resolveGoogleSheetsWebhookUrl(siteConfig.googleSheetsWebhookUrl)
  );
  const [showAppsScript, setShowAppsScript] = useState(false);
  const [testingSheet, setTestingSheet] = useState(false);
  const [sheetStatusMsg, setSheetStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Keep form fields synchronized whenever live Firestore `siteConfig/main` hydrates
  useEffect(() => {
    setContactEmail(siteConfig.contactEmail);
    setContactPhone(siteConfig.contactPhone);
    setWhatsappNumber(siteConfig.whatsappNumber);
    setOfficeAddress(siteConfig.officeAddress);
    setWorkingHours(siteConfig.workingHours);
    setRegionalOffices(siteConfig.regionalOffices);
    setLinkedinUrl(siteConfig.linkedinUrl);
    setTwitterUrl(siteConfig.twitterUrl);
    setFacebookUrl(siteConfig.facebookUrl);
    setInstagramUrl(siteConfig.instagramUrl);
    setYoutubeUrl(siteConfig.youtubeUrl);
    setGoogleSheetsWebhookUrl(
      resolveGoogleSheetsWebhookUrl(siteConfig.googleSheetsWebhookUrl)
    );
  }, [
    siteConfig.updatedAt,
    siteConfig.contactEmail,
    siteConfig.contactPhone,
    siteConfig.whatsappNumber,
    siteConfig.officeAddress,
    siteConfig.workingHours,
    siteConfig.regionalOffices,
    siteConfig.linkedinUrl,
    siteConfig.twitterUrl,
    siteConfig.facebookUrl,
    siteConfig.instagramUrl,
    siteConfig.youtubeUrl,
    siteConfig.googleSheetsWebhookUrl,
  ]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSavedMsg(null);
    setErrorMsg(null);
    const urls = [linkedinUrl, twitterUrl, facebookUrl, instagramUrl, youtubeUrl];
    if (urls.some((u) => !validateSafeUrl(u))) {
      setErrorMsg('Social URLs must start with https:// or http://.');
      return;
    }
    if (!isValidGoogleSheetsWebhookUrl(googleSheetsWebhookUrl)) {
      setErrorMsg(
        'Google Sheets Webhook URL must be a valid https://script.google.com/macros/s/.../exec URL (or left blank to disable).'
      );
      return;
    }
    setSaving(true);
    try {
      await updateSiteConfig({
        contactEmail,
        contactPhone,
        whatsappNumber,
        officeAddress,
        workingHours,
        regionalOffices,
        linkedinUrl,
        twitterUrl,
        facebookUrl,
        instagramUrl,
        youtubeUrl,
        googleSheetsWebhookUrl: googleSheetsWebhookUrl.trim(),
      });
      setSavedMsg(
        'Contact Us details and Google Sheets Lead Sync saved to Cloud Firestore and updated live.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to save contact details right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestLead = async () => {
    setSheetStatusMsg(null);
    const target = googleSheetsWebhookUrl.trim();
    if (!target || !isValidGoogleSheetsWebhookUrl(target)) {
      setSheetStatusMsg(
        'Please enter a valid Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec).'
      );
      return;
    }
    setTestingSheet(true);
    try {
      const res = await sendLeadToGoogleSheets(
        target,
        buildTestLeadSheetPayload(activeActorEmail)
      );
      setSheetStatusMsg(
        res.sent
          ? 'Test lead dispatched to Google Sheets! Check your sheet for the new "Test Lead" row.'
          : `Could not send test lead: ${res.reason || 'Unknown error'}`
      );
    } finally {
      setTestingSheet(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans">
          Contact Us Page &amp; Social Channels Editor
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Changes reflect immediately across the Contact Us page, vertical desks, and Footer.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cfg-email" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Official Contact Email
            </label>
            <input
              id="cfg-email"
              type="email"
              disabled={!canEdit}
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-phone" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Advisory Helpline Phone
            </label>
            <input
              id="cfg-phone"
              type="text"
              disabled={!canEdit}
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-whatsapp" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              WhatsApp Consultation Number
            </label>
            <input
              id="cfg-whatsapp"
              type="text"
              disabled={!canEdit}
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="cfg-hours" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Working Hours
            </label>
            <input
              id="cfg-hours"
              type="text"
              disabled={!canEdit}
              value={workingHours}
              onChange={(e) => setWorkingHours(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="cfg-address" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Registered Office Address
          </label>
          <textarea
            id="cfg-address"
            rows={2}
            disabled={!canEdit}
            value={officeAddress}
            onChange={(e) => setOfficeAddress(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label htmlFor="cfg-regions" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Regional Offices
          </label>
          <input
            id="cfg-regions"
            type="text"
            disabled={!canEdit}
            value={regionalOffices}
            onChange={(e) => setRegionalOffices(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          {[
            { id: 'soc-li', label: 'LinkedIn URL', val: linkedinUrl, set: setLinkedinUrl },
            { id: 'soc-tw', label: 'X / Twitter URL', val: twitterUrl, set: setTwitterUrl },
            { id: 'soc-fb', label: 'Facebook URL', val: facebookUrl, set: setFacebookUrl },
            { id: 'soc-ig', label: 'Instagram URL', val: instagramUrl, set: setInstagramUrl },
            { id: 'soc-yt', label: 'YouTube URL', val: youtubeUrl, set: setYoutubeUrl },
          ].map((f) => (
            <div key={f.id}>
              <label htmlFor={f.id} className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {f.label}
              </label>
              <input
                id={f.id}
                type="url"
                disabled={!canEdit}
                value={f.val}
                onChange={(e) => f.set(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          ))}
        </div>

        {/* Google Sheets Automatic Lead Sync */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                Google Sheets Automatic Lead Sync (Apps Script Webhook)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Every Package Enquiry, Contact Inquiry, and Consultation Booking automatically appends a row to your connected Google Sheet.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAppsScript((prev) => !prev)}
              className="text-xs font-semibold text-[#0B2559] dark:text-[#E8BA4C] hover:underline self-start sm:self-auto whitespace-nowrap"
            >
              {showAppsScript ? 'Hide Apps Script Code' : 'View Apps Script Code'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="cfg-sheets-webhook"
              type="url"
              aria-label="Google Sheets Apps Script Web App URL"
              disabled={!canEdit}
              value={googleSheetsWebhookUrl}
              onChange={(e) => setGoogleSheetsWebhookUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              disabled={testingSheet || !googleSheetsWebhookUrl.trim()}
              onClick={() => void handleSendTestLead()}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-[#C8921F] text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap disabled:opacity-60"
            >
              {testingSheet ? 'Sending...' : 'Send Test Lead'}
            </button>
          </div>

          {sheetStatusMsg && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              {sheetStatusMsg}
            </p>
          )}

          {showAppsScript && (
            <div className="p-3.5 rounded-lg bg-slate-900 text-slate-100 border border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>Paste this into Google Sheet → Extensions → Apps Script → Deploy as Web App (Anyone)</span>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard) {
                      void navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
                      setSheetStatusMsg('Apps Script code copied to clipboard.');
                    }
                  }}
                  className="px-2.5 py-1 rounded bg-[#C8921F] text-[#061229] font-semibold"
                >
                  Copy Code
                </button>
              </div>
              <pre className="text-[11px] font-mono overflow-x-auto leading-relaxed text-slate-200 max-h-56">
                {GOOGLE_APPS_SCRIPT_TEMPLATE}
              </pre>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {errorMsg ? (
            <p
              role="alert"
              className="text-xs text-rose-700 dark:text-rose-400 flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </p>
          ) : savedMsg ? (
            <p
              role="status"
              className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{savedMsg}</span>
            </p>
          ) : (
            <span />
          )}
          {canEdit && (
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Contact Details'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export function BrandHeaderFooterPanel() {
  const { siteConfig, updateSiteConfig, activeRole } = useAdvisory();
  const canEdit = hasPermission(activeRole, 'customize_brand');

  const [brandName, setBrandName] = useState(siteConfig.brandName);
  const [poweredBy, setPoweredBy] = useState(siteConfig.poweredBy);
  const [headerCtaLabel, setHeaderCtaLabel] = useState(siteConfig.headerCtaLabel);
  const [showAnnouncement, setShowAnnouncement] = useState(
    siteConfig.showAnnouncement
  );
  const [announcementText, setAnnouncementText] = useState(
    siteConfig.announcementText
  );
  const [footerTagline, setFooterTagline] = useState(siteConfig.footerTagline);
  const [newsletterHeading, setNewsletterHeading] = useState(
    siteConfig.newsletterHeading
  );
  const [copyrightText, setCopyrightText] = useState(siteConfig.copyrightText);
  const [logoPreview, setLogoPreview] = useState(
    siteConfig.logoDataUrl || DEFAULT_LOGO_PATH
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync form fields whenever live Firestore `siteConfig/main` finishes hydrating
  useEffect(() => {
    setBrandName(siteConfig.brandName);
    setPoweredBy(siteConfig.poweredBy);
    setHeaderCtaLabel(siteConfig.headerCtaLabel);
    setShowAnnouncement(siteConfig.showAnnouncement);
    setAnnouncementText(siteConfig.announcementText);
    setFooterTagline(siteConfig.footerTagline);
    setNewsletterHeading(siteConfig.newsletterHeading);
    setCopyrightText(siteConfig.copyrightText);
    setLogoPreview(siteConfig.logoDataUrl || DEFAULT_LOGO_PATH);
  }, [
    siteConfig.updatedAt,
    siteConfig.brandName,
    siteConfig.poweredBy,
    siteConfig.headerCtaLabel,
    siteConfig.showAnnouncement,
    siteConfig.announcementText,
    siteConfig.footerTagline,
    siteConfig.newsletterHeading,
    siteConfig.copyrightText,
    siteConfig.logoDataUrl,
  ]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload a valid PNG, JPG, SVG, or WebP image file.');
      return;
    }
    if (file.size > 400_000) {
      setErrorMsg('Logo file must be under 400 KB for fast page loading.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoPreview(reader.result);
        setStatusMsg('New logo loaded. Click "Save Branding & Layout" to publish.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setStatusMsg(null);
    setErrorMsg(null);
    if (brandName.trim().length < 2) {
      setErrorMsg('Brand Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await updateSiteConfig({
        brandName,
        poweredBy,
        logoDataUrl: logoPreview,
        headerCtaLabel,
        showAnnouncement,
        announcementText,
        footerTagline,
        newsletterHeading,
        copyrightText,
      });
      setStatusMsg(
        'Logo, Header, and Footer customization saved to Cloud Firestore and synced live across the site.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to save branding and layout settings right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans">
          Logo Upload, Header &amp; Footer Customizer
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Upload a custom company logo and customize the site header CTA, announcement bar, and footer copy.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-6"
      >
        {/* Logo Upload */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="bg-white px-3 py-2 rounded-lg border border-slate-200">
                <BrandLogo
                  surface="light"
                  logoDataUrl={logoPreview}
                  alt="Brand logo light mode preview"
                  width={160}
                  height={77}
                  className="h-10 w-auto object-contain max-w-[155px]"
                />
              </div>
              <div className="bg-[#061229] px-3 py-2 rounded-lg border border-slate-700">
                <BrandLogo
                  surface="dark"
                  logoDataUrl={logoPreview}
                  alt="Brand logo dark mode preview"
                  width={160}
                  height={77}
                  className="h-10 w-auto object-contain max-w-[155px]"
                />
              </div>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Primary Brand Logo (Light &amp; Dark)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Transparent Navy/Gold on light · White/Yellow on dark header &amp; footer · Max 400 KB
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <a
                  href={resolveBrandLogoSrc(logoPreview, 'light')}
                  download="tiyaso-logo-light.png"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#C8921F] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#0B2559] dark:text-[#E0A82E]" />
                  <span>Download Light Logo (PNG)</span>
                </a>
                <a
                  href={resolveBrandLogoSrc(logoPreview, 'dark')}
                  download="tiyaso-logo-dark.png"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#061229] hover:border-[#E0A82E] text-xs font-medium text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#E0A82E]" />
                  <span>Download Dark Logo (PNG)</span>
                </a>
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2559] text-white text-xs font-semibold cursor-pointer hover:bg-[#123375]">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Logo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setLogoPreview(DEFAULT_LOGO_PATH);
                  setStatusMsg('Restored official TiyaSo Navy & Gold logo. Click Save to apply.');
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
            </div>
          )}
        </div>

        {/* Header Customization */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Header Customization
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="hdr-brand" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Brand Name
              </label>
              <input
                id="hdr-brand"
                type="text"
                maxLength={SITE_CONFIG_MAX_LENGTHS.brandName}
                disabled={!canEdit}
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="hdr-powered" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Powered By Attribution
              </label>
              <input
                id="hdr-powered"
                type="text"
                maxLength={SITE_CONFIG_MAX_LENGTHS.poweredBy}
                disabled={!canEdit}
                value={poweredBy}
                onChange={(e) => setPoweredBy(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="hdr-cta" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Primary Header Button Label
              </label>
              <input
                id="hdr-cta"
                type="text"
                maxLength={SITE_CONFIG_MAX_LENGTHS.headerCtaLabel}
                disabled={!canEdit}
                value={headerCtaLabel}
                onChange={(e) => setHeaderCtaLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={showAnnouncement}
                onChange={(e) => setShowAnnouncement(e.target.checked)}
              />
              <span>Display top announcement bar above header</span>
            </label>
            {showAnnouncement && (
              <input
                type="text"
                aria-label="Announcement text"
                maxLength={SITE_CONFIG_MAX_LENGTHS.announcementText}
                disabled={!canEdit}
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            )}
          </div>
        </div>

        {/* Footer Customization */}
        <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Footer Customization
          </h3>
          <div>
            <label htmlFor="ftr-tagline" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Footer Brand Tagline
            </label>
            <textarea
              id="ftr-tagline"
              rows={2}
              maxLength={SITE_CONFIG_MAX_LENGTHS.footerTagline}
              disabled={!canEdit}
              value={footerTagline}
              onChange={(e) => setFooterTagline(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ftr-news" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Newsletter Box Heading
              </label>
              <input
                id="ftr-news"
                type="text"
                maxLength={SITE_CONFIG_MAX_LENGTHS.newsletterHeading}
                disabled={!canEdit}
                value={newsletterHeading}
                onChange={(e) => setNewsletterHeading(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="ftr-copy" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Copyright Line
              </label>
              <input
                id="ftr-copy"
                type="text"
                maxLength={SITE_CONFIG_MAX_LENGTHS.copyrightText}
                disabled={!canEdit}
                value={copyrightText}
                onChange={(e) => setCopyrightText(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {errorMsg ? (
            <p
              role="alert"
              className="text-xs text-rose-700 dark:text-rose-400 flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </p>
          ) : statusMsg ? (
            <p
              role="status"
              className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{statusMsg}</span>
            </p>
          ) : (
            <span />
          )}
          {canEdit && (
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Branding & Layout'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export function FaqManagerPanel() {
  const { faqs, addFaq, deleteFaq, activeRole } = useAdvisory();
  const canEdit = hasPermission(activeRole, 'manage_services');

  const [filterVertical, setFilterVertical] = useState<'all' | VerticalSlug>('all');
  const [vertical, setVertical] = useState<VerticalSlug>('business-growth');
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visibleFaqs = useMemo(() => {
    return faqs
      .filter((f) => filterVertical === 'all' || f.vertical === filterVertical)
      .sort((a, b) => a.vertical.localeCompare(b.vertical) || a.order - b.order);
  }, [faqs, filterVertical]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setFeedback(null);
    setErrorMsg(null);
    const errs = validateFaqInput({ topic, question, answer });
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const created = await addFaq({
        vertical,
        topic,
        question,
        answer,
      });
      setTopic('');
      setQuestion('');
      setAnswer('');
      setErrors({});
      setFeedback(
        `Published FAQ under ${created.vertical} to Cloud Firestore and updated live Schema.org FAQPage JSON-LD.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save FAQ entry right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFaq = async (id: string) => {
    setFeedback(null);
    setErrorMsg(null);
    setDeletingId(id);
    try {
      await deleteFaq(id);
      setConfirmDeleteId(null);
      setFeedback('Removed FAQ successfully.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to remove FAQ right now.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans">
          Vertical FAQs &amp; SEO Schema Manager
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Manage accordion FAQs across all four consulting verticals. Active questions automatically render in each vertical page&apos;s Schema.org FAQPage JSON-LD markup.
        </p>
      </div>

      {/* Per-Vertical Active Schema Coverage */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {VERTICAL_LIST.map((v) => {
          const count = faqs.filter((f) => f.vertical === v.slug && f.active).length;
          return (
            <div
              key={v.slug}
              className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-1"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {v.shortTitle}
              </div>
              <div className="text-xl font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E] tabular-nums">
                {count} FAQs
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                FAQPage Schema Active
              </div>
            </div>
          );
        })}
      </div>

      {canEdit ? (
        <form
          onSubmit={handleAdd}
          noValidate
          className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Add Vertical FAQ Entry
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admin-faq-vertical"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                Service Vertical
              </label>
              <select
                id="admin-faq-vertical"
                value={vertical}
                onChange={(e) => setVertical(e.target.value as VerticalSlug)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {VERTICAL_LIST.map((v) => (
                  <option key={v.slug} value={v.slug}>
                    {v.indexLabel}. {v.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="admin-faq-topic"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                Topic Category *
              </label>
              <input
                id="admin-faq-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., CSR & Tax Exemptions"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              {errors.topic && (
                <p className="text-xs text-rose-600 mt-1">{errors.topic}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-faq-question"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              Client Question *
            </label>
            <input
              id="admin-faq-question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., How long does Form CSR-1 approval take?"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            {errors.question && (
              <p className="text-xs text-rose-600 mt-1">{errors.question}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-faq-answer"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              Detailed Answer *
            </label>
            <textarea
              id="admin-faq-answer"
              rows={3}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Provide a clear, accurate response that also serves well in search snippets..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            {errors.answer && (
              <p className="text-xs text-rose-600 mt-1">{errors.answer}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {errorMsg ? (
              <p
                role="alert"
                className="text-xs text-rose-700 dark:text-rose-400 flex items-center gap-1.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </p>
            ) : feedback ? (
              <p
                role="status"
                className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Add FAQ to Vertical'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          Your active RBAC role ({activeRole}) has read-only access to Vertical FAQs.
        </div>
      )}

      <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilterVertical('all')}
            className={`px-2.5 py-1 text-xs rounded-md font-medium ${
              filterVertical === 'all'
                ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229]'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            All ({faqs.length})
          </button>
          {VERTICAL_LIST.map((v) => (
            <button
              key={v.slug}
              type="button"
              onClick={() => setFilterVertical(v.slug)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium ${
                filterVertical === v.slug
                  ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {v.shortTitle}
            </button>
          ))}
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
          {visibleFaqs.map((faq) => (
            <div
              key={faq.id}
              className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/30"
            >
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-mono text-[#A37010] dark:text-[#E0A82E]">
                    {faq.vertical}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{faq.topic}</span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                  {faq.question}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {faq.answer}
                </p>
              </div>
              {canEdit &&
                (confirmDeleteId === faq.id ? (
                  <div className="inline-flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={deletingId === faq.id}
                      onClick={() => void handleDeleteFaq(faq.id)}
                      className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      {deletingId === faq.id ? 'Removing...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === faq.id}
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(faq.id)}
                    aria-label={`Delete FAQ ${faq.question}`}
                    className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
