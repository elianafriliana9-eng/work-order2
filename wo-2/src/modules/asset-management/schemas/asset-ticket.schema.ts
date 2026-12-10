import * as z from "zod";
import { baseTicketSchemaFields, minWords } from "@/modules/shared";

export const ASSET_REQUEST_TYPES = [
  {
    id: "Perbaikan Hardware",
    label: "Perbaikan Hardware",
    desc: "Layar, baterai, keyboard, RAM/SSD, printer, switch, kerusakan fisik",
  },
  {
    id: "Perbaikan Software",
    label: "Perbaikan Software",
    desc: "OS crash/BSOD, aplikasi, driver, virus, lisensi, VPN/email, recovery",
  },
  {
    id: "Pengadaan Baru",
    label: "Pengadaan Aset Baru",
    desc: "Permintaan laptop, monitor, peripheral, atau perangkat baru",
  },
  {
    id: "Mutasi / Handover",
    label: "Mutasi / Serah Terima",
    desc: "Pemindahan PIC atau pengembalian perangkat & BAST",
  },
] as const;

export const assetTicketSchema = z.object({
  ...baseTicketSchemaFields,
  assetRequestType: z.enum([
    "Perbaikan Hardware",
    "Perbaikan Software",
    "Pengadaan Baru",
    "Mutasi / Handover",
  ]),
  assetId: z.string().optional(),
  issueType: z.string().optional(),
  assetCategory: z.string().min(1, "Kategori aset harus dipilih"),
  usagePurpose: z.string().min(5, "Tujuan / dampak kendala minimal 5 karakter"),
  location: z.string().optional(),
  description: minWords(
    15,
    "Detail permintaan / gejala kerusakan minimal 15 kata agar tim IT dapat memproses dengan cepat"
  ),
});

export type AssetTicketFormValues = z.infer<typeof assetTicketSchema>;
