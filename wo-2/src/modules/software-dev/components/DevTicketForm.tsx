"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Code2 } from "lucide-react";
import {
    TicketAttachmentStep,
    TicketBasicStep,
    TicketFormShell,
    TicketMeetingStep,
    TicketTimelineStep,
    useTicketHolidays,
} from "@/modules/shared";
import {
    DEV_TASK_TYPES,
    devTicketSchema,
    type DevTicketFormValues,
} from "../schemas/dev-ticket.schema";
import { createDevTicket } from "../services/dev-ticket.service";

export function DevTicketForm() {
    const [step, setStep] = useState(1);
    const totalSteps = 5;
    const [files, setFiles] = useState<File[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const router = useRouter();

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        trigger,
        formState: { errors },
    } = useForm<DevTicketFormValues>({
        resolver: zodResolver(devTicketSchema),
        defaultValues: {
            taskType: "Bug Fix",
            meetingType: "Online",
            deadline: "",
            confirmSOP: false,
        },
    });

    const selectedDeadline = watch("deadline");
    const selectedMeetingType = watch("meetingType");
    const selectedTaskType = watch("taskType");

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
        let fieldsToValidate: (keyof DevTicketFormValues)[] = [];
        if (step === 1) {
            fieldsToValidate = ["title", "brand"];
        } else if (step === 2) {
            fieldsToValidate = ["taskType", "platform", "description"];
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

    const onSubmit = async (data: DevTicketFormValues) => {
        if (step < totalSteps) {
            await nextStep();
            return;
        }

        try {
            setIsUploading(true);
            await createDevTicket(data, isUrgent ? "P1" : "P2", files);
            alert("Tiket Software Development & Jadwal Meeting berhasil dibuat!");
            router.push("/dashboard");
        } catch (error: any) {
            console.error("Error submitting Dev WO:", error?.message || error);
            alert(
                "Gagal mengirim Tiket Software Development: " +
                    (error?.message || "Unknown error")
            );
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <TicketFormShell
            badgeLabel="Modul Software Development"
            badgeClassName="bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
            title="Buat Tiket Software Development"
            subtitle="Laporkan bug, ajukan fitur baru, maintenance sistem, atau pengembangan aplikasi baru."
            step={step}
            totalSteps={totalSteps}
            isUploading={isUploading}
            submitLabel="Kirim Tiket Dev"
            onPrev={prevStep}
            onNext={nextStep}
            onSubmit={handleSubmit(onSubmit)}
        >
            <AnimatePresence mode="wait">
                {step === 1 && (
                    <TicketBasicStep
                        register={register}
                        errors={errors}
                        titlePlaceholder="Contoh: Perbaikan Error Checkout API Payment"
                    />
                )}

                {step === 2 && (
                    <motion.div
                        key="step-dev-detail"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                    >
                        <div className="space-y-4">
                            <h2 className="text-xl font-bold flex items-center gap-2">
                                <Code2 size={20} className="text-blue-500" /> Detail Teknis Pekerjaan
                            </h2>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Tipe Pekerjaan <span className="text-red-500">*</span>
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {DEV_TASK_TYPES.map((type) => (
                                        <button
                                            key={type.id}
                                            type="button"
                                            onClick={() =>
                                                setValue("taskType", type.id)
                                            }
                                            className={`p-4 rounded-xl border-2 text-left transition-all ${
                                                selectedTaskType === type.id
                                                    ? "border-blue-500 bg-blue-500/5 text-blue-700 dark:text-blue-300"
                                                    : "border-border hover:border-zinc-300 dark:hover:border-zinc-700"
                                            }`}
                                        >
                                            <span className="text-sm font-bold block">
                                                {type.label}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {type.desc}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Platform <span className="text-red-500">*</span>
                                </label>
                                <input
                                    {...register("platform")}
                                    placeholder="Contoh: Web / Mobile / Database Internal / API"
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all"
                                />
                                {errors.platform && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.platform.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Deskripsi Lengkap / Brief{" "}
                                    <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    {...register("description")}
                                    rows={5}
                                    placeholder="Jelaskan secara detail masalah teknis, kebutuhan bisnis, atau spesifikasi fitur yang harus dikerjakan..."
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
                                />
                                {errors.description && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.description.message}
                                    </p>
                                )}
                            </div>

                            {selectedTaskType === "Bug Fix" && (
                                <>
                                    <div>
                                        <label className="block text-sm font-semibold mb-2">
                                            Modul yang Terkena
                                        </label>
                                        <input
                                            {...register("moduleAffected")}
                                            placeholder="Contoh: Modul Login, Halaman Dashboard, API Payment"
                                            className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold mb-2">
                                            Langkah Reproduksi Bug
                                        </label>
                                        <textarea
                                            {...register("reproductionSteps")}
                                            rows={4}
                                            placeholder={
                                                "Jelaskan langkah-langkah untuk mereproduksi bug:\n1. Buka halaman ...\n2. Klik tombol ...\n3. Muncul error ..."
                                            }
                                            className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
                                        />
                                    </div>
                                </>
                            )}

                            {selectedTaskType === "New Feature" && (
                                <div>
                                    <label className="block text-sm font-semibold mb-2">
                                        Alur Kerja / User Flow
                                    </label>
                                    <textarea
                                        {...register("userFlow")}
                                        rows={4}
                                        placeholder={
                                            "Jelaskan alur penggunaan fitur dari sisi pengguna:\n1. User membuka halaman ...\n2. User mengisi form ...\n3. Sistem memproses dan menampilkan ..."
                                        }
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
                                    />
                                </div>
                            )}

                            {selectedTaskType === "Maintenance" && (
                                <div>
                                    <label className="block text-sm font-semibold mb-2">
                                        Modul / Sistem yang Perlu Maintenance
                                    </label>
                                    <input
                                        {...register("moduleAffected")}
                                        placeholder="Contoh: Server Database, API Gateway, CMS Backend"
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all"
                                    />
                                </div>
                            )}

                            {selectedTaskType === "Develop New System" && (
                                <div>
                                    <label className="block text-sm font-semibold mb-2">
                                        Alur Kerja / User Flow Sistem Baru
                                    </label>
                                    <textarea
                                        {...register("userFlow")}
                                        rows={4}
                                        placeholder={
                                            "Jelaskan alur kerja sistem yang diinginkan:\n1. Admin login ke dashboard ...\n2. Admin bisa mengelola data ...\n3. User bisa melihat ..."
                                        }
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Kredensial / Akses{" "}
                                    <span className="text-zinc-400 font-normal">
                                        (Opsional)
                                    </span>
                                </label>
                                <textarea
                                    {...register("credentials")}
                                    rows={3}
                                    placeholder="URL staging, login test, atau akses lain yang diperlukan tim dev..."
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                    Info ini hanya dapat dilihat oleh tim IT.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}

                {step === 3 && (
                    <TicketMeetingStep
                        register={register}
                        errors={errors}
                        selectedMeetingType={selectedMeetingType}
                        onSelectMeetingType={(type) =>
                            setValue("meetingType", type)
                        }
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
                        helperText="Lampirkan screenshot error, diagram alur, atau spesifikasi teknis (gambar, PDF, Word)."
                    />
                )}
            </AnimatePresence>
        </TicketFormShell>
    );
}
