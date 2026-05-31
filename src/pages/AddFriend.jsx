import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { UserPlus, Users, Check, X } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import * as friendsApi from "../api/friends.js";

export default function AddFriend({ userId }) {
  const { inviterId } = useParams();
  const navigate = useNavigate();

  const [inviter, setInviter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding]   = useState(false);
  const [done, setDone]       = useState(false);
  const [error, setError]     = useState(null);
  const ownLink               = inviterId === userId;

  useEffect(() => {
    friendsApi
      .getPublicUser(inviterId)
      .then(setInviter)
      .catch(() => setError("This invite link is invalid or the user no longer exists."))
      .finally(() => setLoading(false));
  }, [inviterId]);

  async function handleAccept() {
    setAdding(true);
    try {
      await friendsApi.addFriend(inviterId);
      setDone(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setAdding(false);
    }
  }

  function handleReject() {
    navigate("/");
  }

  // ── Overlay wrapper ──────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/70 dark:border-slate-800 p-8 text-center">

        {loading && (
          <p className="text-slate-400 text-sm py-6">Loading…</p>
        )}

        {!loading && error && (
          <>
            <div className="h-14 w-14 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-4">
              <Users className="h-7 w-7 text-red-400" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Invalid link
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">{error}</p>
            <button
              onClick={() => navigate("/")}
              className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors"
            >
              Go to Home
            </button>
          </>
        )}

        {!loading && !error && ownLink && (
          <>
            <div className="h-14 w-14 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-4">
              <Users className="h-7 w-7 text-amber-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              That's your own link!
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Share this link with someone else so they can add you as a friend.
            </p>
            <button
              onClick={() => navigate("/friends")}
              className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Back to Friends
            </button>
          </>
        )}

        {!loading && !error && !ownLink && !done && inviter && (
          <>
            <Avatar
              initials={inviter.initials}
              color={inviter.avatar_color}
              size="xl"
              className="mx-auto mb-4"
            />
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {inviter.full_name}
            </h2>
            {inviter.headline && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {inviter.headline}
              </p>
            )}
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-4 mb-6">
              sent you a friend request on{" "}
              <span className="font-semibold">StudentHub</span>.
            </p>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleAccept}
                disabled={adding}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
              >
                <UserPlus className="h-4 w-4" />
                {adding ? "Accepting…" : "Accept Friend Request"}
              </button>
              <button
                onClick={handleReject}
                disabled={adding}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                <X className="h-4 w-4" />
                Reject Friend Request
              </button>
            </div>
          </>
        )}

        {!loading && !error && done && (
          <>
            <div className="h-14 w-14 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
              <Check className="h-7 w-7 text-emerald-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-1">
              You're now friends!
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              You and {inviter?.full_name} can now see each other's journeys.
            </p>
            <button
              onClick={() => navigate("/friends")}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors"
            >
              <Users className="h-4 w-4" />
              View Friends
            </button>
          </>
        )}

      </div>
    </div>
  );
}
