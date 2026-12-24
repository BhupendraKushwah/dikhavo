import { useRef, useState } from "react";
import toasty from "@/utils/toasty.utils";

const MAX_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const ImageUploader = ({ value = [], onChange, max = 5 }) => {
  const latest = useRef(value);
  latest.current = value;

  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const commit = (fn) => {
    const next = fn(latest.current);
    latest.current = next;
    onChange(next);
  };

  const addFiles = (fileList) => {
    const files = Array.from(fileList);
    const room = max - latest.current.length;

    if (files.length > room) {
      toasty.error(`You can add up to ${max} photos.`);
    }

    files.slice(0, Math.max(room, 0)).forEach(async (file) => {
      if (!TYPES.includes(file.type)) {
        return toasty.error(`${file.name}: please use JPG, PNG or WebP.`);
      }

      if (file.size > MAX_MB * 1024 * 1024) {
        return toasty.error(`${file.name} is bigger than ${MAX_MB} MB.`);
      }

      const tempId = `t-${Date.now()}-${Math.random()}`;

      commit((list) => [
        ...list,
        {
          tempId,
          url: URL.createObjectURL(file),
          file,
        },
      ]);
    });
  };

  const makeCover = (index) =>
    commit((list) => [list[index], ...list.filter((_, i) => i !== index)]);

  const remove = (index) =>
    commit((list) => list.filter((_, i) => i !== index));

  const openPicker = () => inputRef.current?.click();

  const dropProps = {
    onDragOver: (event) => {
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event) => {
      event.preventDefault();
      setDragging(false);
      addFiles(event.dataTransfer.files);
    },
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />

      {value.length === 0 ? (
        <button
          type="button"
          onClick={openPicker}
          {...dropProps}
          className={`flex min-h-36 w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 text-center transition ${
            dragging
              ? "border-primary bg-rose-light"
              : "border-rose-border bg-background"
          }`}
        >
          <i className="ph ph-camera-plus text-3xl text-primary" />
          <span className="text-sm font-semibold">Add photos</span>
          <span className="text-xs text-text-muted">
            Tap to choose from gallery or camera
          </span>
        </button>
      ) : (
        <div
          {...dropProps}
          className={`grid grid-cols-3 gap-3 rounded-2xl sm:grid-cols-5 ${
            dragging ? "bg-rose-light" : ""
          }`}
        >
          {value.map((image, index) => (
            <div
              key={image.publicId || image.tempId || image.url}
              className="relative aspect-square overflow-hidden rounded-2xl bg-rose-light"
            >
              <img src={image.url} alt="" className="size-full object-cover" />

              {index === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded-md bg-surface px-2 py-0.5 text-[11px] font-semibold">
                  Cover
                </span>
              )}

              {image.uploading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                  <i className="ph ph-spinner animate-spin text-2xl" />
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => remove(index)}
                    className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full bg-surface/90 text-sm"
                  >
                    <i className="ph ph-x" />
                  </button>

                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => makeCover(index)}
                      className="absolute inset-x-1.5 bottom-1.5 min-h-8 rounded-lg bg-surface/90 text-[11px] font-semibold"
                    >
                      Make cover
                    </button>
                  )}
                </>
              )}
            </div>
          ))}

          {value.length < max && (
            <button
              type="button"
              onClick={openPicker}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-rose-border text-text-muted"
            >
              <i className="ph ph-plus text-2xl text-primary" />
              <span className="text-xs font-medium">Add photo</span>
            </button>
          )}
        </div>
      )}

      <p className="text-xs text-text-muted">
        {value.length}/{max} photos · JPG, PNG or WebP, up to {MAX_MB} MB. The
        first photo is the cover.
      </p>
    </div>
  );
};

export default ImageUploader;
