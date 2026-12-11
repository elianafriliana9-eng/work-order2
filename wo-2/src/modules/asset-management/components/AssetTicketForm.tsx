"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  Cpu,
  FileUp,
  HardDrive,
  Laptop,
  Loader2,
  PackagePlus,
  Send,
  Wrench,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ALLOWED_ATTACHMENT_TYPES } from "@/modules/shared";
import {
  ASSET_REQUEST_TYPES,
  assetTicketSchema,
  type AssetRequestType,
  type AssetTicketFormValues,
} from "../schemas/asset-ticket.schema";
import {
  assetCategories,
  assetConditions,
  hardwareIssueTypes,
  softwareIssueTypes,
} from "../schemas/asset-inventory.schema";
import { createAssetTicket } from "../services/asset-ticket.service";
import { fetchAssetsFromDb } from "../services/asset-db.service";
import type { Asset } from "../types/asset";

const SERVICE_CARD_STYLE: Record<
  AssetRequestType,
  { icon: any; active: string; iconColor: string }
> = {
  "Perbaikan Hardware": {
    icon: HardDrive,
    active:
      "border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 shadow-sm",
    iconColor: "text-orange-500",
  },
  "Perbaikan Software": {
    icon: Cpu,
    active:
      "border-blue-500 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 shadow-sm",
    iconColor: "text-blue-500",
  },
  "Pengadaan Baru": {
    icon: PackagePlus,
    active:
      "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 shadow-sm",
    iconColor: "text-emerald-500",
  },
  "Mutasi / Pengembalian": {
    icon: ArrowRightLeft,
    active:
      "border-violet-500 bg-violet-50/70 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 shadow-sm",
    iconColor: "text-violet-500",
  },
};

