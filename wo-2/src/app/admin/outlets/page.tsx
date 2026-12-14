"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Building2,
    CheckCircle2,
    Loader2,
    MapPin,
    Plus,
    Search,
    Trash2,
    XCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { BRAND_OPTIONS } from "@/modules/shared";

interface BrandOutlet {
    id: string;
    brand_name: string;
    outlet_name: string;
    location_detail: string | null;
    is_active: boolean;
    created_at: string;
}

export default function AdminOutletsPage() {
    const [outlets, setOutlets] = useState<BrandOutlet[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Filter & search
    const [selectedBrandFilter, setSelectedBrandFilter] = useState<string>("ALL");
    const [searchQuery, setSearchQuery] = useState("");

    // New outlet form
    const [brandName, setBrandName] = useState<string>(BRAND_OPTIONS[1] || "Kingtech");
    const [outletName, setOutletName] = useState("");
    const [locationDetail, setLocationDetail] = useState("");

    const loadOutlets = useCallback(async () => {
        setLoading(true);
        setErrorMsg(null);
        const { data, error } = await supabase
            .from("brand_outlets")
            .select("*")
            .order("brand_name", { ascending: true })
            .order("outlet_name", { ascending: true });

        if (error) {
            setErrorMsg(
                `Gagal memuat data outlet: ${error.message}. Pastikan migration brand_outlets sudah dijalankan di Supabase.`
            );
        } else {
            setOutlets((data || []) as BrandOutlet[]);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        loadOutlets();
    }, [loadOutlets]);

    const handleAddOutlet = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!brandName.trim() || !outletName.trim()) return;

        setSaving(true);
        setErrorMsg(null);
        const { error } = await supabase.from("brand_outlets").insert([
            {
                brand_name: brandName.trim(),
                outlet_name: outletName.trim(),
                location_detail: locationDetail.trim() || null,
                is_active: true,
            },
        ]);

        if (error) {
            setErrorMsg(
                error.code === "23505"
                    ? `Outlet "${outletName.trim()}" sudah terdaftar untuk brand ${brandName}.`
                    : `Gagal menambah outlet: ${error.message}`
            );
        } else {
            setOutletName("");
            setLocationDetail("");
            await loadOutlets();
        }
        setSaving(false);
    };

    const handleToggleActive = async (item: BrandOutlet) => {
        const { error } = await supabase
            .from("brand_outlets")
            .update({ is_active: !item.is_active })
            .eq("id", item.id);

        if (error) {
            setErrorMsg(`Gagal mengubah status outlet: ${error.message}`);
            return;
        }
        setOutlets((prev) =>
            prev.map((o) =>
                o.id === item.id ? { ...o, is_active: !item.is_active } : o
            )
        );
    };

    const handleDelete = async (item: BrandOutlet) => {
        const confirmed = window.confirm(
            `Hapus outlet "${item.outlet_name}" dari brand ${item.brand_name}?`
        );
        if (!confirmed) return;

        const { error } = await supabase
            .from("brand_outlets")
            .delete()
            .eq("id", item.id);

        if (error) {
            setErrorMsg(`Gagal menghapus outlet: ${error.message}`);
            return;
        }
        setOutlets((prev) => prev.filter((o) => o.id !== item.id));
    };

    const filteredOutlets = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return outlets.filter((item) => {
            if (
                selectedBrandFilter !== "ALL" &&
                item.brand_name !== selectedBrandFilter
            ) {
                return false;
            }
            if (!q) return true;
            return (
                item.brand_name.toLowerCase().includes(q) ||
                item.outlet_name.toLowerCase().includes(q) ||
                (item.location_detail || "").toLowerCase().includes(q)
            );
        });
    }, [outlets, selectedBrandFilter, searchQuery]);

    const brandCounts = useMemo(() => {
        const map: Record<string, number> = {};
        for (const o of outlets) {
            map[o.brand_name] = (map[o.brand_name] || 0) + 1;
        }
        return map;
    }, [outlets]);

    return (
        <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
                    <Building2 size={24} className="text-primary" />
                    Master Brand &amp; Titik Outlet
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                    Kelola daftar titik outlet untuk setiap brand. Data ini otomatis muncul sebagai checklist di form Tiket Web &amp; Mobile saat pemohon memilih Brand.
                </p>
            </div>

            {errorMsg && (
                <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-sm text-red-600 dark:text-red-400">
                    {errorMsg}
                </div>
            )}

            {/* Add Outlet Form */}
            <form
                onSubmit={handleAddOutlet}
                className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-border shadow-sm space-y-4"
            >
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    Tambah Titik Outlet Baru
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs font-semibold mb-1.5">
                            Brand <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={brandName}
                            onChange={(e) => setBrandName(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-primary"
                        >
                            {BRAND_OPTIONS.map((b) => (
                                <option key={b} value={b}>
                                    {b}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1.5">
                            Nama Titik Outlet <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            value={outletName}
                            onChange={(e) => setOutletName(e.target.value)}
                            placeholder="Contoh: Terminal 2A CGK"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1.5">
                            Keterangan Lokasi{" "}
                            <span className="text-muted-foreground font-normal">
                                (Opsional)
                            </span>
                        </label>
                        <input
                            type="text"
                            value={locationDetail}
                            onChange={(e) => setLocationDetail(e.target.value)}
                            placeholder="Contoh: Bandara Soekarno-Hatta Lt. 2"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-zinc-50 dark:bg-zinc-800 text-sm outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>
                </div>
                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={saving || !outletName.trim()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-bold hover:opacity-90 disabled:opacity-50 transition-all"
                    >
                        {saving ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Plus size={16} />
                        )}
                        Tambah Outlet
                    </button>
                </div>
            </form>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="flex items-center gap-3 flex-1">
                    <div className="relative flex-1 max-w-sm">
                        <Search
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari brand atau nama outlet..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-white dark:bg-zinc-900 text-sm outline-none"
                        />
                    </div>

                    <select
                        value={selectedBrandFilter}
                        onChange={(e) => setSelectedBrandFilter(e.target.value)}
                        className="px-3.5 py-2.5 rounded-xl border border-border bg-white dark:bg-zinc-900 text-sm outline-none"
                    >
                        <option value="ALL">
                            Semua Brand ({outlets.length})
                        </option>
                        {BRAND_OPTIONS.map((b) => (
                            <option key={b} value={b}>
                                {b} ({brandCounts[b] || 0})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Outlets Table */}
            <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-border overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <Loader2 size={18} className="animate-spin" />
                        Memuat data outlet...
                    </div>
                ) : filteredOutlets.length === 0 ? (
                    <div className="p-12 text-center text-sm text-muted-foreground">
                        Belum ada titik outlet yang sesuai filter. Tambahkan outlet baru di form atas.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                                <tr>
                                    <th className="px-5 py-3.5 font-bold">Brand</th>
                                    <th className="px-5 py-3.5 font-bold">Titik Outlet</th>
                                    <th className="px-5 py-3.5 font-bold">Keterangan Lokasi</th>
                                    <th className="px-5 py-3.5 font-bold">Status</th>
                                    <th className="px-5 py-3.5 font-bold text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {filteredOutlets.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                                    >
                                        <td className="px-5 py-3.5 font-bold">
                                            {item.brand_name}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2 font-medium">
                                                <MapPin
                                                    size={14}
                                                    className="text-muted-foreground shrink-0"
                                                />
                                                {item.outlet_name}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-muted-foreground">
                                            {item.location_detail || "—"}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleActive(item)}
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                                                    item.is_active
                                                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                                                        : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                                                }`}
                                            >
                                                {item.is_active ? (
                                                    <CheckCircle2 size={13} />
                                                ) : (
                                                    <XCircle size={13} />
                                                )}
                                                {item.is_active ? "Aktif" : "Nonaktif"}
                                            </button>
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(item)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                                            >
                                                <Trash2 size={14} />
                                                Hapus
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
