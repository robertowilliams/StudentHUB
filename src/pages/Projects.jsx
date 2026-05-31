import { useEffect, useRef, useState, useMemo } from "react";
import { formatDistanceToNow } from "date-fns";
import { marked } from "marked";
import {
  Plus, Github, Star, Pencil, Trash2,
  X, Loader2, AlertCircle, ChevronDown, ChevronUp,
  FolderOpen, Globe, Tag,
} from "lucide-react";
import { Button } from "../components/Button.jsx";
import * as api from "../api/projects.js";

// Configure marked: GitHub-flavoured markdown, no async
marked.use({ gfm: true, breaks: true });

// ── Language → colour dot (GitHub's palette, subset) ─────────────────────────
const LANG_COLOR = {
  JavaScript:  "#f1e05a",
  TypeScript:  "#3178c6",
  Python:      "#3572A5",
  Rust:        "#dea584",
  Go:          "#00ADD8",
  Java:        "#b07219",
  "C++":       "#f34b7d",
  C:           "#555555",
  "C#":        "#178600",
  Ruby:        "#701516",
  PHP:         "#4F5D95",
  Swift:       "#FA7343",
  Kotlin:      "#A97BFF",
  Dart:        "#00B4AB",
  HTML:        "#e34c26",
  CSS:         "#563d7c",
  Shell:       "#89e051",
  Vue:         "#41b883",
  Svelte:      "#ff3e00",
};

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS = {
  idea:        { label: "Idea",        color: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300" },
  in_progress: { label: "In Progress", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  completed:   { label: "Completed",   color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
};

// ── Smart default emoji per language ─────────────────────────────────────────
function defaultEmoji(language) {
  const map = {
    Python: "🐍", JavaScript: "⚡", TypeScript: "⚡", Rust: "🦀",
    Go: "🐹", Java: "☕", Ruby: "💎", Swift: "🐦", Kotlin: "🎯",
    PHP: "🐘", "C++": "⚙️", C: "⚙️", "C#": "🎮", HTML: "🌐",
    CSS: "🎨", Shell: "🐚", Dart: "🎯", Vue: "💚", Svelte: "🔥",
  };
  return map[language] ?? "🚀";
}

// ── Shared text input style ───────────────────────────────────────────────────
const inp =
  "w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm";

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN PAGE
// ══════════════════════════════════════════════════════════════════════════════
export default function Projects({ userId }) {
  const [items,      setItems]      = useState(undefined); // undefined = loading
  const [modalOpen,  setModalOpen]  = useState(false);
  const [editTarget, setEditTarget] = useState(null); // project being edited

  useEffect(() => {
    api.listProjects(userId).then(setItems).catch(() => setItems([]));
  }, [userId]);

  function openCreate() { setEditTarget(null); setModalOpen(true); }
  function openEdit(p)  { setEditTarget(p);    setModalOpen(true); }
  function closeModal() { setModalOpen(false); setEditTarget(null); }

  async function handleSaved(project) {
    if (editTarget) {
      setItems((prev) => prev.map((p) => (p.id === project.id ? project : p)));
    } else {
      setItems((prev) => [project, ...prev]);
    }
    closeModal();
  }

  async function handleDelete(id) {
    await api.deleteProject(id);
    setItems((prev) => prev.filter((p) => p.id !== id));
    closeModal();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            What you've been building
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> New Project
        </Button>
      </div>

      {/* Loading */}
      {items === undefined && (
        <div className="flex items-center gap-2 text-slate-500 py-12">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading projects…
        </div>
      )}

      {/* Empty state */}
      {items?.length === 0 && (
        <div className="py-20 flex flex-col items-center text-center gap-5">
          <div className="h-20 w-20 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <FolderOpen className="h-10 w-10 text-slate-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">No projects yet</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
              Add your first project — import it straight from a GitHub URL.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Github className="h-4 w-4" /> Import from GitHub
          </Button>
        </div>
      )}

      {/* Grid */}
      {items?.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onEdit={() => openEdit(p)}
            />
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      {modalOpen && (
        <ProjectModal
          userId={userId}
          initial={editTarget}
          onSaved={handleSaved}
          onDelete={editTarget ? () => handleDelete(editTarget.id) : null}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  PROJECT CARD
// ══════════════════════════════════════════════════════════════════════════════
function ProjectCard({ project: p, onEdit }) {
  const [readmeOpen, setReadmeOpen] = useState(false);
  const langColor = LANG_COLOR[p.language] ?? "#8b8b8b";
  const status    = STATUS[p.status] ?? STATUS.in_progress;

  return (
    <div className="group bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-4">
      {/* Top row */}
      <div className="flex items-start gap-4">
        {/* Cover emoji */}
        <div className="h-12 w-12 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-2xl shrink-0 border border-slate-100 dark:border-slate-700">
          {p.cover_emoji}
        </div>

        {/* Title + description */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-base leading-tight">{p.title}</h3>
            <button
              onClick={onEdit}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 shrink-0"
              title="Edit project"
            >
              <Pencil className="h-4 w-4" />
            </button>
          </div>
          {p.description && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-snug">
              {p.description}
            </p>
          )}
        </div>
      </div>

      {/* Tags */}
      {p.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {p.tags.map((t) => (
            <span
              key={t}
              className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            >
              {t}
            </span>
          ))}
        </div>
      )}

      {/* Footer row */}
      <div className="flex items-center justify-between gap-2 mt-auto pt-1 border-t border-slate-100 dark:border-slate-800">
        {/* Meta: language + stars */}
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          {p.language && (
            <span className="flex items-center gap-1">
              <span
                className="h-2.5 w-2.5 rounded-full inline-block shrink-0"
                style={{ backgroundColor: langColor }}
              />
              {p.language}
            </span>
          )}
          {p.stars > 0 && (
            <span className="flex items-center gap-1">
              <Star className="h-3 w-3" />
              {p.stars.toLocaleString()}
            </span>
          )}
          {p.updated_at && (
            <span>
              {formatDistanceToNow(new Date(p.updated_at), { addSuffix: true })}
            </span>
          )}
        </div>

        {/* Links + status */}
        <div className="flex items-center gap-2">
          {p.github_url && (
            <a
              href={p.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              title="View on GitHub"
              onClick={(e) => e.stopPropagation()}
            >
              <Github className="h-4 w-4" />
            </a>
          )}
          {p.live_url && (
            <a
              href={p.live_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              title="Live demo"
              onClick={(e) => e.stopPropagation()}
            >
              <Globe className="h-4 w-4" />
            </a>
          )}
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.color}`}>
            {status.label}
          </span>
        </div>
      </div>

      {/* README toggle */}
      {p.readme && <ReadmePanel readme={p.readme} />}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  README PANEL
// ══════════════════════════════════════════════════════════════════════════════
function ReadmePanel({ readme }) {
  const [open, setOpen] = useState(false);
  const html = useMemo(() => marked.parse(readme), [readme]);

  return (
    <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
      >
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        {open ? "Hide README" : "Show README"}
      </button>

      {open && (
        <div className="mt-3 max-h-96 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-5 py-4">
          <div
            className="prose prose-sm dark:prose-invert prose-slate max-w-none
              prose-headings:font-semibold prose-headings:tracking-tight
              prose-h1:text-lg prose-h2:text-base prose-h3:text-sm
              prose-a:text-brand-600 dark:prose-a:text-brand-400 prose-a:no-underline hover:prose-a:underline
              prose-code:bg-slate-200 dark:prose-code:bg-slate-700 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs prose-code:font-mono prose-code:before:content-none prose-code:after:content-none
              prose-pre:bg-slate-900 dark:prose-pre:bg-slate-950 prose-pre:rounded-lg prose-pre:text-xs
              prose-img:rounded-lg prose-img:max-h-64 prose-img:object-contain
              prose-hr:border-slate-200 dark:prose-hr:border-slate-700
              prose-blockquote:border-brand-400 prose-blockquote:text-slate-500 dark:prose-blockquote:text-slate-400
              prose-li:marker:text-slate-400"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  PROJECT MODAL  (create with GitHub import, or edit)
// ══════════════════════════════════════════════════════════════════════════════
function ProjectModal({ userId, initial, onSaved, onDelete, onClose }) {
  const isEdit = Boolean(initial);

  // GitHub import state (create mode only)
  const [ghUrl,      setGhUrl]      = useState("");
  const [ghLoading,  setGhLoading]  = useState(false);
  const [ghError,    setGhError]    = useState("");
  const [ghDone,     setGhDone]     = useState(isEdit); // skip github step when editing

  // Form draft
  const [draft, setDraft] = useState(
    initial
      ? {
          title:       initial.title,
          description: initial.description,
          cover_emoji: initial.cover_emoji,
          status:      initial.status,
          github_url:  initial.github_url,
          live_url:    initial.live_url,
          language:    initial.language,
          stars:       initial.stars,
          tags:        [...(initial.tags ?? [])],
          readme:      initial.readme,
        }
      : {
          title: "", description: "", cover_emoji: "🚀", status: "in_progress",
          github_url: "", live_url: "", language: "", stars: 0, tags: [], readme: "",
        }
  );

  // Tag input
  const [newTag,  setNewTag]  = useState("");

  // Save state
  const [saving,    setSaving]    = useState(false);
  const [saveError, setSaveError] = useState("");

  // Delete confirm
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting,      setDeleting]      = useState(false);

  const ghInputRef = useRef(null);

  useEffect(() => {
    if (!ghDone) ghInputRef.current?.focus();
  }, [ghDone]);

  // ── GitHub import ──────────────────────────────────────────────────────────
  async function handleImport() {
    if (!ghUrl.trim()) return;
    setGhLoading(true);
    setGhError("");
    try {
      const data = await api.fetchGitHubRepo(ghUrl.trim());
      setDraft((d) => ({
        ...d,
        title:       data.title       || d.title,
        description: data.description || d.description,
        language:    data.language    || d.language,
        stars:       data.stars       ?? d.stars,
        tags:        data.tags?.length ? data.tags : d.tags,
        github_url:  data.github_url  || d.github_url,
        readme:      data.readme      || d.readme,
        cover_emoji: defaultEmoji(data.language),
      }));
      setGhDone(true);
    } catch (err) {
      setGhError(err.message ?? "Failed to fetch repository");
    } finally {
      setGhLoading(false);
    }
  }

  // ── Tag helpers ───────────────────────────────────────────────────────────
  function addTag() {
    const t = newTag.trim().toLowerCase();
    if (!t || draft.tags.includes(t)) { setNewTag(""); return; }
    setDraft((d) => ({ ...d, tags: [...d.tags, t] }));
    setNewTag("");
  }

  function removeTag(i) {
    setDraft((d) => ({ ...d, tags: d.tags.filter((_, j) => j !== i) }));
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  async function handleSave() {
    if (!draft.title.trim()) { setSaveError("Title is required"); return; }
    setSaving(true);
    setSaveError("");
    try {
      let saved;
      if (isEdit) {
        saved = await api.updateProject(initial.id, draft);
      } else {
        saved = await api.createProject(userId, draft);
      }
      onSaved(saved);
    } catch (err) {
      setSaveError(err.message ?? "Something went wrong");
      setSaving(false);
    }
  }

  // ── Delete ────────────────────────────────────────────────────────────────
  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete();
    } catch {
      setDeleting(false);
    }
  }

  // ── STEP 1: GitHub URL input ───────────────────────────────────────────────
  if (!ghDone) {
    return (
      <ModalShell title="New Project" onClose={onClose}>
        <div className="space-y-4">
          {/* GitHub import */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <p className="text-sm font-medium flex items-center gap-1.5">
              <Github className="h-4 w-4" /> Import from GitHub
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste a GitHub repository URL to auto-fill name, description, language, stars, topics, and README.
            </p>
            <div className="flex gap-2">
              <input
                ref={ghInputRef}
                type="url"
                value={ghUrl}
                onChange={(e) => { setGhUrl(e.target.value); setGhError(""); }}
                onKeyDown={(e) => { if (e.key === "Enter") handleImport(); }}
                placeholder="https://github.com/owner/repo"
                className={`${inp} flex-1`}
              />
              <button
                onClick={handleImport}
                disabled={!ghUrl.trim() || ghLoading}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold hover:bg-slate-700 dark:hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 shrink-0"
              >
                {ghLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Github className="h-4 w-4" />}
                {ghLoading ? "Fetching…" : "Import"}
              </button>
            </div>
            {ghError && (
              <p className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {ghError}
              </p>
            )}
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            or
            <span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
          </div>

          {/* Manual create */}
          <button
            onClick={() => setGhDone(true)}
            className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
          >
            Create manually
          </button>
        </div>
      </ModalShell>
    );
  }

  // ── STEP 2: Editable form ─────────────────────────────────────────────────
  return (
    <ModalShell
      title={isEdit ? "Edit Project" : "New Project"}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between">
          {/* Delete — edit mode only */}
          {isEdit && onDelete && (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-500">Are you sure?</span>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="text-xs px-3 py-1.5 rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-50"
                >
                  {deleting ? "Deleting…" : "Yes, delete"}
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="text-red-500 hover:text-red-600 text-sm flex items-center gap-1.5"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )
          )}
          {!(isEdit && onDelete) && <span />}

          <div className="flex items-center gap-2">
            {saveError && (
              <span className="text-xs text-red-500">{saveError}</span>
            )}
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save Project"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Emoji + Title */}
        <div className="flex gap-3">
          <div>
            <label className="text-sm font-medium block mb-1">Emoji</label>
            <input
              value={draft.cover_emoji}
              onChange={(e) => setDraft((d) => ({ ...d, cover_emoji: e.target.value }))}
              className="w-16 text-center px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 text-xl"
              maxLength={2}
            />
          </div>
          <div className="flex-1">
            <label className="text-sm font-medium block mb-1">Title <span className="text-red-400">*</span></label>
            <input
              value={draft.title}
              onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
              className={inp}
              placeholder="My awesome project"
              autoFocus={isEdit}
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-sm font-medium block mb-1">Description</label>
          <textarea
            value={draft.description}
            onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            rows={3}
            className={`${inp} resize-none`}
            placeholder="What does this project do?"
          />
        </div>

        {/* Status + Language */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1">Status</label>
            <select
              value={draft.status}
              onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}
              className={inp}
            >
              <option value="idea">💡 Idea</option>
              <option value="in_progress">🔨 In Progress</option>
              <option value="completed">✅ Completed</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Language</label>
            <input
              value={draft.language}
              onChange={(e) => setDraft((d) => ({ ...d, language: e.target.value }))}
              className={inp}
              placeholder="e.g. Python"
            />
          </div>
        </div>

        {/* GitHub URL + Live URL */}
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1 flex items-center gap-1.5">
              <Github className="h-3.5 w-3.5" /> GitHub URL
            </label>
            <input
              value={draft.github_url}
              onChange={(e) => setDraft((d) => ({ ...d, github_url: e.target.value }))}
              className={inp}
              placeholder="https://github.com/owner/repo"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1 flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" /> Live URL (optional)
            </label>
            <input
              value={draft.live_url}
              onChange={(e) => setDraft((d) => ({ ...d, live_url: e.target.value }))}
              className={inp}
              placeholder="https://myproject.com"
            />
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="text-sm font-medium block mb-1 flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5" /> Tags
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {draft.tags.map((t, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 dark:bg-slate-800 dark:text-brand-400 font-medium"
              >
                {t}
                <button
                  onClick={() => removeTag(i)}
                  className="text-brand-400 hover:text-red-500 ml-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
              placeholder="Add tag…"
              className={`${inp} flex-1`}
            />
            <button
              onClick={addTag}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm"
            >
              Add
            </button>
          </div>
        </div>

        {/* GitHub import source indicator */}
        {draft.readme && (
          <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1">
            <Github className="h-3.5 w-3.5" />
            README imported from GitHub ({(draft.readme.length / 1000).toFixed(1)} KB)
          </p>
        )}
      </div>
    </ModalShell>
  );
}

// ── Shared modal shell ────────────────────────────────────────────────────────
function ModalShell({ title, onClose, children, footer }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h3 className="font-semibold text-lg">{title}</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 flex-1">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
