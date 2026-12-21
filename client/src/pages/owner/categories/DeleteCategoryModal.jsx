import CommonModal from "@/components/common/CommonModal";

const DeleteCategoryModal = ({ category, deleting, onClose, onConfirm }) => {
  const itemCount = category?.itemCount ?? 0;

  return (
    <CommonModal
      isOpen={Boolean(category)}
      onClose={onClose}
      size="sm"
      centered
      loading={deleting}
      title="Delete category?"
      description="This action cannot be undone."
      showFooter
      cancelText="Cancel"
      submitText="Delete category"
      onSubmit={onConfirm}
      submitLoading={deleting}
      submitDisabled={deleting}
    >
      {category && (
        <div className="space-y-3">
          <p className="text-sm text-text-muted">
            Are you sure you want to delete{" "}
            <strong className="text-text-primary">{category.name}</strong>?
          </p>

          {itemCount > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                <i className="ph ph-warning-circle text-lg" />
                {itemCount} {itemCount === 1 ? "item" : "items"} affected
              </div>

              <p className="mt-1 text-xs text-amber-700">
                These items will become uncategorized. Your items and their
                details will not be deleted.
              </p>
            </div>
          )}

          {itemCount === 0 && (
            <p className="text-xs text-text-muted">
              This category has no attached items.
            </p>
          )}
        </div>
      )}
    </CommonModal>
  );
};

export default DeleteCategoryModal;
