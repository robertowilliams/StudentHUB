// A winding "road" of milestones — colored circles with emoji + year badge
// alternating left/right down the page, connected by an S-curved road with
// a dashed yellow center line.
// Hover bubble: media/link expands ABOVE; description expands BELOW.
// Hover card: card expands to show media (YouTube plays as autoplay GIF), description, link.
// Click bubble: opens edit dialog.

import { useState } from "react";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";

const STEP_HEIGHT = 230;
const WIDTH = 760;
const LEFT_X = 200;
const RIGHT_X = WIDTH - LEFT_X;

export default function JourneyRoad({ steps = [], onEditStep, onDeleteStep, readOnly = false }) {
  if (steps.length === 0) {
    return (
      <div className="text-center text-slate-500 dark:text-slate-400 py-16">
        No steps yet. Click <span className="font-medium">Add Step</span> to
        start your journey.
      </div>
    );
  }

  const height = steps.length * STEP_HEIGHT + 80;
  const pathD = buildPath(steps.length);

  return (
    <div className="relative mx-auto" style={{ width: WIDTH, height }}>
      <svg
        width={WIDTH}
        height={height}
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="absolute inset-0 pointer-events-none"
      >
        <path d={pathD} fill="none" stroke="#0f172a" strokeWidth="48" strokeLinecap="round" />
        <path d={pathD} fill="none" stroke="#1e293b" strokeWidth="40" strokeLinecap="round" />
        <path d={pathD} fill="none" stroke="#facc15" strokeWidth="3" strokeDasharray="14 14" strokeLinecap="round" />
      </svg>

      {steps.map((step, i) => {
        const onLeft = i % 2 === 0;
        const cx = onLeft ? LEFT_X : RIGHT_X;
        const cy = 80 + i * STEP_HEIGHT;
        return (
          <Milestone
            key={step.id}
            step={step}
            cx={cx}
            cy={cy}
            cardOnRight={onLeft}
            onEdit={onEditStep}
            onDelete={onDeleteStep}
            readOnly={readOnly}
          />
        );
      })}
    </div>
  );
}

