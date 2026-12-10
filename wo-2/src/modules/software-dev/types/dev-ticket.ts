import type { BaseWorkOrder } from "@/modules/shared";

export type DevTaskType =
    | "Bug Fix"
    | "New Feature"
    | "Maintenance"
    | "Develop New System";

export interface DevTicket extends BaseWorkOrder {
    platform?: string | null;
    task_type?: DevTaskType | string | null;
    module_affected?: string | null;
    reproduction_steps?: string | null;
    user_flow?: string | null;
    credentials?: string | null;
}

export interface DevDashboardStats {
    total: number;
    active: number;
    completed: number;
    bugs: number;
}
