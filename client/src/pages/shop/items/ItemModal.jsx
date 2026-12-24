import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import toasty from "@/utils/toasty.utils";
import { QRSpinner } from "@/components/common/Loader";

import {
  SHOP_TYPE_META,
  createEmptyFormValues,
  formValuesToItemPayload,
  itemToFormValues,
  validateItemForm,
} from "@/utils/item.utils";

import axios from "@/services/api/axios";
import BasicInfoTab from "./tabs/BasicInfoTab";
import VariantsTab from "./tabs/VariantsTab";
import StockVisibilityTab from "./tabs/StockTab";

const TAB_ORDER = ["basics", "options", "more"];

const TABS = [
  { id: "basics", label: "Basic info" },
  { id: "options", label: "Variants & details" },
  { id: "more", label: "Stock & tags" },
];

const ItemModal = ({
  isOpen,
  mode,
  item,
  categories = [],
  shopType,
  triggerRef,
  onClose,
  onSave,
  deleteLoading,
  onDelete,
}) => {
  const isEdit = mode === "edit";

  const modalRef = useRef(null);
  const firstInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState("basics");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [expandedSkuRows, setExpandedSkuRows] = useState({});
  const [keepOpen, setKeepOpen] = useState(false);

  const meta = SHOP_TYPE_META[shopType] || SHOP_TYPE_META.OTHER;

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    defaultValues: createEmptyFormValues(shopType),
    mode: "onChange",
    reValidateMode: "onChange",
  });

  const {
    fields: variantFields,
    append: appendVariant,
    remove: removeVariant,
  } = useFieldArray({
    control,
    name: "variants",
  });

  const {
    fields: attributeFields,
    append: appendAttribute,
    remove: removeAttribute,
  } = useFieldArray({
    control,
    name: "attributes",
  });

  const values = useWatch({ control }) || createEmptyFormValues(shopType);

  const variants = values.variants || [];
  const attributes = values.attributes || [];
  const tags = values.tags || [];

  const categoryOptions = useMemo(
    () =>
      categories.map((category) => ({
        value: category._id || category.id,
        label: category.name,
      })),
    [categories],
  );

  const updateValue = useCallback(
    (name, value) => {
      setValue(name, value, {
        shouldDirty: true,
        shouldValidate: true,
      });

      setConfirmDiscard(false);
    },
    [setValue],
  );

  const resetForm = useCallback(() => {
    const defaultValues = isEdit
      ? itemToFormValues(item, shopType)
      : createEmptyFormValues(shopType);

    reset(defaultValues);
    setActiveTab("basics");
    setTagDraft("");
    setExpandedSkuRows({});
    setConfirmDiscard(false);
  }, [isEdit, item, shopType, reset]);

  // Initialize form whenever modal opens or item changes.
  useEffect(() => {
    if (!isOpen) return;

    resetForm();

    const timer = setTimeout(() => {
      firstInputRef.current?.focus();
    }, 100);

    return () => clearTimeout(timer);
  }, [isOpen, resetForm]);

  // Lock background scrolling while modal is open.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Escape key and focus trap.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = modalRef.current?.querySelectorAll(
        [
          "button:not([disabled])",
          "input:not([disabled])",
          "select:not([disabled])",
          "textarea:not([disabled])",
          '[tabindex]:not([tabindex="-1"])',
        ].join(","),
      );

      if (!focusableElements?.length) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  });

  const handleClose = useCallback(() => {
    if (isSubmitting) return;

    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }

    onClose?.();
    triggerRef?.current?.focus();
  }, [isDirty, isSubmitting, onClose, triggerRef]);

  const discardChanges = () => {
    setConfirmDiscard(false);
    onClose?.();
    triggerRef?.current?.focus();
  };

  const goToTab = (tab) => {
    setActiveTab(tab);
    setConfirmDiscard(false);
  };

  const getTabForError = (formErrors) => {
    if (
      formErrors.name ||
      formErrors.categoryId ||
      formErrors.foodType ||
      formErrors.priceType ||
      formErrors.price ||
      formErrors.mrp ||
      formErrors.unit ||
      formErrors.description ||
      formErrors.images
    ) {
      return "basics";
    }

    if (formErrors.variants || formErrors.attributes) {
      return "options";
    }

    if (
      formErrors.tags ||
      formErrors.stock ||
      formErrors.order ||
      formErrors.isAvailable ||
      formErrors.isFeatured
    ) {
      return "more";
    }

    return "basics";
  };

  const onInvalid = (formErrors) => {
    const targetTab = getTabForError(formErrors);

    setActiveTab(targetTab);

    const firstError = Object.keys(formErrors)[0];

    if (firstError) {
      setTimeout(() => {
        const element = modalRef.current?.querySelector(
          `[name="${firstError}"]`,
        );

        element?.focus();
      }, 100);
    }
  };

  useEffect(() => {
    if (!Object.keys(errors).length) return;

    clearErrors();
  }, [values]);

  const onValid = async (formValues) => {
    const validationErrors = validateItemForm(formValues);

    if (validationErrors && Object.keys(validationErrors).length) {
      const firstError = Object.keys(validationErrors)[0];

      Object.entries(validationErrors).forEach(([field, message]) => {
        if (field === "variantRows") {
          Object.entries(message).forEach(([index, rowErrors]) => {
            Object.entries(rowErrors).forEach(([key, errorMessage]) => {
              setError(`variants.${index}.${key}`, {
                type: "manual",
                message: errorMessage,
              });
            });
          });

          return;
        }

        if (field === "attributeRows") {
          Object.entries(message).forEach(([index, rowErrors]) => {
            Object.entries(rowErrors).forEach(([key, errorMessage]) => {
              setError(`attributes.${index}.${key}`, {
                type: "manual",
                message: errorMessage,
              });
            });
          });

          return;
        }

        setError(field, {
          type: "manual",
          message,
        });
      });

      setActiveTab(
        [
          "name",
          "categoryId",
          "foodType",
          "priceType",
          "price",
          "mrp",
          "unit",
          "description",
          "images",
        ].includes(firstError)
          ? "basics"
          : ["variants", "attributes"].includes(firstError)
            ? "options"
            : "more",
      );

      return;
    }

    clearErrors();

    const payload = formValuesToItemPayload(formValues, item);

    const formData = new FormData();

    formData.append(
      "payload",
      JSON.stringify({
        ...payload,
        images: payload.images
          .filter((image) => !image.file)
          .map(({ url, publicId }) => ({ url, publicId })),
      }),
    );

    payload.images.forEach((image) => {
      if (image.file) {
        formData.append("images", image.file);
      }
    });

    try {
      const response = isEdit
        ? await axios.put(`/shop/items/${item._id}`, formData)
        : await axios.post("/shop/items", formData);

      const savedItem =
        response.data?.data?.item ||
        response.data?.data ||
        response.data?.item ||
        payload;

      // Parent can update its list or invalidate the query.
      await onSave?.(savedItem, {
        keepOpen: !isEdit && keepOpen,
      });

      if (!isEdit && keepOpen) {
        const nextValues = createEmptyFormValues(shopType);

        nextValues.categoryId = formValues.categoryId;
        nextValues.unit = formValues.unit;

        reset(nextValues);
        setActiveTab("basics");
        setTagDraft("");
        setExpandedSkuRows({});
        setKeepOpen(false);

        setTimeout(() => {
          firstInputRef.current?.focus();
        }, 100);

        return;
      }

      onClose?.();
      triggerRef?.current?.focus();
    } catch (error) {
      toasty.error(error.response?.data?.message || "Something went wrong.");
    }
  };

  const tabErrors = {
    basics: Boolean(
      errors.name ||
      errors.categoryId ||
      errors.foodType ||
      errors.priceType ||
      errors.price ||
      errors.mrp ||
      errors.unit ||
      errors.description ||
      errors.images,
    ),

    options: Boolean(errors.variants || errors.attributes),

    more: Boolean(
      errors.tags ||
      errors.stock ||
      errors.order ||
      errors.isAvailable ||
      errors.isFeatured,
    ),
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <section
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-modal-title"
        className=" flex h-[95dvh] max-h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-rose-border bg-surface shadow-xl sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl"
      >
        {/* Header */}
        <header className="flex items-center justify-between border-b border-rose-border px-4 py-4 sm:px-6">
          <div>
            <h2
              id="item-modal-title"
              className="text-lg font-semibold text-text-primary"
            >
              {isEdit ? "Edit item" : "Add new item"}
            </h2>

            <p className="mt-1 text-xs text-text-muted">
              Add product information, pricing and availability.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-2 text-text-muted transition hover:bg-background hover:text-text-primary"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </header>

        {/* Tabs */}
        <nav
          aria-label="Item form sections"
          className="flex gap-1 overflow-x-auto border-b border-rose-border px-4 sm:px-6"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => goToTab(tab.id)}
                className={[
                  "relative shrink-0 px-3 py-3 text-sm font-medium transition",
                  isActive
                    ? "text-primary"
                    : "text-text-muted hover:text-text-primary",
                ].join(" ")}
              >
                <span className="flex items-center gap-2">
                  {tab.label}

                  {tabErrors[tab.id] && (
                    <span
                      aria-label="Contains errors"
                      className="h-2 w-2 rounded-full bg-unavailable"
                    />
                  )}
                </span>

                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Form */}
        <form
          onSubmit={handleSubmit(onValid, onInvalid)}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {activeTab === "basics" && (
              <BasicInfoTab
                control={control}
                register={register}
                values={values}
                errors={errors}
                meta={meta}
                categoryOptions={categoryOptions}
                firstInputRef={firstInputRef}
                onGoToVariants={() => goToTab("options")}
                onUpdateValue={updateValue}
              />
            )}

            {activeTab === "options" && (
              <VariantsTab
                control={control}
                register={register}
                errors={errors}
                meta={meta}
                variants={variants}
                attributes={attributes}
                variantFields={variantFields}
                attributeFields={attributeFields}
                appendVariant={appendVariant}
                removeVariant={removeVariant}
                appendAttribute={appendAttribute}
                removeAttribute={removeAttribute}
                expandedSkuRows={expandedSkuRows}
                setExpandedSkuRows={setExpandedSkuRows}
              />
            )}

            {activeTab === "more" && (
              <StockVisibilityTab
                control={control}
                register={register}
                values={values}
                errors={errors}
                tags={tags}
                tagDraft={tagDraft}
                setTagDraft={setTagDraft}
                onUpdateValue={updateValue}
              />
            )}
          </div>

          {/* Discard confirmation */}
          {confirmDiscard && (
            <div className="border-t border-rose-border bg-rose-light px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    Discard unsaved changes?
                  </p>

                  <p className="text-xs text-text-muted">
                    Your changes will be lost.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="rounded-lg border border-field px-3 py-2 text-sm font-medium text-text-primary"
                  >
                    Keep editing
                  </button>

                  <button
                    type="button"
                    onClick={discardChanges}
                    className="rounded-lg bg-unavailable px-3 py-2 text-sm font-medium text-white"
                  >
                    Discard
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-border bg-surface px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2">
              {isEdit && (
                <button
                  type="button"
                  onClick={() => onDelete?.(item._id)}
                  disabled={isSubmitting}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-unavailable transition hover:bg-unavailable/10 disabled:opacity-50"
                >
                  {deleteLoading ? (
                    <QRSpinner size={20} tone="light" label={"Deleting..."} />
                  ) : (
                    "Delete"
                  )}
                </button>
              )}

              {!isEdit && (
                <label className="flex cursor-pointer items-center gap-2 text-sm text-text-muted">
                  <input
                    type="checkbox"
                    checked={keepOpen}
                    onChange={(event) => setKeepOpen(event.target.checked)}
                    className="accent-primary"
                  />
                  Add another
                </label>
              )}
            </div>

            <div className="ml-auto flex items-center gap-2">
              {activeTab !== "basics" && (
                <button
                  type="button"
                  onClick={() => {
                    const currentIndex = TAB_ORDER.indexOf(activeTab);
                    setActiveTab(TAB_ORDER[currentIndex - 1]);
                  }}
                  className="rounded-lg border border-field px-4 py-2 text-sm font-medium text-text-primary transition hover:bg-background"
                >
                  Back
                </button>
              )}

              {activeTab !== "more" ? (
                <button
                  type="button"
                  onClick={() => {
                    const currentIndex = TAB_ORDER.indexOf(activeTab);
                    setActiveTab(TAB_ORDER[currentIndex + 1]);
                  }}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? "Saving..."
                    : isEdit
                      ? "Save changes"
                      : "Add item"}
                </button>
              )}
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
};

export default ItemModal;
