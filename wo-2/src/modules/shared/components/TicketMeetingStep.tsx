"use client";

import { motion } from "framer-motion";
import { MapPin, Users, Video } from "lucide-react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import type { MeetingType } from "../types/work-order";

interface TicketMeetingStepProps {
    register: UseFormRegister<any>;
    errors: FieldErrors<any>;
    selectedMeetingType: MeetingType;
    onSelectMeetingType: (type: MeetingType) => void;
}

export function TicketMeetingStep({
    register,
    errors,
    selectedMeetingType,
    onSelectMeetingType,
}: TicketMeetingStepProps) {
    return (
        <motion.div
            key="step-meeting"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
        >
            <div className="space-y-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <Users size={20} className="text-primary" /> Jadwal Face-to-Face Meeting
                </h2>
                <p className="text-sm text-muted-foreground italic">
                    Pilih jadwal untuk mendiskusikan brief secara langsung dengan tim.
                </p>

                <div className="grid grid-cols-2 gap-4 mb-6">
                    {[
                        {
                            id: "Online" as const,
                            icon: Video,
                            label: "Online Meeting",
                            sub: "Via LiveKit (Internal)",
                        },
                        {
                            id: "Offline" as const,
                            icon: MapPin,
                            label: "Offline / In-Person",
                            sub: "Di Kantor IT",
                        },
                    ].map((type) => (
                        <button
                            key={type.id}
                            type="button"
                            onClick={() => onSelectMeetingType(type.id)}
                            className={`p-6 rounded-2xl border-2 flex flex-col items-center gap-3 transition-all ${
                                selectedMeetingType === type.id
                                    ? "border-primary bg-primary/5 text-primary"
                                    : "border-border hover:border-zinc-300 dark:hover:border-zinc-700"
                            }`}
                        >
                            <type.icon size={28} />
                            <div className="text-center">
                                <span className="text-sm font-bold block">
                                    {type.label}
                                </span>
                                <span className="text-[10px] opacity-60 uppercase font-black tracking-widest">
                                    {type.sub}
                                </span>
                            </div>
                        </button>
                    ))}
                </div>

                <div>
                    <label className="block text-sm font-semibold mb-2">
                        Pilih Tanggal & Waktu <span className="text-red-500">*</span>
                    </label>
                    <input
                        {...register("meetingDate")}
                        type="datetime-local"
                        className="w-full px-4 py-3 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 focus:ring-2 focus:ring-primary outline-none transition-all"
                    />
                    {errors.meetingDate && (
                        <p className="text-red-500 text-xs mt-1">
                            {String(errors.meetingDate.message)}
                        </p>
                    )}
                </div>

                {selectedMeetingType === "Online" && (
                    <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-medium flex items-center gap-3">
                        <Video size={16} />
                        <span>
                            Room video call internal (LiveKit) akan otomatis dibuat untuk tiket ini.
                        </span>
                    </div>
                )}
            </div>
        </motion.div>
    );
}
