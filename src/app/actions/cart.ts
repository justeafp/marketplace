"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getOrCreateCart, GUEST_COOKIE_NAME } from "@/lib/cart";
import { hitungKetersediaanPaket } from "@/lib/bundle";

export async function addToCartAction(input: {
  variantId?: string;
  bundleId?: string;
  quantity?: number;
  notes?: string;
}) {
  // Wajib tepat satu terisi: variantId ATAU bundleId
  const hasVariant = Boolean(input.variantId);
  const hasBundle = Boolean(input.bundleId);
  if ((hasVariant && hasBundle) || (!hasVariant && !hasBundle)) {
    return { success: false, message: "Pilih produk satuan atau paket hemat." };
  }

  const quantity = Math.max(1, input.quantity || 1);
  const notes = input.notes ? input.notes.slice(0, 140) : null;

  const cart = await getOrCreateCart();

  // Simpan token tamu ke cookie httpOnly jika belum ada
  if (cart.guestToken) {
    const cookieStore = await cookies();
    cookieStore.set(GUEST_COOKIE_NAME, cart.guestToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    });
  }

  // 1. Validasi stok varian produk satuan
  if (input.variantId) {
    const variant = await prisma.productVariant.findUnique({
      where: { id: input.variantId },
      include: { product: true },
    });
    if (!variant || !variant.product || !variant.product.active) {
      return { success: false, message: `${variant?.product?.name || "Produk"} sudah tidak dijual.` };
    }
    if (variant.stock <= 0) {
      return { success: false, message: "Stok produk tidak tersedia." };
    }

    const existing = cart.items.find((i) => i.variantId === input.variantId);
    const newQty = existing ? existing.quantity + quantity : quantity;
    const finalQty = Math.min(newQty, variant.stock);

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: finalQty, notes: notes || existing.notes },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: input.variantId,
          bundleId: null,
          quantity: finalQty,
          notes,
        },
      });
    }

    revalidatePath("/keranjang");
    revalidatePath("/checkout");

    if (newQty > variant.stock) {
      return {
        success: true,
        adjusted: true,
        message: `Stok tersisa hanya ${variant.stock}. Jumlah otomatis disesuaikan.`,
      };
    }
    return { success: true, message: "Berhasil ditambahkan ke keranjang." };
  }

  // 2. Paket Hemat — validasi ketersediaan murni dari isi di server
  if (input.bundleId) {
    const avail = await hitungKetersediaanPaket(input.bundleId);
    if (!avail || !avail.isAvailable || avail.stock <= 0) {
      return { success: false, message: "Paket hemat sedang tidak tersedia atau stok bahan habis." };
    }

    const existing = cart.items.find((i) => i.bundleId === input.bundleId);
    const newQty = existing ? existing.quantity + quantity : quantity;
    const finalQty = Math.min(newQty, avail.stock);

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: finalQty, notes: notes || existing.notes },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: null,
          bundleId: input.bundleId,
          quantity: finalQty,
          notes,
        },
      });
    }

    revalidatePath("/keranjang");
    revalidatePath("/checkout");

    if (newQty > avail.stock) {
      return {
        success: true,
        adjusted: true,
        message: `Stok paket tersisa hanya ${avail.stock}. Jumlah otomatis disesuaikan.`,
      };
    }
    return { success: true, message: "Paket berhasil ditambahkan ke keranjang." };
  }

  return { success: false, message: "Item tidak valid." };
}

export async function updateCartItemQuantityAction(itemId: string, newQuantity: number) {
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: { variant: true, bundle: true },
  });

  if (!cartItem) {
    return { success: false, message: "Item keranjang tidak ditemukan." };
  }

  if (newQuantity <= 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
    revalidatePath("/keranjang");
    revalidatePath("/checkout");
    return { success: true, message: "Item dihapus dari keranjang." };
  }

  let finalQty = newQuantity;
  let adjusted = false;

  // Cek stok produk satuan
  if (cartItem.variant) {
    if (cartItem.variant.stock <= 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });
      revalidatePath("/keranjang");
      return { success: true, adjusted: true, message: "Stok habis, item dikeluarkan dari keranjang." };
    }
    if (newQuantity > cartItem.variant.stock) {
      finalQty = cartItem.variant.stock;
      adjusted = true;
    }
  }

  // Cek stok paket hemat
  if (cartItem.bundleId) {
    const avail = await hitungKetersediaanPaket(cartItem.bundleId);
    if (!avail || !avail.isAvailable || avail.stock < cartItem.quantity) {
      await prisma.cartItem.delete({ where: { id: itemId } });
      revalidatePath("/keranjang");
      return { success: true, adjusted: true, message: "Stok bahan paket habis, item dikeluarkan dari keranjang." };
    }
    if (newQuantity > avail.stock) {
      finalQty = avail.stock;
      adjusted = true;
    }
  }

  await prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity: finalQty },
  });

  revalidatePath("/keranjang");
  revalidatePath("/checkout");

  if (adjusted) {
    return {
      success: true,
      adjusted: true,
      message: `Jumlah melebihi stok yang ada. Otomatis disesuaikan ke ${finalQty}.`,
    };
  }
  return { success: true };
}

export async function updateCartItemNotesAction(itemId: string, notes: string) {
  const trimmed = notes.trim().slice(0, 140);
  await prisma.cartItem.update({
    where: { id: itemId },
    data: { notes: trimmed },
  });

  revalidatePath("/keranjang");
  return { success: true };
}

export async function removeCartItemAction(itemId: string) {
  await prisma.cartItem.delete({ where: { id: itemId } });
  revalidatePath("/keranjang");
  revalidatePath("/checkout");
  return { success: true, message: "Item berhasil dihapus." };
}
