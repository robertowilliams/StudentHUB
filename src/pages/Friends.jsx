import { useEffect, useRef, useState } from "react";
import { Users, ChevronLeft, UserPlus, Link, Check } from "lucide-react";
import JourneyRoad from "../components/JourneyRoad.jsx";
import { Button } from "../components/Button.jsx";
import * as friendsApi from "../api/friends.js";
import * as journeysApi from "../api/journeys.js";

// ── Layout constants ─────────────────────────────────────────────────────────
const SIZE = 560;          // square canvas for the orbit
const CENTER = SIZE / 2;   // center point
const ORBIT_R = 190;       // radius of the friend orbit ring
const YOU_R = 52;          // radius of "You" center bubble
const FRIEND_R = 38;       // radius of friend bubbles

export default function Friends({ userId }) {
  const [friends, setFriends] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [friendJourneys, setFriendJourneys] = useState([]);
  const [activeJourneyId, setActiveJourneyId] = useState(null);
  const [loadingJourneys, setLoadingJourneys] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [copied, setCopied] = useState(false);
  const [baseUrl, setBaseUrl] = useState(window.location.origin);
  const inviteRef = useRef(null);

  const inviteLink = `${baseUrl}/add-friend/${userId}`;

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then(({ baseUrl: url }) => { if (url) setBaseUrl(url); })
      .catch(() => {});
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(inviteLink);
    } catch {
      // Fallback for non-HTTPS / non-localhost contexts
      const el = document.createElement("textarea");
      el.value = inviteLink;
      el.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  // Close invite panel when clicking outside
  useEffect(() => {
    if (!showInvite) return;
    const handler = (e) => {
      if (inviteRef.current && !inviteRef.current.contains(e.target)) {
        setShowInvite(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showInvite]);

  useEffect(() => {
    friendsApi.listFriends(userId).then(setFriends);
  }, []);

  // Place each friend at an evenly-spaced angle around the orbit ring
  const placed = friends.map((f, i) => {
    const angle = (2 * Math.PI * i) / friends.length - Math.PI / 2;
    return {
      ...f,
      x: CENTER + ORBIT_R * Math.cos(angle),
      y: CENTER + ORBIT_R * Math.sin(angle),
    };
  });

  async function handleSelectFriend(friend) {
    if (selectedFriend?.id === friend.id) {
      // deselect
      setSelectedFriend(null);
      setFriendJourneys([]);
      setActiveJourneyId(null);
      return;
    }
    setSelectedFriend(friend);
    setFriendJourneys([]);
    setActiveJourneyId(null);
    setLoadingJourneys(true);
    try {
      const journeys = await journeysApi.listFriendJourneys(friend.id);
      setFriendJourneys(journeys);
      setActiveJourneyId(journeys[0]?.id ?? null);
    } finally {
      setLoadingJourneys(false);
    }
  }

  const activeJourney = friendJourneys.find((j) => j.id === activeJourneyId);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Friends</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {friends.length > 0
              ? "Click a friend to see their published journeys."
              : "Connect with other students to see them here."}
          </p>
        </div>

        {/* Add Friends button + invite panel */}
        <div className="relative shrink-0" ref={inviteRef}>
          <Button onClick={() => setShowInvite((v) => !v)}>
            <UserPlus className="h-5 w-5" />
            Add Friends
          </Button>

          {showInvite && (
            <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-4 z-50">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                Invite a friend
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                Share your personal link. When they open it, they'll be able to choose whether to accept or reject your friend request.
              </p>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 mb-3">
                <a
                  href={inviteLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-xs text-brand-600 dark:text-brand-400 truncate font-mono hover:underline"
                >
                  {inviteLink}
                </a>
              </div>
              <button
                onClick={copyLink}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  copied
                    ? "bg-emerald-600 text-white"
                    : "bg-brand-600 text-white hover:bg-brand-700"
                }`}
              >
                {copied ? (
                  <><Check className="h-4 w-4" /> Copied!</>
                ) : (
                  <><Link className="h-4 w-4" /> Copy Link &amp; Share</>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {friends.length === 0 ? (
        <div className="py-20 flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Users className="h-12 w-12" />
          </div>
          <h3 className="mt-4 font-semibold text-lg">No friends yet</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Connect with other students to see them here.
          </p>
        </div>
      ) : (
        <>
          {/* ── Orbit diagram ─────────────────────────────────────────────── */}
          <div
            className="relative mx-auto select-none"
            style={{ width: SIZE, height: SIZE }}
          >
            {/* SVG: orbit ring + connector lines */}
            <svg
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="absolute inset-0 pointer-events-none"
            >
              {/* Faint orbit ring */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={ORBIT_R}
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="6 5"
                className="text-slate-300 dark:text-slate-700"
              />
              {/* Connector lines from center to each friend */}
              {placed.map((f) => (
                <line
                  key={f.id}
                  x1={CENTER}
                  y1={CENTER}
                  x2={f.x}
                  y2={f.y}
                  stroke="currentColor"
                  strokeWidth={f.id === selectedFriend?.id ? 2 : 1.5}
                  strokeDasharray={f.id === selectedFriend?.id ? "none" : "5 4"}
                  className={
                    f.id === selectedFriend?.id
                      ? "text-brand-500"
                      : "text-slate-300 dark:text-slate-700"
                  }
                />
              ))}
            </svg>

            {/* Center bubble — "You" */}
            <div
              className="absolute flex items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-indigo-500 text-white font-bold shadow-lg ring-4 ring-white dark:ring-slate-900"
              style={{
                width: YOU_R * 2,
                height: YOU_R * 2,
                left: CENTER - YOU_R,
                top: CENTER - YOU_R,
                fontSize: 15,
                zIndex: 10,
              }}
            >
              You
            </div>

            {/* Friend bubbles */}
            {placed.map((f) => {
              const isSelected = f.id === selectedFriend?.id;
              return (
                <div
                  key={f.id}
                  className="absolute flex flex-col items-center"
                  style={{
                    left: f.x - FRIEND_R - 20,
                    top: f.y - FRIEND_R - 20,
                    width: (FRIEND_R + 20) * 2,
                    zIndex: 5,
                  }}
                >
                  <button
                    onClick={() => handleSelectFriend(f)}
                    className={`h-[${FRIEND_R * 2}px] w-[${FRIEND_R * 2}px] rounded-full font-bold text-sm shadow-md transition-all duration-200 flex items-center justify-center ${
                      f.avatar_color
                    } ${
                      isSelected
                        ? "ring-4 ring-brand-500 scale-110 shadow-xl"
                        : "ring-2 ring-white dark:ring-slate-900 hover:scale-105 hover:shadow-lg"
                    }`}
                    style={{ width: FRIEND_R * 2, height: FRIEND_R * 2 }}
                    title={f.full_name}
                  >
                    {f.initials}
                  </button>
                  <div
                    className={`mt-1.5 text-center text-xs font-semibold leading-tight transition-colors ${
                      isSelected
                        ? "text-brand-600 dark:text-brand-400"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                    style={{ maxWidth: (FRIEND_R + 20) * 2 }}
                  >
                    {f.full_name.split(" ")[0]}
                  </div>
                  {f.headline && (
                    <div
                      className="text-center text-[10px] text-slate-400 dark:text-slate-500 leading-tight mt-0.5 hidden sm:block"
                      style={{ maxWidth: (FRIEND_R + 20) * 2 }}
                    >
                      {f.headline.split("·")[0].trim()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ── Friend journeys panel ──────────────────────────────────────── */}
          {selectedFriend && (
            <div className="space-y-4 pt-2">
              {/* Header */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setSelectedFriend(null);
                    setFriendJourneys([]);
                    setActiveJourneyId(null);
                  }}
                  className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                >
                  <ChevronLeft className="h-6 w-6" />
                  Back
                </button>
                <div>
                  <h2 className="text-xl font-bold tracking-tight">
                    {selectedFriend.full_name}'s Journeys
                  </h2>
                  {selectedFriend.headline && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {selectedFriend.headline}
                    </p>
                  )}
                </div>
              </div>

              {loadingJourneys ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  Loading journeys…
                </div>
              ) : friendJourneys.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  {selectedFriend.full_name} hasn't published any journeys yet.
                </div>
              ) : (
                <>
                  {/* Journey switcher */}
                  {friendJourneys.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {friendJourneys.map((j) => (
                        <button
                          key={j.id}
                          onClick={() => setActiveJourneyId(j.id)}
                          className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                            j.id === activeJourneyId
                              ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                              : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                        >
                          {j.title}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Journey road (read-only — no edit callbacks) */}
                  {activeJourney && (
                    <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm overflow-x-auto">
                      <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-4 px-2">
                        {activeJourney.title}
                      </h3>
                      <JourneyRoad
                        steps={activeJourney.journey_steps}
                        readOnly
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
