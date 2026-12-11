"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/sidebar";
import { supabase } from "@/lib/supabase";
import { usePathname, useRouter } from "next/navigation";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [userName, setUserName] = useState<string>("User");
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        async function checkUser() {
            // Support local development demo bypass
            if (typeof document !== "undefined" && document.cookie.includes("demo_user_role=")) {
                const isHeadIt = document.cookie.includes("demo_user_role=head_it");
                setUserName(isHeadIt ? "Demo Head of IT" : "Demo Karyawan (PIC)");
                setLoading(false);
                return;
            }

            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push("/login");
                return;
            }

            if (pathname === "/dashboard") {
                const { data: profile } = await supabase
                    .from("profiles")
                    .select("role")
                    .eq("id", user.id)
                    .maybeSingle();

                if (profile?.role === "it_support") {
                    router.push("/admin/assets");
                    return;
                }
            }

            setUserName(user.user_metadata?.full_name || user.email?.split('@')[0] || "User");
            setLoading(false);
        }
        checkUser();
    }, [router, pathname]);

    if (loading) {
        return (
            <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm font-bold animate-pulse">Loading Workspace...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <Sidebar userName={userName} />
            <main className="transition-all duration-300 lg:pl-64 min-h-screen">
                {children}
            </main>
        </div>
    );
}
