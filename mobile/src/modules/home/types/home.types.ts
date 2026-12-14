import type { Ionicons } from "@expo/vector-icons";

export interface PipelineTask {
  id: string;
  title: string;
  brand: string;
  category: string;
  status: string;
  priority: string;
  deadline: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  brand: string;
  category: string;
  image_url: string;
}

export interface HomeSummary {
  myActiveTickets: number;
  pendingBastCount: number;
}

export interface MainModuleCardData {
  id: "design" | "software-dev" | "asset";
  title: string;
  subtitle: string;
  badge: string;
  icon: keyof typeof Ionicons.glyphMap;
  bgColor: string;
  accentColor: string;
  route: "/order/design" | "/order/software-dev" | "/order/asset";
  requiresManagement?: boolean;
}
