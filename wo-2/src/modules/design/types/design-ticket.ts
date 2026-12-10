import type { BaseWorkOrder } from "@/modules/shared";

export interface DesignTicket extends BaseWorkOrder {
    concept?: string | null;
    primary_color?: string | null;
    secondary_color?: string | null;
    tertiary_color?: string | null;
    dimension?: string | null;
    design_approval_status?: "pending" | "approved" | "rejected" | null;
    design_approval_notes?: string | null;
}
