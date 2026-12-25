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
import { SECTION_FIELDS } from "../../../utils/item.utils";

/* -------------------------------------------------------------------------- */
/*                              Form Section                                  */
/* -------------------------------------------------------------------------- */

const FormSection = ({
  id,
  title,
  description,
  expanded,
  onToggle,
  hasError,
  children,
}) => {
  return (
    <section
      id={`item-section-${id}`}
      className="scroll-mt-4 overflow-hidden rounded-xl border border-rose-border bg-surface"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={`item-section-content-${id}`}
        className="flex min-h-16 w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-rose-light/20"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-text-primary">{title}</h3>

            {hasError && (
              <span
                aria-label="Contains errors"
                className="size-2 shrink-0 rounded-full bg-unavailable"
              />
            )}
          </div>

          <p className="mt-1 text-xs text-text-muted">{description}</p>
        </div>

        <i
          className={`ph ph-caret-${expanded ? "up" : "down"} text-text-muted shrink-0 text-lg transition-transform duration-200`}
        />
      </button>

      {expanded && (
        <div
          id={`item-section-content-${id}`}
          className="border-t border-rose-border p-3.5 sm:p-4"
        >
          {children}
        </div>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/*                                Item Modal                                   */
/* -------------------------------------------------------------------------- */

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

  const [expandedSections, setExpandedSections] = useState({
    basics: true,
    options: false,
    more: false,
  });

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
    formState: { errors, isDirty, isSubmitting, submitCount },
  } = useForm({
    defaultValues: createEmptyFormValues(shopType),
    mode: "onChange",
  });

  /* ----------------------------- Field Arrays ----------------------------- */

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

  /* ------------------------------- Form Data ------------------------------ */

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

  /* ----------------------------- Section State ---------------------------- */

  const toggleSection = useCallback((section) => {
    setExpandedSections((previous) => ({
      ...previous,
      [section]: !previous[section],
    }));
  }, []);

  const expandSection = useCallback((section) => {
    setExpandedSections((previous) => ({
      ...previous,
      [section]: true,
    }));

    setConfirmDiscard(false);
  }, []);

  const resetSections = useCallback(() => {
    setExpandedSections({
      basics: true,
      options: false,
      more: false,
    });
  }, []);

  const scrollToSection = useCallback((section) => {
    requestAnimationFrame(() => {
      document.getElementById(`item-section-${section}`)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, []);

  const goToSection = useCallback(
    (section) => {
      expandSection(section);
      scrollToSection(section);
    },
    [expandSection, scrollToSection],
  );

  /* ------------------------------ Form Helpers ---------------------------- */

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

    resetSections();

    setTagDraft("");
    setExpandedSkuRows({});
    setConfirmDiscard(false);
    setKeepOpen(false);
  }, [isEdit, item, shopType, reset, resetSections]);

  /* ---------------------------- Initialize Form --------------------------- */

  useEffect(() => {
    if (!isOpen) return;

    resetForm();

    const timer = setTimeout(() => {
      firstInputRef.current?.focus();
    }, 100);

    return () => clearTimeout(timer);
  }, [isOpen, resetForm]);

  /* ---------------------------- Body Scroll Lock -------------------------- */

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  /* ---------------------------- Close Handling ---------------------------- */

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

  /* --------------------------- Keyboard Handling -------------------------- */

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
  }, [isOpen, handleClose]);

  /* ---------------------------- Error Handling ---------------------------- */

  const getSectionForError = (formErrors) => {
    for (const [section, fields] of Object.entries(SECTION_FIELDS)) {
      if (fields.some((field) => formErrors[field])) {
        return section;
      }
    }
    return "basics";
  };

  const onInvalid = (formErrors) => {
    const targetSection = getSectionForError(formErrors);

    goToSection(targetSection);

    setTimeout(() => {
      const firstInvalid = modalRef.current?.querySelector(
        '[aria-invalid="true"]',
      );

      firstInvalid?.focus();
    }, 200);
  };

  /* ------------------------------- Save Item ------------------------------ */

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

        const fieldName = field === "stockQuantity" ? "stock.quantity" : field;

        setError(fieldName, {
          type: "manual",
          message,
        });
      });

      const targetSection = SECTION_FIELDS.basics.includes(firstError)
        ? "basics"
        : SECTION_FIELDS.options.includes(firstError)
          ? "options"
          : "more";

      goToSection(targetSection);

      setTimeout(() => {
        const firstInvalid = modalRef.current?.querySelector(
          '[aria-invalid="true"]',
        );

        firstInvalid?.focus();
      }, 200);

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
          .map(({ url, publicId }) => ({
            url,
            publicId,
          })),
      }),
    );

    payload.images.forEach((image) => {
      if (image.file) {
        formData.append("images", image.file);
      }
    });

    try {
      const response = isEdit
        ? await axios.put(`/shop/item/${item._id}`, formData)
        : await axios.post("/shop/items", formData);

      const savedItem = response.data?.item || payload;

      await onSave?.(savedItem, {
        keepOpen: !isEdit && keepOpen,
      });

      if (!isEdit && keepOpen) {
        const nextValues = createEmptyFormValues(shopType);

        nextValues.categoryId = formValues.categoryId;
        nextValues.unit = formValues.unit;

        reset(nextValues);

        resetSections();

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

  /* ------------------------------ Error States ---------------------------- */

  const sectionErrors = useMemo(() => {
    return {
      basics: SECTION_FIELDS.basics.some((field) => errors[field]),
      options: SECTION_FIELDS.options.some((field) => errors[field]),
      more: SECTION_FIELDS.more.some((field) => errors[field]),
    };
  }, [errors]);

  useEffect(() => {
    if (submitCount === 0) return;

    const validationErrors = validateItemForm(values);

    // Remove previous variant errors only.
    clearErrors("variants");

    // General variant error.
    if (validationErrors.variants) {
      setError("variants", {
        type: "manual",
        message: validationErrors.variants,
      });
    }

    // Individual variant errors.
    Object.entries(validationErrors.variantRows || {}).forEach(
      ([index, rowErrors]) => {
        Object.entries(rowErrors).forEach(([field, message]) => {
          setError(`variants.${index}.${field}`, {
            type: "manual",
            message,
          });
        });
      },
    );
  }, [values.variants, values, submitCount, clearErrors, setError]);

  if (!isOpen) return null;

  /* ------------------------------------------------------------------------ */
  /*                                  Render                                  */
  /* ------------------------------------------------------------------------ */

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 sm:p-4"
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
        className="
          flex h-[100dvh] max-h-[100dvh] w-full max-w-3xl
          flex-col overflow-hidden bg-surface shadow-xl
          sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl
          sm:border sm:border-rose-border
        "
      >
        {/* Header */}

        <header className="flex shrink-0 items-center justify-between border-b border-rose-border px-4 py-4 sm:px-6">
          <div>
            <h2
              id="item-modal-title"
              className="text-lg font-semibold text-text-primary"
            >
              {isEdit ? "Edit item" : "Add new item"}
            </h2>

            <p className="mt-1 text-xs text-text-muted">
              Add basic information and other details if needed.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg text-text-muted transition hover:bg-background hover:text-text-primary disabled:opacity-50"
          >
            <i className="ph ph-x text-lg" />
          </button>
        </header>

        {/* Form */}

        <form
          onSubmit={handleSubmit(onValid, onInvalid)}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          {/* Scrollable Sections */}

          <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-5">
            {/* Basic Information */}

            <FormSection
              id="basics"
              title="Basic information"
              description="Item name, category, photo and pricing"
              expanded={expandedSections.basics}
              onToggle={() => toggleSection("basics")}
              hasError={sectionErrors.basics}
            >
              <BasicInfoTab
                control={control}
                register={register}
                values={values}
                errors={errors}
                meta={meta}
                categoryOptions={categoryOptions}
                firstInputRef={firstInputRef}
                onGoToVariants={() => goToSection("options")}
                onUpdateValue={updateValue}
              />
            </FormSection>

            {/* Variants and Extra Details */}

            <FormSection
              id="options"
              title="Variants & extra details"
              description="Sizes, portions, SKU and additional specifications"
              expanded={expandedSections.options}
              onToggle={() => toggleSection("options")}
              hasError={sectionErrors.options}
            >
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
            </FormSection>

            {/* Stock and Other Settings */}

            <FormSection
              id="more"
              title="Stock & other settings"
              description="Availability, inventory, search tags and display order"
              expanded={expandedSections.more}
              onToggle={() => toggleSection("more")}
              hasError={sectionErrors.more}
            >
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
            </FormSection>
          </div>

          {/* Discard Confirmation */}

          {confirmDiscard && (
            <div className="shrink-0 border-t border-rose-border bg-rose-light px-4 py-3 sm:px-6">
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
                    className="min-h-10 rounded-lg border border-field px-3 text-sm font-medium text-text-primary"
                  >
                    Keep editing
                  </button>

                  <button
                    type="button"
                    onClick={discardChanges}
                    className="min-h-10 rounded-lg bg-unavailable px-3 text-sm font-medium text-white"
                  >
                    Discard
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Sticky Footer */}

          <footer
            className="
              sticky bottom-0 z-10 flex shrink-0 flex-col-reverse gap-3
              border-t border-rose-border bg-surface px-3 py-3
              pb-[max(12px,env(safe-area-inset-bottom))]
              sm:flex-row sm:items-center sm:justify-between sm:px-6
            "
          >
            <div className="flex items-center justify-between gap-3">
              {isEdit ? (
                <button
                  type="button"
                  onClick={() => onDelete?.(item._id)}
                  disabled={isSubmitting || deleteLoading}
                  className="min-h-11 rounded-lg px-3 text-sm font-medium text-unavailable transition hover:bg-unavailable/10 disabled:opacity-50"
                >
                  {deleteLoading ? (
                    <QRSpinner size={20} tone="light" label="Deleting..." />
                  ) : (
                    "Delete"
                  )}
                </button>
              ) : (
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-text-muted">
                  <input
                    type="checkbox"
                    checked={keepOpen}
                    onChange={(event) => setKeepOpen(event.target.checked)}
                    className="size-4 accent-primary"
                  />
                  Add another
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="
                min-h-11 w-full rounded-xl bg-primary px-6
                text-sm font-semibold text-white transition
                hover:opacity-90 disabled:cursor-not-allowed
                disabled:opacity-60
                sm:ml-auto sm:w-auto
              "
            >
              {isSubmitting
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Save item"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
};

export default ItemModal;
