import { forwardRef, useId } from "react";

const TextArea = forwardRef(
  (
    {
      label,
      name,
      value,
      onChange,
      error,
      placeholder = "Enter description...",
      rows = 4,
      className = "",
      required = false,
      disabled = false,
      hint,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const id = name || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;

    return (
      <div className={`w-full space-y-1.5 ${className}`}>
        {label && (
          <label
            htmlFor={id}
            className="block text-sm font-medium text-text-primary"
          >
            {label}

            {required && <span className="ml-1 text-unavailable">*</span>}
          </label>
        )}

        <textarea
          ref={ref}
          id={id}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          rows={rows}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={[
            "block w-full resize-y rounded-xl border bg-surface px-3.5 py-3",
            "text-sm leading-6 text-text-primary",
            "placeholder:text-text-muted/60",
            "transition-all duration-200",
            "focus:outline-none focus:ring-2 focus:ring-focus/15",
            "disabled:cursor-not-allowed disabled:bg-background disabled:opacity-60",
            error
              ? "border-unavailable focus:border-unavailable focus:ring-unavailable/15"
              : "border-field hover:border-primary/40 focus:border-focus",
            "min-h-[100px]",
          ].join(" ")}
          {...props}
        />

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-unavailable"
          >
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-xs text-text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);

TextArea.displayName = "TextArea";

export default TextArea;
