"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, PenTool } from "lucide-react";
import {
    TicketAttachmentStep,
    TicketBasicStep,
    TicketFormShell,
    TicketMeetingStep,
    TicketTimelineStep,
    useTicketHolidays,
} from "@/modules/shared";
import {
    designTicketSchema,
    type DesignTicketFormValues,
} from "../schemas/design-ticket.schema";
import { createDesignTicket } from "../services/design-ticket.service";
import { ColorPicker } from "./ColorPicker";

export function DesignTicketForm() {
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
    } = useForm<DesignTicketFormValues>({
        resolver: zodResolver(designTicketSchema),
        defaultValues: {
            meetingType: "Online",
            deadline: "",
            primaryColor: "",
            secondaryColor: "",
            tertiaryColor: "",
            confirmSOP: false,
        },
    });

    const selectedDeadline = watch("deadline");
    const selectedMeetingType = watch("meetingType");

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
        let fieldsToValidate: (keyof DesignTicketFormValues)[] = [];
        if (step === 1) {
            fieldsToValidate = ["title", "brand"];
        } else if (step === 2) {
            fieldsToValidate = [
                "concept",
                "primaryColor",
                "secondaryColor",
                "description",
                "dimension",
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

    const onSubmit = async (data: DesignTicketFormValues) => {
        if (step < totalSteps) {
            await nextStep();
            return;
        }

        try {
            setIsUploading(true);
            await createDesignTicket(data, isUrgent ? "P1" : "P2", files);
            alert("Tiket Design & Jadwal Meeting berhasil dibuat!");
            router.push("/dashboard");
        } catch (error: any) {
            console.error("Error submitting Design WO:", error?.message || error);
            alert("Gagal mengirim Tiket Design: " + (error?.message || "Unknown error"));
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <TicketFormShell
            badgeLabel="Modul Ticketing Design"
            badgeClassName="bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300"
            title="Buat Tiket Creative Design"
            subtitle="Lengkapi konsep visual, palet warna, brief materi, dan jadwal diskusi dengan tim Design."
            step={step}
            totalSteps={totalSteps}
            isUploading={isUploading}
            submitLabel="Kirim Tiket Design"
            onPrev={prevStep}
            onNext={nextStep}
            onSubmit={handleSubmit(onSubmit)}
        >
            <AnimatePresence mode="wait">
                {step === 1 && (
                    <TicketBasicStep
                        register={register}
                        errors={errors}
                        titlePlaceholder="Contoh: Revisi Banner Promo Akhir Tahun Website"
                    />
                )}

                {step === 2 && (
                    <motion.div
                        key="step-design-detail"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                    >
                        <div className="space-y-4">
                            <h2 className="text-xl font-bold flex items-center gap-2">
                                <PenTool size={20} className="text-pink-500" /> Detail Brief Design
                            </h2>

                            <div className="p-5 rounded-2xl bg-indigo-50 dark:bg-indigo-500/5 border border-indigo-100 dark:border-indigo-500/20">
                                <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300 mb-3 flex items-center gap-2">
                                    <CheckCircle2 size={14} />
                                    Contoh Pengisian Detail Design
                                </p>
                                <div className="space-y-2 text-[11px] text-indigo-600 dark:text-indigo-400 leading-relaxed">
                                    <p>
                                        <strong className="text-indigo-800 dark:text-indigo-200">
                                            Konsep:
                                        </strong>{" "}
                                        Desain minimalis elegan dengan nuansa premium untuk banner promo akhir tahun. Menggabungkan elemen garis tipis dan tipografi modern.
                                    </p>
                                    <p>
                                        <strong className="text-indigo-800 dark:text-indigo-200">
                                            Warna Primer:
                                        </strong>{" "}
                                        #1A365D (Biru Navy) — sebagai warna dominan background
                                    </p>
                                    <p>
                                        <strong className="text-indigo-800 dark:text-indigo-200">
                                            Warna Sekunder:
                                        </strong>{" "}
                                        #FFD700 (Emas) — untuk aksen dan highlight
                                    </p>
                                    <p>
                                        <strong className="text-indigo-800 dark:text-indigo-200">
                                            Brief / Materi:
                                        </strong>{" "}
                                        Pembuatan Video display untuk pricelist, orientasi portrait left, warna dominan terlampir dengan daftar produk A = 150.000, produk B = 200.000, setiap slide berdurasi 5-7 detik, slide pertama logo dan ucapan welcome.
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Konsep <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    {...register("concept")}
                                    rows={3}
                                    placeholder="Jelaskan konsep desain yang diinginkan. Contoh: Desain minimalis elegan dengan nuansa premium..."
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
                                />
                                {errors.concept && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.concept.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Warna Primer <span className="text-red-500">*</span>
                                </label>
                                <ColorPicker
                                    value={watch("primaryColor") || ""}
                                    onChange={(v) => setValue("primaryColor", v)}
                                    placeholder="#1A365D atau Biru Navy"
                                />
                                {errors.primaryColor && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.primaryColor.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Warna Sekunder <span className="text-red-500">*</span>
                                </label>
                                <ColorPicker
                                    value={watch("secondaryColor") || ""}
                                    onChange={(v) => setValue("secondaryColor", v)}
                                    placeholder="#FFD700 atau Emas"
                                />
                                {errors.secondaryColor && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.secondaryColor.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Warna Tersier{" "}
                                    <span className="text-zinc-400 font-normal">
                                        (Opsional)
                                    </span>
                                </label>
                                <ColorPicker
                                    value={watch("tertiaryColor") || ""}
                                    onChange={(v) => setValue("tertiaryColor", v)}
                                    placeholder="#FFFFFF atau Bebas"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Brief / Materi <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    {...register("description")}
                                    rows={5}
                                    placeholder="Jelaskan secara detail materi/brief yang perlu dikerjakan. Sertakan informasi platform, dimensi, dan elemen-elemen yang harus ada..."
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
                                />
                                {errors.description && (
                                    <p className="text-red-500 text-xs mt-1">
                                        {errors.description.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold mb-2">
                                    Dimensi / Ukuran{" "}
                                    <span className="text-zinc-400 font-normal">
                                        (Opsional)
                                    </span>
                                </label>
                                <input
                                    {...register("dimension")}
                                    placeholder="Contoh: 1080x1080px (Instagram)"
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none"
                                />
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
                    />
                )}
            </AnimatePresence>
        </TicketFormShell>
    );
}
