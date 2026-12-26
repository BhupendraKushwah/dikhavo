import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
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
  const { pathname } = useLocation();

  const toggleMenu = (menu) => {
    setOpenMenu((current) => (current === menu ? null : menu));
  };

  const closeMenu = () => setOpenMenu(null);

  const changeTheme = (value) => {
    updateTheme(value);
    closeMenu();
  };

  const userInitial = user?.firstName?.charAt(0)?.toUpperCase() || "U";

  // Current page title
  const getPageTitle = () => {
    const routes = [
      { path: "/owner/dashboard", label: "Dashboard" },
      { path: "/manager/dashboard", label: "Dashboard" },
      { path: "/staff/dashboard", label: "Dashboard" },
      { path: "/owner/shop", label: "Shop Profile" },
      { path: "/owner/categories", label: "Categories" },
      { path: "/owner/items", label: "Items" },
      { path: "/owner/qr-code", label: "QR Code" },
      { path: "/owner/users", label: "Team" },
      { path: "/owner/reports", label: "Analytics" },
    ];

    return (
      routes.find(
        (route) =>
          pathname === route.path || pathname.startsWith(`${route.path}/`),
      )?.label || "Dashboard"
    );
  };

  return (
    <header className="sticky top-0 z-40 flex h-[52px] shrink-0 items-center justify-between border-b border-border bg-surface px-3 sm:px-5">
      {/* Left Section */}
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Mobile Sidebar Toggle */}
        <button
          type="button"
          onClick={() => setIsSidebarOpen((prev) => !prev)}
          aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
          aria-expanded={isSidebarOpen}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-text-primary transition-colors hover:bg-background lg:hidden"
        >
          <i
            className={`ph ${isSidebarOpen ? "ph-x" : "ph-list"} text-xl`}
            aria-hidden="true"
          />
        </button>

        {/* Desktop Page Title */}
        <h1 className="truncate text-sm font-semibold text-text-primary sm:text-[15px]">
          {getPageTitle()}
        </h1>
      </div>

      {/* Right Section */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Search - Desktop */}
        <button
          type="button"
          aria-label="Search"
          className="hidden h-8 items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs text-text-muted transition-colors hover:border-border-strong sm:flex"
        >
          <i className="ph ph-magnifying-glass text-base" />
          <span>Search</span>
          <kbd className="ml-3 rounded border border-border bg-surface px-1.5 py-0.5 text-[10px]">
            /
          </kbd>
        </button>

        {/* Theme Menu */}
        <OutsideClickHandler
          enabled={openMenu === "theme"}
          onOutsideClick={closeMenu}
        >
          <div className="relative">
            <Tooltip content="Appearance">
              <button
                type="button"
                onClick={() => toggleMenu("theme")}
                aria-label="Change appearance"
                aria-expanded={openMenu === "theme"}
                aria-haspopup="menu"
                className={[
                  "flex size-8 items-center justify-center rounded-lg",
                  "text-text-secondary transition-colors hover:bg-background hover:text-text-primary",
                  openMenu === "theme" ? "bg-background" : "",
                ].join(" ")}
              >
                <i
                  className={`ph ${
                    THEME_OPTIONS.find((item) => item.value === theme)?.icon ||
                    "ph-sun"
                  } text-lg`}
                  aria-hidden="true"
                />
              </button>
            </Tooltip>

            {openMenu === "theme" && (
              <div className="absolute right-0 top-10 z-50 w-48 rounded-xl border border-border bg-surface p-2 shadow-xl">
                <p className="px-3 py-2 text-[10px] font-semibold tracking-wider text-text-muted">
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
                        "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors",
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
                        <i className="ph ph-check text-base text-primary" />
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
                "flex size-8 items-center justify-center rounded-full",
                "bg-primary text-xs font-semibold text-text-white",
                "transition hover:opacity-90",
                openMenu === "profile" ? "ring-2 ring-focus ring-offset-2" : "",
              ].join(" ")}
            >
              {userInitial}
            </button>

            {openMenu === "profile" && (
              <div className="absolute right-0 top-10 z-50 w-60 rounded-xl border border-border bg-surface p-2 shadow-xl">
                {/* User Info */}
                <div className="flex items-center gap-3 border-b border-border px-3 py-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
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
