import { supabase } from "@/lib/supabase";

export interface RequesterProfile {
    id: string;
    full_name: string | null;
    division?: string | null;
}

export type WithRequester<T> = T & {
    requester_name?: string | null;
    requester_division?: string | null;
};

export async function fetchRequesterProfilesMap(
    userIds: Array<string | null | undefined>
): Promise<Record<string, RequesterProfile>> {
    const uniqueIds = Array.from(
        new Set(userIds.filter((id): id is string => Boolean(id)))
    );
    if (uniqueIds.length === 0) return {};

    const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, division")
        .in("id", uniqueIds);

    if (error || !data) {
        const { data: fallbackData } = await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", uniqueIds);

        if (!fallbackData) return {};
        const fallbackMap: Record<string, RequesterProfile> = {};
        for (const p of fallbackData as Array<{ id: string; full_name?: string | null }>) {
            fallbackMap[p.id] = { id: p.id, full_name: p.full_name ?? null };
        }
        return fallbackMap;
    }

    const profileMap: Record<string, RequesterProfile> = {};
    for (const p of data as Array<{ id: string; full_name?: string | null; division?: string | null }>) {
        profileMap[p.id] = {
            id: p.id,
            full_name: p.full_name ?? null,
            division: p.division ?? null,
        };
    }
    return profileMap;
}

export async function enrichWorkOrdersWithRequester<
    T extends {
        user_id?: string | null;
        requester_id?: string | null;
        requester_name?: string | null;
    }
>(tickets: T[]): Promise<Array<WithRequester<T>>> {
    if (!tickets.length) return [];

    const ids = tickets.map((t) => t.user_id || t.requester_id);
    const profileMap = await fetchRequesterProfilesMap(ids);

    return tickets.map((ticket) => {
        const uid = ticket.user_id || ticket.requester_id;
        const profile = uid ? profileMap[uid] : undefined;
        return {
            ...ticket,
            requester_name: profile?.full_name || ticket.requester_name || null,
            requester_division: profile?.division || null,
        };
    });
}

export async function enrichWorkOrderWithRequester<
    T extends {
        user_id?: string | null;
        requester_id?: string | null;
        requester_name?: string | null;
    }
>(ticket: T): Promise<WithRequester<T>> {
    const [enriched] = await enrichWorkOrdersWithRequester([ticket]);
    return enriched;
}
