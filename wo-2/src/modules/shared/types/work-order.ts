import type { WorkOrderCategory } from "../constants/brands";

export type WorkOrderStatus =
    | "Open"
    | "Incoming"
    | "Verified"
    | "Execution"
    | "On Progress"
    | "Review"
    | "Completed"
    | "Rejected";

export type WorkOrderPriority = "P1" | "P2" | "P3";

export type MeetingType = "Online" | "Offline";

export interface BaseWorkOrder {
    id: string;
    ticket_number?: string | number;
    user_id?: string;
    requester_id?: string;
    requester_name?: string | null;
    requester_division?: string | null;
    title: string;
    brand: string;
    category: WorkOrderCategory | string;
    description: string;
    deadline: string;
    priority: WorkOrderPriority | string;
    urgent_reason?: string | null;
    status: WorkOrderStatus | string;
    assigned_to?: string | null;
    assigned_role?: string | null;
    admin_notes?: string | null;
    meeting_type?: MeetingType | string | null;
    meeting_date?: string | null;
    meeting_link?: string | null;
    final_asset_url?: string | null;
    created_at: string;
    updated_at?: string | null;
}

export interface WorkOrderAttachment {
    id: string;
    wo_id: string;
    file_url: string;
    file_type: string;
}
