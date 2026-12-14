import { useFieldArray, useForm } from "react-hook-form";
import CustomInputField from "@/components/common/custom-fields/CustomInputField";
import { QRSpinner } from "@/components/common/Loader";

const SUGGESTIONS = [
  "Food",
  "Drinks",
  "Snacks",
  "Products",
  "Services",
  "Offers",
];

const SetupSteps = ({
  step,
  setStep,
  shopName,
  form,
  onPublish,
  isPublishing = false,
}) => {
  const {
    control,
    watch,
    getValues,
    setValue,
    formState: { errors },
  } = form;

  const {
    fields: categoryFields,
    append: appendCategory,
    remove: removeCategory,
  } = useFieldArray({
    control,
    name: "categories",
  });

  const {
    fields: itemFields,
    append: appendItem,
    remove: removeItem,
  } = useFieldArray({
    control,
    name: "items",
  });

  const categories = watch("categories") || [];
  const items = watch("items") || [];

  const itemForm = useForm({
    defaultValues: {
      name: "",
      price: "",
      categoryName: "",
    },
  });

  const addCategory = (name) => {
    const normalizedName = name?.trim();

    if (!normalizedName) return false;

    const exists = categories.some(
      (category) =>
        category.name?.toLowerCase() === normalizedName.toLowerCase(),
    );

    if (exists) return false;

    appendCategory({ name: normalizedName });

    setValue("categoryName", "", {
      shouldValidate: true,
      shouldDirty: false,
    });

    return true;
  };

  const toggleCategory = (name) => {
    const index = categories.findIndex(
      (category) => category.name?.toLowerCase() === name.toLowerCase(),
    );

    if (index >= 0) {
      removeCategoryWithItems(index);
    } else {
      addCategory(name);
    }
  };

  const removeCategoryWithItems = (index) => {
    const categoryName = categories[index]?.name;

    if (!categoryName) return;

    const updatedItems = getValues("items") || [];

    updatedItems.forEach((item, itemIndex) => {
      if (item.categoryName?.toLowerCase() === categoryName.toLowerCase()) {
        removeItem(itemIndex);
      }
    });

    removeCategory(index);

    if (
      itemForm.getValues("categoryName")?.toLowerCase() ===
      categoryName.toLowerCase()
    ) {
      itemForm.setValue("categoryName", "");
    }
  };

  const isCategorySelected = (name) =>
    categories.some(
      (category) => category.name?.toLowerCase() === name.toLowerCase(),
    );

  const addItem = itemForm.handleSubmit((values) => {
    const name = values.name.trim();
    const categoryName = values.categoryName.trim();

    const exists = items.some(
      (item) => item.name?.toLowerCase() === name.toLowerCase(),
    );

    if (exists) {
      itemForm.setError("name", {
        type: "manual",
        message: "This item is already added.",
      });
      return;
    }

    appendItem({
      name,
      price: Number(values.price),
      categoryName,
    });

    itemForm.reset();
  });

  const goNext = () => {
    if (step === 0 && !categories.length) return;
    if (step === 1 && !items.length) return;

    setStep((current) => current + 1);
  };

  const goBack = () => {
    if (isPublishing) return;

    setStep((current) => Math.max(0, current - 1));
  };

  return (
    <div className="w-full">
      {step === 0 && (
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-light text-primary">
              <i className="ph ph-tag" />
            </div>

            <h2 className="text-xl font-semibold text-text-primary">
              What do you offer?
            </h2>

            <p className="mt-1 text-sm text-text-muted">
              Choose categories that describe your business. You can change them
              anytime.
            </p>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium text-text-primary">
              Popular categories
            </p>

            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((category) => {
                const selected = isCategorySelected(category);

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategory(category)}
                    className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition ${
                      selected
                        ? "border-primary bg-primary text-text-white"
                        : "border-rose-border bg-surface text-text-primary hover:border-primary"
                    }`}
                  >
                    {selected && <i className="ph ph-check" />}
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium text-text-primary">
              Add your own category
            </p>

            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <CustomInputField
                  control={control}
                  name="categoryName"
                  placeholder="e.g. Handmade Gifts"
                  rules={{
                    validate: (value) => {
                      if (!value?.trim()) return true;

                      return (
                        !categories.some(
                          (category) =>
                            category.name?.toLowerCase() ===
                            value.trim().toLowerCase(),
                        ) || "Category already added."
                      );
                    },
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  const name = getValues("categoryName");

                  if (!name?.trim()) return;

                  addCategory(name);
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-text-white transition hover:opacity-90"
                aria-label="Add category"
              >
                <i className="ph ph-plus" />
              </button>
            </div>

            {errors.categoryName && (
              <p className="mt-1 text-xs text-unavailable">
                {errors.categoryName.message}
              </p>
            )}
          </div>

          {categoryFields.length > 0 ? (
            <div>
              <p className="mb-3 text-sm font-medium text-text-primary">
                Selected categories ({categoryFields.length})
              </p>

              <div className="flex flex-wrap gap-2">
                {categoryFields.map((category, index) => (
                  <span
                    key={category.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-rose-border bg-rose-light px-3 py-2 text-sm text-text-primary"
                  >
                    {categories[index]?.name}

                    <button
                      type="button"
                      onClick={() => removeCategoryWithItems(index)}
                      className="text-text-muted transition hover:text-unavailable"
                      aria-label={`Remove ${categories[index]?.name}`}
                    >
                      <i className="ph ph-x" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-text-muted">
              Select at least one category to continue.
            </p>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-light text-primary">
              <i className="ph ph-package" />
            </div>

            <h2 className="text-xl font-semibold text-text-primary">
              Add your first items
            </h2>

            <p className="mt-1 text-sm text-text-muted">
              Add a few products or services to get your storefront started.
            </p>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              addItem();
            }}
            className="space-y-4 rounded-2xl border border-rose-border bg-rose-light/50 p-4"
          >
            <CustomInputField
              control={itemForm.control}
              name="name"
              label="Item name"
              placeholder="e.g. Special Burger"
              rules={{
                required: "Item name is required.",
                validate: (value) =>
                  Boolean(value?.trim()) || "Enter a valid item name.",
              }}
            />

            <div>
              <label
                htmlFor="item-category"
                className="mb-1.5 block text-sm font-medium text-text-primary"
              >
                Category
              </label>

              <select
                id="item-category"
                {...itemForm.register("categoryName")}
                className="h-11 w-full rounded-xl border border-field bg-surface px-3 text-sm text-text-primary outline-none transition focus:border-focus"
              >
                <option value="">Select category</option>

                {categories.map((category, index) => (
                  <option key={category.id || index} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>

              {itemForm.formState.errors.categoryName && (
                <p className="mt-1 text-xs text-unavailable">
                  {itemForm.formState.errors.categoryName.message}
                </p>
              )}
            </div>

            <CustomInputField
              control={itemForm.control}
              name="price"
              label="Price (₹)"
              placeholder="e.g. 199"
              rules={{
                required: "Price is required.",
                validate: (value) => {
                  const price = Number(value);

                  return (
                    (value !== "" &&
                      Number.isFinite(price) &&
                      price >= 0 &&
                      price <= 10_000_000) ||
                    "Enter a valid price."
                  );
                },
              }}
            />

            <button
              type="submit"
              disabled={!categories.length}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <i className="ph ph-plus" />
              Add item
            </button>
          </form>

          {itemFields.length > 0 ? (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-text-primary">
                  Added items
                </p>

                <span className="rounded-full bg-rose-light px-3 py-1 text-xs font-medium text-primary">
                  {itemFields.length} items
                </span>
              </div>

              <div className="space-y-2">
                {itemFields.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-rose-border bg-surface p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text-primary">
                        {items[index]?.name}
                      </p>

                      <p className="mt-1 text-xs text-text-muted">
                        {items[index]?.categoryName}
                      </p>

                      <p className="mt-1 text-sm text-text-primary">
                        ₹
                        {Number(items[index]?.price || 0).toLocaleString(
                          "en-IN",
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-muted transition hover:bg-rose-light hover:text-unavailable"
                      aria-label={`Remove ${items[index]?.name}`}
                    >
                      <i className="ph ph-x" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-text-muted">
              Add at least one item to continue.
            </p>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-light text-primary">
              <i className="ph ph-sparkle" />
            </div>

            <h2 className="text-xl font-semibold text-text-primary">
              Your store is almost ready!
            </h2>

            <p className="mt-1 text-sm text-text-muted">
              Here's a quick look at your business setup.
            </p>
          </div>

          {/* STORE PREVIEW */}

          <div className="overflow-hidden rounded-2xl border border-rose-border bg-surface">
            <div className="bg-primary px-5 py-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-text-white">
                <i className="ph ph-storefront" />
              </div>

              <p className="text-lg font-semibold text-text-white">
                {shopName || "Your Store"}
              </p>

              <p className="mt-1 text-sm text-text-white/70">
                Your digital storefront
              </p>
            </div>

            <div className="space-y-4 p-5">
              {/* CATEGORIES */}

              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted">
                  Categories
                </p>

                <div className="flex flex-wrap gap-2">
                  {categories.map((category, index) => (
                    <span
                      key={category.id || index}
                      className="rounded-full bg-rose-light px-3 py-1.5 text-xs font-medium text-primary"
                    >
                      {category.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-rose-border pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
                    Items
                  </p>

                  <span className="text-xs text-text-muted">
                    {items.length} items
                  </span>
                </div>

                <div className="space-y-3">
                  {items.map((item, index) => (
                    <div
                      key={itemFields[index]?.id || index}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs text-text-muted">
                          {item.categoryName}
                        </p>
                      </div>

                      <p className="shrink-0 text-sm font-semibold text-primary">
                        ₹{Number(item.price || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-rose-light p-4">
            <i className="ph ph-sparkle text-primary" />

            <p className="text-sm leading-relaxed text-text-muted">
              You can add photos, descriptions, and more details anytime from
              your dashboard.
            </p>
          </div>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between gap-3 border-t border-rose-border pt-5">
        <button
          type="button"
          onClick={goBack}
          disabled={step === 0 || isPublishing}
          className="flex items-center gap-2 rounded-xl border border-rose-border px-4 py-3 text-sm font-medium text-text-primary transition hover:bg-rose-light disabled:invisible"
        >
          <i className="ph ph-arrow-left" />
          Back
        </button>

        {step < 2 ? (
          <button
            type="button"
            onClick={goNext}
            disabled={
              (step === 0 && categories.length === 0) ||
              (step === 1 && items.length === 0)
            }
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue
            <i className="ph ph-arrow-right" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onPublish}
            disabled={isPublishing}
            className="flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <i className="ph ph-sparkle" />
            {isPublishing ? (
              <QRSpinner size={20} tone="light" label={"Publishing..."} />
            ) : (
              "Publish store"
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default SetupSteps;
