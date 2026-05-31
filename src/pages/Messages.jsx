import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import * as friendsApi from "../api/friends.js";
import * as messagesApi from "../api/messages.js";
import { formatDistanceToNow } from "date-fns";

export default function Messages({ userId }) {
  const [friends, setFriends]       = useState([]);
  const [selected, setSelected]     = useState(null); // friend object
  const [messages, setMessages]     = useState([]);
  const [draft, setDraft]           = useState("");
  const bottomRef                   = useRef(null);
  const pollRef                     = useRef(null);

  // Load friends list once
  useEffect(() => {
    friendsApi.listFriends(userId).then((list) => {
      setFriends(list);
      if (list.length > 0) setSelected(list[0]);
    });
  }, [userId]);

  // Load + poll messages when selected friend changes
  useEffect(() => {
    if (!selected) return;
    clearInterval(pollRef.current);

    const load = () =>
      messagesApi.listMessages(selected.id).then((msgs) => {
        setMessages(msgs);
      });

    load();
    pollRef.current = setInterval(load, 3000);
    return () => clearInterval(pollRef.current);
  }, [selected]);

  // Scroll to bottom whenever messages update
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!draft.trim() || !selected) return;
    const msg = await messagesApi.sendMessage(selected.id, draft.trim());
    setMessages((ms) => [...ms, msg]);
    setDraft("");
  }

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      <h1 className="text-2xl font-bold tracking-tight mb-4">Messages</h1>

      <div className="flex flex-1 min-h-0 rounded-2xl border border-slate-200/70 dark:border-slate-800 overflow-hidden shadow-sm">

        {/* ── Friends list ── */}
        <aside className="w-64 shrink-0 border-r border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200/70 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Friends
            </p>
          </div>
          <ul className="flex-1 overflow-y-auto py-2">
            {friends.length === 0 && (
              <li className="px-4 py-6 text-sm text-slate-400 dark:text-slate-500 text-center">
                No friends yet
              </li>
            )}
            {friends.map((f) => (
              <li key={f.id}>
                <button
                  onClick={() => setSelected(f)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                    selected?.id === f.id
                      ? "bg-brand-50 dark:bg-brand-900/20 border-r-2 border-brand-600"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <Avatar initials={f.initials} color={f.avatar_color} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {f.full_name}
                    </p>
                    {f.headline && (
                      <p className="text-xs text-slate-400 dark:text-slate-500 truncate">
                        {f.headline}
                      </p>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* ── Conversation panel ── */}
        <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 min-w-0">
          {selected ? (
            <>
              {/* Header */}
              <div className="px-5 py-3 border-b border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3 shrink-0">
                <Avatar initials={selected.initials} color={selected.avatar_color} size="sm" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                    {selected.full_name}
                  </p>
                  {selected.headline && (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      {selected.headline}
                    </p>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {messages.length === 0 && (
                  <p className="text-center text-sm text-slate-400 dark:text-slate-500 mt-8">
                    No messages yet. Say hi!
                  </p>
                )}
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.mine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        m.mine
                          ? "bg-brand-600 text-white rounded-br-sm"
                          : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700 rounded-bl-sm"
                      }`}
                    >
                      <p>{m.content}</p>
                      <p
                        className={`text-[10px] mt-1 ${
                          m.mine ? "text-brand-200" : "text-slate-400"
                        }`}
                      >
                        {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <form
                onSubmit={send}
                className="px-4 py-3 border-t border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${selected.full_name}…`}
                  className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand-500 placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="h-10 w-10 rounded-xl bg-brand-600 text-white flex items-center justify-center hover:bg-brand-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">
              Select a friend to start messaging
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
