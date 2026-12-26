const AccessibleSwitch = ({
  id,
  checked,
  onChange,
  ariaLabel,
  disabled = false,
}) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className="group relative inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus disabled:opacity-50"
  >
    <span
      className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors duration-150 ${
        checked
          ? "border-available bg-available"
          : "border-field bg-rose-light border-white"
      }`}
    >
      <span
        className={`pointer-events-none inline-block size-4.5 rounded-full bg-surface shadow-sm transition-transform duration-150 ${
          checked ? "translate-x-5.25" : "translate-x-0.75 bg-white"
        }`}
      />
    </span>
  </button>
);

const SwitchRow = ({
  id,
  label,
  hint,
  checked,
  onChange,
  compact = false,
  disabled = false,
}) => {
  return (
    <div
      className={`flex items-center justify-between ${
        compact ? "px-3 py-2" : "px-3.5 py-2.5"
      }`}
    >
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="block cursor-pointer select-none text-sm font-medium text-text-primary"
        >
          {label}
        </label>

        {hint && (
          <span className="block truncate text-xs text-text-muted">{hint}</span>
        )}
      </div>

      <AccessibleSwitch
        id={id}
        checked={checked}
        onChange={onChange}
        ariaLabel={label}
        disabled={disabled}
      />
    </div>
  );
};

export default SwitchRow;
