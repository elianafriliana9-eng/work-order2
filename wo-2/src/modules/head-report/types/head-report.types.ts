export interface WorkOrder {
  id: string;
  title: string;
  brand: string;
  category: string;
  status: string;
  priority: string;
  created_at: string;
  deadline: string;
  description: string;
  revision_count: number;
  task_type: string | null;
  platform: string | null;
  module_affected: string | null;
  reproduction_steps: string | null;
  user_flow: string | null;
  meeting_type: string | null;
  completed_at?: string | null;
  updated_at?: string | null;
  urgent_reason?: string | null;
}

export interface AutoRepairReportItem {
  id: string;
  ticket_number: string;
  asset_tag: string;
  asset_name: string;
  repair_category: string;
  issue_title: string;
  reported_by: string;
  assigned_technician: string | null;
  status: string;
  resolution_notes: string | null;
  actual_cost: number | null;
  estimated_cost: number | null;
  sla_deadline: string | null;
  completed_at: string | null;
  feedback_rating: number | null;
  feedback_comment: string | null;
  feedback_submitted_at: string | null;
  head_it_reported_at: string | null;
}

export interface ComplexityResult {
  score: number;
  level: "Low" | "Medium" | "High" | "Critical";
  factors: string[];
  color: string;
  bgColor: string;
}
