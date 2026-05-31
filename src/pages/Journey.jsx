import { useEffect, useRef, useState } from "react";
import { Pencil, Plus, Trash2, Globe, Lock, Check } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import { Button } from "../components/Button.jsx";
import JourneyRoad from "../components/JourneyRoad.jsx";
import StepDialog from "../components/StepDialog.jsx";
import * as api from "../api/journeys.js";

export default function Journey({ userId }) {
  const [journeys, setJourneys] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStep, setEditingStep] = useState(null); // null = add mode, step obj = edit mode
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const titleInputRef = useRef(null);

  useEffect(() => {
    api.listJourneys(userId).then((list) => {
      setJourneys(list);
      setActiveId(list[0]?.id ?? null);
    });
  }, []);

  const active = journeys.find((j) => j.id === activeId);

  // ── Add step ──────────────────────────────────────────────────────────────
  async function handleAddStep(fields) {
    if (!active) return;
    const step = await api.addStep({ journey_id: active.id, ...fields });
    setJourneys((js) =>
      js.map((j) =>
        j.id === active.id
          ? {
              ...j,
              journey_steps: [...j.journey_steps, step].sort(
                (a, b) => a.year - b.year
              ),
            }
          : j
      )
    );
    setDialogOpen(false);
  }

  // ── Edit step ─────────────────────────────────────────────────────────────
  async function handleUpdateStep(fields) {
    if (!active || !editingStep) return;
    await api.updateStep(editingStep.id, fields);
    setJourneys((js) =>
      js.map((j) =>
        j.id === active.id
          ? {
              ...j,
              journey_steps: j.journey_steps
                .map((s) =>
                  s.id === editingStep.id ? { ...s, ...fields } : s
                )
                .sort((a, b) => a.year - b.year),
            }
          : j
      )
    );
    setEditingStep(null);
  }

  // ── Delete step ───────────────────────────────────────────────────────────
  async function handleDeleteStep(stepId) {
    if (!active) return;
    await api.deleteStep(stepId);
    setJourneys((js) =>
      js.map((j) =>
        j.id === active.id
          ? {
              ...j,
              journey_steps: j.journey_steps.filter((s) => s.id !== stepId),
            }
          : j
      )
    );
    setEditingStep(null);
  }

  // ── Rename journey ────────────────────────────────────────────────────────
  function startEditTitle() {
    setTitleDraft(active?.title ?? "");
    setEditingTitle(true);
    setTimeout(() => titleInputRef.current?.select(), 0);
  }

  async function commitTitleEdit() {
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === active?.title) {
      setEditingTitle(false);
      return;
    }
    await api.updateJourney(active.id, { title: trimmed });
    setJourneys((js) =>
      js.map((j) => (j.id === active.id ? { ...j, title: trimmed } : j))
    );
    setEditingTitle(false);
  }

  function handleTitleKeyDown(e) {
    if (e.key === "Enter") commitTitleEdit();
    if (e.key === "Escape") setEditingTitle(false);
  }

  // ── New journey ───────────────────────────────────────────────────────────
  async function handleNewJourney() {
    const j = await api.createJourney({
      user_id: userId,
      title: "New Journey",
    });
    const withSteps = { ...j, journey_steps: [] };
    setJourneys((js) => [...js, withSteps]);
    setActiveId(j.id);
  }

  // ── Delete journey ────────────────────────────────────────────────────────
  async function handleDeleteJourney() {
    if (!active) return;
    await api.deleteJourney(active.id);
    const remaining = journeys.filter((j) => j.id !== active.id);
    setJourneys(remaining);
    setActiveId(remaining[0]?.id ?? null);
  }

  // ── Publish / unpublish ───────────────────────────────────────────────────
  async function handlePublish() {
    if (!active) return;
    const next = !active.published;
    await api.setPublished(active.id, next);
    setJourneys((js) =>
      js.map((j) => (j.id === active.id ? { ...j, published: next } : j))
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-brand-600 to-indigo-500 text-white shadow-sm">
        <div className="flex items-center gap-4">
          <Avatar
            initials="Me"
            color="bg-white/30 text-white"
            size="lg"
          />
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {editingTitle && active ? (
              <>
                <input
                  ref={titleInputRef}
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onBlur={commitTitleEdit}
                  onKeyDown={handleTitleKeyDown}
                  className="text-2xl font-bold tracking-tight bg-white/20 border border-white/40 rounded-lg px-3 py-1 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/60 min-w-0 flex-1 max-w-xs"
                  autoFocus
                />
                <button
                  onClick={commitTitleEdit}
                  className="opacity-80 hover:opacity-100 shrink-0"
                  title="Save"
                >
                  <Check className="h-6 w-6" />
                </button>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold tracking-tight truncate">
                  {active?.title ?? "My Journeys"}
                </h1>
                {active && (
                  <button
                    onClick={startEditTitle}
                    className="opacity-80 hover:opacity-100 shrink-0"
                    title="Rename journey"
                  >
                    <Pencil className="h-6 w-6" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Journey switcher */}
      <div className="flex flex-wrap gap-2">
        {journeys.map((j) => (
          <button
            key={j.id}
            onClick={() => setActiveId(j.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              j.id === activeId
                ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {j.title}
            {j.published && (
              <span className="ml-1.5 text-xs opacity-70">· public</span>
            )}
          </button>
        ))}
        <button
          onClick={handleNewJourney}
          className="px-4 py-1.5 rounded-full text-sm font-medium border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1"
        >
          <Plus className="h-6 w-6" /> New Journey
        </button>
      </div>

      {/* Road */}
      {active && (
        <JourneyRoad
          steps={active.journey_steps}
          onEditStep={(step) => setEditingStep(step)}
          onDeleteStep={handleDeleteStep}
        />
      )}

      {/* Actions */}
      {active && (
        <div className="flex flex-wrap gap-2 pt-2">
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-6 w-6" /> Add Step
          </Button>

          {active.published ? (
            <button
              onClick={handlePublish}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800"
            >
              <Globe className="h-6 w-6" />
              Published to Friends
            </button>
          ) : (
            <Button onClick={handlePublish}>
              <Lock className="h-6 w-6" />
              Publish
            </Button>
          )}

          <Button variant="danger" onClick={handleDeleteJourney}>
            <Trash2 className="h-6 w-6" /> Delete Journey
          </Button>
        </div>
      )}

      {/* Add step dialog */}
      <StepDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSave={handleAddStep}
      />

      {/* Edit step dialog — key forces remount when switching between steps */}
      <StepDialog
        key={editingStep?.id ?? "edit"}
        open={Boolean(editingStep)}
        onClose={() => setEditingStep(null)}
        onSave={handleUpdateStep}
        onDelete={handleDeleteStep}
        initialStep={editingStep}
      />
    </div>
  );
}
