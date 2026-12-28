import { useState } from "react";

interface ProductGalleryProps {
  name: string;
  imageUrls: string[];
}

export function ProductGallery({ name, imageUrls }: ProductGalleryProps) {
  const [selected, setSelected] = useState(0);

  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse">
      <img
        src={imageUrls[selected]}
        alt={name}
        width={800}
        height={800}
        fetchPriority="high"
        className="aspect-square w-full min-w-0 bg-surface object-cover md:flex-1 md:rounded-2xl"
      />

      {imageUrls.length > 1 && (
        <div className="flex gap-2 px-5 md:flex-col md:px-0">
          {imageUrls.map((url, index) => (
            <button
              key={url}
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              className={`size-16 cursor-pointer overflow-hidden rounded-xl border-2 bg-surface lg:size-20 ${
                index === selected ? "border-ink" : "border-transparent"
              }`}
            >
              <img src={url} alt="" width={800} height={800} className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
