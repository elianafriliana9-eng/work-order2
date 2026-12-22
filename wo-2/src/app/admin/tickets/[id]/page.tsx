"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
    ArrowLeft,
    Hash,
    Calendar,
    User,
    Clock,
    Download,
    CheckCircle2,
    AlertCircle,
    Monitor,
    Eye,
    XCircle,
    Palette,
    Timer,
    Paperclip,
    ExternalLink,
    Video,
    MapPin,
    ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import RevisionHistory from "@/components/revision-history";
import { DesignApprovalModal } from "@/modules/design";
import { AssetRepairChatPanel } from "@/modules/asset-management";
import { enrichWorkOrderWithRequester } from "@/modules/shared";

const STATUS_FLOW = ['Open', 'Verified', 'Execution', 'Review', 'Completed'];

export default function AdminTicketDetailPage() {
    const { id } = useParams();
    const router = useRouter();
    const [ticket, setTicket] = useState<any>(null);
    const [attachments, setAttachments] = useState<any[]>([]);
    const [role, setRole] = useState("");
    const [actorName, setActorName] = useState("Admin IT");
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [now, setNow] = useState(new Date());
    const [showApprovalModal, setShowApprovalModal] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 60000); // update every minute
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        async function load() {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data: profile } = await supabase
                .from('profiles')
                .select('role, full_name')
                .eq('id', user.id)
                .single();
            setRole(profile?.role || 'designer');
            setActorName(
                profile?.full_name ||
                    user.user_metadata?.full_name ||
                    user.email?.split('@')[0] ||
                    'Admin IT'
            );

            const { data: woData } = await supabase
                .from('work_orders')
                .select('*')
                .eq('id', id)
                .single();

            // Auto-complete if revision window has expired
            if (
                woData &&
                woData.status === 'Review' &&
                woData.revision_window_expires_at &&
                new Date() >= new Date(woData.revision_window_expires_at)
            ) {
                const { error: autoCompleteError } = await supabase
                    .from('work_orders')
                    .update({
                        status: 'Completed',
                        head_it_approval_status: 'approved',
                        head_it_approval_notes: 'Auto-completed: Jendela revisi 24 jam telah berakhir tanpa pengajuan revisi.',
                    })
                    .eq('id', id)
                    .eq('status', 'Review');

                if (!autoCompleteError) {
                    woData.status = 'Completed';
                }
            }

            if (woData) {
                const enrichedTicket = await enrichWorkOrderWithRequester(woData);
                setTicket(enrichedTicket);
            }

            const { data: attachData } = await supabase
                .from('work_order_attachments')
                .select('*')
                .eq('wo_id', id);
            if (attachData) setAttachments(attachData);

            setLoading(false);
        }
        load();
    }, [id]);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Open': return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
            case 'Verified': return 'bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400';
            case 'Execution': return 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400';
            case 'Review': return 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400';
            case 'Completed': return 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400';
            case 'Rejected': return 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400';
            default: return 'bg-zinc-100 text-zinc-700';
        }
    };

    async function updateStatus(newStatus: string) {
        setUpdating(true);
        const updateData: any = { status: newStatus };

        // Set revision window when transitioning to Review
        if (newStatus === 'Review') {
            const now = new Date();
            const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
            updateData.review_started_at = now.toISOString();
            updateData.revision_window_expires_at = expiresAt.toISOString();
        }

        const { error } = await supabase
            .from('work_orders')
            .update(updateData)
            .eq('id', id);

        if (!error) {
            setTicket((prev: any) => ({ ...prev, ...updateData }));
        } else {
            alert("Gagal update status: " + error.message);
        }
        setUpdating(false);
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!ticket) {
        return (
            <div className="p-10 text-center">
                <p className="font-bold">Tiket tidak ditemukan.</p>
                <Link href="/admin/tickets" className="text-primary text-sm mt-2 inline-block hover:underline">
                    ← Kembali
                </Link>
            </div>
        );
    }

    const isHeadIT = role === 'head_it';
    const currentIndex = STATUS_FLOW.indexOf(ticket.status);

    // Determine which statuses this role can transition to
    const getAvailableStatuses = () => {
        if (isHeadIT) {
            // PIC IT can approve (Verified), reject, or complete
            if (ticket.status === 'Open') return ['Verified', 'Rejected'];
            if (ticket.status === 'Review') return ['Completed', 'Execution'];
            return STATUS_FLOW.filter(s => s !== ticket.status);
        } else {
            // Team members can update progress
            if (ticket.status === 'Verified') return ['Execution'];
            if (ticket.status === 'Execution') return ['Review'];
            return [];
        }
    };

    const availableStatuses = getAvailableStatuses();

    const isMeetingOpen = () => {
        if (!ticket.meeting_date || ticket.status === 'Open') return false;
        const meetingTime = new Date(ticket.meeting_date).getTime();
        return now.getTime() >= (meetingTime - 900000);
    };

    return (
        <div className="p-6 md:p-10 max-w-5xl mx-auto">
            {/* Back */}
            <Link
                href="/admin/tickets"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-6"
            >
                <ArrowLeft size={16} /> Kembali ke Daftar Tiket
            </Link>

            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-zinc-900 rounded-2xl border border-border shadow-sm p-6 md:p-8 mb-6"
            >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="font-mono text-xs text-muted-foreground flex items-center gap-1">
                                <Hash size={12} />#{ticket.ticket_number}
                            </span>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusColor(ticket.status)}`}>
                                {ticket.status}
                            </span>
                            {ticket.priority === 'P1' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-red-600 bg-red-100 dark:bg-red-500/20 uppercase">
                                    Urgent
                                </span>
                            )}
                        </div>
                        <h1 className="text-2xl font-bold">{ticket.title}</h1>
                        <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1 font-medium text-foreground/80">
                                <User size={13} /> {ticket.requester_name || "-"}
                            </span>
                            <span>•</span>
                            <span>{ticket.brand} • {ticket.category}</span>
                        </p>
                    </div>
                </div>

                {/* Status Flow */}
                <div className="flex items-center gap-1 mb-6 overflow-x-auto pb-2">
                    {STATUS_FLOW.map((s, i) => {
                        const isDone = i <= currentIndex;
                        const isCurrent = s === ticket.status;
                        return (
                            <div key={s} className="flex items-center gap-1">
                                <div className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${isCurrent
                                    ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                                    : isDone
                                        ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
                                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400"
                                    }`}>
                                    {s}
                                </div>
                                {i < STATUS_FLOW.length - 1 && (
                                    <div className={`w-6 h-0.5 ${isDone ? "bg-zinc-400" : "bg-zinc-200 dark:bg-zinc-700"}`} />
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Action Buttons */}
                {availableStatuses.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-6 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-border">
                        <span className="text-xs font-bold text-muted-foreground mr-2 self-center">Update Status:</span>
                        {availableStatuses.map((s) => (
                            <button
                                key={s}
                                onClick={() => updateStatus(s)}
                                disabled={updating}
                                className={`px-4 py-2 text-xs font-bold rounded-lg border transition-colors disabled:opacity-50 ${s === 'Rejected'
                                    ? "border-red-200 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                                    : s === 'Completed'
                                        ? "border-green-200 text-green-600 hover:bg-green-50 dark:hover:bg-green-500/10"
                                        : "border-border hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                    }`}
                            >
                                {s === 'Rejected' && <XCircle size={12} className="inline mr-1" />}
                                {s === 'Completed' && <CheckCircle2 size={12} className="inline mr-1" />}
                                {s === 'Execution' && <Monitor size={12} className="inline mr-1" />}
                                {s === 'Verified' && <CheckCircle2 size={12} className="inline mr-1" />}
                                {s === 'Review' && <Eye size={12} className="inline mr-1" />}
                                {s}
                            </button>
                        ))}
                    </div>
                )}

                {/* PIC IT Approval Section (When status is Review) */}
                {isHeadIT && ticket.status === 'Review' && ticket.final_design_urls && ticket.final_design_urls.length > 0 && (
                    <div className="mb-6 p-4 rounded-xl bg-purple-50 dark:bg-purple-500/10 border-2 border-purple-200 dark:border-purple-500/20">
                        <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-purple-100 dark:bg-purple-500/20 rounded-xl">
                                    <CheckCircle2 size={20} className="text-purple-600 dark:text-purple-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-purple-800 dark:text-purple-300">
                                        Design Menunggu Approval
                                    </p>
                                    <p className="text-xs text-purple-700 dark:text-purple-400">
                                        Designer telah submit design final. Silakan tinjau dan approve.
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowApprovalModal(true)}
                                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-sm transition-all flex items-center gap-2"
                            >
                                <Eye size={16} />
                                Tinjau Design
                            </button>
                        </div>
                        {ticket.head_it_approval_notes && (
                            <div className="mt-3 p-3 bg-white dark:bg-zinc-800 rounded-lg border border-purple-200 dark:border-purple-500/20">
                                <p className="text-xs font-bold text-purple-600 dark:text-purple-400 mb-1">Catatan Previous:</p>
                                <p className="text-sm text-zinc-700 dark:text-zinc-300">{ticket.head_it_approval_notes}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Details Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Pemohon</p>
                        <p className="text-sm font-bold flex items-center gap-1.5 truncate">
                            <User size={14} className="text-muted-foreground shrink-0" />
                            <span className="truncate">{ticket.requester_name || '-'}</span>
                        </p>
                        {ticket.requester_division && (
                            <p className="text-[11px] text-muted-foreground truncate mt-0.5">{ticket.requester_division}</p>
                        )}
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Deadline</p>
                        <p className="text-sm font-bold flex items-center gap-1.5">
                            <Calendar size={14} className="text-muted-foreground" />
                            {new Date(ticket.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Prioritas</p>
                        <p className="text-sm font-bold">{ticket.priority || 'P2'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Platform</p>
                        <p className="text-sm font-bold">{ticket.platform || '-'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Dimensi</p>
                        <p className="text-sm font-bold">{ticket.dimension || '-'}</p>
                    </div>
                </div>

                {/* Meeting Schedule Detail Section */}
                {ticket.meeting_date && (
                    <div className="mb-6">
                        <h3 className="text-lg font-bold mb-4">Jadwal Face-to-Face Meeting</h3>
                        <div className="p-6 rounded-3xl bg-zinc-50 dark:bg-zinc-800 border border-border flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex items-center gap-4">
                                <div className={`p-4 rounded-2xl ${ticket.meeting_type === 'Online' ? 'bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400' : 'bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400'}`}>
                                    {ticket.meeting_type === 'Online' ? <Video size={28} /> : <MapPin size={28} />}
                                </div>
                                <div>
                                    <p className="text-sm font-bold">{ticket.meeting_type} Meeting</p>
                                    <p className="text-xs text-muted-foreground">
                                        {new Date(ticket.meeting_date).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' WIB'}
                                    </p>
                                </div>
                            </div>

                            {ticket.meeting_type === 'Online' && (
                                <div className="flex flex-col items-end gap-2">
                                    {isMeetingOpen() ? (
                                        <Link
                                            href={`/dashboard/ticket/${ticket.id}/meet`}
                                            className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold text-sm hover:opacity-90 transition-all shadow-lg shadow-primary/20"
                                        >
                                            Gabung Ruangan <ArrowUpRight size={16} />
                                        </Link>
                                    ) : (
                                        <div className="flex flex-col items-end text-right">
                                            <button disabled className="flex items-center gap-2 px-6 py-3 bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-600 rounded-xl font-bold text-sm cursor-not-allowed">
                                                Ruangan Terkunci <Clock size={16} />
                                            </button>
                                            <span className="text-[10px] text-muted-foreground mt-1 max-w-[200px]">
                                                {ticket.status === 'Open' ? 'Verifikasi dulu untuk membuka sesi.' : 'Ruangan buka 15 menit sebelum jam.'}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {ticket.meeting_type === 'Offline' && (
                                <div className="px-4 py-2 rounded-lg bg-zinc-200 dark:bg-zinc-700 text-[10px] font-black uppercase tracking-widest">
                                    Lokasi: Kantor IT
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Description */}
                <div className="mb-6">
                    <h3 className="font-bold text-sm mb-2">Deskripsi Brief</h3>
                    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800 text-sm leading-relaxed whitespace-pre-wrap">
                        {ticket.description}
                    </div>
                </div>

                {/* In-App Chat for Asset Management Tickets (synced real-time with Mobile) */}
                {ticket.category === 'Asset' && (
                    <div className="mb-6">
                        <AssetRepairChatPanel
                            repairId={ticket.id}
                            ticketSource="work_order"
                            ticketStatus={ticket.status}
                            userRole={
                                role === 'head_it'
                                    ? 'head_it'
                                    : role === 'it_support'
                                    ? 'it_support'
                                    : 'employee'
                            }
                            actorName={actorName}
                        />
                    </div>
                )}

                {/* Design Detail */}
                {ticket.category === 'Design' && (ticket.concept || ticket.primary_color || ticket.secondary_color) && (
                    <div className="mb-6 p-4 rounded-xl bg-pink-50 dark:bg-pink-500/5 border border-pink-100 dark:border-pink-500/10">
                        <h3 className="font-bold text-sm mb-3 flex items-center gap-1.5 text-pink-700 dark:text-pink-400">
                            <Palette size={14} /> Detail Permintaan Design
                        </h3>
                        {ticket.concept && (
                            <div className="mb-3">
                                <p className="text-[10px] font-bold text-pink-600/70 dark:text-pink-400/70 uppercase tracking-widest mb-1">Konsep / Referensi Visual</p>
                                <p className="text-sm whitespace-pre-wrap leading-relaxed">{ticket.concept}</p>
                            </div>
                        )}
                        <div className="grid grid-cols-3 gap-3">
                            {ticket.primary_color && (
                                <div>
                                    <p className="text-[10px] font-bold text-pink-600/70 dark:text-pink-400/70 uppercase tracking-widest mb-1.5">Warna Primer</p>
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-md shadow-sm border border-border" style={{ backgroundColor: ticket.primary_color }} />
                                        <p className="text-sm font-mono uppercase">{ticket.primary_color}</p>
                                    </div>
                                </div>
                            )}
                            {ticket.secondary_color && (
                                <div>
                                    <p className="text-[10px] font-bold text-pink-600/70 dark:text-pink-400/70 uppercase tracking-widest mb-1.5">Warna Sekunder</p>
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-md shadow-sm border border-border" style={{ backgroundColor: ticket.secondary_color }} />
                                        <p className="text-sm font-mono uppercase">{ticket.secondary_color}</p>
                                    </div>
                                </div>
                            )}
                            {ticket.tertiary_color && (
                                <div>
                                    <p className="text-[10px] font-bold text-pink-600/70 dark:text-pink-400/70 uppercase tracking-widest mb-1.5">Warna Tersier</p>
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-md shadow-sm border border-border" style={{ backgroundColor: ticket.tertiary_color }} />
                                        <p className="text-sm font-mono uppercase">{ticket.tertiary_color}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Programming Detail */}
                {ticket.category === 'Programming' && (ticket.task_type || ticket.module_affected || ticket.reproduction_steps || ticket.user_flow || ticket.credentials) && (
                    <div className="mb-6 p-4 rounded-xl bg-blue-50 dark:bg-blue-500/5 border border-blue-100 dark:border-blue-500/10">
                        <h3 className="font-bold text-sm mb-3 flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                            <Monitor size={14} /> Detail Permintaan IT
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {ticket.task_type && (
                                <div>
                                    <p className="text-[10px] font-bold text-blue-600/70 dark:text-blue-400/70 uppercase tracking-widest mb-0.5">Tipe Pekerjaan</p>
                                    <p className="text-sm font-semibold">{ticket.task_type}</p>
                                </div>
                            )}
                            {ticket.module_affected && (
                                <div>
                                    <p className="text-[10px] font-bold text-blue-600/70 dark:text-blue-400/70 uppercase tracking-widest mb-0.5">Modul yang Terkena</p>
                                    <p className="text-sm font-semibold">{ticket.module_affected}</p>
                                </div>
                            )}
                        </div>
                        {ticket.reproduction_steps && (
                            <div className="mt-3">
                                <p className="text-[10px] font-bold text-blue-600/70 dark:text-blue-400/70 uppercase tracking-widest mb-1">Langkah Reproduksi Bug</p>
                                <p className="text-sm whitespace-pre-wrap leading-relaxed">{ticket.reproduction_steps}</p>
                            </div>
                        )}
                        {ticket.user_flow && (
                            <div className="mt-3">
                                <p className="text-[10px] font-bold text-blue-600/70 dark:text-blue-400/70 uppercase tracking-widest mb-1">Alur Kerja / User Flow</p>
                                <p className="text-sm whitespace-pre-wrap leading-relaxed">{ticket.user_flow}</p>
                            </div>
                        )}
                        {ticket.credentials && (
                            <div className="mt-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                                <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest mb-1">Kredensial / Akses</p>
                                <p className="text-sm whitespace-pre-wrap font-mono text-amber-800 dark:text-amber-300">{ticket.credentials}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Urgent Reason */}
                {ticket.urgent_reason && (
                    <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-500/5 border border-red-100 dark:border-red-500/10">
                        <p className="text-xs font-bold text-red-600 mb-1 flex items-center gap-1">
                            <AlertCircle size={12} /> Alasan Urgent
                        </p>
                        <p className="text-sm">{ticket.urgent_reason}</p>
                    </div>
                )}

                {/* Admin Notes */}
                {ticket.admin_notes && (
                    <div className="mb-6 p-4 rounded-xl bg-violet-50 dark:bg-violet-500/5 border border-violet-100 dark:border-violet-500/10">
                        <p className="text-xs font-bold text-violet-600 mb-1">Catatan Admin</p>
                        <p className="text-sm">{ticket.admin_notes}</p>
                    </div>
                )}
            </motion.div>

            {/* Attachments */}
            {attachments.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white dark:bg-zinc-900 rounded-2xl border border-border shadow-sm p-6 md:p-8"
                >
                    <h3 className="font-bold mb-4">Lampiran ({attachments.length})</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {attachments.map((att) => (
                            <a
                                key={att.id}
                                href={att.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block rounded-xl border border-border overflow-hidden hover:shadow-md transition-all group"
                            >
                                {att.file_type?.startsWith('image/') ? (
                                    <img
                                        src={att.file_url}
                                        alt="attachment"
                                        className="w-full h-28 object-cover group-hover:scale-105 transition-transform"
                                    />
                                ) : (
                                    <div className="w-full h-28 bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                                        <Download size={20} className="text-muted-foreground" />
                                    </div>
                                )}
                                <div className="p-2 text-center">
                                    <p className="text-[10px] text-muted-foreground truncate">{att.file_type}</p>
                                </div>
                            </a>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Revision History */}
            <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="bg-white dark:bg-zinc-900 rounded-2xl border border-border shadow-sm p-6 md:p-8 mt-6"
            >
                <RevisionHistory ticketId={id as string} canRespond={true} />
            </motion.div>

            {/* Design Approval Modal */}
            <DesignApprovalModal
                ticketId={id as string}
                finalDesignUrls={ticket.final_design_urls || []}
                gdriveLink={ticket.final_design_gdrive_link}
                isOpen={showApprovalModal}
                onClose={() => setShowApprovalModal(false)}
                onApproved={() => {
                    setShowApprovalModal(false);
                    setTicket({ 
                        ...ticket, 
                        status: 'Completed',
                        head_it_approval_status: 'approved'
                    });
                    alert("Design approved! Status tiket berubah menjadi Completed.");
                }}
            />
        </div>
    );
}
