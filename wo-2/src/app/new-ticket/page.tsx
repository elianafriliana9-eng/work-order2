"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Boxes, Code2, PenTool, FolderOpen } from "lucide-react";
import { MODULE_METADATA } from "@/modules/shared";

const MODULE_STYLES = {
    pink: {
        icon: PenTool,
        iconBg: "bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-400",
        hoverBorder: "hover:border-pink-400/70 dark:hover:border-pink-500/50",
        ctaText: "text-pink-600 dark:text-pink-400",
    },
    blue: {
        icon: Code2,
        iconBg: "bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
        hoverBorder: "hover:border-blue-400/70 dark:hover:border-blue-500/50",
        ctaText: "text-blue-600 dark:text-blue-400",
    },
    emerald: {
        icon: Boxes,
        iconBg:
            "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
        hoverBorder:
            "hover:border-emerald-400/70 dark:hover:border-emerald-500/50",
        ctaText: "text-emerald-600 dark:text-emerald-400",
    },
} as const;

export default function NewTicketHubPage() {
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
                    <Link
                        href="/dashboard"
                        className="text-sm font-medium hover:text-primary transition-colors"
                    >
                        Kembali ke Dashboard
                    </Link>
                </div>
            </nav>

            <main className="container mx-auto px-6 pt-32 max-w-5xl">
                <div className="mb-12 text-center max-w-2xl mx-auto">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-primary/10 text-primary mb-4">
                        Work Order Portal
                    </span>
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                        Pilih Modul Layanan
                    </h1>
                    <p className="text-muted-foreground mt-3">
                        Setiap modul memiliki form brief, validasi, dan alur kerja tersendiri agar permintaan Anda langsung diteruskan ke tim yang tepat.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {MODULE_METADATA.map((mod) => {
                        const style = MODULE_STYLES[mod.accent];
                        const Icon = style.icon;

                        return (
                            <Link
                                key={mod.id}
                                href={mod.newTicketHref}
                                className={`group flex flex-col justify-between p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-border shadow-sm hover:shadow-xl transition-all duration-300 ${style.hoverBorder}`}
                            >
                                <div>
                                    <div
                                        className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 ${style.iconBg}`}
                                    >
                                        <Icon size={28} />
                                    </div>
                                    <h2 className="text-xl font-bold tracking-tight mb-2">
                                        {mod.label}
                                    </h2>
                                    <p className="text-sm text-muted-foreground leading-relaxed">
                                        {mod.description}
                                    </p>
                                </div>

                                <div
                                    className={`mt-8 pt-6 border-t border-border flex items-center justify-between text-sm font-bold ${style.ctaText}`}
                                >
                                    <span>Buat Tiket {mod.shortLabel}</span>
                                    <ArrowRight
                                        size={18}
                                        className="group-hover:translate-x-1 transition-transform"
                                    />
                                </div>
                            </Link>
                        );
                    })}
                </div>

                <div className="mt-10 p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                            <FolderOpen size={20} />
                        </div>
                        <div>
                            <p className="text-sm font-bold">
                                Ingin melihat daftar aset atau tanda tangan BAST?
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Akses inventaris perangkat yang diamanahkan kepada Anda langsung di halaman Aset Saya.
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/dashboard/asset"
                        className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                        Buka Aset Saya <ArrowRight size={14} />
                    </Link>
                </div>
            </main>
        </div>
    );
}
