import { useEffect, useRef, useState } from "react";
import {
  Linkedin, Loader2, CheckCircle2, AlertCircle,
  Pencil, Plus, Trash2, X, Check, Camera, Upload,
  MapPin, Mail, Phone, ExternalLink,
  Briefcase, GraduationCap, Globe, Award, BookOpen, Languages,
  ChevronDown, ChevronUp,
} from "lucide-react";
import { Button } from "../components/Button.jsx";
import Avatar from "../components/Avatar.jsx";
import * as api from "../api/profile.js";

const inp =
  "w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm";

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Profile({ userId }) {
  const [profile, setProfile] = useState(undefined); // users_profile doc

  useEffect(() => {
    api.getLinkedInProfile(userId).then((p) => setProfile(p ?? null));
  }, [userId]);

  async function update(fields) {
    const updated = await api.updateLinkedInProfile(userId, fields);
    setProfile(updated);
  }

  function onImported() {
    api.getLinkedInProfile(userId).then((p) => setProfile(p ?? null));
  }

  if (profile === undefined) {
    return (
      <div className="flex items-center gap-2 text-slate-500 py-12">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading profile…
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="py-20 flex flex-col items-center text-center gap-5">
        <div className="h-20 w-20 rounded-full bg-[#0A66C2]/10 dark:bg-[#0A66C2]/20 flex items-center justify-center">
          <Linkedin className="h-10 w-10 text-[#0A66C2]" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight">Build your profile</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
            Import your LinkedIn PDF resume to automatically fill in your profile.
          </p>
        </div>
        <LinkedInImportButton userId={userId} onImported={onImported} />
      </div>
    );
  }

  const initials = (profile.full_name || "?")
    .trim()
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <HeaderCard profile={profile} initials={initials} onUpdate={update} userId={userId} />

      {/* Summary */}
      <SummaryCard
        summary={profile.summary ?? ""}
        onUpdate={(s) => update({ summary: s })}
      />

      {/* Skills */}
      <SkillsCard
        skills={profile.skills ?? []}
        onUpdate={(skills) => update({ skills })}
      />

      {/* Experience */}
      {profile.experience?.length > 0 && (
        <ExperienceCard
          experience={profile.experience}
          onUpdate={(exp) => update({ experience: exp })}
        />
      )}

      {/* Education */}
      {profile.education?.length > 0 && (
        <EducationCard
          education={profile.education}
          onUpdate={(edu) => update({ education: edu })}
        />
      )}

      {/* Certifications / Languages / Publications / Honors */}
      <OtherSections profile={profile} />

      {/* Re-import */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5">
        <h3 className="font-semibold text-sm mb-1">Refresh from LinkedIn</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Upload a new LinkedIn PDF to overwrite your profile data.
        </p>
        <LinkedInImportButton userId={userId} onImported={onImported} />
      </div>
    </div>
  );
}

