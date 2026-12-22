"use client";

import { useEffect, useState } from "react";
import {
    Ticket,
    Clock,
    CheckCircle2,
    TrendingUp,
    Send,
    ArrowRight,
    Monitor,
    Timer,
    FileText,
    BarChart3,
    Video,
    Calendar,
    Boxes,
    Wrench,
    Palette,
    Code2,
    FileSignature,
    Star,
    User,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { supabase } from "@/lib/supabase";
import { ADMIN_ROLES, ROLES } from "@/lib/constants";
import { enrichWorkOrdersWithRequester } from "@/modules/shared";

// --- Types ---
interface TicketData {
    id: string;
    status: string;
    priority: string;
    category: string;
    title: string;
    brand: string;
    deadline: string;
    created_at: string;
    user_id?: string | null;
    requester_name?: string | null;
    requester_division?: string | null;
}

interface ReportData {
    id: string;
    content: string;
    report_date: string;
    progress_pct: number;
}

interface AssetSummaryRow {
    id: string;
    status: string;
    condition: string;
    category: string;
    acquisition_value: number | null;
}

interface RepairSummaryRow {
    id: string;
    status: string;
    repair_category: string;
    priority: string;
    actual_cost: number | null;
    estimated_cost: number | null;
    feedback_rating: number | null;
    head_it_reported_at: string | null;
}

interface HandoverSummaryRow {
    id: string;
    status: string;
}

// --- Components ---
const StatCard = ({ label, value, sublabel, icon: Icon, color, index }: any) => (
    <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.08 }}
        className="p-5 rounded-2xl border border-border bg-white dark:bg-zinc-900 shadow-sm"
    >
        <div className={`p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 ${color} w-fit mb-3`}>
            <Icon size={18} />
        </div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{label}</div>
        {sublabel && <div className="text-[11px] text-muted-foreground mt-1">{sublabel}</div>}
    </motion.div>
);

const QuickActionLink = ({ href, icon: Icon, title, description, isPrimary = false }: any) => (
    <Link
        href={href}
        className="flex items-center gap-4 p-5 rounded-2xl border border-border bg-white dark:bg-zinc-900 hover:shadow-md transition-all group"
    >
        <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 group-hover:text-primary transition-colors">
            <Icon size={22} />
        </div>
        <div>
            <h3 className="font-bold text-sm">{title}</h3>
            <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <ArrowRight size={16} className="ml-auto text-muted-foreground group-hover:translate-x-1 transition-transform" />
    </Link>
);


