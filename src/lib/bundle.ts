import "server-only";
import { prisma } from "@/lib/prisma";

export interface BundleItemDetail {
  id: string;
  productId: string;
  productName: string;
  variantId: string;
  unitName: string;
  quantityPerBundle: number;
  variantStock: number;
  availablePackages: number;
}

export interface BundleAvailability {
  bundleId: string;
  bundleName: string;
  bundlePrice: number;
  isAvailable: boolean;
  stock: number; // minimum floor(varianStock / qtyPerBundle)
  items: BundleItemDetail[];
  summaryIsi: string;
}

/**
 * Menghitung ketersediaan paket hemat murni dari stok varian isinya di server.
 * Harga paket SELALU dari server. Paket tidak punya stok sendiri:
 * tersedia = minimum dari floor(stok varian isi / jumlah isi per paket),
 * tidak tersedia jika ada isi nonaktif atau kurang.
 */
export async function hitungKetersediaanPaket(
  bundleId: string
): Promise<BundleAvailability | null> {
  const bundle = await prisma.bundle.findUnique({
    where: { id: bundleId },
    include: {
      items: {
        include: {
          product: {
            include: {
              variants: {
                where: { isDefault: true },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!bundle) return null;

  return kalkulasiBundle(bundle);
}

export async function hitungKetersediaanPaketBySlug(
  slug: string
): Promise<BundleAvailability | null> {
  const bundle = await prisma.bundle.findUnique({
    where: { slug },
    include: {
      items: {
        include: {
          product: {
            include: {
              variants: {
                where: { isDefault: true },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!bundle) return null;

  return kalkulasiBundle(bundle);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function kalkulasiBundle(bundle: any): BundleAvailability {
  if (!bundle.isAvailable || bundle.items.length === 0) {
    return {
      bundleId: bundle.id,
      bundleName: bundle.name,
      bundlePrice: bundle.price,
      isAvailable: false,
      stock: 0,
      items: [],
      summaryIsi: "",
    };
  }

  let minPackages = Infinity;
  const itemsDetail: BundleItemDetail[] = [];
  const ringkasanArr: string[] = [];

  for (const item of bundle.items) {
    const product = item.product;
    const defaultVariant = product?.variants?.[0];

    if (!defaultVariant) {
      minPackages = 0;
      continue;
    }

    const qtyPerBundle = Math.max(1, item.quantity);
    const availableForThis = Math.floor(defaultVariant.stock / qtyPerBundle);
    if (availableForThis < minPackages) {
      minPackages = availableForThis;
    }

    itemsDetail.push({
      id: item.id,
      productId: item.productId,
      productName: product.name,
      variantId: defaultVariant.id,
      unitName: item.unitLabel || defaultVariant.unit,
      quantityPerBundle: Math.max(1, item.quantity),
      variantStock: defaultVariant.stock,
      availablePackages: availableForThis,
    });

    ringkasanArr.push(
      qtyPerBundle > 1
        ? `${qtyPerBundle}x ${item.unitLabel || defaultVariant.unit} ${product.name}`
        : `${item.unitLabel || defaultVariant.unit} ${product.name}`
    );
  }

  const finalStock = minPackages === Infinity ? 0 : Math.max(0, minPackages);
  const isAvailable = bundle.isAvailable && finalStock > 0;

  return {
    bundleId: bundle.id,
    bundleName: bundle.name,
    bundlePrice: bundle.price,
    isAvailable,
    stock: finalStock,
    items: itemsDetail,
    summaryIsi: ringkasanArr.join(", "),
  };
}
