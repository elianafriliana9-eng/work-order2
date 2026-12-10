import { supabase } from "@/lib/supabase";
import {
    submitWorkOrderTicket,
    WORK_ORDER_CATEGORIES,
    type WorkOrderPriority,
} from "@/modules/shared";
import type { DevTicketFormValues } from "../schemas/dev-ticket.schema";
import type { DevDashboardStats, DevTicket } from "../types/dev-ticket";

export async function createDevTicket(
    values: DevTicketFormValues,
    priority: WorkOrderPriority,
    files: File[]
) {
    return submitWorkOrderTicket({
        title: values.title,
        brand: values.brand,
        category: WORK_ORDER_CATEGORIES.SOFTWARE_DEV,
        description: values.description,
        deadline: values.deadline,
        priority,
        urgentReason: values.urgentReason,
        meetingType: values.meetingType,
        meetingDate: values.meetingDate,
        platform: values.platform,
        extraFields: {
            task_type: values.taskType,
            module_affected: values.moduleAffected || null,
            reproduction_steps: values.reproductionSteps || null,
            user_flow: values.userFlow || null,
            credentials: values.credentials || null,
        },
        files,
    });
}

export async function listDevTickets(): Promise<{
    tickets: DevTicket[];
    stats: DevDashboardStats;
}> {
    const { data, error } = await supabase
        .from("work_orders")
        .select("*")
        .eq("category", WORK_ORDER_CATEGORIES.SOFTWARE_DEV)
        .order("created_at", { ascending: false });

    if (error) throw error;

    const tickets = (data || []) as DevTicket[];
    const stats: DevDashboardStats = {
        total: tickets.length,
        active: tickets.filter((t) =>
            ["Open", "Verified", "Execution", "On Progress", "Review"].includes(
                t.status
            )
        ).length,
        completed: tickets.filter((t) => t.status === "Completed").length,
        bugs: tickets.filter((t) => t.task_type === "Bug Fix").length,
    };

    return { tickets, stats };
}
