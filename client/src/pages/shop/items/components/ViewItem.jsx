import { useEffect, useRef, useState } from "react";

const rupees = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const titleCase = (text = "") =>
  text
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

const Chip = ({ children, tone = "text-text-primary" }) => (
  <span
    className={`rounded-full bg-rose-light px-3 py-1 text-xs font-semibold ${tone}`}
  >
    {children}
  </span>
);

const Rows = ({ title, rows }) =>
  rows.length > 0 && (
    <section>
      <h3 className="text-xs font-semibold text-text-muted">{title}</h3>
      <dl>
        {rows.map(([label, value], i) => (
          <div
            key={i}
            className="flex justify-between gap-3 border-b border-rose-border py-3"
          >
            <dt className="text-sm text-text-muted">{label}</dt>
            <dd className="text-sm font-semibold text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );

const Photo = ({ src, alt, className = "" }) =>
  src ? (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`rounded-2xl object-cover ${className}`}
    />
  ) : (
    <div
      className={`flex flex-col items-center justify-center gap-3 rounded-2xl bg-rose-light/50 ${className}`}
    >
      <div className="flex size-16 items-center justify-center rounded-2xl bg-surface shadow-sm">
        <i className="ph ph-images text-3xl text-text-muted" />
      </div>

      <div className="text-center">
        <p className="text-sm font-semibold text-text-primary">
          No images available
        </p>
        <p className="mt-1 text-xs text-text-muted">
          Add photos to showcase this item
        </p>
      </div>
    </div>
  );

const ViewItemModal = ({
  isOpen,
  item,
  categories = [],
  onClose,
  onEdit,
  onDelete,
}) => {
  const dialogRef = useRef(null);
  const visible = isOpen && Boolean(item);

  useEffect(() => {
    if (!visible) return;
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();

    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [visible]);

  if (!visible) return null;

  const {
    name,
    description,
    foodType,
    unit,
    price,
    mrp,
    stock,
    isAvailable = true,
  } = item;
  const variants = item.variants ?? [];
  const category =
    item.categoryId?.name ??
    categories.find((c) => (c._id || c.id) === item.categoryId)?.name ??
    "Item";
  const shownPrice =
    price ??
    (variants.length ? Math.min(...variants.map((v) => v.price)) : null);
  const discount =
    mrp > shownPrice ? Math.round(((mrp - shownPrice) / mrp) * 100) : 0;
  const inStock = isAvailable && stock !== 0;
  const image = item.images?.[0]?.url;
  const close = () => dialogRef.current.close();

  const details = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="view-item-title"
          className="font-['Fraunces',serif] text-3xl font-semibold text-text-primary"
        >
          {name}
        </h2>
        <span
          className={`text-sm font-semibold ${inStock ? "text-available" : "text-unavailable"}`}
        >
          ● {inStock ? "In stock" : "Unavailable"}
          {inStock && typeof stock === "number" && ` · ${stock} left`}
        </span>
      </div>

      {shownPrice != null && (
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold text-text-primary">
            {rupees(shownPrice)}
          </span>
          {discount > 0 && (
            <>
              <s className="text-sm text-text-muted">{rupees(mrp)}</s>
              <Chip tone="text-available">{discount}% off</Chip>
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {foodType && (
          <Chip
            tone={
              /^veg/i.test(foodType) ? "text-available" : "text-unavailable"
            }
          >
            {titleCase(foodType)}
          </Chip>
        )}
        {item.isFeatured && <Chip>Featured</Chip>}
        {item.tags?.map((tag) => (
          <Chip key={tag}>{tag}</Chip>
        ))}
      </div>

      {description && (
        <p className="text-sm leading-relaxed text-text-muted">{description}</p>
      )}

      <Rows
        title="Variants"
        rows={variants.map((v) => [v.label, rupees(v.price)])}
      />
      <Rows
        title="Details"
        rows={[
          ...(unit ? [["Unit", unit]] : []),
          ...(item.attributes ?? []).map((a) => [a.name, a.value]),
        ]}
      />
    </>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="view-item-title"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && close()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-full overflow-hidden rounded-t-3xl bg-surface p-0 shadow-2xl backdrop:bg-black/50 sm:m-auto sm:max-h-[85dvh] sm:max-w-5xl sm:rounded-3xl"
    >
      <div className="flex max-h-[92dvh] flex-col sm:h-[36rem] sm:max-h-[85dvh] sm:flex-row">
        <ImageGallery key={item._id} images={item.images} name={name} />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between border-b border-rose-border px-5 py-3">
            <span className="text-sm font-semibold text-text-muted">
              {category}
            </span>

            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="flex size-9 items-center justify-center rounded-full text-text-muted transition hover:bg-rose-light hover:text-text-primary"
            >
              <i className="ph ph-x text-xl" />
            </button>
          </header>

          {/* Scrollable details */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {details}
          </div>

          {/* Footer */}
          <footer className="flex shrink-0 gap-3 border-t border-rose-border bg-surface px-5 py-3">
            <button
              type="button"
              onClick={() => onDelete?.(item._id)}
              className="min-h-11 flex-1 rounded-xl border border-field text-sm font-semibold text-text-primary transition hover:bg-rose-light"
            >
              Delete
            </button>

            <button
              type="button"
              onClick={() => onEdit?.(item)}
              className="min-h-11 flex-1 rounded-xl bg-primary text-sm font-semibold text-text-white transition hover:opacity-90"
            >
              Edit item
            </button>
          </footer>
        </div>
      </div>
    </dialog>
  );
};

export default ViewItemModal;

const ImageGallery = ({ images = [], name }) => {
  const validImages = images.filter((image) => image?.url);
  const [activeIndex, setActiveIndex] = useState(0);

  if (!validImages.length) {
    return (
      <div className="flex w-full shrink-0 items-center justify-center bg-rose-light/40 p-5 sm:w-[40%]">
        <Photo alt={name} className="aspect-[4/3] w-full" />
      </div>
    );
  }

  const activeImage = validImages[activeIndex] || validImages[0];

  return (
    <div className="flex w-full shrink-0 flex-col gap-3 bg-rose-light/30 p-4 sm:w-[40%] sm:p-5">
      {/* Main image */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-white">
        <img
          src={activeImage.url}
          alt={`${name} - Image ${activeIndex + 1}`}
          className="aspect-video w-full object-contain sm:aspect-auto sm:h-full sm:min-h-[300px]"
        />

        {validImages.length > 1 && (
          <span className="absolute right-3 bottom-3 rounded-full bg-black/65 px-3 py-1.5 text-xs font-semibold text-white">
            {activeIndex + 1} / {validImages.length}
          </span>
        )}
      </div>

      {/* Thumbnails */}
      {validImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {validImages.map((image, index) => (
            <button
              key={image.publicId || image.url}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View image ${index + 1}`}
              aria-pressed={activeIndex === index}
              className={`size-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition ${
                activeIndex === index
                  ? "border-primary"
                  : "border-transparent opacity-65 hover:opacity-100"
              }`}
            >
              <img
                src={image.url}
                alt={`${name} thumbnail ${index + 1}`}
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
