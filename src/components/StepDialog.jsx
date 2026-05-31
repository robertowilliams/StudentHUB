import { useState } from "react";
import { Button } from "./Button.jsx";
import { Trash2 } from "lucide-react";

const COLORS = [
  "bg-violet-500",
  "bg-indigo-500",
  "bg-emerald-500",
  "bg-red-500",
  "bg-amber-500",
  "bg-sky-500",
  "bg-pink-500",
];
const EMOJIS = ["🏆", "🚀", "🤖", "🏅", "🎓", "💡", "🛠️", "🎯", "📚", "🧠", "🌟", "🎨"];

export default function StepDialog({ open, onClose, onSave, onDelete, initialStep }) {
  const isEdit = Boolean(initialStep);

  const [year, setYear] = useState(initialStep?.year ?? new Date().getFullYear());
  const [title, setTitle] = useState(initialStep?.title ?? "");
  const [description, setDescription] = useState(initialStep?.description ?? "");
  const [emoji, setEmoji] = useState(initialStep?.emoji ?? "🏆");
  const [color, setColor] = useState(initialStep?.color ?? COLORS[0]);
  const [mediaUrl, setMediaUrl] = useState(initialStep?.mediaUrl ?? "");
  const [link, setLink] = useState(initialStep?.link ?? "");

  if (!open) return null;

  function submit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      year: Number(year),
      title: title.trim(),
      description: description.trim(),
      emoji,
      color,
      mediaUrl: mediaUrl.trim(),
      link: link.trim(),
    });
    if (!isEdit) {
      setTitle("");
      setDescription("");
      setYear(new Date().getFullYear());
      setMediaUrl("");
      setLink("");
    }
  }

  function handleDelete() {
    if (onDelete && initialStep) {
      onDelete(initialStep.id);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">
          {isEdit ? "Edit step" : "Add a step"}
        </h2>
        <form onSubmit={submit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="e.g. Built my first robot"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Description{" "}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
              placeholder="Tell the story behind this step…"
            />
          </div>

          {/* Year */}
          <div>
            <label className="block text-sm font-medium mb-1">Year</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Media URL */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Photo / GIF / Video / YouTube URL{" "}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="https://…  (image, gif, mp4, or YouTube link)"
            />
            {mediaUrl && (
              <div className="mt-2 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 max-h-36 flex items-center justify-center bg-slate-50 dark:bg-slate-800">
                <MediaPreview url={mediaUrl} />
              </div>
            )}
          </div>

          {/* Link */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Link{" "}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
              placeholder="https://…"
            />
          </div>

          {/* Emoji */}
          <div>
            <label className="block text-sm font-medium mb-1">Emoji</label>
            <div className="flex flex-wrap gap-2">
              {EMOJIS.map((e) => (
                <button
                  type="button"
                  key={e}
                  onClick={() => setEmoji(e)}
                  className={`h-9 w-9 rounded-lg text-lg ${
                    emoji === e
                      ? "ring-2 ring-brand-500 bg-brand-50 dark:bg-slate-800"
                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          {/* Color */}
          <div>
            <label className="block text-sm font-medium mb-1">Color</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-full ${c} ${
                    color === c ? "ring-2 ring-offset-2 ring-brand-500" : ""
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2">
            {isEdit && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-600 transition-colors"
              >
                <Trash2 className="h-6 w-6" />
                Delete step
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {isEdit ? "Save changes" : "Add step"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function extractYouTubeId(url) {
  const match = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^?&/\s]+)/
  );
  return match ? match[1] : null;
}

function MediaPreview({ url }) {
  const ytId = extractYouTubeId(url);
  if (ytId) {
    return (
      <img
        src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
        alt="YouTube thumbnail"
        className="max-h-36 max-w-full object-contain"
      />
    );
  }
  const lower = url.toLowerCase().split("?")[0];
  const isVideo = lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov");
  if (isVideo) {
    return (
      <video
        src={url}
        autoPlay
        loop
        muted
        playsInline
        className="max-h-36 max-w-full object-contain"
      />
    );
  }
  return (
    <img
      src={url}
      alt="preview"
      className="max-h-36 max-w-full object-contain"
      onError={(e) => {
        e.target.style.display = "none";
      }}
    />
  );
}
