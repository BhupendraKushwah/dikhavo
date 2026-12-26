import { Controller } from "react-hook-form";

import { SCHEMA_LIMITS } from "@/utils/item.utils";

import SwitchRow from "../components/SwitchRow";
import CustomInputField from "@/components/common/custom-fields/CustomInputField";

const createEmptyVariant = (label = "") => ({
  label,
  price: "",
  mrp: "",
  sku: "",
  isAvailable: true,
});

const VariantsTab = ({
  control,
  errors,
  meta,
  variants,
  attributes,
  variantFields,
  attributeFields,
  appendVariant,
  removeVariant,
  appendAttribute,
  removeAttribute,
  expandedSkuRows,
  setExpandedSkuRows,
}) => {
  const addVariant = (label = "") => {
    if (variants.length >= SCHEMA_LIMITS.VARIANTS_MAX) return;

    appendVariant(createEmptyVariant(label));
  };

  const applyVariantPreset = (presetLabels) => {
    const existingLabels = new Set(
      variants.map((variant) => variant.label.trim().toLowerCase()),
    );

    const newVariants = presetLabels
      .filter((label) => !existingLabels.has(label.toLowerCase()))
      .slice(0, SCHEMA_LIMITS.VARIANTS_MAX - variants.length)
      .map(createEmptyVariant);

    if (newVariants.length) {
      appendVariant(newVariants);
    }
  };

  const addAttribute = (label = "") => {
    if (attributes.length >= SCHEMA_LIMITS.ATTRIBUTES_MAX) return;

    appendAttribute({ label, value: "" });
  };

  return (
    <div className="space-y-5">
      {/* Variants */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-text-primary">
              Size / portion variants
            </h3>

            <p className="text-xs text-text-muted">
              Optional — add sizes like Half/Full or S/M/L ({variants.length}/
              {SCHEMA_LIMITS.VARIANTS_MAX})
            </p>
          </div>

          <button
            type="button"
            onClick={() => addVariant()}
            disabled={variants.length >= SCHEMA_LIMITS.VARIANTS_MAX}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-rose-light px-3 text-xs font-semibold text-text-primary transition hover:bg-field/60 disabled:opacity-50 sm:min-h-9"
          >
            <i className="ph ph-plus text-sm" />
            Add variant
          </button>
        </div>

        {/* Quick presets */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-text-muted">Quick add:</span>

          {meta.variantPresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyVariantPreset(preset.items)}
              disabled={variants.length >= SCHEMA_LIMITS.VARIANTS_MAX}
              className="min-h-9 rounded-lg border border-rose-border bg-surface px-2.5 py-1 text-xs font-medium text-text-primary transition hover:border-focus hover:bg-rose-light/60 disabled:opacity-50 sm:min-h-0"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {errors.variants?.message && (
          <p className="mt-2 text-xs text-unavailable">
            {errors.variants.message}
          </p>
        )}

        {variantFields.length > 0 ? (
          <div className="mt-3 space-y-2">
            {variantFields.map((variant, index) => {
              const currentVariant = variants[index] || variant;

              const skuOpen = Boolean(
                expandedSkuRows[index] || currentVariant.sku,
              );

              const rowErrors = errors.variants?.[index];

              return (
                <div
                  key={variant.id}
                  className={`rounded-xl border p-2.5 ${
                    rowErrors
                      ? "border-unavailable/50 bg-unavailable/5"
                      : "border-rose-border bg-rose-light/25"
                  }`}
                >
                  <div className="grid grid-cols-2 items-start gap-2 sm:grid-cols-[1.4fr_90px_90px_auto]">
                    {/* Variant label */}
                    <div className="col-span-3 sm:col-span-2">
                      <CustomInputField
                        control={control}
                        label="Label"
                        name={`variants.${index}.label`}
                        placeholder="Label (Half, Full, S, M...)"
                        rules={{
                          maxLength: {
                            value: SCHEMA_LIMITS.VARIANT_LABEL_MAX,
                            message: "Variant label is too long.",
                          },
                        }}
                      />
                    </div>

                    {/* Price */}
                    <div className="flex gap-3 col-span-2">
                      <CustomInputField
                        control={control}
                        label="Price"
                        name={`variants.${index}.price`}
                        placeholder="Price ₹"
                        inputType="number"
                      />
                      <CustomInputField
                        control={control}
                        label="MRP"
                        name={`variants.${index}.mrp`}
                        placeholder="MRP (opt.)"
                        inputType="number"
                      />
                    </div>

                    {/* Desktop actions */}
                    <div className="hidden items-center gap-1 pt-0.5 sm:flex">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSkuRows((previous) => ({
                            ...previous,
                            [index]: !previous[index],
                          }))
                        }
                        aria-label={`Toggle SKU for variant ${index + 1}`}
                        className={`flex size-8 items-center justify-center rounded-lg text-xs transition ${
                          skuOpen
                            ? "bg-rose-light text-text-primary"
                            : "text-text-muted hover:bg-rose-light hover:text-text-primary"
                        }`}
                      >
                        <i className="ph ph-hash text-sm" />
                      </button>

                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        aria-label={`Remove variant ${currentVariant.label || index + 1}`}
                        className="flex size-8 items-center justify-center rounded-lg text-text-muted transition hover:bg-unavailable/10 hover:text-unavailable"
                      >
                        <i className="ph ph-trash text-sm" />
                      </button>
                    </div>
                  </div>

                  {/* Mobile actions */}
                  <div className="mt-1.5 flex items-center justify-between gap-2 sm:hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSkuRows((previous) => ({
                          ...previous,
                          [index]: !previous[index],
                        }))
                      }
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-text-muted hover:bg-rose-light hover:text-text-primary"
                    >
                      <i className="ph ph-hash text-sm" />
                      {skuOpen ? "Hide SKU" : "Add SKU"}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeVariant(index)}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-unavailable hover:bg-unavailable/10"
                    >
                      <i className="ph ph-trash text-sm" />
                      Remove
                    </button>
                  </div>

                  {/* Availability and SKU */}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-rose-border/70 pt-2">
                    <div className="flex items-center gap-1.5">
                      <Controller
                        control={control}
                        name={`variants.${index}.isAvailable`}
                        render={({ field }) => (
                          <SwitchRow
                            checked={Boolean(field.value)}
                            onChange={field.onChange}
                            ariaLabel={`Variant ${currentVariant.label || index + 1} available`}
                          />
                        )}
                      />

                      <span className="text-xs text-text-muted">
                        {currentVariant.isAvailable
                          ? "In stock"
                          : "Unavailable"}
                      </span>
                    </div>

                    {skuOpen && (
                      <CustomInputField
                        control={control}
                        name={`variants.${index}.sku`}
                        placeholder="SKU code (optional)"
                        rules={{
                          maxLength: {
                            value: SCHEMA_LIMITS.SKU_MAX,
                            message: "SKU code is too long.",
                          },
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-rose-border py-4 text-center text-xs text-text-muted">
            No variants added. Single price from Basic Info tab will apply.
          </p>
        )}
      </section>

      {/* Attributes */}
      <section className="border-t border-rose-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-text-primary">
              Extra details
            </h3>

            <p className="text-xs text-text-muted">
              Flexible specs like brand, fabric, or warranty (
              {attributes.length}/{SCHEMA_LIMITS.ATTRIBUTES_MAX})
            </p>
          </div>

          <button
            type="button"
            onClick={() => addAttribute()}
            disabled={attributes.length >= SCHEMA_LIMITS.ATTRIBUTES_MAX}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-rose-light px-3 text-xs font-semibold text-text-primary transition hover:bg-field/60 disabled:opacity-50 sm:min-h-9"
          >
            <i className="ph ph-plus text-sm" />
            Add detail
          </button>
        </div>

        {/* Attribute suggestions */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {meta.attributeSuggestions.map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              onClick={() => addAttribute(suggestion.label)}
              disabled={attributes.length >= SCHEMA_LIMITS.ATTRIBUTES_MAX}
              className="min-h-9 rounded-lg border border-rose-border bg-surface px-2.5 py-1 text-xs text-text-muted transition hover:border-focus hover:text-text-primary disabled:opacity-50 sm:min-h-0"
            >
              + {suggestion.label}
            </button>
          ))}
        </div>

        {errors.attributes?.message && (
          <p className="mt-2 text-xs text-unavailable">
            {errors.attributes.message}
          </p>
        )}

        {attributeFields.length > 0 && (
          <div className="mt-3 space-y-2">
            {attributeFields.map((attribute, index) => {
              const rowErrors = errors.attributes?.[index];

              return (
                <div
                  key={attribute.id}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-rose-border bg-rose-light/20 p-2.5 sm:grid-cols-[1fr_1.3fr_auto] sm:items-center sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
                >
                  {/* Attribute label */}
                  <div>
                    <CustomInputField
                      control={control}
                      name={`attributes.${index}.label`}
                      label="Label"
                      placeholder="Label (e.g. Brand, Fabric)"
                      rules={{
                        maxLength: {
                          value: SCHEMA_LIMITS.ATTR_LABEL_MAX,
                          message: "Label is too long.",
                        },
                      }}
                    />
                  </div>

                  {/* Attribute value and remove */}
                  <div className="flex items-center gap-2 sm:contents">
                    <div className="min-w-0 flex-1">
                      <CustomInputField
                        control={control}
                        name={`attributes.${index}.value`}
                        placeholder="Value"
                        label="Value"
                        rules={{
                          maxLength: {
                            value: SCHEMA_LIMITS.ATTR_VALUE_MAX,
                            message: "Value is too long.",
                          },
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeAttribute(index)}
                      aria-label={`Remove detail ${index + 1}`}
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl text-text-muted transition hover:bg-unavailable/10 hover:text-unavailable sm:size-8 sm:rounded-lg"
                    >
                      <i className="ph ph-trash text-base sm:text-sm" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default VariantsTab;