export default function AdminDashboardPage() {
    const [tickets, setTickets] = useState<TicketData[]>([]);
    const [assets, setAssets] = useState<AssetSummaryRow[]>([]);
    const [repairs, setRepairs] = useState<RepairSummaryRow[]>([]);
    const [handovers, setHandovers] = useState<HandoverSummaryRow[]>([]);
    const [reports, setReports] = useState<ReportData[]>([]);
    const [meetings, setMeetings] = useState<any[]>([]);
    const [role, setRole] = useState<string>("");
    const [userName, setUserName] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadDashboardData() {
            try {
                setLoading(true);
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                setUserName(user.user_metadata?.full_name || user.email?.split('@')[0] || "Admin");

                const { data: profile } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', user.id)
                    .single();

                const userRole = profile?.role || ROLES.DESIGNER;
                setRole(userRole);

                // Fetch all system data summaries in parallel
                const [ticketRes, assetsRes, repairsRes, handoversRes] = await Promise.all([
                    supabase
                        .from('work_orders')
                        .select('*')
                        .order('created_at', { ascending: false }),
                    supabase
                        .from('assets')
                        .select('id, status, condition, category, acquisition_value'),
                    supabase
                        .from('asset_repairs')
                        .select('id, status, repair_category, priority, actual_cost, estimated_cost, feedback_rating, head_it_reported_at'),
                    supabase
                        .from('asset_handovers')
                        .select('id, status'),
                ]);

                if (ticketRes.data) {
                    const enrichedTickets = await enrichWorkOrdersWithRequester(ticketRes.data as TicketData[]);
                    setTickets(enrichedTickets);
                    setMeetings(
                        enrichedTickets.filter((t: any) =>
                            t.meeting_type === 'Online' &&
                            !['Completed', 'Rejected'].includes(t.status)
                        )
                    );
                }
                if (assetsRes.data) setAssets(assetsRes.data as AssetSummaryRow[]);
                if (repairsRes.data) setRepairs(repairsRes.data as RepairSummaryRow[]);
                if (handoversRes.data) setHandovers(handoversRes.data as HandoverSummaryRow[]);

                // Fetch personal daily reports if not Head IT
                if (userRole !== ROLES.HEAD_IT) {
                    const { data: reportData } = await supabase
                        .from('daily_reports')
                        .select('*')
                        .eq('user_id', user.id)
                        .order('created_at', { ascending: false })
                        .limit(5);
                    if (reportData) setReports(reportData);
                }
            } catch (err) {
                console.error("Dashboard Load Error:", err);
            } finally {
                setLoading(false);
            }
        }
        loadDashboardData();
    }, []);

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            'Open': 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
            'Verified': 'bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
            'Execution': 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
            'On Progress': 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
            'Review': 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
            'Completed': 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400',
            'Rejected': 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400',
        };
        return colors[status] || 'bg-zinc-100 text-zinc-700';
    };

    const isHeadIT = role === ROLES.HEAD_IT;

    // Module breakdowns (All Data)
    const designTickets = tickets.filter((t) => t.category === 'Design');
    const devTickets = tickets.filter((t) => t.category === 'Programming');

    const designActive = designTickets.filter((t) => !['Completed', 'Rejected'].includes(t.status)).length;
    const designCompleted = designTickets.filter((t) => t.status === 'Completed').length;
    const designReview = designTickets.filter((t) => t.status === 'Review').length;

    const devActive = devTickets.filter((t) => !['Completed', 'Rejected'].includes(t.status)).length;
    const devCompleted = devTickets.filter((t) => t.status === 'Completed').length;
    const devInProgress = devTickets.filter((t) => ['Execution', 'On Progress'].includes(t.status)).length;

    const assetsActive = assets.filter((a) => a.status === 'Aktif').length;
    const assetsInRepair = assets.filter((a) => a.status === 'Dalam Perbaikan').length;
    const totalAssetValue = assets.reduce((sum, a) => sum + Number(a.acquisition_value || 0), 0);

    const repairsOpen = repairs.filter((r) => r.status === 'Open').length;
    const repairsInProgress = repairs.filter((r) => ['Verifikasi', 'Eksekusi', 'Diagnosa', 'Menunggu Part', 'Dalam Perbaikan', 'Testing / QC'].includes(r.status)).length;
    const repairsResult = repairs.filter((r) => r.status === 'Result').length;
    const repairsCompleted = repairs.filter((r) => r.status === 'Selesai').length;
    const ratedRepairs = repairs.filter((r) => typeof r.feedback_rating === 'number' && r.feedback_rating > 0);
    const avgRepairRating = ratedRepairs.length > 0
        ? (ratedRepairs.reduce((s, r) => s + Number(r.feedback_rating || 0), 0) / ratedRepairs.length).toFixed(1)
        : '—';

    const pendingHandovers = handovers.filter((h) => ['pending_signatures', 'partially_signed'].includes(h.status)).length;
    const completedHandovers = handovers.filter((h) => h.status === 'completed').length;

    const totalWorkOrdersActive = tickets.filter((t) => !['Completed', 'Rejected'].includes(t.status)).length;
    const totalWorkOrdersCompleted = tickets.filter((t) => t.status === 'Completed').length;

    const stats = [
        {
            label: "Total Work Order",
            value: tickets.length,
            sublabel: `${totalWorkOrdersActive} aktif • ${totalWorkOrdersCompleted} selesai`,
            icon: Ticket,
            color: "text-zinc-600",
        },
        {
            label: "Inventaris Aset",
            value: assets.length,
            sublabel: `${assetsActive} aktif • ${assetsInRepair} perbaikan`,
            icon: Boxes,
            color: "text-emerald-600",
        },
        {
            label: "Tiket Perbaikan Aset",
            value: repairs.length,
            sublabel: `${repairsOpen + repairsInProgress + repairsResult} aktif • ${repairsCompleted} selesai`,
            icon: Wrench,
            color: "text-amber-600",
        },
        {
            label: "BAST Serah Terima",
            value: handovers.length,
            sublabel: `${pendingHandovers} menunggu TTD • ${completedHandovers} selesai`,
            icon: FileSignature,
            color: "text-purple-600",
        },
    ];

    const chartData = [
        { name: 'Design', Aktif: designActive, Selesai: designCompleted },
        { name: 'Software Dev', Aktif: devActive, Selesai: devCompleted },
        { name: 'Perbaikan Aset', Aktif: repairsOpen + repairsInProgress + repairsResult, Selesai: repairsCompleted },
    ];

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(val);

    if (loading) return <div className="p-10 text-center animate-pulse">Loading dashboard...</div>;

    return (
        <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-10">
            <header>
                <h1 className="text-3xl font-bold tracking-tight">
                    {isHeadIT ? `Selamat datang, ${userName}` : `Halo, ${userName}!`}
                </h1>
                <p className="text-muted-foreground mt-1">
                    Summary seluruh data operasional: Ticketing Design, Software Development, Inventaris Aset, Perbaikan & BAST.
                </p>
            </header>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {stats.map((stat, idx) => (
                    <StatCard key={stat.label} {...stat} index={idx} />
                ))}
            </div>

            {/* Summary All Data Per Modul */}
            <section>
                <div className="flex items-center gap-2 mb-5">
                    <TrendingUp size={20} className="text-zinc-500" />
                    <h2 className="text-lg font-bold">Summary Data Per Modul</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Design Summary */}
                    <Link
                        href="/admin/tickets?category=Design"
                        className="p-5 rounded-2xl border border-border bg-white dark:bg-zinc-900 shadow-sm hover:shadow-md transition-all space-y-4 group"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2.5 rounded-xl bg-pink-50 dark:bg-pink-950/50 text-pink-600 dark:text-pink-400">
                                    <Palette size={18} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm">Ticketing Design</h3>
                                    <p className="text-[11px] text-muted-foreground">Total {designTickets.length} tiket</p>
                                </div>
                            </div>
                            <ArrowRight size={15} className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-center">
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black">{designActive}</div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Aktif</div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black text-amber-600">{designReview}</div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Review</div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black text-emerald-600">{designCompleted}</div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Selesai</div>
                            </div>
                        </div>
                    </Link>

                    {/* Software Dev Summary */}
                    <Link
                        href="/admin/it-dev"
                        className="p-5 rounded-2xl border border-border bg-white dark:bg-zinc-900 shadow-sm hover:shadow-md transition-all space-y-4 group"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
                                    <Code2 size={18} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm">Software Development</h3>
                                    <p className="text-[11px] text-muted-foreground">Total {devTickets.length} tiket</p>
                                </div>
                            </div>
                            <ArrowRight size={15} className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-center">
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black">{devActive}</div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Aktif</div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black text-blue-600">{devInProgress}</div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Eksekusi</div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black text-emerald-600">{devCompleted}</div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Selesai</div>
                            </div>
                        </div>
                    </Link>

                    {/* Asset Management & Repair Summary */}
                    <Link
                        href="/admin/assets"
                        className="p-5 rounded-2xl border border-border bg-white dark:bg-zinc-900 shadow-sm hover:shadow-md transition-all space-y-4 group"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                                    <Boxes size={18} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm">Aset & Perbaikan</h3>
                                    <p className="text-[11px] text-muted-foreground">Nilai aset {formatRupiah(totalAssetValue)}</p>
                                </div>
                            </div>
                            <ArrowRight size={15} className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-center">
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black text-amber-600">{repairsOpen + repairsInProgress}</div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Proses</div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black text-purple-600">{repairsResult}</div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Result</div>
                            </div>
                            <div className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                                <div className="text-base font-black text-emerald-600 flex items-center justify-center gap-0.5">
                                    <Star size={12} className="fill-amber-400 text-amber-500" />
                                    {avgRepairRating}
                                </div>
                                <div className="text-[10px] text-muted-foreground font-semibold">Feedback</div>
                            </div>
                        </div>
                    </Link>
                </div>
            </section>

            {/* Grafik Summary Semua Modul */}
            <section>
                <div className="flex items-center gap-2 mb-5">
                    <BarChart3 size={20} className="text-zinc-500" />
                    <h2 className="text-lg font-bold">Ringkasan Tiket Aktif vs Selesai Per Modul</h2>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-border rounded-2xl p-6 shadow-sm h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6b7280' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar dataKey="Aktif" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={32} />
                            <Bar dataKey="Selesai" fill="#10b981" radius={[4, 4, 0, 0]} barSize={32} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </section>

            {/* Meeting Hari Ini */}
            {meetings.length > 0 && (
                <section>
                    <div className="flex items-center gap-2 mb-5">
                        <Video size={20} className="text-blue-500" />
                        <h2 className="text-lg font-bold">Meeting Online</h2>
                        <span className="text-xs font-bold px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 rounded-full">{meetings.length}</span>
                    </div>
                    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-border shadow-sm overflow-hidden divide-y divide-border">
                        {meetings.map((m: any) => (
                            <div key={m.id} className="p-4 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-[10px] font-mono text-muted-foreground">#{m.ticket_number}</span>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getStatusColor(m.status)}`}>{m.status}</span>
                                    </div>
                                    <p className="text-sm font-bold truncate">{m.title}</p>
                                    <p className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap mt-0.5">
                                        {m.requester_name && (
                                            <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                                                <User size={10} /> {m.requester_name}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar size={10} /> {m.brand}
                                            {m.meeting_date && ` — ${new Date(m.meeting_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`}
                                        </span>
                                    </p>
                                </div>
                                <Link
                                    href={`/dashboard/ticket/${m.id}/meet`}
                                    className="text-xs font-bold px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors flex items-center gap-1.5 shrink-0"
                                >
                                    <Video size={12} /> Join
                                </Link>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Design Pending Approval (PIC IT only) */}
            {isHeadIT && (
                <section>
                    <div className="flex items-center gap-2 mb-5">
                        <CheckCircle2 size={20} className="text-purple-500" />
                        <h2 className="text-lg font-bold">Design Menunggu Approval</h2>
                        <span className="text-xs font-bold px-2 py-0.5 bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400 rounded-full">
                            {tickets.filter((t: any) => t.status === 'Review' && t.head_it_approval_status === 'pending').length}
                        </span>
                    </div>
                    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-border shadow-sm overflow-hidden divide-y divide-border">
                        {tickets.filter((t: any) => t.status === 'Review' && t.head_it_approval_status === 'pending').length > 0 ? (
                            tickets.filter((t: any) => t.status === 'Review' && t.head_it_approval_status === 'pending').map((ticket: any) => (
                                <Link
                                    key={ticket.id}
                                    href={`/admin/tickets/${ticket.id}`}
                                    className="p-4 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-[10px] font-mono text-muted-foreground">#{ticket.ticket_number}</span>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400">
                                                Review
                                            </span>
                                        </div>
                                        <p className="text-sm font-bold truncate">{ticket.title}</p>
                                        <p className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap mt-0.5">
                                            <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                                                <User size={10} /> {ticket.requester_name || "-"}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar size={10} /> {ticket.brand} • {ticket.category}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {ticket.final_design_urls && ticket.final_design_urls.length > 0 && (
                                            <span className="text-[10px] font-bold px-2 py-1 bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400 rounded-lg">
                                                {ticket.final_design_urls.length} File
                                            </span>
                                        )}
                                        <ArrowRight size={14} className="text-muted-foreground" />
                                    </div>
                                </Link>
                            ))
                        ) : (
                            <div className="p-8 text-center">
                                <CheckCircle2 size={32} className="mx-auto mb-2 text-green-500" />
                                <p className="text-sm font-bold">Semua design sudah diapprove</p>
                                <p className="text-xs text-muted-foreground mt-1">Tidak ada design yang menunggu approval.</p>
                            </div>
                        )}
                    </div>
                </section>
            )}

            <section>
                <h2 className="text-lg font-bold mb-5">Aksi Cepat</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <QuickActionLink href="/admin/tickets" icon={Ticket} title="Kelola Tiket" description="Lihat dan update tiket" />
                    {!isHeadIT && <QuickActionLink href="/admin/reports/submit" icon={Send} title="Laporan Harian" description="Submit laporan hari ini" />}
                    {isHeadIT && <QuickActionLink href="/admin/reports" icon={FileText} title="Laporan Tim" description="Lihat laporan harian tim" />}
                    <QuickActionLink href="/dashboard" icon={TrendingUp} title="Dashboard User" description="Kembali ke dashboard pemohon" />
                </div>
            </section>

            {!isHeadIT && reports.length > 0 && (
                <section className="space-y-5">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <FileText size={20} className="text-zinc-500" /> Laporan Terakhir Anda
                    </h2>
                    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-border overflow-hidden divide-y divide-border">
                        {reports.map((report) => (
                            <div key={report.id} className="p-4 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                                <div>
                                    <p className="text-sm font-bold">{report.content?.substring(0, 60)}...</p>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        {new Date(report.report_date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="h-2 w-16 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                                        <div className="h-full rounded-full bg-primary" style={{ width: `${report.progress_pct}%` }} />
                                    </div>
                                    <span className="text-xs font-bold text-muted-foreground">{report.progress_pct}%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
