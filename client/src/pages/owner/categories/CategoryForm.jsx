import { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";

import CustomInputField from "@/components/common/custom-fields/CustomInputField";
import CommonModal from "@/components/common/CommonModal";

const DEFAULT_CATEGORY = {
  name: "",
  description: "",
};

const CategoryFormModal = ({ isOpen, onClose, category, saving, onSubmit }) => {
  const isEdit = Boolean(category);

  const {
    control,
    handleSubmit,
    reset,
    register,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: "",
      description: "",
      categories: [{ ...DEFAULT_CATEGORY }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "categories",
  });

  useEffect(() => {
    if (!isOpen) return;

    reset({
      name: category?.name || "",
      description: category?.description || "",
      categories: [{ ...DEFAULT_CATEGORY }],
    });
  }, [isOpen, category, reset]);

  const handleFormSubmit = async (values) => {
    await onSubmit(values, category);
  };

  return (
    <CommonModal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      centered
      loading={saving}
      title={isEdit ? "Edit category" : "Add categories"}
      description={
        isEdit
          ? "Update your category information."
          : "Add multiple categories to organize your products."
      }
      showFooter
      cancelText="Cancel"
      submitText={isEdit ? "Save changes" : "Create categories"}
      onSubmit={handleSubmit(handleFormSubmit)}
      submitLoading={saving}
      submitDisabled={saving}
    >
      {isEdit ? (
        <div className="space-y-4">
          <CustomInputField
            control={control}
            name="name"
            label="Category name"
            placeholder="e.g. Main Course"
            rules={{
              required: "Category name is required.",
              validate: (value) =>
                (value.trim().length >= 2 && value.trim().length <= 60) ||
                "Name must be 2 to 60 characters.",
            }}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Description (Optional)
            </label>

            <textarea
              {...register("description", {
                maxLength: {
                  value: 200,
                  message: "Maximum 200 characters allowed.",
                },
              })}
              rows={3}
              placeholder="Category description..."
              className="w-full resize-none rounded-xl border border-rose-border bg-background px-3 py-2.5 text-sm outline-none focus:border-focus"
            />

            {errors.description && (
              <p className="mt-1 text-xs text-red-500">
                {errors.description.message}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold">
              Categories ({fields.length})
            </label>

            <button
              type="button"
              onClick={() => append({ ...DEFAULT_CATEGORY })}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-accent"
            >
              <i className="ph ph-plus-circle text-base" />
              Add another
            </button>
          </div>

          <div className="custom-scrollbar max-h-80 space-y-3 overflow-y-auto pr-1">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="rounded-xl border border-rose-border bg-background p-3"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-muted">
                    Category {index + 1}
                  </span>

                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="text-text-muted transition hover:text-red-500"
                      aria-label={`Remove category ${index + 1}`}
                    >
                      <i className="ph ph-trash text-lg" />
                    </button>
                  )}
                </div>

                <input
                  {...register(`categories.${index}.name`, {
                    required: "Category name is required.",
                    validate: (value) =>
                      (value.trim().length >= 2 && value.trim().length <= 60) ||
                      "Name must be 2 to 60 characters.",
                  })}
                  placeholder="e.g. Starters"
                  className="w-full rounded-lg border border-rose-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-focus"
                />

                {errors.categories?.[index]?.name && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.categories[index].name.message}
                  </p>
                )}

                <textarea
                  {...register(`categories.${index}.description`, {
                    maxLength: {
                      value: 200,
                      message: "Maximum 200 characters allowed.",
                    },
                  })}
                  rows={2}
                  placeholder="Description (optional)"
                  className="mt-2 w-full resize-none rounded-lg border border-rose-border bg-surface px-3 py-2 text-sm outline-none focus:border-focus"
                />

                {errors.categories?.[index]?.description && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.categories[index].description.message}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </CommonModal>
  );
};

export default CategoryFormModal;
