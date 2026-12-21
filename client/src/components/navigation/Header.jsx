import { useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "@/context/auth/useAuth";
import useTheme from "@/context/theme/useTheme";
import { PATHS } from "@/constants/routePaths";
import OutsideClickHandler from "@/components/common/OutsideClickHandler";
import Tooltip from "../common/Tooltip";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: "ph-sun" },
  { value: "dark", label: "Dark", icon: "ph-moon" },
  { value: "system", label: "System", icon: "ph-desktop" },
];

const Header = ({ isSidebarOpen, setIsSidebarOpen }) => {
  const [openMenu, setOpenMenu] = useState(null);

  const { user, logout } = useAuth();
  const { theme, updateTheme } = useTheme();

  const toggleMenu = (menu) => {
    setOpenMenu((current) => (current === menu ? null : menu));
  };

  const changeTheme = (value) => {
    updateTheme(value);
    setOpenMenu(null);
  };

  const closeMenu = () => setOpenMenu(null);

  const userInitial = user?.firstName?.charAt(0)?.toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-rose-border bg-surface px-4 sm:px-6">
      {/* Left Section */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setIsSidebarOpen((prev) => !prev)}
          aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
          aria-expanded={isSidebarOpen}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl text-text-primary transition-colors hover:bg-background lg:hidden"
        >
          <i
            className={`ph ph-text-${isSidebarOpen ? "indent" : "outdent"} text-4xl`}
            aria-hidden="true"
          />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-text-primary sm:text-lg">
            Dashboard
          </h1>
          <p className="hidden text-xs text-text-muted sm:block">
            Welcome back to Dikhavo
          </p>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex shrink-0 items-center gap-2">
        {/* Theme Menu */}
        <OutsideClickHandler
          enabled={openMenu === "theme"}
          onOutsideClick={closeMenu}
        >
          <div className="relative">
            <Tooltip content="Theme">
              <button
                type="button"
                onClick={() => toggleMenu("theme")}
                aria-label="Change appearance"
                aria-expanded={openMenu === "theme"}
                aria-haspopup="menu"
                className={[
                  "flex size-10 items-center justify-center rounded-xl border",
                  "border-rose-border text-text-primary transition-colors",
                  "hover:bg-background",
                  openMenu === "theme" ? "bg-background" : "",
                ].join(" ")}
              >
                <i
                  className={`ph ${
                    THEME_OPTIONS.find((item) => item.value === theme)?.icon ||
                    "ph-sun"
                  } text-xl`}
                  aria-hidden="true"
                />
              </button>
            </Tooltip>
            {openMenu === "theme" && (
              <div className="absolute right-0 top-12 z-50 w-52 rounded-xl border border-rose-border bg-surface p-2 shadow-xl">
                <p className="px-3 py-2 text-[11px] font-semibold tracking-wider text-text-muted">
                  APPEARANCE
                </p>

                {THEME_OPTIONS.map((item) => {
                  const isActive = theme === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      onClick={() => changeTheme(item.value)}
                      className={[
                        "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-text-primary hover:bg-background",
                      ].join(" ")}
                    >
                      <span className="flex items-center gap-3">
                        <i className={`ph ${item.icon} text-lg`} />
                        {item.label}
                      </span>

                      {isActive && (
                        <i className="ph ph-check text-base text-accent" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </OutsideClickHandler>

        {/* Profile Menu */}
        <OutsideClickHandler
          enabled={openMenu === "profile"}
          onOutsideClick={closeMenu}
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("profile")}
              aria-label="Open profile menu"
              aria-expanded={openMenu === "profile"}
              aria-haspopup="menu"
              className={[
                "flex size-10 items-center justify-center rounded-xl",
                "bg-primary text-sm font-semibold text-text-white",
                "transition hover:opacity-90",
                openMenu === "profile"
                  ? "ring-2 ring-accent ring-offset-2"
                  : "",
              ].join(" ")}
            >
              {userInitial}
            </button>

            {openMenu === "profile" && (
              <div className="absolute right-0 top-12 z-50 w-60 rounded-xl border border-rose-border bg-surface p-2 shadow-xl">
                {/* User Info */}
                <div className="flex items-center gap-3 border-b border-rose-border px-3 py-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                    {userInitial}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {user?.fullName || user?.firstName || "User"}
                    </p>
                    <p className="truncate text-xs text-text-muted">
                      {user?.email}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 pt-2">
                  <Link
                    to={PATHS.PROFILE}
                    onClick={closeMenu}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-text-primary transition-colors hover:bg-background"
                  >
                    <i className="ph ph-user-circle text-lg" />
                    My Profile
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      logout();
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-unavailable transition-colors hover:bg-unavailable/10"
                  >
                    <i className="ph ph-sign-out text-lg" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </OutsideClickHandler>
      </div>
    </header>
  );
};

export default Header;