export function AssetTicketForm() {
  const router = useRouter();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(assetTicketSchema),
    defaultValues: {
      assetRequestType: "Perbaikan Hardware" as AssetRequestType,
      title: "",
      priority: "P2" as const,
      reporterName: "",
      reporterEmail: "",
      divisionLocation: "",
      assetId: "",
      assetCategory: "Laptop" as const,
      issueType: hardwareIssueTypes[0] as string,
      requestedSpecs: "",
      neededDate: "",
      targetPic: "",
      currentCondition: "Baik" as const,
      description: "",
    },
  });

  const requestType = watch("assetRequestType") as AssetRequestType;
  const selectedAssetId = watch("assetId");

  const isHardwareRepair = requestType === "Perbaikan Hardware";
  const isSoftwareRepair = requestType === "Perbaikan Software";
  const isRepair = isHardwareRepair || isSoftwareRepair;
  const isProcurement = requestType === "Pengadaan Baru";
  const isTransfer = requestType === "Mutasi / Pengembalian";

  const issueOptions = isHardwareRepair
    ? hardwareIssueTypes
    : softwareIssueTypes;

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) || null,
    [assets, selectedAssetId]
  );

  // Load current user & inventory assets from Supabase
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        const [{ data: authData }, dbAssets] = await Promise.all([
          supabase.auth.getUser(),
          fetchAssetsFromDb().catch(() => [] as Asset[]),
        ]);

        if (!mounted) return;

        if (authData.user) {
          const fullName =
            authData.user.user_metadata?.full_name ||
            authData.user.email?.split("@")[0] ||
            "";
          setValue("reporterName", fullName);
          setValue("reporterEmail", authData.user.email || "");
        }

        setAssets(dbAssets.filter((a) => a.status !== "Afkir"));
      } finally {
        if (mounted) setLoadingAssets(false);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, [setValue]);

  // Keep issueType in sync when toggling Hardware <-> Software
  useEffect(() => {
    if (isHardwareRepair) {
      setValue("issueType", hardwareIssueTypes[0]);
    } else if (isSoftwareRepair) {
      setValue("issueType", softwareIssueTypes[0]);
    } else {
      setValue("issueType", "");
    }
  }, [isHardwareRepair, isSoftwareRepair, setValue]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const incoming = Array.from(e.target.files).filter((file) => {
      if (
        !(ALLOWED_ATTACHMENT_TYPES as readonly string[]).includes(file.type)
      ) {
        alert(
          `File ${file.name} ditolak. Gunakan gambar (JPG/PNG), PDF, atau Word.`
        );
        return false;
      }
      return true;
    });
    if (incoming.length > 0) {
      setFiles((prev) => [...prev, ...incoming]);
    }
  };

  const onSubmit = async (values: AssetTicketFormValues) => {
    try {
      setIsSubmitting(true);
      const result = await createAssetTicket(values, assets, files);
      const msg = result.repairTicketNumber
        ? `Tiket Manajemen Aset & Track Perbaikan (${result.repairTicketNumber}) berhasil dikirim!`
        : "Tiket Manajemen Aset berhasil dikirim ke Tim IT!";
      alert(msg);
      router.push("/dashboard/asset");
    } catch (err: any) {
      console.error("Failed submitting asset ticket:", err);
      alert("Gagal mengirim tiket: " + (err?.message || "Unknown error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 pb-20">
      {/* Top Navbar */}
      <nav className="fixed top-0 z-50 w-full glass border-b border-border">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <Link href="/dashboard" className="flex items-center">
            <Image
              src="/logo.png"
              alt="Digital Technology"
              width={260}
              height={65}
              className="h-12 w-auto object-contain"
            />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/new-ticket"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              <ArrowLeft size={15} /> Pilih Kategori Lain
            </Link>
            <Link
              href="/dashboard/asset"
              className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Aset Saya
            </Link>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 sm:px-6 pt-28 max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 mb-3">
              <Boxes size={13} /> IT Asset Service Desk
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
              Form Tiket Manajemen Aset
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Langsung isi kebutuhan perbaikan Hardware/Software, pengadaan perangkat baru, atau mutasi aset tanpa langkah berbelit.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Card 1: Pilih Layanan Manajemen Aset */}
          <section className="bg-white dark:bg-zinc-900 rounded-3xl border border-border shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h2 className="text-base font-bold">Pilih Jenis Layanan Aset</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ASSET_REQUEST_TYPES.map((item) => {
                const cfg = SERVICE_CARD_STYLE[item.id];
                const Icon = cfg.icon;
                const isActive = requestType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setValue("assetRequestType", item.id)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 ${
                      isActive
                        ? cfg.active
                        : "border-border hover:border-zinc-300 dark:hover:border-zinc-700"
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-white dark:bg-zinc-800 border border-border shrink-0">
                      <Icon size={20} className={cfg.iconColor} />
                    </div>
                    <div>
                      <div className="text-sm font-bold">{item.label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 leading-snug">
                        {item.shortDesc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Card 2: Detail Aset & Permintaan (Dinamis sesuai Layanan) */}
          <section className="bg-white dark:bg-zinc-900 rounded-3xl border border-border shadow-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h2 className="text-base font-bold">
                {isRepair
                  ? `Detail Perangkat & Kendala (${
                      isHardwareRepair ? "Hardware" : "Software"
                    })`
                  : isProcurement
                  ? "Detail Pengadaan Aset Baru"
                  : "Detail Mutasi / Pengembalian Aset"}
              </h2>
            </div>

            {/* Asset Selector (for Repairs & Transfer) */}
            {(isRepair || isTransfer) && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">
                      Pilih Aset dari Inventaris
                    </label>
                    <select
                      {...register("assetId")}
                      onChange={(e) => {
                        setValue("assetId", e.target.value);
                        const found = assets.find(
                          (a) => a.id === e.target.value
                        );
                        if (found) {
                          setValue("assetCategory", found.category);
                          setValue("divisionLocation", found.location);
                          setValue("currentCondition", found.condition);
                        }
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">
                        {loadingAssets
                          ? "Memuat daftar aset..."
                          : "-- Pilih Aset (Opsional jika belum terdaftar) --"}
                      </option>
                      {assets.map((a) => (
                        <option key={a.id} value={a.id}>
                          [{a.assetTag}] {a.name} — {a.brand || a.brandModel}
                        </option>
                      ))}
                    </select>
                  </div>

                  {isRepair ? (
                    <div>
                      <label className="block text-sm font-semibold mb-1.5">
                        Jenis Kendala ({isHardwareRepair ? "Hardware" : "Software"}){" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <select
                        {...register("issueType")}
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {issueOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {errors.issueType && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.issueType.message}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-semibold mb-1.5">
                        Kondisi Fisik Saat Ini
                      </label>
                      <select
                        {...register("currentCondition")}
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {assetConditions.map((cond) => (
                          <option key={cond} value={cond}>
                            {cond}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Selected Asset Quick Info Preview */}
                {selectedAsset && (
                  <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <Laptop size={16} />
                      </div>
                      <div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100">
                          {selectedAsset.assetTag} • {selectedAsset.name}
                        </div>
                        <div className="text-muted-foreground">
                          Merek: <strong>{selectedAsset.brand || "-"}</strong> • Tahun{" "}
                          <strong>{selectedAsset.purchaseYear || "-"}</strong> • Kondisi:{" "}
                          <strong>{selectedAsset.condition}</strong>
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      SN: {selectedAsset.serialNumber}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Transfer-specific Target PIC */}
            {isTransfer && (
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  PIC Penerima Baru / Tujuan Pengembalian{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("targetPic")}
                  placeholder="Contoh: Siti Rahma (Divisi Finance) atau Gudang IT"
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {errors.targetPic && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.targetPic.message}
                  </p>
                )}
              </div>
            )}

            {/* Procurement-specific fields */}
            {isProcurement && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Jenis Aset yang Diajukan{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register("assetCategory")}
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {assetCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Target Tanggal Dibutuhkan{" "}
                    <span className="text-muted-foreground font-normal">
                      (Opsional)
                    </span>
                  </label>
                  <input
                    type="date"
                    {...register("neededDate")}
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold mb-1.5">
                    Spesifikasi / Merek yang Diinginkan{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("requestedSpecs")}
                    placeholder="Contoh: Laptop RAM 16GB SSD 512GB untuk staf desain / Monitor 27 inch IPS"
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {errors.requestedSpecs && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.requestedSpecs.message}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Common Title & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold mb-1.5">
                  Judul Singkat <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("title")}
                  placeholder={
                    isHardwareRepair
                      ? "Contoh: Keyboard Laptop Beberapa Tombol Tidak Berfungsi"
                      : isSoftwareRepair
                      ? "Contoh: Windows Blue Screen / Aplikasi ERP Gagal Login"
                      : isProcurement
                      ? "Contoh: Pengadaan Laptop Karyawan Baru Marketing"
                      : "Contoh: Pengembalian Laptop Resign / Mutasi Monitor"
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {errors.title && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Tingkat Urgensi <span className="text-red-500">*</span>
                </label>
                <select
                  {...register("priority")}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="P1">P1 — Mendesak (Kerja Terhenti)</option>
                  <option value="P2">P2 — Normal</option>
                  <option value="P3">P3 — Bisa Dijadwalkan</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                {isRepair
                  ? "Kronologi & Gejala Kerusakan"
                  : "Keterangan & Alasan Permintaan"}{" "}
                <span className="text-red-500">*</span>
              </label>
              <textarea
                {...register("description")}
                rows={4}
                placeholder={
                  isRepair
                    ? "Ceritakan gejala kerusakan, pesan error yang muncul, sejak kapan terjadi..."
                    : "Jelaskan alasan pengajuan, jumlah unit, atau catatan serah terima..."
                }
                className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              />
              {errors.description && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.description.message}
                </p>
              )}
            </div>
          </section>

          {/* Card 3: Pelapor, Lokasi & Foto Bukti */}
          <section className="bg-white dark:bg-zinc-900 rounded-3xl border border-border shadow-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
              <h2 className="text-base font-bold">
                Identitas Pelapor & Lampiran Foto (Opsional)
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Nama Pelapor / PIC <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("reporterName")}
                  placeholder="Nama Lengkap Anda"
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {errors.reporterName && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.reporterName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Divisi / Lokasi Ruangan <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("divisionLocation")}
                  placeholder="Contoh: Head Office Lt. 2 - Divisi Finance"
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {errors.divisionLocation && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.divisionLocation.message}
                  </p>
                )}
              </div>
            </div>

            {/* Optional Photo Upload */}
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                Foto Kondisi Perangkat / Screenshot Error{" "}
                <span className="text-muted-foreground font-normal">
                  (Opsional)
                </span>
              </label>
              <div className="border-2 border-dashed border-border rounded-2xl p-6 text-center relative hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                <input
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  disabled={isSubmitting}
                  className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
                />
                <FileUp size={24} className="mx-auto text-muted-foreground mb-2" />
                <p className="text-xs font-bold">
                  Klik atau tarik file untuk upload foto / dokumen pendukung
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  JPG, PNG, PDF, atau Word
                </p>
              </div>

              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                    <CheckCircle2 size={14} /> {files.length} file terlampir
                  </p>
                  {files.map((file, idx) => (
                    <div
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-border text-xs"
                    >
                      <span className="truncate font-medium">{file.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setFiles((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-red-500 hover:underline font-bold ml-3 shrink-0"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Bar */}
            <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Wrench size={14} className="text-emerald-500 shrink-0" />
                {isRepair
                  ? "Tiket perbaikan langsung masuk ke antrian IT Support & dapat dilacak progresnya."
                  : "Permintaan aset akan diverifikasi oleh tim IT Asset Management."}
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-md"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Mengirim...
                  </>
                ) : (
                  <>
                    <Send size={16} /> Kirim Tiket Manajemen Aset
                  </>
                )}
              </button>
            </div>
          </section>
        </form>
      </main>
    </div>
  );
}
