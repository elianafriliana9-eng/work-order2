"use client";

import { useEffect, useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { supabase } from "@/lib/supabase";
import { usePathname, useRouter } from "next/navigation";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [userName, setUserName] = useState<string>("Admin");
    const [role, setRole] = useState<string>("");
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        let isMounted = true;

        async function checkAdminAccess() {
            try {
                // Support local development demo bypass
                if (typeof document !== "undefined" && document.cookie.includes("demo_user_role=head_it")) {
                    if (isMounted) {
                        setUserName("Demo Head of IT");
                        setRole("head_it");
                        setLoading(false);
                    }
                    return;
                }

                const { data: { user }, error: authError } = await supabase.auth.getUser();

                if (authError || !user) {
                    if (isMounted) router.push("/login");
                    return;
                }

                if (isMounted) {
                    setUserName(user.user_metadata?.full_name || user.email?.split('@')[0] || "Admin");
                }

                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', user.id)
                    .maybeSingle();

                if (!isMounted) return;

                const isHeadIt = profile?.role === 'head_it';
                const isItSupport = profile?.role === 'it_support';
                const isAssetRoute = pathname.startsWith('/admin/assets');

                if (profileError || !profile || (!isHeadIt && !(isItSupport && isAssetRoute))) {
                    console.warn("Unauthorized access to admin panel:", profileError);
                    if (isItSupport) {
                        router.push("/admin/assets");
                    } else if (profile?.role === 'designer') {
                        router.push("/team/design");
                    } else {
                        router.push("/dashboard");
                    }
                    return;
                }

                setRole(profile.role);
                setLoading(false);
            } catch (err) {
                console.error("Admin layout auth check failed:", err);
                if (isMounted) router.push("/login");
            }
        }

        checkAdminAccess();
        return () => { isMounted = false };
    }, [router, pathname]);

    if (loading) {
        return (
            <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm font-bold animate-pulse">Loading Admin Panel...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AdminSidebar userName={userName} role={role} />
            <main className="transition-all duration-300 lg:pl-64 min-h-screen">
                {children}
            </main>
        </div>
    );
}
