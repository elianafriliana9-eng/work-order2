"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  X,
  Wrench,
  HardDrive,
  Cpu,
  AlertCircle,
  Loader2,
  Send,
} from "lucide-react";
import {
  repairTicketFormSchema,
  type RepairTicketFormValues,
  hardwareIssueTypes,
  softwareIssueTypes,
  repairPriorities,
} from "../schemas/asset-inventory.schema";
import type { Asset } from "../types/asset";

interface AssetRepairModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: RepairTicketFormValues) => Promise<void> | void;
  assets: Asset[];
  preselectedAsset?: Asset | null;
  defaultReporterName?: string;
  defaultReporterEmail?: string;
  isAdminMode?: boolean;
}

export function AssetRepairModal({
  isOpen,
  onClose,
  onSubmit,
  assets,
  preselectedAsset,
  defaultReporterName = "",
  defaultReporterEmail = "",
  isAdminMode = true,
}: AssetRepairModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(repairTicketFormSchema),
    defaultValues: {
      assetId: preselectedAsset?.id || "",
      repairCategory: "Hardware" as const,
      issueType: hardwareIssueTypes[0] as string,
      issueTitle: "",
      issueDescription: "",
      priority: "P2" as const,
      reportedBy: defaultReporterName || preselectedAsset?.currentPic || "",
      reportedByEmail:
        defaultReporterEmail || preselectedAsset?.currentPicEmail || "",
      assignedTechnician: "",
      vendorOrServiceCenter: "Internal IT Support",
      estimatedCost: 0,
    },
  });

  const selectedCategory = watch("repairCategory");
  const issueOptions =
    selectedCategory === "Hardware" ? hardwareIssueTypes : softwareIssueTypes;

  useEffect(() => {
    if (isOpen) {
      reset({
        assetId: preselectedAsset?.id || assets[0]?.id || "",
        repairCategory: "Hardware",
        issueType: hardwareIssueTypes[0],
        issueTitle: "",
        issueDescription: "",
        priority: "P2",
        reportedBy: defaultReporterName || preselectedAsset?.currentPic || "",
        reportedByEmail:
          defaultReporterEmail || preselectedAsset?.currentPicEmail || "",
        assignedTechnician: "",
        vendorOrServiceCenter: "Internal IT Support",
        estimatedCost: 0,
      });
    }
  }, [
    isOpen,
    preselectedAsset,
    assets,
    defaultReporterName,
    defaultReporterEmail,
    reset,
  ]);

  useEffect(() => {
    const valid = (issueOptions as readonly string[]).includes(
      watch("issueType")
    );
    if (!valid) {
      setValue("issueType", issueOptions[0]);
    }
  }, [selectedCategory, issueOptions, setValue, watch]);

  if (!isOpen) return null;

  const handleFormSubmit = async (values: RepairTicketFormValues) => {
    try {
      setIsSubmitting(true);
      await onSubmit(values);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/80 dark:bg-zinc-800/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Wrench size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                Buat Tiket Perbaikan Aset
              </h2>
              <p className="text-xs text-muted-foreground">
                Laporkan kendala Hardware atau Software untuk pelacakan perbaikan terpusat.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          className="flex-1 overflow-y-auto p-5 space-y-4 text-xs"
        >
          {/* Asset selector */}
          <div>
            <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Pilih Aset <span className="text-red-500">*</span>
            </label>
            <select
              {...register("assetId")}
              disabled={isSubmitting}
              className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            >
              <option value="">-- Pilih Aset Inventaris --</option>
              {assets
                .filter((a) => a.status !== "Afkir")
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.assetTag}] {a.name} — {a.brand || a.brandModel} (PIC:{" "}
                    {a.currentPic || "Gudang"})
                  </option>
                ))}
            </select>
            {errors.assetId && (
              <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.assetId.message}
              </p>
            )}
          </div>

          {/* Repair Category: Hardware vs Software */}
          <div>
            <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
              Kategori Perbaikan <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  id: "Hardware" as const,
                  label: "Hardware",
                  desc: "Layar, baterai, keyboard, RAM/SSD, printer, switch, fisik",
                  icon: HardDrive,
                  activeClass:
                    "border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300",
                },
                {
                  id: "Software" as const,
                  label: "Software",
                  desc: "OS crash, aplikasi, driver, virus, lisensi, VPN/email",
                  icon: Cpu,
                  activeClass:
                    "border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300",
                },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setValue("repairCategory", cat.id)}
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-start gap-3 ${
                    selectedCategory === cat.id
                      ? cat.activeClass
                      : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                  }`}
                >
                  <cat.icon size={20} className="shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-sm">{cat.label}</div>
                    <div className="text-[11px] opacity-80 leading-snug">
                      {cat.desc}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Issue Type & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Jenis Kendala ({selectedCategory}){" "}
                <span className="text-red-500">*</span>
              </label>
              <select
                {...register("issueType")}
                disabled={isSubmitting}
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl font-medium"
              >
                {issueOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Prioritas <span className="text-red-500">*</span>
              </label>
              <select
                {...register("priority")}
                disabled={isSubmitting}
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl font-bold"
              >
                {repairPriorities.map((p) => (
                  <option key={p} value={p}>
                    {p === "P1"
                      ? "P1 - Urgent / Kritis"
                      : p === "P2"
                      ? "P2 - Normal"
                      : "P3 - Rendah"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Issue Title */}
          <div>
            <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Judul Kendala <span className="text-red-500">*</span>
            </label>
            <input
              {...register("issueTitle")}
              disabled={isSubmitting}
              placeholder={
                selectedCategory === "Hardware"
                  ? "Contoh: Baterai Laptop Drop Cepat & Charger Tidak Mengisi"
                  : "Contoh: Windows Blue Screen Saat Membuka Aplikasi Akuntansi"
              }
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            />
            {errors.issueTitle && (
              <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.issueTitle.message}
              </p>
            )}
          </div>

          {/* Issue Description */}
          <div>
            <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Kronologi & Detail Kerusakan <span className="text-red-500">*</span>
            </label>
            <textarea
              {...register("issueDescription")}
              disabled={isSubmitting}
              rows={3}
              placeholder="Jelaskan gejala kerusakan, pesan error yang muncul, sejak kapan terjadi, dan dampaknya terhadap pekerjaan..."
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 resize-none"
            />
            {errors.issueDescription && (
              <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.issueDescription.message}
              </p>
            )}
          </div>

          {/* Reporter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Nama Pelapor <span className="text-red-500">*</span>
              </label>
              <input
                {...register("reportedBy")}
                disabled={isSubmitting}
                placeholder="Nama Karyawan / PIC"
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
              {errors.reportedBy && (
                <p className="text-[11px] text-red-500 mt-1">
                  {errors.reportedBy.message}
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Email Pelapor
              </label>
              <input
                type="email"
                {...register("reportedByEmail")}
                disabled={isSubmitting}
                placeholder="nama@perusahaan.id"
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              />
            </div>
          </div>

          {/* Admin-only technician & cost fields */}
          {isAdminMode && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Teknisi Penanggung Jawab
                </label>
                <input
                  {...register("assignedTechnician")}
                  disabled={isSubmitting}
                  placeholder="Contoh: Dedi (IT Support)"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Vendor / Service Center
                </label>
                <input
                  {...register("vendorOrServiceCenter")}
                  disabled={isSubmitting}
                  placeholder="Internal IT / Vendor Resmi"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Estimasi Biaya (IDR)
                </label>
                <input
                  type="number"
                  {...register("estimatedCost")}
                  disabled={isSubmitting}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                />
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {isSubmitting ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}
              Buat Tiket Perbaikan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
