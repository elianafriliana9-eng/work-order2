import { z } from "zod";
import type { PurchasePriceRange } from "../types/asset";

export const assetCategories = [
  "Laptop",
  "Desktop",
  "Monitor",
  "Server",
  "Networking",
  "Peripheral",
  "Mobile Device",
  "Printer / Scanner",
  "Software / Lisensi",
  "Lainnya",
] as const;

export const assetStatuses = [
  "Aktif",
  "Dalam Perbaikan",
  "Tersedia",
  "Afkir",
] as const;

export const assetConditions = [
  "Baik",
  "Rusak Ringan",
  "Dalam Perbaikan",
  "Rusak Berat",
] as const;

export const purchasePriceRanges = [
  "< Rp 5 Juta",
  "Rp 5 - 10 Juta",
  "Rp 10 - 20 Juta",
  "Rp 20 - 50 Juta",
  "> Rp 50 Juta",
] as const;

export const repairCategories = ["Hardware", "Software"] as const;

export const repairStatuses = [
  "Open",
  "Diagnosa",
  "Menunggu Part",
  "Dalam Perbaikan",
  "Testing / QC",
  "Selesai",
  "Dibatalkan",
] as const;

export const repairPriorities = ["P1", "P2", "P3"] as const;

export const hardwareIssueTypes = [
  "LCD / Layar Bermasalah",
  "Baterai / Charger / Power",
  "Keyboard / Trackpad / Mouse",
  "RAM / SSD / Storage",
  "Motherboard / Overheating",
  "Port / Konektivitas / Jaringan",
  "Printer / Scanner Macet",
  "Kerusakan Fisik / Lainnya",
] as const;

export const softwareIssueTypes = [
  "OS Crash / Bootloop / Blue Screen",
  "Instalasi / Update Aplikasi",
  "Driver / Peripheral Tidak Terdeteksi",
  "Virus / Malware / Keamanan",
  "Lisensi / Aktivasi Software",
  "Email / VPN / Akses Jaringan",
  "Backup & Data Recovery",
  "Performa Lambat / Optimasi OS",
] as const;

export function derivePriceRangeFromValue(value: number): PurchasePriceRange {
  if (value < 5_000_000) return "< Rp 5 Juta";
  if (value < 10_000_000) return "Rp 5 - 10 Juta";
  if (value < 20_000_000) return "Rp 10 - 20 Juta";
  if (value <= 50_000_000) return "Rp 20 - 50 Juta";
  return "> Rp 50 Juta";
}

export function derivePurchaseYear(dateStr?: string): number {
  if (!dateStr) return new Date().getFullYear();
  const parsed = parseInt(dateStr.slice(0, 4), 10);
  return Number.isNaN(parsed) ? new Date().getFullYear() : parsed;
}

export function deriveBrandFromBrandModel(brandModel?: string): string {
  if (!brandModel) return "Lainnya";
  const firstWord = brandModel.trim().split(/\s+/)[0];
  return firstWord || "Lainnya";
}

export const assetFormSchema = z.object({
  assetTag: z.string().optional().default(""),
  name: z.string().min(3, "Nama aset minimal 3 karakter"),
  category: z.enum(assetCategories, {
    message: "Pilih jenis aset yang valid",
  }),
  serialNumber: z.string().min(3, "Nomor seri (Serial Number) wajib diisi"),
  brand: z.string().min(2, "Merek wajib diisi"),
  brandModel: z.string().min(2, "Model / Tipe wajib diisi"),
  specs: z.string().min(5, "Spesifikasi minimal 5 karakter"),
  location: z.string().min(2, "Lokasi penempatan aset wajib diisi"),
  currentPic: z.string().optional().default(""),
  currentPicRole: z.string().optional().default(""),
  currentPicEmail: z.string().optional().default(""),
  acquisitionDate: z.string().min(1, "Tanggal perolehan wajib dipilih"),
  purchaseYear: z.coerce
    .number()
    .int()
    .min(2000, "Tahun beli minimal 2000")
    .max(2100, "Tahun beli tidak valid"),
  acquisitionValue: z.coerce
    .number()
    .min(0, "Nilai perolehan tidak boleh negatif"),
  purchasePriceRange: z.enum(purchasePriceRanges, {
    message: "Pilih range harga saat beli",
  }),
  condition: z.enum(assetConditions, {
    message: "Pilih kondisi aset yang valid",
  }),
  status: z.enum(assetStatuses, {
    message: "Pilih status aset yang valid",
  }),
  warrantyExpiry: z.string().min(1, "Tanggal garansi wajib dipilih"),
  notes: z.string().optional().default(""),
});

export const assetRegistrationSchema = assetFormSchema;

export type AssetFormValues = z.infer<typeof assetFormSchema>;

export const repairTicketFormSchema = z.object({
  assetId: z.string().min(1, "Pilih aset yang akan diperbaiki"),
  repairCategory: z.enum(repairCategories, {
    message: "Pilih jenis perbaikan (Hardware / Software)",
  }),
  issueType: z.string().min(2, "Pilih jenis kendala"),
  issueTitle: z.string().min(5, "Judul kendala minimal 5 karakter"),
  issueDescription: z
    .string()
    .min(10, "Deskripsi kendala minimal 10 karakter"),
  priority: z.enum(repairPriorities),
  reportedBy: z.string().min(2, "Nama pelapor wajib diisi"),
  reportedByEmail: z.string().optional().default(""),
  assignedTechnician: z.string().optional().default(""),
  vendorOrServiceCenter: z.string().optional().default(""),
  estimatedCost: z.coerce.number().min(0).optional().default(0),
});

export type RepairTicketFormValues = z.infer<typeof repairTicketFormSchema>;

export const handoverFormSchema = z.object({
  newPic: z.string().min(2, "Nama PIC baru penerima wajib diisi"),
  newPicRole: z.string().min(2, "Jabatan PIC baru wajib diisi"),
  newPicEmail: z.string().email("Email PIC baru tidak valid"),
  transferDate: z.string().min(1, "Tanggal serah terima wajib dipilih"),
  reason: z.string().min(5, "Alasan serah terima minimal 5 karakter"),
  condition: z.enum(assetConditions, {
    message: "Pilih kondisi aset saat ini",
  }),
  location: z.string().min(2, "Lokasi baru penempatan aset wajib diisi"),
  notes: z.string().optional().default(""),
  signerItName: z.string().min(2, "Nama penyerah (IT) wajib diisi"),
  signerItEmail: z.string().email("Email penyerah (IT) tidak valid"),
  signerSupervisorName: z.string().min(2, "Nama atasan/mengetahui wajib diisi"),
  signerSupervisorEmail: z.string().email("Email atasan tidak valid"),
});

export const assetHandoverSchema = handoverFormSchema;

export type HandoverFormValues = z.infer<typeof handoverFormSchema>;

export const declineSchema = z.object({
  reason: z
    .string()
    .min(
      10,
      "Alasan penolakan minimal 10 karakter agar dapat ditinjau oleh IT"
    ),
});

export type DeclineFormValues = z.infer<typeof declineSchema>;
