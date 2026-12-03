import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export const GUEST_COOKIE_NAME = "rensth_guest_token";

/**
 * Mengambil atau membuat keranjang (Cart) aktif untuk tamu atau user login.
 * Menggabungkan item keranjang tamu ke akun user saat login secara otomatis.
 */
export async function getOrCreateCart() {
  const session = await auth();
  const userId = session?.user?.id;
  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_COOKIE_NAME)?.value;

  // 1. Jika User Sudah Login
  if (userId) {
    let userCart = await prisma.cart.findFirst({
      where: { userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { category: true },
                },
              },
            },
            bundle: {
              include: {
                items: {
                  include: { product: true },
                },
              },
            },
          },
        },
      },
    });

    if (!userCart) {
      userCart = await prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    include: { category: true },
                  },
                },
              },
              bundle: {
                include: { items: true },
              },
            },
          },
        },
      });
    }

    // Gabungkan keranjang tamu jika ada guestToken
    if (guestToken) {
      const guestCart = await prisma.cart.findUnique({
        where: { guestToken },
        include: { items: true },
      });

      if (guestCart && guestCart.items.length > 0) {
        for (const gItem of guestCart.items) {
          const existingItem = userCart.items.find(
            (uItem) =>
              (gItem.variantId && uItem.variantId === gItem.variantId) ||
              (gItem.bundleId && uItem.bundleId === gItem.bundleId)
          );

          if (existingItem) {
            await prisma.cartItem.update({
              where: { id: existingItem.id },
              data: {
                quantity: existingItem.quantity + gItem.quantity,
                notes: gItem.notes || existingItem.notes,
              },
            });
          } else {
            await prisma.cartItem.create({
              data: {
                cartId: userCart.id,
                variantId: gItem.variantId,
                bundleId: gItem.bundleId,
                quantity: gItem.quantity,
                notes: gItem.notes,
              },
            });
          }
        }
        // Hapus keranjang tamu setelah digabung
        await prisma.cart.delete({ where: { id: guestCart.id } });
      }

      // Refresh data cart user setelah penggabungan
      return prisma.cart.findUniqueOrThrow({
        where: { id: userCart.id },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    include: { category: true },
                  },
                },
              },
              bundle: {
                include: { items: true },
              },
            },
          },
        },
      });
    }

    return userCart;
  }

  // 2. Jika Masih Tamu (Guest)
  if (guestToken) {
    const existingGuestCart = await prisma.cart.findUnique({
      where: { guestToken },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { category: true },
                },
              },
            },
            bundle: {
              include: {
                items: {
                  include: { product: true },
                },
              },
            },
          },
        },
      },
    });

    if (existingGuestCart) {
      return existingGuestCart;
    }
  }

  // Buat Cart Baru untuk Tamu
  const newGuestToken = `gst_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const newCart = await prisma.cart.create({
    data: {
      guestToken: newGuestToken,
    },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                include: { category: true },
              },
            },
          },
          bundle: {
            include: {
              items: {
                include: { product: true },
              },
            },
          },
        },
      },
    },
  });

  return newCart;
}
