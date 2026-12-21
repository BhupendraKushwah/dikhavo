import React from "react";
import { Controller, useFormContext } from "react-hook-form";
import { CustomSelect } from "../custom-tags";

/**
 * React Hook Form – Select (Single / Multi)
 *
 * Example:
 * <CustomSelectField
 *   name="country"
 *   label="Country"
 *   isMulti={false}
 *   options={[
 *     { value: "in", label: "India" },
 *     { value: "us", label: "USA" },
 *   ]}
 *   rules={{ required: "Please select a country" }}
 * />
 */

const CustomSelectField = ({
  name,
  control,
  rules,
  defaultValue,
  isMulti = false,
  ...rest
}) => {
  const formContext = useFormContext();
  const effectiveControl = control || formContext?.control;
  return (
    <Controller
      name={name}
      control={effectiveControl}
      rules={rules}
      defaultValue={defaultValue ?? (isMulti ? [] : null)}
      render={({
        field: { onChange, value, ref, ...field },
        fieldState: { error },
      }) => (
        <CustomSelect
          {...field}
          {...rest}
          ref={ref}
          isMulti={isMulti}
          value={value}
          onChange={onChange}
          error={error?.message}
        />
      )}
    />
  );
};

export default CustomSelectField;
