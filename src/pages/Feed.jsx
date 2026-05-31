import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, MapPin, X, ChevronDown } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import PostCard from "../components/PostCard.jsx";
import { Button } from "../components/Button.jsx";
import * as api from "../api/posts.js";
import * as journeysApi from "../api/journeys.js";

export default function Feed({ userId }) {
  const navigate = useNavigate();
  const [posts, setPosts]             = useState([]);
  const [draft, setDraft]             = useState("");
  const [attachedStep, setAttachedStep] = useState(null);
  const [showPicker, setShowPicker]   = useState(false);
  const [journeys, setJourneys]       = useState([]);
  const pickerRef                     = useRef(null);

  useEffect(() => {
    api.listPosts(userId).then(setPosts);
  }, [userId]);

  // Lazy-load journeys when picker first opens
  useEffect(() => {
    if (showPicker && journeys.length === 0) {
      journeysApi.listJourneys(userId).then(setJourneys);
    }
  }, [showPicker]);

  // Close picker on outside click
  useEffect(() => {
    if (!showPicker) return;
    const handler = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setShowPicker(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showPicker]);

  async function submit(e) {
    e.preventDefault();
    if (!draft.trim() && !attachedStep) return;
    const p = await api.createPost({ content: draft.trim(), step: attachedStep });
    setPosts((ps) => [p, ...ps]);
    setDraft("");
    setAttachedStep(null);
  }

  async function like(post) {
    await api.toggleLike(post.id);
    setPosts((ps) =>
      ps.map((p) =>
        p.id === post.id
          ? { ...p, liked_by_me: !p.liked_by_me, likes: p.likes + (p.liked_by_me ? -1 : 1) }
          : p
      )
    );
  }

  const canPost = draft.trim() || attachedStep;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Feed</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            See what your peers are sharing
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate("/messages")}>
          <MessageSquare className="h-6 w-6" /> Messages
        </Button>
      </div>

      {/* ── Compose box ── */}
      <form
        onSubmit={submit}
        className="bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-2xl shadow-sm"
      >
        {/* Attached step preview */}
        {attachedStep && (
          <div className="px-4 pt-4">
            <div className="relative flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5">
              <div
                className={`h-10 w-10 rounded-full ${attachedStep.color} flex items-center justify-center text-xl shrink-0 shadow-sm`}
              >
                {attachedStep.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                    {attachedStep.title}
                  </span>
                  <span className="text-xs bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-600">
                    {attachedStep.year}
                  </span>
                </div>
                {attachedStep.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {attachedStep.description}
                  </p>
                )}
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 italic">
                  {attachedStep.journeyTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttachedStep(null)}
                className="shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Text input */}
        <div className="flex items-center gap-3 px-4 py-3">
          <Avatar initials="Me" color="bg-brand-200 text-brand-800" />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Share something with your network…"
            className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-slate-400"
          />
        </div>

        {/* Action bar */}
        <div className="px-4 pb-3 pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          {/* Add Step button + picker */}
          <div className="relative" ref={pickerRef}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowPicker((v) => !v)}
            >
              <MapPin className="h-4 w-4" />
              Add Step
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${showPicker ? "rotate-180" : ""}`}
              />
            </Button>

            {/* Dropdown picker */}
            {showPicker && (
              <div className="absolute top-full left-0 mt-2 w-80 max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl z-50">
                {journeys.length === 0 ? (
                  <p className="p-4 text-sm text-slate-400 text-center">Loading…</p>
                ) : journeys.every((j) => j.journey_steps.length === 0) ? (
                  <p className="p-4 text-sm text-slate-400 text-center">
                    No steps in your journeys yet
                  </p>
                ) : (
                  journeys.map(
                    (j) =>
                      j.journey_steps.length > 0 && (
                        <div key={j.id}>
                          <p className="px-3 pt-3 pb-1 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                            {j.title}
                          </p>
                          {j.journey_steps.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setAttachedStep({ ...s, journeyTitle: j.title });
                                setShowPicker(false);
                              }}
                              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left"
                            >
                              <div
                                className={`h-9 w-9 rounded-full ${s.color} flex items-center justify-center text-lg shrink-0`}
                              >
                                {s.emoji}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {s.title}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                  {s.year}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )
                  )
                )}
              </div>
            )}
          </div>

          {canPost && (
            <Button type="submit" size="sm">
              Post
            </Button>
          )}
        </div>
      </form>

      {/* ── Posts feed ── */}
      <div className="space-y-4">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} onLike={like} />
        ))}
      </div>
    </div>
  );
}
