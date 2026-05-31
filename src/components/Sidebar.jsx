import { NavLink } from "react-router-dom";
import {
  Map,
  Rss,
  Users,
  User,
  FolderOpen,
  Moon,
  Sun,
  LogOut,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";

const items = [
  { to: "/", label: "My Journey", icon: Map },
  { to: "/feed", label: "Feed", icon: Rss },
  { to: "/friends", label: "Friends", icon: Users },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/projects", label: "Projects", icon: FolderOpen },
];

export default function Sidebar({ user }) {
  const [dark, setDark] = useState(
    () => document.documentElement.classList.contains("dark")
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return (
    <aside className="w-[230px] shrink-0 border-r border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 rounded-xl bg-brand-600 text-white flex items-center justify-center">
            <Sparkles className="h-[30px] w-[30px]" />
          </span>
          <span className="font-bold text-lg tracking-tight">StudentHub</span>
        </div>
      </div>

      <nav className="px-3 flex-1">
        <ul className="space-y-1">
          {items.map((it) => (
            <li key={it.to}>
              <NavLink
                to={it.to}
                end={it.to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-brand-600 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`
                }
              >
                <it.icon className="h-[27px] w-[27px]" />
                <span>{it.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="px-3 pb-5 border-t border-slate-200/70 dark:border-slate-800 pt-3 space-y-1">
        {user?.email && (
          <p className="px-3 py-1 text-xs text-slate-400 dark:text-slate-500 truncate">
            {user.email}
          </p>
        )}
        <button
          onClick={() => setDark((d) => !d)}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          {dark ? <Sun className="h-[27px] w-[27px]" /> : <Moon className="h-[27px] w-[27px]" />}
          {dark ? "Light Mode" : "Dark Mode"}
        </button>
        <button
          onClick={() => supabase.auth.signOut()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <LogOut className="h-[27px] w-[27px]" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
