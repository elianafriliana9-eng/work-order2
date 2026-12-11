import * as z from "zod";
import {
  assetCategories,
  assetConditions,
  repairPriorities,
} from "./asset-inventory.schema";

export const ASSET_REQUEST_TYPES = [
  {
    id: "Perbaikan Hardware",
    label: "Perbaikan Hardware",
    shortDesc: "Layar, baterai, keyboard, RAM/SSD, printer, jaringan, fisik",
  },
  {
    id: "Perbaikan Software",
    label: "Perbaikan Software",
    shortDesc: "OS crash/BSOD, install aplikasi, driver, virus, lisensi, VPN",
  },
  {
    id: "Pengadaan Baru",
    label: "Pengadaan Aset Baru",
    shortDesc: "Permintaan laptop, monitor, peripheral, atau lisensi baru",
  },
  {
    id: "Mutasi / Pengembalian",
    label: "Mutasi / Pengembalian",
    shortDesc: "Serah terima ke PIC lain atau pengembalian aset ke Gudang IT",
  },
] as const;

export type AssetRequestType = (typeof ASSET_REQUEST_TYPES)[number]["id"];

export const assetTicketSchema = z
  .object({
    assetRequestType: z.enum([
      "Perbaikan Hardware",
      "Perbaikan Software",
      "Pengadaan Baru",
      "Mutasi / Pengembalian",
    ]),
    title: z.string().min(5, "Judul permintaan minimal 5 karakter"),
    priority: z.enum(repairPriorities),
    reporterName: z.string().min(2, "Nama pelapor wajib diisi"),
    reporterEmail: z.string().optional().default(""),
    divisionLocation: z.string().min(2, "Divisi / lokasi ruangan wajib diisi"),

    // Asset reference (required for repairs & handover when assets exist)
    assetId: z.string().optional().default(""),
    assetCategory: z.enum(assetCategories).default("Laptop"),

    // Repair-specific (Hardware / Software)
    issueType: z.string().optional().default(""),

    // Procurement-specific
    requestedSpecs: z.string().optional().default(""),
    neededDate: z.string().optional().default(""),

    // Transfer / Return-specific
    targetPic: z.string().optional().default(""),
    currentCondition: z.enum(assetConditions).optional().default("Baik"),

    // Common description (concise, no 25-word design brief rule!)
    description: z
      .string()
      .min(10, "Jelaskan kendala atau kebutuhan minimal 10 karakter"),
  })
  .superRefine((data, ctx) => {
    const isRepair =
      data.assetRequestType === "Perbaikan Hardware" ||
      data.assetRequestType === "Perbaikan Software";

    if (isRepair && !data.issueType?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["issueType"],
        message: "Pilih jenis kendala yang dialami",
      });
    }

    if (
      data.assetRequestType === "Pengadaan Baru" &&
      (!data.requestedSpecs || data.requestedSpecs.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["requestedSpecs"],
        message: "Isi spesifikasi / tipe perangkat yang dibutuhkan",
      });
    }

    if (
      data.assetRequestType === "Mutasi / Pengembalian" &&
      (!data.targetPic || data.targetPic.trim().length < 2)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetPic"],
        message: "Isi nama PIC tujuan atau tulis 'Gudang IT'",
      });
    }
  });

export type AssetTicketFormValues = z.infer<typeof assetTicketSchema>;
