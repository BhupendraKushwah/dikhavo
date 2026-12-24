import { useEffect } from "react";
import { createPortal } from "react-dom";
import { QRSpinner } from "@/components/common/Loader";

const SIZE_CLASSES = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  full: "max-w-[calc(100%-2rem)]",
};

const BUTTON_VARIANTS = {
  primary: "bg-primary text-text-white hover:opacity-90",
  danger: "bg-unavailable text-white hover:opacity-90",
  accent: "bg-accent text-white hover:opacity-90",
};

const CommonModal = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  showClose = true,
  closeOnOverlay = true,
  closeOnEscape = true,
  centered = true,
  showFooter = false,
  cancelText = "Cancel",
  submitText = "Save",
  onCancel,
  onSubmit,
  submitVariant = "primary",
  submitLoading = false,
  submitDisabled = false,
  loading = false,
  closeOnLoading = false,
  className = "",
  bodyClassName = "",
  headerClassName = "",
  footerClassName = "",
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    const handleEscape = (event) => {
      if (
        event.key === "Escape" &&
        closeOnEscape &&
        (!loading || closeOnLoading)
      ) {
        onClose?.();
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose, closeOnEscape, loading, closeOnLoading]);

  if (!isOpen) return null;

  const handleOverlayClick = (event) => {
    if (
      event.target === event.currentTarget &&
      closeOnOverlay &&
      (!loading || closeOnLoading)
    ) {
      onClose?.();
    }
  };

  const handleCancel = () => {
    if (loading && !closeOnLoading) return;
    (onCancel || onClose)?.();
  };

  const hasFooter = Boolean(footer) || showFooter;

  return createPortal(
    <div
      className={`fixed inset-0 z-[1000] flex overflow-y-auto bg-black/50 p-4 ${
        centered ? "items-center justify-center" : "items-start justify-center"
      }`}
      onMouseDown={handleOverlayClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "common-modal-title" : undefined}
        className={`flex w-full flex-col overflow-hidden rounded-xl border border-rose-border bg-surface shadow-2xl ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        } ${className}`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {(title || description || showClose) && (
          <div
            className={`flex items-start justify-between gap-4 border-b border-rose-border px-5 py-4 ${headerClassName}`}
          >
            <div className="min-w-0">
              {title && (
                <h2
                  id="common-modal-title"
                  className="text-lg font-semibold text-text-primary"
                >
                  {title}
                </h2>
              )}

              {description && (
                <p className="mt-1 text-sm text-text-muted">{description}</p>
              )}
            </div>

            {showClose && (
              <button
                type="button"
                onClick={onClose}
                disabled={loading && !closeOnLoading}
                aria-label="Close modal"
                className="shrink-0 rounded-lg p-1.5 text-text-muted transition hover:bg-rose-light hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <i className="ph ph-x text-xl" />
              </button>
            )}
          </div>
        )}

        <div className={`min-h-0 overflow-y-auto p-5 ${bodyClassName}`}>
          {children}
        </div>

        {hasFooter && (
          <div
            className={`flex flex-wrap items-center justify-end gap-3 border-t border-rose-border px-5 py-4 ${footerClassName}`}
          >
            {footer || (
              <>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={loading && !closeOnLoading}
                  className="rounded-lg border border-rose-border px-4 py-2.5 text-sm font-medium text-text-primary transition hover:bg-rose-light disabled:opacity-50"
                >
                  {cancelText}
                </button>

                {onSubmit && (
                  <button
                    type="button"
                    onClick={onSubmit}
                    disabled={submitDisabled || submitLoading || loading}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      BUTTON_VARIANTS[submitVariant] || BUTTON_VARIANTS.primary
                    }`}
                  >
                    {submitLoading ? (
                      <QRSpinner
                        size={20}
                        tone="light"
                        label={"Please wait..."}
                      />
                    ) : (
                      submitText
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default CommonModal;
