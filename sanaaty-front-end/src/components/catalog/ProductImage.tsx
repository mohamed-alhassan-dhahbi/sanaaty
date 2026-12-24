import { mediaUrl } from "@/lib/api";

interface ProductImageProps {
  path: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
}

export function ProductImage({
  path,
  alt,
  className = "",
  eager = false,
}: ProductImageProps) {
  if (!path) {
    return (
      <div
        className={`flex items-center justify-center bg-neutral-100 text-caption text-neutral-500 ${className}`}
        role="img"
        aria-label={`${alt} — aucune photo disponible`}
      >
        Aucune photo
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={mediaUrl(path)}
      alt={alt}
      className={`object-cover ${className}`}
      loading={eager ? "eager" : "lazy"}
    />
  );
}
