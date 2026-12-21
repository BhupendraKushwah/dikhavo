import { useState, useRef, useEffect, useId } from "react";

/* actions = [{ key, label, icon, shortcut, shortcutKey, danger, disabled, onSelect }] */

export default function ActionMenu({ actions = [], label = "Manage", name }) {
  const [open, setOpen] = useState(false);

  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  const menuId = useId();

  // Get all available menu items for keyboard navigation.
  const getItems = () =>
    Array.from(
      menuRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)') ??
        [],
    );

  // Close menu and optionally return focus to Manage button.
  const close = (returnFocus = true) => {
    setOpen(false);

    if (returnFocus) {
      btnRef.current?.focus();
    }
  };

  // Execute selected action.
  const run = (action) => {
    if (action.disabled) return;

    close();
    action.onSelect?.();
  };

  // Focus first menu item when menu opens.
  useEffect(() => {
    if (open) {
      getItems()[0]?.focus();
    }
  }, [open]);

  // Close menu when clicking outside.
  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (!wrapRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [open]);

  // Keyboard navigation and shortcuts.
  const onKeyDown = (event) => {
    if (!open) return;

    const items = getItems();
    const currentIndex = items.indexOf(document.activeElement);

    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();

      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();

      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    } else {
      const action = actions.find(
        (item) =>
          !item.disabled &&
          item.shortcutKey?.toLowerCase() === event.key.toLowerCase(),
      );

      if (action) {
        event.preventDefault();
        run(action);
      }
    }
  };

  const normalActions = actions.filter((action) => !action.danger);
  const dangerActions = actions.filter((action) => action.danger);

  // Render individual menu item.
  const renderItem = (action) => (
    <button
      key={action.key}
      type="button"
      role="menuitem"
      tabIndex={-1}
      disabled={action.disabled}
      onClick={() => run(action)}
      className={`
        group flex h-12 w-full items-center gap-3 rounded-lg px-3
        text-left text-sm font-medium outline-none transition-colors
        hover:bg-rose-light
        focus:bg-rose-light
        focus-visible:outline-2
        focus-visible:-outline-offset-2
        focus-visible:outline-focus
        sm:h-10
        disabled:cursor-not-allowed disabled:opacity-50
        ${action.danger ? "text-unavailable" : "text-text-primary"}
      `}
    >
      {action.icon && <i className={`${action.icon} text-lg`} />}

      <span>{action.label}</span>

      {action.shortcut && (
        <kbd
          className="
            ml-auto hidden rounded-md border border-rose-border
            bg-background px-1.5 py-0.5 text-xs font-normal
            text-text-muted sm:inline
          "
        >
          {action.shortcut}
        </kbd>
      )}
    </button>
  );

  return (
    <div ref={wrapRef} className="relative inline-block" onKeyDown={onKeyDown}>
      {/* Manage button */}
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={name ? `${label} ${name}` : label}
        onClick={() => setOpen((previous) => !previous)}
        className="
          inline-flex h-11 items-center gap-2 rounded-xl
          bg-primary px-4 text-sm font-semibold text-text-white
          transition-colors hover:bg-primary/90
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-focus
        "
      >
        {label}

        <i
          className={`
            ph ph-caret-down text-base transition-transform
            motion-reduce:transition-none
            ${open ? "rotate-180" : ""}
          `}
        />
      </button>

      {open && (
        <>
          {/* Mobile backdrop */}
          <div
            className="fixed inset-0 z-40 bg-primary/40 sm:hidden"
            onClick={() => close(false)}
            aria-hidden="true"
          />

          {/* Action menu */}
          <div
            id={menuId}
            ref={menuRef}
            role="menu"
            aria-label={name || label}
            className="
              fixed inset-x-0 bottom-0 z-50
              rounded-t-3xl border border-rose-border
              bg-surface p-2
              pb-[max(0.5rem,env(safe-area-inset-bottom))]
              shadow-2xl

              sm:absolute sm:inset-x-auto sm:bottom-auto
              sm:right-0 sm:top-full sm:mt-2 sm:w-60
              sm:rounded-xl sm:shadow-xl
            "
          >
            {name && (
              <p
                aria-hidden="true"
                className="
                  px-3 pb-2 pt-2 text-sm font-semibold
                  text-text-muted sm:hidden
                "
              >
                {name}
              </p>
            )}

            {normalActions.map(renderItem)}

            {normalActions.length > 0 && dangerActions.length > 0 && (
              <div className="my-1.5 border-t border-rose-border" />
            )}

            {dangerActions.map(renderItem)}
          </div>
        </>
      )}
    </div>
  );
}
