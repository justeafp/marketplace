import { z } from "zod";

export const deliverySlotSchema = z.enum(["pagi", "siang", "sore"]);
export type DeliverySlot = z.infer<typeof deliverySlotSchema>;

export const DELIVERY_SLOTS = [
  {
    id: "pagi" as const,
    label: "Pagi",
    timeWindow: "06:00 - 09:00 WIB",
    orderCutoff: "Pesan sebelum 21:00 WIB kemarin",
  },
  {
    id: "siang" as const,
    label: "Siang",
    timeWindow: "10:00 - 13:00 WIB",
    orderCutoff: "Pesan sebelum 07:00 WIB hari H",
  },
  {
    id: "sore" as const,
    label: "Sore",
    timeWindow: "15:00 - 18:00 WIB",
    orderCutoff: "Pesan sebelum 11:00 WIB hari H",
  },
] as const;

export const productFilterSchema = z.object({
  q: z.string().optional().default(""),
  kategori: z.string().optional().default(""),
  petani: z.string().optional().default(""),
  minHarga: z.coerce.number().min(0).optional(),
  maxHarga: z.coerce.number().min(0).optional(),
  tersedia: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((val) => val === "true" || val === "1"),
  urut: z
    .enum(["terbaru", "termurah", "termahal"])
    .optional()
    .default("terbaru"),
  halaman: z.coerce.number().int().min(1).optional().default(1),
});

export type ProductFilterInput = z.infer<typeof productFilterSchema>;
