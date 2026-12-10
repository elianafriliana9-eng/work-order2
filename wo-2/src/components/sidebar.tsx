"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Layout,
    Ticket,
    PlusCircle,
    Settings,
    LogOut,
    User,
    ChevronLeft,
    ChevronRight,
    Home,
    Boxes,
    PenTool,
    Code2,
} from "lucide-react";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export function Sidebar({ userName }: { userName: string }) {
    const pathname = usePathname();
    const [isCollapsed, setIsCollapsed] = useState(false);
    const router = useRouter();

    const menuItems = [
        { icon: Home, label: "Dashboard", href: "/dashboard" },
        { icon: PlusCircle, label: "Pilih Modul Order", href: "/new-ticket" },
        { icon: PenTool, label: "Tiket Design", href: "/new-ticket/design" },
        { icon: Code2, label: "Software Dev", href: "/new-ticket/software-dev" },
        { icon: Boxes, label: "Manajemen Aset", href: "/dashboard/asset" },
        { icon: Settings, label: "Settings", href: "#" },
    ];

    async function handleLogout() {
        if (typeof document !== "undefined") {
            document.cookie = "demo_user_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
            document.cookie = "demo_user_name=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
        }
        await supabase.auth.signOut();
        router.push("/login");
    }

    return (
        <aside
            className={`fixed left-0 top-0 h-screen bg-white dark:bg-zinc-900 border-r border-border transition-all duration-300 z-50 flex flex-col ${isCollapsed ? "w-20" : "w-64"}`}
        >
            {/* Header */}
            <div className="p-6 flex items-center justify-between">
                {!isCollapsed && (
                    <Link href="/dashboard" className="flex items-center gap-2 font-bold text-xl overflow-hidden whitespace-nowrap">
                        <div className="bg-primary text-primary-foreground p-1 rounded shrink-0">
                            <Layout size={20} />
                        </div>
                        <span className="text-zinc-900 dark:text-zinc-100">WorkOrder</span>
                    </Link>
                )}
                {isCollapsed && (
                    <div className="bg-primary text-primary-foreground p-1 rounded mx-auto">
                        <Layout size={20} />
                    </div>
                )}

                <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="absolute -right-3 top-12 bg-white dark:bg-zinc-800 border border-border p-1 rounded-full shadow-md text-muted-foreground hover:text-primary transition-colors"
                >
                    {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                </button>
            </div>

            {/* Nav Items */}
            <nav className="flex-1 px-3 py-6 space-y-2">
                {menuItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all group ${isActive
                                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                                    : "text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-foreground"
                                }`}
                        >
                            <item.icon size={20} />
                            {!isCollapsed && <span className="font-semibold text-sm">{item.label}</span>}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer / Profile */}
            <div className="p-4 border-t border-border">
                {!isCollapsed ? (
                    <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl p-4">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                <User size={20} />
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-sm font-bold truncate">{userName}</p>
                                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">User Access</p>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center justify-center gap-2 py-2 text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                        >
                            <LogOut size={14} /> Keluar
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={handleLogout}
                        className="mx-auto flex items-center justify-center p-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors"
                    >
                        <LogOut size={20} />
                    </button>
                )}
            </div>
        </aside>
    );
}