// ── Profile photo editor ──────────────────────────────────────────────────────
// key="profilePhotoEdit" — consolidates all photo actions:
//   • Upload from device  (always available)
//   • Fetch from LinkedIn (only when linkedin_url is set in the profile)
//   • Remove             (only when a photo is already set)
function ProfilePhotoEdit({ userId, avatarUrl, initials, onUpdated }) {
  const fileInputRef  = useRef(null);
  const [menuOpen,    setMenuOpen]    = useState(false);
  const [status,      setStatus]      = useState("idle"); // idle | loading | error
  const [errorMsg,    setErrorMsg]    = useState("");

  function bustUrl(base) {
    return `${base}?t=${Date.now()}`;
  }

  async function run(task) {
    setStatus("loading");
    setErrorMsg("");
    try {
      const result = await task();
      onUpdated(result.avatar_url ? bustUrl(result.avatar_url) : null);
      setStatus("idle");
    } catch (err) {
      setErrorMsg(err.message ?? "Something went wrong");
      setStatus("error");
    } finally {
      setMenuOpen(false);
    }
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    await run(() => api.uploadAvatar(userId, file));
  }

  async function handleRemove() {
    await run(async () => { await api.deleteAvatar(userId); return { avatar_url: null }; });
  }

  const hasPhoto = Boolean(avatarUrl);

  return (
    <div className="shrink-0">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="relative">
        {/* Avatar circle */}
        {status === "loading" ? (
          <div className="h-24 w-24 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-slate-500" />
          </div>
        ) : (
          <div
            className="group/av relative cursor-pointer"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Avatar
              initials={initials}
              color="bg-brand-200 text-brand-800"
              size="xl"
              imageUrl={avatarUrl ?? undefined}
            />
            {/* Hover overlay */}
            <div className="absolute inset-0 rounded-full bg-black/50 text-white opacity-0 group-hover/av:opacity-100 transition-opacity flex items-center justify-center">
              <Camera className="h-6 w-6" />
            </div>
          </div>
        )}

        {/* Dropdown menu */}
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
            <div className="absolute left-0 top-full mt-2 z-50 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1 text-sm">
              {/* Upload from device */}
              <button
                onClick={() => { setMenuOpen(false); fileInputRef.current?.click(); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <Upload className="h-4 w-4 text-slate-400 shrink-0" />
                Upload from device
              </button>

              {/* Remove — only when a photo exists */}
              {hasPhoto && (
                <>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    onClick={handleRemove}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" />
                    Remove photo
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Error message below avatar */}
      {status === "error" && (
        <p className="mt-2 text-xs text-red-500 dark:text-red-400 max-w-[200px] leading-snug">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

// ── Header card ───────────────────────────────────────────────────────────────
function HeaderCard({ profile, initials, onUpdate, userId }) {
  const [editOpen, setEditOpen] = useState(false);
  const [draft,    setDraft]    = useState({});

  function openEdit() {
    setDraft({
      full_name:    profile.full_name    ?? "",
      headline:     profile.headline     ?? "",
      location:     profile.location     ?? "",
      email:        profile.email        ?? "",
      phone:        profile.phone        ?? "",
      linkedin_url: profile.linkedin_url ?? "",
    });
    setEditOpen(true);
  }

  async function saveEdit() {
    await onUpdate(draft);
    setEditOpen(false);
  }

  const liUrl  = profile.linkedin_url;
  const liHref = liUrl
    ? liUrl.startsWith("http") ? liUrl : `https://${liUrl}`
    : null;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-6">
      <div className="flex items-start gap-5">
        <ProfilePhotoEdit
          key="profilePhotoEdit"
          userId={userId}
          avatarUrl={profile.avatar_url}
          initials={initials}
          onUpdated={(avatar_url) => onUpdate({ avatar_url })}
        />
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold tracking-tight">
            {profile.full_name || "—"}
          </h2>
          {profile.headline && (
            <p className="text-slate-500 dark:text-slate-400 mt-1 leading-snug">
              {profile.headline}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-slate-500 dark:text-slate-400">
            {profile.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {profile.location}
              </span>
            )}
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="flex items-center gap-1 hover:text-brand-600">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                {profile.email}
              </a>
            )}
            {profile.phone && (
              <span className="flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                {profile.phone}
              </span>
            )}
            {liHref && (
              <a
                href={liHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-[#0A66C2] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                LinkedIn
              </a>
            )}
          </div>
          {profile.parsed_at && (
            <p className="text-xs text-slate-400 mt-2">
              Imported {new Date(profile.parsed_at).toLocaleDateString()} from{" "}
              <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-[11px]">
                {profile.source_file}
              </code>
            </p>
          )}
        </div>
        <Button variant="secondary" onClick={openEdit}>
          <Pencil className="h-4 w-4" /> Edit
        </Button>
      </div>

      {editOpen && (
        <Modal title="Edit basic info" onClose={() => setEditOpen(false)} onSave={saveEdit}>
          {[
            ["Full name",    "full_name"],
            ["Headline",     "headline"],
            ["Location",     "location"],
            ["Email",        "email"],
            ["Phone",        "phone"],
            ["LinkedIn URL", "linkedin_url"],
          ].map(([label, key]) => (
            <Field key={key} label={label}>
              <input
                value={draft[key] ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                className={inp}
              />
            </Field>
          ))}
        </Modal>
      )}
    </div>
  );
}

// ── Summary card ──────────────────────────────────────────────────────────────
function SummaryCard({ summary, onUpdate }) {
  const [editing,  setEditing]  = useState(false);
  const [draft,    setDraft]    = useState(summary);
  const [expanded, setExpanded] = useState(false);
  const [clamped,  setClamped]  = useState(false);
  const textRef = useRef(null);

  // After paint, check whether the text actually overflows 10 lines.
  // scrollHeight = full content height; clientHeight = visible (clamped) height.
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    setClamped(el.scrollHeight > el.clientHeight + 1);
  }, [summary]);

  async function save() {
    await onUpdate(draft.trim());
    setEditing(false);
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm">Summary</h3>
        {!editing && (
          <button
            onClick={() => { setDraft(summary); setEditing(true); }}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
      </div>

      {editing ? (
        <div className="space-y-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={10}
            className={`${inp} resize-none`}
            autoFocus
          />
          <div className="flex gap-2">
            <Button onClick={save}>Save</Button>
            <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <>
          <p
            ref={textRef}
            className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap"
            style={
              !expanded
                ? { display: "-webkit-box", WebkitLineClamp: 10, WebkitBoxOrient: "vertical", overflow: "hidden" }
                : undefined
            }
          >
            {summary || (
              <span className="text-slate-400 italic">
                No summary yet — click the pencil to add one.
              </span>
            )}
          </p>
          {(clamped || expanded) && summary && (
            <button
              onClick={() => setExpanded((e) => !e)}
              className="mt-2 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ── Skills card ───────────────────────────────────────────────────────────────
function SkillsCard({ skills, onUpdate }) {
  const [editing,  setEditing]  = useState(false);
  const [draft,    setDraft]    = useState([...skills]);
  const [newSkill, setNewSkill] = useState("");

  function addSkill() {
    const s = newSkill.trim();
    if (!s || draft.includes(s)) { setNewSkill(""); return; }
    setDraft((d) => [...d, s]);
    setNewSkill("");
  }

  async function save() {
    await onUpdate(draft);
    setEditing(false);
  }

  const displayed = editing ? draft : skills;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm">Skills</h3>
        {!editing ? (
          <button
            onClick={() => { setDraft([...skills]); setEditing(true); }}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          >
            <Pencil className="h-4 w-4" />
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button onClick={save} title="Save" className="text-emerald-600 hover:text-emerald-700">
              <Check className="h-4 w-4" />
            </button>
            <button onClick={() => setEditing(false)} title="Cancel" className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {displayed.map((s, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 dark:bg-slate-800 dark:text-brand-400 font-medium"
          >
            {s}
            {editing && (
              <button
                onClick={() => setDraft((d) => d.filter((_, j) => j !== i))}
                className="text-brand-400 hover:text-red-500 ml-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}

        {editing && (
          <div className="flex items-center gap-1">
            <input
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
              placeholder="Add skill…"
              className="text-xs px-2.5 py-1 rounded-full border border-dashed border-slate-300 dark:border-slate-700 bg-transparent focus:outline-none focus:border-brand-500 min-w-[90px]"
            />
            <button onClick={addSkill} className="text-brand-600 hover:text-brand-700">
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {skills.length === 0 && !editing && (
        <p className="text-xs text-slate-400 italic">
          No skills yet — click the pencil to add some.
        </p>
      )}
    </div>
  );
}

// ── Experience card ───────────────────────────────────────────────────────────
function ExperienceCard({ experience, onUpdate }) {
  const [editIdx, setEditIdx] = useState(null);
  const [draft,   setDraft]   = useState(null);

  function openEdit(i) {
    setDraft({ ...experience[i], bullets: [...(experience[i].bullets ?? [])] });
    setEditIdx(i);
  }

  async function save() {
    await onUpdate(experience.map((e, i) => (i === editIdx ? draft : e)));
    setEditIdx(null);
  }

  async function remove(i) {
    await onUpdate(experience.filter((_, j) => j !== i));
    setEditIdx(null);
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5">
      <h3 className="font-semibold text-sm flex items-center gap-2 mb-4">
        <Briefcase className="h-4 w-4 text-brand-500" />
        Experience
      </h3>

      <div className="space-y-5">
        {experience.map((e, i) => (
          <div key={i} className="flex gap-3 group">
            <div className="w-1.5 bg-brand-200 dark:bg-brand-900 rounded-full shrink-0 mt-1.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-sm">{e.company}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{e.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {e.date_range}{e.location ? ` · ${e.location}` : ""}
                  </p>
                </div>
                <button
                  onClick={() => openEdit(i)}
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-slate-600 shrink-0 transition-opacity"
                  title="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
              {e.bullets?.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {e.bullets.map((b, j) => (
                    <li key={j} className="text-xs text-slate-500 dark:text-slate-400 flex gap-1.5">
                      <span className="text-slate-300 shrink-0">–</span>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
      </div>

      {editIdx !== null && draft && (
        <Modal
          title="Edit experience"
          onClose={() => setEditIdx(null)}
          onSave={save}
          danger={
            <button
              onClick={() => remove(editIdx)}
              className="text-red-500 hover:text-red-600 text-sm flex items-center gap-1.5"
            >
              <Trash2 className="h-4 w-4" /> Remove entry
            </button>
          }
        >
          <Field label="Company">
            <input value={draft.company ?? ""} onChange={(e) => setDraft((d) => ({ ...d, company: e.target.value }))} className={inp} />
          </Field>
          <Field label="Title">
            <input value={draft.title ?? ""} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} className={inp} />
          </Field>
          <Field label="Date range">
            <input value={draft.date_range ?? ""} onChange={(e) => setDraft((d) => ({ ...d, date_range: e.target.value }))} className={inp} placeholder="e.g. Jan 2022 – Present" />
          </Field>
          <Field label="Location (optional)">
            <input value={draft.location ?? ""} onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))} className={inp} />
          </Field>
          <Field label="Bullets — one per line">
            <textarea
              value={(draft.bullets ?? []).join("\n")}
              onChange={(e) => setDraft((d) => ({ ...d, bullets: e.target.value.split("\n") }))}
              rows={5}
              className={`${inp} resize-none`}
              placeholder="Achievement or responsibility…"
            />
          </Field>
        </Modal>
      )}
    </div>
  );
}

// ── Education card ────────────────────────────────────────────────────────────
function EducationCard({ education, onUpdate }) {
  const [editIdx, setEditIdx] = useState(null);
  const [draft,   setDraft]   = useState(null);

  function openEdit(i) {
    setDraft({ ...education[i] });
    setEditIdx(i);
  }

  async function save() {
    await onUpdate(education.map((e, i) => (i === editIdx ? draft : e)));
    setEditIdx(null);
  }

  async function remove(i) {
    await onUpdate(education.filter((_, j) => j !== i));
    setEditIdx(null);
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5">
      <h3 className="font-semibold text-sm flex items-center gap-2 mb-4">
        <GraduationCap className="h-4 w-4 text-brand-500" />
        Education
      </h3>

      <div className="space-y-3">
        {education.map((e, i) => (
          <div key={i} className="flex items-start justify-between group">
            <div>
              <p className="font-semibold text-sm">{e.institution}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {e.degree}{e.years ? ` · ${e.years}` : ""}
              </p>
            </div>
            <button
              onClick={() => openEdit(i)}
              className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-slate-600 transition-opacity shrink-0"
              title="Edit"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {editIdx !== null && draft && (
        <Modal
          title="Edit education"
          onClose={() => setEditIdx(null)}
          onSave={save}
          danger={
            <button
              onClick={() => remove(editIdx)}
              className="text-red-500 hover:text-red-600 text-sm flex items-center gap-1.5"
            >
              <Trash2 className="h-4 w-4" /> Remove entry
            </button>
          }
        >
          <Field label="Institution">
            <input value={draft.institution ?? ""} onChange={(e) => setDraft((d) => ({ ...d, institution: e.target.value }))} className={inp} />
          </Field>
          <Field label="Degree">
            <input value={draft.degree ?? ""} onChange={(e) => setDraft((d) => ({ ...d, degree: e.target.value }))} className={inp} placeholder="e.g. B.S. Computer Science" />
          </Field>
          <Field label="Years">
            <input value={draft.years ?? ""} onChange={(e) => setDraft((d) => ({ ...d, years: e.target.value }))} className={inp} placeholder="e.g. 2019 – 2023" />
          </Field>
        </Modal>
      )}
    </div>
  );
}

// ── Other sections (collapsible) ──────────────────────────────────────────────
function OtherSections({ profile }) {
  const [open, setOpen] = useState({});
  const toggle = (id) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const sections = [
    {
      id: "cert",
      icon: Award,
      title: "Certifications",
      data: profile.certifications,
      render: (items) => (
        <ul className="space-y-1">
          {items.map((c, i) => (
            <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex gap-2">
              <span className="text-brand-400 shrink-0">✓</span> {c}
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "lang",
      icon: Languages,
      title: "Languages",
      data: profile.languages,
      render: (items) => (
        <div className="flex flex-wrap gap-2">
          {items.map((l, i) => (
            <span key={i} className="text-xs px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
              {l.name}
              {l.proficiency && <span className="text-slate-400 ml-1">({l.proficiency})</span>}
            </span>
          ))}
        </div>
      ),
    },
    {
      id: "pub",
      icon: BookOpen,
      title: "Publications",
      data: profile.publications,
      render: (items) => (
        <ul className="space-y-2">
          {items.map((p, i) => (
            <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex gap-2">
              <span className="shrink-0">📄</span> {p}
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "hon",
      icon: Globe,
      title: "Honors & Awards",
      data: profile.honors_awards,
      render: (items) => (
        <ul className="space-y-1">
          {items.map((h, i) => (
            <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex gap-2">
              <span className="shrink-0">🏆</span> {h}
            </li>
          ))}
        </ul>
      ),
    },
  ].filter((s) => s.data?.length > 0);

  if (sections.length === 0) return null;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-5 space-y-3">
      {sections.map(({ id, icon: Icon, title, data, render }) => (
        <div key={id} className="border-t border-slate-100 dark:border-slate-800 first:border-t-0 pt-3 first:pt-0">
          <button
            onClick={() => toggle(id)}
            className="flex items-center justify-between w-full text-left"
          >
            <span className="font-semibold text-sm flex items-center gap-2">
              <Icon className="h-4 w-4 text-brand-500" />
              {title}
              <span className="text-xs font-normal text-slate-400">({data.length})</span>
            </span>
            {open[id]
              ? <ChevronUp className="h-4 w-4 text-slate-400" />
              : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>
          {open[id] && <div className="mt-3">{render(data)}</div>}
        </div>
      ))}
    </div>
  );
}

// ── LinkedIn Import Button ────────────────────────────────────────────────────
function LinkedInImportButton({ userId, onImported }) {
  const inputRef             = useRef(null);
  const [phase, setPhase]    = useState("idle");
  const [errorMsg, setError] = useState("");

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      setPhase("uploading");
      const upload = await api.uploadResume(userId, file);
      if (upload && file.type === "application/pdf") {
        setPhase("parsing");
        await api.parseResume(userId, upload.id);
        onImported?.();
      }
      setPhase("done");
    } catch (err) {
      setError(err.message ?? "Something went wrong.");
      setPhase("error");
    }
  }

  const label = {
    idle:      "Import from LinkedIn",
    uploading: "Uploading…",
    parsing:   "Parsing resume…",
    done:      "Imported! Upload another",
    error:     "Retry import",
  }[phase];

  const busy = phase === "uploading" || phase === "parsing";

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={handleFile}
      />
      <button
        onClick={() => { setPhase("idle"); setError(""); inputRef.current?.click(); }}
        disabled={busy}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#0A66C2] hover:bg-[#004182] text-white transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed w-fit"
      >
        {busy
          ? <Loader2 className="h-4 w-4 animate-spin" />
          : <Linkedin className="h-4 w-4" />}
        {label}
      </button>
      {phase === "done" && (
        <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" /> Profile updated successfully.
        </div>
      )}
      {phase === "error" && (
        <div className="flex items-start gap-1.5 text-xs text-red-600 dark:text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          {errorMsg}
        </div>
      )}
    </div>
  );
}

// ── Shared primitives ─────────────────────────────────────────────────────────
function Modal({ title, onClose, onSave, children, danger }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="font-semibold text-lg mb-4">{title}</h3>
        <div className="space-y-3">{children}</div>
        <div className="flex items-center justify-between mt-5">
          {danger ?? <span />}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="button" onClick={onSave}>Save</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium block mb-1">{label}</span>
      {children}
    </label>
  );
}
