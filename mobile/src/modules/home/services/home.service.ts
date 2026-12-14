import { supabase } from "@/lib/supabase";
import type {
  HomeSummary,
  PipelineTask,
  PortfolioItem,
  QueuedPipelineTask,
  QueueModuleKey,
} from "../types/home.types";

const STATUS_STAGE_ORDER: Record<string, number> = {
  Execution: 0,
  "On Progress": 0,
  Review: 1,
  Verified: 2,
  Open: 3,
  Incoming: 3,
};

const PRIORITY_ORDER: Record<string, number> = {
  P1: 1,
  P2: 2,
  P3: 3,
};

export function normalizeQueueModule(category?: string | null): QueueModuleKey {
  const c = (category || "").trim().toLowerCase();
  if (c === "design") return "Design";
  if (c === "programming" || c.includes("software") || c.includes("dev")) {
    return "Programming";
  }
  return "Asset";
}

export function buildModuleQueues(
  tasks: PipelineTask[]
): Record<QueueModuleKey, QueuedPipelineTask[]> {
  const buckets: Record<QueueModuleKey, PipelineTask[]> = {
    Design: [],
    Programming: [],
    Asset: [],
  };

  for (const task of tasks) {
    const key = normalizeQueueModule(task.category);
    buckets[key].push(task);
  }

  const sortTasks = (list: PipelineTask[]) =>
    [...list].sort((a, b) => {
      const stageA = STATUS_STAGE_ORDER[a.status] ?? 4;
      const stageB = STATUS_STAGE_ORDER[b.status] ?? 4;
      if (stageA !== stageB) return stageA - stageB;

      const prioA = PRIORITY_ORDER[a.priority] ?? 4;
      const prioB = PRIORITY_ORDER[b.priority] ?? 4;
      if (prioA !== prioB) return prioA - prioB;

      const timeA = a.created_at ? Date.parse(a.created_at) : 0;
      const timeB = b.created_at ? Date.parse(b.created_at) : 0;
      return timeA - timeB;
    });

  const result: Record<QueueModuleKey, QueuedPipelineTask[]> = {
    Design: [],
    Programming: [],
    Asset: [],
  };

  (Object.keys(buckets) as QueueModuleKey[]).forEach((key) => {
    const sorted = sortTasks(buckets[key]);
    const total = sorted.length;
    result[key] = sorted.map((task, idx) => ({
      ...task,
      moduleKey: key,
      queueNumber: idx + 1,
      moduleTotal: total,
    }));
  });

  return result;
}

export async function fetchOngoingPipeline(): Promise<PipelineTask[]> {
  const { data, error } = await supabase
    .from("work_orders")
    .select("id, user_id, title, brand, category, status, priority, deadline, created_at")
    .not("status", "in", '("Completed","Rejected")')
    .order("priority", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(200);

  if (error || !data) return [];
  return data as PipelineTask[];
}

export async function fetchDesignPortfolio(): Promise<PortfolioItem[]> {
  const { data, error } = await supabase
    .from("showcase_items")
    .select("id, title, brand, category, image_url")
    .order("created_at", { ascending: false })
    .limit(8);

  if (error || !data) return [];
  return data as PortfolioItem[];
}

export async function fetchHomeSummary(
  userId: string,
  userEmail: string
): Promise<HomeSummary> {
  const normalizedEmail = userEmail.toLowerCase();

  const [ticketsRes, handoversRes] = await Promise.all([
    supabase
      .from("work_orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .not("status", "in", '("Completed","Rejected")'),
    supabase
      .from("asset_handovers")
      .select("id, asset_handover_signers(signer_id, signer_email, status)")
      .in("status", ["pending_signatures", "partially_signed"]),
  ]);

  let pendingBastCount = 0;
  for (const h of (handoversRes.data as any[]) || []) {
    const signers = Array.isArray(h.asset_handover_signers)
      ? h.asset_handover_signers
      : [];
    const hasPending = signers.some(
      (s: any) =>
        s.status === "pending" &&
        (s.signer_id === userId ||
          (s.signer_email || "").toLowerCase() === normalizedEmail)
    );
    if (hasPending) pendingBastCount += 1;
  }

  return {
    myActiveTickets: ticketsRes.count || 0,
    pendingBastCount,
  };
}
