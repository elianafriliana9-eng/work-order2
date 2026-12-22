import { supabase } from "@/lib/supabase";
import {
    enrichWorkOrdersWithRequester,
    submitWorkOrderTicket,
    WORK_ORDER_CATEGORIES,
    type WorkOrderPriority,
} from "@/modules/shared";
import type { DesignTicketFormValues } from "../schemas/design-ticket.schema";
import type { DesignTicket } from "../types/design-ticket";

export async function createDesignTicket(
    values: DesignTicketFormValues,
    priority: WorkOrderPriority,
    files: File[]
) {
    return submitWorkOrderTicket({
        title: values.title,
        brand: values.brand,
        category: WORK_ORDER_CATEGORIES.DESIGN,
        description: values.description,
        deadline: values.deadline,
        priority,
        urgentReason: values.urgentReason,
        meetingType: values.meetingType,
        meetingDate: values.meetingDate,
        dimension: values.dimension,
        extraFields: {
            concept: values.concept,
            primary_color: values.primaryColor,
            secondary_color: values.secondaryColor,
            tertiary_color: values.tertiaryColor || null,
        },
        files,
    });
}

export async function listDesignQueueTickets() {
    const { data, error } = await supabase
        .from("work_orders")
        .select("*")
        .eq("category", WORK_ORDER_CATEGORIES.DESIGN)
        .in("status", ["Verified", "Execution", "Review", "Open"])
        .order("created_at", { ascending: false });

    if (error) throw error;
    return (await enrichWorkOrdersWithRequester(data || [])) as DesignTicket[];
}

export async function updateDesignTicketStatus(
    ticketId: string,
    newStatus: string
) {
    const { error } = await supabase
        .from("work_orders")
        .update({ status: newStatus })
        .eq("id", ticketId);

    if (error) throw error;
}
