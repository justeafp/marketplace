import Link from "next/link";
import Image from "next/image";
import { formatRupiah } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Layers } from "lucide-react";

export interface BundleCardProps {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
  itemCount: number;
}

export function BundleCard({
  name,
  slug,
  description,
  price,
  originalPrice,
  imageUrl,
  itemCount,
}: BundleCardProps) {
  const hemat = originalPrice - price;
  const hematPercent = Math.round((hemat / originalPrice) * 100);

  return (
    <Card className="flex flex-col h-full group">
      <Link href={`/paket/${slug}`} className="relative block aspect-[4/3] bg-surface-2 overflow-hidden">
        <Image
          src={imageUrl}
          alt={name}
          width={400}
          height={300}
          className="w-full h-full object-cover transition-transform duration-150 group-hover:scale-105"
        />
        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
          <Badge variant="promo">
            Hemat {formatRupiah(hemat)} ({hematPercent}%)
          </Badge>
          <Badge variant="neutral" className="flex items-center gap-1">
            <Layers className="w-3 h-3" />
            {itemCount} Produk
          </Badge>
        </div>
      </Link>

      <div className="p-3 flex flex-col flex-1 justify-between gap-2">
        <div>
          <Link
            href={`/paket/${slug}`}
            className="text-body font-semibold text-fg line-clamp-1 hover:text-primary transition-colors duration-150"
          >
            {name}
          </Link>
          <p className="text-caption text-muted line-clamp-2 mt-0.5">
            {description}
          </p>
        </div>

        <div className="pt-2 border-t border-line">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-body font-bold text-fg tabular-nums">
              {formatRupiah(price)}
            </span>
            <span className="text-caption text-muted line-through tabular-nums">
              {formatRupiah(originalPrice)}
            </span>
          </div>

          <div className="mt-2.5">
            <Link
              href={`/paket/${slug}`}
              className="btn-interaktif w-full h-9 rounded-[10px] bg-primary text-primary-fg hover:bg-primary/90 transition-colors duration-150 text-caption font-semibold flex items-center justify-center"
            >
              Lihat Isi Paket
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
