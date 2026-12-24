import { Controller } from "react-hook-form";

import CustomInputField from "@/components/common/custom-fields/CustomInputField";

import { LOW_STOCK_THRESHOLD, SCHEMA_LIMITS } from "@/utils/item.utils";

import SwitchRow from "../components/SwitchRow";

const StockVisibilityTab = ({
  control,
  values,
  errors,
  tags,
  tagDraft,
  setTagDraft,
  onUpdateValue,
}) => {
  const stock = values.stock || {
    track: false,
    quantity: "",
  };

  const isLowStock =
    stock.track &&
    String(stock.quantity).trim() !== "" &&
    Number(stock.quantity) <= LOW_STOCK_THRESHOLD;

  const commitTag = (raw) => {
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/^#+/, "")
      .slice(0, SCHEMA_LIMITS.TAG_MAX);

    if (!cleaned) return;

    if (tags.includes(cleaned)) {
      setTagDraft("");
      return;
    }

    if (tags.length >= SCHEMA_LIMITS.TAGS_MAX) return;

    onUpdateValue("tags", [...tags, cleaned]);
    setTagDraft("");
  };

  const removeTag = (tag) => {
    onUpdateValue(
      "tags",
      tags.filter((currentTag) => currentTag !== tag),
    );
  };

  const handleTagChange = (event) => {
    const value = event.target.value;

    if (value.includes(",")) {
      const parts = value.split(",");

      parts.slice(0, -1).forEach(commitTag);
      setTagDraft(parts[parts.length - 1]);
      return;
    }

    setTagDraft(value);
  };

  const handleTagKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitTag(tagDraft);
      return;
    }

    if (event.key === "Backspace" && !tagDraft && tags.length) {
      removeTag(tags[tags.length - 1]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Visibility */}
      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Controller
          control={control}
          name="isAvailable"
          render={({ field }) => (
            <SwitchRow
              id="item-available"
              label="Available"
              hint={
                field.value ? "Visible to customers" : "Hidden from catalog"
              }
              checked={Boolean(field.value)}
              onChange={field.onChange}
              compact
            />
          )}
        />

        <Controller
          control={control}
          name="isFeatured"
          render={({ field }) => (
            <SwitchRow
              id="item-featured"
              label="Featured"
              hint="Highlight at top of list"
              checked={Boolean(field.value)}
              onChange={field.onChange}
              compact
            />
          )}
        />
      </section>

      {/* Stock */}
      <section className="space-y-3 rounded-xl border border-rose-border bg-rose-light/30 p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-text-primary">
              Track stock quantity
            </h3>

            <p className="text-xs text-text-muted">
              Turn on for limited retail/kirana stock. Leave off for
              made-to-order food.
            </p>
          </div>

          <Controller
            control={control}
            name="stock.track"
            render={({ field }) => (
              <SwitchRow
                id="stock-track-switch"
                checked={Boolean(field.value)}
                onChange={field.onChange}
                ariaLabel="Track stock quantity"
              />
            )}
          />
        </div>

        {stock.track && (
          <div className="flex flex-wrap items-end gap-3 border-t border-rose-border pt-3">
            <div className="w-40">
              <CustomInputField
                control={control}
                name="stock.quantity"
                label="Quantity available"
                type="number"
                rules={{
                  validate: (value) =>
                    value === "" ||
                    (Number(value) >= 0 && Number.isInteger(Number(value))) ||
                    "Enter a valid quantity.",
                }}
              />
            </div>

            {errors.stock?.quantity?.message ? (
              <p className="pb-2 text-xs text-unavailable">
                {errors.stock.quantity.message}
              </p>
            ) : isLowStock ? (
              <p className="pb-2 text-xs font-medium text-unavailable">
                {Number(stock.quantity) === 0
                  ? "Shows as Out of stock"
                  : `Low stock alert (≤ ${LOW_STOCK_THRESHOLD})`}
              </p>
            ) : (
              <p className="pb-2 text-xs text-text-muted">
                In stock for customers
              </p>
            )}
          </div>
        )}
      </section>

      {/* Search tags */}
      <section>
        <label className="mb-1 flex items-center justify-between text-xs font-medium text-text-primary">
          <span>Search tags</span>

          <span className="font-mono text-[11px] font-normal tabular-nums text-text-muted">
            {tags.length}/{SCHEMA_LIMITS.TAGS_MAX}
          </span>
        </label>

        <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-field bg-surface px-2.5 py-1.5 focus-within:border-focus">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-light px-2 py-1 text-xs font-medium text-text-primary"
            >
              {tag}

              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remove tag ${tag}`}
                className="flex size-4 items-center justify-center rounded text-text-muted hover:text-unavailable"
              >
                <i className="ph ph-x text-xs" />
              </button>
            </span>
          ))}

          {tags.length < SCHEMA_LIMITS.TAGS_MAX && (
            <input
              type="text"
              value={tagDraft}
              maxLength={SCHEMA_LIMITS.TAG_MAX}
              onChange={handleTagChange}
              onKeyDown={handleTagKeyDown}
              onBlur={() => {
                if (tagDraft.trim()) commitTag(tagDraft);
              }}
              placeholder={
                tags.length
                  ? "Add tag..."
                  : "Type and press Enter (e.g. spicy, bestseller)"
              }
              className="min-w-35 flex-1 bg-transparent py-1 text-base text-text-primary placeholder:text-text-muted/70 focus:outline-none sm:text-sm"
            />
          )}
        </div>

        {errors.tags?.message && (
          <p className="mt-1 text-xs text-unavailable">{errors.tags.message}</p>
        )}

        <p className="mt-1 text-xs text-text-muted">
          Helps customers find this item in search.
        </p>
      </section>

      {/* Display order */}
      <section className="max-w-50">
        <CustomInputField
          control={control}
          name="order"
          label="Display order"
          type="number"
          placeholder="0"
          rules={{
            validate: (value) =>
              value === "" ||
              (Number(value) >= 0 && Number.isInteger(Number(value))) ||
              "Enter a valid display order.",
          }}
        />

        <p className="mt-1 text-xs text-text-muted">
          Smaller numbers appear first.
        </p>
      </section>
    </div>
  );
};

export default StockVisibilityTab;
