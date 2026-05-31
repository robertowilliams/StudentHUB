import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";

export default function Layout({ user }) {
  return (
    <div className="min-h-screen flex">
      <Sidebar user={user} />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
