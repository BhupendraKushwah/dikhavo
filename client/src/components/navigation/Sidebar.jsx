import { useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import useAuth from "@/context/auth/useAuth";
import { SIDEBAR } from "./sidebarConfig";
import Logo from "@/components/common/Logo";

const Sidebar = ({
  isSidebarOpen = false,
  onClose = () => {},
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  useEffect(() => {
    if (!isSidebarOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSidebarOpen, onClose]);

  const groups = SIDEBAR[user?.role] ?? [];

  const activePath = pathname === "/setup" ? "/owner/dashboard" : pathname;

  const isItemActive = (to) =>
    activePath === to || activePath.startsWith(`${to}/`);

  return (
    <>
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-x-0 bottom-0 top-16 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        aria-label="Sidebar"
        className={[
          "fixed left-0 top-16 bottom-0 z-40 flex flex-col",
          "bg-sidebar text-text-white",
          "transition-[width,transform] duration-200 ease-in-out",
          "lg:static lg:inset-auto lg:translate-x-0",
          "w-60",
          isCollapsed ? "lg:w-[68px]" : "lg:w-60",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Brand */}
        <div
          className={[
            "hidden h-16 shrink-0 items-center border-b border-white/10 lg:flex",
            isCollapsed ? "justify-center px-2" : "justify-between px-5",
          ].join(" ")}
        >
          {isCollapsed ? (
            <div
              className="flex size-9 items-center justify-center rounded-xl bg-accent text-sm font-bold text-white"
              aria-label="Dikhavo"
              title="Dikhavo"
            >
              D
            </div>
          ) : (
            <>
              <Logo size={32} />

              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="flex size-8 items-center justify-center rounded-lg text-text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <i className="ph ph-sidebar-simple text-xl" />
              </button>
            </>
          )}
        </div>

        {/* Expand Button - Collapsed Desktop */}
        {isCollapsed && (
          <div className="hidden shrink-0 justify-center py-3 lg:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex size-9 items-center justify-center rounded-lg text-text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <i className="ph ph-sidebar-simple text-xl" />
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav
          aria-label="Main navigation"
          className={[
            "flex-1 space-y-5 overflow-y-auto py-4",
            "px-3",
            "scrollbar-thin scrollbar-thumb-white/10",
          ].join(" ")}
        >
          {groups.map(({ title, items }) => (
            <div key={title} className="space-y-1">
              {!isCollapsed && (
                <p className="px-3 pb-1 pt-4 text-[10px] font-semibold tracking-wider text-text-white/40">
                  {title}
                </p>
              )}

              {/* Group Items */}
              {items.map(({ label: itemLabel, to, icon }) => {
                const active = isItemActive(to);

                return (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onClose}
                    title={isCollapsed ? itemLabel : undefined}
                    aria-label={itemLabel}
                    className={[
                      "group flex items-center rounded-xl text-sm font-medium",
                      "transition-colors duration-200",
                      "h-10 gap-3 px-3",
                      "lg:h-10",
                      isCollapsed ? "lg:justify-center lg:gap-0 lg:px-0" : "",
                      active
                        ? "bg-primary text-text-white"
                        : "text-text-white/75 hover:bg-white/10 hover:text-white",
                    ].join(" ")}
                  >
                    <i
                      className={[
                        "ph shrink-0 text-xl",
                        icon,
                        active
                          ? "text-white"
                          : "text-text-white/70 group-hover:text-white",
                      ].join(" ")}
                      aria-hidden="true"
                    />

                    <span
                      className={[
                        "truncate",
                        isCollapsed ? "lg:hidden" : "",
                      ].join(" ")}
                    >
                      {itemLabel}
                    </span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Actions */}
        <div className="shrink-0 space-y-2 border-t border-white/10 p-3">
          {/* WhatsApp Support */}
          <a
            href="https://wa.me/YOUR_SUPPORT_NUMBER"
            target="_blank"
            rel="noopener noreferrer"
            title={isCollapsed ? "Need help? WhatsApp support" : undefined}
            className={[
              "flex items-center rounded-xl bg-white/10",
              "transition-colors hover:bg-white/15",
              "min-h-10 gap-3 p-3",
              isCollapsed ? "lg:justify-center lg:px-0" : "",
            ].join(" ")}
          >
            <i className="ph ph-whatsapp-logo shrink-0 text-xl text-available" />

            <div className={isCollapsed ? "lg:hidden" : ""}>
              <p className="text-sm font-semibold">Need help?</p>
              <p className="mt-0.5 text-xs leading-relaxed text-text-white/60">
                WhatsApp support is just a message away.
              </p>
            </div>
          </a>

          {/* Logout */}
          <button
            type="button"
            onClick={logout}
            title={isCollapsed ? "Logout" : undefined}
            className={[
              "flex w-full items-center rounded-xl px-3 py-2.5",
              "gap-3 text-sm font-medium text-text-white/75",
              "transition-colors hover:bg-white/10 hover:text-white",
              isCollapsed ? "lg:justify-center lg:px-0" : "",
            ].join(" ")}
          >
            <i className="ph ph-sign-out shrink-0 text-xl" />

            <span className={isCollapsed ? "lg:hidden" : ""}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
