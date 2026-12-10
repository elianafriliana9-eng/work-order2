import { supabase } from "@/lib/supabase";
import type { WorkOrderCategory } from "../constants/brands";
import type { MeetingType, WorkOrderPriority } from "../types/work-order";

export interface SubmitWorkOrderPayload {
    title: string;
    brand: string;
    category: WorkOrderCategory;
    description: string;
    deadline: string;
    priority: WorkOrderPriority;
    urgentReason?: string;
    meetingType: MeetingType;
    meetingDate: string;
    platform?: string;
    dimension?: string;
    extraFields?: Record<string, unknown>;
    files?: File[];
}

export async function submitWorkOrderTicket(payload: SubmitWorkOrderPayload) {
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        throw new Error("User not authenticated");
    }

    const meetingLink =
        payload.meetingType === "Online"
            ? `/dashboard/meeting/${Math.random().toString(36).substring(7)}`
            : null;

    const insertData: Record<string, unknown> = {
        user_id: user.id,
        title: payload.title,
        brand: payload.brand,
        category: payload.category,
        description: payload.description,
        deadline: payload.deadline,
        priority: payload.priority,
        urgent_reason: payload.urgentReason || null,
        status: "Open",
        platform: payload.platform || null,
        dimension: payload.dimension || null,
        meeting_type: payload.meetingType,
        meeting_date: payload.meetingDate ? `${payload.meetingDate}:00+07:00` : null,
        meeting_link: meetingLink,
        ...(payload.extraFields || {}),
    };

    const { data: woData, error: woError } = await supabase
        .from("work_orders")
        .insert([insertData])
        .select()
        .single();

    if (woError) throw woError;

    const files = payload.files || [];
    if (files.length > 0) {
        for (const file of files) {
            const fileExt = file.name.split(".").pop();
            const fileName = `${Math.random()}.${fileExt}`;
            const filePath = `${user.id}/${woData.id}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("attachments")
                .upload(filePath, file);
            if (uploadError) continue;

            const {
                data: { publicUrl },
            } = supabase.storage.from("attachments").getPublicUrl(filePath);

            await supabase.from("work_order_attachments").insert([
                {
                    wo_id: woData.id,
                    file_url: publicUrl,
                    file_type: file.type,
                },
            ]);
        }
    }

    return woData;
}
