import { Controller } from "react-hook-form";

import CustomInputField from "@/components/common/custom-fields/CustomInputField";
import CustomTextAreaField from "@/components/common/custom-fields/CustomTextAreaField";
import ImageUploader from "@/components/common/ImageUploader";

import { SCHEMA_LIMITS, getDiscountPercent } from "@/utils/item.utils";

import FoodIndicator from "../components/FoodIndicator";

const PRICE_TYPE_OPTIONS = [
  { value: "fixed", label: "Fixed" },
  { value: "starting_from", label: "Starting from" },
  { value: "on_request", label: "On request" },
];

const FOOD_TYPE_OPTIONS = [
  { value: "veg", label: "Veg" },
  { value: "non-veg", label: "Non-veg" },
  { value: "egg", label: "Egg" },
];

const inputBase =
  "w-full rounded-xl border border-field bg-surface px-3 py-2.5 text-base text-text-primary placeholder:text-text-muted/70 transition-colors focus:border-focus focus:outline-none disabled:opacity-60 sm:py-2 sm:text-sm";

const BasicInfoTab = ({
  control,
  values,
  errors,
  meta,
  categoryOptions,
  onGoToVariants,
}) => {
  const images = values.images || [];
  const variants = values.variants || [];

  const inlineDiscount = getDiscountPercent(values.price, values.mrp);

  return (
    <div className="space-y-4">
      {/* Images */}
      <section>
        <label className="mb-1.5 block text-xs font-medium text-text-muted">
          Photos ({images.length}/{SCHEMA_LIMITS.IMAGES_MAX})
        </label>

        <Controller
          control={control}
          name="images"
          render={({ field }) => (
            <ImageUploader
              value={field.value || []}
              onChange={field.onChange}
              max={SCHEMA_LIMITS.IMAGES_MAX}
            />
          )}
        />

        {errors.images?.message && (
          <p className="mt-1 text-xs text-unavailable">
            {errors.images.message}
          </p>
        )}
      </section>

      {/* Name and category */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr]">
        <div>
          <CustomInputField
            control={control}
            name="name"
            label="Item name"
            placeholder={meta.namePlaceholder}
            rules={{
              required: "Item name is required.",
              validate: (value) => {
                const length = value?.trim().length || 0;

                return (
                  (length >= SCHEMA_LIMITS.NAME_MIN &&
                    length <= SCHEMA_LIMITS.NAME_MAX) ||
                  `Name must be ${SCHEMA_LIMITS.NAME_MIN} to ${SCHEMA_LIMITS.NAME_MAX} characters.`
                );
              },
            }}
            maxLength={SCHEMA_LIMITS.NAME_MAX}
          />

          <p className="mt-1 text-right font-mono text-[11px] text-text-muted">
            {values.name?.length || 0}/{SCHEMA_LIMITS.NAME_MAX}
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-text-primary">
            Category
          </label>

          <Controller
            name="categoryId"
            control={control}
            render={({ field }) => (
              <select
                {...field}
                value={field.value || ""}
                className={`${inputBase} cursor-pointer`}
              >
                <option value="">Uncategorized</option>

                {categoryOptions.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            )}
          />

          {errors.categoryId?.message && (
            <p className="mt-1 text-xs text-unavailable">
              {errors.categoryId.message}
            </p>
          )}
        </div>
      </section>

      {/* Food type */}
      {meta.isFood && (
        <section>
          <span className="mb-1.5 block text-xs font-medium text-text-primary">
            Dietary type
          </span>

          <Controller
            name="foodType"
            control={control}
            render={({ field }) => (
              <div
                role="radiogroup"
                className="inline-flex w-full gap-1 rounded-xl border border-rose-border bg-rose-light/50 p-1 sm:w-auto"
              >
                {FOOD_TYPE_OPTIONS.map((option) => {
                  const active = field.value === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => field.onChange(option.value)}
                      className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-medium transition sm:min-h-9 sm:flex-none ${
                        active
                          ? "bg-surface text-text-primary shadow-sm"
                          : "text-text-muted hover:text-text-primary"
                      }`}
                    >
                      <FoodIndicator type={option.value} />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            )}
          />
        </section>
      )}

      {/* Pricing */}
      <section className="space-y-2.5 border-t border-rose-border pt-3.5">
        <span className="text-xs font-medium text-text-primary">Pricing</span>

        <Controller
          name="priceType"
          control={control}
          render={({ field }) => (
            <div
              role="radiogroup"
              className="inline-flex w-full gap-0.5 rounded-xl border border-rose-border bg-rose-light/50 p-1 sm:w-auto sm:p-0.5"
            >
              {PRICE_TYPE_OPTIONS.map((option) => {
                const active = field.value === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => field.onChange(option.value)}
                    className={`min-h-10 flex-1 whitespace-nowrap rounded-[10px] px-2.5 text-xs font-medium transition sm:min-h-8 sm:flex-none ${
                      active
                        ? "bg-surface text-text-primary shadow-sm"
                        : "text-text-muted hover:text-text-primary"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          )}
        />

        {values.priceType === "on_request" ? (
          <p className="rounded-xl bg-rose-light/45 px-3 py-2.5 text-xs text-text-muted">
            Customers will see{" "}
            <strong className="text-text-primary">Price on request</strong>{" "}
            instead of an amount.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <CustomInputField
              control={control}
              name="price"
              label={variants.length > 0 ? "Base price (opt.)" : "Price (₹)"}
              placeholder={variants.length ? "Uses variants" : "0"}
              type="number"
              rules={{
                validate: (value) => {
                  if (variants.length > 0 && !value) return true;

                  if (!value) return "Price is required.";

                  if (Number(value) < 0) {
                    return "Price cannot be negative.";
                  }

                  if (Number(value) > SCHEMA_LIMITS.PRICE_MAX) {
                    return "Price is too high.";
                  }

                  return true;
                },
              }}
            />

            <div>
              <CustomInputField
                control={control}
                name="mrp"
                label="MRP (₹)"
                placeholder="Optional"
                type="number"
                rules={{
                  validate: (value) =>
                    !value ||
                    (Number(value) >= 0 &&
                      Number(value) <= SCHEMA_LIMITS.PRICE_MAX) ||
                    "Enter a valid MRP.",
                }}
              />

              {inlineDiscount > 0 && (
                <p className="mt-1 text-right text-[11px] font-semibold text-available">
                  {inlineDiscount}% off
                </p>
              )}
            </div>

            <div className="col-span-2 sm:col-span-1">
              <CustomInputField
                control={control}
                name="unit"
                label="Unit"
                placeholder={meta.units[0] || "piece"}
                maxLength={SCHEMA_LIMITS.UNIT_MAX}
              />
            </div>
          </div>
        )}

        {variants.length > 0 && values.priceType !== "on_request" && (
          <p className="text-xs text-text-muted">
            This item has {variants.length} variant
            {variants.length === 1 ? "" : "s"} —{" "}
            <button
              type="button"
              onClick={onGoToVariants}
              className="font-medium text-link hover:underline"
            >
              edit variant prices
            </button>
            .
          </p>
        )}
      </section>

      {/* Description */}
      <section>
        <CustomTextAreaField
          control={control}
          name="description"
          label="Short description"
          placeholder={meta.descriptionPlaceholder}
          rows={2}
          maxLength={SCHEMA_LIMITS.DESCRIPTION_MAX}
        />

        <p className="mt-1 text-right font-mono text-[11px] text-text-muted">
          {values.description?.length || 0}/{SCHEMA_LIMITS.DESCRIPTION_MAX}
        </p>
      </section>
    </div>
  );
};

export default BasicInfoTab;
