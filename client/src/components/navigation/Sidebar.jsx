import { useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import useAuth from "@/context/auth/useAuth";
import { SIDEBAR } from "./sidebarConfig";
import Logo from "@/components/common/Logo";

const Sidebar = ({ isSidebarOpen = false, onClose = () => {} }) => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    onClose();
  }, [pathname]);

  useEffect(() => {
    if (!isSidebarOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen, onClose]);

  const items = SIDEBAR[user?.role] ?? [];
  return (
    <>
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          onClick={onClose}
          className="fixed inset-x-0 bottom-0 top-16 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        aria-label="Sidebar"
        className={[
          "fixed left-0 top-16 bottom-0 z-40 flex w-60 flex-col",
          "bg-primary text-text-white transition-transform duration-200",
          "lg:static lg:inset-auto lg:translate-x-0",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Brand */}
        <div className="hidden h-16 shrink-0 items-center justify-between px-5 lg:flex">
          <Logo tone="light" size={32} />
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-2">
          {items.map(({ label, to, icon }) => {
            const activePath =
              pathname === "/setup" ? "/owner/dashboard" : pathname;

            return (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                    "transition-colors duration-200",
                    isActive || activePath === to
                      ? "bg-accent text-primary"
                      : "text-text-white/80 hover:bg-surface/10 hover:text-text-white",
                  ].join(" ")
                }
              >
                <i
                  className={`ph ${icon} shrink-0 text-lg`}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="shrink-0 space-y-2 border-t border-text-white/10 p-4">
          {/* WhatsApp Support */}
          <a
            href="https://wa.me/YOUR_SUPPORT_NUMBER"
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl bg-surface/10 p-3 transition-colors hover:bg-surface/15"
          >
            <div className="mb-1 flex items-center gap-2 text-sm font-semibold">
              <i className="ph ph-whatsapp-logo text-lg text-available" />
              Need help?
            </div>

            <p className="text-xs leading-relaxed text-text-white/70">
              WhatsApp support is just a message away.
            </p>
          </a>

          {/* Logout */}
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-white/80 transition-colors hover:bg-surface/10 hover:text-accent"
          >
            <i className="ph ph-sign-out text-xl" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
