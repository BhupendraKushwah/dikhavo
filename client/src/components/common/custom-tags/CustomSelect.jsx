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
  control: (base, state) => ({
    ...base,
    minHeight: 46,
    backgroundColor: "var(--color-surface)",
    borderRadius: 10,
    borderColor: error
      ? "var(--color-error)"
      : state.isFocused
        ? "var(--color-primary)"
        : "var(--color-border)",
    boxShadow: state.isFocused ? "0 0 0 3px var(--color-focus-ring)" : "none",
    transition: "border-color 150ms ease, box-shadow 150ms ease",
    "&:hover": {
      borderColor: error ? "var(--color-error)" : "var(--color-primary)",
    },
  }),

  valueContainer: (base) => ({
    ...base,
    padding: "4px 12px",
    gap: 5,
  }),

  singleValue: (base) => ({
    ...base,
    color: "var(--color-text-primary)",
    fontSize: 14,
    fontWeight: 500,
  }),

  placeholder: (base) => ({
    ...base,
    color: "var(--color-text-muted)",
    fontSize: 14,
  }),

  input: (base) => ({
    ...base,
    color: "var(--color-text-primary)",
    fontSize: 14,
  }),

  menu: (base) => ({
    ...base,
    marginTop: 6,
    padding: 5,
    backgroundColor: "var(--color-surface)",
    border: "1px solid var(--color-border)",
    borderRadius: 12,
    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.18)",
    overflow: "hidden",
    zIndex: 50,
  }),

  menuList: (base) => ({
    ...base,
    padding: 2,
    maxHeight: 220,
  }),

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
        ? "var(--color-primary-soft)"
        : "transparent",

    color: state.isSelected ? "#FFFFFF" : "var(--color-text-primary)",

    "&:active": {
      backgroundColor: "var(--color-primary)",
      color: "#FFFFFF",
    },
  }),

  multiValue: (base) => ({
    ...base,
    backgroundColor: "var(--color-primary-soft)",
    border: "1px solid var(--color-primary-border)",
    borderRadius: 6,
    overflow: "hidden",
  }),

  multiValueLabel: (base) => ({
    ...base,
    color: "var(--color-primary)",
    fontSize: 12,
    fontWeight: 600,
    padding: "3px 5px",
  }),

  multiValueRemove: (base) => ({
    ...base,
    color: "var(--color-text-muted)",
    cursor: "pointer",
    "&:hover": {
      backgroundColor: "var(--color-primary)",
      color: "#FFFFFF",
    },
  }),

  indicatorSeparator: (base) => ({
    ...base,
    backgroundColor: "var(--color-border)",
  }),

  dropdownIndicator: (base) => ({
    ...base,
    color: "var(--color-text-muted)",
    padding: "0 10px",
    "&:hover": {
      color: "var(--color-primary)",
    },
  }),

  clearIndicator: (base) => ({
    ...base,
    color: "var(--color-text-muted)",
    cursor: "pointer",
    "&:hover": {
      color: "var(--color-error)",
    },
  }),

  noOptionsMessage: (base) => ({
    ...base,
    color: "var(--color-text-muted)",
    fontSize: 13,
  }),

  loadingMessage: (base) => ({
    ...base,
    color: "var(--color-text-muted)",
    fontSize: 13,
  }),
});

CustomSelect.displayName = "CustomSelect";

export default CustomSelect;
