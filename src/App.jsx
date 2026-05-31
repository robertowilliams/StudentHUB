import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { supabase } from "./lib/supabase.js";
import { req } from "./api/_request.js";
import Layout from "./components/Layout.jsx";
import Auth from "./pages/Auth.jsx";
import Journey from "./pages/Journey.jsx";
import Feed from "./pages/Feed.jsx";
import Friends from "./pages/Friends.jsx";
import Profile from "./pages/Profile.jsx";
import Projects from "./pages/Projects.jsx";
import Messages from "./pages/Messages.jsx";
import AddFriend from "./pages/AddFriend.jsx";

// Derives initials from a full name string ("Roberto Williams" → "RW")
function toInitials(fullName = "") {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

const AVATAR_COLORS = [
  "bg-violet-200 text-violet-800",
  "bg-pink-200 text-pink-800",
  "bg-amber-200 text-amber-800",
  "bg-emerald-200 text-emerald-800",
  "bg-sky-200 text-sky-800",
  "bg-rose-200 text-rose-800",
];

function pickColor(id = "") {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

// Sync Supabase user metadata to MongoDB so posts / discover work without Supabase.
// Fire-and-forget — failures are silently swallowed to not block the UI.
async function syncUser(supabaseUser) {
  try {
    const email     = supabaseUser.email ?? "";
    const full_name = supabaseUser.user_metadata?.full_name ?? email.split("@")[0] ?? "";
    await req("POST", "/users/sync", {
      email,
      full_name,
      initials:     toInitials(full_name),
      avatar_color: pickColor(supabaseUser.id),
      headline:     supabaseUser.user_metadata?.headline ?? "",
      tags:         supabaseUser.user_metadata?.tags     ?? [],
    });
  } catch {
    // Non-critical — the app still works; the user just won't appear in Discover yet
  }
}

export default function App() {
  // null  = no session (show Auth)
  // false = still loading (show nothing / spinner)
  // obj   = authenticated user
  const [user, setUser] = useState(false);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) syncUser(session.user);
    });

    // Listen for sign-in / sign-out / token-refresh events
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) syncUser(session.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Still resolving session — render nothing to avoid flash
  if (user === false) return null;

  // Not authenticated — show login/signup
  if (user === null) return <Auth />;

  // Authenticated — render the full app, passing user down via Layout
  return (
    <Routes>
      {/* Standalone page — no sidebar */}
      <Route path="/add-friend/:inviterId" element={<AddFriend userId={user.id} />} />

      <Route element={<Layout user={user} />}>
        <Route path="/" element={<Journey userId={user.id} />} />
        <Route path="/feed" element={<Feed userId={user.id} />} />
        <Route path="/friends" element={<Friends userId={user.id} />} />
        <Route path="/profile" element={<Profile userId={user.id} />} />
        <Route path="/projects" element={<Projects userId={user.id} />} />
<Route path="/messages" element={<Messages userId={user.id} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
