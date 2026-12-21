import { forwardRef } from "react";
import Select from "react-select";

const CustomSelect = forwardRef(
  (
    {
      label,
      name,
      value,
      onChange,
      options = [],
      error,
      isMulti = false,
      placeholder = "Select...",
      className = "",
      ...props
    },
    ref,
  ) => {
    return (
      <div className={`custom-field ${className}`}>
        {label && (
          <label htmlFor={name}>
            {label}
            {props.required && " *"}
          </label>
        )}

        <Select
          ref={ref}
          inputId={name}
          name={name}
          value={value}
          onChange={onChange}
          options={options}
          isMulti={isMulti}
          placeholder={placeholder}
          classNamePrefix="custom-select"
          styles={selectStyles(error)}
          {...props}
        />

        {error && <p className="error-text">{error}</p>}
      </div>
    );
  },
);

const selectStyles = (error) => ({
  // Main select input
  control: (base, state) => ({
    ...base,
    minHeight: 46,
    backgroundColor: "#2A1D2F",
    borderRadius: 10,

    borderColor: error ? "#C2331F" : state.isFocused ? "#82409B" : "#59445F",

    boxShadow: state.isFocused ? "0 0 0 3px rgba(130, 64, 155, 0.18)" : "none",

    "&:hover": {
      borderColor: state.isFocused ? "#82409B" : "#82409B",
    },
  }),

  // Input text and selected value container
  valueContainer: (base) => ({
    ...base,
    padding: "4px 12px",
    gap: 5,
  }),

  // Selected single value
  singleValue: (base) => ({
    ...base,
    color: "var(--color-text-white)",
    fontSize: 14,
    fontWeight: 500,
  }),

  // Placeholder text
  placeholder: (base) => ({
    ...base,
    color: "var(--text-muted)",
    fontSize: 14,
  }),

  // Typing input
  input: (base) => ({
    ...base,
    color: "var(--color-text-white)",
    fontSize: 14,
  }),

  // Dropdown menu
  menu: (base) => ({
    ...base,
    marginTop: 6,
    padding: 5,
    backgroundColor: "var(--color-surface)",
    border: "1px solid var(--border-color)",
    borderRadius: 12,
    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.18)",
    overflow: "hidden",
    zIndex: 50,
  }),

  // Dropdown options
  option: (base, state) => ({
    ...base,
    padding: "10px 12px",
    margin: "2px 0",
    borderRadius: 7,
    fontSize: 14,
    fontWeight: state.isSelected ? 600 : 400,
    cursor: "pointer",
    transition: "background-color 150ms ease",

    backgroundColor: state.isSelected
      ? "var(--color-primary)"
      : state.isFocused
        ? "rgba(128, 64, 155, 0.12)"
        : "transparent",

    color: state.isSelected ? "#FFFFFF" : "var(--color-text-white)",

    "&:active": {
      backgroundColor: "var(--color-primary)",
    },
  }),

  // Multi-select selected items
  multiValue: (base) => ({
    ...base,
    backgroundColor: "rgba(128, 64, 155, 0.16)",
    border: "1px solid rgba(128, 64, 155, 0.25)",
    borderRadius: 6,
    overflow: "hidden",
  }),

  multiValueLabel: (base) => ({
    ...base,
    color: "var(--color-text-white)",
    fontSize: 12,
    fontWeight: 500,
    padding: "3px 5px",
  }),

  multiValueRemove: (base) => ({
    ...base,
    color: "var(--text-muted)",
    cursor: "pointer",

    "&:hover": {
      backgroundColor: "var(--color-accent)",
      color: "#FFFFFF",
    },
  }),

  // Dropdown arrow separator
  indicatorSeparator: (base) => ({
    ...base,
    backgroundColor: "var(--border-color)",
  }),

  dropdownIndicator: (base) => ({
    ...base,
    color: "var(--text-muted)",
    padding: "0 10px",

    "&:hover": {
      color: "var(--color-primary)",
    },
  }),

  clearIndicator: (base) => ({
    ...base,
    color: "var(--text-muted)",
    cursor: "pointer",

    "&:hover": {
      color: "var(--color-accent)",
    },
  }),
});

CustomSelect.displayName = "CustomSelect";

export default CustomSelect;
