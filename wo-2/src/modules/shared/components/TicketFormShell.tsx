"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

interface TicketFormShellProps {
    badgeLabel: string;
    badgeClassName?: string;
    title: string;
    subtitle: string;
    step: number;
    totalSteps: number;
    isUploading: boolean;
    submitLabel?: string;
    onPrev: () => void;
    onNext: () => void;
    onSubmit: React.FormEventHandler<HTMLFormElement>;
    children: React.ReactNode;
}

export function TicketFormShell({
    badgeLabel,
    badgeClassName = "bg-primary/10 text-primary",
    title,
    subtitle,
    step,
    totalSteps,
    isUploading,
    submitLabel = "Kirim Work Order",
    onPrev,
    onNext,
    onSubmit,
    children,
}: TicketFormShellProps) {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 pb-20">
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
                            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                        >
                            Ganti Modul
                        </Link>
                        <Link
                            href="/dashboard"
                            className="text-sm font-medium hover:text-primary transition-colors"
                        >
                            Batal & Keluar
                        </Link>
                    </div>
                </div>
            </nav>

            <main className="container mx-auto px-6 pt-32 max-w-3xl">
                <div className="mb-10">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
                        <div>
                            <span
                                className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-3 ${badgeClassName}`}
                            >
                                {badgeLabel}
                            </span>
                            <h1 className="text-3xl font-bold tracking-tight">
                                {title}
                            </h1>
                            <p className="text-muted-foreground mt-1">
                                {subtitle}
                            </p>
                        </div>
                        <div className="text-left sm:text-right">
                            <span className="text-xs font-bold uppercase tracking-widest text-primary">
                                Step {step} of {totalSteps}
                            </span>
                            <div className="flex gap-1 mt-2">
                                {Array.from({ length: totalSteps }, (_, i) => i + 1).map(
                                    (s) => (
                                        <div
                                            key={s}
                                            className={`h-1.5 w-8 rounded-full transition-all duration-500 ${
                                                s <= step
                                                    ? "bg-primary"
                                                    : "bg-zinc-200 dark:bg-zinc-800"
                                            }`}
                                        />
                                    )
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-border shadow-xl overflow-hidden">
                    <form onSubmit={onSubmit} className="p-8 lg:p-12">
                        {children}

                        <div className="mt-12 pt-8 border-t border-border flex items-center justify-between">
                            {step > 1 ? (
                                <button
                                    type="button"
                                    onClick={onPrev}
                                    className="flex items-center gap-2 font-semibold text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    <ChevronLeft size={20} /> Sebelumnya
                                </button>
                            ) : (
                                <div />
                            )}

                            {step < totalSteps ? (
                                <button
                                    type="button"
                                    onClick={onNext}
                                    className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 shadow-lg"
                                >
                                    Lanjut <ChevronRight size={20} />
                                </button>
                            ) : (
                                <button
                                    type="submit"
                                    disabled={isUploading}
                                    className="flex items-center gap-3 px-10 py-4 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 disabled:opacity-50 shadow-lg"
                                >
                                    {isUploading ? "Mengirim..." : submitLabel}{" "}
                                    <ArrowRight size={20} />
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}
