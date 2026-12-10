"use client";

import { motion } from "framer-motion";
import { AlertCircle, Calendar } from "lucide-react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

interface TicketTimelineStepProps {
    register: UseFormRegister<any>;
    errors: FieldErrors<any>;
    selectedDeadline: string;
    minDeadlineDate: string;
    deadlineWarning: string | null;
    isUrgent: boolean;
}

export function TicketTimelineStep({
    register,
    errors,
    selectedDeadline,
    minDeadlineDate,
    deadlineWarning,
    isUrgent,
}: TicketTimelineStepProps) {
    return (
        <motion.div
            key="step-timeline"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
        >
            <div className="space-y-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <Calendar size={20} className="text-primary" /> Timeline & Urgency
                </h2>
                <div>
                    <label className="block text-sm font-semibold mb-2">
                        Target Deadline <span className="text-red-500">*</span>
                    </label>
                    <input
                        {...register("deadline")}
                        type="date"
                        min={minDeadlineDate}
                        className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none"
                    />
                    {errors.deadline && (
                        <p className="text-red-500 text-xs mt-1">
                            {String(errors.deadline.message)}
                        </p>
                    )}

                    {deadlineWarning && (
                        <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-500/5 border border-red-200 dark:border-red-500/20">
                            <p className="text-xs font-bold text-red-600 flex items-center gap-1.5">
                                <AlertCircle size={14} />
                                {deadlineWarning}
                            </p>
                        </div>
                    )}

                    {!deadlineWarning && selectedDeadline && (
                        <p className="text-xs text-muted-foreground mt-2">
                            Perhitungan SLA berdasarkan <strong>hari kerja</strong> (Senin-Jumat, tidak termasuk hari libur nasional).
                        </p>
                    )}

                    {isUrgent && (
                        <div className="mt-4 p-4 rounded-xl bg-red-50 dark:bg-red-500/5 border border-red-100 dark:border-red-500/20">
                            <p className="text-xs font-bold text-red-600 mb-2">
                                Alasan Urgent (P1)
                            </p>
                            <textarea
                                {...register("urgentReason")}
                                rows={2}
                                placeholder="Kenapa deadline ini mendesak?"
                                className="w-full px-3 py-2 text-sm rounded-lg border border-red-100 outline-none"
                            />
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
