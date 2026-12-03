import Image from "next/image";
import { Leaf } from "lucide-react";

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  outOfStock?: boolean;
}

export function ProductImage({ src, alt, outOfStock }: ProductImageProps) {
  if (!src) {
    return (
      <div className="w-full aspect-square bg-surface-2 flex items-center justify-center">
        <Leaf className="w-10 h-10 text-muted" aria-hidden />
      </div>
    );
  }

  return (
    <div className={`relative w-full aspect-square overflow-hidden${outOfStock ? " opacity-60" : ""}`}>
      <Image
        src={src}
        alt={alt}
        width={400}
        height={400}
        className="w-full h-full object-cover transition-transform duration-150 group-hover:scale-105"
      />
    </div>
  );
}
