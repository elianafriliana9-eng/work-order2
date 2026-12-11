"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Ticket,
    FileText,
    PieChart,
    Image,
    ChevronLeft,
    LogOut,
    Shield,
    Palette,
    Code,
    Headphones,
    User,
    Send,
    ExternalLink,
    Boxes,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

interface AdminSidebarProps {
    userName: string;
    role: string; // 'head_it' | 'designer' | 'it_dev' | 'it_support'
}

const roleConfig: Record<string, { label: string; icon: any; color: string }> = {
    head_it: { label: "Head of IT", icon: Shield, color: "text-violet-500" },
    designer: { label: "Designer", icon: Palette, color: "text-pink-500" },
    it_dev: { label: "IT Developer", icon: Code, color: "text-blue-500" },
    it_support: { label: "IT Support", icon: Headphones, color: "text-green-500" },
};

export function AdminSidebar({ userName, role }: AdminSidebarProps) {
    const [collapsed, setCollapsed] = useState(false);
    const pathname = usePathname();
    const router = useRouter();

    const config = roleConfig[role] || roleConfig.designer;
    const RoleIcon = config.icon;

    const navGroups =
        role === "it_support"
            ? [
                  {
                      title: "Manajemen Aset & Perbaikan",
                      items: [
                          {
                              href: "/admin/assets",
                              label: "Manajemen Aset",
                              icon: Boxes,
                          },
                      ],
                  },
              ]
            : [
                  {
                      title: "Utama",
                      items: [
                          {
                              href: "/admin",
                              label: "Dashboard",
                              icon: LayoutDashboard,
                          },
                          {
                              href: "/admin/tickets",
                              label: "Semua Tiket",
                              icon: Ticket,
                          },
                      ],
                  },
                  {
                      title: "Modul Layanan",
                      items: [
                          {
                              href: "/admin/tickets?category=Design",
                              label: "Ticketing Design",
                              icon: Palette,
                          },
                          {
                              href: "/admin/it-dev",
                              label: "Software Development",
                              icon: Code,
                          },
                          {
                              href: "/admin/assets",
                              label: "Manajemen Aset",
                              icon: Boxes,
                          },
                      ],
                  },
                  {
                      title: "Laporan & Showcase",
                      items: [
                          {
                              href: "/admin/reports",
                              label: "Laporan Tim",
                              icon: FileText,
                          },
                          {
                              href: "/admin/reporting",
                              label: "Reporting",
                              icon: PieChart,
                          },
                          {
                              href: "/admin/showcase",
                              label: "Showcase",
                              icon: Image,
                          },
                      ],
                  },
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
            className={`fixed top-0 left-0 z-40 h-screen border-r border-border bg-white dark:bg-zinc-950 transition-all duration-300 flex flex-col ${collapsed ? "w-[70px]" : "w-64"
                }`}
        >
            {/* Header */}
            <div className="p-4 border-b border-border flex items-center justify-between">
                {!collapsed && (
                    <div className="flex items-center gap-2">
                        <div className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 p-1.5 rounded-lg">
                            <Shield size={18} />
                        </div>
                        <span className="font-bold text-sm">Admin Panel</span>
                    </div>
                )}
                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                    <ChevronLeft
                        size={18}
                        className={`transition-transform ${collapsed ? "rotate-180" : ""}`}
                    />
                </button>
            </div>

            {/* Role Badge */}
            <div className={`px-4 py-3 border-b border-border ${collapsed ? "px-2" : ""}`}>
                <div className={`flex items-center gap-2 ${collapsed ? "justify-center" : ""}`}>
                    <div className={`p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 ${config.color}`}>
                        <RoleIcon size={16} />
                    </div>
                    {!collapsed && (
                        <div>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                                Role
                            </p>
                            <p className="text-xs font-bold">{config.label}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
                {navGroups.map((group) => (
                    <div key={group.title} className="space-y-1">
                        {!collapsed && (
                            <p className="px-3 pt-1 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
                                {group.title}
                            </p>
                        )}
                        {group.items.map((item) => {
                            const basePath = item.href.split("?")[0];
                            const isActive =
                                item.href === pathname ||
                                (basePath !== "/admin" &&
                                    !item.href.includes("?") &&
                                    pathname.startsWith(basePath));

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                                        isActive
                                            ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm"
                                            : "text-muted-foreground hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-foreground"
                                    } ${collapsed ? "justify-center px-2" : ""}`}
                                >
                                    <item.icon size={18} />
                                    {!collapsed && <span>{item.label}</span>}
                                </Link>
                            );
                        })}
                    </div>
                ))}
            </nav>

            {/* User Profile & Logout */}
            <div className="p-3 border-t border-border space-y-1">
                {!collapsed && (
                    <div className="flex items-center gap-2 px-3 py-2">
                        <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center">
                            <User size={14} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold truncate">{userName}</p>
                            <p className="text-[10px] text-muted-foreground">{config.label}</p>
                        </div>
                    </div>
                )}
                <Link
                    href="/"
                    target="_blank"
                    className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors ${collapsed ? "justify-center px-2" : ""
                        }`}
                >
                    <ExternalLink size={18} />
                    {!collapsed && <span>Lihat Landing Page</span>}
                </Link>
                <button
                    onClick={handleLogout}
                    className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors ${collapsed ? "justify-center px-2" : ""
                        }`}
                >
                    <LogOut size={18} />
                    {!collapsed && <span>Logout</span>}
                </button>
            </div>
        </aside>
    );
}
