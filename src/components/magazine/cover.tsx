import Image from "next/image";
import { mediaUrl } from "@/lib/storage";
import { PlateLayer, plateForField } from "@/components/home/science-plates";

/** Article cover: the uploaded image, or a generated plate in the field's colour. */
export function Cover({
  src,
  alt,
  field,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
  className = "",
}: {
  src: string | null;
  alt?: string | null;
  field: { id: string; color: string } | null;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const url = mediaUrl(src);
  if (url) {
    return (
      <div className={`relative overflow-hidden bg-paper-2 ${className}`}>
        <Image src={url} alt={alt ?? ""} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: field?.color ?? "var(--color-ink)" }} aria-hidden>
      <PlateLayer kind={plateForField(field?.id ?? "")} color="rgba(255,255,255,.72)" className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
    </div>
  );
}
