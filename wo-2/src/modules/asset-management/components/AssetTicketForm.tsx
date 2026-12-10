"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Boxes, Cpu, HardDrive } from "lucide-react";
import {
  TicketAttachmentStep,
  TicketBasicStep,
  TicketFormShell,
  TicketMeetingStep,
  TicketTimelineStep,
  useTicketHolidays,
} from "@/modules/shared";
import {
  ASSET_REQUEST_TYPES,
  assetTicketSchema,
  type AssetTicketFormValues,
} from "../schemas/asset-ticket.schema";
import {
  assetCategories,
  hardwareIssueTypes,
  softwareIssueTypes,
} from "../schemas/asset-inventory.schema";
import { createAssetTicket } from "../services/asset-ticket.service";
import { fetchAssetsFromDb } from "../services/asset-db.service";
import type { Asset } from "../types/asset";

export function AssetTicketForm() {
  const [step, setStep] = useState(1);
  const totalSteps = 5;
  const [files, setFiles] = useState<File[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchAssetsFromDb()
      .then((rows) => setAssets(rows.filter((a) => a.status !== "Afkir")))
      .catch((err) => console.error("Failed to fetch assets from DB:", err));
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<AssetTicketFormValues>({
    resolver: zodResolver(assetTicketSchema),
    defaultValues: {
      assetRequestType: "Perbaikan Hardware",
      assetId: "",
      issueType: hardwareIssueTypes[0],
      assetCategory: "Laptop",
      meetingType: "Online",
      deadline: "",
      confirmSOP: false,
    },
  });

  const selectedDeadline = watch("deadline");
  const selectedMeetingType = watch("meetingType");
  const selectedRequestType = watch("assetRequestType");

  const isHardwareRepair = selectedRequestType === "Perbaikan Hardware";
  const isSoftwareRepair = selectedRequestType === "Perbaikan Software";
  const isRepair = isHardwareRepair || isSoftwareRepair;
  const issueOptions = isHardwareRepair
    ? hardwareIssueTypes
    : softwareIssueTypes;

  useEffect(() => {
    if (isHardwareRepair) {
      setValue("issueType", hardwareIssueTypes[0]);
    } else if (isSoftwareRepair) {
      setValue("issueType", softwareIssueTypes[0]);
    }
  }, [isHardwareRepair, isSoftwareRepair, setValue]);

  const handleDefaultDeadline = useCallback(
    (defaultDate: string) => {
      setValue("deadline", defaultDate);
    },
    [setValue]
  );

  const { isUrgent, deadlineWarning, minDeadlineDate } = useTicketHolidays(
    selectedDeadline,
    handleDefaultDeadline
  );

  const nextStep = async () => {
    let fieldsToValidate: (keyof AssetTicketFormValues)[] = [];
    if (step === 1) {
      fieldsToValidate = ["title", "brand"];
    } else if (step === 2) {
      fieldsToValidate = [
        "assetRequestType",
        "assetCategory",
        "usagePurpose",
        "description",
      ];
    } else if (step === 3) {
      fieldsToValidate = ["meetingType", "meetingDate"];
    } else if (step === 4) {
      fieldsToValidate = ["deadline", "urgentReason"];
    }

    const isStepValid = await trigger(fieldsToValidate);
    if (isStepValid) {
      setStep((s) => Math.min(s + 1, totalSteps));
    }
  };

  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  const onSubmit = async (data: AssetTicketFormValues) => {
    if (step < totalSteps) {
      await nextStep();
      return;
    }

    try {
      setIsUploading(true);
      await createAssetTicket(data, isUrgent ? "P1" : "P2", files);
      alert("Tiket Manajemen Aset & Perbaikan berhasil dibuat!");
      router.push("/dashboard/asset");
    } catch (error: any) {
      console.error("Error submitting Asset WO:", error?.message || error);
      alert(
        "Gagal mengirim Tiket Manajemen Aset: " +
          (error?.message || "Unknown error")
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <TicketFormShell
      badgeLabel="Modul Manajemen Aset & Perbaikan"
      badgeClassName="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
      title="Buat Tiket Aset & Perbaikan"
      subtitle="Ajukan tiket perbaikan Hardware / Software, pengadaan perangkat baru, atau mutasi inventaris."
      step={step}
      totalSteps={totalSteps}
      isUploading={isUploading}
      submitLabel="Kirim Tiket Aset"
      onPrev={prevStep}
      onNext={nextStep}
      onSubmit={handleSubmit(onSubmit)}
    >
      <AnimatePresence mode="wait">
        {step === 1 && (
          <TicketBasicStep
            register={register}
            errors={errors}
            titlePlaceholder="Contoh: Perbaikan Layar Laptop Flicker / Instalasi Software ERP"
          />
        )}

        {step === 2 && (
          <motion.div
            key="step-asset-detail"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Boxes size={20} className="text-emerald-500" /> Detail Permintaan / Perbaikan Aset
              </h2>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Tipe Permintaan <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ASSET_REQUEST_TYPES.map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setValue("assetRequestType", type.id)}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        selectedRequestType === type.id
                          ? type.id === "Perbaikan Hardware"
                            ? "border-orange-500 bg-orange-500/5 text-orange-700 dark:text-orange-300"
                            : type.id === "Perbaikan Software"
                            ? "border-blue-500 bg-blue-500/5 text-blue-700 dark:text-blue-300"
                            : "border-emerald-500 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
                          : "border-border hover:border-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <span className="text-sm font-bold flex items-center gap-1.5">
                        {type.id === "Perbaikan Hardware" && (
                          <HardDrive size={15} />
                        )}
                        {type.id === "Perbaikan Software" && <Cpu size={15} />}
                        {type.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground block mt-0.5">
                        {type.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {isRepair && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-border">
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Pilih Aset yang Bermasalah
                    </label>
                    <select
                      {...register("assetId")}
                      onChange={(e) => {
                        setValue("assetId", e.target.value);
                        const found = assets.find((a) => a.id === e.target.value);
                        if (found) {
                          setValue("assetCategory", found.category);
                          setValue("location", found.location);
                        }
                      }}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-white dark:bg-zinc-900 outline-none focus:ring-2 focus:ring-primary text-sm"
                    >
                      <option value="">-- Pilih dari Inventaris Aset --</option>
                      {assets.map((a) => (
                        <option key={a.id} value={a.id}>
                          [{a.assetTag}] {a.name} ({a.brand || a.brandModel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Jenis Kendala ({isHardwareRepair ? "Hardware" : "Software"})
                    </label>
                    <select
                      {...register("issueType")}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-white dark:bg-zinc-900 outline-none focus:ring-2 focus:ring-primary text-sm"
                    >
                      {issueOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Jenis Aset <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register("assetCategory")}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all"
                  >
                    {assetCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {errors.assetCategory && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.assetCategory.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Lokasi / Divisi{" "}
                    <span className="text-zinc-400 font-normal">(Opsional)</span>
                  </label>
                  <input
                    {...register("location")}
                    placeholder="Contoh: HQ Lt. 3 - Divisi Finance"
                    className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  {isRepair ? "Dampak ke Pekerjaan" : "Tujuan Penggunaan"}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("usagePurpose")}
                  placeholder={
                    isRepair
                      ? "Contoh: Laptop tidak bisa menyala sehingga menghambat deadline laporan"
                      : "Contoh: Operasional harian staf desain / pengganti unit rusak"
                  }
                  className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all"
                />
                {errors.usagePurpose && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.usagePurpose.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  {isRepair
                    ? "Kronologi & Gejala Kerusakan"
                    : "Deskripsi Detail & Spesifikasi"}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  {...register("description")}
                  rows={5}
                  placeholder={
                    isRepair
                      ? "Jelaskan gejala kerusakan hardware/software, pesan error yang muncul, kapan mulai terjadi, dan langkah yang sudah dicoba..."
                      : "Jelaskan spesifikasi yang dibutuhkan, kode aset, atau detail penerima..."
                  }
                  className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
                />
                {errors.description && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.description.message}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <TicketMeetingStep
            register={register}
            errors={errors}
            selectedMeetingType={selectedMeetingType}
            onSelectMeetingType={(type) => setValue("meetingType", type)}
          />
        )}

        {step === 4 && (
          <TicketTimelineStep
            register={register}
            errors={errors}
            selectedDeadline={selectedDeadline}
            minDeadlineDate={minDeadlineDate}
            deadlineWarning={deadlineWarning}
            isUrgent={isUrgent}
          />
        )}

        {step === 5 && (
          <TicketAttachmentStep
            register={register}
            errors={errors}
            files={files}
            isUploading={isUploading}
            onAddFiles={(incoming) =>
              setFiles((prev) => [...prev, ...incoming])
            }
            onRemoveFile={(index) =>
              setFiles((prev) => prev.filter((_, i) => i !== index))
            }
            helperText="Lampirkan foto kondisi fisik perangkat, screenshot error software, atau dokumen pendukung."
          />
        )}
      </AnimatePresence>
    </TicketFormShell>
  );
}
