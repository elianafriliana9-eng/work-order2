"use client";

import { motion } from "framer-motion";
import { Layout } from "lucide-react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { BRAND_OPTIONS } from "../constants/brands";

interface TicketBasicStepProps {
    register: UseFormRegister<any>;
    errors: FieldErrors<any>;
    titlePlaceholder: string;
}

export function TicketBasicStep({
    register,
    errors,
    titlePlaceholder,
}: TicketBasicStepProps) {
    return (
        <motion.div
            key="step-basic"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
        >
            <div className="space-y-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <Layout size={20} className="text-primary" /> Informasi Dasar
                </h2>
                <div className="grid grid-cols-1 gap-6">
                    <div>
                        <label className="block text-sm font-semibold mb-2">
                            Judul Pekerjaan <span className="text-red-500">*</span>
                        </label>
                        <input
                            {...register("title")}
                            placeholder={titlePlaceholder}
                            className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all"
                        />
                        {errors.title && (
                            <p className="text-red-500 text-xs mt-1">
                                {String(errors.title.message)}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-semibold mb-2">
                            Brand / Project <span className="text-red-500">*</span>
                        </label>
                        <select
                            {...register("brand")}
                            className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 outline-none focus:ring-2 focus:ring-primary transition-all"
                        >
                            <option value="">Pilih Brand / Project</option>
                            {BRAND_OPTIONS.map((brand) => (
                                <option key={brand} value={brand}>
                                    {brand}
                                </option>
                            ))}
                        </select>
                        {errors.brand && (
                            <p className="text-red-500 text-xs mt-1">
                                {String(errors.brand.message)}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
