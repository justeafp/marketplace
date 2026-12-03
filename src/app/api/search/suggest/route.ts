import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";

  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] });
  }

  const products = await prisma.product.findMany({
    where: {
      name: {
        contains: q,
      },
    },
    take: 8,
    select: {
      id: true,
      name: true,
      slug: true,
      category: {
        select: {
          name: true,
        },
      },
      variants: {
        where: { isDefault: true },
        take: 1,
        select: {
          price: true,
          unit: true,
        },
      },
    },
  });

  const suggestions = products.map((p) => {
    const defaultVariant = p.variants[0];
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category.name,
      price: defaultVariant?.price ?? 0,
      unit: defaultVariant?.unit ?? "pack",
    };
  });

  return NextResponse.json({ suggestions });
}