function Milestone({ step, cx, cy, cardOnRight, onEdit, onDelete, readOnly }) {
  const [hovered, setHovered] = useState(false);
  const [cardHovered, setCardHovered] = useState(false);

  const hasMedia = Boolean(step.mediaUrl);
  const hasLink = Boolean(step.link);
  const hasDescription = Boolean(step.description);
  const showAbove = hovered && (hasMedia || hasLink);
  const showBelow = hovered && hasDescription;
  const hasExpandableContent = hasMedia || hasDescription || hasLink || !readOnly;

  return (
    <>
      {/* ── Circle + hover panels ── */}
      <div
        className="absolute"
        style={{ left: cx - 36, top: cy - 36, width: 72, zIndex: hovered ? 20 : 1 }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* ABOVE panel: media + link (expands upward) */}
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-30 flex flex-col items-center gap-1.5"
          style={{
            width: 220,
            opacity: showAbove ? 1 : 0,
            transform: showAbove
              ? "translateX(-50%) translateY(0)"
              : "translateX(-50%) translateY(8px)",
            transition: "opacity 0.2s ease, transform 0.2s ease",
            pointerEvents: showAbove ? "auto" : "none",
          }}
        >
          {hasMedia && (
            <div className="w-full rounded-xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <MediaDisplay url={step.mediaUrl} active={showAbove} />
            </div>
          )}
          {hasLink && (
            <a
              href={step.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 hover:underline bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-full px-3 py-1 shadow-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink className="h-[18px] w-[18px]" />
              {formatLink(step.link)}
            </a>
          )}
        </div>

        {/* The circle bubble */}
        <div
          onClick={() => !readOnly && onEdit && onEdit(step)}
          className={`h-[72px] w-[72px] rounded-full ${step.color} shadow-lg ring-4 ring-white dark:ring-slate-950 flex items-center justify-center text-3xl transition-transform duration-150 ${
            !readOnly && onEdit ? "cursor-pointer hover:scale-110 hover:shadow-xl" : ""
          }`}
          title={!readOnly ? "Click to edit" : undefined}
        >
          <span>{step.emoji}</span>
        </div>

        {/* Year badge */}
        <div className="mt-1 text-center">
          <span className="inline-block bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-full shadow-sm">
            {step.year}
          </span>
        </div>

        {/* BELOW panel: description (expands downward) */}
        <div
          className="absolute top-[80px] left-1/2 -translate-x-1/2 mt-1 z-30"
          style={{
            width: 220,
            opacity: showBelow ? 1 : 0,
            transform: showBelow
              ? "translateX(-50%) translateY(0)"
              : "translateX(-50%) translateY(-8px)",
            transition: "opacity 0.2s ease, transform 0.2s ease",
            pointerEvents: showBelow ? "auto" : "none",
          }}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2.5 shadow-lg text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {step.description}
          </div>
        </div>
      </div>

      {/* ── Title card on the opposite side ── */}
      <div
        className="absolute"
        style={{
          top: cy - 28,
          [cardOnRight ? "left" : "right"]: cardOnRight
            ? cx + 60
            : WIDTH - cx + 60,
          width: 240,
          zIndex: cardHovered ? 20 : 1,
        }}
        onMouseEnter={() => setCardHovered(true)}
        onMouseLeave={() => setCardHovered(false)}
      >
        <div
          className={`bg-white dark:bg-slate-900 border rounded-xl px-4 py-3 shadow-sm transition-all duration-200 ${
            cardHovered
              ? "shadow-xl border-slate-300 dark:border-slate-600"
              : "border-slate-200/70 dark:border-slate-800"
          }`}
        >
          <div className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
            {step.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {step.year}
          </div>

          {/* Expandable section — smooth reveal on hover */}
          <div
            style={{
              maxHeight: cardHovered && hasExpandableContent ? "400px" : "0px",
              opacity: cardHovered && hasExpandableContent ? 1 : 0,
              overflow: "hidden",
              transition: "max-height 0.35s ease, opacity 0.25s ease",
            }}
          >
            <div className="pt-2.5 space-y-2">
              {hasMedia && (
                <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                  <MediaDisplay url={step.mediaUrl} active={cardHovered} />
                </div>
              )}
              {hasDescription && (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.description}
                </p>
              )}
              {hasLink && (
                <a
                  href={step.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="h-3 w-3" />
                  {formatLink(step.link)}
                </a>
              )}

              {/* Edit / Delete buttons — only on your own journey */}
              {!readOnly && (
                <div className="flex gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700 mt-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); onEdit?.(step); }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDelete?.(step.id); }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>

          {!cardHovered && hasExpandableContent && (
            <div className="text-xs text-slate-400 dark:text-slate-500 mt-1 italic">
              hover for details
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function extractYouTubeId(url) {
  const match = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^?&/\s]+)/
  );
  return match ? match[1] : null;
}

function MediaDisplay({ url, active = true }) {
  const ytId = extractYouTubeId(url);

  if (ytId) {
    // When not yet active, show the thumbnail to avoid loading the iframe eagerly
    if (!active) {
      return (
        <img
          src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
          alt="YouTube thumbnail"
          className="w-full max-h-40 object-cover"
        />
      );
    }
    // Active: play as a silent, looping GIF-style embed
    return (
      <iframe
        src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&controls=0&playlist=${ytId}&modestbranding=1&rel=0`}
        className="w-full"
        style={{ height: "140px", border: "none" }}
        allow="autoplay; encrypted-media"
        title="YouTube video"
      />
    );
  }

  const lower = url.toLowerCase().split("?")[0];
  const isVideo =
    lower.endsWith(".mp4") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".mov");
  if (isVideo) {
    return (
      <video
        src={url}
        autoPlay
        loop
        muted
        playsInline
        className="w-full max-h-40 object-cover"
      />
    );
  }
  return (
    <img
      src={url}
      alt="step media"
      className="w-full max-h-40 object-cover"
      onError={(e) => {
        e.target.style.display = "none";
      }}
    />
  );
}

function formatLink(url) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url.slice(0, 28);
  }
}

function buildPath(stepCount) {
  if (stepCount === 0) return "";
  const points = [];
  for (let i = 0; i < stepCount; i++) {
    const onLeft = i % 2 === 0;
    points.push({ x: onLeft ? LEFT_X : RIGHT_X, y: 80 + i * STEP_HEIGHT });
  }
  const start = { x: points[0].x, y: points[0].y - 60 };
  const end = {
    x: points[points.length - 1].x,
    y: points[points.length - 1].y + 60,
  };

  let d = `M ${start.x} ${start.y}`;
  let prev = start;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const c1x = prev.x;
    const c1y = (prev.y + p.y) / 2;
    const c2x = p.x;
    const c2y = (prev.y + p.y) / 2;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p.x} ${p.y}`;
    prev = p;
  }
  d += ` C ${prev.x} ${(prev.y + end.y) / 2}, ${end.x} ${
    (prev.y + end.y) / 2
  }, ${end.x} ${end.y}`;
  return d;
}
