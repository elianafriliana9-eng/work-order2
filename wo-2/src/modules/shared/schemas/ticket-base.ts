import * as z from "zod";

export function minWords(min: number, message: string) {
    return z.string().refine((val) => {
        const wordCount = val
            .trim()
            .split(/\s+/)
            .filter((word) => word.length > 0).length;
        return wordCount >= min;
    }, message);
}

export const baseTicketSchemaFields = {
    title: z.string().min(5, "Judul minimal 5 karakter"),
    brand: z.string().min(1, "Brand harus dipilih"),
    meetingType: z.enum(["Offline", "Online"]),
    meetingDate: z.string().min(1, "Jadwal meeting harus dipilih"),
    deadline: z.string().min(1, "Target deadline harus dipilih"),
    urgentReason: z.string().optional(),
    confirmSOP: z
        .boolean()
        .refine((v) => v === true, "Anda harus mengonfirmasi SOP"),
};

export const ALLOWED_ATTACHMENT_TYPES = [
    "image/jpeg",
    "image/png",
    "image/jpg",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;
