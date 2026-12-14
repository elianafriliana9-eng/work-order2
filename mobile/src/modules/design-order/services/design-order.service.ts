import { supabase } from "@/lib/supabase";
import type {
  BrandOutletRow,
  MeetingType,
  PickedFile,
} from "../types/design-order.types";

export async function fetchActiveBrandOutlets(
  brand: string
): Promise<BrandOutletRow[]> {
  if (!brand) return [];
  const { data } = await supabase
    .from("brand_outlets")
    .select("id, outlet_name, location_detail")
    .eq("brand_name", brand)
    .eq("is_active", true)
    .order("outlet_name", { ascending: true });
  return (data || []) as BrandOutletRow[];
}

export interface SubmitDesignOrderPayload {
  userId: string;
  title: string;
  brand: string;
  selectedOutlets: string[];
  description: string;
  deadline: string;
  isUrgent: boolean;
  urgentReason: string;
  dimension: string;
  meetingType: MeetingType;
  normalizedMeetingDate: string;
  concept: string;
  primaryColor: string;
  secondaryColor: string;
  tertiaryColor: string;
  files: PickedFile[];
}

export async function submitDesignOrder(
  payload: SubmitDesignOrderPayload
): Promise<void> {
  const meetingLink =
    payload.meetingType === "Online"
      ? `/dashboard/meeting/${Math.random().toString(36).substring(7)}`
      : null;

  const { data: woData, error: woError } = await supabase
    .from("work_orders")
    .insert([
      {
        user_id: payload.userId,
        title: payload.title.trim(),
        brand: payload.brand,
        outlets: payload.selectedOutlets,
        category: "Design",
        description: payload.description.trim(),
        deadline: payload.deadline.trim(),
        priority: payload.isUrgent ? "P1" : "P2",
        urgent_reason: payload.isUrgent
          ? payload.urgentReason.trim() || null
          : null,
        status: "Open",
        platform: null,
        dimension: payload.dimension.trim() || null,
        meeting_type: payload.meetingType,
        meeting_date: `${payload.normalizedMeetingDate}:00+07:00`,
        meeting_link: meetingLink,
        concept: payload.concept.trim(),
        primary_color: payload.primaryColor.trim(),
        secondary_color: payload.secondaryColor.trim(),
        tertiary_color: payload.tertiaryColor.trim() || null,
      },
    ])
    .select()
    .single();

  if (woError) throw woError;

  if (payload.files.length > 0 && woData?.id) {
    for (const file of payload.files) {
      try {
        const fileExt = file.name.split(".").pop() || "bin";
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${payload.userId}/${woData.id}/${fileName}`;

        const response = await fetch(file.uri);
        const arrayBuffer = await response.arrayBuffer();

        const { error: uploadError } = await supabase.storage
          .from("attachments")
          .upload(filePath, arrayBuffer, {
            contentType: file.mimeType,
            upsert: false,
          });

        if (uploadError) continue;

        const {
          data: { publicUrl },
        } = supabase.storage.from("attachments").getPublicUrl(filePath);

        await supabase.from("work_order_attachments").insert([
          {
            wo_id: woData.id,
            file_url: publicUrl,
            file_type: file.mimeType,
          },
        ]);
      } catch {
        // Continue uploading remaining files if one fails
      }
    }
  }
}
